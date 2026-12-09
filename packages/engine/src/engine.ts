import { generateBoardGraph, getConnectedNeighbors, getGraphDistances } from './board';
import { GAME_CONSTANTS, TIER_Y, UNIT_STATS } from './constants';
import type {
  ActionEvent,
  ActionPayload,
  ActionValidationResult,
  BoardConfiguration,
  BoardNode,
  ChampionArchetype,
  ElevationTier,
  GameState,
  PlayerState,
  SimulationResult,
  UnitArchetype,
  UnitState,
} from './types';

export interface CreateMatchPlayerInput {
  id: string;
  name: string;
  champions: [ChampionArchetype, ChampionArchetype];
}

export interface CreateMatchOptions {
  matchId: string;
  boardConfig: BoardConfiguration;
  players: CreateMatchPlayerInput[];
}

function getNode(state: GameState, nodeId: string): BoardNode | undefined {
  return state.board.nodes.find((n) => n.id === nodeId);
}

function getUnit(state: GameState, unitId: string): UnitState | undefined {
  return state.units.find((u) => u.id === unitId && u.alive);
}

function getUnitAtNode(state: GameState, nodeId: string): UnitState | undefined {
  return state.units.find((u) => u.alive && u.nodeId === nodeId);
}

function isNodeNullified(node: BoardNode, currentRound: number): boolean {
  return node.nullifiedUntilRound !== undefined && node.nullifiedUntilRound >= currentRound;
}

function createUnit(
  id: string,
  ownerId: string,
  archetype: UnitArchetype,
  nodeId: string
): UnitState {
  const stats = UNIT_STATS[archetype];
  return {
    id,
    ownerId,
    archetype,
    nodeId,
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    shield: 0,
    baseAttack: stats.baseAttack,
    rangeMin: stats.rangeMin,
    rangeMax: stats.rangeMax,
    staggered: false,
    overclockedThisTurn: false,
    carryingCore: false,
    alive: true,
  };
}

/**
 * Computes a deterministic canonical FNV-1a hash of the GameState.
 */
export function computeStateHash(state: GameState): string {
  const canonical = JSON.stringify({
    status: state.status,
    round: state.round,
    activePlayerIndex: state.activePlayerIndex,
    winnerPlayerId: state.winnerPlayerId,
    winReason: state.winReason,
    players: state.players.map((p) => [p.id, p.ap, p.aether, p.rp, p.eliminated]),
    units: state.units.map((u) => [u.id, u.nodeId, u.hp, u.shield, u.alive, u.carryingCore, u.staggered]),
    nodes: state.board.nodes.map((n) => [n.id, n.elevation, n.stability, n.anchored, !!n.hasAetherCore]),
  });

  let h = 2166136261 >>> 0;
  for (let i = 0; i < canonical.length; i++) {
    h ^= canonical.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function createMatch(options: CreateMatchOptions): GameState {
  const board = generateBoardGraph(options.boardConfig);
  if (options.players.length !== options.boardConfig.playerCount) {
    throw new Error(
      `Expected ${options.boardConfig.playerCount} players, got ${options.players.length}.`
    );
  }

  const players: PlayerState[] = options.players.map((p, idx) => ({
    id: p.id,
    name: p.name,
    seatIndex: idx,
    ap: 0,
    aether: 0,
    rp: 0,
    eliminated: false,
    pendingStaggerPenalty: 0,
  }));

  const units: UnitState[] = [];
  const occupied = new Set<string>();

  options.players.forEach((p, idx) => {
    const startNodeId = board.startNodeIds[idx];
    if (!startNodeId) throw new Error(`Missing start node for player seat ${idx}`);
    occupied.add(startNodeId);
    units.push(createUnit(`${p.id}_sovereign`, p.id, 'SOVEREIGN', startNodeId));

    const distances = getGraphDistances(board, startNodeId);
    const nearby = Array.from(distances.entries())
      .filter(([nid, d]) => d > 0 && !occupied.has(nid))
      .sort((a, b) => a[1] - b[1]);

    p.champions.forEach((champ, cIdx) => {
      const spawnNode = nearby[cIdx]?.[0] ?? startNodeId;
      occupied.add(spawnNode);
      units.push(createUnit(`${p.id}_${champ.toLowerCase()}_${cIdx + 1}`, p.id, champ, spawnNode));
    });
  });

  // Spawn initial Aether Core on a Fissure if available
  const firstFissure = board.nodes.find((n) => n.spaceType === 'FISSURE');
  if (firstFissure) firstFissure.hasAetherCore = true;

  const state: GameState = {
    matchId: options.matchId,
    status: 'ACTIVE',
    round: 1,
    maxRounds: GAME_CONSTANTS.MAX_ROUNDS,
    activePlayerIndex: 0,
    turnNumber: 1,
    board,
    players,
    units,
    winnerPlayerId: null,
    winReason: null,
    actionLog: [],
  };

  applyStartOfTurnUpkeep(state, state.players[0]);
  return state;
}

function applyStartOfTurnUpkeep(state: GameState, player: PlayerState): void {
  player.ap = Math.max(1, GAME_CONSTANTS.BASE_AP - player.pendingStaggerPenalty);
  player.pendingStaggerPenalty = 0;

  let aetherGain = GAME_CONSTANTS.BASE_AETHER_INCOME;
  let rpGain = 0;

  for (const unit of state.units) {
    if (!unit.alive || unit.ownerId !== player.id) continue;
    unit.overclockedThisTurn = false;
    unit.staggered = false;

    const node = getNode(state, unit.nodeId);
    if (!node) continue;
    if (node.spaceType === 'AETHER_VEIN') {
      aetherGain += GAME_CONSTANTS.VEIN_AETHER_INCOME;
    } else if (node.spaceType === 'SANCTUM_SPIRE') {
      rpGain += GAME_CONSTANTS.SANCTUM_RP_INCOME;
    }
  }

  player.aether = Math.min(GAME_CONSTANTS.MAX_AETHER, player.aether + aetherGain);
  player.rp += rpGain;

  if (player.rp >= GAME_CONSTANTS.WIN_RP) {
    state.status = 'FINISHED';
    state.winnerPlayerId = player.id;
    state.winReason = 'RESONANCE_ASCENDANCY';
  }
}

function getEffectiveDefenseBonus(state: GameState, attacker: UnitState, defender: UnitState): number {
  const atkNode = getNode(state, attacker.nodeId);
  const defNode = getNode(state, defender.nodeId);
  let bonus = 0;
  if (atkNode && defNode && defNode.elevation > atkNode.elevation) {
    bonus += 1; // High ground defense
  }
  // Sovereign Aura: adjacent allies gain +1 Defense
  const sovereign = state.units.find(
    (u) => u.alive && u.ownerId === defender.ownerId && u.archetype === 'SOVEREIGN' && u.id !== defender.id
  );
  if (sovereign) {
    const adj = getConnectedNeighbors(state.board, sovereign.nodeId);
    if (adj.includes(defender.nodeId)) {
      bonus += 1;
    }
  }
  return bonus;
}

function dealDamage(state: GameState, target: UnitState, rawAmount: number): number {
  const amount = Math.max(0, rawAmount);
  const absorbed = Math.min(target.shield, amount);
  target.shield -= absorbed;
  const hpLoss = amount - absorbed;
  target.hp = Math.max(0, target.hp - hpLoss);

  if (target.hp === 0) {
    target.alive = false;
    if (target.carryingCore) {
      target.carryingCore = false;
      const node = getNode(state, target.nodeId);
      if (node && node.stability !== 'COLLAPSED') node.hasAetherCore = true;
    }
    if (target.archetype === 'SOVEREIGN') {
      const owner = state.players.find((p) => p.id === target.ownerId);
      if (owner) {
        owner.eliminated = true;
        for (const u of state.units) {
          if (u.ownerId === owner.id) u.alive = false;
        }
      }
      checkEliminationVictory(state);
    }
  }
  return amount;
}

function checkEliminationVictory(state: GameState): void {
  const living = state.players.filter((p) => !p.eliminated);
  if (living.length === 1) {
    state.status = 'FINISHED';
    state.winnerPlayerId = living[0].id;
    state.winReason = 'SOVEREIGN_ELIMINATION';
  }
}

function checkCorePickupAndDelivery(state: GameState, unit: UnitState, player: PlayerState): number {
  const node = getNode(state, unit.nodeId);
  if (!node) return 0;
  if (node.hasAetherCore && !unit.carryingCore) {
    node.hasAetherCore = false;
    unit.carryingCore = true;
  }
  if (unit.carryingCore && node.spaceType === 'SANCTUM_SPIRE') {
    unit.carryingCore = false;
    player.rp += GAME_CONSTANTS.CORE_DELIVERY_RP;
    if (player.rp >= GAME_CONSTANTS.WIN_RP) {
      state.status = 'FINISHED';
      state.winnerPlayerId = player.id;
      state.winReason = 'RESONANCE_ASCENDANCY';
    }
    return GAME_CONSTANTS.CORE_DELIVERY_RP;
  }
  return 0;
}

export function validateAction(
  state: GameState,
  playerId: string,
  action: ActionPayload
): ActionValidationResult {
  if (state.status !== 'ACTIVE') {
    return { valid: false, reason: 'Match is already finished.' };
  }
  const activePlayer = state.players[state.activePlayerIndex];
  if (!activePlayer || activePlayer.id !== playerId) {
    return { valid: false, reason: 'Not your turn.' };
  }
  if (action.type === 'END_TURN') {
    return { valid: true };
  }

  if (!action.unitId) {
    return { valid: false, reason: 'Missing unitId.' };
  }
  const unit = getUnit(state, action.unitId);
  if (!unit || unit.ownerId !== playerId) {
    return { valid: false, reason: 'Unit not found or not owned by active player.' };
  }

  if (action.type === 'OVERCLOCK') {
    if (unit.overclockedThisTurn) {
      return { valid: false, reason: 'Unit already overclocked this turn.' };
    }
    if (unit.hp <= GAME_CONSTANTS.OVERCLOCK_BURN) {
      return { valid: false, reason: 'Unit lacks Integrity to survive Overclock.' };
    }
    return { valid: true };
  }

  if (action.type === 'MOVE') {
    if (activePlayer.ap < 1) return { valid: false, reason: 'Insufficient AP.' };
    if (!action.targetNodeId) return { valid: false, reason: 'Missing targetNodeId.' };
    const origin = getNode(state, unit.nodeId);
    const target = getNode(state, action.targetNodeId);
    if (!origin || !target || target.stability === 'COLLAPSED') {
      return { valid: false, reason: 'Target space is invalid or collapsed.' };
    }
    if (getUnitAtNode(state, target.id)) {
      return { valid: false, reason: 'Target space is occupied.' };
    }

    const distances = getGraphDistances(state.board, unit.nodeId);
    const hopDist = distances.get(target.id);
    const maxHops = unit.archetype === 'STRIDER' ? 2 : 1;
    if (hopDist === undefined || hopDist < 1 || hopDist > maxHops) {
      return { valid: false, reason: 'Target space is out of movement range.' };
    }
    const elevDiff = Math.abs(target.elevation - origin.elevation);
    if (elevDiff > 2) return { valid: false, reason: 'Elevation difference too steep.' };
    if (elevDiff === 2 && activePlayer.aether < 1) {
      return { valid: false, reason: 'Climbing/dropping 2 tiers requires 1 Aether.' };
    }
    return { valid: true };
  }

  if (action.type === 'ATTACK') {
    if (activePlayer.ap < 1) return { valid: false, reason: 'Insufficient AP.' };
    if (!action.targetNodeId) return { valid: false, reason: 'Missing targetNodeId.' };
    const targetUnit = getUnitAtNode(state, action.targetNodeId);
    if (!targetUnit || targetUnit.ownerId === playerId) {
      return { valid: false, reason: 'No enemy unit at target space.' };
    }
    const atkNode = getNode(state, unit.nodeId);
    const spireBonus = atkNode?.elevation === 3 && unit.rangeMax > 1 ? 1 : 0;
    const dist = getGraphDistances(state.board, unit.nodeId).get(action.targetNodeId);
    if (dist === undefined || dist < unit.rangeMin || dist > unit.rangeMax + spireBonus) {
      return { valid: false, reason: 'Target out of attack range.' };
    }
    return { valid: true };
  }

  if (action.type === 'SHIFT_TILE') {
    if (unit.archetype !== 'SOVEREIGN' && unit.archetype !== 'WEAVER') {
      return { valid: false, reason: 'Only Sovereign or Weaver can Shift tiles.' };
    }
    if (activePlayer.ap < 2 || activePlayer.aether < 2) {
      return { valid: false, reason: 'Requires 2 AP and 2 Aether.' };
    }
    if (!action.targetNodeId || !action.shiftDelta) {
      return { valid: false, reason: 'Missing targetNodeId or shiftDelta.' };
    }
    const target = getNode(state, action.targetNodeId);
    if (!target || target.stability === 'COLLAPSED' || isNodeNullified(target, state.round)) {
      return { valid: false, reason: 'Target space cannot be shifted.' };
    }
    const dist = getGraphDistances(state.board, unit.nodeId).get(target.id);
    if (dist === undefined || dist > 2) return { valid: false, reason: 'Target out of Shift range (2).' };
    const nextElev = target.elevation + action.shiftDelta;
    if (nextElev < 1 || nextElev > 3) return { valid: false, reason: 'Elevation out of bounds (1..3).' };
    return { valid: true };
  }

  if (action.type === 'ANCHOR_TILE') {
    if (activePlayer.ap < 1 || activePlayer.aether < 1) {
      return { valid: false, reason: 'Requires 1 AP and 1 Aether.' };
    }
    if (!action.targetNodeId) return { valid: false, reason: 'Missing targetNodeId.' };
    const target = getNode(state, action.targetNodeId);
    if (!target || target.stability === 'COLLAPSED') {
      return { valid: false, reason: 'Target space is collapsed.' };
    }
    const dist = getGraphDistances(state.board, unit.nodeId).get(target.id);
    if (dist === undefined || dist > 1) return { valid: false, reason: 'Must be within range 1 to anchor.' };
    return { valid: true };
  }

  if (action.type === 'ABILITY') {
    return validateAbility(state, activePlayer, unit, action);
  }

  return { valid: false, reason: 'Unknown action type.' };
}

function validateAbility(
  state: GameState,
  player: PlayerState,
  unit: UnitState,
  action: ActionPayload
): ActionValidationResult {
  const { abilityId, targetNodeId, secondaryNodeId } = action;
  if (!abilityId) return { valid: false, reason: 'Missing abilityId.' };
  const distMap = getGraphDistances(state.board, unit.nodeId);

  switch (abilityId) {
    case 'TECTONIC_DECREE': {
      if (unit.archetype !== 'SOVEREIGN') return { valid: false, reason: 'Only Sovereign has Tectonic Decree.' };
      if (player.ap < 2 || player.aether < 2) return { valid: false, reason: 'Requires 2 AP and 2 Aether.' };
      if (!targetNodeId || !action.shiftDelta) return { valid: false, reason: 'Missing targetNodeId or shiftDelta.' };
      const t = getNode(state, targetNodeId);
      if (!t || t.stability === 'COLLAPSED' || isNodeNullified(t, state.round)) {
        return { valid: false, reason: 'Target space invalid or nullified.' };
      }
      if ((distMap.get(targetNodeId) ?? 99) > 2) return { valid: false, reason: 'Out of range (2).' };
      const next = t.elevation + action.shiftDelta;
      if (next < 1 || next > 3) return { valid: false, reason: 'Elevation bounds exceeded.' };
      return { valid: true };
    }
    case 'SEISMIC_SLAM': {
      if (unit.archetype !== 'BASTION') return { valid: false, reason: 'Only Bastion has Seismic Slam.' };
      if (player.ap < 2 || player.aether < 2) return { valid: false, reason: 'Requires 2 AP and 2 Aether.' };
      if (!targetNodeId) return { valid: false, reason: 'Missing targetNodeId.' };
      const enemy = getUnitAtNode(state, targetNodeId);
      if (!enemy || enemy.ownerId === player.id) return { valid: false, reason: 'Requires adjacent enemy.' };
      if ((distMap.get(targetNodeId) ?? 99) !== 1) return { valid: false, reason: 'Must be range 1.' };
      return { valid: true };
    }
    case 'ANCHOR_STANCE': {
      if (unit.archetype !== 'BASTION') return { valid: false, reason: 'Only Bastion has Anchor Stance.' };
      if (player.ap < 1) return { valid: false, reason: 'Requires 1 AP.' };
      return { valid: true };
    }
    case 'SIPHON_PULSE': {
      if (unit.archetype !== 'WEAVER') return { valid: false, reason: 'Only Weaver has Siphon Pulse.' };
      if (player.ap < 1) return { valid: false, reason: 'Requires 1 AP.' };
      const target = targetNodeId ? getNode(state, targetNodeId) : getNode(state, unit.nodeId);
      if (!target) return { valid: false, reason: 'Invalid target.' };
      if (target.id === unit.nodeId && target.spaceType === 'AETHER_VEIN') return { valid: true };
      const enemy = targetNodeId ? getUnitAtNode(state, targetNodeId) : undefined;
      if (!enemy || enemy.ownerId === player.id) {
        return { valid: false, reason: 'Target enemy within range 2 or stand on Aether Vein.' };
      }
      if ((distMap.get(enemy.nodeId) ?? 99) > 2) return { valid: false, reason: 'Out of range (2).' };
      return { valid: true };
    }
    case 'BRIDGE_SHIFT': {
      if (unit.archetype !== 'WEAVER') return { valid: false, reason: 'Only Weaver has Bridge Shift.' };
      if (player.ap < 2 || player.aether < 1) return { valid: false, reason: 'Requires 2 AP and 1 Aether.' };
      if (!targetNodeId || !secondaryNodeId || targetNodeId === secondaryNodeId) {
        return { valid: false, reason: 'Requires two distinct target spaces.' };
      }
      const n1 = getNode(state, targetNodeId);
      const n2 = getNode(state, secondaryNodeId);
      if (!n1 || !n2 || isNodeNullified(n1, state.round) || isNodeNullified(n2, state.round)) {
        return { valid: false, reason: 'Target spaces invalid or nullified.' };
      }
      if ((distMap.get(n1.id) ?? 99) > 3 || (distMap.get(n2.id) ?? 99) > 3) {
        return { valid: false, reason: 'Out of range (3).' };
      }
      return { valid: true };
    }
    case 'PHASE_STEP': {
      if (unit.archetype !== 'STRIDER') return { valid: false, reason: 'Only Strider has Phase Step.' };
      if (player.ap < 1 || player.aether < 2) return { valid: false, reason: 'Requires 1 AP and 2 Aether.' };
      if (!targetNodeId) return { valid: false, reason: 'Missing targetNodeId.' };
      const t = getNode(state, targetNodeId);
      if (!t || t.stability === 'COLLAPSED' || getUnitAtNode(state, t.id)) {
        return { valid: false, reason: 'Destination must be unoccupied and non-collapsed.' };
      }
      const d = distMap.get(targetNodeId);
      if (d === undefined || d < 1 || d > 3) return { valid: false, reason: 'Out of Phase Step range (1..3).' };
      return { valid: true };
    }
    case 'ARC_MORTAR': {
      if (unit.archetype !== 'ARTILLERIST') return { valid: false, reason: 'Only Artillerist has Arc Mortar.' };
      if (player.ap < 2 || player.aether < 2) return { valid: false, reason: 'Requires 2 AP and 2 Aether.' };
      if (!targetNodeId) return { valid: false, reason: 'Missing targetNodeId.' };
      const d = distMap.get(targetNodeId);
      if (d === undefined || d < 2 || d > 3) return { valid: false, reason: 'Arc Mortar range is 2..3.' };
      return { valid: true };
    }
    case 'AEGIS_LINK': {
      if (unit.archetype !== 'WARDEN') return { valid: false, reason: 'Only Warden has Aegis Link.' };
      if (player.ap < 1 || player.aether < 1) return { valid: false, reason: 'Requires 1 AP and 1 Aether.' };
      if (!targetNodeId) return { valid: false, reason: 'Missing targetNodeId.' };
      const ally = getUnitAtNode(state, targetNodeId);
      if (!ally || ally.ownerId !== player.id) return { valid: false, reason: 'Requires friendly unit.' };
      if ((distMap.get(targetNodeId) ?? 99) > 2) return { valid: false, reason: 'Out of range (2).' };
      return { valid: true };
    }
    case 'NULLIFY_FIELD': {
      if (unit.archetype !== 'WARDEN') return { valid: false, reason: 'Only Warden has Nullify Field.' };
      if (player.ap < 2 || player.aether < 2) return { valid: false, reason: 'Requires 2 AP and 2 Aether.' };
      if (!targetNodeId) return { valid: false, reason: 'Missing targetNodeId.' };
      if ((distMap.get(targetNodeId) ?? 99) > 2) return { valid: false, reason: 'Out of range (2).' };
      return { valid: true };
    }
  }
}

export function applyAction(
  prevState: GameState,
  playerId: string,
  action: ActionPayload
): { state: GameState; event: ActionEvent } {
  const check = validateAction(prevState, playerId, action);
  if (!check.valid) {
    throw new Error(`Illegal action: ${check.reason}`);
  }

  const state = structuredClone(prevState);
  const player = state.players[state.activePlayerIndex];
  let summary = `${player.name} performed ${action.type}`;

  if (action.type === 'END_TURN') {
    resolveEndOfTurn(state, player);
    summary = `${player.name} ended turn`;
  } else {
    const unit = getUnit(state, action.unitId!)!;
    if (action.type === 'OVERCLOCK') {
      unit.overclockedThisTurn = true;
      unit.staggered = true;
      player.ap += 1;
      player.pendingStaggerPenalty += 1;
      dealDamage(state, unit, GAME_CONSTANTS.OVERCLOCK_BURN);
      summary = `${unit.archetype} Overclocked (+1 AP, -2 HP, Staggered)`;
    } else if (action.type === 'MOVE') {
      const origin = getNode(state, unit.nodeId)!;
      const target = getNode(state, action.targetNodeId!)!;
      const elevDiff = Math.abs(target.elevation - origin.elevation);
      player.ap -= 1;
      if (elevDiff === 2) player.aether -= 1;
      unit.nodeId = target.id;
      checkCorePickupAndDelivery(state, unit, player);
      summary = `${unit.archetype} moved to ${target.label}`;
    } else if (action.type === 'ATTACK') {
      player.ap -= 1;
      const atkNode = getNode(state, unit.nodeId)!;
      const targetUnit = getUnitAtNode(state, action.targetNodeId!)!;
      const defNode = getNode(state, targetUnit.nodeId)!;
      const highGround = atkNode.elevation > defNode.elevation ? 1 : 0;
      const defBonus = getEffectiveDefenseBonus(state, unit, targetUnit);
      const dmg = Math.max(0, unit.baseAttack + highGround - defBonus);
      dealDamage(state, targetUnit, dmg);
      summary = `${unit.archetype} attacked ${targetUnit.archetype} for ${dmg} dmg`;
    } else if (action.type === 'SHIFT_TILE') {
      player.ap -= 2;
      player.aether -= 2;
      const target = getNode(state, action.targetNodeId!)!;
      target.elevation = (target.elevation + action.shiftDelta!) as ElevationTier;
      target.position.y = TIER_Y[target.elevation];
      summary = `${unit.archetype} shifted ${target.label} to Tier ${target.elevation}`;
    } else if (action.type === 'ANCHOR_TILE') {
      player.ap -= 1;
      player.aether -= 1;
      const target = getNode(state, action.targetNodeId!)!;
      target.stability = 'NORMAL';
      target.anchored = true;
      summary = `${unit.archetype} anchored ${target.label}`;
    } else if (action.type === 'ABILITY') {
      summary = applyAbility(state, player, unit, action);
    }
  }

  const event: ActionEvent = {
    sequenceNum: state.actionLog.length + 1,
    round: state.round,
    playerId,
    action,
    summary,
  };
  state.actionLog.push(event);
  return { state, event };
}

function applyAbility(
  state: GameState,
  player: PlayerState,
  unit: UnitState,
  action: ActionPayload
): string {
  switch (action.abilityId!) {
    case 'TECTONIC_DECREE': {
      player.ap -= 2;
      player.aether -= 2;
      const t = getNode(state, action.targetNodeId!)!;
      t.elevation = (t.elevation + action.shiftDelta!) as ElevationTier;
      t.position.y = TIER_Y[t.elevation];
      return `Sovereign cast Tectonic Decree on ${t.label} (Tier ${t.elevation})`;
    }
    case 'SEISMIC_SLAM': {
      player.ap -= 2;
      player.aether -= 2;
      const target = getUnitAtNode(state, action.targetNodeId!)!;
      const originNode = getNode(state, target.nodeId)!;
      dealDamage(state, target, 3);

      if (target.alive && (target.immuneToKnockbackUntilRound ?? 0) < state.round) {
        const neighbors = getConnectedNeighbors(state.board, target.nodeId).filter(
          (nid) => nid !== unit.nodeId && !getUnitAtNode(state, nid)
        );
        if (neighbors.length === 0) {
          // Pushed into Void!
          dealDamage(state, target, GAME_CONSTANTS.VOID_SHATTER_DAMAGE);
        } else {
          const dest = getNode(state, neighbors[0])!;
          target.nodeId = dest.id;
          if (originNode.elevation - dest.elevation >= 2) {
            dealDamage(state, target, GAME_CONSTANTS.FALL_DAMAGE);
          }
        }
      }
      return `Bastion slammed ${target.archetype}`;
    }
    case 'ANCHOR_STANCE': {
      player.ap -= 1;
      unit.immuneToKnockbackUntilRound = state.round + 1;
      const n = getNode(state, unit.nodeId)!;
      n.stability = 'NORMAL';
      n.anchored = true;
      return `Bastion entered Anchor Stance on ${n.label}`;
    }
    case 'SIPHON_PULSE': {
      player.ap -= 1;
      const selfNode = getNode(state, unit.nodeId)!;
      if ((!action.targetNodeId || action.targetNodeId === unit.nodeId) && selfNode.spaceType === 'AETHER_VEIN') {
        player.aether = Math.min(GAME_CONSTANTS.MAX_AETHER, player.aether + 3);
        return `Weaver siphoned +3 Aether from Vein`;
      }
      const enemy = getUnitAtNode(state, action.targetNodeId!)!;
      const enemyOwner = state.players.find((p) => p.id === enemy.ownerId)!;
      const stolen = Math.min(2, enemyOwner.aether);
      enemyOwner.aether -= stolen;
      player.aether = Math.min(GAME_CONSTANTS.MAX_AETHER, player.aether + stolen);
      return `Weaver siphoned ${stolen} Aether from ${enemyOwner.name}`;
    }
    case 'BRIDGE_SHIFT': {
      player.ap -= 2;
      player.aether -= 1;
      const n1 = getNode(state, action.targetNodeId!)!;
      const n2 = getNode(state, action.secondaryNodeId!)!;
      const tmp = n1.elevation;
      n1.elevation = n2.elevation;
      n1.position.y = TIER_Y[n1.elevation];
      n2.elevation = tmp;
      n2.position.y = TIER_Y[n2.elevation];
      return `Weaver swapped elevations of ${n1.label} and ${n2.label}`;
    }
    case 'PHASE_STEP': {
      player.ap -= 1;
      player.aether -= 2;
      unit.nodeId = action.targetNodeId!;
      checkCorePickupAndDelivery(state, unit, player);
      return `Strider Phase Stepped to ${action.targetNodeId}`;
    }
    case 'ARC_MORTAR': {
      player.ap -= 2;
      player.aether -= 2;
      const atkNode = getNode(state, unit.nodeId)!;
      const targetNode = getNode(state, action.targetNodeId!)!;
      const bonus = atkNode.elevation === 3 ? 2 : 0;
      const enemy = getUnitAtNode(state, targetNode.id);
      if (enemy && enemy.ownerId !== player.id) {
        dealDamage(state, enemy, 3 + bonus);
      }
      if (targetNode.stability === 'NORMAL' && !targetNode.anchored) {
        targetNode.stability = 'CRACKED';
      }
      return `Artillerist fired Arc Mortar at ${targetNode.label}`;
    }
    case 'AEGIS_LINK': {
      player.ap -= 1;
      player.aether -= 1;
      const ally = getUnitAtNode(state, action.targetNodeId!)!;
      ally.shield += 3;
      return `Warden granted +3 Shield to ${ally.archetype}`;
    }
    case 'NULLIFY_FIELD': {
      player.ap -= 2;
      player.aether -= 2;
      const t = getNode(state, action.targetNodeId!)!;
      t.nullifiedUntilRound = state.round + 1;
      return `Warden nullified ${t.label}`;
    }
  }
}

function resolveEndOfTurn(state: GameState, player: PlayerState): void {
  for (const unit of state.units) {
    if (!unit.alive || unit.ownerId !== player.id) continue;
    const node = getNode(state, unit.nodeId);
    if (!node) continue;
    if (node.spaceType === 'FORGE_PAD') {
      if (unit.hp < unit.maxHp) {
        unit.hp = Math.min(unit.maxHp, unit.hp + 1);
      } else {
        unit.shield += 1;
      }
    } else if (node.spaceType === 'FISSURE') {
      dealDamage(state, unit, GAME_CONSTANTS.FISSURE_BURN);
    }
  }

  if (state.status === 'FINISHED') return;

  // Advance to next living player
  const total = state.players.length;
  let nextIdx = (state.activePlayerIndex + 1) % total;
  let wrapped = nextIdx <= state.activePlayerIndex;

  while (state.players[nextIdx].eliminated) {
    const prev = nextIdx;
    nextIdx = (nextIdx + 1) % total;
    if (nextIdx <= prev) wrapped = true;
    if (nextIdx === state.activePlayerIndex) break;
  }

  state.activePlayerIndex = nextIdx;
  state.turnNumber += 1;

  if (wrapped) {
    state.round += 1;
    if (state.round > state.maxRounds) {
      resolveRoundCapTiebreaker(state);
      return;
    }
    if (state.round % GAME_CONSTANTS.EROSION_CYCLE === 0) {
      applyVoidErosion(state);
      if ((state.status as GameState['status']) === 'FINISHED') return;
    }
  }

  applyStartOfTurnUpkeep(state, state.players[state.activePlayerIndex]);
}

function applyVoidErosion(state: GameState): void {
  // Outer non-objective, non-anchored nodes decay NORMAL -> CRACKED -> COLLAPSED
  for (const node of state.board.nodes) {
    if (node.anchored || node.spaceType === 'SANCTUM_SPIRE' || node.id === 'hub_0') continue;
    const dist = Math.hypot(node.position.x, node.position.z);
    if (dist < 3.6) continue;

    if (node.stability === 'NORMAL') {
      node.stability = 'CRACKED';
    } else if (node.stability === 'CRACKED') {
      node.stability = 'COLLAPSED';
      const stranded = getUnitAtNode(state, node.id);
      if (stranded) {
        dealDamage(state, stranded, GAME_CONSTANTS.VOID_SHATTER_DAMAGE);
        if (stranded.alive) {
          const fallback = state.board.nodes.find((n) => n.stability !== 'COLLAPSED' && !getUnitAtNode(state, n.id));
          if (fallback) stranded.nodeId = fallback.id;
        }
      }
    }
  }

  // Respawn Aether Core on an active Fissure if none present
  const hasCore =
    state.board.nodes.some((n) => n.hasAetherCore) ||
    state.units.some((u) => u.alive && u.carryingCore);
  if (!hasCore) {
    const fissure = state.board.nodes.find(
      (n) => n.spaceType === 'FISSURE' && n.stability !== 'COLLAPSED'
    );
    if (fissure) fissure.hasAetherCore = true;
  }
}

function resolveRoundCapTiebreaker(state: GameState): void {
  const living = state.players.filter((p) => !p.eliminated);
  living.sort((a, b) => {
    if (b.rp !== a.rp) return b.rp - a.rp;
    const hpA = state.units.filter((u) => u.alive && u.ownerId === a.id).reduce((s, u) => s + u.hp, 0);
    const hpB = state.units.filter((u) => u.alive && u.ownerId === b.id).reduce((s, u) => s + u.hp, 0);
    if (hpB !== hpA) return hpB - hpA;
    return b.aether - a.aether;
  });
  state.status = 'FINISHED';
  state.winnerPlayerId = living[0]?.id ?? null;
  state.winReason = 'ROUND_CAP_TIEBREAKER';
}

export function simulateAction(
  state: GameState,
  playerId: string,
  action: ActionPayload
): SimulationResult {
  const check = validateAction(state, playerId, action);
  if (!check.valid) return { valid: false, reason: check.reason };

  const prevHpSum = state.units.reduce((s, u) => s + u.hp, 0);
  const prevPlayer = state.players.find((p) => p.id === playerId)!;
  const { state: nextState } = applyAction(state, playerId, action);
  const nextHpSum = nextState.units.reduce((s, u) => s + u.hp, 0);
  const nextPlayer = nextState.players.find((p) => p.id === playerId)!;

  return {
    valid: true,
    nextState,
    stateHash: computeStateHash(nextState),
    delta: {
      damageDealt: Math.max(0, prevHpSum - nextHpSum),
      rpDelta: nextPlayer.rp - prevPlayer.rp,
      aetherDelta: nextPlayer.aether - prevPlayer.aether,
      fallTriggered: false,
      voidShatterTriggered: false,
    },
  };
}

export function getLegalActions(state: GameState, playerId: string): ActionPayload[] {
  if (state.status !== 'ACTIVE') return [];
  const active = state.players[state.activePlayerIndex];
  if (!active || active.id !== playerId) return [];

  const actions: ActionPayload[] = [{ type: 'END_TURN' }];
  const myUnits = state.units.filter((u) => u.alive && u.ownerId === playerId);

  for (const unit of myUnits) {
    // Overclock
    if (validateAction(state, playerId, { type: 'OVERCLOCK', unitId: unit.id }).valid) {
      actions.push({ type: 'OVERCLOCK', unitId: unit.id });
    }
    // Moves & Attacks & Anchors
    for (const node of state.board.nodes) {
      if (validateAction(state, playerId, { type: 'MOVE', unitId: unit.id, targetNodeId: node.id }).valid) {
        actions.push({ type: 'MOVE', unitId: unit.id, targetNodeId: node.id });
      }
      if (validateAction(state, playerId, { type: 'ATTACK', unitId: unit.id, targetNodeId: node.id }).valid) {
        actions.push({ type: 'ATTACK', unitId: unit.id, targetNodeId: node.id });
      }
      if (validateAction(state, playerId, { type: 'ANCHOR_TILE', unitId: unit.id, targetNodeId: node.id }).valid) {
        actions.push({ type: 'ANCHOR_TILE', unitId: unit.id, targetNodeId: node.id });
      }
    }
  }

  return actions;
}

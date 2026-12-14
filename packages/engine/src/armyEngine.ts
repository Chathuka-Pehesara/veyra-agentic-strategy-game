import { generateBoardGraph } from './board';
import {
  buildDefaultFormation,
  TROOP_CATALOG,
  type TroopTypeId,
} from './troops';
import type { BoardBiome, BoardGraph } from './types';

export interface ArmyUnitState {
  id: string;
  ownerId: 'p1' | 'p2';
  troopId: TroopTypeId;
  nodeId: string;
  hp: number;
  maxHp: number;
  attack: number;
  visionRange: number;
  moveRange: number;
  level: number;
  alive: boolean;
  hasActedThisTurn: boolean;
}

export interface ArmyMatchState {
  matchId: string;
  status: 'ACTIVE' | 'FINISHED';
  round: number;
  activePlayerId: 'p1' | 'p2';
  actionsRemaining: number;
  board: BoardGraph;
  units: ArmyUnitState[];
  winnerPlayerId: 'p1' | 'p2' | null;
  lastSummary: string;
}

export function parseSquareCoords(nodeId: string): { r: number; c: number } | null {
  const parts = nodeId.split('_');
  if (parts[0] !== 'sq' || parts.length !== 3) return null;
  const r = Number(parts[1]);
  const c = Number(parts[2]);
  if (Number.isNaN(r) || Number.isNaN(c)) return null;
  return { r, c };
}

export function squareChebyshevDistance(aId: string, bId: string): number {
  const a = parseSquareCoords(aId);
  const b = parseSquareCoords(bId);
  if (!a || !b) return 999;
  return Math.max(Math.abs(a.r - b.r), Math.abs(a.c - b.c));
}

export function squareManhattanDistance(aId: string, bId: string): number {
  const a = parseSquareCoords(aId);
  const b = parseSquareCoords(bId);
  if (!a || !b) return 999;
  return Math.abs(a.r - b.r) + Math.abs(a.c - b.c);
}

export function createArmyMatch(options: {
  matchId?: string;
  seed?: string;
  biome?: BoardBiome;
  southFormation?: Record<string, TroopTypeId>;
  northFormation?: Record<string, TroopTypeId>;
} = {}): ArmyMatchState {
  const board = generateBoardGraph({
    seed: options.seed ?? 'ARMY-100',
    topology: 'SQUARE_100',
    biome: options.biome ?? 'STANDARD',
    playerCount: 2,
  });

  const south = options.southFormation ?? buildDefaultFormation('SOUTH');
  const north = options.northFormation ?? buildDefaultFormation('NORTH');
  const units: ArmyUnitState[] = [];

  for (const [nodeId, troopId] of Object.entries(south)) {
    const spec = TROOP_CATALOG[troopId];
    units.push({
      id: `p1_${nodeId}`,
      ownerId: 'p1',
      troopId,
      nodeId,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      attack: spec.attack,
      visionRange: spec.visionRange,
      moveRange: spec.moveRange,
      level: spec.level,
      alive: true,
      hasActedThisTurn: false,
    });
  }

  for (const [nodeId, troopId] of Object.entries(north)) {
    const spec = TROOP_CATALOG[troopId];
    units.push({
      id: `p2_${nodeId}`,
      ownerId: 'p2',
      troopId,
      nodeId,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      attack: spec.attack,
      visionRange: spec.visionRange,
      moveRange: spec.moveRange,
      level: spec.level,
      alive: true,
      hasActedThisTurn: false,
    });
  }

  return {
    matchId: options.matchId ?? 'army_match_1',
    status: 'ACTIVE',
    round: 1,
    activePlayerId: 'p1',
    actionsRemaining: 3,
    board,
    units,
    winnerPlayerId: null,
    lastSummary: '20v20 Battle Ready — Player 1 Turn 1 (3 Actions)',
  };
}

export function getTroopVisionSquares(board: BoardGraph, unit: ArmyUnitState): Set<string> {
  const res = new Set<string>();
  if (!unit.alive) return res;
  for (const n of board.nodes) {
    const d = squareChebyshevDistance(unit.nodeId, n.id);
    if (d > 0 && d <= unit.visionRange) {
      res.add(n.id);
    }
  }
  return res;
}

export function getTroopLegalMoves(state: ArmyMatchState, unitId: string): Set<string> {
  const res = new Set<string>();
  if (state.status !== 'ACTIVE' || state.actionsRemaining <= 0) return res;
  const unit = state.units.find((u) => u.id === unitId && u.alive);
  if (!unit || unit.ownerId !== state.activePlayerId || unit.hasActedThisTurn) return res;

  const occupied = new Set(state.units.filter((u) => u.alive).map((u) => u.nodeId));
  for (const n of state.board.nodes) {
    if (occupied.has(n.id) || n.stability === 'COLLAPSED') continue;
    const d = squareManhattanDistance(unit.nodeId, n.id);
    if (d >= 1 && d <= unit.moveRange) {
      res.add(n.id);
    }
  }
  return res;
}

export function getTroopLegalAttacks(state: ArmyMatchState, unitId: string): Set<string> {
  const res = new Set<string>();
  if (state.status !== 'ACTIVE' || state.actionsRemaining <= 0) return res;
  const unit = state.units.find((u) => u.id === unitId && u.alive);
  if (!unit || unit.ownerId !== state.activePlayerId || unit.hasActedThisTurn) return res;

  for (const enemy of state.units) {
    if (!enemy.alive || enemy.ownerId === unit.ownerId) continue;
    if (squareChebyshevDistance(unit.nodeId, enemy.nodeId) <= unit.visionRange) {
      res.add(enemy.nodeId);
    }
  }
  return res;
}

function checkArmyVictory(state: ArmyMatchState): void {
  const p1Alive = state.units.some((u) => u.alive && u.ownerId === 'p1');
  const p2Alive = state.units.some((u) => u.alive && u.ownerId === 'p2');
  if (!p2Alive) {
    state.status = 'FINISHED';
    state.winnerPlayerId = 'p1';
  } else if (!p1Alive) {
    state.status = 'FINISHED';
    state.winnerPlayerId = 'p2';
  }
}

/**
 * Moves a troop and automatically triggers Vision-Range Intercept combat
 * if it enters any opponent troop's vision/threat range.
 */
export function applyArmyMove(
  prevState: ArmyMatchState,
  playerId: 'p1' | 'p2',
  unitId: string,
  targetNodeId: string
): ArmyMatchState {
  if (prevState.status !== 'ACTIVE') throw new Error('Match is finished.');
  if (prevState.activePlayerId !== playerId) throw new Error('Not your turn.');
  const legal = getTroopLegalMoves(prevState, unitId);
  if (!legal.has(targetNodeId)) throw new Error('Illegal move destination.');

  const state = structuredClone(prevState);
  const unit = state.units.find((u) => u.id === unitId)!;
  unit.nodeId = targetNodeId;
  unit.hasActedThisTurn = true;
  state.actionsRemaining -= 1;

  // Vision-Range Intercept: if moving troop enters enemy vision range, enemy strikes!
  const interceptors = state.units
    .filter(
      (e) =>
        e.alive &&
        e.ownerId !== playerId &&
        squareChebyshevDistance(e.nodeId, targetNodeId) <= e.visionRange
    )
    .sort((a, b) => b.attack - a.attack);

  if (interceptors.length > 0) {
    const sentry = interceptors[0];
    unit.hp = Math.max(0, unit.hp - sentry.attack);
    if (unit.hp === 0) {
      unit.alive = false;
      state.lastSummary = `${TROOP_CATALOG[unit.troopId].name} entered ${TROOP_CATALOG[sentry.troopId].name}'s vision range and was KILLED (${sentry.attack} dmg)!`;
    } else {
      state.lastSummary = `${TROOP_CATALOG[unit.troopId].name} intercepted by ${TROOP_CATALOG[sentry.troopId].name} for ${sentry.attack} dmg (${unit.hp}/${unit.maxHp} HP left)`;
    }
  } else {
    state.lastSummary = `${TROOP_CATALOG[unit.troopId].name} advanced to ${targetNodeId}`;
  }

  checkArmyVictory(state);
  return state;
}

export function applyArmyAttack(
  prevState: ArmyMatchState,
  playerId: 'p1' | 'p2',
  unitId: string,
  targetNodeId: string
): ArmyMatchState {
  if (prevState.status !== 'ACTIVE') throw new Error('Match is finished.');
  if (prevState.activePlayerId !== playerId) throw new Error('Not your turn.');
  const legal = getTroopLegalAttacks(prevState, unitId);
  if (!legal.has(targetNodeId)) throw new Error('Target is out of vision/attack range.');

  const state = structuredClone(prevState);
  const unit = state.units.find((u) => u.id === unitId)!;
  const target = state.units.find((u) => u.alive && u.nodeId === targetNodeId)!;

  unit.hasActedThisTurn = true;
  state.actionsRemaining -= 1;

  target.hp = Math.max(0, target.hp - unit.attack);
  if (target.hp === 0) {
    target.alive = false;
    state.lastSummary = `${TROOP_CATALOG[unit.troopId].name} eliminated enemy ${TROOP_CATALOG[target.troopId].name}!`;
  } else {
    state.lastSummary = `${TROOP_CATALOG[unit.troopId].name} struck ${TROOP_CATALOG[target.troopId].name} for ${unit.attack} dmg (${target.hp}/${target.maxHp} HP)`;
  }

  checkArmyVictory(state);
  return state;
}

export function endArmyTurn(prevState: ArmyMatchState, playerId: 'p1' | 'p2'): ArmyMatchState {
  if (prevState.status !== 'ACTIVE') throw new Error('Match is finished.');
  if (prevState.activePlayerId !== playerId) throw new Error('Not your turn.');

  const state = structuredClone(prevState);
  const nextPlayer: 'p1' | 'p2' = playerId === 'p1' ? 'p2' : 'p1';
  if (nextPlayer === 'p1') state.round += 1;
  state.activePlayerId = nextPlayer;
  state.actionsRemaining = 3;
  for (const u of state.units) {
    u.hasActedThisTurn = false;
  }
  state.lastSummary = `Round ${state.round} — ${nextPlayer === 'p1' ? 'Player 1 (South)' : 'Opponent (North)'} Turn`;
  return state;
}

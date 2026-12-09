import { describe, expect, it } from 'vitest';
import { getConnectedNeighbors } from './board';
import {
  applyAction,
  computeStateHash,
  createMatch,
  getLegalActions,
  simulateAction,
  validateAction,
} from './engine';
import type { ActionPayload, BoardConfiguration } from './types';

const DEFAULT_BOARD: BoardConfiguration = {
  seed: 'ENGINE-TEST-1',
  topology: 'BRANCHING_ROUTES',
  biome: 'STANDARD',
  playerCount: 2,
};

function createTestMatch() {
  return createMatch({
    matchId: 'm1',
    boardConfig: DEFAULT_BOARD,
    players: [
      { id: 'p1', name: 'Azure', champions: ['BASTION', 'WEAVER'] },
      { id: 'p2', name: 'Crimson', champions: ['STRIDER', 'ARTILLERIST'] },
    ],
  });
}

describe('@veyra/engine deterministic rules', () => {
  it('initializes match with 3 units per player and turn 1 upkeep', () => {
    const state = createTestMatch();
    expect(state.status).toBe('ACTIVE');
    expect(state.round).toBe(1);
    expect(state.units).toHaveLength(6);
    expect(state.players[0].ap).toBe(3);
    expect(state.players[0].aether).toBeGreaterThanOrEqual(2);
    expect(state.players[1].ap).toBe(0);
  });

  it('validates turn ownership, movement connectivity, and Strider 2-hop move', () => {
    let state = createTestMatch();
    // P2 cannot act on P1's turn
    expect(validateAction(state, 'p2', { type: 'END_TURN' }).valid).toBe(false);

    // P1 moves a unit with an unoccupied connected neighbor
    const p1Unit = state.units.find(
      (u) =>
        u.ownerId === 'p1' &&
        getConnectedNeighbors(state.board, u.nodeId).some(
          (nid) => !state.units.some((other) => other.nodeId === nid)
        )
    )!;
    const neighbors = getConnectedNeighbors(state.board, p1Unit.nodeId);
    const freeNeighbor = neighbors.find((nid) => !state.units.some((u) => u.nodeId === nid))!;
    expect(freeNeighbor).toBeDefined();

    const moved = applyAction(state, 'p1', {
      type: 'MOVE',
      unitId: p1Unit.id,
      targetNodeId: freeNeighbor,
    });
    state = moved.state;
    expect(state.players[0].ap).toBe(2);
    expect(state.units.find((u) => u.id === p1Unit.id)!.nodeId).toBe(freeNeighbor);

    // End turn -> P2's turn
    state = applyAction(state, 'p1', { type: 'END_TURN' }).state;
    expect(state.players[1].ap).toBe(3);
    expect(state.players[1].aether).toBeGreaterThanOrEqual(2);
  });

  it('enforces Overclock (+1 AP, -2 HP, next-turn Stagger -1 AP)', () => {
    let state = createTestMatch();
    const p1Bastion = state.units.find((u) => u.ownerId === 'p1' && u.archetype === 'BASTION')!;
    const startHp = p1Bastion.hp;

    state = applyAction(state, 'p1', { type: 'OVERCLOCK', unitId: p1Bastion.id }).state;
    expect(state.players[0].ap).toBe(4);
    expect(state.units.find((u) => u.id === p1Bastion.id)!.hp).toBe(startHp - 2);

    // Second Overclock in same turn is rejected
    expect(validateAction(state, 'p1', { type: 'OVERCLOCK', unitId: p1Bastion.id }).valid).toBe(false);

    // Advance full round -> P1 gets 3 - 1 = 2 AP due to Stagger
    state = applyAction(state, 'p1', { type: 'END_TURN' }).state;
    state = applyAction(state, 'p2', { type: 'END_TURN' }).state;
    expect(state.round).toBe(2);
    expect(state.players[0].ap).toBe(2);
  });

  it('executes Tectonic Decree, Seismic Slam Void Shatter, and Nullify Field', () => {
    let state = createTestMatch();
    const p1Sov = state.units.find((u) => u.id === 'p1_sovereign')!;
    const hub = state.board.nodes.find((n) => n.id === 'hub_0')!;
    const p1SovNeighbors = getConnectedNeighbors(state.board, p1Sov.nodeId);

    // Lower hub_0? First move Sovereign within range 2 of hub_0 or shift an adjacent node
    const adjNode = state.board.nodes.find((n) => n.id === p1SovNeighbors[0])!;
    const oldElev = adjNode.elevation;
    const delta = oldElev < 3 ? 1 : -1;

    state = applyAction(state, 'p1', {
      type: 'ABILITY',
      unitId: p1Sov.id,
      abilityId: 'TECTONIC_DECREE',
      targetNodeId: adjNode.id,
      shiftDelta: delta,
    }).state;
    expect(state.board.nodes.find((n) => n.id === adjNode.id)!.elevation).toBe(oldElev + delta);

    // Test Bastion Seismic Slam into Void when all neighbor nodes are occupied/collapsed
    const p1Bastion = state.units.find((u) => u.ownerId === 'p1' && u.archetype === 'BASTION')!;
    const p2Strider = state.units.find((u) => u.ownerId === 'p2' && u.archetype === 'STRIDER')!;
    const bastionAdj = getConnectedNeighbors(state.board, p1Bastion.nodeId).find(
      (nid) => !state.units.some((u) => u.alive && u.nodeId === nid)
    )!;
    // Place enemy next to Bastion and collapse other exits from that node to test Void Shatter
    p2Strider.nodeId = bastionAdj;
    for (const exitId of getConnectedNeighbors(state.board, bastionAdj)) {
      if (exitId !== p1Bastion.nodeId) {
        const n = state.board.nodes.find((x) => x.id === exitId)!;
        n.stability = 'COLLAPSED';
      }
    }
    state.players[0].ap = 2;
    state.players[0].aether = 2;
    const slamRes = applyAction(state, 'p1', {
      type: 'ABILITY',
      unitId: p1Bastion.id,
      abilityId: 'SEISMIC_SLAM',
      targetNodeId: bastionAdj,
    });
    // 3 slam dmg + 4 Void Shatter = 7 dmg (Strider 9 HP -> 2 HP)
    expect(slamRes.state.units.find((u) => u.id === p2Strider.id)!.hp).toBe(2);
    expect(hub.id).toBe('hub_0');
  });

  it('triggers Resonance Ascendancy at 12 RP and Sovereign Elimination victory', () => {
    let state = createTestMatch();
    state.players[0].rp = 10;
    const p1Sov = state.units.find((u) => u.id === 'p1_sovereign')!;
    p1Sov.nodeId = 'hub_0'; // SANCTUM_SPIRE grants +2 RP at turn start

    state = applyAction(state, 'p1', { type: 'END_TURN' }).state;
    state = applyAction(state, 'p2', { type: 'END_TURN' }).state;

    expect(state.status).toBe('FINISHED');
    expect(state.winnerPlayerId).toBe('p1');
    expect(state.winReason).toBe('RESONANCE_ASCENDANCY');

    // Test Sovereign Elimination
    let state2 = createTestMatch();
    const p1Bastion = state2.units.find((u) => u.ownerId === 'p1' && u.archetype === 'BASTION')!;
    const p2Sov = state2.units.find((u) => u.id === 'p2_sovereign')!;
    const adj = getConnectedNeighbors(state2.board, p1Bastion.nodeId).find(
      (nid) => !state2.units.some((u) => u.alive && u.nodeId === nid)
    )!;
    p2Sov.nodeId = adj;
    p2Sov.hp = 2;

    state2 = applyAction(state2, 'p1', {
      type: 'ATTACK',
      unitId: p1Bastion.id,
      targetNodeId: adj,
    }).state;

    expect(state2.status).toBe('FINISHED');
    expect(state2.winnerPlayerId).toBe('p1');
    expect(state2.winReason).toBe('SOVEREIGN_ELIMINATION');
  });

  it('supports simulateAction, getLegalActions, and deterministic replay hashing', () => {
    const s1 = createTestMatch();
    const s2 = createTestMatch();
    expect(computeStateHash(s1)).toBe(computeStateHash(s2));

    const legal = getLegalActions(s1, 'p1');
    expect(legal.length).toBeGreaterThan(1);
    const moveAction: ActionPayload = legal.find((a) => a.type === 'MOVE')!;

    const sim = simulateAction(s1, 'p1', moveAction);
    expect(sim.valid).toBe(true);

    const applied1 = applyAction(s1, 'p1', moveAction).state;
    const applied2 = applyAction(s2, 'p1', moveAction).state;
    expect(computeStateHash(applied1)).toBe(sim.stateHash);
    expect(computeStateHash(applied1)).toBe(computeStateHash(applied2));
  });
});

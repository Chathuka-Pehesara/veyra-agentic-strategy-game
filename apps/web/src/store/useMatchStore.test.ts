import { beforeEach, describe, expect, it } from 'vitest';
import { useMatchStore } from './useMatchStore';

describe('useMatchStore (Engine <-> 3D Scene Integration)', () => {
  beforeEach(() => {
    useMatchStore.getState().startNewMatch({
      seed: 'INTEGRATION-1',
      topology: 'BRANCHING_ROUTES',
      biome: 'STANDARD',
      playerCount: 2,
    });
  });

  it('computes legal move targets for selected friendly unit and triggers walk animation', () => {
    const store = useMatchStore.getState();
    const movableUnit = store.gameState.units.find(
      (u) => u.ownerId === 'p1' && u.archetype === 'BASTION'
    )!;
    store.selectUnit(movableUnit.id);
    store.setActionMode('MOVE');

    const targets = useMatchStore.getState().getLegalTargetNodeIds();
    expect(targets.size).toBeGreaterThan(0);

    const firstTarget = Array.from(targets)[0];
    const ok = useMatchStore.getState().performAction({
      type: 'MOVE',
      unitId: movableUnit.id,
      targetNodeId: firstTarget,
    });

    expect(ok).toBe(true);
    expect(useMatchStore.getState().unitAnimations[movableUnit.id]).toBe('walk');
    expect(useMatchStore.getState().gameState.players[0].ap).toBe(2);
  });

  it('rejects illegal actions through @veyra/engine and sets lastError', () => {
    const ok = useMatchStore.getState().performAction({
      type: 'MOVE',
      unitId: 'p2_sovereign',
      targetNodeId: 'hub_0',
    });

    expect(ok).toBe(false);
    expect(useMatchStore.getState().lastError).toBeTruthy();
  });
});

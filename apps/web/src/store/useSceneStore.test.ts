import { beforeEach, describe, expect, it } from 'vitest';
import { useSceneStore } from './useSceneStore';

describe('useSceneStore (UI, Graph Board Config & Character Preview state)', () => {
  beforeEach(() => {
    useSceneStore.setState({
      selectedHexKey: null,
      hoveredHexKey: null,
      selectedUnitId: null,
      hoveredUnitId: null,
      graphicsQuality: 'standard',
      cameraResetTick: 0,
      boardConfig: {
        seed: 'VEYRA-01',
        topology: 'BRANCHING_ROUTES',
        biome: 'STANDARD',
        playerCount: 2,
      },
      previewAnimation: 'idle',
      viewMode: 'board',
      previewCharacterId: 'SOVEREIGN',
    });
  });

  it('tracks space and unit selection independently and clears both', () => {
    const store = useSceneStore.getState();
    store.selectHex('hub_0');
    store.selectUnit('unit_sovereign');

    expect(useSceneStore.getState().selectedHexKey).toBe('hub_0');
    expect(useSceneStore.getState().selectedUnitId).toBe('unit_sovereign');

    useSceneStore.getState().clearSelection();
    expect(useSceneStore.getState().selectedHexKey).toBeNull();
    expect(useSceneStore.getState().selectedUnitId).toBeNull();
  });

  it('updates board topology, character preview selection, and victory animation', () => {
    const store = useSceneStore.getState();
    store.setBoardConfig({ topology: 'CONNECTED_ISLANDS', biome: 'HIGHLAND', playerCount: 4 });
    store.setViewMode('character_preview');
    store.setPreviewCharacterId('WEAVER');
    store.setPreviewAnimation('victory');

    const updated = useSceneStore.getState();
    expect(updated.boardConfig.topology).toBe('CONNECTED_ISLANDS');
    expect(updated.boardConfig.biome).toBe('HIGHLAND');
    expect(updated.boardConfig.playerCount).toBe(4);
    expect(updated.viewMode).toBe('character_preview');
    expect(updated.previewCharacterId).toBe('WEAVER');
    expect(updated.previewAnimation).toBe('victory');

    store.randomizeSeed();
    expect(useSceneStore.getState().boardConfig.seed).not.toBe('VEYRA-01');
  });
});

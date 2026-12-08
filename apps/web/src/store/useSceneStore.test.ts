import { beforeEach, describe, expect, it } from 'vitest';
import { useSceneStore } from './useSceneStore';

describe('useSceneStore (UI, Board Config & Animation state)', () => {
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
        radius: 4,
        biome: 'STANDARD',
        playerCount: 2,
      },
      previewAnimation: 'idle',
    });
  });

  it('tracks hex and unit selection independently and clears both', () => {
    const store = useSceneStore.getState();
    store.selectHex('0,0');
    store.selectUnit('az_sovereign');

    expect(useSceneStore.getState().selectedHexKey).toBe('0,0');
    expect(useSceneStore.getState().selectedUnitId).toBe('az_sovereign');

    useSceneStore.getState().clearSelection();
    expect(useSceneStore.getState().selectedHexKey).toBeNull();
    expect(useSceneStore.getState().selectedUnitId).toBeNull();
  });

  it('updates board config, randomizes seed, and switches animation preview', () => {
    const store = useSceneStore.getState();
    store.setBoardConfig({ radius: 5, biome: 'HIGHLAND', playerCount: 4 });
    store.setPreviewAnimation('ability');

    const updated = useSceneStore.getState();
    expect(updated.boardConfig.radius).toBe(5);
    expect(updated.boardConfig.biome).toBe('HIGHLAND');
    expect(updated.boardConfig.playerCount).toBe(4);
    expect(updated.previewAnimation).toBe('ability');

    store.randomizeSeed();
    expect(useSceneStore.getState().boardConfig.seed).not.toBe('VEYRA-01');
  });
});

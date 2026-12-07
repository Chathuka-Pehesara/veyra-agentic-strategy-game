import { beforeEach, describe, expect, it } from 'vitest';
import { useSceneStore } from './useSceneStore';

describe('useSceneStore (UI & Camera state)', () => {
  beforeEach(() => {
    useSceneStore.setState({
      selectedHexKey: null,
      hoveredHexKey: null,
      selectedUnitId: null,
      hoveredUnitId: null,
      graphicsQuality: 'standard',
      cameraResetTick: 0,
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

  it('toggles graphics quality and increments camera reset tick', () => {
    const store = useSceneStore.getState();
    store.setGraphicsQuality('low');
    store.triggerCameraReset();

    expect(useSceneStore.getState().graphicsQuality).toBe('low');
    expect(useSceneStore.getState().cameraResetTick).toBe(1);
  });
});

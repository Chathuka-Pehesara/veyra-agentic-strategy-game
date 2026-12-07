import { create } from 'zustand';

export type GraphicsQuality = 'low' | 'standard';

interface SceneState {
  selectedHexKey: string | null;
  hoveredHexKey: string | null;
  selectedUnitId: string | null;
  hoveredUnitId: string | null;
  graphicsQuality: GraphicsQuality;
  cameraResetTick: number;

  selectHex: (key: string | null) => void;
  setHoveredHex: (key: string | null) => void;
  selectUnit: (id: string | null) => void;
  setHoveredUnit: (id: string | null) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  triggerCameraReset: () => void;
  clearSelection: () => void;
}

export const useSceneStore = create<SceneState>((set) => ({
  selectedHexKey: null,
  hoveredHexKey: null,
  selectedUnitId: null,
  hoveredUnitId: null,
  graphicsQuality: 'standard',
  cameraResetTick: 0,

  selectHex: (key) => set({ selectedHexKey: key }),
  setHoveredHex: (key) => set({ hoveredHexKey: key }),
  selectUnit: (id) => set({ selectedUnitId: id }),
  setHoveredUnit: (id) => set({ hoveredUnitId: id }),
  setGraphicsQuality: (quality) => set({ graphicsQuality: quality }),
  triggerCameraReset: () => set((s) => ({ cameraResetTick: s.cameraResetTick + 1 })),
  clearSelection: () => set({ selectedHexKey: null, selectedUnitId: null }),
}));

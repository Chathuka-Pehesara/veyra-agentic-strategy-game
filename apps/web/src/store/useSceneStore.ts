import { create } from 'zustand';
import type { BoardConfiguration } from '@/board/BoardTypes';
import type { CharacterAnimationName, CharacterId } from '@/characters/CharacterAppearance';

export type GraphicsQuality = 'low' | 'standard';
export type SceneViewMode = 'play' | 'board' | 'character_preview';
export type ScreenMode = 'menu' | 'in_game';
export type MenuGameModeCard = 'classic' | 'dynamic' | 'ai_challenge';
export type MenuModalKind =
  | null
  | 'options'
  | 'multiplayer'
  | 'ai'
  | 'achievements'
  | 'leaderboard';

interface SceneState {
  screenMode: ScreenMode;
  selectedGameMode: MenuGameModeCard;
  activeMenuModal: MenuModalKind;
  selectedHexKey: string | null;
  hoveredHexKey: string | null;
  selectedUnitId: string | null;
  hoveredUnitId: string | null;
  graphicsQuality: GraphicsQuality;
  cameraResetTick: number;
  boardConfig: BoardConfiguration;
  previewAnimation: CharacterAnimationName;
  viewMode: SceneViewMode;
  previewCharacterId: CharacterId;

  setScreenMode: (mode: ScreenMode) => void;
  setSelectedGameMode: (mode: MenuGameModeCard) => void;
  setActiveMenuModal: (modal: MenuModalKind) => void;
  selectHex: (key: string | null) => void;
  setHoveredHex: (key: string | null) => void;
  selectUnit: (id: string | null) => void;
  setHoveredUnit: (id: string | null) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  triggerCameraReset: () => void;
  clearSelection: () => void;
  setBoardConfig: (partial: Partial<BoardConfiguration>) => void;
  randomizeSeed: () => void;
  setPreviewAnimation: (anim: CharacterAnimationName) => void;
  setViewMode: (mode: SceneViewMode) => void;
  setPreviewCharacterId: (id: CharacterId) => void;
}

export const useSceneStore = create<SceneState>((set) => ({
  screenMode: 'menu',
  selectedGameMode: 'classic',
  activeMenuModal: null,
  selectedHexKey: null,
  hoveredHexKey: null,
  selectedUnitId: null,
  hoveredUnitId: null,
  graphicsQuality: 'standard',
  cameraResetTick: 0,
  boardConfig: {
    seed: 'VEYRA-01',
    topology: 'SQUARE_100',
    biome: 'STANDARD',
    playerCount: 2,
  },
  previewAnimation: 'idle',
  viewMode: 'play',
  previewCharacterId: 'SOVEREIGN',

  setScreenMode: (screenMode) => set({ screenMode, activeMenuModal: null }),
  setSelectedGameMode: (selectedGameMode) => set({ selectedGameMode }),
  setActiveMenuModal: (activeMenuModal) => set({ activeMenuModal }),
  selectHex: (key) => set({ selectedHexKey: key }),
  setHoveredHex: (key) => set({ hoveredHexKey: key }),
  selectUnit: (id) => set({ selectedUnitId: id }),
  setHoveredUnit: (id) => set({ hoveredUnitId: id }),
  setGraphicsQuality: (quality) => set({ graphicsQuality: quality }),
  triggerCameraReset: () => set((s) => ({ cameraResetTick: s.cameraResetTick + 1 })),
  clearSelection: () => set({ selectedHexKey: null, selectedUnitId: null }),
  setBoardConfig: (partial) =>
    set((s) => ({
      boardConfig: { ...s.boardConfig, ...partial },
      selectedHexKey: null,
      selectedUnitId: null,
    })),
  randomizeSeed: () =>
    set((s) => ({
      boardConfig: {
        ...s.boardConfig,
        seed: `VEYRA-${Math.floor(1000 + Math.random() * 9000)}`,
      },
      selectedHexKey: null,
      selectedUnitId: null,
    })),
  setPreviewAnimation: (previewAnimation) => set({ previewAnimation }),
  setViewMode: (viewMode) => set({ viewMode }),
  setPreviewCharacterId: (previewCharacterId) => set({ previewCharacterId }),
}));

import { create } from 'zustand';
import {
  applyArmyAttack,
  applyArmyMove,
  buildDefaultFormation,
  createArmyMatch,
  endArmyTurn,
  getHomeSquareIds,
  getTroopLegalAttacks,
  getTroopLegalMoves,
  getTroopVisionSquares,
  TROOP_CATALOG,
  validateFormation,
  type ArmyMatchState,
  type TroopTypeId,
} from '@veyra/engine';
import type { CharacterAnimationName } from '@/characters/CharacterAppearance';

export type ArmyPhase = 'formation' | 'battle';
export type ArmyActionMode = 'MOVE' | 'ATTACK';

interface ArmyStoreState {
  phase: ArmyPhase;
  gold: number;
  unlockedTroops: TroopTypeId[];
  southFormation: Record<string, TroopTypeId>;
  northFormation: Record<string, TroopTypeId>;
  selectedBarracksTroop: TroopTypeId;
  armyState: ArmyMatchState;
  selectedUnitId: string | null;
  actionMode: ArmyActionMode;
  unitAnimations: Record<string, CharacterAnimationName>;
  lastError: string | null;

  setPhase: (phase: ArmyPhase) => void;
  setSelectedBarracksTroop: (troopId: TroopTypeId) => void;
  unlockTroop: (troopId: TroopTypeId) => boolean;
  placeTroopOnHomeSquare: (nodeId: string) => boolean;
  startBattle: () => void;
  selectUnit: (unitId: string | null) => void;
  setActionMode: (mode: ArmyActionMode) => void;
  moveSelectedUnit: (targetNodeId: string) => boolean;
  attackWithSelectedUnit: (targetNodeId: string) => boolean;
  endTurn: () => void;
  getHighlightedSquares: () => {
    moves: Set<string>;
    attacks: Set<string>;
    vision: Set<string>;
    homeZone: Set<string>;
  };
}

const defaultSouth = buildDefaultFormation('SOUTH');
const defaultNorth = buildDefaultFormation('NORTH');

export const useArmyStore = create<ArmyStoreState>((set, get) => ({
  phase: 'formation',
  gold: 1200,
  unlockedTroops: ['INFANTRY', 'ARCHER', 'PIKEMAN'],
  southFormation: defaultSouth,
  northFormation: defaultNorth,
  selectedBarracksTroop: 'INFANTRY',
  armyState: createArmyMatch({ southFormation: defaultSouth, northFormation: defaultNorth }),
  selectedUnitId: null,
  actionMode: 'MOVE',
  unitAnimations: {},
  lastError: null,

  setPhase: (phase) => set({ phase, lastError: null }),

  setSelectedBarracksTroop: (selectedBarracksTroop) =>
    set({ selectedBarracksTroop, lastError: null }),

  unlockTroop: (troopId) => {
    const { gold, unlockedTroops } = get();
    if (unlockedTroops.includes(troopId)) return true;
    const cost = TROOP_CATALOG[troopId].unlockCost;
    if (gold < cost) {
      set({ lastError: `Need ${cost} gold to unlock ${TROOP_CATALOG[troopId].name}.` });
      return false;
    }
    set({
      gold: gold - cost,
      unlockedTroops: [...unlockedTroops, troopId],
      selectedBarracksTroop: troopId,
      lastError: null,
    });
    return true;
  },

  placeTroopOnHomeSquare: (nodeId) => {
    const { southFormation, selectedBarracksTroop, unlockedTroops, northFormation } = get();
    if (!unlockedTroops.includes(selectedBarracksTroop)) {
      set({ lastError: `Unlock ${TROOP_CATALOG[selectedBarracksTroop].name} first.` });
      return false;
    }
    const candidate = { ...southFormation, [nodeId]: selectedBarracksTroop };
    const check = validateFormation(candidate, new Set(unlockedTroops), 'SOUTH');
    if (!check.valid) {
      set({ lastError: check.errors[0] });
      return false;
    }
    const updatedMatch = createArmyMatch({
      southFormation: candidate,
      northFormation,
    });
    set({
      southFormation: candidate,
      armyState: updatedMatch,
      lastError: null,
    });
    return true;
  },

  startBattle: () => {
    const { southFormation, northFormation } = get();
    set({
      phase: 'battle',
      armyState: createArmyMatch({ southFormation, northFormation }),
      selectedUnitId: null,
      actionMode: 'MOVE',
      unitAnimations: {},
      lastError: null,
    });
  },

  selectUnit: (selectedUnitId) => set({ selectedUnitId, lastError: null }),

  setActionMode: (actionMode) => set({ actionMode, lastError: null }),

  moveSelectedUnit: (targetNodeId) => {
    const { armyState, selectedUnitId } = get();
    if (!selectedUnitId) return false;
    try {
      const next = applyArmyMove(armyState, armyState.activePlayerId, selectedUnitId, targetNodeId);
      const nextAnims: Record<string, CharacterAnimationName> = { [selectedUnitId]: 'walk' };
      if (next.status === 'FINISHED' && next.winnerPlayerId) {
        for (const u of next.units) {
          if (u.alive && u.ownerId === next.winnerPlayerId) nextAnims[u.id] = 'victory';
        }
      } else {
        setTimeout(() => {
          if (get().armyState.status === 'ACTIVE') {
            set((s) => ({ unitAnimations: { ...s.unitAnimations, [selectedUnitId]: 'idle' } }));
          }
        }, 850);
      }
      set({ armyState: next, unitAnimations: nextAnims, lastError: null });
      return true;
    } catch (err) {
      set({ lastError: err instanceof Error ? err.message : 'Illegal move.' });
      return false;
    }
  },

  attackWithSelectedUnit: (targetNodeId) => {
    const { armyState, selectedUnitId } = get();
    if (!selectedUnitId) return false;
    try {
      const next = applyArmyAttack(armyState, armyState.activePlayerId, selectedUnitId, targetNodeId);
      const nextAnims: Record<string, CharacterAnimationName> = { [selectedUnitId]: 'ability' };
      if (next.status === 'FINISHED' && next.winnerPlayerId) {
        for (const u of next.units) {
          if (u.alive && u.ownerId === next.winnerPlayerId) nextAnims[u.id] = 'victory';
        }
      } else {
        setTimeout(() => {
          if (get().armyState.status === 'ACTIVE') {
            set((s) => ({ unitAnimations: { ...s.unitAnimations, [selectedUnitId]: 'idle' } }));
          }
        }, 850);
      }
      set({ armyState: next, unitAnimations: nextAnims, lastError: null });
      return true;
    } catch (err) {
      set({ lastError: err instanceof Error ? err.message : 'Illegal attack.' });
      return false;
    }
  },

  endTurn: () => {
    const { armyState } = get();
    if (armyState.status !== 'ACTIVE') return;
    const next = endArmyTurn(armyState, armyState.activePlayerId);
    set({ armyState: next, selectedUnitId: null, lastError: null });
  },

  getHighlightedSquares: () => {
    const { phase, armyState, selectedUnitId } = get();
    if (phase === 'formation') {
      return {
        moves: new Set<string>(),
        attacks: new Set<string>(),
        vision: new Set<string>(),
        homeZone: new Set(getHomeSquareIds('SOUTH')),
      };
    }
    if (!selectedUnitId) {
      return {
        moves: new Set<string>(),
        attacks: new Set<string>(),
        vision: new Set<string>(),
        homeZone: new Set<string>(),
      };
    }
    const unit = armyState.units.find((u) => u.id === selectedUnitId && u.alive);
    return {
      moves: getTroopLegalMoves(armyState, selectedUnitId),
      attacks: getTroopLegalAttacks(armyState, selectedUnitId),
      vision: unit ? getTroopVisionSquares(armyState.board, unit) : new Set<string>(),
      homeZone: new Set<string>(),
    };
  },
}));

import { create } from 'zustand';
import {
  applyAction,
  computeStateHash,
  createMatch,
  getLegalActions,
  validateAction,
  type ActionPayload,
  type BoardConfiguration,
  type GameState,
} from '@veyra/engine';
import type { CharacterAnimationName } from '@/characters/CharacterAppearance';

export type MatchActionMode =
  | 'MOVE'
  | 'ATTACK'
  | 'SHIFT_UP'
  | 'SHIFT_DOWN'
  | 'ANCHOR_TILE'
  | 'ABILITY';

interface MatchStoreState {
  gameState: GameState;
  selectedUnitId: string | null;
  actionMode: MatchActionMode;
  unitAnimations: Record<string, CharacterAnimationName>;
  lastMessage: string | null;
  lastError: string | null;
  stateHash: string;

  startNewMatch: (boardConfig: BoardConfiguration) => void;
  selectUnit: (unitId: string | null) => void;
  setActionMode: (mode: MatchActionMode) => void;
  performAction: (action: ActionPayload) => boolean;
  getLegalTargetNodeIds: () => Set<string>;
}

function buildInitialMatch(boardConfig: BoardConfiguration): GameState {
  const playerConfigs = [
    { id: 'p1', name: 'Azure', champions: ['BASTION', 'WEAVER'] as ['BASTION', 'WEAVER'] },
    { id: 'p2', name: 'Crimson', champions: ['STRIDER', 'ARTILLERIST'] as ['STRIDER', 'ARTILLERIST'] },
    { id: 'p3', name: 'Emerald', champions: ['WARDEN', 'STRIDER'] as ['WARDEN', 'STRIDER'] },
    { id: 'p4', name: 'Amber', champions: ['BASTION', 'ARTILLERIST'] as ['BASTION', 'ARTILLERIST'] },
  ].slice(0, boardConfig.playerCount);

  return createMatch({
    matchId: `match_${boardConfig.seed}`,
    boardConfig,
    players: playerConfigs,
  });
}

const DEFAULT_CONFIG: BoardConfiguration = {
  seed: 'VEYRA-01',
  topology: 'BRANCHING_ROUTES',
  biome: 'STANDARD',
  playerCount: 2,
};

const initialGame = buildInitialMatch(DEFAULT_CONFIG);

export const useMatchStore = create<MatchStoreState>((set, get) => ({
  gameState: initialGame,
  selectedUnitId: null,
  actionMode: 'MOVE',
  unitAnimations: {},
  lastMessage: 'Match started — Azure Turn 1',
  lastError: null,
  stateHash: computeStateHash(initialGame),

  startNewMatch: (boardConfig) => {
    const next = buildInitialMatch(boardConfig);
    set({
      gameState: next,
      selectedUnitId: null,
      actionMode: 'MOVE',
      unitAnimations: {},
      lastMessage: `New ${boardConfig.topology} match started`,
      lastError: null,
      stateHash: computeStateHash(next),
    });
  },

  selectUnit: (unitId) => set({ selectedUnitId: unitId, lastError: null }),

  setActionMode: (actionMode) => set({ actionMode, lastError: null }),

  performAction: (action) => {
    const { gameState } = get();
    const activePlayer = gameState.players[gameState.activePlayerIndex];
    if (!activePlayer) return false;

    const check = validateAction(gameState, activePlayer.id, action);
    if (!check.valid) {
      set({ lastError: check.reason ?? 'Illegal action.' });
      return false;
    }

    const { state: nextState, event } = applyAction(gameState, activePlayer.id, action);
    const nextAnims: Record<string, CharacterAnimationName> = {};

    if (nextState.status === 'FINISHED' && nextState.winnerPlayerId) {
      for (const u of nextState.units) {
        if (u.alive && u.ownerId === nextState.winnerPlayerId) {
          nextAnims[u.id] = 'victory';
        }
      }
    } else if (action.unitId) {
      nextAnims[action.unitId] =
        action.type === 'MOVE' || action.abilityId === 'PHASE_STEP' ? 'walk' : 'ability';

      // Return unit to idle after brief animation window
      const animUnitId = action.unitId;
      setTimeout(() => {
        const current = get().gameState;
        if (current.status === 'ACTIVE') {
          set((s) => ({
            unitAnimations: { ...s.unitAnimations, [animUnitId]: 'idle' },
          }));
        }
      }, 950);
    }

    set({
      gameState: nextState,
      unitAnimations: nextAnims,
      lastMessage: event.summary,
      lastError: null,
      stateHash: computeStateHash(nextState),
      selectedUnitId:
        action.type === 'END_TURN' ? null : get().selectedUnitId,
    });
    return true;
  },

  getLegalTargetNodeIds: () => {
    const { gameState, selectedUnitId, actionMode } = get();
    const activePlayer = gameState.players[gameState.activePlayerIndex];
    if (!activePlayer || !selectedUnitId || gameState.status !== 'ACTIVE') {
      return new Set<string>();
    }

    const legal = new Set<string>();
    if (actionMode === 'MOVE') {
      for (const a of getLegalActions(gameState, activePlayer.id)) {
        if (a.type === 'MOVE' && a.unitId === selectedUnitId && a.targetNodeId) {
          legal.add(a.targetNodeId);
        }
      }
      return legal;
    }

    for (const node of gameState.board.nodes) {
      let candidate: ActionPayload | null = null;
      if (actionMode === 'ATTACK') {
        candidate = { type: 'ATTACK', unitId: selectedUnitId, targetNodeId: node.id };
      } else if (actionMode === 'SHIFT_UP') {
        candidate = { type: 'SHIFT_TILE', unitId: selectedUnitId, targetNodeId: node.id, shiftDelta: 1 };
      } else if (actionMode === 'SHIFT_DOWN') {
        candidate = { type: 'SHIFT_TILE', unitId: selectedUnitId, targetNodeId: node.id, shiftDelta: -1 };
      } else if (actionMode === 'ANCHOR_TILE') {
        candidate = { type: 'ANCHOR_TILE', unitId: selectedUnitId, targetNodeId: node.id };
      } else if (actionMode === 'ABILITY') {
        const unit = gameState.units.find((u) => u.id === selectedUnitId);
        if (unit?.archetype === 'BASTION') {
          candidate = { type: 'ABILITY', unitId: selectedUnitId, abilityId: 'SEISMIC_SLAM', targetNodeId: node.id };
        } else if (unit?.archetype === 'WEAVER') {
          candidate = { type: 'ABILITY', unitId: selectedUnitId, abilityId: 'SIPHON_PULSE', targetNodeId: node.id };
        } else if (unit?.archetype === 'STRIDER') {
          candidate = { type: 'ABILITY', unitId: selectedUnitId, abilityId: 'PHASE_STEP', targetNodeId: node.id };
        } else if (unit?.archetype === 'ARTILLERIST') {
          candidate = { type: 'ABILITY', unitId: selectedUnitId, abilityId: 'ARC_MORTAR', targetNodeId: node.id };
        } else if (unit?.archetype === 'WARDEN') {
          candidate = { type: 'ABILITY', unitId: selectedUnitId, abilityId: 'AEGIS_LINK', targetNodeId: node.id };
        } else if (unit?.archetype === 'SOVEREIGN') {
          candidate = { type: 'ABILITY', unitId: selectedUnitId, abilityId: 'TECTONIC_DECREE', targetNodeId: node.id, shiftDelta: 1 };
        }
      }

      if (candidate && validateAction(gameState, activePlayer.id, candidate).valid) {
        legal.add(node.id);
      }
    }

    return legal;
  },
}));

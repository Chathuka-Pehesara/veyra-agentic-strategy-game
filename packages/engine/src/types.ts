export type BoardTopology =
  | 'SQUARE_100'
  | 'BRANCHING_ROUTES'
  | 'CIRCULAR_ROUTES'
  | 'CONNECTED_ISLANDS'
  | 'MODULAR_PLATFORMS';

export type BoardSpaceType =
  | 'BASALT'
  | 'AETHER_VEIN'
  | 'SANCTUM_SPIRE'
  | 'FORGE_PAD'
  | 'FISSURE'
  | 'BASTION_START';

export type BoardConnectionType = 'ADJACENT' | 'BRIDGE' | 'RAMP' | 'PORTAL';

export type BoardBiome = 'STANDARD' | 'TECTONIC' | 'HIGHLAND' | 'AETHER_STORM';

export type ElevationTier = 1 | 2 | 3;

export type NodeStability = 'NORMAL' | 'CRACKED' | 'COLLAPSED';

export interface BoardNode {
  id: string;
  label: string;
  position: { x: number; y: number; z: number };
  elevation: ElevationTier;
  spaceType: BoardSpaceType;
  clusterId: string;
  isStartNode: boolean;
  playerSlot?: number;
  stability: NodeStability;
  anchored: boolean;
  nullifiedUntilRound?: number;
  hasAetherCore?: boolean;
}

export interface BoardConnection {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  connectionType: BoardConnectionType;
  bidirectional: boolean;
  traversalCost: number;
}

export interface BoardConfiguration {
  seed: string;
  topology: BoardTopology;
  biome: BoardBiome;
  playerCount: 2 | 3 | 4;
}

export interface BoardGraph {
  config: BoardConfiguration;
  nodes: BoardNode[];
  connections: BoardConnection[];
  startNodeIds: string[];
  objectiveNodeIds: string[];
}

export type UnitArchetype =
  | 'SOVEREIGN'
  | 'BASTION'
  | 'WEAVER'
  | 'STRIDER'
  | 'ARTILLERIST'
  | 'WARDEN';

export type ChampionArchetype = Exclude<UnitArchetype, 'SOVEREIGN'>;

export interface UnitState {
  id: string;
  ownerId: string;
  archetype: UnitArchetype;
  nodeId: string;
  hp: number;
  maxHp: number;
  shield: number;
  baseAttack: number;
  rangeMin: number;
  rangeMax: number;
  staggered: boolean;
  overclockedThisTurn: boolean;
  immuneToKnockbackUntilRound?: number;
  carryingCore: boolean;
  alive: boolean;
}

export interface PlayerState {
  id: string;
  name: string;
  seatIndex: number;
  ap: number;
  aether: number;
  rp: number;
  eliminated: boolean;
  pendingStaggerPenalty: number;
}

export type WinReason =
  | 'RESONANCE_ASCENDANCY'
  | 'SOVEREIGN_ELIMINATION'
  | 'ROUND_CAP_TIEBREAKER';

export type AbilityId =
  | 'TECTONIC_DECREE'
  | 'SEISMIC_SLAM'
  | 'ANCHOR_STANCE'
  | 'SIPHON_PULSE'
  | 'BRIDGE_SHIFT'
  | 'PHASE_STEP'
  | 'ARC_MORTAR'
  | 'AEGIS_LINK'
  | 'NULLIFY_FIELD';

export type ActionType =
  | 'MOVE'
  | 'ATTACK'
  | 'ABILITY'
  | 'SHIFT_TILE'
  | 'ANCHOR_TILE'
  | 'OVERCLOCK'
  | 'END_TURN';

export interface ActionPayload {
  type: ActionType;
  unitId?: string;
  targetNodeId?: string;
  secondaryNodeId?: string;
  abilityId?: AbilityId;
  shiftDelta?: 1 | -1;
}

export interface ActionEvent {
  sequenceNum: number;
  round: number;
  playerId: string;
  action: ActionPayload;
  summary: string;
}

export interface GameState {
  matchId: string;
  status: 'ACTIVE' | 'FINISHED';
  round: number;
  maxRounds: number;
  activePlayerIndex: number;
  turnNumber: number;
  board: BoardGraph;
  players: PlayerState[];
  units: UnitState[];
  winnerPlayerId: string | null;
  winReason: WinReason | null;
  actionLog: ActionEvent[];
}

export interface ActionValidationResult {
  valid: boolean;
  reason?: string;
}

export interface SimulationResult {
  valid: boolean;
  reason?: string;
  nextState?: GameState;
  stateHash?: string;
  delta?: {
    damageDealt: number;
    rpDelta: number;
    aetherDelta: number;
    fallTriggered: boolean;
    voidShatterTriggered: boolean;
  };
}

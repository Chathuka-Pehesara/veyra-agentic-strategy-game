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

export interface BoardNode {
  id: string;
  label: string;
  position: { x: number; y: number; z: number };
  elevation: ElevationTier;
  spaceType: BoardSpaceType;
  clusterId: string;
  isStartNode: boolean;
  playerSlot?: number;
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

export type BoardRuleValidator = (graph: BoardGraph) => string[];

export interface BoardValidationResult {
  valid: boolean;
  errors: string[];
  nodeCount: number;
  connectionCount: number;
  reachableStartCount: number;
  averageDegree: number;
}

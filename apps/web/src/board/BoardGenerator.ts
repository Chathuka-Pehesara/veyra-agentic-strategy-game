import type {
  BoardBiome,
  BoardConfiguration,
  BoardConnection,
  BoardConnectionType,
  BoardGraph,
  BoardNode,
  BoardSpaceType,
  ElevationTier,
} from './BoardTypes';

const TIER_Y: Record<ElevationTier, number> = {
  1: 0.22,
  2: 0.56,
  3: 0.94,
};

function hashSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: string): () => number {
  let a = hashSeed(seed) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickSpaceType(rng: () => number, biome: BoardBiome): BoardSpaceType {
  const r = rng();
  if (biome === 'AETHER_STORM') {
    if (r < 0.36) return 'AETHER_VEIN';
    if (r < 0.5) return 'FORGE_PAD';
    if (r < 0.65) return 'FISSURE';
    return 'BASALT';
  }
  if (biome === 'TECTONIC') {
    if (r < 0.32) return 'FISSURE';
    if (r < 0.48) return 'AETHER_VEIN';
    if (r < 0.6) return 'FORGE_PAD';
    return 'BASALT';
  }
  if (biome === 'HIGHLAND') {
    if (r < 0.24) return 'AETHER_VEIN';
    if (r < 0.42) return 'FORGE_PAD';
    if (r < 0.5) return 'FISSURE';
    return 'BASALT';
  }
  if (r < 0.22) return 'AETHER_VEIN';
  if (r < 0.36) return 'FORGE_PAD';
  if (r < 0.5) return 'FISSURE';
  return 'BASALT';
}

function pickElevation(rng: () => number, biome: BoardBiome, defaultTier: ElevationTier): ElevationTier {
  const r = rng();
  if (biome === 'HIGHLAND') {
    return r < 0.45 ? 3 : 2;
  }
  if (biome === 'TECTONIC') {
    return r < 0.35 ? 1 : r < 0.7 ? 2 : 3;
  }
  return defaultTier;
}

class GraphBuilder {
  public nodes: BoardNode[] = [];
  public connections: BoardConnection[] = [];
  public startNodeIds: string[] = [];
  public objectiveNodeIds: string[] = [];
  private edgeKeys = new Set<string>();

  public addNode(
    id: string,
    label: string,
    x: number,
    z: number,
    elevation: ElevationTier,
    spaceType: BoardSpaceType,
    clusterId: string,
    isStartNode = false,
    playerSlot?: number
  ): void {
    this.nodes.push({
      id,
      label,
      position: { x, y: TIER_Y[elevation], z },
      elevation,
      spaceType,
      clusterId,
      isStartNode,
      playerSlot,
    });
    if (isStartNode) this.startNodeIds.push(id);
    if (spaceType === 'SANCTUM_SPIRE') this.objectiveNodeIds.push(id);
  }

  public connect(
    fromNodeId: string,
    toNodeId: string,
    connectionType: BoardConnectionType = 'ADJACENT',
    traversalCost = 1,
    bidirectional = true
  ): void {
    if (fromNodeId === toNodeId) return;
    const key =
      fromNodeId < toNodeId ? `${fromNodeId}::${toNodeId}` : `${toNodeId}::${fromNodeId}`;
    if (this.edgeKeys.has(key)) return;
    this.edgeKeys.add(key);

    this.connections.push({
      id: `edge_${this.connections.length + 1}`,
      fromNodeId,
      toNodeId,
      connectionType,
      bidirectional,
      traversalCost,
    });
  }
}

/**
 * Generates adaptive graph-based boards for four distinct topologies.
 */
export class BoardGenerator {
  public static generate(config: BoardConfiguration): BoardGraph {
    const rng = createRng(
      `${config.seed}:${config.topology}:${config.biome}:${config.playerCount}`
    );

    const builder = new GraphBuilder();

    switch (config.topology) {
      case 'BRANCHING_ROUTES':
        BoardGenerator.buildBranchingRoutes(builder, config, rng);
        break;
      case 'CIRCULAR_ROUTES':
        BoardGenerator.buildCircularRoutes(builder, config, rng);
        break;
      case 'CONNECTED_ISLANDS':
        BoardGenerator.buildConnectedIslands(builder, config, rng);
        break;
      case 'MODULAR_PLATFORMS':
        BoardGenerator.buildModularPlatforms(builder, config, rng);
        break;
    }

    return {
      config,
      nodes: builder.nodes,
      connections: builder.connections,
      startNodeIds: builder.startNodeIds,
      objectiveNodeIds: builder.objectiveNodeIds,
    };
  }

  /**
   * 1. Branching Routes: Central Sanctum hub with diverging player lanes & lateral flank forks.
   */
  private static buildBranchingRoutes(
    b: GraphBuilder,
    config: BoardConfiguration,
    rng: () => number
  ): void {
    b.addNode('hub_0', 'Central Sanctum', 0, 0, 3, 'SANCTUM_SPIRE', 'center');

    const branches = config.playerCount;
    for (let i = 0; i < branches; i++) {
      const angle = (i / branches) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const perpX = -sin;
      const perpZ = cos;

      const innerId = `b${i}_inner`;
      const midId = `b${i}_mid`;
      const leftForkId = `b${i}_fork_l`;
      const rightForkId = `b${i}_fork_r`;
      const startId = `start_p${i}`;

      b.addNode(
        innerId,
        `Inner Approach ${i + 1}`,
        cos * 2.0,
        sin * 2.0,
        pickElevation(rng, config.biome, 2),
        pickSpaceType(rng, config.biome),
        `branch_${i}`
      );
      b.addNode(
        midId,
        `Crossroads ${i + 1}`,
        cos * 3.8,
        sin * 3.8,
        pickElevation(rng, config.biome, 2),
        'AETHER_VEIN',
        `branch_${i}`
      );
      b.addNode(
        leftForkId,
        `West Flank ${i + 1}`,
        cos * 3.1 + perpX * 1.65,
        sin * 3.1 + perpZ * 1.65,
        pickElevation(rng, config.biome, 1),
        pickSpaceType(rng, config.biome),
        `branch_${i}`
      );
      b.addNode(
        rightForkId,
        `East Flank ${i + 1}`,
        cos * 3.1 - perpX * 1.65,
        sin * 3.1 - perpZ * 1.65,
        pickElevation(rng, config.biome, 1),
        'FORGE_PAD',
        `branch_${i}`
      );
      b.addNode(
        startId,
        `Bastion P${i + 1}`,
        cos * 5.6,
        sin * 5.6,
        2,
        'BASTION_START',
        `branch_${i}`,
        true,
        i
      );

      b.connect('hub_0', innerId, 'RAMP', 1);
      b.connect(innerId, midId, 'ADJACENT', 1);
      b.connect(midId, startId, 'ADJACENT', 1);
      b.connect(midId, leftForkId, 'ADJACENT', 1);
      b.connect(midId, rightForkId, 'ADJACENT', 1);
      b.connect(leftForkId, innerId, 'ADJACENT', 1);
      b.connect(rightForkId, innerId, 'ADJACENT', 1);
    }

    // Cross-branch flank bridges
    for (let i = 0; i < branches; i++) {
      const next = (i + 1) % branches;
      b.connect(`b${i}_fork_l`, `b${next}_fork_r`, 'BRIDGE', 1);
    }
  }

  /**
   * 2. Circular Connected Routes: Concentric outer & inner loops with radial spokes.
   */
  private static buildCircularRoutes(
    b: GraphBuilder,
    config: BoardConfiguration,
    rng: () => number
  ): void {
    b.addNode('hub_0', 'Central Sanctum', 0, 0, 3, 'SANCTUM_SPIRE', 'center');

    const innerCount = 6;
    const outerCount = 12;
    const startInterval = outerCount / config.playerCount;

    for (let i = 0; i < innerCount; i++) {
      const angle = (i / innerCount) * Math.PI * 2;
      const id = `inner_${i}`;
      b.addNode(
        id,
        `Inner Ring ${i + 1}`,
        Math.cos(angle) * 2.35,
        Math.sin(angle) * 2.35,
        pickElevation(rng, config.biome, 2),
        i % 2 === 0 ? 'AETHER_VEIN' : pickSpaceType(rng, config.biome),
        'inner_ring'
      );
    }

    for (let i = 0; i < innerCount; i++) {
      b.connect(`inner_${i}`, `inner_${(i + 1) % innerCount}`, 'ADJACENT', 1);
      if (i % 2 === 0) {
        b.connect(`inner_${i}`, 'hub_0', 'RAMP', 1);
      }
    }

    let playerIdx = 0;
    for (let i = 0; i < outerCount; i++) {
      const angle = (i / outerCount) * Math.PI * 2;
      const isStart = Math.abs(i - Math.round(playerIdx * startInterval)) < 0.01 && playerIdx < config.playerCount;
      const id = isStart ? `start_p${playerIdx}` : `outer_${i}`;

      b.addNode(
        id,
        isStart ? `Bastion P${playerIdx + 1}` : `Outer Ring ${i + 1}`,
        Math.cos(angle) * 4.9,
        Math.sin(angle) * 4.9,
        isStart ? 2 : pickElevation(rng, config.biome, 1),
        isStart ? 'BASTION_START' : pickSpaceType(rng, config.biome),
        'outer_ring',
        isStart,
        isStart ? playerIdx : undefined
      );

      if (isStart) playerIdx++;
    }

    const outerIds = b.nodes.filter((n) => n.clusterId === 'outer_ring').map((n) => n.id);
    for (let i = 0; i < outerIds.length; i++) {
      b.connect(outerIds[i], outerIds[(i + 1) % outerIds.length], 'ADJACENT', 1);
      if (i % 2 === 0) {
        b.connect(outerIds[i], `inner_${Math.floor(i / 2)}`, 'BRIDGE', 1);
      }
    }
  }

  /**
   * 3. Multiple Connected Islands: Distinct floating clusters linked by bridges & portals.
   */
  private static buildConnectedIslands(
    b: GraphBuilder,
    config: BoardConfiguration,
    rng: () => number
  ): void {
    // Central Sanctum Island (3-node cluster)
    b.addNode('hub_0', 'Central Sanctum', 0, 0, 3, 'SANCTUM_SPIRE', 'island_center');
    b.addNode('isle_c_n', 'Sanctum Gate North', 0, -1.55, 2, 'FORGE_PAD', 'island_center');
    b.addNode('isle_c_s', 'Sanctum Gate South', 0, 1.55, 2, 'AETHER_VEIN', 'island_center');
    b.connect('hub_0', 'isle_c_n', 'RAMP', 1);
    b.connect('hub_0', 'isle_c_s', 'RAMP', 1);
    b.connect('isle_c_n', 'isle_c_s', 'ADJACENT', 1);

    const islands = config.playerCount;
    for (let i = 0; i < islands; i++) {
      const angle = (i / islands) * Math.PI * 2;
      const cx = Math.cos(angle) * 4.6;
      const cz = Math.sin(angle) * 4.6;
      const cluster = `island_${i}`;

      const startId = `start_p${i}`;
      const dockId = `isle_${i}_dock`;
      const flankId = `isle_${i}_flank`;
      const shrineId = `isle_${i}_shrine`;

      b.addNode(startId, `Bastion P${i + 1}`, cx, cz, 2, 'BASTION_START', cluster, true, i);
      b.addNode(
        dockId,
        `Bridgehead ${i + 1}`,
        cx * 0.72,
        cz * 0.72,
        1,
        pickSpaceType(rng, config.biome),
        cluster
      );
      b.addNode(
        flankId,
        `Cliff Outpost ${i + 1}`,
        cx - Math.sin(angle) * 1.45,
        cz + Math.cos(angle) * 1.45,
        pickElevation(rng, config.biome, 2),
        'AETHER_VEIN',
        cluster
      );
      b.addNode(
        shrineId,
        `Island Forge ${i + 1}`,
        cx + Math.sin(angle) * 1.45,
        cz - Math.cos(angle) * 1.45,
        pickElevation(rng, config.biome, 2),
        'FORGE_PAD',
        cluster
      );

      b.connect(startId, dockId, 'ADJACENT', 1);
      b.connect(startId, flankId, 'ADJACENT', 1);
      b.connect(startId, shrineId, 'ADJACENT', 1);
      b.connect(dockId, flankId, 'ADJACENT', 1);
      b.connect(dockId, shrineId, 'ADJACENT', 1);

      // Bridge to central island
      const centerGate = cz <= 0 ? 'isle_c_n' : 'isle_c_s';
      b.connect(dockId, centerGate, 'BRIDGE', 1);
    }

    // Perimeter bridges / portal between islands
    for (let i = 0; i < islands; i++) {
      const next = (i + 1) % islands;
      b.connect(`isle_${i}_flank`, `isle_${next}_shrine`, i % 2 === 0 ? 'BRIDGE' : 'PORTAL', 1);
    }
  }

  /**
   * 4. Modular Interconnected Platforms: Asymmetric-yet-balanced geometric platform modules.
   */
  private static buildModularPlatforms(
    b: GraphBuilder,
    config: BoardConfiguration,
    rng: () => number
  ): void {
    b.addNode('hub_0', 'Apex Spire', 0, 0, 3, 'SANCTUM_SPIRE', 'plat_center');
    b.addNode('plat_c_w', 'West Terrace', -1.5, 0, 2, 'AETHER_VEIN', 'plat_center');
    b.addNode('plat_c_e', 'East Terrace', 1.5, 0, 2, 'AETHER_VEIN', 'plat_center');
    b.connect('hub_0', 'plat_c_w', 'RAMP', 1);
    b.connect('hub_0', 'plat_c_e', 'RAMP', 1);

    const modules = config.playerCount;
    for (let i = 0; i < modules; i++) {
      const angle = (i / modules) * Math.PI * 2 + Math.PI / 6;
      const mx = Math.cos(angle) * 4.4;
      const mz = Math.sin(angle) * 4.4;
      const cluster = `mod_${i}`;

      const startId = `start_p${i}`;
      const padA = `mod_${i}_a`;
      const padB = `mod_${i}_b`;
      const spireId = `mod_${i}_spire`;

      b.addNode(startId, `Bastion P${i + 1}`, mx, mz, 2, 'BASTION_START', cluster, true, i);
      b.addNode(
        padA,
        `Platform ${i + 1}A`,
        mx - Math.cos(angle) * 1.4,
        mz - Math.sin(angle) * 1.4,
        pickElevation(rng, config.biome, 1),
        pickSpaceType(rng, config.biome),
        cluster
      );
      b.addNode(
        padB,
        `Platform ${i + 1}B`,
        mx - Math.sin(angle) * 1.4,
        mz + Math.cos(angle) * 1.4,
        pickElevation(rng, config.biome, 2),
        'FORGE_PAD',
        cluster
      );
      b.addNode(
        spireId,
        `Relay ${i + 1}`,
        mx - Math.cos(angle) * 1.8 - Math.sin(angle) * 1.2,
        mz - Math.sin(angle) * 1.8 + Math.cos(angle) * 1.2,
        3,
        i % 2 === 0 ? 'SANCTUM_SPIRE' : 'AETHER_VEIN',
        cluster
      );

      // Intra-module connections (triangular + cross)
      b.connect(startId, padA, 'ADJACENT', 1);
      b.connect(startId, padB, 'ADJACENT', 1);
      b.connect(padA, padB, 'ADJACENT', 1);
      b.connect(padA, spireId, 'RAMP', 1);
      b.connect(padB, spireId, 'RAMP', 1);

      // Connect module to center terraces
      const targetCenter = mx < 0 ? 'plat_c_w' : 'plat_c_e';
      b.connect(padA, targetCenter, 'BRIDGE', 1);
    }

    // Link adjacent modules via ramps/bridges
    for (let i = 0; i < modules; i++) {
      const next = (i + 1) % modules;
      b.connect(`mod_${i}_b`, `mod_${next}_a`, 'BRIDGE', 1);
    }
  }
}

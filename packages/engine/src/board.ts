import { TIER_Y } from './constants';
import type {
  BoardBiome,
  BoardConfiguration,
  BoardConnection,
  BoardConnectionType,
  BoardGraph,
  BoardNode,
  BoardSpaceType,
  ElevationTier,
} from './types';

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
  if (biome === 'HIGHLAND') return r < 0.45 ? 3 : 2;
  if (biome === 'TECTONIC') return r < 0.35 ? 1 : r < 0.7 ? 2 : 3;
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
      stability: 'NORMAL',
      anchored: false,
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

export function generateBoardGraph(config: BoardConfiguration): BoardGraph {
  const rng = createRng(
    `${config.seed}:${config.topology}:${config.biome}:${config.playerCount}`
  );
  const b = new GraphBuilder();

  if (config.topology === 'SQUARE_100') {
    const size = 10;
    const step = 0.86;
    const offset = ((size - 1) * step) / 2;

    const startCoords: Array<[number, number]> = [
      [0, 0],
      [9, 9],
      [0, 9],
      [9, 0],
    ].slice(0, config.playerCount) as Array<[number, number]>;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const id = `sq_${r}_${c}`;
        const x = c * step - offset;
        const z = r * step - offset;
        const startIdx = startCoords.findIndex(([sr, sc]) => sr === r && sc === c);
        const isStart = startIdx !== -1;
        const isCenter = (r === 4 || r === 5) && (c === 4 || c === 5);

        let spaceType: BoardSpaceType = 'BASALT';
        let elevation: ElevationTier = 1;

        if (isStart) {
          spaceType = 'BASTION_START';
          elevation = 2;
        } else if (isCenter) {
          spaceType = r === c ? 'SANCTUM_SPIRE' : 'FORGE_PAD';
          elevation = r === c ? 3 : 2;
        } else if ((r === 2 || r === 7) && (c === 2 || c === 7)) {
          spaceType = 'AETHER_VEIN';
          elevation = 2;
        } else if ((r === 3 || r === 6) && (c === 4 || c === 5)) {
          spaceType = 'FISSURE';
          elevation = 1;
        } else {
          spaceType = pickSpaceType(rng, config.biome);
          const distCenter = Math.max(Math.abs(r - 4.5), Math.abs(c - 4.5));
          elevation = distCenter < 2.2 ? pickElevation(rng, config.biome, 2) : 1;
        }

        b.addNode(
          id,
          `Tile (${r + 1},${c + 1})`,
          x,
          z,
          elevation,
          spaceType,
          'square_grid',
          isStart,
          isStart ? startIdx : undefined
        );
      }
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (r + 1 < size) b.connect(`sq_${r}_${c}`, `sq_${r + 1}_${c}`, 'ADJACENT', 1);
        if (c + 1 < size) b.connect(`sq_${r}_${c}`, `sq_${r}_${c + 1}`, 'ADJACENT', 1);
      }
    }
  } else if (config.topology === 'BRANCHING_ROUTES') {
    b.addNode('hub_0', 'Central Sanctum', 0, 0, 3, 'SANCTUM_SPIRE', 'center');
    for (let i = 0; i < config.playerCount; i++) {
      const angle = (i / config.playerCount) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const perpX = -sin;
      const perpZ = cos;

      const innerId = `b${i}_inner`;
      const midId = `b${i}_mid`;
      const leftForkId = `b${i}_fork_l`;
      const rightForkId = `b${i}_fork_r`;
      const startId = `start_p${i}`;

      b.addNode(innerId, `Inner Approach ${i + 1}`, cos * 2.0, sin * 2.0, pickElevation(rng, config.biome, 2), pickSpaceType(rng, config.biome), `branch_${i}`);
      b.addNode(midId, `Crossroads ${i + 1}`, cos * 3.8, sin * 3.8, pickElevation(rng, config.biome, 2), 'AETHER_VEIN', `branch_${i}`);
      b.addNode(leftForkId, `West Flank ${i + 1}`, cos * 3.1 + perpX * 1.65, sin * 3.1 + perpZ * 1.65, pickElevation(rng, config.biome, 1), pickSpaceType(rng, config.biome), `branch_${i}`);
      b.addNode(rightForkId, `East Flank ${i + 1}`, cos * 3.1 - perpX * 1.65, sin * 3.1 - perpZ * 1.65, pickElevation(rng, config.biome, 1), 'FORGE_PAD', `branch_${i}`);
      b.addNode(startId, `Bastion P${i + 1}`, cos * 5.6, sin * 5.6, 2, 'BASTION_START', `branch_${i}`, true, i);

      b.connect('hub_0', innerId, 'RAMP', 1);
      b.connect(innerId, midId, 'ADJACENT', 1);
      b.connect(midId, startId, 'ADJACENT', 1);
      b.connect(midId, leftForkId, 'ADJACENT', 1);
      b.connect(midId, rightForkId, 'ADJACENT', 1);
      b.connect(leftForkId, innerId, 'ADJACENT', 1);
      b.connect(rightForkId, innerId, 'ADJACENT', 1);
    }
    for (let i = 0; i < config.playerCount; i++) {
      b.connect(`b${i}_fork_l`, `b${(i + 1) % config.playerCount}_fork_r`, 'BRIDGE', 1);
    }
  } else if (config.topology === 'CIRCULAR_ROUTES') {
    b.addNode('hub_0', 'Central Sanctum', 0, 0, 3, 'SANCTUM_SPIRE', 'center');
    const innerCount = 6;
    const outerCount = 12;
    const startInterval = outerCount / config.playerCount;

    for (let i = 0; i < innerCount; i++) {
      const angle = (i / innerCount) * Math.PI * 2;
      b.addNode(`inner_${i}`, `Inner Ring ${i + 1}`, Math.cos(angle) * 2.35, Math.sin(angle) * 2.35, pickElevation(rng, config.biome, 2), i % 2 === 0 ? 'AETHER_VEIN' : pickSpaceType(rng, config.biome), 'inner_ring');
    }
    for (let i = 0; i < innerCount; i++) {
      b.connect(`inner_${i}`, `inner_${(i + 1) % innerCount}`, 'ADJACENT', 1);
      if (i % 2 === 0) b.connect(`inner_${i}`, 'hub_0', 'RAMP', 1);
    }
    let playerIdx = 0;
    for (let i = 0; i < outerCount; i++) {
      const angle = (i / outerCount) * Math.PI * 2;
      const isStart = Math.abs(i - Math.round(playerIdx * startInterval)) < 0.01 && playerIdx < config.playerCount;
      const id = isStart ? `start_p${playerIdx}` : `outer_${i}`;
      b.addNode(id, isStart ? `Bastion P${playerIdx + 1}` : `Outer Ring ${i + 1}`, Math.cos(angle) * 4.9, Math.sin(angle) * 4.9, isStart ? 2 : pickElevation(rng, config.biome, 1), isStart ? 'BASTION_START' : pickSpaceType(rng, config.biome), 'outer_ring', isStart, isStart ? playerIdx : undefined);
      if (isStart) playerIdx++;
    }
    const outerIds = b.nodes.filter((n) => n.clusterId === 'outer_ring').map((n) => n.id);
    for (let i = 0; i < outerIds.length; i++) {
      b.connect(outerIds[i], outerIds[(i + 1) % outerIds.length], 'ADJACENT', 1);
      if (i % 2 === 0) b.connect(outerIds[i], `inner_${Math.floor(i / 2)}`, 'BRIDGE', 1);
    }
  } else if (config.topology === 'CONNECTED_ISLANDS') {
    b.addNode('hub_0', 'Central Sanctum', 0, 0, 3, 'SANCTUM_SPIRE', 'island_center');
    b.addNode('isle_c_n', 'Sanctum Gate North', 0, -1.55, 2, 'FORGE_PAD', 'island_center');
    b.addNode('isle_c_s', 'Sanctum Gate South', 0, 1.55, 2, 'AETHER_VEIN', 'island_center');
    b.connect('hub_0', 'isle_c_n', 'RAMP', 1);
    b.connect('hub_0', 'isle_c_s', 'RAMP', 1);
    b.connect('isle_c_n', 'isle_c_s', 'ADJACENT', 1);

    for (let i = 0; i < config.playerCount; i++) {
      const angle = (i / config.playerCount) * Math.PI * 2;
      const cx = Math.cos(angle) * 4.6;
      const cz = Math.sin(angle) * 4.6;
      const cluster = `island_${i}`;
      const startId = `start_p${i}`;
      const dockId = `isle_${i}_dock`;
      const flankId = `isle_${i}_flank`;
      const shrineId = `isle_${i}_shrine`;

      b.addNode(startId, `Bastion P${i + 1}`, cx, cz, 2, 'BASTION_START', cluster, true, i);
      b.addNode(dockId, `Bridgehead ${i + 1}`, cx * 0.72, cz * 0.72, 1, pickSpaceType(rng, config.biome), cluster);
      b.addNode(flankId, `Cliff Outpost ${i + 1}`, cx - Math.sin(angle) * 1.45, cz + Math.cos(angle) * 1.45, pickElevation(rng, config.biome, 2), 'AETHER_VEIN', cluster);
      b.addNode(shrineId, `Island Forge ${i + 1}`, cx + Math.sin(angle) * 1.45, cz - Math.cos(angle) * 1.45, pickElevation(rng, config.biome, 2), 'FORGE_PAD', cluster);

      b.connect(startId, dockId, 'ADJACENT', 1);
      b.connect(startId, flankId, 'ADJACENT', 1);
      b.connect(startId, shrineId, 'ADJACENT', 1);
      b.connect(dockId, flankId, 'ADJACENT', 1);
      b.connect(dockId, shrineId, 'ADJACENT', 1);
      b.connect(dockId, cz <= 0 ? 'isle_c_n' : 'isle_c_s', 'BRIDGE', 1);
    }
    for (let i = 0; i < config.playerCount; i++) {
      b.connect(`isle_${i}_flank`, `isle_${(i + 1) % config.playerCount}_shrine`, i % 2 === 0 ? 'BRIDGE' : 'PORTAL', 1);
    }
  } else {
    b.addNode('hub_0', 'Apex Spire', 0, 0, 3, 'SANCTUM_SPIRE', 'plat_center');
    b.addNode('plat_c_w', 'West Terrace', -1.5, 0, 2, 'AETHER_VEIN', 'plat_center');
    b.addNode('plat_c_e', 'East Terrace', 1.5, 0, 2, 'AETHER_VEIN', 'plat_center');
    b.connect('hub_0', 'plat_c_w', 'RAMP', 1);
    b.connect('hub_0', 'plat_c_e', 'RAMP', 1);

    for (let i = 0; i < config.playerCount; i++) {
      const angle = (i / config.playerCount) * Math.PI * 2 + Math.PI / 6;
      const mx = Math.cos(angle) * 4.4;
      const mz = Math.sin(angle) * 4.4;
      const cluster = `mod_${i}`;
      const startId = `start_p${i}`;
      const padA = `mod_${i}_a`;
      const padB = `mod_${i}_b`;
      const spireId = `mod_${i}_spire`;

      b.addNode(startId, `Bastion P${i + 1}`, mx, mz, 2, 'BASTION_START', cluster, true, i);
      b.addNode(padA, `Platform ${i + 1}A`, mx - Math.cos(angle) * 1.4, mz - Math.sin(angle) * 1.4, pickElevation(rng, config.biome, 1), pickSpaceType(rng, config.biome), cluster);
      b.addNode(padB, `Platform ${i + 1}B`, mx - Math.sin(angle) * 1.4, mz + Math.cos(angle) * 1.4, pickElevation(rng, config.biome, 2), 'FORGE_PAD', cluster);
      b.addNode(spireId, `Relay ${i + 1}`, mx - Math.cos(angle) * 1.8 - Math.sin(angle) * 1.2, mz - Math.sin(angle) * 1.8 + Math.cos(angle) * 1.2, 3, i % 2 === 0 ? 'SANCTUM_SPIRE' : 'AETHER_VEIN', cluster);

      b.connect(startId, padA, 'ADJACENT', 1);
      b.connect(startId, padB, 'ADJACENT', 1);
      b.connect(padA, padB, 'ADJACENT', 1);
      b.connect(padA, spireId, 'RAMP', 1);
      b.connect(padB, spireId, 'RAMP', 1);
      b.connect(padA, mx < 0 ? 'plat_c_w' : 'plat_c_e', 'BRIDGE', 1);
    }
    for (let i = 0; i < config.playerCount; i++) {
      b.connect(`mod_${i}_b`, `mod_${(i + 1) % config.playerCount}_a`, 'BRIDGE', 1);
    }
  }

  return {
    config,
    nodes: b.nodes,
    connections: b.connections,
    startNodeIds: b.startNodeIds,
    objectiveNodeIds: b.objectiveNodeIds,
  };
}

export function getConnectedNeighbors(board: BoardGraph, nodeId: string, includeCollapsed = false): string[] {
  const activeSet = includeSet(board, includeCollapsed);
  const neighbors = new Set<string>();
  for (const conn of board.connections) {
    if (conn.fromNodeId === nodeId && activeSet.has(conn.toNodeId)) {
      neighbors.add(conn.toNodeId);
    }
    if (conn.bidirectional && conn.toNodeId === nodeId && activeSet.has(conn.fromNodeId)) {
      neighbors.add(conn.fromNodeId);
    }
  }
  return Array.from(neighbors);
}

function includeSet(board: BoardGraph, includeCollapsed: boolean): Set<string> {
  const s = new Set<string>();
  for (const n of board.nodes) {
    if (includeCollapsed || n.stability !== 'COLLAPSED') {
      s.add(n.id);
    }
  }
  return s;
}

/**
 * Computes shortest graph hop distances from originId to all reachable non-collapsed nodes.
 */
export function getGraphDistances(board: BoardGraph, originId: string): Map<string, number> {
  const dist = new Map<string, number>();
  dist.set(originId, 0);
  const queue: string[] = [originId];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const d = dist.get(curr)!;
    for (const next of getConnectedNeighbors(board, curr, false)) {
      if (!dist.has(next)) {
        dist.set(next, d + 1);
        queue.push(next);
      }
    }
  }
  return dist;
}

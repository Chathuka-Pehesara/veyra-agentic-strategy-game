import {
  axialToWorld,
  getHexNeighbors,
  hexDistance,
  hexKey,
  TIER_HEIGHTS,
  type ElevationTier,
  type VisualHexTile,
  type VisualTileKind,
} from './hexMath';

export type BoardRadius = 4 | 5;
export type BoardBiome = 'STANDARD' | 'TECTONIC' | 'HIGHLAND' | 'AETHER_STORM';
export type PlayerCount = 2 | 3 | 4;

export interface BoardConfig {
  seed: string;
  radius: BoardRadius;
  biome: BoardBiome;
  playerCount: PlayerCount;
}

export interface BoardValidationResult {
  valid: boolean;
  errors: string[];
  reachableFromAllBastions: boolean;
  totalTiles: number;
  spireCount: number;
  veinCount: number;
  bastions: Array<{ q: number; r: number }>;
}

interface BiomeWeights {
  fissureChance: number;
  veinChance: number;
  forgeChance: number;
  highlandBias: number;
}

const BIOME_WEIGHTS: Record<BoardBiome, BiomeWeights> = {
  STANDARD: { fissureChance: 0.1, veinChance: 0.12, forgeChance: 0.08, highlandBias: 0.28 },
  TECTONIC: { fissureChance: 0.24, veinChance: 0.12, forgeChance: 0.08, highlandBias: 0.35 },
  HIGHLAND: { fissureChance: 0.06, veinChance: 0.1, forgeChance: 0.1, highlandBias: 0.62 },
  AETHER_STORM: { fissureChance: 0.12, veinChance: 0.25, forgeChance: 0.08, highlandBias: 0.3 },
};

/**
 * FNV-1a string hash -> 32-bit unsigned integer seed.
 */
export function hashSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic mulberry32 PRNG.
 */
export function createRng(seed: string): () => number {
  let a = hashSeed(seed) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns symmetric starting bastion coordinates for 2, 3, or 4 players.
 */
export function getStartingBastions(
  radius: BoardRadius,
  playerCount: PlayerCount
): Array<{ q: number; r: number }> {
  const edge = radius - 1;
  if (playerCount === 2) {
    return [
      { q: -edge, r: 1 },
      { q: edge, r: -1 },
    ];
  }
  if (playerCount === 3) {
    return [
      { q: 0, r: -edge },
      { q: edge, r: 0 },
      { q: -edge, r: edge },
    ];
  }
  return [
    { q: -edge, r: 1 },
    { q: edge, r: -1 },
    { q: 1, r: -edge },
    { q: -1, r: edge },
  ];
}

/**
 * Generates a deterministic, symmetric adaptive hex board from (seed, radius, biome, playerCount).
 */
export function generateAdaptiveBoard(config: BoardConfig): VisualHexTile[] {
  const rng = createRng(`${config.seed}:${config.radius}:${config.biome}:${config.playerCount}`);
  const weights = BIOME_WEIGHTS[config.biome];
  const bastions = getStartingBastions(config.radius, config.playerCount);
  const bastionSet = new Set(bastions.map((b) => hexKey(b.q, b.r)));

  const tileMap = new Map<string, VisualHexTile>();

  // Pre-roll symmetric sector patterns by (dist, sectorIndex)
  const ringRolls = new Map<string, { roll: number; tierRoll: number }>();

  for (let q = -config.radius; q <= config.radius; q++) {
    const rMin = Math.max(-config.radius, -q - config.radius);
    const rMax = Math.min(config.radius, -q + config.radius);

    for (let r = rMin; r <= rMax; r++) {
      const dist = hexDistance(q, r, 0, 0);
      // Canonicalize rotational symmetry across opposite pairs (q,r) and (-q,-r)
      const canonKey =
        q > 0 || (q === 0 && r >= 0) ? `${q},${r}` : `${-q},${-r}`;

      if (!ringRolls.has(canonKey)) {
        ringRolls.set(canonKey, { roll: rng(), tierRoll: rng() });
      }
      const { roll, tierRoll } = ringRolls.get(canonKey)!;

      let kind: VisualTileKind = 'BASALT';
      let tier: ElevationTier = 1;

      if (dist === 0) {
        kind = 'SANCTUM_SPIRE';
        tier = 3;
      } else if (bastionSet.has(hexKey(q, r))) {
        kind = 'BASALT';
        tier = 2;
      } else if (
        config.radius === 5 &&
        ((q === 0 && Math.abs(r) === 3) || (Math.abs(q) === 3 && r === 0))
      ) {
        kind = 'SANCTUM_SPIRE';
        tier = 3;
      } else {
        if (roll < weights.veinChance) {
          kind = 'AETHER_VEIN';
        } else if (roll < weights.veinChance + weights.forgeChance) {
          kind = 'FORGE_PAD';
        } else if (roll < weights.veinChance + weights.forgeChance + weights.fissureChance && dist >= 2) {
          kind = 'FISSURE';
        }

        if (tierRoll < weights.highlandBias * 0.35 && dist <= config.radius - 1) {
          tier = 3;
        } else if (tierRoll < weights.highlandBias || dist <= 2) {
          tier = 2;
        } else {
          tier = 1;
        }
      }

      const { x, z } = axialToWorld(q, r);
      tileMap.set(hexKey(q, r), {
        key: hexKey(q, r),
        q,
        r,
        x,
        z,
        tier,
        height: TIER_HEIGHTS[tier],
        kind,
      });
    }
  }

  // Smooth any isolated Tier 3 cliffs next to Tier 1 so center Sanctum (0,0) is always reachable
  const centerNeighbors = getHexNeighbors(0, 0);
  for (const n of centerNeighbors) {
    const tile = tileMap.get(hexKey(n.q, n.r));
    if (tile && tile.tier < 2) {
      tile.tier = 2;
      tile.height = TIER_HEIGHTS[2];
    }
  }

  // Ensure each bastion has >= 2 walkable neighbors (|Δh| <= 1)
  for (const bastion of bastions) {
    for (const n of getHexNeighbors(bastion.q, bastion.r)) {
      const nt = tileMap.get(hexKey(n.q, n.r));
      if (nt && nt.tier === 3) {
        nt.tier = 2;
        nt.height = TIER_HEIGHTS[2];
      }
    }
  }

  // Guarantee at least 2 symmetric Aether Veins
  const veins = Array.from(tileMap.values()).filter((t) => t.kind === 'AETHER_VEIN');
  if (veins.length < 2) {
    const a = tileMap.get(hexKey(2, -1));
    const b = tileMap.get(hexKey(-2, 1));
    if (a && a.kind === 'BASALT') a.kind = 'AETHER_VEIN';
    if (b && b.kind === 'BASALT') b.kind = 'AETHER_VEIN';
  }

  return Array.from(tileMap.values());
}

/**
 * Validates board integrity, resource presence, and BFS walkability (|Δh| <= 1)
 * from every starting bastion to the central Sanctum Spire.
 */
export function validateBoard(
  tiles: VisualHexTile[],
  config: BoardConfig
): BoardValidationResult {
  const expectedCount = config.radius === 4 ? 61 : 91;
  const errors: string[] = [];
  const tileMap = new Map<string, VisualHexTile>();
  for (const t of tiles) tileMap.set(t.key, t);

  if (tiles.length !== expectedCount) {
    errors.push(`Expected ${expectedCount} tiles for radius ${config.radius}, got ${tiles.length}.`);
  }

  const spireCount = tiles.filter((t) => t.kind === 'SANCTUM_SPIRE').length;
  const veinCount = tiles.filter((t) => t.kind === 'AETHER_VEIN').length;

  if (spireCount < 1) {
    errors.push('Board must contain at least 1 Sanctum Spire.');
  }
  if (veinCount < 2) {
    errors.push('Board must contain at least 2 Aether Veins.');
  }

  const bastions = getStartingBastions(config.radius, config.playerCount);
  const centerKey = hexKey(0, 0);
  let reachableFromAllBastions = true;

  for (const bastion of bastions) {
    const startKey = hexKey(bastion.q, bastion.r);
    const startTile = tileMap.get(startKey);
    if (!startTile) {
      errors.push(`Missing starting bastion at (${bastion.q}, ${bastion.r}).`);
      reachableFromAllBastions = false;
      continue;
    }

    // Check immediate walkable neighbors (>= 2 routes out)
    const walkableNeighbors = getHexNeighbors(bastion.q, bastion.r).filter((n) => {
      const nt = tileMap.get(hexKey(n.q, n.r));
      return nt !== undefined && Math.abs(nt.tier - startTile.tier) <= 1;
    });

    if (walkableNeighbors.length < 2) {
      errors.push(`Bastion (${bastion.q}, ${bastion.r}) has fewer than 2 walkable exits.`);
    }

    // BFS to center Sanctum Spire (0, 0)
    const visited = new Set<string>([startKey]);
    const queue: VisualHexTile[] = [startTile];
    let reachedCenter = startKey === centerKey;

    while (queue.length > 0 && !reachedCenter) {
      const current = queue.shift()!;
      for (const n of getHexNeighbors(current.q, current.r)) {
        const nk = hexKey(n.q, n.r);
        if (visited.has(nk)) continue;
        const nextTile = tileMap.get(nk);
        if (!nextTile) continue;
        if (Math.abs(nextTile.tier - current.tier) <= 1) {
          if (nk === centerKey) {
            reachedCenter = true;
            break;
          }
          visited.add(nk);
          queue.push(nextTile);
        }
      }
    }

    if (!reachedCenter) {
      reachableFromAllBastions = false;
      errors.push(`Bastion (${bastion.q}, ${bastion.r}) cannot reach Center Sanctum (0, 0) via |Δh| <= 1.`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    reachableFromAllBastions,
    totalTiles: tiles.length,
    spireCount,
    veinCount,
    bastions,
  };
}

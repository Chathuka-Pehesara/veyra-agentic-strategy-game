import { describe, expect, it } from 'vitest';
import {
  generateAdaptiveBoard,
  validateBoard,
  type BoardBiome,
  type BoardConfig,
  type BoardRadius,
  type PlayerCount,
} from './boardGenerator';
import { TIER_HEIGHTS } from './hexMath';

describe('boardGenerator (Phase 2 adaptive boards & validation)', () => {
  it('is 100% deterministic for identical seed and config', () => {
    const config: BoardConfig = {
      seed: 'VEYRA-ALPHA-99',
      radius: 4,
      biome: 'TECTONIC',
      playerCount: 2,
    };

    const boardA = generateAdaptiveBoard(config);
    const boardB = generateAdaptiveBoard(config);

    expect(boardA).toEqual(boardB);
  });

  it('generates distinct boards for different seeds', () => {
    const boardA = generateAdaptiveBoard({
      seed: 'SEED-1',
      radius: 4,
      biome: 'STANDARD',
      playerCount: 2,
    });
    const boardB = generateAdaptiveBoard({
      seed: 'SEED-2',
      radius: 4,
      biome: 'STANDARD',
      playerCount: 2,
    });

    const sigA = boardA.map((t) => `${t.kind}:${t.tier}`).join('|');
    const sigB = boardB.map((t) => `${t.kind}:${t.tier}`).join('|');
    expect(sigA).not.toBe(sigB);
  });

  it('generates valid, reachable boards across all radii, biomes, and player counts', () => {
    const radii: BoardRadius[] = [4, 5];
    const biomes: BoardBiome[] = ['STANDARD', 'TECTONIC', 'HIGHLAND', 'AETHER_STORM'];
    const playerCounts: PlayerCount[] = [2, 3, 4];

    for (const radius of radii) {
      for (const biome of biomes) {
        for (const playerCount of playerCounts) {
          const config: BoardConfig = {
            seed: `TEST-${radius}-${biome}-${playerCount}`,
            radius,
            biome,
            playerCount,
          };
          const tiles = generateAdaptiveBoard(config);
          const result = validateBoard(tiles, config);

          expect(result.totalTiles).toBe(radius === 4 ? 61 : 91);
          expect(result.reachableFromAllBastions).toBe(true);
          expect(result.valid).toBe(true);
        }
      }
    }
  });

  it('detects unreachable center Sanctum when blocked by Tier 3 cliffs', () => {
    const config: BoardConfig = {
      seed: 'BLOCKED-TEST',
      radius: 4,
      biome: 'STANDARD',
      playerCount: 2,
    };
    const tiles = generateAdaptiveBoard(config);

    // Isolate the first bastion (-3, 1) by setting all other tiles to Tier 3 and bastion to Tier 1
    for (const tile of tiles) {
      if (tile.q === -3 && tile.r === 1) {
        tile.tier = 1;
        tile.height = TIER_HEIGHTS[1];
      } else {
        tile.tier = 3;
        tile.height = TIER_HEIGHTS[3];
      }
    }

    const result = validateBoard(tiles, config);
    expect(result.valid).toBe(false);
    expect(result.reachableFromAllBastions).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});

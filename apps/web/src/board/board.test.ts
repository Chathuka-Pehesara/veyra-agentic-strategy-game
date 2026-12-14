import { describe, expect, it } from 'vitest';
import { BoardGenerator } from './BoardGenerator';
import type {
  BoardBiome,
  BoardConfiguration,
  BoardRuleValidator,
  BoardTopology,
} from './BoardTypes';
import { BoardValidator } from './BoardValidator';

const TOPOLOGIES: BoardTopology[] = [
  'SQUARE_100',
  'BRANCHING_ROUTES',
  'CIRCULAR_ROUTES',
  'CONNECTED_ISLANDS',
  'MODULAR_PLATFORMS',
];
const BIOMES: BoardBiome[] = ['STANDARD', 'TECTONIC', 'HIGHLAND', 'AETHER_STORM'];

describe('Adaptive Graph Board System', () => {
  it('produces identical board graphs for the same seed and configuration', () => {
    const config: BoardConfiguration = {
      seed: 'REPRO-42',
      topology: 'CONNECTED_ISLANDS',
      biome: 'TECTONIC',
      playerCount: 3,
    };

    const g1 = BoardGenerator.generate(config);
    const g2 = BoardGenerator.generate(config);

    expect(g1).toEqual(g2);
  });

  it('generates valid, fully connected boards across all 4 topologies, biomes, and player counts', () => {
    for (const topology of TOPOLOGIES) {
      for (const biome of BIOMES) {
        for (const playerCount of [2, 3, 4] as const) {
          const graph = BoardGenerator.generate({
            seed: `TEST-${topology}-${biome}-${playerCount}`,
            topology,
            biome,
            playerCount,
          });
          const res = BoardValidator.validate(graph);
          expect(res.valid).toBe(true);
          expect(res.reachableStartCount).toBe(playerCount);
          expect(res.errors).toEqual([]);
        }
      }
    }
  });

  it('produces distinct movement graphs and space types across the 4 topologies', () => {
    const signatures = TOPOLOGIES.map((topology) => {
      const graph = BoardGenerator.generate({
        seed: 'TOPO-COMPARE',
        topology,
        biome: 'STANDARD',
        playerCount: 4,
      });
      const res = BoardValidator.validate(graph);
      return `${res.nodeCount}:${res.connectionCount}:${res.averageDegree.toFixed(2)}`;
    });

    // Each topology yields a distinct node/edge/degree profile
    expect(new Set(signatures).size).toBe(5);

    const squareBoard = BoardGenerator.generate({
      seed: 'SQ-100',
      topology: 'SQUARE_100',
      biome: 'STANDARD',
      playerCount: 2,
    });
    expect(squareBoard.nodes).toHaveLength(100);
  });

  it('detects isolated unreachable nodes and broken connections', () => {
    const graph = BoardGenerator.generate({
      seed: 'BROKEN-TEST',
      topology: 'BRANCHING_ROUTES',
      biome: 'STANDARD',
      playerCount: 2,
    });

    // Remove all connections touching start_p1 so it becomes isolated
    graph.connections = graph.connections.filter(
      (c) => c.fromNodeId !== 'start_p1' && c.toNodeId !== 'start_p1'
    );

    const res = BoardValidator.validate(graph);
    expect(res.valid).toBe(false);
    expect(res.reachableStartCount).toBe(0);
    expect(res.errors.length).toBeGreaterThan(0);
  });

  it('supports extensible future game rule validators', () => {
    const graph = BoardGenerator.generate({
      seed: 'RULE-HOOK',
      topology: 'CIRCULAR_ROUTES',
      biome: 'STANDARD',
      playerCount: 2,
    });

    const requireAtLeastFiveVeins: BoardRuleValidator = (g) => {
      const veins = g.nodes.filter((n) => n.spaceType === 'AETHER_VEIN').length;
      return veins >= 5 ? [] : [`Rule requires >= 5 Aether Veins, found ${veins}.`];
    };

    const strictResult = BoardValidator.validate(graph, [requireAtLeastFiveVeins]);
    // Ensure the rule hook was actually evaluated
    const veinCount = graph.nodes.filter((n) => n.spaceType === 'AETHER_VEIN').length;
    expect(strictResult.valid).toBe(veinCount >= 5);
  });
});

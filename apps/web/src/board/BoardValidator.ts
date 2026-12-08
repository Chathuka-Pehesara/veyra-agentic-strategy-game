import type {
  BoardGraph,
  BoardRuleValidator,
  BoardValidationResult,
} from './BoardTypes';

/**
 * Validates graph-based board configurations for structural integrity,
 * connectivity, starting-position reachability, and extensible future rules.
 */
export class BoardValidator {
  public static buildAdjacency(graph: BoardGraph): Map<string, Set<string>> {
    const adj = new Map<string, Set<string>>();
    for (const node of graph.nodes) {
      adj.set(node.id, new Set<string>());
    }
    for (const conn of graph.connections) {
      if (adj.has(conn.fromNodeId) && adj.has(conn.toNodeId)) {
        adj.get(conn.fromNodeId)!.add(conn.toNodeId);
        if (conn.bidirectional) {
          adj.get(conn.toNodeId)!.add(conn.fromNodeId);
        }
      }
    }
    return adj;
  }

  public static getNeighbors(graph: BoardGraph, nodeId: string): string[] {
    const neighbors = new Set<string>();
    for (const conn of graph.connections) {
      if (conn.fromNodeId === nodeId) neighbors.add(conn.toNodeId);
      if (conn.bidirectional && conn.toNodeId === nodeId) neighbors.add(conn.fromNodeId);
    }
    return Array.from(neighbors);
  }

  public static bfsReachable(adj: Map<string, Set<string>>, startId: string): Set<string> {
    const visited = new Set<string>();
    if (!adj.has(startId)) return visited;

    const queue: string[] = [startId];
    visited.add(startId);

    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const next of adj.get(current) ?? []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    return visited;
  }

  public static validate(
    graph: BoardGraph,
    customRules: BoardRuleValidator[] = []
  ): BoardValidationResult {
    const errors: string[] = [];
    const nodeIds = new Set(graph.nodes.map((n) => n.id));

    if (graph.nodes.length === 0) {
      errors.push('Board contains no nodes.');
    }

    // Check connection integrity
    for (const conn of graph.connections) {
      if (!nodeIds.has(conn.fromNodeId) || !nodeIds.has(conn.toNodeId)) {
        errors.push(`Connection ${conn.id} references missing node.`);
      }
      if (conn.fromNodeId === conn.toNodeId) {
        errors.push(`Connection ${conn.id} is a self-loop on ${conn.fromNodeId}.`);
      }
    }

    // Check starting positions & objectives
    if (graph.startNodeIds.length < graph.config.playerCount) {
      errors.push(
        `Expected at least ${graph.config.playerCount} start nodes, found ${graph.startNodeIds.length}.`
      );
    }

    if (graph.objectiveNodeIds.length < 1) {
      errors.push('Board must contain at least 1 SANCTUM_SPIRE objective node.');
    }

    const adj = BoardValidator.buildAdjacency(graph);
    let reachableStartCount = 0;

    // Every start node must reach all objectives AND all other start nodes
    for (const startId of graph.startNodeIds) {
      const reached = BoardValidator.bfsReachable(adj, startId);
      const reachesAllObjectives = graph.objectiveNodeIds.every((obj) => reached.has(obj));
      const reachesAllStarts = graph.startNodeIds.every((other) => reached.has(other));

      if (reachesAllObjectives && reachesAllStarts) {
        reachableStartCount++;
      } else {
        errors.push(`Start node ${startId} cannot reach all objectives and rival starts.`);
      }
    }

    // Check total graph connectedness from first start node
    if (graph.startNodeIds.length > 0) {
      const reachedFromFirst = BoardValidator.bfsReachable(adj, graph.startNodeIds[0]);
      if (reachedFromFirst.size < graph.nodes.length) {
        errors.push(
          `Board has ${graph.nodes.length - reachedFromFirst.size} unreachable isolated node(s).`
        );
      }
    }

    // Execute extensible future rule validators
    for (const rule of customRules) {
      errors.push(...rule(graph));
    }

    let totalDegree = 0;
    for (const set of adj.values()) {
      totalDegree += set.size;
    }
    const averageDegree = graph.nodes.length > 0 ? totalDegree / graph.nodes.length : 0;

    return {
      valid: errors.length === 0,
      errors,
      nodeCount: graph.nodes.length,
      connectionCount: graph.connections.length,
      reachableStartCount,
      averageDegree,
    };
  }
}

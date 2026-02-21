import type { PhysarumNetwork, PhysarumConfig } from './types.js';

/**
 * Inverse PageRank for module importance.
 *
 * Like Google's PageRank, but applied to code:
 * - A module called by important modules is itself important
 * - A module called only by dead code is itself dead
 * - Death propagates through the graph
 *
 * PR(A) = (1-d)/N + d * Σ(PR(T)/C(T))
 *
 * Where:
 *   d = damping factor (typically 0.85)
 *   N = total number of nodes
 *   PR(T) = PageRank of node T that links to A
 *   C(T) = number of outgoing links from T
 */

/**
 * Compute PageRank for all nodes in the network.
 */
export function computePageRank(
  network: PhysarumNetwork,
  config: PhysarumConfig
): void {
  const n = network.nodes.size;
  if (n === 0) return;

  const d = config.dampingFactor;

  // Build reverse adjacency: who points to me?
  const incomingEdges = new Map<string, string[]>();
  const outDegree = new Map<string, number>();

  for (const id of network.nodes.keys()) {
    incomingEdges.set(id, []);
    outDegree.set(id, 0);
  }

  for (const edge of network.edges) {
    incomingEdges.get(edge.target)?.push(edge.source);
    outDegree.set(edge.source, (outDegree.get(edge.source) ?? 0) + 1);
  }

  // Initialize: uniform distribution
  for (const node of network.nodes.values()) {
    node.importance = 1 / n;
  }

  // Iterate
  for (let iter = 0; iter < config.pageRankIterations; iter++) {
    const newRanks = new Map<string, number>();

    for (const [id] of network.nodes) {
      const incoming = incomingEdges.get(id) ?? [];
      let sum = 0;

      for (const srcId of incoming) {
        const srcNode = network.nodes.get(srcId);
        const srcOutDeg = outDegree.get(srcId) ?? 1;
        if (srcNode) {
          sum += srcNode.importance / srcOutDeg;
        }
      }

      newRanks.set(id, (1 - d) / n + d * sum);
    }

    // Apply new ranks
    for (const [id, rank] of newRanks) {
      const node = network.nodes.get(id);
      if (node) {
        node.importance = rank;
      }
    }
  }
}

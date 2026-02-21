import type { PhysarumNetwork, PhysarumConfig } from './types.js';

/**
 * Heat Diffusion on the dependency graph.
 *
 * Active endpoints (high activity) are heat sources.
 * Heat spreads through the graph along dependency edges.
 * Modules close to hot endpoints stay warm — even if rarely called directly.
 * Cold modules (disconnected from everything alive) = dead code.
 *
 * For each node:
 *   neighborHeat = avg(neighbor.heat for neighbor in neighbors)
 *   node.heat = node.ownActivity + diffusionRate * neighborHeat
 *   node.heat *= (1 - coolingRate)
 */

/**
 * Run one cycle of heat diffusion.
 */
export function heatDiffusionStep(
  network: PhysarumNetwork,
  config: PhysarumConfig
): void {
  // Build adjacency for fast neighbor lookup
  const neighbors = buildAdjacency(network);

  // Snapshot current heat values (so we compute from consistent state)
  const currentHeat = new Map<string, number>();
  for (const [id, node] of network.nodes) {
    currentHeat.set(id, node.heat);
  }

  for (const [id, node] of network.nodes) {
    const neighborIds = neighbors.get(id) ?? [];
    const neighborHeat =
      neighborIds.length > 0
        ? neighborIds.reduce(
            (sum, nId) => sum + (currentHeat.get(nId) ?? 0),
            0
          ) / neighborIds.length
        : 0;

    node.heat =
      node.ownActivity + config.diffusionRate * neighborHeat;
    node.heat *= 1 - config.coolingRate;
  }
}

/**
 * Run multiple cycles of heat diffusion until convergence.
 */
export function runHeatDiffusion(
  network: PhysarumNetwork,
  config: PhysarumConfig,
  cycles: number
): void {
  for (let i = 0; i < cycles; i++) {
    heatDiffusionStep(network, config);
  }
}

function buildAdjacency(
  network: PhysarumNetwork
): Map<string, string[]> {
  const adj = new Map<string, string[]>();

  for (const id of network.nodes.keys()) {
    adj.set(id, []);
  }

  for (const edge of network.edges) {
    adj.get(edge.source)?.push(edge.target);
    adj.get(edge.target)?.push(edge.source);
  }

  return adj;
}

import type {
  PhysarumNetwork,
  PhysarumEdge,
  PhysarumNode,
  PhysarumConfig,
} from './types.js';

/**
 * Core Physarum Polycephalum simulation.
 *
 * The governing equation for tube thickness:
 *   dD/dt = |Q| - γ * D
 *
 * Where:
 *   D = tube thickness (connection importance)
 *   Q = flow (how often this dependency is used)
 *   γ = decay rate (natural degradation)
 *
 * If flow > decay → tube grows (connection strengthens)
 * If flow < decay → tube shrinks and eventually dies
 */

/**
 * Run one cycle of the Physarum simulation.
 * Updates tube thickness for all edges based on flow and decay.
 */
export function physarumStep(
  network: PhysarumNetwork,
  config: PhysarumConfig
): void {
  for (const edge of network.edges) {
    // dD/dt = |Q| - γ * D
    const delta = Math.abs(edge.flow) - config.decayRate * edge.thickness;
    edge.thickness = Math.max(0, edge.thickness + delta);
  }
}

/**
 * Run multiple cycles of the Physarum simulation.
 */
export function runPhysarumSimulation(
  network: PhysarumNetwork,
  config: PhysarumConfig
): void {
  for (let i = 0; i < config.simulationCycles; i++) {
    physarumStep(network, config);
  }
}

/**
 * Create initial network from a dependency graph and flow data.
 */
export function createNetwork(
  nodes: string[],
  edges: Array<{ source: string; target: string }>,
  flowData: Map<string, number>,
  activityData: Map<string, number>
): PhysarumNetwork {
  const nodeMap = new Map<string, PhysarumNode>();

  for (const id of nodes) {
    nodeMap.set(id, {
      id,
      heat: 0,
      ownActivity: activityData.get(id) ?? 0,
      importance: 1 / nodes.length,
      vitality: 0,
    });
  }

  const physarumEdges: PhysarumEdge[] = edges.map((e) => {
    const edgeKey = `${e.source}->${e.target}`;
    const flow = flowData.get(edgeKey) ?? 0;
    return {
      source: e.source,
      target: e.target,
      thickness: 1.0, // Start with uniform thickness
      flow,
    };
  });

  return { nodes: nodeMap, edges: physarumEdges };
}

/**
 * Find edges that have decayed below the death threshold.
 */
export function findDyingEdges(
  network: PhysarumNetwork,
  deathThreshold: number
): PhysarumEdge[] {
  return network.edges.filter((e) => e.thickness < deathThreshold);
}

/**
 * Compute node vitality as a combination of:
 * - Average thickness of connected edges
 * - Heat (from diffusion)
 * - Importance (from PageRank)
 */
export function computeNodeVitality(network: PhysarumNetwork): void {
  for (const [id, node] of network.nodes) {
    const connectedEdges = network.edges.filter(
      (e) => e.source === id || e.target === id
    );

    const avgThickness =
      connectedEdges.length > 0
        ? connectedEdges.reduce((sum, e) => sum + e.thickness, 0) /
          connectedEdges.length
        : 0;

    const WEIGHT_THICKNESS = 0.4;
    const WEIGHT_HEAT = 0.3;
    const WEIGHT_IMPORTANCE = 0.3;

    node.vitality =
      WEIGHT_THICKNESS * Math.min(1, avgThickness) +
      WEIGHT_HEAT * Math.min(1, node.heat) +
      WEIGHT_IMPORTANCE * Math.min(1, node.importance * network.nodes.size);
  }
}

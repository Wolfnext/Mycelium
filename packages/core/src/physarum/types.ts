/**
 * Physarum simulation types.
 *
 * Models the codebase as a slime mold network:
 * - Nodes = modules/functions
 * - Edges = dependencies/calls
 * - Tube thickness = connection importance (grows with flow, decays over time)
 */

export interface PhysarumNode {
  id: string;
  /** Current heat value (from heat diffusion) */
  heat: number;
  /** Own activity level (call frequency, git commits, etc.) */
  ownActivity: number;
  /** PageRank-style importance score */
  importance: number;
  /** Combined vitality score (0 = dead, 1 = thriving) */
  vitality: number;
}

export interface PhysarumEdge {
  source: string;
  target: string;
  /** Tube thickness — the core Physarum variable */
  thickness: number;
  /** Flow through this edge (call frequency) */
  flow: number;
}

export interface PhysarumNetwork {
  nodes: Map<string, PhysarumNode>;
  edges: PhysarumEdge[];
}

export interface PhysarumConfig {
  /** Decay rate γ — how fast unused connections die */
  decayRate: number;
  /** Death threshold — tubes below this are marked for decomposition */
  deathThreshold: number;
  /** Heat diffusion rate */
  diffusionRate: number;
  /** Cooling rate — natural heat loss per cycle */
  coolingRate: number;
  /** PageRank damping factor (typically 0.85) */
  dampingFactor: number;
  /** Number of PageRank iterations */
  pageRankIterations: number;
  /** Number of simulation cycles to run */
  simulationCycles: number;
}

export const DEFAULT_PHYSARUM_CONFIG: PhysarumConfig = {
  decayRate: 0.1,
  deathThreshold: 0.05,
  diffusionRate: 0.3,
  coolingRate: 0.05,
  dampingFactor: 0.85,
  pageRankIterations: 20,
  simulationCycles: 10,
};

export interface PhysarumResult {
  /** Edges below death threshold — candidates for decomposition */
  dyingEdges: PhysarumEdge[];
  /** Nodes with near-zero vitality — dead/dying modules */
  dyingNodes: PhysarumNode[];
  /** Nodes with high vitality — core healthy modules */
  thrivingNodes: PhysarumNode[];
  /** Full network state after simulation */
  network: PhysarumNetwork;
}

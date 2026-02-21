import type {
  PhysarumConfig,
  PhysarumNetwork,
  PhysarumResult,
} from './types.js';
import { DEFAULT_PHYSARUM_CONFIG } from './types.js';
import {
  createNetwork,
  runPhysarumSimulation,
  findDyingEdges,
  computeNodeVitality,
} from './simulation.js';
import { runHeatDiffusion } from './heat-diffusion.js';
import { computePageRank } from './pagerank.js';

const DYING_THRESHOLD = 0.2;
const THRIVING_THRESHOLD = 0.7;

/**
 * Runs all three Physarum algorithms in sequence:
 * tube simulation → heat diffusion → PageRank → vitality scores.
 */
export function runPhysarumEngine(
  nodes: string[],
  edges: Array<{ source: string; target: string }>,
  flowData: Map<string, number>,
  activityData: Map<string, number>,
  config: PhysarumConfig = DEFAULT_PHYSARUM_CONFIG
): PhysarumResult {
  const network = createNetwork(nodes, edges, flowData, activityData);

  for (const [, node] of network.nodes) {
    node.heat = node.ownActivity;
  }

  runPhysarumSimulation(network, config);
  runHeatDiffusion(network, config, config.simulationCycles);
  computePageRank(network, config);
  computeNodeVitality(network);

  const dyingEdges = findDyingEdges(network, config.deathThreshold);

  const allNodes = [...network.nodes.values()];
  const dyingNodes = allNodes
    .filter((n) => n.vitality < DYING_THRESHOLD)
    .sort((a, b) => a.vitality - b.vitality);

  const thrivingNodes = allNodes
    .filter((n) => n.vitality > THRIVING_THRESHOLD)
    .sort((a, b) => b.vitality - a.vitality);

  return { dyingEdges, dyingNodes, thrivingNodes, network };
}

import { DependencyGraph } from './dependency-graph.js';

/**
 * Compute coupling score for a module.
 * Higher score = more tightly coupled to the rest of the codebase.
 * Formula: (fanIn + fanOut) / (2 * totalModules), clamped to [0, 1].
 */
export function couplingScore(
  graph: DependencyGraph,
  moduleId: string
): number {
  const total = graph.size;
  if (total <= 1) return 0;
  const fi = graph.fanIn(moduleId);
  const fo = graph.fanOut(moduleId);
  return Math.min(1, (fi + fo) / (2 * (total - 1)));
}

/**
 * Compute coupling scores for all modules in the graph.
 */
export function allCouplingScores(
  graph: DependencyGraph
): Map<string, number> {
  const scores = new Map<string, number>();
  for (const node of graph.getNodes()) {
    scores.set(node, couplingScore(graph, node));
  }
  return scores;
}

/**
 * Find modules that have high fan-in (many importers) — potential shared utilities.
 */
export function highFanInModules(
  graph: DependencyGraph,
  threshold: number = 5
): string[] {
  return graph
    .getNodes()
    .filter((n) => graph.fanIn(n) >= threshold)
    .sort((a, b) => graph.fanIn(b) - graph.fanIn(a));
}

/**
 * Find modules that have high fan-out (import many things) — potential god modules.
 */
export function highFanOutModules(
  graph: DependencyGraph,
  threshold: number = 10
): string[] {
  return graph
    .getNodes()
    .filter((n) => graph.fanOut(n) >= threshold)
    .sort((a, b) => graph.fanOut(b) - graph.fanOut(a));
}

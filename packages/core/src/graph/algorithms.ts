import { DependencyGraph } from './dependency-graph.js';

/**
 * Breadth-first search from a start node.
 * Returns all reachable nodes in BFS order.
 */
export function bfs(graph: DependencyGraph, start: string): string[] {
  const visited = new Set<string>();
  const queue = [start];
  const result: string[] = [];

  visited.add(start);
  while (queue.length > 0) {
    const node = queue.shift()!;
    result.push(node);

    for (const neighbor of graph.getOutgoing(node)) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
  }

  return result;
}

/**
 * Depth-first search from a start node.
 * Returns all reachable nodes in DFS order.
 */
export function dfs(graph: DependencyGraph, start: string): string[] {
  const visited = new Set<string>();
  const result: string[] = [];

  function visit(node: string): void {
    if (visited.has(node)) return;
    visited.add(node);
    result.push(node);
    for (const neighbor of graph.getOutgoing(node)) {
      visit(neighbor);
    }
  }

  visit(start);
  return result;
}

/**
 * Tarjan's algorithm to find strongly connected components (circular deps).
 * Returns an array of SCCs, each containing 2+ nodes = circular dependency.
 */
export function tarjanSCC(graph: DependencyGraph): string[][] {
  const nodes = graph.getNodes();
  let index = 0;
  const nodeIndex = new Map<string, number>();
  const lowLink = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const sccs: string[][] = [];

  function strongConnect(v: string): void {
    nodeIndex.set(v, index);
    lowLink.set(v, index);
    index++;
    stack.push(v);
    onStack.add(v);

    for (const w of graph.getOutgoing(v)) {
      if (!nodeIndex.has(w)) {
        strongConnect(w);
        lowLink.set(v, Math.min(lowLink.get(v)!, lowLink.get(w)!));
      } else if (onStack.has(w)) {
        lowLink.set(v, Math.min(lowLink.get(v)!, nodeIndex.get(w)!));
      }
    }

    if (lowLink.get(v) === nodeIndex.get(v)) {
      const scc: string[] = [];
      let w: string;
      do {
        w = stack.pop()!;
        onStack.delete(w);
        scc.push(w);
      } while (w !== v);

      // Only include SCCs with 2+ nodes (actual circular deps)
      if (scc.length > 1) {
        sccs.push(scc);
      }
    }
  }

  for (const node of nodes) {
    if (!nodeIndex.has(node)) {
      strongConnect(node);
    }
  }

  return sccs;
}

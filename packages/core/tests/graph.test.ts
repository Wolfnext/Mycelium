import { describe, it, expect } from 'vitest';
import { DependencyGraph } from '../src/graph/dependency-graph.js';
import { bfs, dfs, tarjanSCC } from '../src/graph/algorithms.js';
import { couplingScore } from '../src/graph/metrics.js';

describe('DependencyGraph', () => {
  it('tracks nodes and edges', () => {
    const g = new DependencyGraph();
    g.addEdge('a', 'b');
    g.addEdge('a', 'c');
    g.addEdge('b', 'c');

    expect(g.size).toBe(3);
    expect(g.getOutgoing('a')).toEqual(expect.arrayContaining(['b', 'c']));
    expect(g.getIncoming('c')).toEqual(expect.arrayContaining(['a', 'b']));
    expect(g.fanOut('a')).toBe(2);
    expect(g.fanIn('c')).toBe(2);
  });
});

describe('algorithms', () => {
  describe('bfs', () => {
    it('visits nodes in breadth-first order', () => {
      const g = new DependencyGraph();
      g.addEdge('a', 'b');
      g.addEdge('a', 'c');
      g.addEdge('b', 'd');

      const result = bfs(g, 'a');
      expect(result[0]).toBe('a');
      expect(result).toContain('b');
      expect(result).toContain('c');
      expect(result).toContain('d');
      expect(result.indexOf('b')).toBeLessThan(result.indexOf('d'));
    });
  });

  describe('dfs', () => {
    it('visits nodes in depth-first order', () => {
      const g = new DependencyGraph();
      g.addEdge('a', 'b');
      g.addEdge('b', 'c');

      const result = dfs(g, 'a');
      expect(result).toEqual(['a', 'b', 'c']);
    });
  });

  describe('tarjanSCC', () => {
    it('detects circular dependencies', () => {
      const g = new DependencyGraph();
      g.addEdge('a', 'b');
      g.addEdge('b', 'c');
      g.addEdge('c', 'a'); // cycle: a → b → c → a

      const sccs = tarjanSCC(g);
      expect(sccs.length).toBe(1);
      expect(sccs[0]).toEqual(expect.arrayContaining(['a', 'b', 'c']));
    });

    it('returns empty for acyclic graph', () => {
      const g = new DependencyGraph();
      g.addEdge('a', 'b');
      g.addEdge('b', 'c');

      const sccs = tarjanSCC(g);
      expect(sccs.length).toBe(0);
    });

    it('detects multiple SCCs', () => {
      const g = new DependencyGraph();
      g.addEdge('a', 'b');
      g.addEdge('b', 'a'); // cycle 1
      g.addEdge('c', 'd');
      g.addEdge('d', 'c'); // cycle 2

      const sccs = tarjanSCC(g);
      expect(sccs.length).toBe(2);
    });
  });
});

describe('metrics', () => {
  describe('couplingScore', () => {
    it('returns 0 for single node', () => {
      const g = new DependencyGraph();
      g.addNode('a');
      expect(couplingScore(g, 'a')).toBe(0);
    });

    it('higher for more connected nodes', () => {
      const g = new DependencyGraph();
      g.addEdge('a', 'b');
      g.addEdge('a', 'c');
      g.addEdge('b', 'c');
      g.addEdge('c', 'a');

      expect(couplingScore(g, 'a')).toBeGreaterThan(couplingScore(g, 'b'));
    });
  });
});

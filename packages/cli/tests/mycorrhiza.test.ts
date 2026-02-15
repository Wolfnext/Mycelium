import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { createProjectFromFiles, DependencyGraph, tarjanSCC } from '@mycelium/core';

describe('Mycorrhiza — circular dependencies', () => {
  it('detects circular imports', () => {
    const fixtureDir = path.resolve(__dirname, 'fixtures/circular');
    const project = createProjectFromFiles([
      path.join(fixtureDir, 'x.ts'),
      path.join(fixtureDir, 'y.ts'),
    ]);
    const sourceFiles = project.getSourceFiles();
    const graph = DependencyGraph.fromSourceFiles(sourceFiles, fixtureDir);

    const sccs = tarjanSCC(graph);
    expect(sccs.length).toBe(1);
    expect(sccs[0].length).toBe(2);
  });

  it('builds dependency graph correctly', () => {
    const fixtureDir = path.resolve(__dirname, 'fixtures/circular');
    const project = createProjectFromFiles([
      path.join(fixtureDir, 'x.ts'),
      path.join(fixtureDir, 'y.ts'),
    ]);
    const sourceFiles = project.getSourceFiles();
    const graph = DependencyGraph.fromSourceFiles(sourceFiles, fixtureDir);

    expect(graph.size).toBe(2);
    // Both files should have edges to each other
    const edges = graph.getEdges();
    expect(edges.length).toBe(2);
  });
});

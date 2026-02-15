import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { createProjectFromFiles } from '@mycelium/core';
import { hashAllFunctions } from '../src/agents/symbiont/ast-hash.js';
import { findSimilarPairs } from '../src/agents/symbiont/similarity.js';
import { clusterDuplicates } from '../src/agents/symbiont/clusters.js';

describe('Symbiont — duplication detection', () => {
  it('detects structurally similar functions', () => {
    const fixtureDir = path.resolve(__dirname, 'fixtures/duplication');
    const project = createProjectFromFiles([
      path.join(fixtureDir, 'dup-a.ts'),
      path.join(fixtureDir, 'dup-b.ts'),
    ]);
    const sourceFiles = project.getSourceFiles();

    const hashed = hashAllFunctions(sourceFiles, 3);
    expect(hashed.length).toBe(2);

    // These functions have identical structure, just different names/identifiers
    const pairs = findSimilarPairs(hashed, 0.85);
    expect(pairs.length).toBeGreaterThan(0);
    expect(pairs[0].similarity).toBeGreaterThanOrEqual(0.85);
  });

  it('clusters duplicate pairs', () => {
    const fixtureDir = path.resolve(__dirname, 'fixtures/duplication');
    const project = createProjectFromFiles([
      path.join(fixtureDir, 'dup-a.ts'),
      path.join(fixtureDir, 'dup-b.ts'),
    ]);
    const sourceFiles = project.getSourceFiles();

    const hashed = hashAllFunctions(sourceFiles, 3);
    const pairs = findSimilarPairs(hashed, 0.85);
    const clusters = clusterDuplicates(pairs, hashed);

    expect(clusters.length).toBe(1);
    expect(clusters[0].members.length).toBe(2);
    expect(clusters[0].members.map((m) => m.symbol)).toEqual(
      expect.arrayContaining(['calculateTotal', 'computeSum'])
    );
  });
});

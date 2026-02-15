import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { createProjectFromFiles } from '@mycelium/core';
import { findDeadExports } from '../src/agents/decomposer/dead-exports.js';

describe('Decomposer — dead exports', () => {
  it('detects exports that are never imported', () => {
    const fixtureDir = path.resolve(__dirname, 'fixtures/dead-exports');
    const project = createProjectFromFiles([
      path.join(fixtureDir, 'a.ts'),
      path.join(fixtureDir, 'b.ts'),
    ]);
    const sourceFiles = project.getSourceFiles();

    const findings = findDeadExports(sourceFiles);

    const deadNames = findings.map((f) => f.symbol);
    expect(deadNames).toContain('deadFunction');
    // 'consumer' from b.ts is also technically dead (not imported by anyone)
    // but usedFunction should NOT be in findings since it's imported by b.ts
    expect(deadNames).not.toContain('usedFunction');
  });
});

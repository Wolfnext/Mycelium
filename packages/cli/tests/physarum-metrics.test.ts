import { describe, it, expect } from 'vitest';
import path from 'node:path';
import {
  createProjectFromFiles,
  DependencyGraph,
  runPhysarumEngine,
  loadMetrics,
  resolveMetrics,
  DEFAULT_PHYSARUM_CONFIG,
} from '@mycelium/core';

describe('Physarum with real telemetry', () => {
  const fixtureDir = path.resolve(__dirname, 'fixtures/telemetry');

  it('uses metrics.json data instead of git fallback', () => {
    const metrics = loadMetrics(fixtureDir);
    expect(metrics).not.toBeNull();
    expect(metrics!.source).toBe('test-telemetry');
  });

  it('gives higher vitality to modules with high call counts', () => {
    const project = createProjectFromFiles([
      path.join(fixtureDir, 'hot.ts'),
      path.join(fixtureDir, 'cold.ts'),
      path.join(fixtureDir, 'dead.ts'),
    ]);
    const sourceFiles = project.getSourceFiles();
    const graph = DependencyGraph.fromSourceFiles(sourceFiles, fixtureDir);
    const nodeIds = graph.getNodes();
    const edges = graph.getEdges();

    const metrics = loadMetrics(fixtureDir)!;
    const resolved = resolveMetrics(metrics, nodeIds, edges, fixtureDir);

    expect(resolved.isRealTelemetry).toBe(true);

    // Run Physarum with real telemetry data
    const result = runPhysarumEngine(
      nodeIds,
      edges,
      resolved.edgeFlow,
      resolved.nodeActivity,
      DEFAULT_PHYSARUM_CONFIG
    );

    // Find nodes by file name
    const getVitality = (name: string) => {
      for (const [id, node] of result.network.nodes) {
        if (id.endsWith(name)) return node.vitality;
      }
      return -1;
    };

    const hotVitality = getVitality('hot.ts');
    const coldVitality = getVitality('cold.ts');
    const deadVitality = getVitality('dead.ts');

    // hot.ts should have highest vitality (50k requests + imports cold)
    expect(hotVitality).toBeGreaterThan(deadVitality);

    // cold.ts gets some heat via diffusion from hot.ts (it's imported)
    expect(coldVitality).toBeGreaterThan(deadVitality);

    // dead.ts should have lowest vitality (0 requests, no connections to hot code)
    expect(deadVitality).toBeLessThan(hotVitality);

    // dead.ts should be in dying nodes
    const dyingIds = result.dyingNodes.map((n) => n.id);
    const isDead = dyingIds.some((id) => id.endsWith('dead.ts'));
    expect(isDead).toBe(true);
  });
});

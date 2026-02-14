import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { loadMetrics, resolveMetrics } from '../src/metrics/loader.js';
import { generateMetricsTemplate } from '../src/metrics/generators.js';
import type { MetricsData } from '../src/metrics/types.js';

describe('metrics loader', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mycelium-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('returns null when no metrics file exists', () => {
    const result = loadMetrics(tmpDir);
    expect(result).toBeNull();
  });

  it('loads mycelium-metrics.json', () => {
    const metrics: MetricsData = {
      period: '30d',
      collectedAt: new Date().toISOString(),
      source: 'test',
      functions: {
        'src/api.ts:handleRequest': { calls: 5000 },
      },
      modules: {
        'src/api.ts': { requests: 10000 },
      },
    };
    fs.writeFileSync(
      path.join(tmpDir, 'mycelium-metrics.json'),
      JSON.stringify(metrics)
    );

    const result = loadMetrics(tmpDir);
    expect(result).not.toBeNull();
    expect(result!.source).toBe('test');
    expect(result!.modules['src/api.ts'].requests).toBe(10000);
  });

  it('loads from explicit path', () => {
    const metrics: MetricsData = {
      period: '7d',
      collectedAt: new Date().toISOString(),
      source: 'prometheus',
      functions: {},
      modules: { 'index.ts': { requests: 999 } },
    };
    const customPath = path.join(tmpDir, 'custom-metrics.json');
    fs.writeFileSync(customPath, JSON.stringify(metrics));

    const result = loadMetrics(tmpDir, 'custom-metrics.json');
    expect(result).not.toBeNull();
    expect(result!.source).toBe('prometheus');
  });

  it('rejects invalid JSON', () => {
    fs.writeFileSync(
      path.join(tmpDir, 'mycelium-metrics.json'),
      '{ invalid json'
    );
    const result = loadMetrics(tmpDir);
    expect(result).toBeNull();
  });

  it('rejects metrics without required fields', () => {
    fs.writeFileSync(
      path.join(tmpDir, 'mycelium-metrics.json'),
      JSON.stringify({ foo: 'bar' })
    );
    const result = loadMetrics(tmpDir);
    expect(result).toBeNull();
  });
});

describe('resolveMetrics', () => {
  it('maps module metrics to node activity', () => {
    const metrics: MetricsData = {
      period: '30d',
      collectedAt: new Date().toISOString(),
      source: 'otel',
      functions: {},
      modules: {
        'src/hot.ts': { requests: 50000 },
        'src/cold.ts': { requests: 0 },
      },
    };

    const rootDir = '/project';
    const nodeIds = ['/project/src/hot.ts', '/project/src/cold.ts'];
    const edges = [{ source: '/project/src/hot.ts', target: '/project/src/cold.ts' }];

    const resolved = resolveMetrics(metrics, nodeIds, edges, rootDir);

    expect(resolved.isRealTelemetry).toBe(true);
    expect(resolved.source).toBe('otel');

    const hotActivity = resolved.nodeActivity.get('/project/src/hot.ts') ?? 0;
    const coldActivity = resolved.nodeActivity.get('/project/src/cold.ts') ?? 0;
    expect(hotActivity).toBeGreaterThan(coldActivity);
  });

  it('aggregates function metrics into module activity', () => {
    const metrics: MetricsData = {
      period: '30d',
      collectedAt: new Date().toISOString(),
      source: 'manual',
      functions: {
        'src/api.ts:getUser': { calls: 3000 },
        'src/api.ts:updateUser': { calls: 1000 },
      },
      modules: {},
    };

    const rootDir = '/project';
    const nodeIds = ['/project/src/api.ts'];
    const edges: any[] = [];

    const resolved = resolveMetrics(metrics, nodeIds, edges, rootDir);
    const activity = resolved.nodeActivity.get('/project/src/api.ts') ?? 0;
    expect(activity).toBeGreaterThan(0);
  });

  it('computes edge flow from node activities', () => {
    const metrics: MetricsData = {
      period: '30d',
      collectedAt: new Date().toISOString(),
      source: 'otel',
      functions: {},
      modules: {
        'src/a.ts': { requests: 10000 },
        'src/b.ts': { requests: 5000 },
      },
    };

    const rootDir = '/project';
    const nodeIds = ['/project/src/a.ts', '/project/src/b.ts'];
    const edges = [{ source: '/project/src/a.ts', target: '/project/src/b.ts' }];

    const resolved = resolveMetrics(metrics, nodeIds, edges, rootDir);
    const edgeKey = '/project/src/a.ts->/project/src/b.ts';
    const flow = resolved.edgeFlow.get(edgeKey) ?? 0;
    expect(flow).toBeGreaterThan(0);
  });
});

describe('generateMetricsTemplate', () => {
  it('creates template with discovered modules', () => {
    const template = generateMetricsTemplate([
      'src/api.ts',
      'src/utils.ts',
      'src/index.ts',
    ]);

    expect(template.source).toBe('manual');
    expect(template.period).toBe('30d');
    expect(Object.keys(template.modules)).toHaveLength(3);
    expect(template.modules['src/api.ts']).toEqual({ requests: 0 });
  });
});

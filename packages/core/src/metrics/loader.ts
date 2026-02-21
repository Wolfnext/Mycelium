import fs from 'node:fs';
import path from 'node:path';
import type { MetricsData, MetricsResolution } from './types.js';
import { METRICS_FILENAMES } from './types.js';

export function loadMetrics(
  rootDir: string,
  metricsPath?: string
): MetricsData | null {
  if (metricsPath) {
    const resolved = path.resolve(rootDir, metricsPath);
    return readMetricsFile(resolved);
  }

  // Auto-discover
  for (const filename of METRICS_FILENAMES) {
    const filePath = path.resolve(rootDir, filename);
    const data = readMetricsFile(filePath);
    if (data) return data;
  }

  return null;
}

function readMetricsFile(filePath: string): MetricsData | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!isValidMetrics(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isValidMetrics(data: unknown): data is MetricsData {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  return (
    typeof obj.period === 'string' &&
    typeof obj.source === 'string' &&
    typeof obj.functions === 'object' && obj.functions !== null &&
    typeof obj.modules === 'object' && obj.modules !== null
  );
}

/**
 * Maps relative paths from metrics.json to absolute node IDs
 * and normalizes activity values for Physarum consumption.
 */
export function resolveMetrics(
  metrics: MetricsData,
  nodeIds: string[],
  edges: Array<{ source: string; target: string }>,
  rootDir: string
): MetricsResolution {
  const nodeActivity = new Map<string, number>();
  const edgeFlow = new Map<string, number>();

  // Build lookup: basename and relative path → absolute path
  const pathLookup = new Map<string, string>();
  for (const absPath of nodeIds) {
    const rel = path.relative(rootDir, absPath);
    pathLookup.set(rel, absPath);
    pathLookup.set(rel.replace(/\\/g, '/'), absPath);
    // Also map by basename for fuzzy matching
    const base = path.basename(absPath);
    if (!pathLookup.has(base)) {
      pathLookup.set(base, absPath);
    }
  }

  function resolveToAbs(key: string): string | null {
    // Direct match
    if (nodeIds.includes(key)) return key;
    // Relative path match
    const abs = pathLookup.get(key);
    if (abs) return abs;
    // Try stripping leading ./ or src/
    const stripped = key.replace(/^\.\//, '').replace(/^src\//, '');
    return pathLookup.get(stripped) ?? null;
  }

  // Module-level activity
  for (const [modKey, modMetrics] of Object.entries(metrics.modules)) {
    const absPath = resolveToAbs(modKey);
    if (absPath) {
      nodeActivity.set(absPath, modMetrics.requests);
    }
  }

  // Function-level: aggregate into module activity
  for (const [fnKey, fnMetrics] of Object.entries(metrics.functions)) {
    // fnKey is "filePath:functionName"
    const colonIdx = fnKey.lastIndexOf(':');
    if (colonIdx === -1) continue;
    const modKey = fnKey.substring(0, colonIdx);
    const absPath = resolveToAbs(modKey);
    if (absPath) {
      const current = nodeActivity.get(absPath) ?? 0;
      nodeActivity.set(absPath, current + fnMetrics.calls);
    }
  }

  // Edge flow: average activity of connected nodes
  for (const edge of edges) {
    const srcActivity = nodeActivity.get(edge.source) ?? 0;
    const tgtActivity = nodeActivity.get(edge.target) ?? 0;
    const edgeKey = `${edge.source}->${edge.target}`;
    // Flow proportional to the activity of both endpoints
    edgeFlow.set(edgeKey, (srcActivity + tgtActivity) / 2);
  }

  // Normalize: scale to reasonable range for Physarum
  const maxActivity = Math.max(1, ...[...nodeActivity.values()]);
  for (const [key, val] of nodeActivity) {
    nodeActivity.set(key, (val / maxActivity) * 10);
  }
  for (const [key, val] of edgeFlow) {
    edgeFlow.set(key, (val / maxActivity) * 10);
  }

  return {
    edgeFlow,
    nodeActivity,
    isRealTelemetry: true,
    source: metrics.source,
  };
}

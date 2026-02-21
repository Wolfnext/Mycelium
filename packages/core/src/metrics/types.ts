/**
 * Telemetry metrics types.
 *
 * Universal format for ingesting runtime data from
 * OpenTelemetry, Prometheus, Datadog, or custom sources.
 */

export interface FunctionMetrics {
  /** Call count in the measurement period */
  calls: number;
  /** p99 latency in ms (optional) */
  p99Ms?: number;
  /** Error rate 0–1 (optional) */
  errorRate?: number;
  /** Last called timestamp ISO (optional) */
  lastCalled?: string;
}

export interface ModuleMetrics {
  /** Total requests/invocations hitting this module */
  requests: number;
  /** Average response time ms (optional) */
  avgMs?: number;
  /** Unique callers/consumers (optional) */
  uniqueCallers?: number;
}

export interface MetricsData {
  /** Measurement period (e.g., "30d", "7d", "24h") */
  period: string;
  /** When these metrics were collected */
  collectedAt: string;
  /** Source system (e.g., "opentelemetry", "prometheus", "datadog", "manual") */
  source: string;
  /** Function-level metrics keyed by "filePath:functionName" */
  functions: Record<string, FunctionMetrics>;
  /** Module-level metrics keyed by relative file path */
  modules: Record<string, ModuleMetrics>;
}

export interface MetricsResolution {
  /** Resolved flow per edge key "source->target" */
  edgeFlow: Map<string, number>;
  /** Resolved activity per node (module path) */
  nodeActivity: Map<string, number>;
  /** Whether real telemetry was used (vs git fallback) */
  isRealTelemetry: boolean;
  /** Source of the data */
  source: string;
}

export const METRICS_FILENAMES = [
  'mycelium-metrics.json',
  'metrics.json',
  '.mycelium/metrics.json',
];

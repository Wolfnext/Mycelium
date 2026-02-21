import type { MetricsData, FunctionMetrics, ModuleMetrics } from './types.js';

export function generateMetricsTemplate(
  modulePaths: string[]
): MetricsData {
  const functions: Record<string, FunctionMetrics> = {};
  const modules: Record<string, ModuleMetrics> = {};

  for (const mod of modulePaths) {
    modules[mod] = { requests: 0 };
  }

  return {
    period: '30d',
    collectedAt: new Date().toISOString(),
    source: 'manual',
    functions,
    modules,
  };
}

export function generateOtelExportScript(): string {
  return `#!/usr/bin/env node
/**
 * Mycelium — OpenTelemetry Metrics Exporter
 *
 * This script queries your OpenTelemetry backend and generates
 * a mycelium-metrics.json file for Physarum analysis.
 *
 * Prerequisites:
 *   npm install @opentelemetry/api @opentelemetry/sdk-metrics
 *
 * Customize the OTEL_ENDPOINT and queries below for your setup.
 */

const OTEL_ENDPOINT = process.env.OTEL_ENDPOINT || 'http://localhost:4318';
const PERIOD = '30d';

async function fetchMetrics() {
  // TODO: Replace with your actual OTEL/Prometheus/Jaeger queries
  // Example: query Prometheus for function call counts
  //
  // const response = await fetch(
  //   \`\${PROM_URL}/api/v1/query?query=function_calls_total[30d]\`
  // );
  // const data = await response.json();

  const metrics = {
    period: PERIOD,
    collectedAt: new Date().toISOString(),
    source: 'opentelemetry',
    functions: {
      // "src/checkout.ts:processPayment": { calls: 14523, p99Ms: 230 },
    },
    modules: {
      // "src/checkout.ts": { requests: 50000 },
    },
  };

  const fs = require('fs');
  fs.writeFileSync(
    'mycelium-metrics.json',
    JSON.stringify(metrics, null, 2)
  );
  console.log('Written mycelium-metrics.json');
}

fetchMetrics().catch(console.error);
`;
}

export function generatePrometheusScript(): string {
  return `#!/usr/bin/env node
/**
 * Mycelium — Prometheus Metrics Exporter
 *
 * Queries Prometheus for function/module call frequencies
 * and generates mycelium-metrics.json.
 *
 * Set PROMETHEUS_URL env var to your Prometheus instance.
 */

const PROMETHEUS_URL = process.env.PROMETHEUS_URL || 'http://localhost:9090';
const PERIOD = '30d';

async function query(promql) {
  const url = \`\${PROMETHEUS_URL}/api/v1/query?query=\${encodeURIComponent(promql)}\`;
  const res = await fetch(url);
  const data = await res.json();
  return data.data?.result || [];
}

async function main() {
  // Customize these PromQL queries for your instrumentation
  // Example: rate of HTTP requests per handler
  const results = await query('sum by (handler) (rate(http_requests_total[30d]))');

  const modules = {};
  for (const result of results) {
    const handler = result.metric.handler || 'unknown';
    modules[handler] = { requests: Math.round(parseFloat(result.value[1])) };
  }

  const metrics = {
    period: PERIOD,
    collectedAt: new Date().toISOString(),
    source: 'prometheus',
    functions: {},
    modules,
  };

  const fs = require('fs');
  fs.writeFileSync('mycelium-metrics.json', JSON.stringify(metrics, null, 2));
  console.log(\`Written mycelium-metrics.json with \${Object.keys(modules).length} modules\`);
}

main().catch(console.error);
`;
}

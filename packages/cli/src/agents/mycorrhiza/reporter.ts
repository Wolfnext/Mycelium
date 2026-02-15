import type {
  Finding,
  ModuleMetabolism,
  HealthReport,
  GraphJSON,
} from '@mycelium/core';
import { DependencyGraph, tarjanSCC, relativePath } from '@mycelium/core';

const AGING_THRESHOLD_DAYS = 180;
const AGING_CONFIDENCE_NORMALIZER = 365;

export function generateFindings(
  metabolism: ModuleMetabolism[],
  graph: DependencyGraph,
  couplingThreshold: number,
  rootDir: string
): Finding[] {
  const findings: Finding[] = [];

  // High coupling modules
  for (const mod of metabolism) {
    if (mod.couplingScore > couplingThreshold) {
      findings.push({
        agent: 'mycorrhiza',
        rule: 'high-coupling',
        message: `Module has high coupling score (${(mod.couplingScore * 100).toFixed(0)}%). Fan-in: ${mod.fanIn}, Fan-out: ${mod.fanOut}.`,
        severity: 'warning',
        confidence: mod.couplingScore,
        filePath: mod.filePath,
        symbol: relativePath(mod.filePath, rootDir),
        meta: {
          fanIn: mod.fanIn,
          fanOut: mod.fanOut,
          couplingScore: mod.couplingScore,
        },
      });
    }
  }

  // Aging modules (old + low churn)
  for (const mod of metabolism) {
    if (mod.age > AGING_THRESHOLD_DAYS && mod.churnRate === 0) {
      const confidence = Math.min(1, mod.age / AGING_CONFIDENCE_NORMALIZER);
      findings.push({
        agent: 'mycorrhiza',
        rule: 'aging-module',
        message: `Module is ${mod.age} days old with zero recent activity. May be stale.`,
        severity: 'info',
        confidence,
        filePath: mod.filePath,
        symbol: relativePath(mod.filePath, rootDir),
        meta: { age: mod.age, churnRate: mod.churnRate },
      });
    }
  }

  // Circular dependencies
  const sccs = tarjanSCC(graph);
  for (const scc of sccs) {
    const cycle = scc.map((p) => relativePath(p, rootDir)).join(' -> ');
    for (const filePath of scc) {
      findings.push({
        agent: 'mycorrhiza',
        rule: 'circular-dependency',
        message: `Part of circular dependency: ${cycle}`,
        severity: 'warning',
        confidence: 0.9,
        filePath,
        meta: { cycle: scc },
      });
    }
  }

  return findings;
}

export function buildHealthReport(
  metabolism: ModuleMetabolism[],
  graph: DependencyGraph,
  couplingThreshold: number,
  rootDir: string
): HealthReport {
  const circularDeps = tarjanSCC(graph);
  const highCoupling = metabolism.filter(
    (m) => m.couplingScore > couplingThreshold
  );
  const agingModules = metabolism.filter(
    (m) => m.age > AGING_THRESHOLD_DAYS && m.churnRate === 0
  );

  const metabolismByPath = new Map(metabolism.map((m) => [m.filePath, m]));
  const nodes = graph.getNodes().map((id) => {
    const mod = metabolismByPath.get(id);
    return {
      id: relativePath(id, rootDir),
      loc: mod?.loc ?? 0,
      fanIn: graph.fanIn(id),
      fanOut: graph.fanOut(id),
    };
  });

  const edges = graph.getEdges().map((e) => ({
    source: relativePath(e.source, rootDir),
    target: relativePath(e.target, rootDir),
  }));

  const graphJSON: GraphJSON = { nodes, edges };

  return {
    modules: metabolism,
    circularDeps,
    highCoupling,
    agingModules,
    graph: graphJSON,
  };
}

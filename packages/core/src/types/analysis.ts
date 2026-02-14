import type { AgentName } from './config.js';

export type Severity = 'info' | 'warning' | 'error';

export interface Finding {
  /** Which agent produced this finding */
  agent: AgentName;
  /** Rule/check identifier */
  rule: string;
  /** Human-readable message */
  message: string;
  /** Severity level */
  severity: Severity;
  /** Confidence score 0–1 */
  confidence: number;
  /** File path (relative to root) */
  filePath: string;
  /** Line number (1-based) */
  line?: number;
  /** Symbol name (function, class, export) */
  symbol?: string;
  /** Additional metadata */
  meta?: Record<string, unknown>;
}

export interface AgentResult {
  agent: AgentName;
  findings: Finding[];
  duration: number;
  filesAnalyzed: number;
}

export interface CombinedReport {
  timestamp: Date;
  rootDir: string;
  agents: AgentResult[];
  totalFindings: number;
  summary: {
    decomposer: number;
    symbiont: number;
    mycorrhiza: number;
    physarum: number;
  };
}

/** Duplication cluster for Symbiont */
export interface DuplicationCluster {
  id: number;
  members: DuplicationMember[];
  similarity: number;
}

export interface DuplicationMember {
  filePath: string;
  line: number;
  endLine: number;
  symbol: string;
  hash: string;
}

/** Dependency graph node for Mycorrhiza */
export interface ModuleNode {
  filePath: string;
  imports: string[];
  exports: string[];
  loc: number;
  fanIn: number;
  fanOut: number;
  couplingScore: number;
}

export interface ModuleMetabolism {
  filePath: string;
  age: number;
  churnRate: number;
  fanIn: number;
  fanOut: number;
  couplingScore: number;
  loc: number;
}

export interface HealthReport {
  modules: ModuleMetabolism[];
  circularDeps: string[][];
  highCoupling: ModuleMetabolism[];
  agingModules: ModuleMetabolism[];
  graph: GraphJSON;
}

export interface GraphJSON {
  nodes: { id: string; loc: number; fanIn: number; fanOut: number }[];
  edges: { source: string; target: string }[];
}

// Types
export type {
  Severity,
  Finding,
  AgentResult,
  CombinedReport,
  DuplicationCluster,
  DuplicationMember,
  ModuleNode,
  ModuleMetabolism,
  HealthReport,
  GraphJSON,
} from './types/analysis.js';
export type { MyceliumConfig, AgentName } from './types/config.js';
export { DEFAULT_CONFIG } from './types/config.js';
export type { GitCommit, GitFileHistory, GitBlameEntry, GitBlameSummary } from './types/git.js';

// Utils
export { parseDate, isExpired, daysDiff, daysSince, formatDate } from './utils/date.js';
export { collectFiles, relativePath } from './utils/glob.js';
export { clamp, weightedConfidence, combineConfidence } from './utils/confidence.js';

// Git
export {
  getGitClient,
  isGitRepo,
  getGitRoot,
  resetGitClient,
} from './git/client.js';
export { getFileHistory, getFunctionCallFrequency, getChurnRate } from './git/log.js';
export { getBlame } from './git/blame.js';

// AST
export { getProject, createProjectFromFiles, resetProject } from './ast/project.js';
export { getExpiresTags, getTtlTags, getOwnerTags } from './ast/jsdoc.js';
export type { ExpiresTag, TtlTag, OwnerTag } from './ast/jsdoc.js';
export { getExports, getImports, getDeclarations, walkNodes } from './ast/traverse.js';
export type { ExportInfo, ImportInfo } from './ast/traverse.js';
export {
  getStructuralSignature,
  hashSignature,
  getSyntaxKindSequence,
  levenshteinDistance,
  syntaxSimilarity,
} from './ast/signatures.js';
export type { SyntaxTriple } from './ast/signatures.js';

// Graph
export { DependencyGraph } from './graph/dependency-graph.js';
export { bfs, dfs, tarjanSCC } from './graph/algorithms.js';
export {
  couplingScore,
  allCouplingScores,
  highFanInModules,
  highFanOutModules,
} from './graph/metrics.js';

// Physarum
export type { PhysarumNode, PhysarumEdge, PhysarumNetwork, PhysarumConfig, PhysarumResult } from './physarum/types.js';
export { DEFAULT_PHYSARUM_CONFIG } from './physarum/types.js';
export {
  createNetwork,
  runPhysarumSimulation,
  physarumStep,
  findDyingEdges,
  computeNodeVitality,
} from './physarum/simulation.js';
export { heatDiffusionStep, runHeatDiffusion } from './physarum/heat-diffusion.js';
export { computePageRank } from './physarum/pagerank.js';
export { runPhysarumEngine } from './physarum/engine.js';

// Metrics
export type { FunctionMetrics, ModuleMetrics, MetricsData, MetricsResolution } from './metrics/types.js';
export { METRICS_FILENAMES } from './metrics/types.js';
export { loadMetrics, resolveMetrics } from './metrics/loader.js';
export {
  generateMetricsTemplate,
  generateOtelExportScript,
  generatePrometheusScript,
} from './metrics/generators.js';

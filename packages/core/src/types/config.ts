export interface MyceliumConfig {
  /** Root directory to analyze */
  rootDir: string;
  /** Glob patterns to include */
  include: string[];
  /** Glob patterns to exclude */
  exclude: string[];
  /** tsconfig.json path */
  tsconfig?: string;
  /** Path to metrics JSON file (auto-discovered if not set) */
  metricsPath?: string;
  /** Agents to run */
  agents: AgentName[];
  /** Minimum confidence threshold for findings */
  minConfidence: number;
  /** Output format */
  output: 'terminal' | 'json';
  /** Git-based analysis options */
  git: {
    enabled: boolean;
    /** Days to look back for activity */
    activityWindow: number;
  };
  /** Symbiont-specific options */
  symbiont: {
    /** Minimum similarity for fuzzy match (0-1) */
    similarityThreshold: number;
    /** Minimum lines to consider for duplication */
    minLines: number;
  };
  /** Mycorrhiza-specific options */
  mycorrhiza: {
    /** Coupling score threshold for flagging */
    couplingThreshold: number;
  };
  /** Physarum-specific options */
  physarum: {
    decayRate: number;
    deathThreshold: number;
    diffusionRate: number;
    coolingRate: number;
    dampingFactor: number;
    pageRankIterations: number;
    simulationCycles: number;
  };
}

export type AgentName = 'decomposer' | 'symbiont' | 'mycorrhiza' | 'physarum';

export const DEFAULT_CONFIG: MyceliumConfig = {
  rootDir: '.',
  include: ['src/**/*.ts', 'src/**/*.tsx'],
  exclude: ['node_modules/**', 'dist/**', '**/*.test.ts', '**/*.spec.ts'],
  agents: ['decomposer', 'symbiont', 'mycorrhiza', 'physarum'],
  minConfidence: 0.5,
  output: 'terminal',
  git: {
    enabled: true,
    activityWindow: 90,
  },
  symbiont: {
    similarityThreshold: 0.85,
    minLines: 3,
  },
  mycorrhiza: {
    couplingThreshold: 0.8,
  },
  physarum: {
    decayRate: 0.1,
    deathThreshold: 0.05,
    diffusionRate: 0.3,
    coolingRate: 0.05,
    dampingFactor: 0.85,
    pageRankIterations: 20,
    simulationCycles: 10,
  },
};

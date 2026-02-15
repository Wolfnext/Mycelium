import type {
  MyceliumConfig,
  AgentResult,
  CombinedReport,
  AgentName,
} from '@mycelium/core';
import { runDecomposer } from './agents/decomposer/index.js';
import { runSymbiont } from './agents/symbiont/index.js';
import { runMycorrhiza } from './agents/mycorrhiza/index.js';
import { runPhysarum } from './agents/physarum/index.js';

type AgentRunner = (config: MyceliumConfig) => Promise<AgentResult>;

const AGENT_RUNNERS: Record<AgentName, AgentRunner> = {
  decomposer: runDecomposer,
  symbiont: runSymbiont,
  mycorrhiza: runMycorrhiza,
  physarum: runPhysarum,
};

/**
 * Run specified agents and produce a combined report.
 */
export async function runAgents(
  config: MyceliumConfig,
  agents?: AgentName[]
): Promise<CombinedReport> {
  const agentsToRun = agents ?? config.agents;
  const results: AgentResult[] = [];

  for (const agent of agentsToRun) {
    const runner = AGENT_RUNNERS[agent];
    if (!runner) {
      throw new Error(`Unknown agent: ${agent}`);
    }
    const result = await runner(config);
    results.push(result);
  }

  const totalFindings = results.reduce(
    (sum, r) => sum + r.findings.length,
    0
  );

  return {
    timestamp: new Date(),
    rootDir: config.rootDir,
    agents: results,
    totalFindings,
    summary: {
      decomposer:
        results.find((r) => r.agent === 'decomposer')?.findings.length ?? 0,
      symbiont:
        results.find((r) => r.agent === 'symbiont')?.findings.length ?? 0,
      mycorrhiza:
        results.find((r) => r.agent === 'mycorrhiza')?.findings.length ?? 0,
      physarum:
        results.find((r) => r.agent === 'physarum')?.findings.length ?? 0,
    },
  };
}

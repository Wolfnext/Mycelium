import type { AgentResult, MyceliumConfig } from '@mycelium/core';
import { createProjectFromFiles, collectFiles } from '@mycelium/core';
import { hashAllFunctions } from './ast-hash.js';
import { findSimilarPairs } from './similarity.js';
import { clusterDuplicates } from './clusters.js';

export async function runSymbiont(
  config: MyceliumConfig
): Promise<AgentResult> {
  const start = Date.now();

  const filePaths = await collectFiles({
    cwd: config.rootDir,
    include: config.include,
    exclude: config.exclude,
  });

  if (filePaths.length === 0) {
    return {
      agent: 'symbiont',
      findings: [],
      duration: Date.now() - start,
      filesAnalyzed: 0,
    };
  }

  const project = createProjectFromFiles(filePaths);
  const sourceFiles = project.getSourceFiles();

  const hashed = hashAllFunctions(sourceFiles, config.symbiont.minLines);
  const pairs = findSimilarPairs(hashed, config.symbiont.similarityThreshold);
  const clusters = clusterDuplicates(pairs, hashed);

  const findings = clusters.flatMap((cluster) => {
    const memberList = cluster.members
      .map((m) => `${m.filePath}:${m.line} (${m.symbol})`)
      .join(', ');

    return cluster.members.map((member) => ({
      agent: 'symbiont' as const,
      rule: 'duplication',
      message: `Function "${member.symbol}" is part of duplication cluster #${cluster.id} (${cluster.members.length} members, ${(cluster.similarity * 100).toFixed(0)}% similar).`,
      severity: cluster.similarity >= 0.95 ? ('warning' as const) : ('info' as const),
      confidence: cluster.similarity,
      filePath: member.filePath,
      line: member.line,
      symbol: member.symbol,
      meta: {
        clusterId: cluster.id,
        clusterSize: cluster.members.length,
        similarity: cluster.similarity,
        members: memberList,
      },
    }));
  });

  return {
    agent: 'symbiont',
    findings,
    duration: Date.now() - start,
    filesAnalyzed: sourceFiles.length,
  };
}

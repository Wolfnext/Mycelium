import type { SourceFile } from 'ts-morph';
import type { ModuleMetabolism } from '@mycelium/core';
import {
  DependencyGraph,
  couplingScore,
  getFileHistory,
  getChurnRate,
  daysSince,
  isGitRepo,
} from '@mycelium/core';

/**
 * Compute metabolism metrics for each module.
 */
export async function computeMetabolism(
  sourceFiles: SourceFile[],
  graph: DependencyGraph,
  cwd?: string
): Promise<ModuleMetabolism[]> {
  const gitAvailable = await isGitRepo(cwd);
  const results: ModuleMetabolism[] = [];

  for (const sf of sourceFiles) {
    const filePath = sf.getFilePath();
    const loc = sf.getEndLineNumber();

    let age = 0;
    let churn = 0;

    if (gitAvailable) {
      try {
        const history = await getFileHistory(filePath, cwd);
        if (history.commits.length > 0) {
          const oldest = history.commits[history.commits.length - 1];
          age = daysSince(oldest.date);
        }
        churn = await getChurnRate(filePath, 30, cwd);
      } catch {
        // Git data unavailable for this file
      }
    }

    results.push({
      filePath,
      age,
      churnRate: churn,
      fanIn: graph.fanIn(filePath),
      fanOut: graph.fanOut(filePath),
      couplingScore: couplingScore(graph, filePath),
      loc,
    });
  }

  return results;
}

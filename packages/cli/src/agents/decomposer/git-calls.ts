import type { Finding } from '@mycelium/core';
import {
  getFunctionCallFrequency,
  isGitRepo,
  getExports,
} from '@mycelium/core';
import type { SourceFile } from 'ts-morph';

/**
 * Check git log for call frequency of exported functions.
 * Zero mentions in the activity window → adds +0.3 confidence to dead code suspicion.
 */
export async function findLowGitActivity(
  sourceFiles: SourceFile[],
  activityWindow: number,
  cwd?: string
): Promise<Finding[]> {
  const findings: Finding[] = [];

  if (!(await isGitRepo(cwd))) return findings;

  for (const sf of sourceFiles) {
    const exports = getExports(sf);

    for (const exp of exports) {
      const frequency = await getFunctionCallFrequency(
        exp.name,
        activityWindow,
        cwd
      );

      if (frequency === 0) {
        findings.push({
          agent: 'decomposer',
          rule: 'low-git-activity',
          message: `Export "${exp.name}" has zero mentions in git log for the last ${activityWindow} days.`,
          severity: 'info',
          confidence: 0.3,
          filePath: sf.getFilePath(),
          line: exp.line,
          symbol: exp.name,
          meta: { activityWindow, frequency },
        });
      }
    }
  }

  return findings;
}

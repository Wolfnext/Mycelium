import type { AgentResult, MyceliumConfig, Finding } from '@mycelium/core';
import { createProjectFromFiles, collectFiles, combineConfidence } from '@mycelium/core';
import { findDeadExports } from './dead-exports.js';
import { findDeadImports } from './dead-imports.js';
import { findExpiredTags } from './expired-tags.js';
import { findLowGitActivity } from './git-calls.js';

export async function runDecomposer(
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
      agent: 'decomposer',
      findings: [],
      duration: Date.now() - start,
      filesAnalyzed: 0,
    };
  }

  const project = createProjectFromFiles(filePaths);
  const sourceFiles = project.getSourceFiles();

  const deadExports = findDeadExports(sourceFiles);
  const deadImports = findDeadImports(sourceFiles);
  const expiredTags = findExpiredTags(sourceFiles);

  let gitFindings: Finding[] = [];
  if (config.git.enabled) {
    gitFindings = await findLowGitActivity(
      sourceFiles,
      config.git.activityWindow,
      config.rootDir
    );
  }

  // Merge git findings into dead exports (boost confidence)
  const allFindings = [...deadImports, ...expiredTags];
  const gitMap = new Map<string, Finding>();
  for (const f of gitFindings) {
    if (f.symbol) gitMap.set(`${f.filePath}:${f.symbol}`, f);
  }

  for (const exp of deadExports) {
    const key = `${exp.filePath}:${exp.symbol}`;
    const gitMatch = gitMap.get(key);
    if (gitMatch) {
      exp.confidence = combineConfidence([exp.confidence, gitMatch.confidence]);
      gitMap.delete(key);
    }
    allFindings.push(exp);
  }

  // Add remaining git-only findings
  for (const f of gitMap.values()) {
    allFindings.push(f);
  }

  // Filter by minConfidence
  const filtered = allFindings.filter(
    (f) => f.confidence >= config.minConfidence
  );

  return {
    agent: 'decomposer',
    findings: filtered,
    duration: Date.now() - start,
    filesAnalyzed: sourceFiles.length,
  };
}

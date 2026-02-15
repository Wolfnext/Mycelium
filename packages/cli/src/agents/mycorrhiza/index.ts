import type { AgentResult, MyceliumConfig } from '@mycelium/core';
import { createProjectFromFiles, collectFiles, DependencyGraph } from '@mycelium/core';
import { computeMetabolism } from './metabolism.js';
import { generateFindings, buildHealthReport } from './reporter.js';

export async function runMycorrhiza(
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
      agent: 'mycorrhiza',
      findings: [],
      duration: Date.now() - start,
      filesAnalyzed: 0,
    };
  }

  const project = createProjectFromFiles(filePaths);
  const sourceFiles = project.getSourceFiles();

  const graph = DependencyGraph.fromSourceFiles(sourceFiles, config.rootDir);

  const metabolism = await computeMetabolism(
    sourceFiles,
    graph,
    config.rootDir
  );

  const findings = generateFindings(
    metabolism,
    graph,
    config.mycorrhiza.couplingThreshold,
    config.rootDir
  );

  const healthReport = buildHealthReport(
    metabolism,
    graph,
    config.mycorrhiza.couplingThreshold,
    config.rootDir
  );

  if (findings.length > 0 || metabolism.length > 0) {
    findings.unshift({
      agent: 'mycorrhiza',
      rule: 'health-report',
      message: `Analyzed ${metabolism.length} modules. ${healthReport.circularDeps.length} circular dependencies, ${healthReport.highCoupling.length} high-coupling modules, ${healthReport.agingModules.length} aging modules.`,
      severity: 'info',
      confidence: 1.0,
      filePath: config.rootDir,
      meta: { healthReport },
    });
  }

  return {
    agent: 'mycorrhiza',
    findings,
    duration: Date.now() - start,
    filesAnalyzed: sourceFiles.length,
  };
}

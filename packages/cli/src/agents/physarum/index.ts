import type { AgentResult, MyceliumConfig, Finding, PhysarumConfig, MetricsResolution } from '@mycelium/core';
import {
  createProjectFromFiles,
  collectFiles,
  DependencyGraph,
  getChurnRate,
  isGitRepo,
  runPhysarumEngine,
  relativePath,
  loadMetrics,
  resolveMetrics,
} from '@mycelium/core';

export async function runPhysarum(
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
      agent: 'physarum',
      findings: [],
      duration: Date.now() - start,
      filesAnalyzed: 0,
    };
  }

  const project = createProjectFromFiles(filePaths);
  const sourceFiles = project.getSourceFiles();

  const graph = DependencyGraph.fromSourceFiles(sourceFiles, config.rootDir);
  const nodeIds = graph.getNodes();
  const edges = graph.getEdges();

  let activityData: Map<string, number>;
  let flowData: Map<string, number>;
  let dataSource = 'none';

  const metricsFile = loadMetrics(config.rootDir, config.metricsPath);

  if (metricsFile) {
    const resolved: MetricsResolution = resolveMetrics(
      metricsFile,
      nodeIds,
      edges,
      config.rootDir
    );
    activityData = resolved.nodeActivity;
    flowData = resolved.edgeFlow;
    dataSource = `telemetry:${resolved.source} (${metricsFile.period})`;
  } else {
    activityData = new Map();
    flowData = new Map();
    const gitAvailable = config.git.enabled && (await isGitRepo(config.rootDir));

    if (gitAvailable) {
      dataSource = `git-churn (${config.git.activityWindow}d)`;
      for (const nodeId of nodeIds) {
        try {
          const churn = await getChurnRate(
            nodeId,
            config.git.activityWindow,
            config.rootDir
          );
          activityData.set(nodeId, churn);
        } catch {
          activityData.set(nodeId, 0);
        }
      }

      for (const edge of edges) {
        const srcActivity = activityData.get(edge.source) ?? 0;
        const tgtActivity = activityData.get(edge.target) ?? 0;
        const edgeKey = `${edge.source}->${edge.target}`;
        flowData.set(edgeKey, (srcActivity + tgtActivity) / 2);
      }
    }
  }

  const physarumConfig: PhysarumConfig = {
    decayRate: config.physarum.decayRate,
    deathThreshold: config.physarum.deathThreshold,
    diffusionRate: config.physarum.diffusionRate,
    coolingRate: config.physarum.coolingRate,
    dampingFactor: config.physarum.dampingFactor,
    pageRankIterations: config.physarum.pageRankIterations,
    simulationCycles: config.physarum.simulationCycles,
  };

  const result = runPhysarumEngine(
    nodeIds,
    edges,
    flowData,
    activityData,
    physarumConfig
  );

  const findings: Finding[] = [];

  for (const node of result.dyingNodes) {
    findings.push({
      agent: 'physarum',
      rule: 'low-vitality',
      message: `Module vitality is ${(node.vitality * 100).toFixed(1)}% — this code is dying. Heat: ${node.heat.toFixed(3)}, Importance: ${(node.importance * nodeIds.length).toFixed(2)}x avg.`,
      severity: node.vitality < 0.1 ? 'warning' : 'info',
      confidence: 1 - node.vitality,
      filePath: node.id,
      symbol: relativePath(node.id, config.rootDir),
      meta: {
        vitality: node.vitality,
        heat: node.heat,
        importance: node.importance,
        ownActivity: node.ownActivity,
      },
    });
  }

  for (const edge of result.dyingEdges) {
    findings.push({
      agent: 'physarum',
      rule: 'dying-connection',
      message: `Connection ${relativePath(edge.source, config.rootDir)} → ${relativePath(edge.target, config.rootDir)} is dying (thickness: ${edge.thickness.toFixed(4)}, flow: ${edge.flow.toFixed(2)}).`,
      severity: 'info',
      confidence: 1 - Math.min(1, edge.thickness / physarumConfig.deathThreshold),
      filePath: edge.source,
      meta: {
        target: edge.target,
        thickness: edge.thickness,
        flow: edge.flow,
      },
    });
  }

  const topModules = result.thrivingNodes
    .slice(0, 5)
    .map((n) => `${relativePath(n.id, config.rootDir)} (${(n.vitality * 100).toFixed(0)}%)`)
    .join(', ');

  findings.unshift({
    agent: 'physarum',
    rule: 'network-summary',
    message: `Physarum [${dataSource}]: ${nodeIds.length} modules, ${edges.length} connections. ${result.dyingNodes.length} dying, ${result.thrivingNodes.length} thriving.${topModules ? ' Top: ' + topModules : ''}`,
    severity: 'info',
    confidence: 1.0,
    filePath: config.rootDir,
    meta: {
      dataSource,
      isRealTelemetry: !!metricsFile,
      totalNodes: nodeIds.length,
      totalEdges: edges.length,
      dyingNodes: result.dyingNodes.length,
      dyingEdges: result.dyingEdges.length,
      thrivingNodes: result.thrivingNodes.length,
      network: {
        nodes: [...result.network.nodes.values()].map((n) => ({
          id: relativePath(n.id, config.rootDir),
          vitality: n.vitality,
          heat: n.heat,
          importance: n.importance,
        })),
        edges: result.network.edges.map((e) => ({
          source: relativePath(e.source, config.rootDir),
          target: relativePath(e.target, config.rootDir),
          thickness: e.thickness,
          flow: e.flow,
        })),
      },
    },
  });

  return {
    agent: 'physarum',
    findings,
    duration: Date.now() - start,
    filesAnalyzed: sourceFiles.length,
  };
}

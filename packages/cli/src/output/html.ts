import type { CombinedReport } from '@mycelium/core';

/**
 * Generate a self-contained HTML visualization file.
 * Uses D3.js force-directed graph with Physarum styling.
 */
export function generateVisualizationHTML(report: CombinedReport): string {
  // Extract Physarum network data from findings
  const physarumResult = report.agents.find((a) => a.agent === 'physarum');
  const mycorrhizaResult = report.agents.find((a) => a.agent === 'mycorrhiza');

  const summaryFinding = physarumResult?.findings.find(
    (f) => f.rule === 'network-summary'
  );
  const networkData = (summaryFinding?.meta as any)?.network ?? { nodes: [], edges: [] };

  // Get health report from mycorrhiza
  const healthFinding = mycorrhizaResult?.findings.find(
    (f) => f.rule === 'health-report'
  );
  const healthReport = (healthFinding?.meta as any)?.healthReport;
  const circularDeps: string[][] = healthReport?.circularDeps ?? [];

  // Build circular dep set for edge highlighting
  const circularEdges = new Set<string>();
  for (const cycle of circularDeps) {
    for (let i = 0; i < cycle.length; i++) {
      const next = cycle[(i + 1) % cycle.length];
      circularEdges.add(`${cycle[i]}|${next}`);
      circularEdges.add(`${next}|${cycle[i]}`);
    }
  }

  // Prepare data for the template
  const graphData = {
    nodes: networkData.nodes.map((n: any) => ({
      id: n.id,
      vitality: n.vitality ?? 0.5,
      heat: n.heat ?? 0,
      importance: n.importance ?? 0,
      fanIn: n.fanIn ?? 0,
      fanOut: n.fanOut ?? 0,
      loc: n.loc ?? 0,
    })),
    edges: networkData.edges.map((e: any) => ({
      source: e.source,
      target: e.target,
      thickness: e.thickness ?? 1,
      flow: e.flow ?? 0,
      isCircular: circularEdges.has(`${e.source}|${e.target}`),
    })),
  };

  const reportSummary = {
    timestamp: report.timestamp,
    totalFindings: report.totalFindings,
    summary: report.summary,
    agents: report.agents.map((a) => ({
      agent: a.agent,
      findings: a.findings.length,
      duration: a.duration,
      filesAnalyzed: a.filesAnalyzed,
    })),
  };

  const allFindings = report.agents.flatMap((a) =>
    a.findings
      .filter((f) => f.rule !== 'network-summary' && f.rule !== 'health-report')
      .map((f) => ({
        agent: f.agent,
        rule: f.rule,
        message: f.message,
        severity: f.severity,
        confidence: f.confidence,
        filePath: f.symbol ?? f.filePath,
      }))
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Mycelium — Codebase Visualization</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    background: #0a0a0f;
    color: #e0e0e0;
    font-family: 'SF Mono', 'Fira Code', 'Cascadia Code', monospace;
    overflow: hidden;
  }
  #canvas { width: 100vw; height: 100vh; display: block; }
  .tooltip {
    position: absolute;
    background: rgba(15, 15, 25, 0.95);
    border: 1px solid rgba(100, 255, 100, 0.3);
    border-radius: 8px;
    padding: 12px 16px;
    font-size: 12px;
    line-height: 1.6;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.15s;
    max-width: 350px;
    backdrop-filter: blur(10px);
    box-shadow: 0 4px 20px rgba(0,0,0,0.5);
    z-index: 100;
  }
  .tooltip.visible { opacity: 1; }
  .tooltip .label { color: #8f8; font-weight: bold; margin-bottom: 4px; }
  .tooltip .metric { color: #aaa; }
  .tooltip .metric span { color: #fff; }

  /* Panel */
  .panel {
    position: fixed;
    top: 16px;
    right: 16px;
    width: 300px;
    max-height: calc(100vh - 32px);
    background: rgba(10, 10, 18, 0.92);
    border: 1px solid rgba(100, 255, 100, 0.15);
    border-radius: 12px;
    padding: 16px;
    overflow-y: auto;
    overflow-x: hidden;
    backdrop-filter: blur(12px);
    z-index: 50;
    font-size: 12px;
    word-wrap: break-word;
  }
  .panel h1 {
    font-size: 18px;
    color: #8f8;
    margin-bottom: 4px;
  }
  .panel .subtitle {
    color: #666;
    font-size: 11px;
    margin-bottom: 16px;
  }
  .panel h2 {
    font-size: 13px;
    color: #aaa;
    margin: 12px 0 8px;
    text-transform: uppercase;
    letter-spacing: 1px;
  }
  .stat-row {
    display: flex;
    justify-content: space-between;
    padding: 4px 0;
    border-bottom: 1px solid rgba(255,255,255,0.05);
  }
  .stat-label { color: #888; }
  .stat-value { color: #fff; font-weight: bold; }
  .agent-badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 4px;
    font-size: 10px;
    font-weight: bold;
    margin-right: 4px;
  }
  .agent-decomposer { background: rgba(180,100,255,0.2); color: #c8a0ff; }
  .agent-symbiont { background: rgba(100,200,255,0.2); color: #80d0ff; }
  .agent-mycorrhiza { background: rgba(100,255,100,0.2); color: #80ff80; }
  .agent-physarum { background: rgba(255,220,50,0.2); color: #ffd832; }

  .finding-item {
    padding: 6px 0;
    border-bottom: 1px solid rgba(255,255,255,0.03);
    font-size: 11px;
    line-height: 1.4;
  }
  .finding-item .file { color: #666; font-size: 10px; }
  .severity-error { color: #ff6060; }
  .severity-warning { color: #ffaa30; }
  .severity-info { color: #60a0ff; }

  .legend {
    margin-top: 12px;
    padding: 12px;
    background: rgba(255,255,255,0.03);
    border-radius: 8px;
  }
  .legend-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 3px 0;
    font-size: 11px;
  }
  .legend-dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  /* Controls */
  .controls {
    position: fixed;
    bottom: 16px;
    left: 16px;
    display: flex;
    gap: 8px;
    z-index: 50;
  }
  .controls button {
    background: rgba(15, 15, 25, 0.9);
    border: 1px solid rgba(100, 255, 100, 0.2);
    color: #8f8;
    padding: 8px 16px;
    border-radius: 8px;
    cursor: pointer;
    font-family: inherit;
    font-size: 12px;
    transition: all 0.2s;
  }
  .controls button:hover {
    background: rgba(100, 255, 100, 0.1);
    border-color: rgba(100, 255, 100, 0.5);
  }
  .controls button.active {
    background: rgba(100, 255, 100, 0.2);
    border-color: #8f8;
  }

  /* Title */
  .title-bar {
    position: fixed;
    top: 16px;
    left: 16px;
    z-index: 50;
  }
  .title-bar h1 {
    font-size: 24px;
    color: #8f8;
    text-shadow: 0 0 20px rgba(100,255,100,0.3);
  }
  .title-bar .sub {
    color: #555;
    font-size: 11px;
  }
</style>
</head>
<body>

<svg id="canvas"></svg>
<div class="tooltip" id="tooltip"></div>

<div class="title-bar">
  <h1>&#x1F344; Mycelium</h1>
  <div class="sub">Physarum Network Visualization</div>
</div>

<div class="controls">
  <button id="btn-vitality" class="active" onclick="setColorMode('vitality')">Vitality</button>
  <button id="btn-heat" onclick="setColorMode('heat')">Heat</button>
  <button id="btn-importance" onclick="setColorMode('importance')">PageRank</button>
  <button id="btn-pulse" onclick="togglePulse()">Pulse</button>
</div>

<div class="panel">
  <h1>Analysis Report</h1>
  <div class="subtitle" id="report-time"></div>

  <h2>Summary</h2>
  <div id="summary-stats"></div>

  <div class="legend">
    <div class="legend-item"><div class="legend-dot" style="background:#00ff88"></div> Thriving (>70%)</div>
    <div class="legend-item"><div class="legend-dot" style="background:#ffaa00"></div> Weakening (20-70%)</div>
    <div class="legend-item"><div class="legend-dot" style="background:#ff3333"></div> Dying (<20%)</div>
    <div class="legend-item"><div class="legend-dot" style="background:#ff00ff; border: 2px dashed #ff00ff; width:10px; height:10px;"></div> Circular dep</div>
  </div>

  <h2>Findings (${allFindings.length})</h2>
  <div id="findings-list"></div>
</div>

<script src="https://d3js.org/d3.v7.min.js"></script>
<script>
const graphData = ${JSON.stringify(graphData)};
const reportSummary = ${JSON.stringify(reportSummary)};
const allFindings = ${JSON.stringify(allFindings)};

// State
let colorMode = 'vitality';
let pulseEnabled = true;

// Colors
function vitalityColor(v) {
  if (v > 0.7) return d3.interpolateRgb('#005500', '#00ff88')(Math.min(1, (v - 0.7) / 0.3));
  if (v > 0.2) return d3.interpolateRgb('#aa5500', '#ffaa00')((v - 0.2) / 0.5);
  return d3.interpolateRgb('#550000', '#ff3333')(v / 0.2);
}

function heatColor(h) {
  if (h <= 0) return '#222';
  const norm = Math.min(1, h / 5);
  return d3.interpolateInferno(0.2 + norm * 0.7);
}

function importanceColor(imp, count) {
  const norm = Math.min(1, imp * count);
  return d3.interpolateViridis(0.1 + norm * 0.8);
}

function getNodeColor(d) {
  if (colorMode === 'heat') return heatColor(d.heat);
  if (colorMode === 'importance') return importanceColor(d.importance, graphData.nodes.length);
  return vitalityColor(d.vitality);
}

function getNodeRadius(d) {
  const base = 4 + d.vitality * 16;
  return Math.max(3, base);
}

function getEdgeWidth(d) {
  return Math.max(0.3, Math.min(2.5, d.thickness * 1.5));
}

function getEdgeColor(d) {
  if (d.isCircular) return 'rgba(255, 0, 255, 0.7)';
  const alpha = Math.max(0.06, Math.min(0.35, d.thickness * 0.25));
  return \`rgba(100, 200, 100, \${alpha})\`;
}

// Setup SVG
const width = window.innerWidth;
const height = window.innerHeight;
const svg = d3.select('#canvas').attr('width', width).attr('height', height);

// Glow filter — subtle, small radius
const defs = svg.append('defs');
const filter = defs.append('filter').attr('id', 'glow').attr('x', '-50%').attr('y', '-50%').attr('width', '200%').attr('height', '200%');
filter.append('feGaussianBlur').attr('stdDeviation', '1.5').attr('result', 'coloredBlur');
const merge = filter.append('feMerge');
merge.append('feMergeNode').attr('in', 'coloredBlur');
merge.append('feMergeNode').attr('in', 'SourceGraphic');

// Soft glow for the outer ring only
const softGlow = defs.append('filter').attr('id', 'softglow').attr('x', '-100%').attr('y', '-100%').attr('width', '300%').attr('height', '300%');
softGlow.append('feGaussianBlur').attr('stdDeviation', '4').attr('result', 'blur');
const sgMerge = softGlow.append('feMerge');
sgMerge.append('feMergeNode').attr('in', 'blur');

// Background particles (spores)
const sporeGroup = svg.append('g').attr('class', 'spores');
for (let i = 0; i < 60; i++) {
  sporeGroup.append('circle')
    .attr('cx', Math.random() * width)
    .attr('cy', Math.random() * height)
    .attr('r', Math.random() * 1.5 + 0.3)
    .attr('fill', 'rgba(100,255,100,0.08)')
    .datum({ vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3 });
}

// Force simulation
const simulation = d3.forceSimulation(graphData.nodes)
  .force('link', d3.forceLink(graphData.edges).id(d => d.id).distance(100))
  .force('charge', d3.forceManyBody().strength(-200))
  .force('center', d3.forceCenter(width / 2 - 100, height / 2))
  .force('collision', d3.forceCollide().radius(d => getNodeRadius(d) + 5));

const g = svg.append('g');

// Zoom
svg.call(d3.zoom().scaleExtent([0.2, 5]).on('zoom', (e) => {
  g.attr('transform', e.transform);
}));

// Edges
const edges = g.append('g')
  .selectAll('line')
  .data(graphData.edges)
  .join('line')
  .attr('stroke', getEdgeColor)
  .attr('stroke-width', getEdgeWidth)
  .attr('stroke-dasharray', d => d.isCircular ? '6,3' : null);

// Node groups
const nodeGroups = g.append('g')
  .selectAll('g')
  .data(graphData.nodes)
  .join('g')
  .call(d3.drag()
    .on('start', (e, d) => { if (!e.active) simulation.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
    .on('drag', (e, d) => { d.fx = e.x; d.fy = e.y; })
    .on('end', (e, d) => { if (!e.active) simulation.alphaTarget(0); d.fx = null; d.fy = null; })
  );

// Outer glow ring — soft, NO SourceGraphic, just blur
nodeGroups.append('circle')
  .attr('class', 'glow-ring')
  .attr('r', d => getNodeRadius(d) + 6)
  .attr('fill', d => getNodeColor(d))
  .attr('stroke', 'none')
  .attr('opacity', d => 0.15 * d.vitality)
  .style('filter', 'url(#softglow)');

// Inner circle — crisp, no filter
nodeGroups.append('circle')
  .attr('class', 'node-circle')
  .attr('r', getNodeRadius)
  .attr('fill', getNodeColor)
  .attr('stroke', d => {
    const c = d3.color(getNodeColor(d));
    return c ? c.brighter(1.5).toString() : '#fff';
  })
  .attr('stroke-width', 1.5)
  .attr('opacity', 0.95);

// Labels (short file names)
nodeGroups.append('text')
  .text(d => {
    const parts = d.id.split('/');
    return parts[parts.length - 1].replace(/\\.tsx?$/, '');
  })
  .attr('dx', d => getNodeRadius(d) + 5)
  .attr('dy', 4)
  .attr('fill', '#888')
  .attr('font-size', '10px')
  .attr('font-family', 'inherit');

// Tooltip
const tooltip = document.getElementById('tooltip');
nodeGroups.on('mouseover', (e, d) => {
  tooltip.innerHTML = \`
    <div class="label">\${d.id}</div>
    <div class="metric">Vitality: <span>\${(d.vitality * 100).toFixed(1)}%</span></div>
    <div class="metric">Heat: <span>\${d.heat.toFixed(3)}</span></div>
    <div class="metric">PageRank: <span>\${(d.importance * graphData.nodes.length).toFixed(2)}x avg</span></div>
    <div class="metric">Fan-in: <span>\${d.fanIn}</span> / Fan-out: <span>\${d.fanOut}</span></div>
    <div class="metric">LOC: <span>\${d.loc}</span></div>
  \`;
  tooltip.classList.add('visible');
}).on('mousemove', (e) => {
  tooltip.style.left = (e.pageX + 15) + 'px';
  tooltip.style.top = (e.pageY - 10) + 'px';
}).on('mouseout', () => {
  tooltip.classList.remove('visible');
});

// Tick
simulation.on('tick', () => {
  edges
    .attr('x1', d => d.source.x).attr('y1', d => d.source.y)
    .attr('x2', d => d.target.x).attr('y2', d => d.target.y);
  nodeGroups.attr('transform', d => \`translate(\${d.x},\${d.y})\`);
});

// Pulse animation
let pulsePhase = 0;
function animatePulse() {
  if (!pulseEnabled) { requestAnimationFrame(animatePulse); return; }
  pulsePhase += 0.02;

  nodeGroups.selectAll('.glow-ring')
    .attr('r', d => getNodeRadius(d) + 6 + Math.sin(pulsePhase + d.vitality * 5) * 3 * d.vitality)
    .attr('opacity', d => (0.08 + Math.sin(pulsePhase + d.vitality * 3) * 0.08) * d.vitality);

  // Spore drift
  sporeGroup.selectAll('circle').each(function() {
    const el = d3.select(this);
    const dd = el.datum();
    let cx = +el.attr('cx') + dd.vx;
    let cy = +el.attr('cy') + dd.vy;
    if (cx < 0) cx = width; if (cx > width) cx = 0;
    if (cy < 0) cy = height; if (cy > height) cy = 0;
    el.attr('cx', cx).attr('cy', cy);
  });

  requestAnimationFrame(animatePulse);
}
animatePulse();

// Color mode switching
function setColorMode(mode) {
  colorMode = mode;
  document.querySelectorAll('.controls button').forEach(b => b.classList.remove('active'));
  document.getElementById('btn-' + mode).classList.add('active');
  nodeGroups.selectAll('.node-circle').transition().duration(500)
    .attr('fill', getNodeColor)
    .attr('stroke', d => { const c = d3.color(getNodeColor(d)); return c ? c.brighter(1.5).toString() : '#fff'; });
  nodeGroups.selectAll('.glow-ring').transition().duration(500).attr('fill', getNodeColor);
}

function togglePulse() {
  pulseEnabled = !pulseEnabled;
  document.getElementById('btn-pulse').classList.toggle('active', pulseEnabled);
}

// Populate panel
document.getElementById('report-time').textContent = new Date(reportSummary.timestamp).toLocaleString();

const statsDiv = document.getElementById('summary-stats');
statsDiv.innerHTML = \`
  <div class="stat-row"><span class="stat-label">Total findings</span><span class="stat-value">\${reportSummary.totalFindings}</span></div>
  <div class="stat-row"><span class="stat-label">Decomposer</span><span class="stat-value">\${reportSummary.summary.decomposer}</span></div>
  <div class="stat-row"><span class="stat-label">Symbiont</span><span class="stat-value">\${reportSummary.summary.symbiont}</span></div>
  <div class="stat-row"><span class="stat-label">Mycorrhiza</span><span class="stat-value">\${reportSummary.summary.mycorrhiza}</span></div>
  <div class="stat-row"><span class="stat-label">Physarum</span><span class="stat-value">\${reportSummary.summary.physarum}</span></div>
  <div class="stat-row"><span class="stat-label">Modules</span><span class="stat-value">\${graphData.nodes.length}</span></div>
  <div class="stat-row"><span class="stat-label">Connections</span><span class="stat-value">\${graphData.edges.length}</span></div>
\`;

const findingsDiv = document.getElementById('findings-list');
const agentColors = { decomposer: 'agent-decomposer', symbiont: 'agent-symbiont', mycorrhiza: 'agent-mycorrhiza', physarum: 'agent-physarum' };
const sevColors = { error: 'severity-error', warning: 'severity-warning', info: 'severity-info' };
findingsDiv.innerHTML = allFindings.slice(0, 50).map(f => \`
  <div class="finding-item">
    <span class="agent-badge \${agentColors[f.agent]}">\${f.agent}</span>
    <span class="\${sevColors[f.severity]}">\${f.message.substring(0, 120)}</span>
    <div class="file">\${f.filePath} · \${(f.confidence * 100).toFixed(0)}%</div>
  </div>
\`).join('') + (allFindings.length > 50 ? '<div style="color:#555;padding:8px">...and ' + (allFindings.length - 50) + ' more</div>' : '');
</script>
</body>
</html>`;
}

import { Command } from 'commander';
import { execFile } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import type { AgentName } from '@mycelium/core';
import {
  collectFiles,
  generateMetricsTemplate,
  generateOtelExportScript,
  generatePrometheusScript,
  loadMetrics,
  relativePath,
} from '@mycelium/core';
import { loadConfig, generateDefaultConfig } from './config.js';
import { runAgents } from './runner.js';
import { printReport, printError, printSuccess } from './output/terminal.js';
import { printJSON } from './output/json.js';
import { generateVisualizationHTML } from './output/html.js';

const program = new Command();

program
  .name('mycelium')
  .description('Biodegradable Code Toolkit — analyze dead, duplicated, and unhealthy code')
  .version('0.1.0');

program
  .command('scan')
  .description('Run analysis agents on the codebase')
  .option('-a, --agent <name>', 'Run a specific agent (decomposer, symbiont, mycorrhiza)')
  .option('-j, --json', 'Output as JSON')
  .option('-c, --config <path>', 'Config file path')
  .option('--min-confidence <n>', 'Minimum confidence threshold (0-1)', parseFloat)
  .option('--root <dir>', 'Root directory to analyze')
  .action(async (options) => {
    try {
      const rootDir = path.resolve(options.root ?? '.');
      const config = await loadConfig(rootDir);

      if (options.minConfidence !== undefined) {
        config.minConfidence = options.minConfidence;
      }
      if (options.json) {
        config.output = 'json';
      }

      const agents: AgentName[] | undefined = options.agent
        ? [options.agent as AgentName]
        : undefined;

      const report = await runAgents(config, agents);

      if (config.output === 'json') {
        printJSON(report);
      } else {
        printReport(report);
      }

      // Exit with error code if any error-severity findings
      const hasErrors = report.agents.some((a) =>
        a.findings.some((f) => f.severity === 'error')
      );
      if (hasErrors) {
        process.exit(1);
      }
    } catch (err) {
      printError(err instanceof Error ? err.message : String(err));
      process.exit(1);
    }
  });

program
  .command('visualize')
  .description('Run analysis and generate interactive HTML visualization')
  .option('--root <dir>', 'Root directory to analyze')
  .option('-o, --output <file>', 'Output HTML file path', 'mycelium-report.html')
  .option('--open', 'Open in browser after generating')
  .action(async (options) => {
    try {
      const rootDir = path.resolve(options.root ?? '.');
      const config = await loadConfig(rootDir);

      // Physarum + Mycorrhiza are required for visualization
      if (!config.agents.includes('physarum')) config.agents.push('physarum');
      if (!config.agents.includes('mycorrhiza')) config.agents.push('mycorrhiza');

      printSuccess('Running analysis agents...');
      const report = await runAgents(config);

      const html = generateVisualizationHTML(report);
      const outPath = path.resolve(options.output);
      fs.writeFileSync(outPath, html);
      printSuccess(`Visualization written to ${outPath}`);

      if (options.open) {
        const opener = process.platform === 'darwin' ? 'open'
          : process.platform === 'win32' ? 'start' : 'xdg-open';
        execFile(opener, [outPath]);
      }
    } catch (err) {
      printError(err instanceof Error ? err.message : String(err));
      process.exit(1);
    }
  });

program
  .command('ingest')
  .description('Generate metrics template or export scripts for telemetry integration')
  .option('--root <dir>', 'Root directory to scan for modules')
  .option('--template', 'Generate a mycelium-metrics.json template with all modules')
  .option('--otel', 'Generate an OpenTelemetry export script')
  .option('--prometheus', 'Generate a Prometheus export script')
  .option('--status', 'Show current metrics status')
  .action(async (options) => {
    try {
      const rootDir = path.resolve(options.root ?? '.');

      if (options.status) {
        const metrics = loadMetrics(rootDir);
        if (metrics) {
          printSuccess(`Metrics loaded: source=${metrics.source}, period=${metrics.period}`);
          console.log(`  Collected: ${metrics.collectedAt}`);
          console.log(`  Functions: ${Object.keys(metrics.functions).length}`);
          console.log(`  Modules:   ${Object.keys(metrics.modules).length}`);
          const totalCalls = Object.values(metrics.functions).reduce(
            (sum, f) => sum + f.calls, 0
          );
          const totalRequests = Object.values(metrics.modules).reduce(
            (sum, m) => sum + m.requests, 0
          );
          console.log(`  Total function calls: ${totalCalls.toLocaleString()}`);
          console.log(`  Total module requests: ${totalRequests.toLocaleString()}`);
        } else {
          printError('No metrics file found. Run "mycelium ingest --template" to create one.');
        }
        return;
      }

      if (options.otel) {
        const outPath = path.resolve('mycelium-otel-export.js');
        fs.writeFileSync(outPath, generateOtelExportScript());
        printSuccess(`OpenTelemetry export script written to ${outPath}`);
        return;
      }

      if (options.prometheus) {
        const outPath = path.resolve('mycelium-prometheus-export.js');
        fs.writeFileSync(outPath, generatePrometheusScript());
        printSuccess(`Prometheus export script written to ${outPath}`);
        return;
      }

      // Default: generate template
      const config = await loadConfig(rootDir);
      const filePaths = await collectFiles({
        cwd: config.rootDir,
        include: config.include,
        exclude: config.exclude,
      });

      const modulePaths = filePaths.map((fp) => relativePath(fp, config.rootDir));
      const template = generateMetricsTemplate(modulePaths);
      const outPath = path.resolve(rootDir, 'mycelium-metrics.json');
      fs.writeFileSync(outPath, JSON.stringify(template, null, 2));
      printSuccess(`Metrics template written to ${outPath}`);
      console.log(`  ${modulePaths.length} modules discovered`);
      console.log(`  Edit the file to add real call counts, then run "mycelium scan"`);
    } catch (err) {
      printError(err instanceof Error ? err.message : String(err));
      process.exit(1);
    }
  });

program
  .command('init')
  .description('Create a mycelium.config.ts file')
  .action(() => {
    const configPath = path.resolve('mycelium.config.ts');
    if (fs.existsSync(configPath)) {
      printError('mycelium.config.ts already exists');
      process.exit(1);
    }
    fs.writeFileSync(configPath, generateDefaultConfig());
    printSuccess('Created mycelium.config.ts');
  });

program.parse();

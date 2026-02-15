import chalk from 'chalk';
import type { Finding, AgentResult, CombinedReport } from '@mycelium/core';

const SEVERITY_COLORS = {
  error: chalk.red,
  warning: chalk.yellow,
  info: chalk.blue,
} as const;

const SEVERITY_ICONS = {
  error: '\u2718',
  warning: '\u26A0',
  info: '\u2139',
} as const;

const AGENT_COLORS = {
  decomposer: chalk.magenta,
  symbiont: chalk.cyan,
  mycorrhiza: chalk.green,
  physarum: chalk.yellowBright,
} as const;

export function printFinding(finding: Finding): void {
  const color = SEVERITY_COLORS[finding.severity];
  const icon = SEVERITY_ICONS[finding.severity];
  const agentColor = AGENT_COLORS[finding.agent];
  const location = finding.line
    ? `${finding.filePath}:${finding.line}`
    : finding.filePath;

  console.log(
    `  ${color(icon)} ${agentColor(`[${finding.agent}]`)} ${chalk.dim(location)}`
  );
  console.log(`    ${finding.message}`);
  if (finding.symbol) {
    console.log(`    ${chalk.dim(`Symbol: ${finding.symbol}`)}`);
  }
  console.log(`    ${chalk.dim(`Confidence: ${(finding.confidence * 100).toFixed(0)}%  Rule: ${finding.rule}`)}`);
  console.log();
}

export function printAgentResult(result: AgentResult): void {
  const agentColor = AGENT_COLORS[result.agent];
  console.log(
    agentColor(
      `\n${'='.repeat(60)}\n ${result.agent.toUpperCase()} AGENT\n${'='.repeat(60)}`
    )
  );
  console.log(
    chalk.dim(
      `  Files analyzed: ${result.filesAnalyzed} | Findings: ${result.findings.length} | Time: ${result.duration}ms`
    )
  );
  console.log();

  if (result.findings.length === 0) {
    console.log(chalk.green('  No findings. Codebase looks healthy!\n'));
    return;
  }

  for (const finding of result.findings) {
    printFinding(finding);
  }
}

export function printReport(report: CombinedReport): void {
  console.log(chalk.bold('\n\uD83C\uDF44 Mycelium Analysis Report'));
  console.log(chalk.dim(`  ${report.timestamp.toISOString()}\n`));

  for (const agentResult of report.agents) {
    printAgentResult(agentResult);
  }

  console.log(chalk.bold('\n\u2500\u2500\u2500 Summary \u2500\u2500\u2500'));
  console.log(`  Total findings: ${report.totalFindings}`);
  console.log(
    `  Decomposer: ${report.summary.decomposer} | Symbiont: ${report.summary.symbiont} | Mycorrhiza: ${report.summary.mycorrhiza} | Physarum: ${report.summary.physarum}`
  );
  console.log();
}

export function printError(message: string): void {
  console.error(chalk.red(`\u2718 Error: ${message}`));
}

export function printSuccess(message: string): void {
  console.log(chalk.green(`\u2714 ${message}`));
}

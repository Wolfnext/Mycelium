import type { GitCommit, GitFileHistory } from '../types/git.js';
import { getGitClient } from './client.js';

/**
 * Get git log for a specific file.
 */
export async function getFileHistory(
  filePath: string,
  cwd?: string
): Promise<GitFileHistory> {
  const git = getGitClient(cwd);
  const log = await git.log({ file: filePath });

  const commits: GitCommit[] = log.all.map((entry) => ({
    hash: entry.hash,
    date: new Date(entry.date),
    author: entry.author_name,
    message: entry.message,
  }));

  return {
    filePath,
    commits,
    lastModified: commits.length > 0 ? commits[0].date : new Date(0),
    totalCommits: commits.length,
  };
}

/**
 * Check if a function name appears in recent git history (via git log -S).
 * Returns the count of commits mentioning the function.
 */
export async function getFunctionCallFrequency(
  functionName: string,
  sinceDays: number = 90,
  cwd?: string
): Promise<number> {
  const git = getGitClient(cwd);
  const since = new Date();
  since.setDate(since.getDate() - sinceDays);
  const sinceStr = since.toISOString().split('T')[0];

  try {
    const log = await git.log([`-S`, functionName, `--since=${sinceStr}`]);
    return log.total;
  } catch {
    return 0;
  }
}

/**
 * Get churn rate (commits per N days) for a file.
 */
export async function getChurnRate(
  filePath: string,
  days: number = 30,
  cwd?: string
): Promise<number> {
  const git = getGitClient(cwd);
  const since = new Date();
  since.setDate(since.getDate() - days);
  const sinceStr = since.toISOString().split('T')[0];

  try {
    const log = await git.log([`--since=${sinceStr}`, '--', filePath]);
    return log.total;
  } catch {
    return 0;
  }
}

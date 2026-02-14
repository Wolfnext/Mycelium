import type { GitBlameEntry, GitBlameSummary } from '../types/git.js';
import { getGitClient } from './client.js';

/**
 * Run git blame on a file and return structured blame data.
 */
export async function getBlame(
  filePath: string,
  cwd?: string
): Promise<GitBlameSummary> {
  const git = getGitClient(cwd);

  try {
    const raw = await git.raw(['blame', '--porcelain', filePath]);
    const entries = parsePorcelainBlame(raw);
    const authorLines = new Map<string, number>();

    for (const entry of entries) {
      const current = authorLines.get(entry.author) ?? 0;
      authorLines.set(entry.author, current + 1);
    }

    let primaryOwner = 'unknown';
    let maxLines = 0;
    for (const [author, lines] of authorLines) {
      if (lines > maxLines) {
        maxLines = lines;
        primaryOwner = author;
      }
    }

    return { filePath, entries, authorLines, primaryOwner };
  } catch {
    return {
      filePath,
      entries: [],
      authorLines: new Map(),
      primaryOwner: 'unknown',
    };
  }
}

function parsePorcelainBlame(raw: string): GitBlameEntry[] {
  const entries: GitBlameEntry[] = [];
  const lines = raw.split('\n');
  let currentHash = '';
  let currentAuthor = '';
  let currentDate = new Date(0);
  let currentLine = 0;

  for (const line of lines) {
    const headerMatch = /^([0-9a-f]{40})\s+(\d+)\s+(\d+)/.exec(line);
    if (headerMatch) {
      currentHash = headerMatch[1];
      currentLine = Number(headerMatch[3]);
      continue;
    }
    if (line.startsWith('author ')) {
      currentAuthor = line.slice(7);
    } else if (line.startsWith('author-time ')) {
      currentDate = new Date(Number(line.slice(12)) * 1000);
    } else if (line.startsWith('\t')) {
      entries.push({
        line: currentLine,
        hash: currentHash,
        author: currentAuthor,
        date: currentDate,
      });
    }
  }

  return entries;
}

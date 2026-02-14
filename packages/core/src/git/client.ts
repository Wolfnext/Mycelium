import simpleGit, { type SimpleGit } from 'simple-git';

const clientCache = new Map<string, SimpleGit>();

export function getGitClient(cwd?: string): SimpleGit {
  const dir = cwd ?? process.cwd();
  const cached = clientCache.get(dir);
  if (cached) return cached;
  const client = simpleGit(dir);
  clientCache.set(dir, client);
  return client;
}

export async function isGitRepo(cwd?: string): Promise<boolean> {
  try {
    const git = getGitClient(cwd);
    return await git.checkIsRepo();
  } catch {
    return false;
  }
}

export async function getGitRoot(cwd?: string): Promise<string | null> {
  try {
    const git = getGitClient(cwd);
    const root = await git.revparse(['--show-toplevel']);
    return root.trim();
  } catch {
    return null;
  }
}

export function resetGitClient(): void {
  clientCache.clear();
}

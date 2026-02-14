import fg from 'fast-glob';
import path from 'node:path';

export interface GlobOptions {
  cwd?: string;
  include: string[];
  exclude?: string[];
}

export async function collectFiles(options: GlobOptions): Promise<string[]> {
  const cwd = options.cwd ?? process.cwd();
  const files = await fg(options.include, {
    cwd,
    ignore: options.exclude ?? [],
    absolute: true,
    onlyFiles: true,
  });
  return files.sort();
}

export function relativePath(filePath: string, rootDir: string): string {
  return path.relative(rootDir, filePath);
}

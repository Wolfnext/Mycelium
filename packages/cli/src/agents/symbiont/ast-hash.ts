import type { SourceFile, FunctionDeclaration, MethodDeclaration, Node } from 'ts-morph';
import {
  getStructuralSignature,
  hashSignature,
  type SyntaxTriple,
} from '@mycelium/core';

export interface HashedFunction {
  filePath: string;
  name: string;
  line: number;
  endLine: number;
  hash: string;
  signature: SyntaxTriple[];
  lineCount: number;
  /** Top 3 SyntaxKinds for bucket optimization */
  topKinds: number[];
}

/**
 * Extract and hash all function bodies from source files.
 */
export function hashAllFunctions(
  sourceFiles: SourceFile[],
  minLines: number
): HashedFunction[] {
  const results: HashedFunction[] = [];

  for (const sf of sourceFiles) {
    const functions = [
      ...sf.getFunctions(),
      ...sf.getClasses().flatMap((c) => c.getMethods()),
    ];

    for (const fn of functions) {
      const body = fn.getBody();
      if (!body) continue;

      const startLine = fn.getStartLineNumber();
      const endLine = fn.getEndLineNumber();
      const lineCount = endLine - startLine + 1;

      if (lineCount < minLines) continue;

      const signature = getStructuralSignature(body);
      if (signature.length === 0) continue;

      const hash = hashSignature(signature);
      const topKinds = getTopKinds(signature, 3);

      results.push({
        filePath: sf.getFilePath(),
        name: fn.getName() ?? '<anonymous>',
        line: startLine,
        endLine,
        hash,
        signature,
        lineCount,
        topKinds,
      });
    }
  }

  return results;
}

function getTopKinds(triples: SyntaxTriple[], n: number): number[] {
  const counts = new Map<number, number>();
  for (const t of triples) {
    counts.set(t.kind, (counts.get(t.kind) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([kind]) => kind);
}

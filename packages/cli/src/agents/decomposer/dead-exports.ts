import type { SourceFile } from 'ts-morph';
import type { Finding } from '@mycelium/core';
import { getExports, getImports } from '@mycelium/core';

/**
 * Find exports that are never imported by any other file in the project.
 * Confidence: 0.8 (could be used dynamically or from tests).
 */
export function findDeadExports(sourceFiles: SourceFile[]): Finding[] {
  const findings: Finding[] = [];

  // Collect all imports across the project
  const allImports = new Set<string>();
  for (const sf of sourceFiles) {
    for (const imp of getImports(sf)) {
      allImports.add(imp.name);
    }
  }

  // Check each file's exports
  for (const sf of sourceFiles) {
    const exports = getExports(sf);
    for (const exp of exports) {
      // Skip index/barrel files — they re-export
      if (sf.getBaseName().startsWith('index')) continue;

      if (!allImports.has(exp.name)) {
        findings.push({
          agent: 'decomposer',
          rule: 'dead-export',
          message: `Export "${exp.name}" is never imported by any other file in the project.`,
          severity: 'warning',
          confidence: 0.8,
          filePath: sf.getFilePath(),
          line: exp.line,
          symbol: exp.name,
          meta: { kind: exp.kind },
        });
      }
    }
  }

  return findings;
}

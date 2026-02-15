import type { SourceFile } from 'ts-morph';
import type { Finding } from '@mycelium/core';
import { getImports } from '@mycelium/core';

/**
 * Find imports whose binding is only referenced once (the import itself).
 * Confidence: 0.9
 */
export function findDeadImports(sourceFiles: SourceFile[]): Finding[] {
  const findings: Finding[] = [];

  for (const sf of sourceFiles) {
    const imports = getImports(sf);

    for (const imp of imports) {
      try {
        const node = imp.node;
        // findReferencesAsNodes gives all references including the import itself
        const refs = node.findReferencesAsNodes();

        if (refs.length <= 1) {
          findings.push({
            agent: 'decomposer',
            rule: 'dead-import',
            message: `Import "${imp.name}" from "${imp.moduleSpecifier}" is never used.`,
            severity: 'warning',
            confidence: 0.9,
            filePath: sf.getFilePath(),
            line: imp.line,
            symbol: imp.name,
            meta: { moduleSpecifier: imp.moduleSpecifier },
          });
        }
      } catch {
        // findReferencesAsNodes can fail for type-only imports in some configs
        continue;
      }
    }
  }

  return findings;
}

import type { SourceFile } from 'ts-morph';
import type { Finding } from '@mycelium/core';
import { getExpiresTags, isExpired, getDeclarations } from '@mycelium/core';

/**
 * Find all declarations with @expires tags that have passed their date.
 * Confidence: 1.0 (deterministic).
 */
export function findExpiredTags(sourceFiles: SourceFile[]): Finding[] {
  const findings: Finding[] = [];
  const now = new Date();

  for (const sf of sourceFiles) {
    const decls = getDeclarations(sf);

    for (const decl of decls) {
      const expiresTags = getExpiresTags(decl);

      for (const tag of expiresTags) {
        if (isExpired(tag.date, now)) {
          findings.push({
            agent: 'decomposer',
            rule: 'expired-tag',
            message: `Code expired on ${tag.date}.${tag.message ? ` Reason: ${tag.message}` : ''} This code should be removed.`,
            severity: 'error',
            confidence: 1.0,
            filePath: sf.getFilePath(),
            line: decl.getStartLineNumber(),
            symbol: getNodeName(decl),
            meta: { expiryDate: tag.date, reason: tag.message },
          });
        }
      }
    }
  }

  return findings;
}

function getNodeName(node: any): string {
  if (typeof node.getName === 'function') {
    return node.getName() ?? '<anonymous>';
  }
  return '<anonymous>';
}

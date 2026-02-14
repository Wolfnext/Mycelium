import { type Node, SyntaxKind } from 'ts-morph';
import { createHash } from 'node:crypto';

export interface SyntaxTriple {
  kind: SyntaxKind;
  childCount: number;
  depth: number;
}

/**
 * Generate a structural signature for a node's body.
 * Produces a sequence of [SyntaxKind, ChildCount, Depth] triples,
 * ignoring identifier names and literal values.
 */
export function getStructuralSignature(node: Node): SyntaxTriple[] {
  const triples: SyntaxTriple[] = [];

  function walk(n: Node, depth: number): void {
    const kind = n.getKind();

    // Skip identifiers and literals — we want structure only
    if (
      kind === SyntaxKind.Identifier ||
      kind === SyntaxKind.StringLiteral ||
      kind === SyntaxKind.NumericLiteral ||
      kind === SyntaxKind.NoSubstitutionTemplateLiteral
    ) {
      return;
    }

    const children = n.getChildren();
    triples.push({ kind, childCount: children.length, depth });

    for (const child of children) {
      walk(child, depth + 1);
    }
  }

  walk(node, 0);
  return triples;
}

/**
 * Hash a structural signature into a hex string.
 */
export function hashSignature(triples: SyntaxTriple[]): string {
  const data = triples
    .map((t) => `${t.kind}:${t.childCount}:${t.depth}`)
    .join('|');
  return createHash('sha256').update(data).digest('hex');
}

/**
 * Get the SyntaxKind sequence from a node (for similarity comparison).
 */
export function getSyntaxKindSequence(node: Node): SyntaxKind[] {
  const kinds: SyntaxKind[] = [];

  function walk(n: Node): void {
    const kind = n.getKind();
    if (
      kind !== SyntaxKind.Identifier &&
      kind !== SyntaxKind.StringLiteral &&
      kind !== SyntaxKind.NumericLiteral
    ) {
      kinds.push(kind);
    }
    for (const child of n.getChildren()) {
      walk(child);
    }
  }

  walk(node);
  return kinds;
}

/**
 * Compute Levenshtein distance between two SyntaxKind sequences.
 */
export function levenshteinDistance(a: SyntaxKind[], b: SyntaxKind[]): number {
  const m = a.length;
  const n = b.length;

  // Optimization: early exit for very different lengths
  if (Math.abs(m - n) > Math.max(m, n) * 0.3) {
    return Math.max(m, n);
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array(n + 1).fill(0)
  );

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }

  return dp[m][n];
}

/**
 * Compute similarity between two SyntaxKind sequences (0–1).
 */
export function syntaxSimilarity(a: SyntaxKind[], b: SyntaxKind[]): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  const dist = levenshteinDistance(a, b);
  return 1 - dist / maxLen;
}

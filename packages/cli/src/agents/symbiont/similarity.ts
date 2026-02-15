import { getSyntaxKindSequence, syntaxSimilarity } from '@mycelium/core';
import type { HashedFunction } from './ast-hash.js';

export interface SimilarityPair {
  a: HashedFunction;
  b: HashedFunction;
  similarity: number;
}

/**
 * Find pairs of functions with similarity above threshold.
 * Uses bucket optimization: only compare functions with overlapping top-3 SyntaxKinds
 * and similar line counts (within 30% difference).
 */
export function findSimilarPairs(
  functions: HashedFunction[],
  threshold: number
): SimilarityPair[] {
  const pairs: SimilarityPair[] = [];

  // First: exact hash matches (fast)
  const hashGroups = new Map<string, HashedFunction[]>();
  for (const fn of functions) {
    const group = hashGroups.get(fn.hash) ?? [];
    group.push(fn);
    hashGroups.set(fn.hash, group);
  }

  const exactMatched = new Set<string>();
  for (const [hash, group] of hashGroups) {
    if (group.length > 1) {
      for (let i = 0; i < group.length; i++) {
        for (let j = i + 1; j < group.length; j++) {
          pairs.push({ a: group[i], b: group[j], similarity: 1.0 });
          exactMatched.add(key(group[i], group[j]));
        }
      }
    }
  }

  // Second: fuzzy matching with optimizations
  // Bucket by top SyntaxKind
  const buckets = new Map<number, HashedFunction[]>();
  for (const fn of functions) {
    for (const kind of fn.topKinds) {
      const bucket = buckets.get(kind) ?? [];
      bucket.push(fn);
      buckets.set(kind, bucket);
    }
  }

  const checked = new Set<string>();
  for (const bucket of buckets.values()) {
    for (let i = 0; i < bucket.length; i++) {
      for (let j = i + 1; j < bucket.length; j++) {
        const a = bucket[i];
        const b = bucket[j];
        const k = key(a, b);

        if (checked.has(k) || exactMatched.has(k)) continue;
        checked.add(k);

        // Line count filter: diff must be < 30%
        const maxLC = Math.max(a.lineCount, b.lineCount);
        if (Math.abs(a.lineCount - b.lineCount) / maxLC > 0.3) continue;

        // SyntaxKind sequence similarity
        const seqA = a.signature.map((t) => t.kind);
        const seqB = b.signature.map((t) => t.kind);
        const sim = syntaxSimilarity(seqA, seqB);

        if (sim >= threshold) {
          pairs.push({ a, b, similarity: sim });
        }
      }
    }
  }

  return pairs;
}

function key(a: HashedFunction, b: HashedFunction): string {
  const idA = `${a.filePath}:${a.line}`;
  const idB = `${b.filePath}:${b.line}`;
  return idA < idB ? `${idA}|${idB}` : `${idB}|${idA}`;
}

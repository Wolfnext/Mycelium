import { describe, it, expect } from 'vitest';
import { levenshteinDistance, syntaxSimilarity } from '../src/ast/signatures.js';
import { SyntaxKind } from 'ts-morph';

describe('signatures', () => {
  describe('levenshteinDistance', () => {
    it('returns 0 for identical sequences', () => {
      const a = [SyntaxKind.IfStatement, SyntaxKind.ReturnStatement];
      expect(levenshteinDistance(a, a)).toBe(0);
    });

    it('returns max length for completely different sequences', () => {
      const a = [SyntaxKind.IfStatement];
      const b = [SyntaxKind.ForStatement, SyntaxKind.WhileStatement];
      expect(levenshteinDistance(a, b)).toBeLessThanOrEqual(2);
    });
  });

  describe('syntaxSimilarity', () => {
    it('returns 1 for identical sequences', () => {
      const a = [SyntaxKind.IfStatement, SyntaxKind.ReturnStatement];
      expect(syntaxSimilarity(a, a)).toBe(1);
    });

    it('returns value between 0 and 1', () => {
      const a = [SyntaxKind.IfStatement, SyntaxKind.ReturnStatement];
      const b = [SyntaxKind.IfStatement, SyntaxKind.ThrowStatement];
      const sim = syntaxSimilarity(a, b);
      expect(sim).toBeGreaterThan(0);
      expect(sim).toBeLessThanOrEqual(1);
    });

    it('returns 1 for empty sequences', () => {
      expect(syntaxSimilarity([], [])).toBe(1);
    });
  });
});

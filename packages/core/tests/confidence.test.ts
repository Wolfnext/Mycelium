import { describe, it, expect } from 'vitest';
import { clamp, weightedConfidence, combineConfidence } from '../src/utils/confidence.js';

describe('confidence utils', () => {
  describe('clamp', () => {
    it('clamps to [0, 1]', () => {
      expect(clamp(0.5)).toBe(0.5);
      expect(clamp(-1)).toBe(0);
      expect(clamp(2)).toBe(1);
    });
  });

  describe('weightedConfidence', () => {
    it('computes weighted average', () => {
      const result = weightedConfidence([
        { value: 1.0, weight: 2 },
        { value: 0.0, weight: 2 },
      ]);
      expect(result).toBeCloseTo(0.5);
    });

    it('returns 0 for empty signals', () => {
      expect(weightedConfidence([])).toBe(0);
    });
  });

  describe('combineConfidence', () => {
    it('takes max + boost', () => {
      const result = combineConfidence([0.8, 0.3]);
      expect(result).toBeCloseTo(0.85);
    });

    it('returns 0 for empty', () => {
      expect(combineConfidence([])).toBe(0);
    });

    it('clamps to 1', () => {
      expect(combineConfidence([0.95, 0.9, 0.85])).toBeLessThanOrEqual(1);
    });
  });
});

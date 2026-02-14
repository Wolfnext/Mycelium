import { describe, it, expect } from 'vitest';
import { parseDate, isExpired, daysDiff, formatDate } from '../src/utils/date.js';

describe('date utils', () => {
  describe('parseDate', () => {
    it('parses valid YYYY-MM-DD', () => {
      const d = parseDate('2024-06-15');
      expect(d).toBeInstanceOf(Date);
      expect(d!.getFullYear()).toBe(2024);
      expect(d!.getMonth()).toBe(5); // 0-indexed
      expect(d!.getDate()).toBe(15);
    });

    it('returns null for invalid format', () => {
      expect(parseDate('not-a-date')).toBeNull();
      expect(parseDate('2024/06/15')).toBeNull();
      expect(parseDate('')).toBeNull();
    });
  });

  describe('isExpired', () => {
    it('returns true for past dates', () => {
      expect(isExpired('2020-01-01')).toBe(true);
    });

    it('returns false for future dates', () => {
      expect(isExpired('2099-12-31')).toBe(false);
    });

    it('uses custom "now" reference', () => {
      const now = new Date(2024, 5, 15); // June 15, 2024
      expect(isExpired('2024-06-14', now)).toBe(true);
      expect(isExpired('2024-06-16', now)).toBe(false);
    });
  });

  describe('daysDiff', () => {
    it('computes days between two dates', () => {
      const a = new Date(2024, 0, 1);
      const b = new Date(2024, 0, 11);
      expect(daysDiff(a, b)).toBe(10);
    });

    it('is symmetric', () => {
      const a = new Date(2024, 0, 1);
      const b = new Date(2024, 0, 11);
      expect(daysDiff(a, b)).toBe(daysDiff(b, a));
    });
  });

  describe('formatDate', () => {
    it('formats as YYYY-MM-DD', () => {
      expect(formatDate(new Date(2024, 0, 5))).toBe('2024-01-05');
      expect(formatDate(new Date(2024, 11, 25))).toBe('2024-12-25');
    });
  });
});

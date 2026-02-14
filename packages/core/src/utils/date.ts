/**
 * Parse a date string in YYYY-MM-DD format.
 */
export function parseDate(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (isNaN(d.getTime())) return null;
  return d;
}

/**
 * Check if a date string has expired (is before today).
 */
export function isExpired(dateStr: string, now: Date = new Date()): boolean {
  const d = parseDate(dateStr);
  if (!d) return false;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return d < today;
}

/**
 * Number of days between two dates (absolute).
 */
export function daysDiff(a: Date, b: Date): number {
  const msPerDay = 86_400_000;
  return Math.abs(Math.floor((a.getTime() - b.getTime()) / msPerDay));
}

/**
 * Number of days since a given date.
 */
export function daysSince(date: Date, now: Date = new Date()): number {
  return daysDiff(date, now);
}

/**
 * Format a date as YYYY-MM-DD.
 */
export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

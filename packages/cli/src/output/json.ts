import type { CombinedReport } from '@mycelium/core';

export function toJSON(report: CombinedReport): string {
  return JSON.stringify(report, null, 2);
}

export function printJSON(report: CombinedReport): void {
  console.log(toJSON(report));
}

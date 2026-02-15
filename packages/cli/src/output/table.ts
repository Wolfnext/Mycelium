import chalk from 'chalk';

interface Column {
  header: string;
  width: number;
  align?: 'left' | 'right';
}

/**
 * Print a formatted table with aligned columns.
 */
export function printTable(
  columns: Column[],
  rows: string[][]
): void {
  // Header
  const headerLine = columns
    .map((col) => padCell(chalk.bold(col.header), col.width, col.align))
    .join('  ');
  console.log(headerLine);
  console.log(
    columns.map((col) => '\u2500'.repeat(col.width)).join('  ')
  );

  // Rows
  for (const row of rows) {
    const line = columns
      .map((col, i) => padCell(row[i] ?? '', col.width, col.align))
      .join('  ');
    console.log(line);
  }
}

function padCell(
  text: string,
  width: number,
  align: 'left' | 'right' = 'left'
): string {
  // Strip ANSI for length calculation
  const stripped = text.replace(/\x1b\[[0-9;]*m/g, '');
  const pad = Math.max(0, width - stripped.length);
  if (align === 'right') {
    return ' '.repeat(pad) + text;
  }
  return text + ' '.repeat(pad);
}

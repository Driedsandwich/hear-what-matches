import type { ClaimRow } from '../core/types.js';

export interface ReaderTable {
  title: string | null;
  header: string | null;
  rows: ClaimRow[];
  /** Lines that are not one name and one number. They are never spoken as data. */
  unparsed: string[];
}

const number = /^(?:[-+]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?%?|[-+]?\.\d+%?)$/u;

/** Turns the text that DePlot emits into rows. A trailing % is read as hundredths. */
export function parseTable(text: string): ReaderTable {
  const table: ReaderTable = { title: null, header: null, rows: [], unparsed: [] };
  for (const raw of text.trim().split(/<0x0A>|\r?\n/u)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.toLowerCase().startsWith('title |')) {
      table.title = line.slice(line.indexOf('|') + 1).trim();
      continue;
    }
    const cells = line.split('|').map(cell => cell.trim());
    if (cells[0] === '' && cells.length > 2) cells.shift();
    if (cells.at(-1) === '' && cells.length > 2) cells.pop();
    if (table.header === null) {
      table.header = line;
      continue;
    }
    const [label, written] = cells;
    const digits = written?.replaceAll('−', '-') ?? '';
    if (cells.length !== 2 || !label || !number.test(digits)) {
      table.unparsed.push(line);
      continue;
    }
    const value = Number(digits.replace(/%$/u, '').replaceAll(',', ''));
    table.rows.push({ label, value: digits.endsWith('%') ? value / 100 : value });
  }
  return table;
}

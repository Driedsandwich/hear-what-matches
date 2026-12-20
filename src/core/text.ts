export function parseTick(text: string): { value: number; percent: boolean } | null {
  const normalized = text.normalize('NFKC').trim()
    .replace(/[−–﹣]/g, '-')
    .replace(/^([+-])\s+/, '$1');
  const percent = /%$/.test(normalized);
  const number = normalized.replace(/\s*%$/, '');
  if (!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,3}(?:[ '\u2019]\d{3})+)(?:\.\d+)?$|^[+-]?\.\d+$/.test(number)) {
    return null;
  }
  const value = Number(number.replace(/[, '\u2019]/g, '')) / (percent ? 100 : 1);
  return Number.isFinite(value) ? { value, percent } : null;
}

export function labelKey(label: string): string {
  return label.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
}

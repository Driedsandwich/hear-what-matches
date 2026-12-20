export const startToken = 0;
export const eosToken = 1;

/** SentencePiece Metaspace decoding, with special tokens removed by the exported vocabulary. */
export function decode(ids: readonly number[], pieces: readonly string[]): string {
  let text = '';
  let first = true;
  for (const id of ids) {
    const piece = pieces[id];
    if (!piece) continue;
    const decoded = piece.replaceAll('▁', ' ');
    text += first && decoded.startsWith(' ') ? decoded.slice(1) : decoded;
    first = false;
  }
  return text;
}

/** DePlot's tokenizer emits a literal byte-marker token for a line break. */
export function displayTable(text: string): string {
  return text.replace(/[^\S\n]*<0x0A>[^\S\n]*/gu, '\n');
}

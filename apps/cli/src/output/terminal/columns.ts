const GRAPHEME_SEGMENTER = new Intl.Segmenter(undefined, {
  granularity: "grapheme",
});

const ZERO_WIDTH = /[\p{Mn}\p{Me}\p{Cf}\u1160-\u11FF]/u;

const EMOJI_GLYPH = /[\p{Emoji_Presentation}\p{Regional_Indicator}\uFE0F]/u;

const WIDE_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0x1100, 0x115f],
  [0x2e80, 0x303e],
  [0x3041, 0x33ff],
  [0x3400, 0x4dbf],
  [0x4e00, 0x9fff],
  [0xa000, 0xa4cf],
  [0xa960, 0xa97f],
  [0xac00, 0xd7a3],
  [0xf900, 0xfaff],
  [0xfe10, 0xfe19],
  [0xfe30, 0xfe6f],
  [0xff01, 0xff60],
  [0xffe0, 0xffe6],
  [0x20000, 0x2fffd],
  [0x30000, 0x3fffd],
];

const codePointWidth = (character: string): number => {
  const codePoint = character.codePointAt(0) ?? 0;
  if (ZERO_WIDTH.test(character)) {
    return 0;
  }
  return WIDE_RANGES.some(([from, to]) => codePoint >= from && codePoint <= to)
    ? 2
    : 1;
};

export const columnWidth = (cluster: string): number =>
  EMOJI_GLYPH.test(cluster)
    ? 2
    : Array.from(cluster).reduce(
        (columns, character) => columns + codePointWidth(character),
        0,
      );

export const graphemeClusters = (text: string): ReadonlyArray<string> =>
  Array.from(GRAPHEME_SEGMENTER.segment(text), ({ segment }) => segment);

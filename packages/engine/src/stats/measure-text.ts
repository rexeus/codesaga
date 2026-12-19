import { commentCounter } from "./comments.js";
import type { CommentSyntax } from "./comments.js";
import type { Tally } from "./distribution.js";
import { detectIndentUnit, levelOf } from "./indentation.js";

export type TextMeasure = {
  readonly loc: number;
  readonly levels: number;
  readonly deepestLevel: number;
  readonly lineLengths: Tally;
  readonly commentLines: number;
  readonly tabIndented: number;
  readonly spaceIndented: number;
  readonly indentWidth: number;
};

const TAB = 9;
const SPACE = 32;
const MAX_ASCII = 127;
const UNICODE_WHITESPACE = /\s/u;

const codeAt = (line: string, index: number): number =>
  line.codePointAt(index) ?? 0;

const isWhitespace = (code: number): boolean =>
  code === SPACE ||
  (code >= TAB && code <= 13) ||
  (code > MAX_ASCII && UNICODE_WHITESPACE.test(String.fromCodePoint(code)));

const trimmedEnd = (line: string, start: number): number => {
  let end = line.length;
  while (end > start && isWhitespace(codeAt(line, end - 1))) {
    end -= 1;
  }
  return end;
};

type Lines = {
  readonly loc: number;
  readonly leadingTabs: Int32Array;
  readonly leadingSpaces: Int32Array;
  readonly lineLengths: Map<number, number>;
  readonly commentLines: number;
  readonly tabIndented: number;
  readonly spaceIndented: number;
};

const leadingWhitespace = (
  line: string,
): { readonly start: number; readonly tabs: number } => {
  let tabs = 0;
  let start = 0;
  for (;;) {
    const code = codeAt(line, start);
    if (code === TAB) {
      tabs += 1;
    } else if (code !== SPACE) {
      return { start, tabs };
    }
    start += 1;
  }
};

const readLines = (text: string, syntax: CommentSyntax): Lines => {
  const comments = commentCounter(syntax);
  const lineLengths = new Map<number, number>();
  const lines = text.split("\n");
  const leadingTabs = new Int32Array(lines.length);
  const leadingSpaces = new Int32Array(lines.length);
  let loc = 0;
  let tabIndented = 0;
  let spaceIndented = 0;
  for (const line of lines) {
    const { start, tabs } = leadingWhitespace(line);
    const end = trimmedEnd(line, start);
    if (end === start) {
      continue;
    }
    leadingTabs[loc] = tabs;
    leadingSpaces[loc] = start - tabs;
    loc += 1;
    lineLengths.set(end, (lineLengths.get(end) ?? 0) + 1);
    const continuesComment = comments.add(line, start);
    tabIndented += codeAt(line, 0) === TAB ? 1 : 0;
    spaceIndented += !continuesComment && codeAt(line, 0) === SPACE ? 1 : 0;
  }
  return {
    loc,
    leadingTabs,
    leadingSpaces,
    lineLengths,
    commentLines: comments.count(),
    tabIndented,
    spaceIndented,
  };
};

export const measureText = (
  text: string,
  syntax: CommentSyntax,
): TextMeasure => {
  const { leadingTabs, leadingSpaces, ...lines } = readLines(text, syntax);
  const indentWidth = detectIndentUnit(leadingSpaces.subarray(0, lines.loc));
  let levels = 0;
  let deepestLevel = 0;
  for (let index = 0; index < lines.loc; index++) {
    const level = levelOf(
      leadingTabs[index] ?? 0,
      leadingSpaces[index] ?? 0,
      indentWidth,
    );
    levels += level;
    deepestLevel = Math.max(deepestLevel, level);
  }
  return { ...lines, levels, deepestLevel, indentWidth };
};

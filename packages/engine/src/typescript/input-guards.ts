import type { SkipReason } from "../report/typescript-deep-dive.js";
import { nonBlankLineCount } from "./text-lines.js";

export const MAX_SOURCE_CHARACTERS = 1_048_576;
export const MAX_MEAN_LINE_LENGTH = 300;

export const INPUT_GUARD_LIMITS = {
  maxSourceCharacters: MAX_SOURCE_CHARACTERS,
  maxMeanLineLength: MAX_MEAN_LINE_LENGTH,
} as const;

const isMinified = (text: string): boolean => {
  const nonBlankLines = nonBlankLineCount(text);
  return (
    nonBlankLines > 0 && text.length > MAX_MEAN_LINE_LENGTH * nonBlankLines
  );
};

export const inputGuardReason = (text: string): SkipReason | undefined => {
  if (text.length > MAX_SOURCE_CHARACTERS) {
    return "too-large";
  }
  return isMinified(text) ? "minified" : undefined;
};

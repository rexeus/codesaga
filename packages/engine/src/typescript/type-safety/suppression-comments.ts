import type { ParsedSource } from "../parsed-source.js";

const TS_DIRECTIVE = /^[\s*/]*@ts-(ignore|expect-error|nocheck)(?![\w-])/u;
/** `eslint-disable`, its `-line` and `-next-line` forms, `oxlint-disable*` and `biome-ignore`; `eslint-enable` re-enables and is not one. */
const LINT_DISABLE =
  /^[\s*]*(?:eslint-disable|oxlint-disable|biome-ignore)(?![\w])/u;

export type SuppressionCounts = {
  readonly tsIgnore: number;
  readonly tsExpectError: number;
  readonly tsNocheck: number;
  readonly lintDisables: number;
};

export const suppressionsOf = (
  comments: ParsedSource["comments"],
): SuppressionCounts => {
  let tsIgnore = 0;
  let tsExpectError = 0;
  let tsNocheck = 0;
  let lintDisables = 0;
  for (const { value } of comments) {
    const directive = TS_DIRECTIVE.exec(value)?.[1];
    if (directive === "ignore") {
      tsIgnore += 1;
    } else if (directive === "expect-error") {
      tsExpectError += 1;
    } else if (directive === "nocheck") {
      tsNocheck += 1;
    } else if (LINT_DISABLE.test(value)) {
      lintDisables += 1;
    }
  }
  return { tsIgnore, tsExpectError, tsNocheck, lintDisables };
};

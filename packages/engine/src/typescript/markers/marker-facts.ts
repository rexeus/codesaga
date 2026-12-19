import type { ParsedSource } from "../parsed-source.js";
import { exportsOf } from "./export-docs.js";

export type MarkerFacts = {
  readonly todo: number;
  readonly fixme: number;
  readonly hack: number;
  readonly xxx: number;
  readonly deprecated: number;
  readonly exportedDeclarations: number;
  readonly documentedExports: number;
};

const MARKER = /^[ \t*/#-]*(TODO|FIXME|HACK|XXX)\b/gmu;
const DEPRECATED = /^[ \t*/#-]*@deprecated(?![\w-])/mu;
export const markersOf = (parsed: ParsedSource, text: string): MarkerFacts => {
  const found = { TODO: 0, FIXME: 0, HACK: 0, XXX: 0 };
  let deprecated = 0;
  for (const { value } of parsed.comments) {
    for (const [, marker] of value.matchAll(MARKER)) {
      if (
        marker === "TODO" ||
        marker === "FIXME" ||
        marker === "HACK" ||
        marker === "XXX"
      ) {
        found[marker] += 1;
      }
    }
    deprecated += DEPRECATED.test(value) ? 1 : 0;
  }
  return {
    todo: found.TODO,
    fixme: found.FIXME,
    hack: found.HACK,
    xxx: found.XXX,
    deprecated,
    ...exportsOf(parsed, text),
  };
};

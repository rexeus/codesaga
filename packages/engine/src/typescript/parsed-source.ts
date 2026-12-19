import type { Node } from "@oxc-project/types";
import type { ParseResult } from "oxc-parser";

export type ParsedSource = Pick<
  ParseResult,
  "program" | "module" | "comments" | "errors"
>;

export type FactsCollector<Facts> = {
  readonly enter: (node: Node) => void;
  readonly leave?: ((node: Node) => void) | undefined;
  readonly finish: (parsed: ParsedSource) => Facts;
};

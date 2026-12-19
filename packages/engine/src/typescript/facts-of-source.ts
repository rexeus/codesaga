import type { SkipReason } from "../report/typescript-deep-dive.js";
import { fileDigestOf } from "./digest/digest-of.js";
import type { FileDigest } from "./digest/file-digest.js";
import { fileFactsOf } from "./file-facts.js";
import type { FileFacts } from "./file-facts.js";
import { inputGuardReason } from "./input-guards.js";
import type { ParsedSource } from "./parsed-source.js";
import { parseOptionsOf } from "./source-kinds.js";
import type { ParseOptions } from "./source-kinds.js";

export type SourceText = {
  readonly path: string;
  readonly text: string;
};

export type FactsResult<Facts = FileFacts> =
  | { readonly kind: "parsed"; readonly facts: Facts }
  | { readonly kind: "skipped"; readonly reason: SkipReason };

export type DigestResult = FactsResult<FileDigest>;

export type ParseSource = (
  path: string,
  text: string,
  options: ParseOptions,
) => ParsedSource;

const skipped = (reason: SkipReason): FactsResult<never> => ({
  kind: "skipped",
  reason,
});

const isFatal = (parsed: ParsedSource, text: string): boolean =>
  text !== "" && parsed.errors.length > 0 && parsed.program.body.length === 0;

const verdictOf = <Facts>(
  parse: ParseSource,
  { path, text }: SourceText,
  factsOf: (parsed: ParsedSource, text: string) => Facts,
): FactsResult<Facts> => {
  const guarded = inputGuardReason(text);
  if (guarded !== undefined) {
    return skipped(guarded);
  }
  try {
    const parsed = parse(path, text, parseOptionsOf(path));
    return isFatal(parsed, text)
      ? skipped("syntax-error")
      : { kind: "parsed", facts: factsOf(parsed, text) };
  } catch (error) {
    return skipped(error instanceof RangeError ? "too-deep" : "parser-error");
  }
};

export const factsOfSource = (
  parse: ParseSource,
  source: SourceText,
): FactsResult => verdictOf(parse, source, fileFactsOf);

export const digestOfSource = (
  parse: ParseSource,
  source: SourceText,
): DigestResult => verdictOf(parse, source, fileDigestOf);

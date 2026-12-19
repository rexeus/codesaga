import type { SourceText } from "../facts-of-source.js";
import type { Resolution } from "../imports/resolve.js";

const SPECIFIER_SHAPED = /(["'`])([^"'`\r\n\\]{1,300})\1/gu;

const specifiersIn = (text: string): ReadonlySet<string> =>
  new Set(
    Array.from(text.matchAll(SPECIFIER_SHAPED), (match) => match[2] ?? ""),
  );

export const candidateImporters = (
  sources: ReadonlyArray<SourceText>,
  targets: ReadonlySet<string>,
  resolve: (from: string, specifier: string) => Resolution,
): ReadonlyArray<SourceText> =>
  sources.filter(({ path, text }) =>
    [...specifiersIn(text)].some((specifier) => {
      const found = resolve(path, specifier);
      return (
        found.kind === "file" && found.path !== path && targets.has(found.path)
      );
    }),
  );

import type { FileFacts } from "./file-facts.js";
import type { TypeScriptFacts } from "./gather-typescript.js";

export type ParsedFile = {
  readonly path: string;
  readonly lines: number;
  readonly facts: FileFacts;
};

export const parsedFilesOf = (
  files: TypeScriptFacts["files"],
): ReadonlyArray<ParsedFile> =>
  files.flatMap(({ path, lines, result }) =>
    result.kind === "parsed" ? [{ path, lines, facts: result.facts }] : [],
  );

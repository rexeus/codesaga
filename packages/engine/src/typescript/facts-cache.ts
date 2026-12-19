import { Effect, FileSystem, Schema } from "effect";
import type { Path } from "effect";

import { cacheFile, writeFileAtomically } from "../cache/cache-store.js";
import type { Git } from "../git/git.js";
import { SkipReason } from "../report/typescript-deep-dive.js";
import {
  digestOfRow,
  digestRow,
  FILE_DIGEST_VERSION,
} from "./digest/file-digest.js";
import type { DigestResult } from "./facts-of-source.js";
import { INPUT_GUARD_LIMITS } from "./input-guards.js";
import { parseOptionsOf } from "./source-kinds.js";
import type { ParserStatus } from "./typescript-parser.js";

const FACTS_CACHE_FILE = "syntax-v1.json";

const OPTION_EXTENSIONS = [
  "ts",
  "mts",
  "cts",
  "tsx",
  "js",
  "jsx",
  "mjs",
  "cjs",
];

const CacheDocument = Schema.fromJsonString(
  Schema.Struct({
    version: Schema.Literal(1),
    fingerprint: Schema.String,
    facts: Schema.Record(Schema.String, Schema.Unknown),
  }),
);

const isSkipped = Schema.is(Schema.Struct({ skipped: SkipReason }));

const resultOf = (entry: unknown): DigestResult | undefined => {
  if (isSkipped(entry)) {
    return { kind: "skipped", reason: entry.skipped };
  }
  const digest = digestOfRow(entry);
  return digest === undefined ? undefined : { kind: "parsed", facts: digest };
};

const entryOf = (result: DigestResult): unknown =>
  result.kind === "parsed"
    ? digestRow(result.facts)
    : { skipped: result.reason };

export const factsFingerprint = (
  parser: Extract<ParserStatus, { kind: "ready" }>,
  toolVersion: string,
): string =>
  JSON.stringify({
    parser: parser.name,
    toolVersion,
    parserVersion: parser.version,
    digestVersion: FILE_DIGEST_VERSION,
    guards: INPUT_GUARD_LIMITS,
    options: OPTION_EXTENSIONS.map((extension) =>
      parseOptionsOf(`file.${extension}`),
    ),
  });

export const factsCacheFile = (
  root: string,
): Effect.Effect<string | undefined, never, Git | Path.Path> =>
  cacheFile(root, FACTS_CACHE_FILE);

export const loadFactsCache = (
  file: string,
  fingerprint: string,
): Effect.Effect<
  ReadonlyMap<string, DigestResult>,
  never,
  FileSystem.FileSystem
> =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const text = yield* fs.readFileString(file);
    const document = yield* Schema.decodeEffect(CacheDocument)(text);
    if (document.fingerprint !== fingerprint) {
      return new Map<string, DigestResult>();
    }
    return new Map(
      Object.entries(document.facts).flatMap(([key, entry]) => {
        const result = resultOf(entry);
        return result === undefined ? [] : [[key, result] as const];
      }),
    );
  }).pipe(
    Effect.orElseSucceed(
      () =>
        new Map<string, DigestResult>() as ReadonlyMap<string, DigestResult>,
    ),
  );

export const storeFactsCache = (
  file: string,
  fingerprint: string,
  kept: ReadonlyMap<string, DigestResult>,
  loaded: ReadonlyMap<string, DigestResult>,
): Effect.Effect<void, never, FileSystem.FileSystem | Path.Path> =>
  kept.size === loaded.size && [...kept.keys()].every((key) => loaded.has(key))
    ? Effect.void
    : Schema.encodeEffect(CacheDocument)({
        version: 1,
        fingerprint,
        facts: Object.fromEntries(
          Array.from(kept, ([key, result]) => [key, entryOf(result)]),
        ),
      }).pipe(
        Effect.flatMap((text) => writeFileAtomically(file, text)),
        Effect.ignore,
      );

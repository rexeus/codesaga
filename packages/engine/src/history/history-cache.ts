import { Effect, FileSystem, Path, Schema } from "effect";

import { writeFileAtomically } from "../cache/cache-store.js";
import type { Commit } from "./parse-log.js";

const Person = Schema.Struct({ name: Schema.String, email: Schema.String });

const CachedCommit = Schema.Struct({
  sha: Schema.String,
  parents: Schema.Array(Schema.String),
  time: Schema.NullOr(Schema.Finite),
  committerTime: Schema.NullOr(Schema.Finite),
  offsetMinutes: Schema.Finite,
  author: Person,
  committer: Person,
  subject: Schema.String,
  trailers: Schema.Array(
    Schema.Struct({ key: Schema.String, value: Schema.String }),
  ),
  markers: Schema.Array(Schema.String),
  changes: Schema.Array(
    Schema.Struct({
      path: Schema.String,
      renamedFrom: Schema.optionalKey(Schema.String),
      removed: Schema.optionalKey(Schema.Literal(true)),
      oid: Schema.optionalKey(Schema.String),
      previousOid: Schema.optionalKey(Schema.String),
      mode: Schema.optionalKey(Schema.String),
      previousMode: Schema.optionalKey(Schema.String),
      added: Schema.Finite,
      deleted: Schema.Finite,
    }),
  ),
});

const CachedHistory = Schema.Struct({
  version: Schema.Literal(2),
  head: Schema.String,
  fingerprint: Schema.String,
  commits: Schema.Array(CachedCommit),
});

const CacheDocument = Schema.fromJsonString(Schema.toCodecJson(CachedHistory));

type CachedCommit = (typeof CachedCommit)["Type"];

const toCached = (commit: Commit): CachedCommit => ({
  ...commit,
  time: Number.isNaN(commit.time) ? null : commit.time,
  committerTime: Number.isNaN(commit.committerTime)
    ? null
    : commit.committerTime,
});

const fromCached = (commit: CachedCommit): Commit => ({
  ...commit,
  time: commit.time ?? NaN,
  committerTime: commit.committerTime ?? NaN,
});

export type HistoryCache = {
  readonly head: string;
  readonly fingerprint: string;
  readonly commits: ReadonlyArray<Commit>;
};

export type CacheStatus = "stale" | "current" | "moved";

export const cacheStatus = (
  cache: HistoryCache,
  now: { readonly head: string; readonly fingerprint: string },
): CacheStatus => {
  if (cache.fingerprint !== now.fingerprint) {
    return "stale";
  }
  return cache.head === now.head ? "current" : "moved";
};

export const loadCache = (
  file: string,
): Effect.Effect<HistoryCache | undefined, never, FileSystem.FileSystem> =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const text = yield* fs.readFileString(file);
    const { head, fingerprint, commits } =
      yield* Schema.decodeEffect(CacheDocument)(text);
    return {
      head,
      fingerprint,
      commits: commits.map((commit) => fromCached(commit)),
    };
  }).pipe(Effect.orElseSucceed(() => undefined));

const SUPERSEDED_FILE = "history-v1.json";

const removeSupersededCache = (
  file: string,
): Effect.Effect<void, never, FileSystem.FileSystem | Path.Path> =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    yield* fs.remove(path.join(path.dirname(file), SUPERSEDED_FILE), {
      force: true,
    });
  }).pipe(Effect.ignore);

export const storeCache = (
  file: string,
  cache: HistoryCache,
): Effect.Effect<void, never, FileSystem.FileSystem | Path.Path> =>
  Schema.encodeEffect(CacheDocument)({
    version: 2,
    ...cache,
    commits: cache.commits.map((commit) => toCached(commit)),
  }).pipe(
    Effect.flatMap((text) => writeFileAtomically(file, text)),
    Effect.andThen(removeSupersededCache(file)),
    Effect.ignore,
  );

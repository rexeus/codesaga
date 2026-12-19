import { Effect, FileSystem, Schema } from "effect";
import type { Path } from "effect";

import { writeFileAtomically } from "../../cache/cache-store.js";
import type { FirstParentCommit } from "../first-parent.js";

export const ABSORBED_CACHE_FILE = "absorbed-v1.json";

const CachedChain = Schema.Array(
  Schema.Struct({
    sha: Schema.String,
    time: Schema.NullOr(Schema.Finite),
    changes: Schema.Array(
      Schema.Struct({
        path: Schema.String,
        oid: Schema.optionalKey(Schema.String),
        previousOid: Schema.optionalKey(Schema.String),
        mode: Schema.optionalKey(Schema.String),
        previousMode: Schema.optionalKey(Schema.String),
      }),
    ),
  }),
);

const CacheDocument = Schema.fromJsonString(
  Schema.Struct({
    version: Schema.Literal(1),
    fingerprint: Schema.String,
    chains: Schema.Record(Schema.String, CachedChain),
    prefixes: Schema.Record(Schema.String, Schema.String),
  }),
);

export type AbsorbedCache = {
  readonly chains: ReadonlyMap<string, ReadonlyArray<FirstParentCommit>>;
  readonly prefixes: ReadonlyMap<string, string>;
};

export const prefixKey = (tip: string, mergedAt: string): string =>
  `${tip} ${mergedAt}`;

const EMPTY: AbsorbedCache = { chains: new Map(), prefixes: new Map() };

export const loadAbsorbedCache = (
  file: string,
  fingerprint: string,
): Effect.Effect<AbsorbedCache, never, FileSystem.FileSystem> =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const text = yield* fs.readFileString(file);
    const document = yield* Schema.decodeEffect(CacheDocument)(text);
    if (document.fingerprint !== fingerprint) {
      return EMPTY;
    }
    return {
      chains: new Map(
        Object.entries(document.chains).map(([tip, chain]) => [
          tip,
          chain.map((commit) => ({
            ...commit,
            time: commit.time ?? NaN,
          })),
        ]),
      ),
      prefixes: new Map(Object.entries(document.prefixes)),
    };
  }).pipe(Effect.orElseSucceed(() => EMPTY));

const sameKeys = (
  left: ReadonlyMap<string, unknown>,
  right: ReadonlyMap<string, unknown>,
) =>
  left.size === right.size && [...left.keys()].every((key) => right.has(key));

export const storeAbsorbedCache = (
  file: string,
  fingerprint: string,
  kept: AbsorbedCache,
  loaded: AbsorbedCache,
): Effect.Effect<void, never, FileSystem.FileSystem | Path.Path> =>
  sameKeys(kept.chains, loaded.chains) &&
  sameKeys(kept.prefixes, loaded.prefixes)
    ? Effect.void
    : Schema.encodeEffect(CacheDocument)({
        version: 1,
        fingerprint,
        chains: Object.fromEntries(
          Array.from(kept.chains, ([tip, chain]) => [
            tip,
            chain.map(({ sha, time, changes }) => ({
              sha,
              time: Number.isNaN(time) ? null : time,
              changes,
            })),
          ]),
        ),
        prefixes: Object.fromEntries(kept.prefixes),
      }).pipe(
        Effect.flatMap((text) => writeFileAtomically(file, text)),
        Effect.ignore,
      );

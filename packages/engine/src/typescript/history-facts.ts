import { Effect } from "effect";
import type { FileSystem, Path } from "effect";
import type { ChildProcessSpawner } from "effect/process";

import { skipBeforeReading } from "../git/blob-reader.js";
import type { GitError } from "../git/git-errors.js";
import type { Git } from "../git/git.js";
import type { FirstParentCommit } from "../history/first-parent.js";
import type { HistoryCommit } from "../history/history.js";
import type { InventoryOptions } from "../universe/inventory.js";
import { namedAsCode } from "../universe/inventory.js";
import {
  ignoredAmong,
  withoutGeneratedFiles,
} from "../universe/tracked-files.js";
import {
  factsCacheFile,
  factsFingerprint,
  loadFactsCache,
  storeFactsCache,
} from "./facts-cache.js";
import type { DigestResult } from "./facts-of-source.js";
import { blobsOfChanges, factsKey } from "./history-blobs.js";
import type { HistoryBlob } from "./history-blobs.js";
import { readReplayedChains } from "./history-chains.js";
import { readConfigTexts } from "./history-configs.js";
import { parseMissing, UNREADABLE } from "./parse-blobs.js";
import type { Verdict } from "./parse-blobs.js";
import { TypeScriptParser } from "./typescript-parser.js";

export type HistoryFacts = {
  readonly factsByBlob: ReadonlyMap<string, DigestResult>;
  readonly firstParent: ReadonlyArray<FirstParentCommit>;
  readonly configs: ReadonlyMap<string, string>;
};

export type HistoryFactsInput = Pick<
  InventoryOptions,
  "include" | "exclude"
> & {
  readonly root: string;
  readonly head: string;
  readonly shallow: boolean;
  readonly toolVersion: string;
  readonly commits: ReadonlyArray<
    Pick<HistoryCommit, "changes" | "sha" | "parents">
  >;
  readonly useCache: boolean;
};

const keptOf = (
  keys: ReadonlyArray<string>,
  cached: ReadonlyMap<string, DigestResult>,
  fresh: ReadonlyMap<string, Verdict>,
): ReadonlyMap<string, DigestResult> =>
  new Map(
    keys.flatMap((key): Array<[string, DigestResult]> => {
      const verdict = fresh.get(key);
      const result =
        cached.get(key) ??
        (verdict?.keep === true ? verdict.result : undefined);
      return result === undefined ? [] : [[key, result]];
    }),
  );

const countedBlobs = (
  input: HistoryFactsInput,
  blobs: ReadonlyArray<HistoryBlob>,
): Effect.Effect<ReadonlyArray<HistoryBlob>, GitError, Git> =>
  Effect.gen(function* () {
    const isCode = namedAsCode(input);
    const named = blobs.filter(
      (blob) => isCode(blob.path) && skipBeforeReading(blob) === undefined,
    );
    const paths = [...new Set(named.map(({ path }) => path))];
    const attributed = new Set(yield* withoutGeneratedFiles(paths));
    const ignored = new Set(yield* ignoredAmong(paths));
    const distinct = new Map(
      named
        .filter(({ path }) => attributed.has(path) && !ignored.has(path))
        .map((blob): [string, HistoryBlob] => [
          factsKey(blob.oid, blob.path),
          blob,
        ]),
    );
    return [...distinct.values()];
  });

export const gatherHistoryFacts = (
  input: HistoryFactsInput,
): Effect.Effect<
  HistoryFacts | undefined,
  GitError,
  | TypeScriptParser
  | Git
  | ChildProcessSpawner.ChildProcessSpawner
  | FileSystem.FileSystem
  | Path.Path
> =>
  Effect.gen(function* () {
    const parser = yield* TypeScriptParser;
    const status = yield* parser.status;
    if (status.kind !== "ready") {
      return undefined;
    }
    const firstParent = yield* readReplayedChains(input);
    const wanted = yield* countedBlobs(
      input,
      blobsOfChanges([
        ...input.commits.flatMap(({ changes }) => changes),
        ...firstParent.flatMap(({ changes }) => changes),
      ]),
    );
    const file = input.useCache ? yield* factsCacheFile(input.root) : undefined;
    const fingerprint = factsFingerprint(status, input.toolVersion);
    const cached =
      file === undefined
        ? new Map<string, DigestResult>()
        : yield* loadFactsCache(file, fingerprint);
    const fresh = yield* parseMissing(
      wanted.filter(({ oid, path }) => !cached.has(factsKey(oid, path))),
      parser,
    );
    const keys = wanted.map(({ oid, path }) => factsKey(oid, path));
    const kept = keptOf(keys, cached, fresh);
    if (file !== undefined) {
      yield* storeFactsCache(file, fingerprint, kept, cached);
    }
    return {
      firstParent,
      configs: yield* readConfigTexts(firstParent),
      factsByBlob: new Map(
        keys.map((key): [string, DigestResult] => [
          key,
          kept.get(key) ?? fresh.get(key)?.result ?? UNREADABLE.result,
        ]),
      ),
    };
  });

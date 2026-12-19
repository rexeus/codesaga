import { Effect, Stream } from "effect";
import type { FileSystem, Path } from "effect";

import { cacheFile } from "../cache/cache-store.js";
import type { GitError } from "../git/git-errors.js";
import { Git } from "../git/git.js";
import { logFingerprint } from "./cache-fingerprint.js";
import { inTopologicalOrder } from "./commit-order.js";
import { cacheStatus, loadCache, storeCache } from "./history-cache.js";
import { LOG_FORMAT_ARGS, LogParser } from "./parse-log.js";
import type { Commit } from "./parse-log.js";

export type CommitLogOptions = {
  readonly root: string;
  readonly head: string;
  readonly shallowBoundary: ReadonlySet<string>;
  readonly useCache: boolean;
};

const HISTORY_CACHE_FILE = "history-v2.json";

const readLog = (
  revisions: string,
): Effect.Effect<ReadonlyArray<Commit>, GitError, Git> =>
  Effect.gen(function* () {
    const git = yield* Git;
    const commits: Array<Commit> = [];
    yield* git.stream(["log", ...LOG_FORMAT_ARGS, revisions]).pipe(
      Stream.mapAccum(
        () => new LogParser(),
        (parser, chunk) => [parser, parser.push(chunk)],
        { onHalt: (parser) => parser.end() },
      ),
      Stream.runForEach((commit) => Effect.sync(() => commits.push(commit))),
    );
    return commits;
  });

const isAncestor = (
  ancestor: string,
  descendant: string,
): Effect.Effect<boolean, never, Git> =>
  Effect.gen(function* () {
    const git = yield* Git;
    yield* git.text(["merge-base", "--is-ancestor", ancestor, descendant]);
    return true;
  }).pipe(Effect.orElseSucceed(() => false));

const readThroughCache = (
  file: string,
  options: CommitLogOptions,
): Effect.Effect<
  ReadonlyArray<Commit>,
  GitError,
  Git | FileSystem.FileSystem | Path.Path
> =>
  Effect.gen(function* () {
    const { head } = options;
    const fingerprint = yield* logFingerprint(
      options.root,
      options.shallowBoundary,
    );
    const cache = yield* loadCache(file);
    const status = cache && cacheStatus(cache, { head, fingerprint });
    if (cache !== undefined && status === "current") {
      return cache.commits;
    }
    const newer =
      cache !== undefined &&
      status === "moved" &&
      (yield* isAncestor(cache.head, head))
        ? [...(yield* readLog(`${cache.head}..${head}`)), ...cache.commits]
        : undefined;
    const commits = inTopologicalOrder(newer ?? (yield* readLog(head)));
    yield* storeCache(file, { head, fingerprint, commits });
    return commits;
  });

export const readCommits = (
  options: CommitLogOptions,
): Effect.Effect<
  ReadonlyArray<Commit>,
  GitError,
  Git | FileSystem.FileSystem | Path.Path
> =>
  Effect.gen(function* () {
    const file = options.useCache
      ? yield* cacheFile(options.root, HISTORY_CACHE_FILE)
      : undefined;
    return file === undefined
      ? inTopologicalOrder(yield* readLog(options.head))
      : yield* readThroughCache(file, options);
  });

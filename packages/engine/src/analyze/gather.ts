import { DateTime, Effect, Path } from "effect";
import type { FileSystem } from "effect";
import type { ChildProcessSpawner } from "effect/process";

import { withCustomSignatures } from "../automation/custom-signatures.js";
import type { CustomSignatures } from "../automation/custom-signatures.js";
import type { Signature } from "../automation/signatures.js";
import { NO_BLAME, readBlame } from "../blame/read-blame.js";
import type { Blame } from "../blame/read-blame.js";
import type { GitError } from "../git/git-errors.js";
import { Git } from "../git/git.js";
import {
  locateRepository,
  readBranch,
  readHead,
  readShallowBoundary,
  repositoryScope,
} from "../git/repository.js";
import type { HistoryCommit } from "../history/history.js";
import { readHistory } from "../history/history.js";
import { packageRootsOf } from "../knowledge/package-roots.js";
import type { Report } from "../report/report.js";
import type { TypeScriptFacts } from "../typescript/gather-typescript.js";
import type { InventoryFile } from "../universe/inventory.js";
import { inventory, namedAsCode } from "../universe/inventory.js";
import { projectFilesOf } from "../universe/project-files.js";
import type { ProjectFiles } from "../universe/project-files.js";
import { listTrackedFiles } from "../universe/tracked-files.js";
import {
  InvalidCompare,
  resolveComparedRanges,
  resolveTimeRange,
} from "./analysis-window.js";
import type { InvalidSince, TimeRange } from "./analysis-window.js";

export type RepositoryFacts = {
  readonly root: string;
  readonly toolVersion: string;
  readonly now: DateTime.Utc;
  readonly since: string | undefined;
  readonly previous: TimeRange | undefined;
  readonly repository: Omit<
    Report["repository"],
    "firstCommitAt" | "lastCommitAt"
  >;
  readonly commits: ReadonlyArray<HistoryCommit>;
  readonly headTime: number;
  readonly universe: ReadonlyArray<InventoryFile>;
  readonly projectFiles: ProjectFiles;
  readonly packageRoots: ReadonlyArray<string>;
  readonly detail: number | undefined;
  readonly blame: Blame | undefined;
  readonly isCodePath: (path: string) => boolean;
  readonly signatures: ReadonlyArray<Signature>;
  readonly typescript?: TypeScriptFacts | undefined;
};

export type AnalyzeError = GitError | InvalidSince | InvalidCompare;

export type AnalyzeOptions = {
  readonly cwd: string;
  readonly scope?: string | undefined;
  readonly since?: string | undefined;
  readonly compare?: string | undefined;
  readonly include: ReadonlyArray<string>;
  readonly exclude: ReadonlyArray<string>;
  readonly signatures?: CustomSignatures | undefined;
  readonly toolVersion: string;
  readonly cache?: boolean | undefined;
  readonly blame?: boolean | undefined;
  readonly detail?: number | undefined;
  readonly typescriptHistory?: boolean | undefined;
};

type Windows = Pick<RepositoryFacts, "since" | "previous">;

const resolveWindows = (
  options: AnalyzeOptions,
): Effect.Effect<Windows, InvalidSince | InvalidCompare> =>
  Effect.gen(function* () {
    if (options.compare !== undefined) {
      if (options.since !== undefined) {
        return yield* new InvalidCompare({
          input: options.compare,
          reason: "withSince",
        });
      }
      const { current, previous } = yield* resolveComparedRanges(
        options.compare,
      );
      return { since: current.since, previous };
    }
    const since =
      options.since === undefined
        ? undefined
        : (yield* resolveTimeRange(options.since)).since;
    return { since, previous: undefined };
  });

const blameUniverse = (
  head: string | null,
  universe: ReadonlyArray<InventoryFile>,
): Effect.Effect<Blame, GitError, Git> =>
  head === null
    ? Effect.succeed(NO_BLAME)
    : readBlame(universe.map((file) => file.path));

const gatherInRepository = (
  options: AnalyzeOptions,
  root: string,
  scope: string,
  windows: Windows,
) =>
  Effect.gen(function* () {
    const path = yield* Path.Path;
    const head = yield* readHead;
    const branch = yield* readBranch;
    const shallowBoundary = yield* readShallowBoundary(root);
    const tracked = yield* listTrackedFiles(scope);
    const universe = yield* inventory({
      root,
      tracked,
      include: options.include,
      exclude: options.exclude,
    });
    const { commits, headTime } =
      head === null
        ? { commits: [], headTime: 0 }
        : yield* readHistory({
            root,
            head,
            shallowBoundary: shallowBoundary ?? new Set(),
            useCache: options.cache ?? true,
          });
    const blame =
      options.blame === true ? yield* blameUniverse(head, universe) : undefined;
    return {
      root,
      toolVersion: options.toolVersion,
      now: yield* DateTime.now,
      ...windows,
      repository: {
        name: path.basename(root),
        head,
        branch,
        scope,
        shallow: shallowBoundary !== undefined,
      },
      commits,
      headTime,
      universe,
      projectFiles: yield* projectFilesOf(tracked),
      packageRoots: packageRootsOf(tracked),
      detail: options.detail,
      blame,
      isCodePath: namedAsCode(options),
      signatures: withCustomSignatures(options.signatures),
    } satisfies RepositoryFacts;
  });

export const gatherFacts = (
  options: AnalyzeOptions,
): Effect.Effect<
  RepositoryFacts,
  AnalyzeError,
  ChildProcessSpawner.ChildProcessSpawner | FileSystem.FileSystem | Path.Path
> =>
  Effect.gen(function* () {
    const windows = yield* resolveWindows(options);
    const root = yield* locateRepository(options.cwd);
    const scope =
      options.scope === undefined
        ? "."
        : yield* repositoryScope(root, options.cwd, options.scope);
    return yield* gatherInRepository(options, root, scope, windows).pipe(
      Effect.provide(Git.layer(root)),
    );
  });

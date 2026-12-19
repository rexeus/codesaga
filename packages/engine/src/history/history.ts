import { Effect } from "effect";
import type { FileSystem, Path } from "effect";

import type { GitError } from "../git/git-errors.js";
import type { Git } from "../git/git.js";
import { resolveCoAuthors } from "./co-author-mailmap.js";
import { readCommits } from "./commit-log.js";
import type { Commit } from "./parse-log.js";
import type { BlobFields } from "./raw-entry.js";

export type FileChange = BlobFields & {
  readonly path: string;
  readonly added: number;
  readonly deleted: number;
  readonly previousLife?: true;
  readonly renamed?: true;
};

export type HistoryCommit = Omit<Commit, "changes"> & {
  readonly changes: ReadonlyArray<FileChange>;
};

export type History = {
  readonly commits: ReadonlyArray<HistoryCommit>;
  readonly headTime: number;
};

export type HistoryOptions = {
  readonly root: string;
  readonly head: string;
  readonly shallowBoundary: ReadonlySet<string>;
  readonly useCache: boolean;
};

type Lineage = {
  readonly renamedTo: Map<string, string>;
  readonly deletedNames: Set<string>;
};

const resolveLineage = (commit: Commit, lineage: Lineage): HistoryCommit => {
  const endedNames: Array<string> = [];
  const changes = commit.changes.map((change): FileChange => {
    const path = lineage.renamedTo.get(change.path) ?? change.path;
    const isPrevious =
      change.removed === true || lineage.deletedNames.has(change.path);
    if (change.removed === true) {
      endedNames.push(change.path);
    }
    if (change.renamedFrom !== undefined) {
      lineage.renamedTo.set(change.renamedFrom, path);
      if (isPrevious) {
        endedNames.push(change.renamedFrom);
      }
    }
    const { added, deleted, oid, previousOid, mode, previousMode } = change;
    return {
      path,
      added,
      deleted,
      ...(oid === undefined ? {} : { oid }),
      ...(previousOid === undefined ? {} : { previousOid }),
      ...(mode === undefined ? {} : { mode }),
      ...(previousMode === undefined ? {} : { previousMode }),
      ...(isPrevious ? { previousLife: true as const } : {}),
      ...(change.renamedFrom === undefined ? {} : { renamed: true as const }),
    };
  });
  for (const name of endedNames) {
    lineage.deletedNames.add(name);
  }
  return { ...commit, changes };
};

export const readHistory = (
  options: HistoryOptions,
): Effect.Effect<History, GitError, Git | FileSystem.FileSystem | Path.Path> =>
  Effect.gen(function* () {
    const all = yield* readCommits(options);
    const lineage: Lineage = {
      renamedTo: new Map(),
      deletedNames: new Set(),
    };
    const kept = yield* resolveCoAuthors(
      all.filter(
        ({ parents, sha }) =>
          parents.length <= 1 && !options.shallowBoundary.has(sha),
      ),
    );
    return {
      commits: kept.map((commit) => resolveLineage(commit, lineage)),
      headTime: all.find(({ sha }) => sha === options.head)?.time ?? 0,
    };
  });

export const countCodeLines = (
  commits: ReadonlyArray<Pick<HistoryCommit, "changes">>,
  isCodePath: (path: string) => boolean,
): { readonly added: number; readonly deleted: number } => {
  const changes = commits
    .flatMap((commit) => commit.changes)
    .filter((change) => isCodePath(change.path));
  return {
    added: changes.reduce((sum, change) => sum + change.added, 0),
    deleted: changes.reduce((sum, change) => sum + change.deleted, 0),
  };
};

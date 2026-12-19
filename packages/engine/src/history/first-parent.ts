import { Effect } from "effect";

import type { GitError } from "../git/git-errors.js";
import { Git } from "../git/git.js";
import { parseRawEntry } from "./raw-entry.js";
import type { BlobFields } from "./raw-entry.js";

export type FirstParentChange = BlobFields & { readonly path: string };

export type FirstParentCommit = {
  readonly sha: string;
  readonly time: number;
  readonly changes: ReadonlyArray<FirstParentChange>;
  readonly line?: number;
  readonly absorbs?: ReadonlyArray<number>;
};

const COMMIT_MARKER = "\u0001";
const LOG_ARGS = [
  "log",
  "--first-parent",
  "--diff-merges=first-parent",
  "--no-renames",
  "--raw",
  "--no-abbrev",
  "-z",
  "--format=%x01%H%x00%ct%x00",
] as const;

const parseFirstParent = (output: string): ReadonlyArray<FirstParentCommit> => {
  const commits: Array<{
    sha: string;
    time: number;
    changes: Array<FirstParentChange>;
  }> = [];
  const tokens = output.split("\0");
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index] ?? "";
    const open = commits.at(-1);
    if (token.startsWith(COMMIT_MARKER)) {
      const time = tokens[index + 1] ?? "";
      commits.push({
        sha: token.slice(COMMIT_MARKER.length),
        time: time === "" ? NaN : Number(time),
        changes: [],
      });
      index += 1;
    } else if (open !== undefined) {
      const entry = parseRawEntry(token.replace(/^\n/u, ""));
      if (entry !== undefined) {
        open.changes.push({ path: tokens[index + 1] ?? "", ...entry.blob });
        index += 1;
      }
    }
  }
  return commits.toReversed();
};

export const readFirstParent = (
  head: string,
): Effect.Effect<ReadonlyArray<FirstParentCommit>, GitError, Git> =>
  Effect.gen(function* () {
    const git = yield* Git;
    return parseFirstParent(yield* git.text([...LOG_ARGS, head]));
  });

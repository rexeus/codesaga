import { Effect } from "effect";

import type { GitError } from "../../git/git-errors.js";
import { Git } from "../../git/git.js";
import { parseRawEntry } from "../raw-entry.js";

type Move = { readonly from: string; readonly to: string };

const movesOf = (output: string): ReadonlyArray<Move> => {
  const moves: Array<Move> = [];
  const tokens = output.split("\0");
  for (let index = 0; index < tokens.length; index += 1) {
    const entry = parseRawEntry((tokens[index] ?? "").replace(/^\n/u, ""));
    if (entry?.status === "R") {
      moves.push({
        from: tokens[index + 1] ?? "",
        to: tokens[index + 2] ?? "",
      });
      index += 2;
    } else if (entry !== undefined) {
      index += 1;
    }
  }
  return moves;
};

const prefixOfMove = ({ from, to }: Move): string | undefined => {
  if (!to.endsWith(from)) {
    return undefined;
  }
  const prefix = to.slice(0, to.length - from.length);
  return prefix.endsWith("/") ? prefix : undefined;
};

const commonPrefix = (moves: ReadonlyArray<Move>): string => {
  const votes = new Map<string, number>();
  for (const move of moves) {
    const prefix = prefixOfMove(move);
    if (prefix !== undefined) {
      votes.set(prefix, (votes.get(prefix) ?? 0) + 1);
    }
  }
  const [winner] = [...votes].toSorted(
    ([left, leftVotes], [right, rightVotes]) =>
      rightVotes - leftVotes || left.length - right.length,
  );
  return winner?.[0] ?? "";
};

export const readPrefix = (
  tip: string,
  mergedAt: string,
): Effect.Effect<string, GitError, Git> =>
  Effect.gen(function* () {
    const git = yield* Git;
    const output = yield* git.text([
      "diff-tree",
      "-r",
      "--raw",
      "--no-abbrev",
      "-z",
      "--find-renames=100%",
      tip,
      mergedAt,
    ]);
    return commonPrefix(movesOf(output));
  });

import { Effect } from "effect";

import { Git } from "../git/git.js";
import type { Commit } from "./parse-log.js";

const PERSON = /^([^<>]*?)\s*<([^<>\s]+@[^<>\s]+)>$/u;

const isCoAuthor = ({ key }: Commit["trailers"][number]): boolean =>
  key.toLowerCase() === "co-authored-by";

const lookupOf = (value: string): string | undefined => {
  const [, name = "", email = ""] = PERSON.exec(value) ?? [];
  return email === "" ? undefined : `${name} <${email}>`.trim();
};

const lookupsOf = (commits: ReadonlyArray<Commit>): ReadonlyArray<string> => [
  ...new Set(
    commits.flatMap(({ trailers }) =>
      trailers.flatMap(
        (trailer) =>
          (isCoAuthor(trailer) ? lookupOf(trailer.value) : undefined) ?? [],
      ),
    ),
  ),
];

const resolve = (
  lookups: ReadonlyArray<string>,
): Effect.Effect<ReadonlyMap<string, string>, never, Git> =>
  Effect.gen(function* () {
    const git = yield* Git;
    const output = yield* git.text(
      ["check-mailmap", "--stdin"],
      `${lookups.join("\n")}\n`,
    );
    const resolved = output.split("\n").slice(0, -1);
    return resolved.length === lookups.length
      ? new Map(
          lookups.map((lookup, index) => [lookup, resolved[index] ?? lookup]),
        )
      : new Map<string, string>();
  }).pipe(Effect.orElseSucceed(() => new Map<string, string>()));

export const resolveCoAuthors = (
  commits: ReadonlyArray<Commit>,
): Effect.Effect<ReadonlyArray<Commit>, never, Git> =>
  Effect.gen(function* () {
    const lookups = lookupsOf(commits);
    if (lookups.length === 0) {
      return commits;
    }
    const resolved = yield* resolve(lookups);
    if (resolved.size === 0) {
      return commits;
    }
    return commits.map((commit) => ({
      ...commit,
      trailers: commit.trailers.map((trailer) => {
        const lookup = isCoAuthor(trailer)
          ? lookupOf(trailer.value)
          : undefined;
        const value = lookup === undefined ? undefined : resolved.get(lookup);
        return value === undefined ? trailer : { ...trailer, value };
      }),
    }));
  });

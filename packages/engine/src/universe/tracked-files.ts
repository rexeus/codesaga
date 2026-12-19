import { Effect } from "effect";

import type { GitError } from "../git/git-errors.js";
import { Git } from "../git/git.js";

const splitNul = (output: string): ReadonlyArray<string> =>
  output.split("\0").filter((field) => field !== "");

const pathspec = (scope: string): ReadonlyArray<string> =>
  scope === "." ? [] : ["--", `:(literal)${scope}`];

const parseStagedEntry = (
  entry: string,
): { readonly mode: string; readonly path: string } => ({
  mode: entry.slice(0, entry.indexOf(" ")),
  path: entry.slice(entry.indexOf("\t") + 1),
});

const isBlob = ({ mode }: { readonly mode: string }): boolean =>
  mode.startsWith("100");

export const listTrackedFiles = (
  scope: string,
): Effect.Effect<ReadonlyArray<string>, GitError, Git> =>
  Effect.gen(function* () {
    const git = yield* Git;
    const tracked = yield* git.text([
      "ls-files",
      "-z",
      "--stage",
      ...pathspec(scope),
    ]);
    const ignored = yield* git.text([
      "ls-files",
      "-z",
      "--cached",
      "--ignored",
      "--exclude-standard",
      ...pathspec(scope),
    ]);
    const ignoredPaths = new Set(splitNul(ignored));
    const paths = splitNul(tracked)
      .map((entry) => parseStagedEntry(entry))
      .filter((entry) => isBlob(entry))
      .map(({ path }) => path);
    return [...new Set(paths)].filter((path) => !ignoredPaths.has(path));
  });

const ENABLED_VALUES = new Set(["set", "true"]);

export const withoutGeneratedFiles = (
  paths: ReadonlyArray<string>,
): Effect.Effect<ReadonlyArray<string>, GitError, Git> =>
  Effect.gen(function* () {
    if (paths.length === 0) {
      return paths;
    }
    const git = yield* Git;
    const output = yield* git.text(
      [
        "check-attr",
        "-z",
        "--stdin",
        "linguist-generated",
        "linguist-vendored",
      ],
      paths.map((path) => `${path}\0`).join(""),
    );
    const fields = splitNul(output);
    const excluded = new Set<string>();
    for (let index = 0; index + 2 < fields.length; index += 3) {
      if (ENABLED_VALUES.has(fields[index + 2] ?? "")) {
        excluded.add(fields[index] ?? "");
      }
    }
    return paths.filter((path) => !excluded.has(path));
  });

export const ignoredAmong = (
  paths: ReadonlyArray<string>,
): Effect.Effect<ReadonlyArray<string>, GitError, Git> =>
  Effect.gen(function* () {
    if (paths.length === 0) {
      return paths;
    }
    const git = yield* Git;
    const output = yield* git
      .text(
        ["check-ignore", "-z", "--stdin", "--no-index"],
        paths.map((path) => `${path}\0`).join(""),
      )
      .pipe(
        Effect.catchTag("GitCommandFailed", (failure) =>
          failure.exitCode === 1 ? Effect.succeed("") : Effect.fail(failure),
        ),
      );
    const ignored = new Set(splitNul(output));
    return paths.filter((path) => ignored.has(path));
  });

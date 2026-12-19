import { Effect, FileSystem, Path } from "effect";
import type { ChildProcessSpawner } from "effect/process";

import { GitCommandFailed, NotAGitRepository } from "./git-errors.js";
import type { GitError } from "./git-errors.js";
import { Git } from "./git.js";

const FATAL_EXIT_CODE = 128;
const NOT_A_REPOSITORY = /not a git repository/iu;
const UNRESOLVED_EXIT_CODE = 1;

const notARepository = (
  directory: string,
  failure: GitCommandFailed,
): GitError =>
  failure.exitCode === FATAL_EXIT_CODE && NOT_A_REPOSITORY.test(failure.stderr)
    ? new NotAGitRepository({ path: directory })
    : failure;

const rootOf = (
  directory: string,
): Effect.Effect<string, GitError, Git | FileSystem.FileSystem> =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const git = yield* Git;
    const exists = yield* fs
      .exists(directory)
      .pipe(Effect.orElseSucceed(() => false));
    if (!exists) {
      return yield* new NotAGitRepository({ path: directory });
    }
    const output = yield* git
      .text(["rev-parse", "--show-toplevel"])
      .pipe(
        Effect.catchTag("GitCommandFailed", (failure) =>
          Effect.fail(notARepository(directory, failure)),
        ),
      );
    return output.trim();
  });

export const locateRepository = (
  directory: string,
): Effect.Effect<
  string,
  GitError,
  ChildProcessSpawner.ChildProcessSpawner | FileSystem.FileSystem
> => rootOf(directory).pipe(Effect.provide(Git.layer(directory)));

export const repositoryScope = (
  root: string,
  cwd: string,
  scope: string,
): Effect.Effect<
  string,
  NotAGitRepository,
  FileSystem.FileSystem | Path.Path
> =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const absolute = path.resolve(cwd, scope);
    const resolved = yield* fs
      .realPath(absolute)
      .pipe(Effect.orElseSucceed(() => absolute));
    const relative = path.relative(root, resolved);
    const segments = relative.split(path.sep);
    if (segments[0] === ".." || path.isAbsolute(relative)) {
      return yield* new NotAGitRepository({ path: absolute });
    }
    return relative === "" ? "." : segments.join("/");
  });

export const readHead: Effect.Effect<string | null, GitError, Git> = Effect.gen(
  function* () {
    const git = yield* Git;
    const output = yield* git
      .text(["rev-parse", "--verify", "--quiet", "HEAD"])
      .pipe(
        Effect.catchTag(
          "GitCommandFailed",
          (failure): Effect.Effect<string, GitCommandFailed> =>
            failure.exitCode === UNRESOLVED_EXIT_CODE
              ? Effect.succeed("")
              : Effect.fail(failure),
        ),
      );
    return output.trim() === "" ? null : output.trim();
  },
);

export const readBranch: Effect.Effect<string | null, GitError, Git> =
  Effect.gen(function* () {
    const git = yield* Git;
    const output = yield* git
      .text(["symbolic-ref", "--quiet", "--short", "HEAD"])
      .pipe(
        Effect.catchTag(
          "GitCommandFailed",
          (failure): Effect.Effect<string, GitCommandFailed> =>
            failure.exitCode === UNRESOLVED_EXIT_CODE
              ? Effect.succeed("")
              : Effect.fail(failure),
        ),
      );
    return output.trim() === "" ? null : output.trim();
  });

const SHALLOW_FILE_ARGS = ["rev-parse", "--git-path", "shallow"];

export const readShallowBoundary = (
  root: string,
): Effect.Effect<
  ReadonlySet<string> | undefined,
  GitError,
  Git | FileSystem.FileSystem | Path.Path
> =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const git = yield* Git;
    const shallow = yield* git.text(["rev-parse", "--is-shallow-repository"]);
    if (shallow.trim() !== "true") {
      return undefined;
    }
    const file = path.resolve(
      root,
      (yield* git.text(SHALLOW_FILE_ARGS)).trim(),
    );
    const content = yield* fs.readFileString(file).pipe(
      Effect.mapError(
        (error) =>
          new GitCommandFailed({
            args: SHALLOW_FILE_ARGS,
            exitCode: -1,
            stderr: error.message,
          }),
      ),
    );
    return new Set(content.split("\n").filter((line) => line !== ""));
  });

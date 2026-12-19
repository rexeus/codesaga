import { Context, Effect, Fiber, Layer, Stream } from "effect";
import type { PlatformError } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

import { GitCommandFailed, GitNotFound } from "./git-errors.js";
import type { GitError } from "./git-errors.js";

type Spawner = ChildProcessSpawner.ChildProcessSpawner["Service"];
type Handle = ChildProcessSpawner.ChildProcessHandle;

const spawnFailure = (
  args: ReadonlyArray<string>,
  error: PlatformError.PlatformError,
): GitError =>
  error.reason._tag === "NotFound" &&
  "module" in error.reason &&
  error.reason.module === "ChildProcess"
    ? new GitNotFound()
    : new GitCommandFailed({ args, exitCode: -1, stderr: error.message });

const failUnlessSuccessful = (
  args: ReadonlyArray<string>,
  handle: Handle,
  stderr: Fiber.Fiber<string>,
): Effect.Effect<void, GitError> =>
  handle.exitCode.pipe(
    Effect.mapError((error) => spawnFailure(args, error)),
    Effect.flatMap((exitCode): Effect.Effect<void, GitError> =>
      exitCode === 0
        ? Effect.void
        : Fiber.join(stderr).pipe(
            Effect.flatMap((text) =>
              Effect.fail(
                new GitCommandFailed({ args, exitCode, stderr: text.trim() }),
              ),
            ),
          ),
    ),
  );

const runBytes = (
  spawner: Spawner,
  directory: string,
  args: ReadonlyArray<string>,
  stdin: string | undefined,
): Stream.Stream<Uint8Array, GitError> =>
  Stream.unwrap(
    Effect.gen(function* () {
      const command = ChildProcess.make("git", args, {
        cwd: directory,
        env: { LC_ALL: "C" },
        extendEnv: true,
        stdin:
          stdin === undefined
            ? "ignore"
            : Stream.encodeText(Stream.make(stdin)),
      });
      const handle = yield* spawner.spawn(command).pipe(
        Effect.mapError((error) => spawnFailure(args, error)),
        Effect.catchDefect((defect) =>
          Effect.fail(
            new GitCommandFailed({
              args,
              exitCode: -1,
              stderr: defect instanceof Error ? defect.message : String(defect),
            }),
          ),
        ),
      );
      const stderr = yield* Stream.mkString(
        Stream.decodeText(handle.stderr),
      ).pipe(
        Effect.orElseSucceed(() => ""),
        Effect.forkScoped,
      );
      return handle.stdout.pipe(
        Stream.mapError((error) => spawnFailure(args, error)),
        Stream.concat(
          Stream.drain(
            Stream.fromEffect(failUnlessSuccessful(args, handle, stderr)),
          ),
        ),
      );
    }),
  );

const runStreaming = (
  spawner: Spawner,
  directory: string,
  args: ReadonlyArray<string>,
  stdin: string | undefined,
): Stream.Stream<string, GitError> =>
  Stream.decodeText(runBytes(spawner, directory, args, stdin));

export class Git extends Context.Service<
  Git,
  {
    stream(
      args: ReadonlyArray<string>,
      stdin?: string,
    ): Stream.Stream<string, GitError>;
    bytes(
      args: ReadonlyArray<string>,
      stdin?: string,
    ): Stream.Stream<Uint8Array, GitError>;
    text(
      args: ReadonlyArray<string>,
      stdin?: string,
    ): Effect.Effect<string, GitError>;
  }
>()("@codesaga/engine/git/Git") {
  static readonly make = (directory: string) =>
    Effect.gen(function* () {
      const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
      return Git.of({
        stream: (args, stdin) => runStreaming(spawner, directory, args, stdin),
        bytes: (args, stdin) => runBytes(spawner, directory, args, stdin),
        text: (args, stdin) =>
          Stream.mkString(runStreaming(spawner, directory, args, stdin)),
      });
    });

  static readonly layer = (directory: string) =>
    Layer.effect(Git, Git.make(directory));
}

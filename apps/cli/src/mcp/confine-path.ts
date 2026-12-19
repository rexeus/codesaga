import { locateRepository } from "@codesaga/engine";
import { Effect, Schema } from "effect";
import type { FileSystem } from "effect";
import type { ChildProcessSpawner } from "effect/process";

type LocateError = Effect.Error<ReturnType<typeof locateRepository>>;

export class PathOutsideServer extends Schema.TaggedError<PathOutsideServer>()(
  "PathOutsideServer",
  { root: Schema.String },
) {}

export const outsideServerMessage = (error: PathOutsideServer): string =>
  `path must be inside ${error.root}; start the server in the other repository to analyze it`;

export const confineToServerRepository = (
  serverCwd: string,
  target: string,
): Effect.Effect<
  void,
  LocateError | PathOutsideServer,
  ChildProcessSpawner.ChildProcessSpawner | FileSystem.FileSystem
> =>
  Effect.gen(function* () {
    const serverRoot = yield* locateRepository(serverCwd);
    const targetRoot = yield* locateRepository(target);
    return yield* targetRoot === serverRoot
      ? Effect.void
      : Effect.fail(new PathOutsideServer({ root: serverRoot }));
  });

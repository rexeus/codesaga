import type { Effect, FileSystem, Path } from "effect";

import type { GitError } from "../git/git-errors.js";
import type { Git } from "../git/git.js";
import { readChains } from "../history/absorbed/read-chains.js";
import type { ChainsInput } from "../history/absorbed/read-chains.js";
import type { FirstParentCommit } from "../history/first-parent.js";
import { isProjectTsconfigPath } from "../universe/project-files.js";
import { isScriptPath } from "./source-kinds.js";

const isReplayedPath = (path: string): boolean =>
  isScriptPath(path) || isProjectTsconfigPath(path);

export const readReplayedChains = (
  input: Omit<ChainsInput, "isReplayed" | "fingerprint"> & {
    readonly toolVersion: string;
  },
): Effect.Effect<
  ReadonlyArray<FirstParentCommit>,
  GitError,
  Git | FileSystem.FileSystem | Path.Path
> =>
  readChains({
    ...input,
    isReplayed: isReplayedPath,
    fingerprint: input.toolVersion,
  });

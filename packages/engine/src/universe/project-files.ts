import { Effect } from "effect";

import type { GitError } from "../git/git-errors.js";
import type { Git } from "../git/git.js";
import { inExcludedDirectory } from "./inventory.js";
import { withoutGeneratedFiles } from "./tracked-files.js";

const SAMPLE_DIRECTORIES = new Set([
  "example",
  "examples",
  "template",
  "templates",
  "fixtures",
  "__fixtures__",
]);

const TSCONFIG_NAME = /^tsconfig(?:\.[^/]+)?\.json$/u;

const baseName = (path: string): string =>
  path.slice(path.lastIndexOf("/") + 1);

const inSampleDirectory = (path: string): boolean =>
  path
    .split("/")
    .slice(0, -1)
    .some((directory) => SAMPLE_DIRECTORIES.has(directory));

export const isProjectTsconfigPath = (path: string): boolean =>
  TSCONFIG_NAME.test(baseName(path)) &&
  !inExcludedDirectory(path) &&
  !inSampleDirectory(path);

export type ProjectFiles = {
  readonly manifests: ReadonlyArray<string>;
  readonly tsconfigs: ReadonlyArray<string>;
};

export const projectFilesOf = (
  tracked: ReadonlyArray<string>,
): Effect.Effect<ProjectFiles, GitError, Git> =>
  Effect.gen(function* () {
    const own = yield* withoutGeneratedFiles(
      tracked.filter(
        (path) =>
          (baseName(path) === "package.json" ||
            TSCONFIG_NAME.test(baseName(path))) &&
          !inExcludedDirectory(path) &&
          !inSampleDirectory(path),
      ),
    );
    return {
      manifests: own.filter((path) => baseName(path) === "package.json"),
      tsconfigs: own.filter((path) => baseName(path) !== "package.json"),
    };
  });

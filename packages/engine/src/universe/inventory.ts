import { Effect, Order } from "effect";
import type { FileSystem, Path } from "effect";

import type { GitError } from "../git/git-errors.js";
import type { Git } from "../git/git.js";
import type { TextMeasure } from "../stats/measure-text.js";
import { matchesAny } from "./globs.js";
import { isSourceLanguage } from "./languages.js";
import { measureSourceFile } from "./source-file.js";
import { withoutGeneratedFiles } from "./tracked-files.js";

export type InventoryOptions = {
  readonly root: string;
  readonly tracked: ReadonlyArray<string>;
  readonly include: ReadonlyArray<string>;
  readonly exclude: ReadonlyArray<string>;
};

export type InventoryFile = { readonly path: string } & TextMeasure;

const READ_CONCURRENCY = 16;

const EXCLUDED_DIRECTORIES = new Set([
  "vendor",
  "node_modules",
  "dist",
  "build",
  "generated",
  "__generated__",
]);
const MINIFIED_NAME = /\.min\.[^/]+$/u;

export const inExcludedDirectory = (path: string): boolean =>
  path
    .split("/")
    .slice(0, -1)
    .some((directory) => EXCLUDED_DIRECTORIES.has(directory));

export const namedAsCode = (
  options: Pick<InventoryOptions, "include" | "exclude">,
): ((path: string) => boolean) => {
  const included =
    options.include.length === 0
      ? isSourceLanguage
      : matchesAny(options.include);
  const excluded = matchesAny(options.exclude);
  return (path) =>
    !inExcludedDirectory(path) &&
    !MINIFIED_NAME.test(path) &&
    included(path) &&
    !excluded(path);
};

export const inventory = (
  options: InventoryOptions,
): Effect.Effect<
  ReadonlyArray<InventoryFile>,
  GitError,
  Git | FileSystem.FileSystem | Path.Path
> =>
  Effect.gen(function* () {
    const isCode = namedAsCode(options);
    const candidates = yield* withoutGeneratedFiles(
      options.tracked.filter((path) => isCode(path)),
    );
    const measured = yield* Effect.forEach(
      candidates,
      (path) =>
        Effect.map(measureSourceFile(options.root, path), (measure) =>
          measure === undefined ? undefined : { path, ...measure },
        ),
      { concurrency: READ_CONCURRENCY },
    );
    return measured
      .filter((file) => file !== undefined)
      .toSorted((a, b) => Order.String(a.path, b.path));
  });

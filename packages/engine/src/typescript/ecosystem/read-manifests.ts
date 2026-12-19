import { Effect, FileSystem, Path } from "effect";

import { isTestPath } from "../../universe/path-kinds.js";
import { parseJsonc } from "../tsconfig/jsonc.js";
import { typescriptRangeOf } from "../tsconfig/typescript-version.js";

export type PackageManifest = {
  readonly path: string;
  readonly name: string | null;
  readonly type: "module" | "commonjs" | null;
  readonly dependencies: ReadonlyArray<string>;
  readonly devDependencies: ReadonlyArray<string>;
  readonly peerDependencies: ReadonlyArray<string>;
  readonly typescript: string | null;
  readonly entry: PackageEntry;
};

type PackageEntry = {
  readonly exports: unknown;
  readonly imports: unknown;
  readonly fields: ReadonlyArray<string>;
};

const field = (value: unknown, key: string): unknown =>
  typeof value === "object" && value !== null
    ? Reflect.get(value, key)
    : undefined;

const externalNames = (value: unknown): ReadonlyArray<string> =>
  typeof value === "object" && value !== null
    ? Object.entries(value).flatMap(([name, range]) =>
        typeof range === "string" && range.startsWith("workspace:")
          ? []
          : [name],
      )
    : [];

const ENTRY_FIELDS = ["types", "typings", "module", "main"] as const;

const entryOf = (json: object): PackageEntry => ({
  exports: field(json, "exports"),
  imports: field(json, "imports"),
  fields: ENTRY_FIELDS.flatMap((key) => {
    const value = field(json, key);
    return typeof value === "string" ? [value] : [];
  }),
});

const manifestOf = (
  path: string,
  text: string,
): PackageManifest | undefined => {
  const json = parseJsonc(text);
  if (typeof json !== "object" || json === null || Array.isArray(json)) {
    return undefined;
  }
  const name = field(json, "name");
  const type = field(json, "type");
  return {
    path,
    name: typeof name === "string" ? name : null,
    type: type === "module" || type === "commonjs" ? type : null,
    dependencies: [
      ...externalNames(field(json, "dependencies")),
      ...externalNames(field(json, "optionalDependencies")),
    ],
    devDependencies: externalNames(field(json, "devDependencies")),
    peerDependencies: externalNames(field(json, "peerDependencies")),
    typescript: typescriptRangeOf(json) ?? null,
    entry: entryOf(json),
  };
};

const READ_CONCURRENCY = 16;

export const readManifests = (
  root: string,
  manifestPaths: ReadonlyArray<string>,
): Effect.Effect<
  ReadonlyArray<PackageManifest>,
  never,
  FileSystem.FileSystem | Path.Path
> =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const paths = manifestPaths
      .filter(
        (file) =>
          (file === "package.json" || file.endsWith("/package.json")) &&
          !isTestPath(file),
      )
      .toSorted();
    const manifests = yield* Effect.forEach(
      paths,
      (file) =>
        fs.readFileString(path.join(root, file)).pipe(
          Effect.map((text) => manifestOf(file, text)),
          Effect.orElseSucceed(() => undefined),
        ),
      { concurrency: READ_CONCURRENCY },
    );
    return manifests.filter((manifest) => manifest !== undefined);
  });

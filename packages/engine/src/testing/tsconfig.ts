import type { LoadedTsconfig } from "../typescript/tsconfig/config-file.js";
import { directoryOf } from "../typescript/tsconfig/posix-path.js";

type ConfigParts = {
  readonly options?: Readonly<Record<string, unknown>>;
  readonly include?: ReadonlyArray<string>;
  readonly exclude?: ReadonlyArray<string>;
  readonly files?: ReadonlyArray<string>;
  readonly extends?: ReadonlyArray<LoadedTsconfig | string>;
};

export const loadedConfig = (
  path: string,
  parts: ConfigParts = {},
): LoadedTsconfig => ({
  path,
  directory: directoryOf(path),
  options: parts.options ?? {},
  include: parts.include,
  exclude: parts.exclude,
  files: parts.files,
  extends: (parts.extends ?? []).map((base) =>
    typeof base === "string"
      ? { specifier: base, config: undefined }
      : { specifier: base.path, config: base },
  ),
});

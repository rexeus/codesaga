import { Option, Schema } from "effect";

import { parseJsonc } from "./jsonc.js";

const RawConfig = Schema.Struct({
  extends: Schema.optionalKey(
    Schema.Union([Schema.String, Schema.Array(Schema.String)]),
  ),
  compilerOptions: Schema.optionalKey(
    Schema.Record(Schema.String, Schema.Unknown),
  ),
  include: Schema.optionalKey(Schema.Array(Schema.String)),
  exclude: Schema.optionalKey(Schema.Array(Schema.String)),
  files: Schema.optionalKey(Schema.Array(Schema.String)),
});

export type RawTsconfig = {
  readonly extends: ReadonlyArray<string>;
  readonly options: Readonly<Record<string, unknown>>;
  readonly include: ReadonlyArray<string> | undefined;
  readonly exclude: ReadonlyArray<string> | undefined;
  readonly files: ReadonlyArray<string> | undefined;
};

export const parseTsconfig = (text: string): RawTsconfig | undefined =>
  Option.match(Schema.decodeUnknownOption(RawConfig)(parseJsonc(text)), {
    onNone: () => undefined,
    onSome: (config) => ({
      extends:
        typeof config.extends === "string"
          ? [config.extends]
          : (config.extends ?? []),
      options: config.compilerOptions ?? {},
      include: config.include,
      exclude: config.exclude,
      files: config.files,
    }),
  });

export type ExtendsRef = {
  readonly specifier: string;
  readonly config: LoadedTsconfig | undefined;
};

export type LoadedTsconfig = Omit<RawTsconfig, "extends"> & {
  readonly path: string;
  readonly directory: string;
  readonly extends: ReadonlyArray<ExtendsRef>;
};

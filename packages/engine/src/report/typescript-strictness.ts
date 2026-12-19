import { Schema } from "effect";

const Setting = Schema.Literals([true, false, "unknown"]);
export type Tri = typeof Setting.Type;

export const TerritoryStrict = Schema.Literals([
  true,
  false,
  "mixed",
  "unknown",
]);
export type TerritoryStrict = typeof TerritoryStrict.Type;

const ConfigPosture = Schema.Struct({
  path: Schema.String,
  extends: Schema.Array(Schema.String),
  unresolved: Schema.Array(Schema.String),
  files: Schema.Natural,
  strict: Setting,
  strictExceptions: Schema.Array(Schema.String),
  noUncheckedIndexedAccess: Setting,
  exactOptionalPropertyTypes: Setting,
  noImplicitOverride: Setting,
  verbatimModuleSyntax: Setting,
  isolatedModules: Setting,
  allowJs: Setting,
  checkJs: Setting,
  target: Schema.NullOr(Schema.String),
  module: Schema.NullOr(Schema.String),
  moduleResolution: Schema.NullOr(Schema.String),
});

export const Strictness = Schema.Struct({
  typescript: Schema.Struct({
    declared: Schema.NullOr(Schema.String),
    strictByDefault: Setting,
  }),
  configs: Schema.Array(ConfigPosture),
  totalConfigs: Schema.Natural,
  governedFiles: Schema.Natural,
  ungovernedFiles: Schema.Natural,
  jsFilesOutsideConfigs: Schema.Natural,
});
export type Strictness = typeof Strictness.Type;

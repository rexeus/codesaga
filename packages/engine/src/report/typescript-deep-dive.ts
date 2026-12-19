import { Schema } from "effect";

import { TypeScriptAchievement } from "./typescript-achievements.js";
import { Ecosystem } from "./typescript-ecosystem.js";
import { ComplexityAndChange, Functions } from "./typescript-functions.js";
import { Idioms } from "./typescript-idioms.js";
import { Imports } from "./typescript-imports.js";
import { Markers } from "./typescript-markers.js";
import { Modules } from "./typescript-modules.js";
import { Strictness } from "./typescript-strictness.js";
import { Tests } from "./typescript-tests.js";
import { Trends } from "./typescript-trends.js";
import { TypeSafety } from "./typescript-type-safety.js";

const Count = Schema.Natural;

export const SkipReason = Schema.Literals([
  "too-large",
  "minified",
  "too-deep",
  "syntax-error",
  "parser-error",
  "parser-crashed",
  "unreadable",
  "parser-unavailable",
]);
export type SkipReason = typeof SkipReason.Type;

const Coverage = Schema.Struct({
  files: Count,
  parsed: Count,
  declarationFiles: Count,
  skipped: Schema.Record(SkipReason, Schema.optionalKey(Count)),
  parser: Schema.Struct({
    name: Schema.String,
    version: Schema.NullOr(Schema.String),
  }),
  unavailable: Schema.optionalKey(Schema.String),
});

export const TypeScriptDeepDive = Schema.Struct({
  coverage: Coverage,
  typeSafety: Schema.optionalKey(TypeSafety),
  strictness: Schema.optionalKey(Strictness),
  modules: Schema.optionalKey(Modules),
  idioms: Schema.optionalKey(Idioms),
  ecosystem: Schema.optionalKey(Ecosystem),
  functions: Schema.optionalKey(Functions),
  complexityAndChange: Schema.optionalKey(ComplexityAndChange),
  tests: Schema.optionalKey(Tests),
  markers: Schema.optionalKey(Markers),
  imports: Schema.optionalKey(Imports),
  trends: Schema.optionalKey(Trends),
  achievements: Schema.optionalKey(Schema.Array(TypeScriptAchievement)),
});
export type TypeScriptDeepDive = typeof TypeScriptDeepDive.Type;

export const DeepDives = Schema.Struct({
  typescript: Schema.optionalKey(TypeScriptDeepDive),
});

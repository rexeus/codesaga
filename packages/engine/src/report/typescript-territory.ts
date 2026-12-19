import { Schema } from "effect";

import { TerritoryStrict } from "./typescript-strictness.js";

export const TerritoryTypeScript = Schema.Struct({
  files: Schema.Natural,
  codeLines: Schema.Natural,
  escapesPer1000: Schema.optionalKey(Schema.Finite),
  strict: Schema.optionalKey(TerritoryStrict),
  esmShare: Schema.optionalKey(
    Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 })),
  ),
  productionTypeScriptFiles: Schema.optionalKey(Schema.Natural),
  noUncheckedIndexedAccess: Schema.optionalKey(TerritoryStrict),
  functions: Schema.optionalKey(Schema.Natural),
  complexFunctions: Schema.optionalKey(Schema.Natural),
  over15Share: Schema.optionalKey(
    Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 })),
  ),
  maxComplexity: Schema.optionalKey(Schema.Natural),
  importsCount: Schema.optionalKey(Schema.Natural),
  importedByCount: Schema.optionalKey(Schema.Natural),
  inCycle: Schema.optionalKey(Schema.Boolean),
});
export type TerritoryTypeScript = typeof TerritoryTypeScript.Type;

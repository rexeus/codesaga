import { Schema } from "effect";

import { Achievement } from "./achievements.js";

export const TypeScriptAchievement = Schema.Struct({
  ...Achievement.fields,
  kind: Schema.Literals([
    "any-free",
    "strict-throughout",
    "esm-only",
    "no-ts-ignore",
    "tightened",
  ]),
});
export type TypeScriptAchievement = typeof TypeScriptAchievement.Type;

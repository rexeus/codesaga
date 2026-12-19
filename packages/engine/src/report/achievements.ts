import { Schema } from "effect";

const Count = Schema.Natural;

export const Achievement = Schema.Struct({
  kind: Schema.Literals([
    "first-commits",
    "marathon",
    "community",
    "bus-proof",
    "polyglot",
    "test-culture",
    "unbroken",
    "spring-cleaning",
    "fresh-blood",
  ]),
  title: Schema.String,
  tier: Schema.optionalKey(Count),
  tiers: Schema.optionalKey(Schema.Array(Count)),
  reached: Schema.Boolean,
  reachedAt: Schema.NullOr(Schema.String),
  holds: Schema.Literals(["milestone", "state"]),
  detail: Schema.String,
  progress: Schema.NullOr(
    Schema.Struct({
      value: Count,
      target: Count,
      unit: Schema.String,
    }),
  ),
});
export type Achievement = typeof Achievement.Type;

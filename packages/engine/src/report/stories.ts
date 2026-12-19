import { Schema } from "effect";

export const Story = Schema.Struct({
  kind: Schema.Literals([
    "anniversary",
    "streak",
    "night-owls",
    "weekend",
    "newcomers",
    "quiet-territory",
    "rename-record",
    "biggest-cleanup",
    "busiest-day",
    "truck-factor-alert",
    "orphaned-knowledge",
    "focused-test",
    "complex-core",
    "core-territory",
    "strict-since",
    "type-trend",
    "module-era",
  ]),
  title: Schema.String,
  detail: Schema.String,
  value: Schema.optionalKey(Schema.Finite),
  unit: Schema.optionalKey(Schema.Literals(["years", "days"])),
  date: Schema.optionalKey(Schema.String),
  path: Schema.optionalKey(Schema.String),
  people: Schema.optionalKey(
    Schema.Array(Schema.Struct({ name: Schema.String, email: Schema.String })),
  ),
});
export type Story = typeof Story.Type;

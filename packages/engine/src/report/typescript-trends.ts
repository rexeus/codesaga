import { Schema } from "effect";

const Count = Schema.Natural;

const FlagEvent = Schema.Struct({
  date: Schema.String,
  path: Schema.String,
  flag: Schema.Literals(["strict", "noUncheckedIndexedAccess"]),
  from: Schema.NullOr(Schema.Boolean),
  to: Schema.Boolean,
});

const ClassEscapes = Schema.Struct({
  commits: Count,
  added: Count,
  removed: Count,
});

export const Trends = Schema.Struct({
  months: Schema.Array(Schema.String),
  series: Schema.Record(Schema.String, Schema.Array(Count)),
  events: Schema.Array(FlagEvent),
  escapesByAutomation: Schema.Struct({
    human: ClassEscapes,
    "agent-assisted": ClassEscapes,
    agent: ClassEscapes,
    bot: ClassEscapes,
  }),
});
export type Trends = typeof Trends.Type;

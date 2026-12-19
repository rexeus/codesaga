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

/**
 * The code over time, from the month of the earliest commit replayed to the current one.
 *
 * `series` holds one array per name, aligned with `months`: `production.*`
 * and `tests.*` for `files`, `lines` (non-blank lines, as `typeSafety` counts them), `any` (explicit `any` keywords), `escapes`
 * (escape sites, as `typeSafety` counts them), `suppressions` (`@ts-`
 * directives and lint disables), `functions`, `complexFunctions` (cognitive
 * complexity of 15 or more), `esmFiles` and `commonjsFiles` (tooling configs
 * such as `jest.config.js` are left out of these two); `tests.testCases`
 * and `tests.focusedTests` besides. Each point is the total over the files
 * that exist at the end of that month, replayed along the first-parent chain of
 * the head, and along the chains of the histories that merges absorbed
 * through their second parent, each until its merge: the state after the last
 * commit dated in that month or before it,
 * so a commit dated earlier than the ones before it counts from its own month
 * on. The last point is the head's committed tree, not uncommitted edits.
 * Production and tests are told apart by the path a file had at that time.
 */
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

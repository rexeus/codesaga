import { Schema } from "effect";

import { AutomationTotals } from "./automation-totals.js";
import { InspectTypeScript } from "./inspect-typescript.js";
import { Expert, LineOwners } from "./knowledge-report.js";
import { ActivityWindow } from "./report.js";

const InspectEntry = Schema.Struct({
  pattern: Schema.String,
  files: Schema.Natural,
  truckFactor: Schema.Natural,
  island: Schema.Boolean,
  orphaned: Schema.Boolean,
  experts: Schema.Array(Expert).check(Schema.isMaxLength(5)),
  lineOwners: Schema.optionalKey(LineOwners),
  commits: Schema.Natural,
  lastCommitAt: Schema.NullOr(Schema.String),
  automation: AutomationTotals,
  typescript: Schema.optionalKey(InspectTypeScript),
  reasons: Schema.Array(Schema.String),
});

export const InspectResult = Schema.Struct({
  schemaVersion: Schema.Literal(1),
  shallow: Schema.Boolean,
  window: ActivityWindow,
  matches: Schema.Array(InspectEntry),
  unmatched: Schema.Array(Schema.String),
  lineOwners: Schema.optionalKey(LineOwners),
});
export type InspectResult = typeof InspectResult.Type;

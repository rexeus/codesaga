import { Schema } from "effect";

import { AutomationTotals } from "./automation-totals.js";

const Count = Schema.Natural;
const Share = Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 }));

const ComparedFigures = Schema.Struct({
  commits: Count,
  activeContributors: Count,
  added: Count,
  deleted: Count,
  automation: AutomationTotals,
  aiShare: Share,
});

const Change = Schema.Struct({
  change: Schema.Int,
  ratio: Schema.NullOr(Schema.Finite),
});

export const Comparison = Schema.Struct({
  previous: Schema.Struct({
    since: Schema.String,
    until: Schema.String,
    partial: Schema.Boolean,
    ...ComparedFigures.fields,
  }),
  current: ComparedFigures,
  delta: Schema.Struct({
    commits: Change,
    activeContributors: Change,
    added: Change,
    deleted: Change,
    aiShare: Schema.NullOr(Schema.Finite),
  }),
});

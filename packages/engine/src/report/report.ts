import { Schema } from "effect";

import { Achievement } from "./achievements.js";
import { AutomationTotals } from "./automation-totals.js";
import { ContributorBadge } from "./badges.js";
import { CodeStats } from "./code-stats.js";
import { Comparison } from "./comparison.js";
import { Knowledge } from "./knowledge-report.js";
import { PullRequests } from "./pull-requests.js";
import { Story } from "./stories.js";
import { Thresholds } from "./thresholds.js";
import { DeepDives } from "./typescript-deep-dive.js";

const Count = Schema.Natural;

const Repository = Schema.Struct({
  name: Schema.String,
  head: Schema.NullOr(Schema.String),
  branch: Schema.NullOr(Schema.String),
  scope: Schema.String,
  shallow: Schema.Boolean,
  firstCommitAt: Schema.NullOr(Schema.String),
  lastCommitAt: Schema.NullOr(Schema.String),
});

export const ActivityWindow = Schema.Struct({
  since: Schema.String,
  until: Schema.String,
  commits: Count,
});

const Overview = Schema.Struct({
  commits: Count,
  contributors: Schema.Struct({
    total: Count,
    active30: Count,
    active90: Count,
    active365: Count,
    allTime: Count,
  }),
  files: Count,
  loc: Count,
  languages: Schema.Array(
    Schema.Struct({ name: Schema.String, files: Count, loc: Count }),
  ),
});

const Activity = Schema.Struct({
  weeks: Schema.Array(
    Schema.Struct({
      start: Schema.String,
      commits: Count,
      added: Count,
      deleted: Count,
    }),
  ),
  months: Schema.Array(
    Schema.Struct({
      month: Schema.String,
      commits: Count,
      contributors: Count,
    }),
  ),
});

const Punchcard = Schema.Array(
  Schema.Array(Count).check(Schema.isBetweenLength(24, 24)),
).check(Schema.isBetweenLength(7, 7));

const Contributor = Schema.Struct({
  name: Schema.String,
  email: Schema.String,
  commits: Count,
  agentAssistedCommits: Count,
  activeDays: Count,
  added: Count,
  deleted: Count,
  firstCommitAt: Schema.String,
  lastCommitAt: Schema.String,
  active: Schema.Boolean,
  areas: Schema.Array(Schema.Struct({ path: Schema.String, commits: Count })),
  weekly: Schema.Array(Count).check(Schema.isBetweenLength(52, 52)),
  status: Schema.Literals(["new", "active", "dormant"]),
  badges: Schema.Array(ContributorBadge),
});

const Automation = Schema.Struct({
  totals: AutomationTotals,
  months: Schema.Array(
    Schema.Struct({ month: Schema.String, ...AutomationTotals.fields }),
  ),
  tools: Schema.Array(
    Schema.Struct({
      name: Schema.String,
      kind: Schema.Literals(["agent", "bot"]),
      authored: Count,
      assisted: Count,
    }),
  ),
});

export const Report = Schema.Struct({
  schemaVersion: Schema.Literal(1),
  tool: Schema.Struct({
    name: Schema.Literal("codesaga"),
    version: Schema.String,
  }),
  generatedAt: Schema.String,
  repository: Repository,
  window: ActivityWindow,
  thresholds: Thresholds,
  totals: Schema.Struct({ contributors: Count, directories: Count }),
  overview: Overview,
  activity: Activity,
  punchcard: Punchcard,
  contributors: Schema.Array(Contributor),
  automation: Automation,
  knowledge: Knowledge,
  stats: CodeStats,
  stories: Schema.Array(Story).check(Schema.isMaxLength(6)),
  achievements: Schema.Array(Achievement).check(Schema.isBetweenLength(9, 9)),
  comparison: Schema.optionalKey(Comparison),
  pullRequests: Schema.optionalKey(PullRequests),
  deepDives: Schema.optionalKey(DeepDives),
});
export type Report = typeof Report.Type;

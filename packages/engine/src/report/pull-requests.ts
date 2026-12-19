import { Schema } from "effect";

const Count = Schema.Natural;
const Hours = Schema.NullOr(
  Schema.Finite.check(Schema.isGreaterThanOrEqualTo(0)),
);

export const PullRequests = Schema.Struct({
  host: Schema.String,
  repository: Schema.String,
  fetched: Count,
  truncated: Schema.Boolean,
  reviewsTruncated: Schema.Boolean,
  opened: Count,
  merged: Count,
  closedUnmerged: Count,
  medianHoursToMerge: Hours,
  medianHoursToFirstReview: Hours,
  months: Schema.Array(
    Schema.Struct({ month: Schema.String, opened: Count, merged: Count }),
  ),
  authors: Schema.Array(
    Schema.Struct({ login: Schema.String, opened: Count, merged: Count }),
  ),
  reviewers: Schema.Array(
    Schema.Struct({ login: Schema.String, reviews: Count, approvals: Count }),
  ),
  totals: Schema.Struct({ authors: Count, reviewers: Count }),
});
export type PullRequests = typeof PullRequests.Type;

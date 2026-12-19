import type { DateTime } from "effect";

import { ACTIVE_CONTRIBUTOR_DAYS, isActiveWithin } from "./activeness.js";

export const NEW_CONTRIBUTOR_DAYS = 90;

export type ContributorStatus = "new" | "active" | "dormant";

export const isNewContributor = (
  firstCommitTime: number,
  repositoryStart: number | undefined,
  now: DateTime.Utc,
): boolean =>
  repositoryStart !== undefined &&
  firstCommitTime > repositoryStart &&
  isActiveWithin(firstCommitTime, now, NEW_CONTRIBUTOR_DAYS);

export const contributorStatus = (
  firstCommitTime: number,
  lastCommitTime: number,
  repositoryStart: number | undefined,
  now: DateTime.Utc,
): ContributorStatus => {
  if (!isActiveWithin(lastCommitTime, now, ACTIVE_CONTRIBUTOR_DAYS)) {
    return "dormant";
  }
  return isNewContributor(firstCommitTime, repositoryStart, now)
    ? "new"
    : "active";
};

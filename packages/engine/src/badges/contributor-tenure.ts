import { DateTime } from "effect";

import { isoDateOfDay, localDayOf } from "../activity/buckets.js";
import { addMonths } from "../activity/calendar.js";
import type { ClassifiedCommit } from "../automation/classify.js";
import { ACTIVE_DAYS, isActiveWithin } from "../contributors/activeness.js";
import {
  NEW_CONTRIBUTOR_DAYS,
  isNewContributor,
} from "../contributors/status.js";
import type { EarnedContributorBadge } from "./contributor-badge-category.js";

export const TENURE_BADGE_THRESHOLDS = {
  steadyMonths: 6,
  newHereDays: NEW_CONTRIBUTOR_DAYS,
  backAgainGapDays: 183,
};

const { steadyMonths, backAgainGapDays } = TENURE_BADGE_THRESHOLDS;

const SECONDS_PER_DAY = 86_400;

type Tenure = {
  readonly times: ReadonlyArray<number>;
  readonly repositoryStart: number | undefined;
  readonly now: DateTime.Utc;
  readonly nowSeconds: number;
};

const dateOf = (time: number): string => isoDateOfDay(localDayOf(time, 0));

const steady = ({ times, nowSeconds }: Tenure) =>
  Array.from({ length: steadyMonths }, (_, index) => ({
    from: addMonths(nowSeconds, -(index + 1)),
    to: addMonths(nowSeconds, -index),
  })).every(({ from, to }) => times.some((time) => time > from && time <= to))
    ? {
        kind: "steady" as const,
        label: "Steady",
        evidence: `A commit in each of the last ${steadyMonths} months.`,
      }
    : undefined;

const newHere = ({ times, repositoryStart, now, nowSeconds }: Tenure) => {
  const first = times.reduce((earliest, time) => Math.min(earliest, time));
  return isNewContributor(first, repositoryStart, now)
    ? {
        kind: "new-here" as const,
        label: "New here",
        evidence: `First commit on ${dateOf(first)}, ${Math.floor((nowSeconds - first) / SECONDS_PER_DAY)} days ago.`,
      }
    : undefined;
};

const backAgain = ({ times, now }: Tenure) => {
  const sorted = times.toSorted((a, b) => a - b);
  const back = sorted
    .map((time, index) => ({ time, gap: time - (sorted[index - 1] ?? time) }))
    .findLast(
      ({ time, gap }) =>
        gap >= backAgainGapDays * SECONDS_PER_DAY &&
        isActiveWithin(time, now, ACTIVE_DAYS),
    );
  return back === undefined
    ? undefined
    : {
        kind: "back-again" as const,
        label: "Back again",
        evidence: `Back on ${dateOf(back.time)} after ${Math.floor(back.gap / SECONDS_PER_DAY)} days without a commit.`,
      };
};

export const tenureBadges = (
  commits: ReadonlyArray<ClassifiedCommit>,
  repositoryStart: number | undefined,
  now: DateTime.Utc,
): ReadonlyArray<EarnedContributorBadge> => {
  const tenure = {
    times: commits.map(({ time }) => time),
    repositoryStart,
    now,
    nowSeconds: DateTime.toEpochMillis(now) / 1000,
  };
  return [steady, newHere, backAgain].flatMap((rule) => rule(tenure) ?? []);
};

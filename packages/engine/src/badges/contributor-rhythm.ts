import type { DateTime } from "effect";

import {
  isoDateOfDay,
  localDayOf,
  localHourOf,
  weekdayOfDay,
} from "../activity/buckets.js";
import type { ClassifiedCommit } from "../automation/classify.js";
import { isActiveWithin } from "../contributors/activeness.js";
import { countOf, hourLabelOf, percentOf } from "../report/sentences.js";
import { STORY_THRESHOLDS } from "../stories/thresholds.js";
import type { EarnedContributorBadge } from "./contributor-badge-category.js";

export const RHYTHM_BADGE_THRESHOLDS = {
  rhythmWindowDays: 365,
  rhythmMinCommits: 40,
  rhythmMinMonths: 3,
  rhythmShare: 0.25,
  rhythmNightFromHour: STORY_THRESHOLDS.nightFromHour,
  rhythmNightToHour: STORY_THRESHOLDS.nightToHour,
  rhythmEarlyToHour: 8,
  rhythmUtcShare: 0.9,
};

const {
  rhythmWindowDays,
  rhythmMinCommits,
  rhythmMinMonths,
  rhythmShare,
  rhythmNightFromHour,
  rhythmNightToHour,
  rhythmEarlyToHour,
  rhythmUtcShare,
} = RHYTHM_BADGE_THRESHOLDS;

const SATURDAY = 5;

type Habit = {
  readonly kind: EarnedContributorBadge["kind"];
  readonly label: string;
  readonly lead: string;
  readonly when: string;
  readonly holds: (commit: ClassifiedCommit) => boolean;
};

const localHour = ({ time, offsetMinutes }: ClassifiedCommit): number =>
  localHourOf(time, offsetMinutes);

const HABITS: ReadonlyArray<Habit> = [
  {
    kind: "night-owl",
    label: "Night owl",
    lead: "Often commits late",
    when: `between ${hourLabelOf(rhythmNightFromHour)} and ${hourLabelOf(rhythmNightToHour)}`,
    holds: (commit) =>
      localHour(commit) >= rhythmNightFromHour ||
      localHour(commit) < rhythmNightToHour,
  },
  {
    kind: "early-bird",
    label: "Early bird",
    lead: "Often commits early",
    when: `between ${hourLabelOf(rhythmNightToHour)} and ${hourLabelOf(rhythmEarlyToHour)}`,
    holds: (commit) =>
      localHour(commit) >= rhythmNightToHour &&
      localHour(commit) < rhythmEarlyToHour,
  },
  {
    kind: "weekend-regular",
    label: "Weekend regular",
    lead: "Often commits at the weekend",
    when: "on a Saturday or Sunday",
    holds: ({ time, offsetMinutes }) =>
      weekdayOfDay(localDayOf(time, offsetMinutes)) >= SATURDAY,
  },
];

const localMonthOf = ({ time, offsetMinutes }: ClassifiedCommit): string =>
  isoDateOfDay(localDayOf(time, offsetMinutes)).slice(0, 7);

const isUntrustedClock = (
  commits: ReadonlyArray<ClassifiedCommit>,
  historyHasOtherOffsets: boolean,
): boolean =>
  historyHasOtherOffsets &&
  commits.filter(({ offsetMinutes }) => offsetMinutes === 0).length /
    commits.length >=
    rhythmUtcShare;

export const rhythmBadges = (
  commits: ReadonlyArray<ClassifiedCommit>,
  now: DateTime.Utc,
  historyHasOtherOffsets: boolean,
): ReadonlyArray<EarnedContributorBadge> => {
  const own = commits.filter(
    ({ class: commitClass, time }) =>
      commitClass === "human" && isActiveWithin(time, now, rhythmWindowDays),
  );
  if (
    own.length < rhythmMinCommits ||
    new Set(own.map((commit) => localMonthOf(commit))).size < rhythmMinMonths ||
    isUntrustedClock(own, historyHasOtherOffsets)
  ) {
    return [];
  }
  return HABITS.flatMap(({ kind, label, lead, when, holds }) => {
    const matching = own.filter((commit) => holds(commit)).length;
    return matching / own.length < rhythmShare
      ? []
      : [
          {
            kind,
            label,
            evidence: `${lead}: ${percentOf(matching / own.length)} of their commits in the last year ${when} (${countOf(matching)} of ${countOf(own.length)}).`,
          },
        ];
  });
};

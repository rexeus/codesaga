import { DateTime } from "effect";

export const ACTIVE_DAYS = 183;

export const ACTIVE_CONTRIBUTOR_DAYS = 90;

const SECONDS_PER_DAY = 86_400;

export const isActiveWithin = (
  lastCommitTime: number,
  now: DateTime.Utc,
  days: number,
): boolean =>
  lastCommitTime >= DateTime.toEpochMillis(now) / 1000 - days * SECONDS_PER_DAY;

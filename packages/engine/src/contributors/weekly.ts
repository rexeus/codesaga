import { DateTime } from "effect";

import { weekStartOf } from "../activity/buckets.js";

const WEEKLY_WEEKS = 52;

const SECONDS_PER_WEEK = 7 * 86_400;

export const weeklyCommits = (
  times: ReadonlyArray<number>,
  now: DateTime.Utc,
): ReadonlyArray<number> => {
  const nowSeconds = DateTime.toEpochMillis(now) / 1000;
  const indexOfWeek = new Map(
    Array.from({ length: WEEKLY_WEEKS }, (_, index) => [
      weekStartOf(nowSeconds - (WEEKLY_WEEKS - 1 - index) * SECONDS_PER_WEEK),
      index,
    ]),
  );
  const counts = Array.from({ length: WEEKLY_WEEKS }, () => 0);
  for (const time of times) {
    const index = indexOfWeek.get(weekStartOf(time));
    if (index !== undefined) {
      counts[index] = (counts[index] ?? 0) + 1;
    }
  }
  return counts;
};

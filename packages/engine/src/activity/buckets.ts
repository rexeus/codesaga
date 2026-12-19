import { toEpochSeconds } from "../analyze/analysis-window.js";
import type { TimeRange } from "../analyze/analysis-window.js";

const SECONDS_PER_DAY = 86_400;
const SECONDS_PER_HOUR = 3600;
const DAYS_PER_WEEK = 7;
const EPOCH_WEEKDAY = 3;

const positiveModulo = (value: number, divisor: number): number =>
  ((value % divisor) + divisor) % divisor;

export const isoDateOfDay = (day: number): string =>
  new Date(day * SECONDS_PER_DAY * 1000).toISOString().slice(0, 10);

export const localDayOf = (time: number, offsetMinutes: number): number =>
  Math.floor((time + offsetMinutes * 60) / SECONDS_PER_DAY);

export const localHourOf = (time: number, offsetMinutes: number): number =>
  Math.floor(
    positiveModulo(time + offsetMinutes * 60, SECONDS_PER_DAY) /
      SECONDS_PER_HOUR,
  );

export const weekdayOfDay = (day: number): number =>
  positiveModulo(day + EPOCH_WEEKDAY, DAYS_PER_WEEK);

const mondayOfDay = (day: number): number => day - weekdayOfDay(day);

export const weekStartOf = (time: number): string =>
  isoDateOfDay(mondayOfDay(localDayOf(time, 0)));

export const monthOf = (time: number): string =>
  new Date(time * 1000).toISOString().slice(0, 7);

export const weeksOf = (window: TimeRange): ReadonlyArray<string> => {
  const first = mondayOfDay(localDayOf(toEpochSeconds(window.since), 0));
  const last = mondayOfDay(localDayOf(toEpochSeconds(window.until), 0));
  return Array.from(
    { length: (last - first) / DAYS_PER_WEEK + 1 },
    (_, index) => isoDateOfDay(first + index * DAYS_PER_WEEK),
  );
};

export const monthsOf = (window: TimeRange): ReadonlyArray<string> => {
  const first = new Date(window.since);
  const last = new Date(window.until);
  const count =
    (last.getUTCFullYear() - first.getUTCFullYear()) * 12 +
    last.getUTCMonth() -
    first.getUTCMonth() +
    1;
  return Array.from({ length: count }, (_, index) =>
    new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + index, 1))
      .toISOString()
      .slice(0, 7),
  );
};

import { isoDateOfDay, localDayOf } from "../activity/buckets.js";

const SHALLOW_NOTE =
  " The clone is shallow: older history is missing, so this is at least that much.";

export const utcDayOf = (time: number): string =>
  isoDateOfDay(localDayOf(time, 0));

export const reachedOn = (
  shallow: boolean,
  time: number | undefined,
): string | null => (shallow || time === undefined ? null : utcDayOf(time));

export const detailOf = (shallow: boolean, sentence: string): string =>
  shallow ? `${sentence}${SHALLOW_NOTE}` : sentence;

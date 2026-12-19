import type { Report } from "@codesaga/engine";

type Punchcard = Report["punchcard"];

const HOURS = 24;
const SATURDAY = 5;

export type NightWindow = {
  readonly nightFromHour: number;
  readonly nightToHour: number;
};

export const isNightHour =
  ({ nightFromHour, nightToHour }: NightWindow) =>
  (hour: number): boolean =>
    nightFromHour <= nightToHour
      ? hour >= nightFromHour && hour < nightToHour
      : hour >= nightFromHour || hour < nightToHour;

const clock = (hour: number): string => `${String(hour).padStart(2, "0")}:00`;

export const nightLabel = ({
  nightFromHour,
  nightToHour,
}: NightWindow): string => `${clock(nightFromHour)} to ${clock(nightToHour)}`;

export const isWeekend = (weekday: number): boolean => weekday >= SATURDAY;

const sum = (values: readonly number[]): number =>
  values.reduce((total, value) => total + value, 0);

export const weekdayTotals = (punchcard: Punchcard): number[] =>
  punchcard.map((row) => sum(row));

export const hourTotals = (punchcard: Punchcard): number[] =>
  Array.from({ length: HOURS }, (_, hour) =>
    sum(punchcard.map((row) => row[hour] ?? 0)),
  );

export type Rhythm = {
  readonly weekendShare: number;
  readonly nightShare: number;
  readonly busiestHour: number;
};

export const rhythmOf = (
  punchcard: Punchcard,
  night: NightWindow,
): Rhythm | null => {
  const hours = hourTotals(punchcard);
  const total = sum(hours);
  if (total === 0) {
    return null;
  }
  const weekend = sum(
    weekdayTotals(punchcard).filter((_, weekday) => isWeekend(weekday)),
  );
  const isNight = isNightHour(night);
  const nightCommits = sum(hours.filter((_, hour) => isNight(hour)));
  return {
    weekendShare: weekend / total,
    nightShare: nightCommits / total,
    busiestHour: hours.indexOf(Math.max(...hours)),
  };
};

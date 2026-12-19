const MS_PER_DAY = 86_400_000;
const DAYS_PER_MONTH = 30;
const DAYS_PER_YEAR = 365;

export const count = (value: number): string => value.toLocaleString("en-US");

export const plural = (value: number, unit: string): string =>
  `${count(value)} ${unit}${value === 1 ? "" : "s"}`;

export const share = (part: number, whole: number): string => {
  const percent = whole === 0 ? 0 : (part / whole) * 100;
  return percent > 0 && percent < 0.5 ? "<1%" : `${Math.round(percent)}%`;
};

const signed = (value: number, unit: string): string =>
  value === 0
    ? `0${unit}`
    : `${value > 0 ? "+" : "-"}${count(Math.abs(value))}${unit}`;

export const signedCount = (value: number): string => signed(value, "");

export const signedPercent = (ratio: number): string =>
  signed(Math.round(ratio * 100), "%");

export const signedPoints = (fraction: number): string =>
  signed(Math.round(fraction * 100), " pts");

export const daysBetween = (from: string, to: string): number =>
  Math.max(0, Math.floor((Date.parse(to) - Date.parse(from)) / MS_PER_DAY));

export const span = (days: number): string => {
  if (days >= DAYS_PER_YEAR) {
    return plural(Math.floor(days / DAYS_PER_YEAR), "year");
  }
  return days >= DAYS_PER_MONTH
    ? plural(Math.floor(days / DAYS_PER_MONTH), "month")
    : plural(days, "day");
};

export const ago = (timestamp: string, now: string): string => {
  const days = daysBetween(timestamp, now);
  return days === 0 ? "today" : `${span(days)} ago`;
};

const LEVELS = "▁▂▃▄▅▆▇█";

export const sparkline = (values: ReadonlyArray<number>): string => {
  const max = Math.max(0, ...values);
  return values
    .map((value) =>
      max === 0
        ? LEVELS[0]
        : LEVELS[Math.round((value / max) * (LEVELS.length - 1))],
    )
    .join("");
};

export const day = (timestamp: string): string => timestamp.slice(0, 10);

const HOURS_PER_DAY = 24;
const MINUTES_PER_HOUR = 60;
const MAX_HOURS_SHOWN = 48;

export const duration = (hours: number): string => {
  if (hours < 1) {
    return `${Math.round(hours * MINUTES_PER_HOUR)} min`;
  }
  return hours < MAX_HOURS_SHOWN
    ? `${Number(hours.toFixed(1))} h`
    : `${Number((hours / HOURS_PER_DAY).toFixed(1))} days`;
};

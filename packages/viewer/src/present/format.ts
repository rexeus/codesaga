const counts = new Intl.NumberFormat("en");

export const formatCount = (value: number): string => counts.format(value);

export const formatNoun = (
  value: number,
  noun: string,
  plural = `${noun}s`,
): string => `${formatCount(value)} ${value === 1 ? noun : plural}`;

const MINUS = "−";
const THOUSAND = 1000;
const MILLION = 1_000_000;
const SHORT_FROM = 10_000;

export const formatCompact = (value: number): string => {
  const magnitude = Math.abs(value);
  const scaled = (divisor: number, digits: number, unit: string): string =>
    `${(magnitude / divisor).toFixed(digits).replace(/\.0$/u, "")}${unit}`;
  if (magnitude >= MILLION) {
    return scaled(MILLION, 1, "M");
  }
  if (magnitude >= THOUSAND) {
    return scaled(THOUSAND, magnitude >= SHORT_FROM ? 0 : 1, "k");
  }
  return String(Math.round(magnitude));
};

export const formatSignedCompact = (value: number): string => {
  if (value === 0) {
    return "0";
  }
  return `${value > 0 ? "+" : MINUS}${formatCompact(value)}`;
};

export const formatPerThousand = (rate: number): string =>
  rate > 0 && rate < 0.05 ? "<0.1" : rate.toFixed(1);

export const formatPercent = (share: number): string =>
  `${Math.round(share * 100)}%`;

export const formatPercentTenth = (share: number): string =>
  share > 0 && share < 0.0005 ? "<0.1%" : `${(share * 100).toFixed(1)}%`;

const signed = (value: number, unit: string): string => {
  if (value === 0) {
    return `0${unit}`;
  }
  const magnitude = formatCount(Math.abs(value));
  return `${value > 0 ? "+" : MINUS}${magnitude}${unit}`;
};

export const formatSignedCount = (value: number): string => signed(value, "");

export const formatSignedPercent = (ratio: number): string =>
  signed(Math.round(ratio * 100), "%");

export const formatDate = (timestamp: string): string => timestamp.slice(0, 10);

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const monthName = (isoMonth: string): string =>
  MONTH_NAMES[Number(isoMonth) - 1] ?? "";

export const formatDateLong = (timestamp: string): string =>
  `${Number(timestamp.slice(8, 10))} ${monthName(timestamp.slice(5, 7))} ${timestamp.slice(0, 4)}`;

export const formatMonth = (timestamp: string): string =>
  `${monthName(timestamp.slice(5, 7))} ${timestamp.slice(0, 4)}`;

const MONTHS_PER_YEAR = 12;
const MS_PER_DAY = 86_400_000;

const plural = (count: number, unit: string): string =>
  `${count} ${unit}${count === 1 ? "" : "s"}`;

const monthsBetween = (from: Date, to: Date): number => {
  const months =
    (to.getUTCFullYear() - from.getUTCFullYear()) * MONTHS_PER_YEAR +
    (to.getUTCMonth() - from.getUTCMonth());
  return to.getUTCDate() < from.getUTCDate() ? months - 1 : months;
};

const MIN_MONTHS_AS_MONTHS = 3;
const DAYS_PER_WEEK = 7;

export const formatAge = (from: string, to: string): string => {
  const [start, end] = [new Date(from), new Date(to)];
  const months = monthsBetween(start, end);
  if (months >= MONTHS_PER_YEAR) {
    const years = plural(Math.floor(months / MONTHS_PER_YEAR), "year");
    const rest = months % MONTHS_PER_YEAR;
    return rest === 0 ? years : `${years} and ${plural(rest, "month")}`;
  }
  if (months >= MIN_MONTHS_AS_MONTHS) {
    return plural(months, "month");
  }
  const days = Math.max(
    0,
    Math.floor((end.getTime() - start.getTime()) / MS_PER_DAY),
  );
  return days >= DAYS_PER_WEEK
    ? plural(Math.round(days / DAYS_PER_WEEK), "week")
    : plural(days, "day");
};

const DAYS_PER_MONTH = 30.4;
const DAYS_PER_YEAR = 365;
const RECENT_DAYS = 14;
const WEEKS_UNTIL_DAYS = 60;
const MONTHS_UNTIL_DAYS = 700;

export const formatAgo = (timestamp: string, now: string): string => {
  const days = Math.round(
    (Date.parse(`${now.slice(0, 10)}T00:00:00Z`) -
      Date.parse(`${timestamp.slice(0, 10)}T00:00:00Z`)) /
      MS_PER_DAY,
  );
  if (days < 1) {
    return "today";
  }
  if (days === 1) {
    return "yesterday";
  }
  if (days < RECENT_DAYS) {
    return `${days} days ago`;
  }
  if (days < WEEKS_UNTIL_DAYS) {
    return `${Math.round(days / DAYS_PER_WEEK)} weeks ago`;
  }
  if (days < MONTHS_UNTIL_DAYS) {
    return `${Math.round(days / DAYS_PER_MONTH)} months ago`;
  }
  return `${Math.round(days / DAYS_PER_YEAR)} years ago`;
};

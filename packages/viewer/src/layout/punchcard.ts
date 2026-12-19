import { chartSizeFor, plotSize } from "./plot.js";
import type { Size, Tick } from "./plot.js";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const HOURS = 24;
const MAX_ROW_HEIGHT = 26;
const HOUR_LABEL_STEP = 6;
export const HEAT_LEVELS = 5;

type PunchCell = {
  readonly weekday: (typeof WEEKDAYS)[number];
  readonly hour: number;
  readonly commits: number;
  readonly level: number;
  readonly x: number;
  readonly y: number;
};

export type PunchcardLayout = {
  readonly size: Size;
  readonly plot: Size;
  readonly cell: Size;
  readonly busiest: PunchCell | null;
  readonly cells: readonly PunchCell[];
  readonly weekdayTicks: readonly Tick[];
  readonly hourTicks: readonly Tick[];
};

const pad = (hour: number): string => String(hour).padStart(2, "0");

export const hourSpan = (hour: number): string =>
  `${pad(hour)}:00–${pad(hour)}:59`;

const levelOf = (commits: number, busiest: number): number =>
  commits === 0 ? 0 : Math.max(1, Math.ceil((commits / busiest) * HEAT_LEVELS));

export const layoutPunchcard = (
  punchcard: readonly (readonly number[])[],
  width: number,
): PunchcardLayout => {
  const plotWidth = plotSize({ width, height: 0 }).width;
  const cell: Size = {
    width: plotWidth / HOURS,
    height: Math.min(MAX_ROW_HEIGHT, plotWidth / HOURS),
  };
  const plot: Size = {
    width: plotWidth,
    height: cell.height * WEEKDAYS.length,
  };
  const counts = WEEKDAYS.flatMap((_, row) =>
    Array.from({ length: HOURS }, (__, hour) => punchcard[row]?.[hour] ?? 0),
  );
  const peak = Math.max(1, ...counts);
  const cells = WEEKDAYS.flatMap((weekday, row) =>
    Array.from({ length: HOURS }, (_, hour): PunchCell => {
      const commits = counts[row * HOURS + hour] ?? 0;
      return {
        weekday,
        hour,
        commits,
        level: levelOf(commits, peak),
        x: hour * cell.width,
        y: row * cell.height,
      };
    }),
  );
  return {
    busiest: cells.reduce<PunchCell | null>(
      (best, punch) => (punch.commits > (best?.commits ?? 0) ? punch : best),
      null,
    ),
    size: chartSizeFor(width, plot.height),
    plot,
    cell,
    cells,
    weekdayTicks: WEEKDAYS.map((label, row) => ({
      position: row * cell.height + cell.height / 2,
      label,
    })),
    hourTicks: Array.from(
      { length: HOURS / HOUR_LABEL_STEP },
      (_, index): Tick => ({
        position: index * HOUR_LABEL_STEP * cell.width,
        label: `${pad(index * HOUR_LABEL_STEP)}:00`,
      }),
    ),
  };
};

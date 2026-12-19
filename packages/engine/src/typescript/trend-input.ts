export type FlagChange = {
  readonly date: string;
  readonly path: string;
  readonly flag: string;
  readonly from: boolean | null;
  readonly to: boolean;
};

export type TrendInput = {
  readonly months: ReadonlyArray<string>;
  readonly series: Readonly<Record<string, ReadonlyArray<number>>>;
  readonly events: ReadonlyArray<FlagChange>;
  readonly lastCommitDays: ReadonlyArray<string>;
};

export type EscapePoint = {
  readonly month: string;
  readonly escapes: number;
  readonly lines: number;
  readonly per1000: number;
};

export const SERIES = {
  escapes: "production.escapes",
  lines: "production.lines",
  esmFiles: "production.esmFiles",
  commonjsFiles: "production.commonjsFiles",
} as const;

export const seriesAt = (
  trends: TrendInput,
  name: string,
  index: number,
): number => trends.series[name]?.[index] ?? 0;

export const escapePointsOf = (
  trends: TrendInput,
): ReadonlyArray<EscapePoint> =>
  trends.months.map((month, index) => {
    const escapes = seriesAt(trends, SERIES.escapes, index);
    const lines = seriesAt(trends, SERIES.lines, index);
    return {
      month,
      escapes,
      lines,
      per1000: lines === 0 ? 0 : (escapes * 1000) / lines,
    };
  });

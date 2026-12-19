export type DayRun = { readonly start: number; readonly length: number };

export const dayRuns = (days: Iterable<number>): ReadonlyArray<DayRun> => {
  const runs: Array<DayRun> = [];
  for (const day of [...new Set(days)].toSorted((a, b) => a - b)) {
    const last = runs.at(-1);
    if (last !== undefined && day === last.start + last.length) {
      runs[runs.length - 1] = { start: last.start, length: last.length + 1 };
    } else {
      runs.push({ start: day, length: 1 });
    }
  }
  return runs;
};

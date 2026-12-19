import type { FirstParentCommit } from "../../history/first-parent.js";
import { memoizedByPath } from "../../universe/memoized-path.js";
import { isTestPath } from "../../universe/path-kinds.js";
import type { FactsLookup } from "./facts-lookup.js";
import { countsOf, MEASURES } from "./file-counts.js";

type ReplayedCommit = Pick<
  FirstParentCommit,
  "time" | "changes" | "line" | "absorbs"
>;

export type Totals = readonly [ReadonlyArray<number>, ReadonlyArray<number>];

const ZEROS: ReadonlyArray<number> = MEASURES.map(() => 0);

const isTest = memoizedByPath(isTestPath);

const groupOf = (path: string): 0 | 1 => (isTest(path) ? 1 : 0);

export const monthOf = (seconds: number): number => {
  const date = new Date(seconds * 1000);
  return date.getUTCFullYear() * 12 + date.getUTCMonth();
};

class Tally {
  readonly #held = new Map<
    number,
    Map<string, ReadonlyArray<number> | undefined>
  >();
  readonly #totals: [Array<number>, Array<number>] = [[...ZEROS], [...ZEROS]];

  #add(path: string, counts: ReadonlyArray<number>, sign: 1 | -1): void {
    const total = this.#totals[groupOf(path)];
    counts.forEach((count, index) => {
      total[index] = (total[index] ?? 0) + sign * count;
    });
  }

  set(
    line: number,
    path: string,
    counts: ReadonlyArray<number> | undefined,
  ): void {
    const held =
      this.#held.get(line) ??
      new Map<string, ReadonlyArray<number> | undefined>();
    const before = held.get(path);
    if (before !== undefined) {
      this.#add(path, before, -1);
    }
    if (counts !== undefined) {
      this.#add(path, counts, 1);
    }
    held.set(path, counts);
    this.#held.set(line, held);
  }

  drop(line: number): void {
    for (const [path, counts] of this.#held.get(line) ?? []) {
      if (counts !== undefined) {
        this.#add(path, counts, -1);
      }
    }
    this.#held.delete(line);
  }

  snapshot(): Totals {
    return [[...this.#totals[0]], [...this.#totals[1]]];
  }
}

const countsAt = (
  lookup: FactsLookup,
  path: string,
  oid: string | undefined,
): ReadonlyArray<number> | undefined => {
  const digest = oid === undefined ? undefined : lookup(oid, path);
  return digest === undefined ? undefined : countsOf(digest, path);
};

const lastCommitPerMonth = (
  commits: ReadonlyArray<ReplayedCommit>,
  firstMonth: number,
  lastMonth: number,
): ReadonlyArray<number> => {
  const newestIn = new Map<number, number>();
  commits.forEach(({ time }, index) => {
    const month = monthOf(time);
    if (time >= 0 && month >= firstMonth && month <= lastMonth) {
      newestIn.set(month, index);
    }
  });
  let last = -1;
  return Array.from({ length: lastMonth - firstMonth + 1 }, (_, offset) => {
    last = Math.max(last, newestIn.get(firstMonth + offset) ?? -1);
    return last;
  });
};

export const lastCommitDays = (
  commits: ReadonlyArray<ReplayedCommit>,
  firstMonth: number,
  lastMonth: number,
): ReadonlyArray<string> =>
  lastCommitPerMonth(commits, firstMonth, lastMonth).map((index) => {
    const time = commits[index]?.time;
    return time === undefined
      ? ""
      : new Date(time * 1000).toISOString().slice(0, 10);
  });

export const monthlyTotals = ({
  commits,
  lookup,
  firstMonth,
  lastMonth,
}: {
  readonly commits: ReadonlyArray<ReplayedCommit>;
  readonly lookup: FactsLookup;
  readonly firstMonth: number;
  readonly lastMonth: number;
}): ReadonlyArray<Totals> => {
  const lastIndexes = lastCommitPerMonth(commits, firstMonth, lastMonth);
  const monthsEndingAt = new Map<number, Array<number>>();
  lastIndexes.forEach((index, offset) => {
    monthsEndingAt.set(index, [...(monthsEndingAt.get(index) ?? []), offset]);
  });
  const tally = new Tally();
  const empty: Totals = [[...ZEROS], [...ZEROS]];
  const points: Array<Totals> = lastIndexes.map(() => empty);
  commits.forEach(({ changes, line = 0, absorbs = [] }, index) => {
    for (const absorbed of absorbs) {
      tally.drop(absorbed);
    }
    for (const { path, oid } of changes) {
      tally.set(line, path, countsAt(lookup, path, oid));
    }
    const offsets = monthsEndingAt.get(index);
    if (offsets !== undefined) {
      const snapshot = tally.snapshot();
      for (const offset of offsets) {
        points[offset] = snapshot;
      }
    }
  });
  points[points.length - 1] = tally.snapshot();
  return points;
};

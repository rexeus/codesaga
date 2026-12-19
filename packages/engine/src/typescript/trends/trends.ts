import { DateTime } from "effect";

import type { ClassifiedCommit } from "../../automation/classify.js";
import type { Trends } from "../../report/typescript-trends.js";
import type { HistoryFacts } from "../history-facts.js";
import { escapesByAutomation } from "./escapes-by-automation.js";
import { factsLookupOf } from "./facts-lookup.js";
import { MEASURES } from "./file-counts.js";
import { lastCommitDays, monthOf, monthlyTotals } from "./replay.js";
import type { Totals } from "./replay.js";
import { flagEventsOf } from "./tsconfig-events.js";

export type TrendsInput = {
  readonly window: ReadonlyArray<ClassifiedCommit>;
  readonly historyFacts: HistoryFacts;
  readonly scope: string;
  readonly now: DateTime.Utc;
};

const TEST_ONLY = new Set(["testCases", "focusedTests"]);

const monthLabel = (month: number): string =>
  `${Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, "0")}`;

const isUnder = (path: string, scope: string): boolean =>
  scope === "." || path === scope || path.startsWith(`${scope}/`);

const seriesOf = (points: ReadonlyArray<Totals>): Trends["series"] =>
  Object.fromEntries(
    (["production", "tests"] as const).flatMap((group, groupIndex) =>
      MEASURES.filter(
        (measure) => group === "tests" || !TEST_ONLY.has(measure),
      ).map((measure) => [
        `${group}.${measure}`,
        points.map(
          (point) => point[groupIndex]?.[MEASURES.indexOf(measure)] ?? 0,
        ),
      ]),
    ),
  );

const REPORTED_EVENTS = 20;

export type TrendsResult = {
  readonly trends: Trends;
  readonly allFlagEvents: ReadonlyArray<Trends["events"][number]>;
  readonly lastCommitDays: ReadonlyArray<string>;
};

export const trendsOf = (input: TrendsInput): TrendsResult | undefined => {
  const { historyFacts, scope } = input;
  const chain = historyFacts.firstParent.map((commit) => ({
    ...commit,
    changes: commit.changes.filter(({ path }) => isUnder(path, scope)),
  }));
  const lastMonth = monthOf(DateTime.toEpochMillis(input.now) / 1000);
  const dated = chain
    .map(({ time }) => time)
    .filter((time) => time >= 0 && monthOf(time) <= lastMonth);
  if (dated.length === 0) {
    return undefined;
  }
  const lookup = factsLookupOf(historyFacts);
  const firstMonth = monthOf(
    dated.reduce((first, time) => Math.min(first, time), Infinity),
  );
  const points = monthlyTotals({
    commits: chain,
    lookup,
    firstMonth,
    lastMonth,
  });
  const allFlagEvents = flagEventsOf({
    commits: chain,
    texts: historyFacts.configs,
  });
  return {
    trends: {
      months: points.map((_, index) => monthLabel(firstMonth + index)),
      series: seriesOf(points),
      events: allFlagEvents.slice(-REPORTED_EVENTS),
      escapesByAutomation: escapesByAutomation(input.window, lookup),
    },
    allFlagEvents,
    lastCommitDays: lastCommitDays(chain, firstMonth, lastMonth),
  };
};

import type { TimeRange } from "../analyze/analysis-window.js";
import type { ClassifiedCommit } from "../automation/classify.js";
import { groupBy } from "../collections/group-by.js";
import { countContributors } from "../contributors/count-contributors.js";
import { countCodeLines } from "../history/history.js";
import type { Report } from "../report/report.js";
import { monthOf, monthsOf, weekStartOf, weeksOf } from "./buckets.js";

type ActivityInput = {
  readonly commits: ReadonlyArray<ClassifiedCommit>;
  readonly window: TimeRange;
  readonly isCodePath: (path: string) => boolean;
};

export const activity = ({
  commits,
  window,
  isCodePath,
}: ActivityInput): Report["activity"] => {
  const byWeek = groupBy(commits, (commit) => weekStartOf(commit.time));
  const byMonth = groupBy(commits, (commit) => monthOf(commit.time));
  return {
    weeks: weeksOf(window).map((start) => {
      const inWeek = byWeek.get(start) ?? [];
      const { added, deleted } = countCodeLines(inWeek, isCodePath);
      return { start, commits: inWeek.length, added, deleted };
    }),
    months: monthsOf(window).map((month) => {
      const inMonth = byMonth.get(month) ?? [];
      return {
        month,
        commits: inMonth.length,
        contributors: countContributors(inMonth),
      };
    }),
  };
};

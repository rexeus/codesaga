import type { TimeRange } from "../analyze/analysis-window.js";
import { aiShareOf, totalsOf } from "../automation/automation.js";
import type { ClassifiedCommit } from "../automation/classify.js";
import { countContributors } from "../contributors/count-contributors.js";
import { countCodeLines } from "../history/history.js";
import { roundReported } from "../report/precision.js";
import type { Report } from "../report/report.js";

type Comparison = NonNullable<Report["comparison"]>;
type Figures = Comparison["current"];
type Change = Comparison["delta"]["commits"];

type ComparisonInput = {
  readonly current: ReadonlyArray<ClassifiedCommit>;
  readonly previous: {
    readonly window: TimeRange;
    readonly partial: boolean;
    readonly commits: ReadonlyArray<ClassifiedCommit>;
  };
  readonly isCodePath: (path: string) => boolean;
};

const figuresOf = (
  commits: ReadonlyArray<ClassifiedCommit>,
  isCodePath: (path: string) => boolean,
): Figures => {
  const automation = totalsOf(commits);
  return {
    commits: commits.length,
    activeContributors: countContributors(commits),
    ...countCodeLines(commits, isCodePath),
    automation,
    aiShare: roundReported(aiShareOf(automation)),
  };
};

const changeOf = (current: number, previous: number): Change => ({
  change: current - previous,
  ratio: previous === 0 ? null : roundReported((current - previous) / previous),
});

export const comparison = ({
  current,
  previous,
  isCodePath,
}: ComparisonInput): Comparison => {
  const now = figuresOf(current, isCodePath);
  const before = figuresOf(previous.commits, isCodePath);
  return {
    previous: { ...previous.window, partial: previous.partial, ...before },
    current: now,
    delta: {
      commits: changeOf(now.commits, before.commits),
      activeContributors: changeOf(
        now.activeContributors,
        before.activeContributors,
      ),
      added: changeOf(now.added, before.added),
      deleted: changeOf(now.deleted, before.deleted),
      aiShare:
        now.commits === 0 || before.commits === 0
          ? null
          : roundReported(
              aiShareOf(now.automation) - aiShareOf(before.automation),
            ),
    },
  };
};

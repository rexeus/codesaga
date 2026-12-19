import type { DateTime } from "effect";

import { isContributorCommit } from "../automation/classify.js";
import type { ClassifiedCommit } from "../automation/classify.js";
import { groupBy } from "../collections/group-by.js";
import {
  ACTIVE_CONTRIBUTOR_DAYS,
  isActiveWithin,
} from "../contributors/activeness.js";
import { countContributors } from "../contributors/count-contributors.js";
import type { Report } from "../report/report.js";
import type { InventoryFile } from "../universe/inventory.js";
import { languageBreakdown } from "../universe/languages.js";

type OverviewInput = {
  readonly commits: ReadonlyArray<ClassifiedCommit>;
  readonly history: ReadonlyArray<ClassifiedCommit>;
  readonly universe: ReadonlyArray<Pick<InventoryFile, "path" | "loc">>;
  readonly now: DateTime.Utc;
};

const sumOfLoc = (files: OverviewInput["universe"]): number =>
  files.reduce((sum, file) => sum + file.loc, 0);

const lastCommitTimes = (
  commits: ReadonlyArray<ClassifiedCommit>,
): ReadonlyArray<number> =>
  [
    ...groupBy(
      commits.filter((commit) => isContributorCommit(commit)),
      (commit) => commit.author.email,
    ).values(),
  ].map((own) => own.reduce((last, { time }) => Math.max(last, time), 0));

export const overview = ({
  commits,
  history,
  universe,
  now,
}: OverviewInput): Report["overview"] => {
  const lastTimes = lastCommitTimes(commits);
  const activeWithin = (days: number) =>
    lastTimes.filter((time) => isActiveWithin(time, now, days)).length;
  return {
    commits: commits.length,
    contributors: {
      total: lastTimes.length,
      active30: activeWithin(30),
      active90: activeWithin(ACTIVE_CONTRIBUTOR_DAYS),
      active365: activeWithin(365),
      allTime: countContributors(history),
    },
    files: universe.length,
    loc: sumOfLoc(universe),
    languages: languageBreakdown(universe),
  };
};

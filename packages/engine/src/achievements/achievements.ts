import type { DateTime } from "effect";

import type { ClassifiedCommit } from "../automation/classify.js";
import type { Achievement } from "../report/achievements.js";
import type { CodeStats } from "../report/code-stats.js";
import { polyglot, springCleaning, unbroken } from "./code-milestones.js";
import { community, firstCommits, marathon } from "./count-milestones.js";
import { historyFacts } from "./history-facts.js";
import { busProof, freshBlood, testCulture } from "./state-achievements.js";

export type AchievementFacts = {
  readonly commits: ReadonlyArray<ClassifiedCommit>;
  readonly now: DateTime.Utc;
  readonly shallow: boolean;
  readonly isCodePath: (path: string) => boolean;
  readonly stats: Pick<CodeStats, "files" | "tests" | "languages">;
  readonly truckFactor: number;
};

export const achievements = ({
  commits,
  now,
  shallow,
  isCodePath,
  stats,
  truckFactor,
}: AchievementFacts): ReadonlyArray<Achievement> => {
  const history = historyFacts(commits, isCodePath);
  const languages = stats.languages.map(({ name, lines }) => ({ name, lines }));
  return [
    firstCommits(history, shallow),
    marathon(history, shallow),
    community(history, shallow),
    busProof(truckFactor, shallow),
    polyglot(history, languages, shallow),
    testCulture(stats),
    unbroken(history, shallow),
    springCleaning(history, shallow),
    freshBlood(history.contributorStarts, now, shallow),
  ];
};

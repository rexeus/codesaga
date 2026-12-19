import { localDayOf } from "../activity/buckets.js";
import { dayRuns } from "../activity/day-runs.js";
import { isContributorCommit } from "../automation/classify.js";
import type { ClassifiedCommit } from "../automation/classify.js";
import { countCodeLines } from "../history/history.js";
import { firstPolyglotTime } from "./polyglot-history.js";
import { ACHIEVEMENT_THRESHOLDS } from "./thresholds.js";

const { unbrokenDays, springCleaningNetLines } = ACHIEVEMENT_THRESHOLDS;

type Cleanup = {
  readonly removed: number;
  readonly subject: string;
  readonly firstPassTime: number | undefined;
};

export type HistoryFacts = {
  readonly commitTimes: ReadonlyArray<number>;
  readonly contributorStarts: ReadonlyArray<number>;
  readonly longestStreak: number;
  readonly streakCompletedDay: number | undefined;
  readonly cleanup: Cleanup;
  readonly polyglotTime: number | undefined;
};

const contributorStartsOf = (
  commits: ReadonlyArray<ClassifiedCommit>,
): ReadonlyArray<number> => {
  const firstByEmail = new Map<string, number>();
  for (const commit of commits) {
    if (isContributorCommit(commit)) {
      const { email } = commit.author;
      firstByEmail.set(
        email,
        Math.min(firstByEmail.get(email) ?? Infinity, commit.time),
      );
    }
  }
  return [...firstByEmail.values()].toSorted((a, b) => a - b);
};

const cleanupOf = (
  commits: ReadonlyArray<ClassifiedCommit>,
  isCodePath: (path: string) => boolean,
): Cleanup => {
  let biggest = { removed: 0, subject: "" };
  let firstPassTime: number | undefined;
  for (const commit of commits) {
    const { added, deleted } = countCodeLines([commit], isCodePath);
    const removed = deleted - added;
    if (removed > biggest.removed) {
      biggest = { removed, subject: commit.subject };
    }
    if (
      removed >= springCleaningNetLines &&
      (firstPassTime === undefined || commit.time < firstPassTime)
    ) {
      firstPassTime = commit.time;
    }
  }
  return { ...biggest, firstPassTime };
};

export const historyFacts = (
  commits: ReadonlyArray<ClassifiedCommit>,
  isCodePath: (path: string) => boolean,
): HistoryFacts => {
  const runs = dayRuns(
    commits
      .filter((commit) => isContributorCommit(commit))
      .map(({ time, offsetMinutes }) => localDayOf(time, offsetMinutes)),
  );
  const completed = runs.find(({ length }) => length >= unbrokenDays);
  return {
    commitTimes: commits.map(({ time }) => time).toSorted((a, b) => a - b),
    contributorStarts: contributorStartsOf(commits),
    longestStreak: runs.reduce((best, { length }) => Math.max(best, length), 0),
    streakCompletedDay:
      completed === undefined ? undefined : completed.start + unbrokenDays - 1,
    cleanup: cleanupOf(commits, isCodePath),
    polyglotTime: firstPolyglotTime(commits, isCodePath),
  };
};

import { isContributorCommit } from "../automation/classify.js";
import type { ClassifiedCommit } from "../automation/classify.js";

export const countContributors = (
  commits: ReadonlyArray<ClassifiedCommit>,
): number =>
  new Set(
    commits
      .filter((commit) => isContributorCommit(commit))
      .map((commit) => commit.author.email),
  ).size;

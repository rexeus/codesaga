import { Order } from "effect";
import type { DateTime } from "effect";

import { localDayOf } from "../activity/buckets.js";
import { isoOfEpochSeconds } from "../analyze/analysis-window.js";
import { isContributorCommit } from "../automation/classify.js";
import type { ClassifiedCommit } from "../automation/classify.js";
import type { ContributorBadgeFacts } from "../badges/contributor-badge-facts.js";
import { contributorBadges } from "../badges/contributor-badges.js";
import { groupBy } from "../collections/group-by.js";
import { countCodeLines } from "../history/history.js";
import { contributionsByFile } from "../knowledge/contributions.js";
import type { Report } from "../report/report.js";
import { ACTIVE_DAYS, isActiveWithin } from "./activeness.js";
import { topAreas } from "./areas.js";
import { contributorStatus } from "./status.js";
import { weeklyCommits } from "./weekly.js";

type ContributorsInput = {
  readonly commits: ReadonlyArray<ClassifiedCommit>;
  readonly history: ReadonlyArray<ClassifiedCommit>;
  readonly scope: string;
  readonly now: DateTime.Utc;
  readonly isCodePath: (path: string) => boolean;
  readonly universePaths: ReadonlyArray<string>;
  readonly shallow: boolean;
  readonly territories?: ContributorBadgeFacts["territories"];
  readonly factsLookup?: ContributorBadgeFacts["factsLookup"] | undefined;
};

type Contributor = Report["contributors"][number];

const byEmail = (
  commits: ReadonlyArray<ClassifiedCommit>,
): ReadonlyMap<string, ReadonlyArray<ClassifiedCommit>> =>
  groupBy(
    commits.filter((commit) => isContributorCommit(commit)),
    (commit) => commit.author.email,
  );

const byCommitsThenName = Order.combine(
  Order.flip(Order.mapInput(Order.Number, (c: Contributor) => c.commits)),
  Order.mapInput(Order.String, (c: Contributor) => c.name),
);

const createdFilesByEmail = (
  history: ReadonlyArray<ClassifiedCommit>,
  universePaths: ReadonlyArray<string>,
): ReadonlyMap<string, number> => {
  const created = new Map<string, number>();
  for (const contributions of contributionsByFile(
    history,
    new Set(universePaths),
  ).values()) {
    const founder = contributions.find(({ firstAuthor }) => firstAuthor);
    if (founder !== undefined) {
      created.set(founder.email, (created.get(founder.email) ?? 0) + 1);
    }
  }
  return created;
};

type Context = Omit<ContributorsInput, "commits" | "history" | "shallow"> & {
  readonly created: ReadonlyMap<string, number>;
  readonly historyContributors: number;
  readonly historyHasOtherOffsets: boolean;
  readonly repositoryStart: number | undefined;
};

const contributorOf = (
  commits: ReadonlyArray<ClassifiedCommit>,
  ownHistory: ReadonlyArray<ClassifiedCommit>,
  {
    scope,
    now,
    isCodePath,
    universePaths,
    territories,
    factsLookup,
    created,
    historyContributors,
    historyHasOtherOffsets,
    repositoryStart,
  }: Context,
): Contributor => {
  const times = commits.map((commit) => commit.time);
  const lastTime = times.reduce((a, b) => Math.max(a, b));
  const email = commits[0]?.author.email ?? "";
  return {
    name: commits[0]?.author.name ?? "",
    email,
    commits: commits.length,
    agentAssistedCommits: commits.filter(
      (commit) => commit.class === "agent-assisted",
    ).length,
    activeDays: new Set(
      commits.map((commit) => localDayOf(commit.time, commit.offsetMinutes)),
    ).size,
    ...countCodeLines(commits, isCodePath),
    firstCommitAt: isoOfEpochSeconds(times.reduce((a, b) => Math.min(a, b))),
    lastCommitAt: isoOfEpochSeconds(lastTime),
    active: isActiveWithin(lastTime, now, ACTIVE_DAYS),
    areas: topAreas(commits, scope),
    weekly: weeklyCommits(times, now),
    status: contributorStatus(
      ownHistory.reduce((first, { time }) => Math.min(first, time), Infinity),
      lastTime,
      repositoryStart,
      now,
    ),
    badges: contributorBadges(email, {
      commits: ownHistory,
      now,
      repositoryStart,
      historyContributors,
      historyHasOtherOffsets,
      isCodePath,
      founded: {
        files: created.get(email) ?? 0,
        ofFiles: universePaths.length,
      },
      ...(territories === undefined ? {} : { territories }),
      ...(factsLookup === undefined ? {} : { factsLookup }),
    }),
  };
};

export const contributors = ({
  commits,
  history,
  shallow,
  ...input
}: ContributorsInput): Report["contributors"] => {
  const everyone = byEmail(history);
  const context = {
    ...input,
    created: createdFilesByEmail(history, input.universePaths),
    historyContributors: everyone.size,
    historyHasOtherOffsets: history.some(
      ({ class: commitClass, offsetMinutes }) =>
        commitClass === "human" && offsetMinutes !== 0,
    ),
    repositoryStart: shallow
      ? undefined
      : [...everyone.values()]
          .flat()
          .reduce((first, { time }) => Math.min(first, time), Infinity),
  };
  return [...byEmail(commits)]
    .map(([email, own]) =>
      contributorOf(own, everyone.get(email) ?? own, context),
    )
    .toSorted(byCommitsThenName);
};

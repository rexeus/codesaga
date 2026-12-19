import type { DateTime } from "effect";

import { isContributorCommit } from "../automation/classify.js";
import type { ClassifiedCommit } from "../automation/classify.js";
import { isActiveWithin } from "../contributors/activeness.js";
import type { Human } from "../knowledge/contributions.js";
import { isActive } from "../knowledge/model.js";
import type { KnowledgeModel } from "../knowledge/model.js";
import type {
  MeasuredTerritory,
  TerritoryWithFiles,
} from "../knowledge/territories.js";
import type { CodeStats } from "../report/code-stats.js";
import { codeFactsOf, siblingFactsOf } from "./code-facts.js";
import type { TerritoryBadgeInput } from "./territory-badge-facts.js";
import { TERRITORY_BADGE_THRESHOLDS } from "./territory-badge-thresholds.js";

const { inFocusDays } = TERRITORY_BADGE_THRESHOLDS;

export type TerritoryHistory = {
  readonly commits: ReadonlyArray<ClassifiedCommit>;
  readonly now: DateTime.Utc;
  readonly fileFirstCommits: ReadonlyMap<string, number>;
  readonly startTime: number | undefined;
  readonly firstCommits: TerritoryBadgeInput["firstCommits"];
};

export const territoryHistoryOf = (
  commits: ReadonlyArray<ClassifiedCommit>,
  now: DateTime.Utc,
  shallow: boolean,
): TerritoryHistory => {
  const fileFirstCommits = new Map<string, number>();
  const firstByPerson = new Map<
    string,
    { readonly time: number; readonly paths: ReadonlyArray<string> }
  >();
  for (const commit of commits) {
    for (const { path, previousLife } of commit.changes) {
      if (previousLife !== true) {
        fileFirstCommits.set(
          path,
          Math.min(fileFirstCommits.get(path) ?? Infinity, commit.time),
        );
      }
    }
    const before = firstByPerson.get(commit.author.email);
    if (
      isContributorCommit(commit) &&
      (before === undefined || commit.time <= before.time)
    ) {
      firstByPerson.set(commit.author.email, {
        time: commit.time,
        paths: commit.changes.map(({ path }) => path),
      });
    }
  }
  const start = commits.reduce(
    (first, { time }) => Math.min(first, time),
    Infinity,
  );
  return {
    commits,
    now,
    fileFirstCommits,
    startTime: shallow ? undefined : start,
    firstCommits: shallow
      ? []
      : [...firstByPerson.values()].filter(({ time }) => time > start),
  };
};

type TerritoryFacts = {
  lastChangeTime: number | undefined;
  recentCommits: number;
  readonly personFirst: Map<string, number>;
};

const territoryFactsOf = (
  tree: ReadonlyArray<TerritoryWithFiles>,
  { commits, now }: TerritoryHistory,
): ReadonlyMap<TerritoryWithFiles, TerritoryFacts> => {
  const facts = new Map<TerritoryWithFiles, TerritoryFacts>();
  const factsOfPath = new Map<string, Array<TerritoryFacts>>();
  const visit = (territory: TerritoryWithFiles): void => {
    const own: TerritoryFacts = {
      lastChangeTime: undefined,
      recentCommits: 0,
      personFirst: new Map(),
    };
    facts.set(territory, own);
    for (const path of territory.paths) {
      factsOfPath.set(path, [...(factsOfPath.get(path) ?? []), own]);
    }
    for (const child of territory.territories) {
      visit(child);
    }
  };
  for (const territory of tree) {
    visit(territory);
  }
  for (const commit of commits) {
    const touched = new Set(
      commit.changes.flatMap(({ path }) => factsOfPath.get(path) ?? []),
    );
    for (const territory of touched) {
      territory.lastChangeTime = Math.max(
        territory.lastChangeTime ?? 0,
        commit.time,
      );
      if (isContributorCommit(commit)) {
        territory.recentCommits += isActiveWithin(commit.time, now, inFocusDays)
          ? 1
          : 0;
        const { email } = commit.author;
        territory.personFirst.set(
          email,
          Math.min(territory.personFirst.get(email) ?? Infinity, commit.time),
        );
      }
    }
  }
  return facts;
};

const expertsOf = (
  territory: TerritoryWithFiles,
  model: KnowledgeModel,
  personFirst: ReadonlyMap<string, number>,
): TerritoryBadgeInput["experts"] => {
  const tallies = new Map<
    string,
    { human: Human; files: number; soleFiles: number }
  >();
  for (const path of territory.paths) {
    const experts = model.experts.get(path) ?? [];
    for (const human of experts) {
      const before = tallies.get(human.email);
      tallies.set(human.email, {
        human,
        files: (before?.files ?? 0) + 1,
        soleFiles: (before?.soleFiles ?? 0) + (experts.length === 1 ? 1 : 0),
      });
    }
  }
  return [...tallies.values()]
    .toSorted(
      (a, b) => b.files - a.files || a.human.email.localeCompare(b.human.email),
    )
    .map(({ human, files, soleFiles }) => ({
      files,
      soleFiles,
      firstTime: personFirst.get(human.email) ?? human.lastTime,
      lastTime: human.lastTime,
    }));
};

export const territoryBadgeInputs = (
  tree: ReadonlyArray<MeasuredTerritory>,
  history: TerritoryHistory,
  model: KnowledgeModel,
  repositoryStats: CodeStats,
): ReadonlyMap<MeasuredTerritory, TerritoryBadgeInput> => {
  const facts = territoryFactsOf(tree, history);
  const repository = codeFactsOf(repositoryStats);
  const inputs = new Map<MeasuredTerritory, TerritoryBadgeInput>();
  const visit = (siblings: ReadonlyArray<MeasuredTerritory>): void => {
    const siblingFacts = siblingFactsOf(siblings);
    for (const territory of siblings) {
      const own = facts.get(territory);
      const peers = siblings.flatMap((peer) =>
        peer === territory || peer.kind === "other"
          ? []
          : [facts.get(peer)?.recentCommits ?? 0],
      );
      inputs.set(territory, {
        kind: territory.kind,
        path: territory.path,
        paths: territory.paths,
        truckFactor: territory.truckFactor,
        island: territory.island,
        orphaned: territory.orphaned,
        experts: expertsOf(territory, model, own?.personFirst ?? new Map()),
        code: codeFactsOf(territory.stats),
        repository,
        siblings: siblingFacts,
        fileFirstCommits: territory.paths.flatMap(
          (path) => history.fileFirstCommits.get(path) ?? [],
        ),
        lastChangeTime: own?.lastChangeTime,
        recentCommits: own?.recentCommits ?? 0,
        peerRecentCommits: peers.reduce(
          (most, count) => Math.max(most, count),
          0,
        ),
        startTime: history.startTime,
        firstCommits: history.firstCommits,
      });
      visit(territory.territories);
    }
  };
  visit(tree);
  return inputs;
};

export const storyTerritoryOf = (
  territory: TerritoryWithFiles,
  model: KnowledgeModel,
  lastChangeTime: number | undefined,
) => {
  const active = new Set<string>();
  let withoutActiveExpert = 0;
  for (const path of territory.paths) {
    const activeHere = (model.experts.get(path) ?? []).filter((human) =>
      isActive(human, model),
    );
    withoutActiveExpert += activeHere.length === 0 ? 1 : 0;
    for (const { email } of activeHere) {
      active.add(email);
    }
  }
  return {
    path: territory.path,
    kind: territory.kind,
    paths: territory.paths,
    orphaned: territory.orphaned,
    withoutActiveExpert,
    activeExperts: [...active],
    lastChangeTime,
  };
};

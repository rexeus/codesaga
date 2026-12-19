import { achievements } from "../achievements/achievements.js";
import { activity } from "../activity/activity.js";
import { punchcard } from "../activity/punchcard.js";
import { automation } from "../automation/automation.js";
import { comparison } from "../compare/comparison.js";
import { contributors } from "../contributors/contributors.js";
import { knowledge } from "../knowledge/knowledge.js";
import { overview } from "../overview/overview.js";
import type { Report } from "../report/report.js";
import { universeStats } from "../stats/universe-stats.js";
import { stories } from "../stories/stories.js";
import type { StoryFacts } from "../stories/stories.js";
import type { TypeScriptAnalysis } from "../typescript/deep-dive.js";
import { prepareAnalysis } from "./prepare.js";
import type { Analysis } from "./prepare.js";
import type { ReportFacts } from "./report-facts.js";
import { THRESHOLDS } from "./report-thresholds.js";
import {
  deepDivesOf,
  historyLookupOf,
  typescriptOf,
} from "./typescript-analysis.js";

const storiesOf = (
  { now, isCodePath, repository }: ReportFacts,
  commits: Analysis["scoped"],
  sections: Pick<StoryFacts, "territories" | "typescript" | "trends"> & {
    readonly knowledge: Report["knowledge"];
  },
): Report["stories"] =>
  stories({
    commits,
    now,
    shallow: repository.shallow,
    isCodePath,
    ...sections,
  });

const achievementsOf = (
  { now, isCodePath, repository }: ReportFacts,
  commits: Analysis["scoped"],
  stats: Report["stats"],
  knowledgeSection: Report["knowledge"],
): Report["achievements"] =>
  achievements({
    commits,
    now,
    shallow: repository.shallow,
    isCodePath,
    stats,
    truckFactor: knowledgeSection.truckFactor.value,
  });

const comparisonField = (
  { isCodePath }: ReportFacts,
  current: Analysis["commits"],
  previous: Analysis["previous"],
): Pick<Report, "comparison"> =>
  previous === undefined
    ? {}
    : { comparison: comparison({ current, previous, isCodePath }) };

const statsOf = (
  { universe, isCodePath }: ReportFacts,
  history: Analysis["scoped"],
  window: Analysis["commits"],
) => universeStats({ universe, history, window, isCodePath });

const knowledgeOf = (
  facts: ReportFacts,
  scoped: Analysis["scoped"],
  headTime: number,
  measured: {
    readonly stats: ReturnType<typeof statsOf>;
    readonly typescript: TypeScriptAnalysis | undefined;
  },
) =>
  knowledge({
    typescriptOf: measured.typescript?.forPaths,
    importsAt: measured.typescript?.imports?.at,
    commits: scoped,
    universe: facts.universe,
    stats: measured.stats,
    scope: facts.repository.scope,
    packageRoots: facts.packageRoots,
    detail: facts.detail,
    shallow: facts.repository.shallow,
    headTime,
    now: facts.now,
    blame: facts.blame,
    signatures: facts.signatures,
  });

const peopleOf = (
  facts: ReportFacts,
  { commits, scoped }: Pick<Analysis, "commits" | "scoped">,
  territories: Parameters<typeof contributors>[0]["territories"],
) =>
  contributors({
    commits,
    history: scoped,
    scope: facts.repository.scope,
    now: facts.now,
    shallow: facts.repository.shallow,
    isCodePath: facts.isCodePath,
    universePaths: facts.universe.map(({ path }) => path),
    territories,
    factsLookup: historyLookupOf(facts),
  });

const optionalSections = (
  facts: ReportFacts,
  current: Analysis["commits"],
  previous: Analysis["previous"],
  deepDives: Pick<Report, "deepDives">,
): Pick<Report, "comparison" | "deepDives"> => ({
  ...comparisonField(facts, current, previous),
  ...deepDives,
});

export const buildReport = (facts: ReportFacts): Report => {
  const {
    scoped,
    commits,
    window,
    previous,
    headTime,
    firstCommitAt,
    lastCommitAt,
  } = prepareAnalysis(facts);
  const stats = statsOf(facts, scoped, commits);
  const typescript = typescriptOf(facts, stats.revisions, { commits });
  const {
    section: knowledgeSection,
    recommendedTerritories,
    imports,
  } = knowledgeOf(facts, scoped, headTime, { stats, typescript });
  const people = peopleOf(facts, { commits, scoped }, recommendedTerritories);
  const deepDives = deepDivesOf(typescript, imports);
  return {
    schemaVersion: 1,
    tool: { name: "codesaga", version: facts.toolVersion },
    generatedAt: window.until,
    repository: { ...facts.repository, firstCommitAt, lastCommitAt },
    window: { ...window, commits: commits.length },
    thresholds: THRESHOLDS,
    totals: {
      contributors: people.length,
      directories: knowledgeSection.directories.length,
    },
    overview: overview({
      commits,
      history: scoped,
      universe: facts.universe,
      now: facts.now,
    }),
    activity: activity({ commits, window, isCodePath: facts.isCodePath }),
    punchcard: punchcard(commits),
    contributors: people,
    automation: automation({ commits, window }),
    knowledge: knowledgeSection,
    stats: stats.repository,
    stories: storiesOf(facts, scoped, {
      knowledge: knowledgeSection,
      territories: recommendedTerritories,
      typescript: deepDives.deepDives?.typescript,
      trends: typescript?.history,
    }),
    achievements: achievementsOf(
      facts,
      scoped,
      stats.repository,
      knowledgeSection,
    ),
    ...optionalSections(facts, commits, previous, deepDives),
  };
};

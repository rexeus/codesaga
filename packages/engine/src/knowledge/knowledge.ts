import { isoOfEpochSeconds } from "../analyze/analysis-window.js";
import {
  territoryBadgeInputs,
  territoryHistoryOf,
  storyTerritoryOf,
} from "../badges/territory-badge-inputs.js";
import { territoryBadges } from "../badges/territory-badges.js";
import { lineOwnersField } from "../blame/line-owners.js";
import { isActiveWithin } from "../contributors/activeness.js";
import { countContributors } from "../contributors/count-contributors.js";
import type { Territory } from "../report/knowledge-report.js";
import type { Report } from "../report/report.js";
import { MIN_DIRECTORY_FILES, directoryKnowledge } from "./directories.js";
import { EXPERT_RATIO } from "./doe.js";
import { ISLAND_SHARE, ORPHANED_SHARE, describeFileSet } from "./file-set.js";
import { knowledgeModel } from "./model.js";
import type {
  KnowledgeInput,
  KnowledgeModel,
  TerritoryInput,
} from "./model.js";
import {
  TERRITORIES_PER_CONTRIBUTOR,
  MAX_TARGET_TERRITORIES,
  MIN_TARGET_TERRITORIES,
  RECOMMENDATION_ACTIVE_DAYS,
  recommendDetail,
} from "./recommended-detail.js";
import {
  measureTerritories,
  territoriesAtDetail,
  territoryTree,
} from "./territories.js";
import type { MeasuredTerritory, TerritoryTree } from "./territories.js";
import { MAX_DETAIL } from "./territory-partition.js";
import {
  BIG_FILES_SHARE,
  BIG_MAX_FILES,
  BIG_MIN_FILES,
  BIG_SHARE,
  MAIN_EXPERT_SHARE,
  TERRITORY_MIN_FILES,
} from "./territory-tree.js";

export const KNOWLEDGE_THRESHOLDS = {
  expertRatio: EXPERT_RATIO,
  minDirectoryFiles: MIN_DIRECTORY_FILES,
  islandShare: ISLAND_SHARE,
  orphanedShare: ORPHANED_SHARE,
};

export const TERRITORY_THRESHOLDS = {
  minFiles: TERRITORY_MIN_FILES,
  maxDetail: MAX_DETAIL,
  bigShare: BIG_SHARE,
  bigFilesShare: BIG_FILES_SHARE,
  bigMinFiles: BIG_MIN_FILES,
  bigMaxFiles: BIG_MAX_FILES,
  mainExpertShare: MAIN_EXPERT_SHARE,
  recommendationActiveDays: RECOMMENDATION_ACTIVE_DAYS,
  territoriesPerContributor: TERRITORIES_PER_CONTRIBUTOR,
  minTargetTerritories: MIN_TARGET_TERRITORIES,
  maxTargetTerritories: MAX_TARGET_TERRITORIES,
};

type KnowledgeFacts = KnowledgeInput &
  TerritoryInput & {
    readonly scope: string;
    readonly packageRoots: ReadonlyArray<string>;
    readonly shallow: boolean;
    readonly detail?: number | undefined;
    readonly typescriptOf?:
      | ((paths: ReadonlyArray<string>) => Territory["typescript"])
      | undefined;
  };

const startDetail = (
  requested: number | undefined,
  recommended: number,
): number =>
  requested !== undefined && Number.isFinite(requested) && requested >= 1
    ? Math.floor(requested)
    : recommended;

type ImportStructure = ReturnType<NonNullable<TerritoryInput["importsAt"]>>;

type TerritoriesResult = {
  readonly section: NonNullable<Report["knowledge"]["territories"]>;
  readonly imports: ImportStructure["section"] | undefined;
  readonly recommended: ReadonlyArray<ReturnType<typeof storyTerritoryOf>>;
};

const recommendationFor = (facts: KnowledgeFacts, tree: TerritoryTree) =>
  recommendDetail({
    details: Array.from({ length: tree.maxDetail }, (_, index) => ({
      detail: index + 1,
      viableTerritories: territoriesAtDetail(
        tree.territories,
        index + 1,
      ).filter(({ kind }) => kind !== "other").length,
    })),
    expertiseDetail: tree.expertiseDetail,
    activeContributors: countContributors(
      facts.commits.filter(({ time }) =>
        isActiveWithin(time, facts.now, RECOMMENDATION_ACTIVE_DAYS),
      ),
    ),
    historyContributors: countContributors(facts.commits),
  });

type BadgeInputs = ReturnType<typeof territoryBadgeInputs>;

const reportedTerritory = (
  source: MeasuredTerritory,
  inputs: BadgeInputs,
  facts: KnowledgeFacts,
): Territory => {
  const { paths, territories, ...territory } = source;
  const input = inputs.get(source);
  const typescript = facts.typescriptOf?.(paths);
  return {
    ...territory,
    lastChangedAt: isoOfEpochSeconds(input?.lastChangeTime ?? facts.headTime),
    stats: source.stats,
    ...(typescript === undefined ? {} : { typescript }),
    badges:
      input === undefined
        ? []
        : territoryBadges({ ...input, typescript }, facts.now),
    territories: territories.map((child) =>
      reportedTerritory(child, inputs, facts),
    ),
  };
};

const territoriesSection = (
  facts: KnowledgeFacts,
  model: KnowledgeModel,
): TerritoriesResult => {
  const tree = territoryTree({
    paths: facts.universe.map(({ path }) => path),
    packageRoots: facts.packageRoots,
    scope: facts.scope,
    model,
  });
  const { detail: recommendedDetail, reason } = recommendationFor(facts, tree);
  const history = territoryHistoryOf(facts.commits, facts.now, facts.shallow);
  const territories = measureTerritories(
    tree.territories,
    facts.stats.forPaths,
  );
  const inputs = territoryBadgeInputs(
    territories,
    history,
    model,
    facts.stats.repository,
  );
  const detail = Math.min(
    startDetail(facts.detail, recommendedDetail),
    tree.maxDetail,
  );
  const imports = facts.importsAt?.(
    territoriesAtDetail(territories, detail),
    detail,
  );
  const shown: KnowledgeFacts = {
    ...facts,
    typescriptOf: imports
      ? (paths) => imports.annotate(facts.typescriptOf?.(paths), paths)
      : facts.typescriptOf,
  };
  return {
    imports: imports?.section,
    section: {
      detail,
      recommendedDetail,
      maxDetail: tree.maxDetail,
      reason,
      totalTerritories: tree.territories.length,
      territories: territories.map((territory) =>
        reportedTerritory(territory, inputs, shown),
      ),
    },
    recommended: territoriesAtDetail(territories, recommendedDetail).map(
      (territory) =>
        storyTerritoryOf(
          territory,
          model,
          inputs.get(territory)?.lastChangeTime,
        ),
    ),
  };
};

type KnowledgeResult = {
  readonly section: Report["knowledge"];
  readonly recommendedTerritories: TerritoriesResult["recommended"];
  readonly imports: TerritoriesResult["imports"];
};

export const knowledge = (facts: KnowledgeFacts): KnowledgeResult => {
  const model = knowledgeModel(facts);
  const paths = facts.universe.map(({ path }) => path);
  const repository = describeFileSet(paths, model);
  const territories = territoriesSection(facts, model);
  return {
    section: {
      files: repository.files,
      withoutExpert: repository.withoutExpert,
      withoutActiveExpert: repository.withoutActiveExpert,
      truckFactor: {
        value: repository.truckFactor.length,
        people: repository.truckFactor,
      },
      directories: directoryKnowledge(paths, facts.scope, model),
      territories: territories.section,
      ...lineOwnersField(repository.lineOwners),
    },
    recommendedTerritories: territories.recommended,
    imports: territories.imports,
  };
};

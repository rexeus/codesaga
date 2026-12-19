import type { DateTime } from "effect";

import { isoOfEpochSeconds } from "../analyze/analysis-window.js";
import type { ClassifiedCommit } from "../automation/classify.js";
import { SIGNATURES } from "../automation/signatures.js";
import type { Signature } from "../automation/signatures.js";
import type { Ownership } from "../blame/line-owners.js";
import type { Blame } from "../blame/read-blame.js";
import { ACTIVE_DAYS, isActiveWithin } from "../contributors/activeness.js";
import type { Report } from "../report/report.js";
import type { UniverseStats } from "../stats/universe-stats.js";
import type { ImportStructure } from "../typescript/imports/imports-analysis.js";
import type { VisibleTerritory } from "../typescript/imports/territory-assignment.js";
import type { InventoryFile } from "../universe/inventory.js";
import { contributionsByFile, humansOf } from "./contributions.js";
import type { Human } from "./contributions.js";
import { expertsOf } from "./experts.js";

export type KnowledgeModel = {
  readonly now: DateTime.Utc;
  readonly experts: ReadonlyMap<string, ReadonlyArray<Human>>;
  readonly ownership: Ownership | undefined;
};

export type Person = Report["knowledge"]["truckFactor"]["people"][number];

export type KnowledgeInput = {
  readonly commits: ReadonlyArray<ClassifiedCommit>;
  readonly universe: ReadonlyArray<Pick<InventoryFile, "path" | "loc">>;

  readonly headTime: number;
  readonly now: DateTime.Utc;
  readonly blame?: Blame | undefined;
  readonly signatures?: ReadonlyArray<Signature> | undefined;
};

export type TerritoryInput = {
  readonly stats: UniverseStats;
  readonly importsAt?:
    | ((
        territories: ReadonlyArray<VisibleTerritory>,
        detail: number,
      ) => ImportStructure)
    | undefined;
};

export const knowledgeModel = ({
  commits,
  universe,
  headTime,
  now,
  blame,
  signatures = SIGNATURES,
}: KnowledgeInput): KnowledgeModel => {
  const humans = humansOf(commits);
  const contributions = contributionsByFile(
    commits,
    new Set(universe.map(({ path }) => path)),
  );
  return {
    now,
    ownership:
      blame === undefined
        ? undefined
        : {
            ...blame,
            signatures,
            identities: new Map(
              commits.map(({ author }) => [author.email, author]),
            ),
          },
    experts: new Map(
      universe.map(({ path, loc }) => [
        path,
        expertsOf(contributions.get(path) ?? [], {
          size: loc,
          headTime,
        }).flatMap((email) => humans.get(email) ?? []),
      ]),
    ),
  };
};

export const isActive = (human: Human, model: KnowledgeModel): boolean =>
  isActiveWithin(human.lastTime, model.now, ACTIVE_DAYS);

export const personOf = (human: Human, model: KnowledgeModel): Person => ({
  name: human.name,
  email: human.email,
  active: isActive(human, model),
  lastCommitAt: isoOfEpochSeconds(human.lastTime),
});

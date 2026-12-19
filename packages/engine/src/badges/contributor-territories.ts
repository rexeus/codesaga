import type { ClassifiedCommit } from "../automation/classify.js";
import type { ContributorBadgeTerritory } from "./contributor-badge-facts.js";

export type TerritoryActivity = {
  readonly perTerritory: ReadonlyMap<ContributorBadgeTerritory, number>;
  readonly inTerritories: number;
};

export const namedTerritories = (
  territories: ReadonlyArray<ContributorBadgeTerritory>,
): ReadonlyArray<ContributorBadgeTerritory> =>
  territories.filter(({ kind }) => kind !== "other");

export const territoryActivity = (
  commits: ReadonlyArray<ClassifiedCommit>,
  territories: ReadonlyArray<ContributorBadgeTerritory>,
): TerritoryActivity => {
  const territoryOfPath = new Map(
    namedTerritories(territories).flatMap((territory) =>
      territory.paths.map((path) => [path, territory] as const),
    ),
  );
  const perTerritory = new Map<ContributorBadgeTerritory, number>();
  let inTerritories = 0;
  for (const { changes } of commits) {
    const touched = new Set(
      changes.flatMap(({ path }) => territoryOfPath.get(path) ?? []),
    );
    inTerritories += touched.size > 0 ? 1 : 0;
    for (const territory of touched) {
      perTerritory.set(territory, (perTerritory.get(territory) ?? 0) + 1);
    }
  }
  return { perTerritory, inTerritories };
};

const prefixesOf = (path: string): ReadonlyArray<string> => {
  const parts = path.split("/");
  return [".", ...parts.map((_, index) => parts.slice(0, index + 1).join("/"))];
};

export const firstVisits = (
  commits: ReadonlyArray<ClassifiedCommit>,
  territories: ReadonlyArray<ContributorBadgeTerritory>,
): ReadonlyMap<ContributorBadgeTerritory, number> => {
  const atPath = new Map<string, ContributorBadgeTerritory[]>();
  for (const territory of namedTerritories(territories)) {
    atPath.set(territory.path, [
      ...(atPath.get(territory.path) ?? []),
      territory,
    ]);
  }
  const first = new Map<ContributorBadgeTerritory, number>();
  for (const { changes, time } of commits) {
    for (const { path } of changes) {
      for (const territory of prefixesOf(path).flatMap(
        (prefix) => atPath.get(prefix) ?? [],
      )) {
        first.set(territory, Math.min(first.get(territory) ?? time, time));
      }
    }
  }
  return first;
};

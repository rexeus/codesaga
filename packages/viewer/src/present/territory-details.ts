import type { Report } from "@codesaga/engine";

type Tree = Report["knowledge"]["territories"];

export type Territory = Tree["territories"][number];

export type Detail = {
  readonly detail: number;
  readonly totalTerritories: number;
  readonly territories: ReadonlyArray<Territory>;
};

export type Territories = {
  readonly detail: number;
  readonly recommendedDetail: number;
  readonly reason: string;
  readonly details: ReadonlyArray<Detail>;
};

type Level = {
  readonly shown: ReadonlyArray<Territory>;
  readonly total: number;
};

const levelAt = (
  siblings: ReadonlyArray<Territory>,
  total: number,
  detail: number,
): Level => {
  let cutOff = total - siblings.length;
  const shown = siblings.flatMap((territory) => {
    if (territory.splitDetail === undefined || territory.splitDetail > detail) {
      return [territory];
    }
    const inside = levelAt(
      territory.territories,
      territory.totalTerritories,
      detail,
    );
    cutOff += inside.total - inside.shown.length;
    return inside.shown;
  });
  return { shown, total: shown.length + cutOff };
};

export const territoryDetails = (tree: Tree): Territories => ({
  detail: tree.detail,
  recommendedDetail: tree.recommendedDetail,
  reason: tree.reason,
  details: Array.from({ length: tree.maxDetail }, (_, index) => {
    const { shown, total } = levelAt(
      tree.territories,
      tree.totalTerritories,
      index + 1,
    );
    return {
      detail: index + 1,
      totalTerritories: total,
      territories: [
        ...shown.filter(({ kind }) => kind !== "other"),
        ...shown.filter(({ kind }) => kind === "other"),
      ],
    };
  }),
});

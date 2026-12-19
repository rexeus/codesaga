import type { Territory } from "./territory-details.js";

const CHIPS_SHOWN = 3;

export const territoryKey = ({ kind, path }: Territory): string =>
  `${kind}:${path}`;

export const splitsAt = ({ splitDetail }: Territory, detail: number): boolean =>
  splitDetail !== undefined && splitDetail <= detail;

export type Inside = {
  readonly count: number;
  readonly names: readonly string[];
  readonly more: number;
};

const leafOf = (path: string): string => path.split("/").at(-1) ?? path;

export const insideOf = (territory: Territory): Inside | null => {
  if (territory.splitDetail === undefined) {
    return null;
  }
  const named = territory.territories.filter(({ kind }) => kind !== "other");
  const otherFiles = territory.territories.length - named.length;
  const names = named.slice(0, CHIPS_SHOWN).map(({ path }) => leafOf(path));
  return {
    count: territory.totalTerritories,
    names,
    more: Math.max(0, territory.totalTerritories - otherFiles - names.length),
  };
};

export const toggled = (
  keys: ReadonlySet<string>,
  key: string,
): ReadonlySet<string> => {
  const next = new Set(keys);
  if (!next.delete(key)) {
    next.add(key);
  }
  return next;
};

export const splitReasonLine = (reason: string): string => `Split · ${reason}`;

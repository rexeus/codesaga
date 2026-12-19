import { formatCount, formatNoun } from "./format.js";
import type { TypeScriptDeepDive } from "./typescript-summary.js";

type Imports = NonNullable<TypeScriptDeepDive["imports"]>;
type Ref = Imports["territories"]["edges"][number]["from"];

export type TerritoryName = {
  readonly name: string;
  readonly kind: Ref["kind"];
};

const territoryName = ({ path, kind }: Ref): TerritoryName => {
  if (kind === "other") {
    return {
      name: path === "." ? "Other files" : `Other files in ${path}`,
      kind,
    };
  }
  return { name: path === "." ? "/ (root)" : path, kind };
};

export type EdgeRow = {
  readonly from: TerritoryName;
  readonly to: TerritoryName;
  readonly files: string;
  readonly pairs: string;
  readonly fraction: number;
  readonly typeOnlyFraction: number;
  readonly typeOnly: string | null;
};

export const edgeRows = ({ territories }: Imports): EdgeRow[] => {
  const largest = Math.max(1, ...territories.edges.map(({ files }) => files));
  return territories.edges.map(({ from, to, files, typeOnlyFiles }) => ({
    from: territoryName(from),
    to: territoryName(to),
    files: formatCount(files),
    pairs: formatNoun(files, "file pair"),
    fraction: files / largest,
    typeOnlyFraction: files === 0 ? 0 : typeOnlyFiles / files,
    typeOnly:
      typeOnlyFiles === 0 ? null : `${formatCount(typeOnlyFiles)} types only`,
  }));
};

export type CouplingRow = TerritoryName & {
  readonly files: string;
  readonly ca: string;
  readonly ce: string;
  readonly instability: string | null;
  readonly instabilityFraction: number | null;
};

export const couplingRows = ({ territories }: Imports): CouplingRow[] =>
  territories.territories.map((territory) => ({
    ...territoryName(territory),
    files: formatCount(territory.files),
    ca: formatCount(territory.ca),
    ce: formatCount(territory.ce),
    instability:
      territory.instability === undefined
        ? null
        : territory.instability.toFixed(2),
    instabilityFraction: territory.instability ?? null,
  }));

export type MapNotes = {
  readonly detail: number;
  readonly counts: string;
  readonly truncated: string | null;
  readonly mutual: readonly (readonly TerritoryName[])[];
  readonly mutualMore: string | null;
  readonly towardLessStable: readonly {
    readonly from: TerritoryName;
    readonly to: TerritoryName;
    readonly files: string;
    readonly fromInstability: string;
    readonly toInstability: string;
  }[];
  readonly towardMore: string | null;
};

const moreOf = (
  shown: number,
  total: number,
  singular: string,
  plural: string,
): string | null =>
  shown < total
    ? `${formatNoun(total - shown, `more ${singular}`, `more ${plural}`)} not listed`
    : null;

export const mapNotes = ({ territories }: Imports): MapNotes => {
  const cut =
    territories.territories.length < territories.totalTerritories ||
    territories.edges.length < territories.totalEdges;
  return {
    detail: territories.detail,
    counts: `${formatNoun(territories.totalTerritories, "territory", "territories")}, ${formatNoun(territories.totalEdges, "edge")}`,
    truncated: cut
      ? `The report limits the lists to ${formatNoun(territories.territories.length, "territory", "territories")} and ${formatNoun(territories.edges.length, "edge")}.`
      : null,
    mutual: territories.mutualImports.map((group) =>
      group.territories.map(territoryName),
    ),
    mutualMore: moreOf(
      territories.mutualImports.length,
      territories.totalMutualImports,
      "group",
      "groups",
    ),
    towardLessStable: territories.towardLessStable.map((edge) => ({
      from: territoryName(edge.from),
      to: territoryName(edge.to),
      files: formatNoun(edge.files, "file pair"),
      fromInstability: edge.fromInstability.toFixed(2),
      toInstability: edge.toInstability.toFixed(2),
    })),
    towardMore: moreOf(
      territories.towardLessStable.length,
      territories.totalTowardLessStable,
      "edge",
      "edges",
    ),
  };
};

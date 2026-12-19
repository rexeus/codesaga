import type { TerritoryRef } from "../../report/typescript-imports.js";
import type { ImportGraph } from "./import-graph.js";

export type VisibleTerritory = TerritoryRef & {
  readonly paths: ReadonlyArray<string>;
};

export type Assignment = {
  readonly territories: ReadonlyArray<VisibleTerritory>;
  readonly of: ReadonlyArray<number>;
};

export const assignmentOf = (
  graph: ImportGraph,
  territories: ReadonlyArray<VisibleTerritory>,
): Assignment => {
  const byPath = new Map(
    territories.flatMap(({ paths }, index) =>
      paths.map((path): readonly [string, number] => [path, index]),
    ),
  );
  return {
    territories,
    of: graph.paths.map((path) => byPath.get(path) ?? -1),
  };
};

export const refOf = ({ path, kind }: TerritoryRef): TerritoryRef => ({
  path,
  kind,
});

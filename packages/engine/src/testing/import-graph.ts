import type { ImportGraph } from "../typescript/imports/import-graph.js";
import { isTestPath } from "../universe/path-kinds.js";

type EdgeSpec = readonly [from: string, to: string, kind?: "type"];

export const graphOf = (
  edges: ReadonlyArray<EdgeSpec>,
  alone: ReadonlyArray<string> = [],
): ImportGraph => {
  const paths = [
    ...new Set([...edges.flatMap(([from, to]) => [from, to]), ...alone]),
  ].toSorted();
  const indexOf = new Map(paths.map((path, index) => [path, index]));
  return {
    paths,
    indexOf,
    isTest: paths.map((path) => isTestPath(path)),
    edges: edges.map(([from, to, kind]) => ({
      from: indexOf.get(from) ?? -1,
      to: indexOf.get(to) ?? -1,
      isType: kind === "type",
    })),
    requests: {
      resolved: 0,
      external: 0,
      assets: 0,
      dynamicUnresolvable: 0,
      unresolved: new Map(),
    },
  };
};

import type { TerritoryImports } from "../../report/typescript-imports.js";
import type { FileCycles } from "./file-cycles.js";
import type { ImportGraph } from "./import-graph.js";
import type { Assignment } from "./territory-assignment.js";

const neighboursOf = (
  graph: ImportGraph,
  { of }: Assignment,
): {
  readonly imports: ReadonlyArray<Set<number>>;
  readonly importedBy: ReadonlyArray<Set<number>>;
} => {
  const imports = graph.paths.map(() => new Set<number>());
  const importedBy = graph.paths.map(() => new Set<number>());
  for (const { from, to } of graph.edges) {
    const source = of[from] ?? -1;
    const target = of[to] ?? -1;
    if (
      from !== to &&
      graph.isTest[from] !== true &&
      graph.isTest[to] !== true
    ) {
      if (target >= 0) {
        imports[from]?.add(target);
      }
      if (source >= 0) {
        importedBy[to]?.add(source);
      }
    }
  }
  return { imports, importedBy };
};

const cycleMembership = (
  graph: ImportGraph,
  { value }: FileCycles,
): {
  readonly of: ReadonlyArray<number>;
  readonly sizes: ReadonlyArray<number>;
} => {
  const of = graph.paths.map(() => -1);
  value.forEach((component, id) => {
    for (const node of component) {
      of[node] = id;
    }
  });
  return { of, sizes: value.map((component) => component.length) };
};

export const territoryImportsOf = (
  graph: ImportGraph,
  assignment: Assignment,
  cycles: FileCycles,
): ((paths: ReadonlyArray<string>) => TerritoryImports | undefined) => {
  const { imports, importedBy } = neighboursOf(graph, assignment);
  const membership = cycleMembership(graph, cycles);
  return (paths) => {
    const nodes = paths.flatMap((path) => graph.indexOf.get(path) ?? []);
    if (nodes.length === 0) {
      return undefined;
    }
    const own = new Set(nodes.map((node) => assignment.of[node] ?? -1));
    const reached = (sets: ReadonlyArray<Set<number>>): ReadonlySet<number> =>
      new Set(
        nodes.flatMap((node) =>
          [...(sets[node] ?? [])].filter((index) => !own.has(index)),
        ),
      );
    const inside = new Map<number, number>();
    for (const node of nodes) {
      const id = membership.of[node] ?? -1;
      if (id >= 0) {
        inside.set(id, (inside.get(id) ?? 0) + 1);
      }
    }
    return {
      importsCount: reached(imports).size,
      importedByCount: reached(importedBy).size,
      inCycle: [...inside].some(
        ([id, count]) => count < (membership.sizes[id] ?? 0),
      ),
    };
  };
};

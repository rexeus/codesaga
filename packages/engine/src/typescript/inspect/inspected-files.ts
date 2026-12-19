import { compareCodeUnits } from "../../collections/compare-code-units.js";
import type { InspectTypeScript } from "../../report/inspect-typescript.js";
import type { TerritoryStrict } from "../../report/typescript-strictness.js";
import { sum } from "../../stats/measures.js";
import { isTestPath } from "../../universe/path-kinds.js";
import { COMPLEXITY_LIMIT } from "../functions/function-thresholds.js";
import type { ImportGraph } from "../imports/import-graph.js";
import type { ParsedFile } from "../parsed-file.js";
import { isDeclarationPath, isScriptPath } from "../source-kinds.js";
import { escapesOf } from "../type-safety/type-safety-report.js";

const MAX_HARDEST = 3;
const MAX_LISTED = 5;

export type InspectedTypeScript = {
  readonly parsed: ReadonlyMap<string, ParsedFile>;
  readonly graph: ImportGraph;
  readonly strictOf: (
    paths: ReadonlyArray<string>,
  ) => TerritoryStrict | undefined;
};

const sortedList = (
  paths: ReadonlySet<string>,
): InspectTypeScript["importedBy"] => ({
  files: paths.size,
  top: [...paths].toSorted().slice(0, MAX_LISTED),
});

const importersOf = (
  { graph }: InspectedTypeScript,
  matched: ReadonlySet<string>,
) => {
  const importedBy = new Set<string>();
  const testedBy = new Set<string>();
  for (const { from, to } of graph.edges) {
    const target = graph.paths[to];
    const source = graph.paths[from];
    if (
      target === undefined ||
      source === undefined ||
      !matched.has(target) ||
      graph.isTest[to] === true
    ) {
      continue;
    }
    if (graph.isTest[from] === true) {
      testedBy.add(source);
    } else if (!matched.has(source)) {
      importedBy.add(source);
    }
  }
  return { importedBy: sortedList(importedBy), testedBy: sortedList(testedBy) };
};

const hardestOf = (files: ReadonlyArray<ParsedFile>) =>
  files
    .flatMap(({ path, facts }) =>
      facts.functions.notable
        .filter(({ complexity }) => complexity >= COMPLEXITY_LIMIT)
        .map(({ name, line, complexity }) => ({
          name,
          path,
          line,
          complexity,
        })),
    )
    .toSorted(
      (a, b) =>
        b.complexity - a.complexity ||
        compareCodeUnits(a.path, b.path) ||
        a.line - b.line,
    );

export const inspectTypeScriptOf = (
  inspected: InspectedTypeScript,
  matched: ReadonlyArray<string>,
): InspectTypeScript | undefined => {
  const paths = matched.filter((path) => isScriptPath(path));
  if (paths.length === 0) {
    return undefined;
  }
  const parsed = paths.flatMap((path) => inspected.parsed.get(path) ?? []);
  const files = parsed.filter(({ path }) => !isTestPath(path));
  const hard = hardestOf(files);
  const strict = inspected.strictOf(paths);
  const declarationFiles = paths.filter((path) =>
    isDeclarationPath(path),
  ).length;
  return {
    files: parsed.length,
    testFiles: parsed.length - files.length,
    declarationFiles,
    skipped: paths.length - parsed.length - declarationFiles,
    maxComplexity: files.reduce(
      (max, { facts }) =>
        Math.max(max, facts.functions.scores.at(-1)?.[0] ?? 0),
      0,
    ),
    complexFunctions: sum(
      files.map(({ facts }) => sum(facts.functions.complexity.slice(-2))),
    ),
    hardest: hard.slice(0, MAX_HARDEST),
    escapes: sum(files.map(({ facts }) => escapesOf(facts.typeSafety))),
    directives: sum(
      files.map(
        ({ facts: { typeSafety } }) =>
          typeSafety.tsIgnore + typeSafety.tsExpectError + typeSafety.tsNocheck,
      ),
    ),
    ...importersOf(inspected, new Set(paths)),
    ...(strict === undefined ? {} : { strict }),
  };
};

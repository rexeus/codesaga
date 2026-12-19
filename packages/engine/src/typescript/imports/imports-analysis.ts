import type { Imports } from "../../report/typescript-imports.js";
import type { TerritoryTypeScript } from "../../report/typescript-territory.js";
import type { PackageManifest } from "../ecosystem/read-manifests.js";
import type { ParsedFile } from "../parsed-file.js";
import { cyclesOf } from "./file-cycles.js";
import { fileStructureOf } from "./file-structure.js";
import { importGraphOf } from "./import-graph.js";
import { assignmentOf } from "./territory-assignment.js";
import type { VisibleTerritory } from "./territory-assignment.js";
import { territoryMapOf } from "./territory-map.js";
import { territoryImportsOf } from "./territory-neighbours.js";
import type { PathAliases } from "./ts-aliases.js";

export type ImportStructure = {
  readonly section: Imports;
  readonly annotate: (
    typescript: TerritoryTypeScript | undefined,
    paths: ReadonlyArray<string>,
  ) => TerritoryTypeScript | undefined;
};

export type ImportAnalysis = {
  readonly at: (
    territories: ReadonlyArray<VisibleTerritory>,
    detail: number,
  ) => ImportStructure;
};

export type ImportInputs = {
  readonly paths: ReadonlyArray<string>;
  readonly parsed: ReadonlyArray<ParsedFile>;
  readonly manifests: ReadonlyArray<PackageManifest>;
  readonly aliasesFor: (path: string) => PathAliases | undefined;
};

export const importAnalysisOf = ({
  paths,
  parsed,
  manifests,
  aliasesFor,
}: ImportInputs): ImportAnalysis => {
  const graph = importGraphOf(paths, parsed, { manifests, aliasesFor });
  const cycles = cyclesOf(graph);
  return {
    at: (territories, detail) => {
      const assignment = assignmentOf(graph, territories);
      const spanOf = (members: ReadonlyArray<string>): number =>
        new Set(
          members
            .map((path) => assignment.of[graph.indexOf.get(path) ?? -1] ?? -1)
            .filter((index) => index >= 0),
        ).size;
      const importsOf = territoryImportsOf(graph, assignment, cycles);
      return {
        section: {
          files: fileStructureOf(graph, cycles, spanOf),
          territories: territoryMapOf(graph, assignment, detail),
        },
        annotate: (typescript, members) => {
          const imports = importsOf(members);
          return typescript === undefined || imports === undefined
            ? typescript
            : { ...typescript, ...imports };
        },
      };
    },
  };
};

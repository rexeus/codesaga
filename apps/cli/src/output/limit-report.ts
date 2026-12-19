import type { Report } from "@codesaga/engine";

export const DEFAULT_LIMIT = 25;

type Territory = Report["knowledge"]["territories"]["territories"][number];

const limitTerritories = (
  territories: ReadonlyArray<Territory>,
  limit: number,
): ReadonlyArray<Territory> =>
  territories.slice(0, limit).map((territory) =>
    Object.assign({}, territory, {
      territories: limitTerritories(territory.territories, limit),
    }),
  );

type TypeScriptDeepDive = NonNullable<
  NonNullable<Report["deepDives"]>["typescript"]
>;

type FunctionsPart = NonNullable<TypeScriptDeepDive["functions"]>["tests"];

const limitFunctions = (part: FunctionsPart, limit: number): FunctionsPart => ({
  ...part,
  top: part.top.slice(0, limit),
});

const limitTypeScript = (
  typescript: TypeScriptDeepDive,
  limit: number,
): TypeScriptDeepDive => {
  const { strictness, functions, complexityAndChange, tests } = typescript;
  return {
    ...typescript,
    ...(strictness === undefined
      ? {}
      : {
          strictness: {
            ...strictness,
            configs: strictness.configs.slice(0, limit),
          },
        }),
    ...(functions === undefined
      ? {}
      : {
          functions: {
            production: limitFunctions(functions.production, limit),
            tests: limitFunctions(functions.tests, limit),
          },
        }),
    ...(complexityAndChange === undefined
      ? {}
      : {
          complexityAndChange: {
            ...complexityAndChange,
            hotspots: complexityAndChange.hotspots.slice(0, limit),
          },
        }),
    ...(tests === undefined
      ? {}
      : {
          tests: { ...tests, focusedFiles: tests.focusedFiles.slice(0, limit) },
        }),
  };
};

const limitImports = (
  typescript: TypeScriptDeepDive,
  limit: number,
): TypeScriptDeepDive => {
  const { imports } = typescript;
  return imports === undefined
    ? typescript
    : {
        ...typescript,
        imports: {
          ...imports,
          territories: {
            ...imports.territories,
            territories: imports.territories.territories.slice(0, limit),
            edges: imports.territories.edges.slice(0, limit),
            towardLessStable: imports.territories.towardLessStable.slice(
              0,
              limit,
            ),
            mutualImports: imports.territories.mutualImports.slice(0, limit),
          },
        },
      };
};

const limitDeepDives = (
  deepDives: NonNullable<Report["deepDives"]>,
  limit: number,
): NonNullable<Report["deepDives"]> =>
  deepDives.typescript === undefined
    ? deepDives
    : {
        ...deepDives,
        typescript: limitImports(
          limitTypeScript(deepDives.typescript, limit),
          limit,
        ),
      };

export const limitReport = (report: Report, limit: number): Report =>
  limit === 0
    ? report
    : {
        ...report,
        contributors: report.contributors.slice(0, limit),
        knowledge: {
          ...report.knowledge,
          directories: report.knowledge.directories.slice(0, limit),
          territories: {
            ...report.knowledge.territories,
            territories: limitTerritories(
              report.knowledge.territories.territories,
              limit,
            ),
          },
        },
        ...(report.deepDives === undefined
          ? {}
          : { deepDives: limitDeepDives(report.deepDives, limit) }),
        ...(report.pullRequests === undefined
          ? {}
          : {
              pullRequests: {
                ...report.pullRequests,
                authors: report.pullRequests.authors.slice(0, limit),
                reviewers: report.pullRequests.reviewers.slice(0, limit),
              },
            }),
      };

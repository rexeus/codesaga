import type { Report } from "../report/report.js";
import type { Imports } from "../report/typescript-imports.js";
import { typescriptAnalysis } from "../typescript/deep-dive.js";
import type { TypeScriptAnalysis } from "../typescript/deep-dive.js";
import type { TypeScriptFacts } from "../typescript/gather-typescript.js";
import type { TrendInput } from "../typescript/trend-input.js";
import { factsLookupOf } from "../typescript/trends/facts-lookup.js";
import type { FactsLookup } from "../typescript/trends/facts-lookup.js";
import { trendsOf } from "../typescript/trends/trends.js";
import type { TrendsResult } from "../typescript/trends/trends.js";
import type { Analysis } from "./prepare.js";
import type { ReportFacts } from "./report-facts.js";

export type ReportTypeScript = TypeScriptAnalysis & {
  readonly history: TrendInput | undefined;
};

const trendInputOf = ({
  trends,
  allFlagEvents,
  lastCommitDays,
}: TrendsResult): TrendInput => ({
  ...trends,
  events: allFlagEvents,
  lastCommitDays,
});

const hasParsedFile = ({ files }: TypeScriptFacts): boolean =>
  files.some(({ result }) => result.kind === "parsed");

export const typescriptOf = (
  facts: ReportFacts,
  revisions: ReadonlyMap<string, number>,
  { commits }: Pick<Analysis, "commits">,
): ReportTypeScript | undefined => {
  const { typescript, historyFacts, repository, now } = facts;
  if (typescript === undefined) {
    return undefined;
  }
  const built =
    historyFacts === undefined || !hasParsedFile(typescript)
      ? undefined
      : trendsOf({
          window: commits,
          historyFacts,
          scope: repository.scope,
          now,
        });
  const history = built === undefined ? undefined : trendInputOf(built);
  const analysis = typescriptAnalysis(
    typescript,
    revisions,
    repository.shallow,
    history,
  );
  return history === undefined || built === undefined
    ? { ...analysis, history: undefined }
    : {
        ...analysis,
        section: { ...analysis.section, trends: built.trends },
        history,
      };
};

export const historyLookupOf = ({
  historyFacts,
}: ReportFacts): FactsLookup | undefined =>
  historyFacts === undefined ? undefined : factsLookupOf(historyFacts);

export const deepDivesOf = (
  typescript: TypeScriptAnalysis | undefined,
  imports: Imports | undefined,
): Pick<Report, "deepDives"> =>
  typescript === undefined
    ? {}
    : {
        deepDives: {
          typescript: {
            ...typescript.section,
            ...(imports === undefined ? {} : { imports }),
          },
        },
      };

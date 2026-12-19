import type { Report } from "@codesaga/engine";

import { compareOnBar } from "./code-stats.js";
import type { Comparison } from "./code-stats.js";
import {
  formatCount,
  formatNoun,
  formatPercent,
  formatPercentTenth,
  formatPerThousand,
} from "./format.js";

type Territory = Report["knowledge"]["territories"]["territories"][number];
type TerritoryTypeScript = NonNullable<Territory["typescript"]>;

export type TerritoryTypeScriptView = {
  readonly size: string;
  readonly escapes: (Comparison & { readonly figure: string }) | null;
  readonly strict: string | null;
  readonly esm: string | null;
  readonly complexity: {
    readonly share: string;
    readonly max: string;
    readonly counts: string | null;
  } | null;
  readonly imports: {
    readonly imports: string;
    readonly importedBy: string;
  } | null;
  readonly inCycle: boolean;
};

const strictWord = (
  strict: NonNullable<TerritoryTypeScript["strict"]>,
): string => {
  if (typeof strict === "string") {
    return strict;
  }
  return strict ? "on" : "off";
};

const escapesOf = (
  { escapesPer1000 }: TerritoryTypeScript,
  repositoryRate: number | undefined,
): TerritoryTypeScriptView["escapes"] =>
  escapesPer1000 === undefined
    ? null
    : {
        figure: formatPerThousand(escapesPer1000),
        ...compareOnBar(escapesPer1000, repositoryRate ?? escapesPer1000),
      };

const importsOf = ({
  importsCount,
  importedByCount,
}: TerritoryTypeScript): TerritoryTypeScriptView["imports"] =>
  importsCount === undefined || importedByCount === undefined
    ? null
    : {
        imports: formatCount(importsCount),
        importedBy: formatCount(importedByCount),
      };

export const territoryTypeScript = (
  territory: Territory,
  repository: NonNullable<Report["deepDives"]>["typescript"],
): TerritoryTypeScriptView | null => {
  const figures = territory.typescript;
  if (figures === undefined) {
    return null;
  }
  const {
    files,
    codeLines,
    strict,
    esmShare,
    over15Share,
    maxComplexity,
    functions,
    complexFunctions,
  } = figures;
  return {
    size: `${formatNoun(files, "file")} · ${formatNoun(codeLines, "line")}`,
    escapes: escapesOf(
      figures,
      repository?.typeSafety?.production.escapesPer1000,
    ),
    strict: strict === undefined ? null : `strict ${strictWord(strict)}`,
    esm: esmShare === undefined ? null : formatPercent(esmShare),
    complexity:
      over15Share === undefined || maxComplexity === undefined
        ? null
        : {
            share: formatPercentTenth(over15Share),
            max: formatCount(maxComplexity),
            counts:
              functions === undefined || complexFunctions === undefined
                ? null
                : `${formatCount(complexFunctions)} of ${formatCount(functions)}`,
          },
    imports: importsOf(figures),
    inCycle: figures.inCycle === true,
  };
};

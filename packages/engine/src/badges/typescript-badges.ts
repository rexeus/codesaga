import { countOf, nounOf, percentOf } from "../report/sentences.js";
import type { TerritoryTypeScript } from "../report/typescript-territory.js";
import { TERRITORY_BADGE_THRESHOLDS } from "./territory-badge-thresholds.js";

const { typeSafeMinFiles, complexLogicMinFunctions, complexLogicShare } =
  TERRITORY_BADGE_THRESHOLDS;

const oneDecimal = (value: number): string =>
  (Math.round(value * 10) / 10).toFixed(1);

export const typeSafe = (typescript: TerritoryTypeScript | undefined) => {
  const files = typescript?.productionTypeScriptFiles ?? 0;
  const rate = typescript?.escapesPer1000;
  return rate !== undefined &&
    files >= typeSafeMinFiles &&
    oneDecimal(rate) === oneDecimal(0)
    ? {
        kind: "type-safe" as const,
        label: "Type-safe",
        evidence: `${nounOf(files, "production TypeScript file")} with ${oneDecimal(rate)} escape hatches per 1,000 production lines.`,
      }
    : undefined;
};

export const strict = (typescript: TerritoryTypeScript | undefined) =>
  typescript?.strict === true && typescript.noUncheckedIndexedAccess === true
    ? {
        kind: "strict" as const,
        label: "Strict",
        evidence:
          "Every tsconfig that governs its files sets strict and noUncheckedIndexedAccess.",
      }
    : undefined;

export const complexLogic = (typescript: TerritoryTypeScript | undefined) => {
  const functions = typescript?.functions ?? 0;
  const complex = typescript?.complexFunctions ?? 0;
  return functions >= complexLogicMinFunctions &&
    complex / functions >= complexLogicShare
    ? {
        kind: "complex-logic" as const,
        label: "Complex logic",
        evidence: `${countOf(complex)} of ${nounOf(functions, "production function")} (${percentOf(complex / functions)}) score 15 or more; the hardest scores ${typescript?.maxComplexity ?? 0}.`,
      }
    : undefined;
};

export const inACycle = (typescript: TerritoryTypeScript | undefined) =>
  typescript?.inCycle === true
    ? {
        kind: "in-a-cycle" as const,
        label: "In a cycle",
        evidence:
          "Production files import each other by value in a cycle that runs through this territory and out of it.",
      }
    : undefined;

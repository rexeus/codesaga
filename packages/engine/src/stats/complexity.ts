import type { CodeStats } from "../report/code-stats.js";
import { roundReported } from "../report/precision.js";
import type { InventoryFile } from "../universe/inventory.js";
import { percentile, tallyOf } from "./distribution.js";
import { histogram } from "./histogram.js";
import { highestBy, ratioOf, sum } from "./measures.js";

const BUCKET_EDGES = [0.25, 0.5, 1, 1.5, 2];

const perLineOf = ({ levels, loc }: InventoryFile): number =>
  loc === 0 ? 0 : levels / loc;

export const complexityHistogram = (
  files: ReadonlyArray<InventoryFile>,
): ReadonlyArray<number> =>
  histogram(
    files.filter(({ loc }) => loc > 0).map((file) => perLineOf(file)),
    BUCKET_EDGES,
  );

export const complexityStats = (
  files: ReadonlyArray<InventoryFile>,
): CodeStats["complexity"] => {
  const withCode = files.filter(({ loc }) => loc > 0);
  const perFile = withCode.map((file) => perLineOf(file));
  const deepest = highestBy(withCode, perLineOf);
  return {
    perLine: ratioOf(
      sum(files.map(({ levels }) => levels)),
      sum(files.map(({ loc }) => loc)),
    ),
    medianFile: roundReported(percentile(tallyOf(perFile), 0.5)),
    deepestLevel: files.reduce(
      (deepestLevel, file) => Math.max(deepestLevel, file.deepestLevel),
      0,
    ),
    deepestFile:
      deepest === undefined
        ? null
        : { path: deepest.path, perLine: roundReported(perLineOf(deepest)) },
  };
};

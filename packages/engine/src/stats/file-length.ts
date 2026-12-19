import type { CodeStats } from "../report/code-stats.js";
import { roundReported } from "../report/precision.js";
import type { InventoryFile } from "../universe/inventory.js";
import { percentile, tallyOf } from "./distribution.js";
import { histogram } from "./histogram.js";
import { highestBy } from "./measures.js";

const BUCKET_EDGES = [51, 101, 201, 401, 801];

const lengthsOf = (files: ReadonlyArray<InventoryFile>): Array<number> =>
  files.filter(({ loc }) => loc > 0).map(({ loc }) => loc);

export const fileLengthHistogram = (
  files: ReadonlyArray<InventoryFile>,
): ReadonlyArray<number> => histogram(lengthsOf(files), BUCKET_EDGES);

export const fileLengthStats = (
  files: ReadonlyArray<InventoryFile>,
): CodeStats["fileLength"] => {
  const withCode = files.filter(({ loc }) => loc > 0);
  const lengths = withCode.map(({ loc }) => loc);
  const lengthTally = tallyOf(lengths);
  return {
    min: lengths.reduce(
      (min, length) => Math.min(min, length),
      lengths[0] ?? 0,
    ),
    median: roundReported(percentile(lengthTally, 0.5)),
    max: lengths.reduce((max, length) => Math.max(max, length), 0),
    longestFile: highestBy(withCode, ({ loc }) => loc)?.path ?? null,
  };
};

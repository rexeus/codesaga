import type { CodeStats } from "../report/code-stats.js";
import { roundReported } from "../report/precision.js";
import type { InventoryFile } from "../universe/inventory.js";
import { percentiles, tallyOf } from "./distribution.js";
import { histogram } from "./histogram.js";
import { sum } from "./measures.js";

const BUCKET_EDGES = [2, 3, 5, 10, 20];

const TERRITORY_TOP_FILES = 3;

type CountedFile = {
  readonly path: string;
  readonly loc: number;
  readonly revisions: number;
};

const countedOf = (
  files: ReadonlyArray<InventoryFile>,
  revisions: ReadonlyMap<string, number>,
): ReadonlyArray<CountedFile> =>
  files.map((file) => ({
    path: file.path,
    loc: file.loc,
    revisions: revisions.get(file.path) ?? 1,
  }));

const topFiles = (
  files: ReadonlyArray<CountedFile>,
  limit: number,
): CodeStats["churn"]["mostChanged"] => {
  const top: Array<{ path: string; revisions: number }> = [];
  for (const { path, revisions } of files) {
    const place = top.findIndex((file) => revisions > file.revisions);
    if (place !== -1) {
      top.splice(place, 0, { path, revisions });
    } else if (top.length < limit) {
      top.push({ path, revisions });
    }
    top.length = Math.min(top.length, limit);
  }
  return top;
};

export const mostChangedFiles = (
  files: ReadonlyArray<InventoryFile>,
  revisions: ReadonlyMap<string, number>,
  limit: number,
): CodeStats["churn"]["mostChanged"] =>
  topFiles(countedOf(files, revisions), limit);

export const churnHistogram = (
  files: ReadonlyArray<InventoryFile>,
  revisions: ReadonlyMap<string, number>,
): ReadonlyArray<number> =>
  histogram(
    countedOf(files, revisions).map((file) => file.revisions),
    BUCKET_EDGES,
  );

export const churnStats = (
  files: ReadonlyArray<InventoryFile>,
  revisions: ReadonlyMap<string, number>,
): CodeStats["churn"] => {
  const counted = countedOf(files, revisions);
  const perFile = counted.map((file) => file.revisions);
  const [median = 0, p90 = 0] = percentiles(tallyOf(perFile), [0.5, 0.9]);
  return {
    median: roundReported(median),
    p90: roundReported(p90),
    revisions: sum(perFile),
    revisionLines: sum(counted.map((file) => file.revisions * file.loc)),
    mostChanged: topFiles(counted, TERRITORY_TOP_FILES),
  };
};

import type { CodeStats } from "../report/code-stats.js";
import type { InventoryFile } from "../universe/inventory.js";
import { churnHistogram, mostChangedFiles } from "./churn.js";
import { byPath } from "./code-stats.js";
import { complexityHistogram } from "./complexity.js";
import { fileLengthHistogram } from "./file-length.js";

const REPOSITORY_TOP_FILES = 5;

export const withRepositoryDetail = (
  stats: CodeStats,
  files: ReadonlyArray<InventoryFile>,
  revisions: ReadonlyMap<string, number>,
): CodeStats => {
  const sorted = files.toSorted(byPath);
  return {
    ...stats,
    fileLength: { ...stats.fileLength, histogram: fileLengthHistogram(sorted) },
    churn: {
      ...stats.churn,
      histogram: churnHistogram(sorted, revisions),
      mostChanged: mostChangedFiles(sorted, revisions, REPOSITORY_TOP_FILES),
    },
    complexity: { ...stats.complexity, histogram: complexityHistogram(sorted) },
  };
};

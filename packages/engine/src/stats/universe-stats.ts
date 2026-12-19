import type { HistoryCommit } from "../history/history.js";
import type { CodeStats } from "../report/code-stats.js";
import type { InventoryFile } from "../universe/inventory.js";
import { codeStats } from "./code-stats.js";
import { commitHabits } from "./commit-habits.js";
import { withRepositoryDetail } from "./repository-detail.js";
import { revisionsOf } from "./revisions.js";

export type UniverseStats = {
  readonly repository: CodeStats;
  readonly revisions: ReadonlyMap<string, number>;
  readonly forPaths: (paths: ReadonlyArray<string>) => CodeStats;
};

type UniverseStatsInput = {
  readonly universe: ReadonlyArray<InventoryFile>;
  readonly history: ReadonlyArray<Pick<HistoryCommit, "changes">>;
  readonly window: Parameters<typeof commitHabits>[0];
  readonly isCodePath: (path: string) => boolean;
};

export const universeStats = ({
  universe,
  history,
  window,
  isCodePath,
}: UniverseStatsInput): UniverseStats => {
  const revisions = revisionsOf(history);
  const files = new Map(universe.map((file) => [file.path, file]));
  const stats = codeStats(universe, revisions);
  return {
    revisions,
    repository: {
      ...withRepositoryDetail(stats, universe, revisions),
      style: { ...stats.style, ...commitHabits(window, isCodePath) },
    },
    forPaths: (paths) =>
      codeStats(
        paths.flatMap((path) => files.get(path) ?? []),
        revisions,
      ),
  };
};

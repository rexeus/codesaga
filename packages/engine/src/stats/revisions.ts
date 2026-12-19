import type { HistoryCommit } from "../history/history.js";

export const revisionsOf = (
  commits: ReadonlyArray<Pick<HistoryCommit, "changes">>,
): ReadonlyMap<string, number> => {
  const revisions = new Map<string, number>();
  for (const { changes } of commits) {
    const touched = new Set(
      changes
        .filter(({ previousLife }) => previousLife !== true)
        .map(({ path }) => path),
    );
    for (const path of touched) {
      revisions.set(path, (revisions.get(path) ?? 0) + 1);
    }
  }
  return revisions;
};

import type { Commit } from "./parse-log.js";

const committedAt = (commit: Commit): number =>
  Number.isNaN(commit.committerTime) ? -Infinity : commit.committerTime;

const comesFirst = (a: Commit, b: Commit): boolean => {
  const [timeA, timeB] = [committedAt(a), committedAt(b)];
  return timeA === timeB ? a.sha < b.sha : timeA > timeB;
};

const insertReady = (ready: Array<Commit>, commit: Commit): void => {
  let [low, high] = [0, ready.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    const candidate = ready[middle];
    if (candidate !== undefined && comesFirst(candidate, commit)) {
      high = middle;
    } else {
      low = middle + 1;
    }
  }
  ready.splice(low, 0, commit);
};

export const inTopologicalOrder = (
  commits: ReadonlyArray<Commit>,
): ReadonlyArray<Commit> => {
  const bySha = new Map(commits.map((commit) => [commit.sha, commit]));
  const parentsOf = (commit: Commit): ReadonlyArray<Commit> =>
    [...new Set(commit.parents)].flatMap((sha) => bySha.get(sha) ?? []);
  const waitingOn = new Map<string, number>();
  for (const commit of bySha.values()) {
    for (const parent of parentsOf(commit)) {
      waitingOn.set(parent.sha, (waitingOn.get(parent.sha) ?? 0) + 1);
    }
  }
  const ready: Array<Commit> = [];
  for (const commit of bySha.values()) {
    if (!waitingOn.has(commit.sha)) {
      insertReady(ready, commit);
    }
  }
  const ordered: Array<Commit> = [];
  for (let next = ready.pop(); next !== undefined; next = ready.pop()) {
    ordered.push(next);
    for (const parent of parentsOf(next)) {
      const remaining = (waitingOn.get(parent.sha) ?? 1) - 1;
      waitingOn.set(parent.sha, remaining);
      if (remaining === 0) {
        insertReady(ready, parent);
      }
    }
  }
  return ordered;
};

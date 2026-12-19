import type { FirstParentChange, FirstParentCommit } from "../first-parent.js";

export type AbsorbedChain = {
  readonly mergedAt: string;
  readonly prefix: string;
  readonly commits: ReadonlyArray<FirstParentCommit>;
};

type Queue = {
  readonly line: number;
  readonly commits: ReadonlyArray<FirstParentCommit>;
  next: number;
  last: number;
};

const prefixed = (
  changes: ReadonlyArray<FirstParentChange>,
  prefix: string,
): ReadonlyArray<FirstParentChange> =>
  prefix === ""
    ? changes
    : changes.map((change) => ({ ...change, path: `${prefix}${change.path}` }));

const labelled = (
  head: ReadonlyArray<FirstParentCommit>,
  absorbed: ReadonlyArray<AbsorbedChain>,
): ReadonlyArray<ReadonlyArray<FirstParentCommit>> => {
  const lineOf = new Map<string, number>();
  const chains = [head, ...absorbed.map(({ commits }) => commits)];
  chains.forEach((chain, line) => {
    for (const { sha } of chain) {
      lineOf.set(sha, line);
    }
  });
  const prefixOf = (line: number): string => {
    const own = absorbed[line - 1];
    const host = own === undefined ? undefined : lineOf.get(own.mergedAt);
    return own === undefined || host === undefined
      ? ""
      : `${prefixOf(host)}${own.prefix}`;
  };
  const absorbedBy = new Map<string, Array<number>>();
  absorbed.forEach(({ mergedAt }, index) => {
    absorbedBy.set(mergedAt, [...(absorbedBy.get(mergedAt) ?? []), index + 1]);
  });
  return chains.map((chain, line) =>
    chain.map((commit) => {
      const absorbs = absorbedBy.get(commit.sha);
      return {
        ...commit,
        ...(line === 0 ? {} : { line }),
        ...(absorbs === undefined ? {} : { absorbs }),
        changes: prefixed(commit.changes, prefixOf(line)),
      };
    }),
  );
};

const isDone = ({ commits, next }: Queue): boolean => next >= commits.length;

const timeOf = (queue: Queue): number => {
  const time = queue.commits[queue.next]?.time ?? NaN;
  return Number.isNaN(time) ? queue.last : time;
};

const mergedOnto = (
  head: ReadonlyArray<FirstParentCommit>,
  absorbed: ReadonlyArray<AbsorbedChain>,
): ReadonlyArray<AbsorbedChain> => {
  const known = new Set(
    [head, ...absorbed.map(({ commits }) => commits)].flatMap((chain) =>
      chain.map(({ sha }) => sha),
    ),
  );
  return absorbed.filter(({ mergedAt }) => known.has(mergedAt));
};

export const combineChains = (
  head: ReadonlyArray<FirstParentCommit>,
  absorbed: ReadonlyArray<AbsorbedChain>,
): ReadonlyArray<FirstParentCommit> => {
  const queues = labelled(head, mergedOnto(head, absorbed)).map(
    (commits, line): Queue => ({ line, commits, next: 0, last: -Infinity }),
  );
  const isReady = (queue: Queue): boolean =>
    !isDone(queue) &&
    (queue.commits[queue.next]?.absorbs ?? []).every((line) => {
      const absorbedQueue = queues[line];
      return absorbedQueue === undefined || isDone(absorbedQueue);
    });
  const combined: Array<FirstParentCommit> = [];
  for (;;) {
    const queue = queues
      .filter((candidate) => isReady(candidate))
      .reduce<Queue | undefined>(
        (best, candidate) =>
          best === undefined || timeOf(candidate) < timeOf(best)
            ? candidate
            : best,
        undefined,
      );
    const commit = queue?.commits[queue.next];
    if (queue === undefined || commit === undefined) {
      return combined;
    }
    queue.last = timeOf(queue);
    queue.next += 1;
    combined.push(commit);
  }
};

export type ParentGraph = ReadonlyMap<string, ReadonlyArray<string>>;

export type Absorption = {
  readonly tip: string;
  readonly mergedAt: string;
};

const unseenChain = (
  graph: ParentGraph,
  seen: ReadonlySet<string>,
  tip: string,
): {
  readonly commits: ReadonlyArray<string>;
  readonly reachesRoot: boolean;
} => {
  const commits: Array<string> = [];
  let current: string | undefined = tip;
  while (current !== undefined && !seen.has(current)) {
    commits.push(current);
    const parents = graph.get(current);
    if (parents === undefined) {
      return { commits, reachesRoot: false };
    }
    if (parents.length === 0) {
      return { commits, reachesRoot: true };
    }
    current = parents[0];
  }
  return { commits, reachesRoot: false };
};

type Visit = {
  readonly found: ReadonlyArray<Absorption>;
  readonly tainted: boolean;
};

export const absorptionsOf = (
  graph: ParentGraph,
  head: string,
): ReadonlyArray<Absorption> => {
  const seen = new Set<string>();

  const claim = (start: string, own: Set<string>): boolean => {
    let foreign = false;
    const pending = [start];
    for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
      if (!seen.has(next)) {
        seen.add(next);
        own.add(next);
        pending.push(...(graph.get(next) ?? []));
      } else if (!own.has(next)) {
        foreign = true;
      }
    }
    return foreign;
  };

  const visit = (
    oldestFirst: ReadonlyArray<string>,
    own: Set<string>,
  ): Visit => {
    const found: Array<Absorption> = [];
    let tainted = false;
    for (const commit of oldestFirst) {
      for (const parent of (graph.get(commit) ?? []).slice(1)) {
        const side = join(parent, commit, own);
        found.push(...side.found);
        tainted = tainted || side.tainted;
      }
      seen.add(commit);
      own.add(commit);
    }
    return { found, tainted };
  };

  const join = (tip: string, mergedAt: string, own: Set<string>): Visit => {
    if (seen.has(tip)) {
      return { found: [], tainted: !own.has(tip) };
    }
    const chain = unseenChain(graph, seen, tip);
    if (!chain.reachesRoot) {
      return { found: [], tainted: claim(tip, own) };
    }
    const inner = new Set<string>();
    const history = visit(chain.commits.toReversed(), inner);
    for (const commit of inner) {
      own.add(commit);
    }
    return {
      found: history.tainted ? [] : [{ tip, mergedAt }, ...history.found],
      tainted: false,
    };
  };

  return visit(unseenChain(graph, seen, head).commits.toReversed(), new Set())
    .found;
};

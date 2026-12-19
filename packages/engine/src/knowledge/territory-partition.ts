import { Order } from "effect";

import { groupBy } from "../collections/group-by.js";
import { ancestorsOf } from "../universe/ancestors.js";
import { TERRITORY_MIN_FILES, planSplit } from "./territory-tree.js";
import type { SplitContext, SplitPlan } from "./territory-tree.js";

export const MAX_DETAIL = 6;

type TerritoryKind = "package" | "folder" | "other";

export type PartitionTerritory = {
  readonly path: string;
  readonly kind: TerritoryKind;
  readonly paths: ReadonlyArray<string>;
  readonly territories: ReadonlyArray<PartitionTerritory>;
  readonly splitReason?: string;
  readonly splitDetail?: number;
};

export type PartitionInput = {
  readonly paths: ReadonlyArray<string>;
  readonly packageRoots: ReadonlyArray<string>;
  readonly scope: string;
  readonly expertsOf: SplitContext["expertsOf"];
};

export type Partition = {
  readonly territories: ReadonlyArray<PartitionTerritory>;
  readonly maxDetail: number;
  readonly expertiseDetail: number;
};

type Draft = {
  path: string;
  kind: TerritoryKind;
  paths: ReadonlyArray<string>;
  territories: Array<Draft>;
  splitReason?: string;
  splitDetail?: number;
};

const draftOf = (
  path: string,
  kind: TerritoryKind,
  paths: ReadonlyArray<string>,
): Draft => ({ path, kind, paths, territories: [] });

const effectiveRoots = ({
  paths,
  packageRoots,
  scope,
}: PartitionInput): ReadonlySet<string> => {
  const populated = new Set(paths.flatMap((path) => ancestorsOf(path)));
  const holdsFiles = (root: string): boolean =>
    root === "." ? paths.length > 0 : populated.has(root);
  const nested = packageRoots.filter(
    (root) => root !== scope && holdsFiles(root),
  );
  const scopeIsPackage = packageRoots.includes(scope) && holdsFiles(scope);
  return new Set(nested.length === 0 && scopeIsPackage ? [scope] : nested);
};

const firstCutKey = (
  path: string,
  roots: ReadonlySet<string>,
  scope: string,
): { readonly path: string; readonly kind: TerritoryKind } | undefined => {
  const root = [".", ...ancestorsOf(path)]
    .toReversed()
    .find((directory) => roots.has(directory));
  if (root !== undefined) {
    return { path: root, kind: "package" };
  }
  const relative = scope === "." ? path : path.slice(scope.length + 1);
  const [top] = relative.split("/");
  return relative.includes("/") && top !== undefined
    ? { path: scope === "." ? top : `${scope}/${top}`, kind: "folder" }
    : undefined;
};

const firstCut = (input: PartitionInput): ReadonlyArray<Draft> => {
  const roots = effectiveRoots(input);
  const groups = groupBy(input.paths, (path) => {
    const key = firstCutKey(path, roots, input.scope);
    return key === undefined ? "" : `${key.kind}\0${key.path}`;
  });
  const named: Array<Draft> = [];
  const leftovers: Array<string> = [];
  for (const [key, paths] of groups) {
    const [kind, path] = key.split("\0");
    if (
      kind === undefined ||
      path === undefined ||
      paths.length < TERRITORY_MIN_FILES
    ) {
      leftovers.push(...paths);
    } else {
      named.push(
        draftOf(path, kind === "package" ? "package" : "folder", paths),
      );
    }
  }
  return [
    ...named.toSorted((a, b) => (a.path < b.path ? -1 : 1)),
    ...(leftovers.length === 0
      ? []
      : [draftOf(input.scope, "other", leftovers)]),
  ];
};

type Candidate = { readonly node: Draft; readonly plan: SplitPlan };

const byValue = Order.combineAll([
  Order.flip(
    Order.mapInput(Order.Boolean, ({ plan }: Candidate) => plan.dominant),
  ),
  Order.flip(
    Order.mapInput(Order.Number, ({ plan }: Candidate) => plan.expertiseGain),
  ),
  Order.flip(
    Order.mapInput(Order.Number, ({ node }: Candidate) => node.paths.length),
  ),
  Order.mapInput(Order.String, ({ node }: Candidate) => node.path),
]);

const applySplits = (
  roots: ReadonlyArray<Draft>,
  context: SplitContext,
): ReadonlyArray<Candidate> => {
  let pending: ReadonlyArray<Candidate> = [];
  const applied: Array<Candidate> = [];
  const consider = (node: Draft): void => {
    const plan = planSplit(node, context);
    if (plan !== undefined) {
      pending = [...pending, { node, plan }];
    }
  };
  for (const root of roots) {
    consider(root);
  }
  for (;;) {
    const [chosen, ...rest] = pending.toSorted(byValue);
    if (chosen === undefined) {
      return applied;
    }
    pending = rest;
    const { node, plan } = chosen;
    node.territories = [
      ...plan.folders.map(({ path, paths }) => draftOf(path, "folder", paths)),
      ...(plan.other.length === 0
        ? []
        : [draftOf(node.path, "other", plan.other)]),
    ];
    node.splitReason = plan.reason;
    for (const child of node.territories) {
      consider(child);
    }
    applied.push(chosen);
  }
};

export const partitionTerritories = (input: PartitionInput): Partition => {
  const [onlyPath] = input.paths;
  if (input.paths.length === 1 && onlyPath === input.scope) {
    return {
      territories: [
        { path: onlyPath, kind: "folder", paths: [onlyPath], territories: [] },
      ],
      maxDetail: 1,
      expertiseDetail: 1,
    };
  }
  const roots = firstCut(input);
  const splits = applySplits(roots, {
    totalFiles: input.paths.length,
    expertsOf: input.expertsOf,
  });
  const batched = splits.filter(({ plan }) => !plan.dominant);
  const maxDetail = Math.min(MAX_DETAIL, batched.length + 1);
  const detailOf = (candidate: Candidate): number =>
    candidate.plan.dominant
      ? 1
      : 2 +
        Math.floor(
          (batched.indexOf(candidate) * (maxDetail - 1)) / batched.length,
        );
  let expertiseDetail = 1;
  for (const candidate of splits) {
    const detail = detailOf(candidate);
    candidate.node.splitDetail = detail;
    expertiseDetail =
      candidate.plan.expertiseGain > 0
        ? Math.max(expertiseDetail, detail)
        : expertiseDetail;
  }
  return { territories: roots, maxDetail, expertiseDetail };
};

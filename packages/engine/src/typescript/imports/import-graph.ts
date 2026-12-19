import { isTestPath } from "../../universe/path-kinds.js";
import type { ParsedFile } from "../parsed-file.js";
import { createResolver } from "./resolve.js";
import type { Resolution, ResolverInputs } from "./resolve.js";

type ImportEdge = {
  readonly from: number;
  readonly to: number;
  readonly isType: boolean;
};

type UnresolvedCounts = ReadonlyMap<string, number>;

export type ImportGraph = {
  readonly paths: ReadonlyArray<string>;
  readonly indexOf: ReadonlyMap<string, number>;
  readonly isTest: ReadonlyArray<boolean>;
  readonly edges: ReadonlyArray<ImportEdge>;
  readonly requests: {
    readonly resolved: number;
    readonly external: number;
    readonly assets: number;
    readonly dynamicUnresolvable: number;
    readonly unresolved: UnresolvedCounts;
  };
};

type FileRequests = {
  readonly targets: ReadonlyMap<number, boolean>;
  readonly outcomes: ReadonlyMap<string, Resolution>;
};

const requestsOf = (
  { path, facts }: ParsedFile,
  indexOf: ReadonlyMap<string, number>,
  resolve: (from: string, specifier: string) => Resolution,
): FileRequests => {
  const targets = new Map<number, boolean>();
  const outcomes = new Map<string, Resolution>();
  for (const { specifier, isType } of facts.modules.requests) {
    const found = resolve(path, specifier);
    outcomes.set(specifier, found);
    const to = found.kind === "file" ? indexOf.get(found.path) : undefined;
    if (to !== undefined) {
      targets.set(to, (targets.get(to) ?? true) && isType);
    }
  }
  return { targets, outcomes };
};

type Tally = {
  resolved: number;
  external: number;
  assets: number;
  dynamicUnresolvable: number;
  readonly unresolved: Map<string, number>;
};

const tally = (counts: Tally, outcomes: ReadonlyMap<string, Resolution>) => {
  for (const [specifier, { kind }] of outcomes) {
    if (kind === "unresolved") {
      counts.unresolved.set(
        specifier,
        (counts.unresolved.get(specifier) ?? 0) + 1,
      );
    } else if (kind === "file") {
      counts.resolved += 1;
    } else if (kind === "external") {
      counts.external += 1;
    } else {
      counts.assets += 1;
    }
  }
};

export const importGraphOf = (
  paths: ReadonlyArray<string>,
  parsed: ReadonlyArray<ParsedFile>,
  resolution: Pick<ResolverInputs, "manifests" | "aliasesFor">,
): ImportGraph => {
  const sorted = paths.toSorted();
  const indexOf = new Map(sorted.map((path, index) => [path, index]));
  const resolve = createResolver({ files: new Set(sorted), ...resolution });
  const edges: Array<ImportEdge> = [];
  const counts: Tally = {
    resolved: 0,
    external: 0,
    assets: 0,
    dynamicUnresolvable: 0,
    unresolved: new Map(),
  };
  for (const file of parsed) {
    counts.dynamicUnresolvable += file.facts.modules.dynamicUnresolvable;
    const { targets, outcomes } = requestsOf(file, indexOf, resolve);
    const from = indexOf.get(file.path);
    tally(counts, outcomes);
    for (const [to, isType] of targets) {
      if (from !== undefined) {
        edges.push({ from, to, isType });
      }
    }
  }
  return {
    paths: sorted,
    indexOf,
    isTest: sorted.map((path) => isTestPath(path)),
    edges,
    requests: counts,
  };
};

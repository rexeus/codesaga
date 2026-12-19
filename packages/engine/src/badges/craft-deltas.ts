import type { ClassifiedCommit } from "../automation/classify.js";
import type { FileChange } from "../history/history.js";
import type { FileDigest } from "../typescript/digest/file-digest.js";
import { MAX_NOTABLE_PER_FILE } from "../typescript/functions/function-thresholds.js";
import { changeFactsOf } from "../typescript/trends/facts-lookup.js";
import type { FactsLookup } from "../typescript/trends/facts-lookup.js";
import { isTestPath } from "../universe/path-kinds.js";
import { CONTRIBUTOR_BADGE_THRESHOLDS } from "./contributor-badge-thresholds.js";

const { craftMaxFilesPerCommit, simplifierMinDrop } =
  CONTRIBUTOR_BADGE_THRESHOLDS;

const VANISHED_COMPLEXITY = 2;

export type CommitDelta = {
  readonly removedAny: number;
  readonly removedDeclarations: number;
  readonly simplified: number;
  readonly addedExportedFunction: boolean;
  readonly addedTestCases: number;
};

const uniqueByName = (
  functions: FileDigest["notable"],
): ReadonlyMap<string, number> => {
  const counts = new Map<string, number>();
  for (const [name] of functions) {
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return new Map(functions.filter(([name]) => counts.get(name) === 1));
};

const movementOf = (
  before: number,
  after: number | undefined,
): { lowered: number; simpler: number; harder: number } => {
  if (after === undefined) {
    return { lowered: 0, simpler: 0, harder: 0 };
  }
  return before - after >= simplifierMinDrop
    ? { lowered: 1, simpler: before - after, harder: 0 }
    : { lowered: 0, simpler: 0, harder: Math.max(0, after - before) };
};

const simplifiedIn = (before: FileDigest, after: FileDigest): number => {
  if (
    after.functions > before.functions ||
    before.notable.length >= MAX_NOTABLE_PER_FILE ||
    after.notable.length >= MAX_NOTABLE_PER_FILE
  ) {
    return 0;
  }
  const namesBefore = new Set(before.notable.map(([name]) => name));
  const newcomers = after.notable.filter(([name]) => !namesBefore.has(name));
  const namesAfter = new Set(after.notable.map(([name]) => name));
  const complexityAfter = uniqueByName(after.notable);
  const vanishedTo =
    after.functions === before.functions && newcomers.length === 0
      ? VANISHED_COMPLEXITY
      : undefined;
  let lowered = 0;
  let simpler = 0;
  let harder = newcomers.reduce((sum, [, complexity]) => sum + complexity, 0);
  for (const [name, complexity] of uniqueByName(before.notable)) {
    const move = movementOf(
      complexity,
      complexityAfter.get(name) ??
        (namesAfter.has(name) ? undefined : vanishedTo),
    );
    lowered += move.lowered;
    simpler += move.simpler;
    harder += move.harder;
  }
  return harder >= simpler ? 0 : lowered;
};

const of = (
  digest: FileDigest | null,
  count: (digest: FileDigest) => number,
): number => (digest === null ? 0 : count(digest));

const deltaOfChange = (
  change: FileChange,
  lookup: FactsLookup,
): CommitDelta | undefined => {
  const facts = changeFactsOf(change, lookup);
  if (facts === undefined || (facts.before === null && facts.after === null)) {
    return undefined;
  }
  const { before, after } = facts;
  const grew = (count: (digest: FileDigest) => number): number =>
    of(after, count) - of(before, count);
  return {
    removedAny: -grew((digest) => digest.any),
    removedDeclarations: -grew((digest) => digest.declarations),
    simplified:
      before === null || after === null ? 0 : simplifiedIn(before, after),
    addedExportedFunction:
      !isTestPath(change.path) &&
      grew((digest) => digest.exportedFunctions) > 0,
    addedTestCases: isTestPath(change.path)
      ? grew((digest) => digest.testCases)
      : 0,
  };
};

export const commitDeltaOf = (
  { changes, changedFiles }: Pick<ClassifiedCommit, "changes" | "changedFiles">,
  lookup: FactsLookup,
): CommitDelta | undefined => {
  if (changedFiles > craftMaxFilesPerCommit) {
    return undefined;
  }
  const deltas = changes.flatMap(
    (change) => deltaOfChange(change, lookup) ?? [],
  );
  return deltas.length === 0
    ? undefined
    : {
        removedAny: deltas.reduce((sum, { removedAny }) => sum + removedAny, 0),
        removedDeclarations: deltas.reduce(
          (sum, { removedDeclarations }) => sum + removedDeclarations,
          0,
        ),
        simplified: deltas.reduce((sum, { simplified }) => sum + simplified, 0),
        addedExportedFunction: deltas.some(
          ({ addedExportedFunction }) => addedExportedFunction,
        ),
        addedTestCases: deltas.reduce(
          (sum, { addedTestCases }) => sum + addedTestCases,
          0,
        ),
      };
};

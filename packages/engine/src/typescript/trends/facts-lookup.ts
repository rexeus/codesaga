import type { FileChange } from "../../history/history.js";
import type { FileDigest } from "../digest/file-digest.js";
import { factsKey } from "../history-blobs.js";
import type { HistoryFacts } from "../history-facts.js";

export type FactsLookup = (oid: string, path: string) => FileDigest | undefined;

export const factsLookupOf =
  ({ factsByBlob }: HistoryFacts): FactsLookup =>
  (oid, path) => {
    const verdict = factsByBlob.get(factsKey(oid, path));
    return verdict?.kind === "parsed" ? verdict.facts : undefined;
  };

export type ChangeFacts = {
  readonly before: FileDigest | null;
  readonly after: FileDigest | null;
};

export const changeFactsOf = (
  { path, oid, previousOid }: FileChange,
  lookup: FactsLookup,
): ChangeFacts | undefined => {
  const before = previousOid === undefined ? null : lookup(previousOid, path);
  const after = oid === undefined ? null : lookup(oid, path);
  return before === undefined || after === undefined
    ? undefined
    : { before, after };
};

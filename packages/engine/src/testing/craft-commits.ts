import type { ClassifiedCommit } from "../automation/classify.js";
import { contributorBadges } from "../badges/contributor-badges.js";
import type { FileChange } from "../history/history.js";
import type { FileDigest } from "../typescript/digest/file-digest.js";
import { ada, badgeFacts, commit, daysAgo } from "./contributor-badge-facts.js";
import { digestWith } from "./file-digest.js";

const blobs = new Map<string, FileDigest>();
let counter = 0;

export const factsLookup = (oid: string): FileDigest | undefined =>
  blobs.get(oid);

export const blob = (digest: Parameters<typeof digestWith>[0]): string => {
  counter += 1;
  const oid = `blob${counter}`;
  blobs.set(oid, digestWith(digest));
  return oid;
};

export const change = (
  path: string,
  oid: string | undefined,
  previousOid?: string,
): FileChange => ({
  path,
  added: 1,
  deleted: 1,
  ...(oid === undefined ? {} : { oid }),
  ...(previousOid === undefined ? {} : { previousOid }),
});

export const commitOf = (
  day: number,
  changes: ReadonlyArray<FileChange>,
  overrides: Partial<ClassifiedCommit> = {},
): ClassifiedCommit => commit(daysAgo(day), [], 0, { changes, ...overrides });

export const kinds = (
  commits: ReadonlyArray<ClassifiedCommit>,
): ReadonlyArray<string> =>
  contributorBadges(ada, badgeFacts(commits, { factsLookup })).map(
    ({ kind }) => kind,
  );

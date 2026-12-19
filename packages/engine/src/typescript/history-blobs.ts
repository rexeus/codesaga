import type { BlobRef } from "../git/blob-reader.js";
import type { BlobFields } from "../history/raw-entry.js";
import {
  isDeclarationPath,
  isScriptPath,
  parseOptionsOf,
} from "./source-kinds.js";

export type BlobChange = BlobFields & { readonly path: string };

export type HistoryBlob = BlobRef & { readonly path: string };

const suffixes = new Map<string, string>();
const optionsSuffixOf = (path: string): string => {
  const known = suffixes.get(path);
  if (known !== undefined) {
    return known;
  }
  const { lang, sourceType } = parseOptionsOf(path);
  const suffix = `${lang}:${sourceType}`;
  suffixes.set(path, suffix);
  return suffix;
};

export const factsKey = (oid: string, path: string): string =>
  `${oid}:${optionsSuffixOf(path)}`;

const isParsable = (path: string): boolean =>
  isScriptPath(path) && !isDeclarationPath(path);

const blobsOfChange = (change: BlobChange): Array<HistoryBlob> => {
  const { path, oid, mode, previousOid, previousMode } = change;
  const after =
    oid === undefined
      ? []
      : [{ path, oid, ...(mode === undefined ? {} : { mode }) }];
  const before =
    previousOid === undefined
      ? []
      : [
          {
            path,
            oid: previousOid,
            ...(previousMode === undefined ? {} : { mode: previousMode }),
          },
        ];
  return [...after, ...before];
};

export const blobsOfChanges = (
  changes: ReadonlyArray<BlobChange>,
): ReadonlyArray<HistoryBlob> => {
  const blobs = new Map<string, HistoryBlob>();
  const changed = changes
    .filter(({ path }) => isParsable(path))
    .flatMap((change) => blobsOfChange(change));
  for (const blob of changed) {
    const key = `${blob.oid}:${blob.path}`;
    if (!blobs.has(key)) {
      blobs.set(key, blob);
    }
  }
  return [...blobs.values()];
};

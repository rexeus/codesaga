import { memoizedByPath } from "../../universe/memoized-path.js";
import { isToolingPath } from "../../universe/path-kinds.js";
import type { FileDigest } from "../digest/file-digest.js";

const isTooling = memoizedByPath(isToolingPath);

export const MEASURES = [
  "files",
  "lines",
  "any",
  "escapes",
  "suppressions",
  "functions",
  "complexFunctions",
  "esmFiles",
  "commonjsFiles",
  "testCases",
  "focusedTests",
] as const;

export const countsOf = (
  digest: FileDigest,
  path: string,
): ReadonlyArray<number> => {
  const counted = !isTooling(path);
  return [
    1,
    digest.lines,
    digest.any,
    digest.escapes,
    digest.suppressions,
    digest.functions,
    digest.complexFunctions,
    counted && digest.esm ? 1 : 0,
    counted && digest.commonjs ? 1 : 0,
    digest.testCases,
    digest.focusedTests,
  ];
};

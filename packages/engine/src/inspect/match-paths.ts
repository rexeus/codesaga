import { ancestorsOf } from "../universe/ancestors.js";
import { matchesAny } from "../universe/globs.js";

export const pathsMatching = (
  pattern: string,
  paths: ReadonlyArray<string>,
): ReadonlyArray<string> => {
  const target = pattern.replace(/\/+$/u, "");
  if (target === "" || target === ".") {
    return paths;
  }
  const matches = matchesAny([target]);
  return paths.filter((path) =>
    [path, ...ancestorsOf(path)].some((candidate) => matches(candidate)),
  );
};

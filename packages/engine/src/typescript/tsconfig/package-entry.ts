export type PackageSpecifier = {
  readonly name: string;
  readonly subpath: string;
};

export const splitPackageSpecifier = (specifier: string): PackageSpecifier => {
  const segments = specifier.split("/");
  const nameLength = specifier.startsWith("@") ? 2 : 1;
  return {
    name: segments.slice(0, nameLength).join("/"),
    subpath: segments.slice(nameLength).join("/"),
  };
};

const field = (value: unknown, key: string): unknown =>
  typeof value === "object" && value !== null
    ? Reflect.get(value, key)
    : undefined;

const targetsOf = (target: unknown): ReadonlyArray<string> => {
  if (typeof target === "string") {
    return [target];
  }
  return typeof target === "object" && target !== null && !Array.isArray(target)
    ? Object.values(target).flatMap((condition) => targetsOf(condition))
    : [];
};

const patternTargets = (
  exports: object,
  keys: ReadonlyArray<string>,
  key: string,
): ReadonlyArray<string> => {
  for (const candidate of keys) {
    const star = candidate.indexOf("*");
    const prefix = candidate.slice(0, star);
    const suffix = candidate.slice(star + 1);
    if (
      star >= 0 &&
      key.length >= prefix.length + suffix.length &&
      key.startsWith(prefix) &&
      key.endsWith(suffix)
    ) {
      const matched = key.slice(prefix.length, key.length - suffix.length);
      return targetsOf(field(exports, candidate)).map((target) =>
        target.replace("*", matched),
      );
    }
  }
  return [];
};

const exportsFor = (exports: unknown, key: string): ReadonlyArray<string> => {
  if (typeof exports === "string") {
    return key === "." ? [exports] : [];
  }
  if (typeof exports !== "object" || exports === null) {
    return [];
  }
  const keys = Object.keys(exports);
  if (!keys.some((candidate) => candidate.startsWith("."))) {
    return key === "." ? targetsOf(exports) : [];
  }
  const exact = field(exports, key);
  if (exact !== undefined) {
    return targetsOf(exact);
  }
  return patternTargets(exports, keys, key);
};

export const entryCandidates = (
  manifest: unknown,
  subpath: string,
): ReadonlyArray<string> => {
  const mapped = exportsFor(
    field(manifest, "exports"),
    subpath === "" ? "." : `./${subpath}`,
  );
  const tsconfig = field(manifest, "tsconfig");
  const named =
    subpath === "" && typeof tsconfig === "string" ? [tsconfig] : [];
  const plain =
    subpath === ""
      ? ["tsconfig.json"]
      : [subpath, `${subpath}.json`, `${subpath}/tsconfig.json`];
  return [...mapped, ...named, ...plain];
};

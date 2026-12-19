const MANIFEST_NAMES = new Set([
  "package.json",
  "Cargo.toml",
  "go.mod",
  "pyproject.toml",
  "setup.py",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
  "composer.json",
  "Gemfile",
  "mix.exs",
  "deno.json",
  "deno.jsonc",
]);
const MANIFEST_SUFFIX = ".csproj";

const isManifest = (name: string): boolean =>
  MANIFEST_NAMES.has(name) || name.endsWith(MANIFEST_SUFFIX);

export const packageRootsOf = (
  trackedPaths: ReadonlyArray<string>,
): ReadonlyArray<string> => {
  const roots = trackedPaths.flatMap((path) => {
    const slash = path.lastIndexOf("/");
    return isManifest(path.slice(slash + 1))
      ? [slash < 0 ? "." : path.slice(0, slash)]
      : [];
  });
  return [...new Set(roots)].toSorted();
};

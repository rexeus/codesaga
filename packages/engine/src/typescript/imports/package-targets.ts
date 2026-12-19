import type { PackageManifest } from "../ecosystem/read-manifests.js";
import { directoryOf, joinPosix } from "../tsconfig/posix-path.js";
import { sourceFileOf, withoutScriptExtension } from "./source-file.js";

const OUTPUT_DIRECTORIES: ReadonlySet<string> = new Set([
  "dist",
  "build",
  "lib",
  "out",
  "esm",
  "cjs",
  "es",
  "types",
]);

const below = (directory: string, path: string): string | undefined => {
  const joined = joinPosix(directory, path);
  return directory === "" || joined.startsWith(`${directory}/`)
    ? joined
    : undefined;
};

const placesOf = (directory: string, target: string): ReadonlyArray<string> => {
  const relative = withoutScriptExtension(target.replace(/^\.\//u, ""));
  const [first = "", ...rest] = relative.split("/");
  const places = [relative];
  if (rest.length > 0 && OUTPUT_DIRECTORIES.has(first)) {
    places.push(["src", ...rest].join("/"), rest.join("/"));
  }
  return places.flatMap((place) => below(directory, place) ?? []);
};

export const sourceOfTargets = (
  directory: string,
  targets: ReadonlyArray<string>,
  has: (path: string) => boolean,
): string | undefined => {
  for (const target of targets) {
    for (const place of placesOf(directory, target)) {
      const found = sourceFileOf(place, has);
      if (found !== undefined) {
        return found;
      }
    }
  }
  return undefined;
};

export const directoryEntries = (
  manifests: ReadonlyArray<PackageManifest>,
  has: (path: string) => boolean,
): ((directory: string) => string | undefined) => {
  const manifestAt = new Map(
    manifests.map((manifest) => [directoryOf(manifest.path), manifest]),
  );
  return (directory) => {
    const manifest = manifestAt.get(directory);
    return manifest === undefined
      ? undefined
      : sourceOfTargets(directory, manifest.entry.fields, has);
  };
};

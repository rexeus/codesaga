import type { PackageManifest } from "../ecosystem/read-manifests.js";
import { splitPackageSpecifier } from "../tsconfig/package-entry.js";
import { directoryOf, joinPosix } from "../tsconfig/posix-path.js";
import { packageImportsResolver } from "./package-imports.js";
import { directoryEntries } from "./package-targets.js";
import { sourceFileOf } from "./source-file.js";
import { matchAlias } from "./ts-aliases.js";
import type { PathAliases } from "./ts-aliases.js";
import { workspaceResolver } from "./workspace-packages.js";

export type Resolution =
  | { readonly kind: "file"; readonly path: string }
  | { readonly kind: "external" }
  | { readonly kind: "asset" }
  | { readonly kind: "unresolved" };

export type ResolverInputs = {
  readonly files: ReadonlySet<string>;
  readonly manifests: ReadonlyArray<PackageManifest>;
  readonly aliasesFor: (path: string) => PathAliases | undefined;
};

const ASSET_EXTENSIONS: ReadonlySet<string> = new Set([
  "css",
  "scss",
  "sass",
  "less",
  "styl",
  "json",
  "json5",
  "yaml",
  "yml",
  "toml",
  "svg",
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "avif",
  "ico",
  "woff",
  "woff2",
  "ttf",
  "otf",
  "mp3",
  "mp4",
  "webm",
  "wasm",
  "md",
  "mdx",
  "html",
  "graphql",
  "gql",
  "sql",
  "node",
  "vue",
  "svelte",
  "astro",
  "csv",
  "tsv",
  "txt",
]);

const PROTOCOL = /^[a-z][a-z\d+.-]*:/iu;
const QUERY = /[?#].*$/u;

const isRelative = (specifier: string): boolean =>
  specifier === "." ||
  specifier === ".." ||
  specifier.startsWith("./") ||
  specifier.startsWith("../");

const isAsset = (specifier: string): boolean =>
  ASSET_EXTENSIONS.has(specifier.slice(specifier.lastIndexOf(".") + 1));

const FILE = (path: string): Resolution => ({ kind: "file", path });
const EXTERNAL: Resolution = { kind: "external" };
const UNRESOLVED: Resolution = { kind: "unresolved" };

type Bare = {
  readonly has: (path: string) => boolean;
  readonly workspace: ReturnType<typeof workspaceResolver>;
  readonly aliasesFor: ResolverInputs["aliasesFor"];
};

const resolveBare = (
  { has, workspace, aliasesFor }: Bare,
  from: string,
  specifier: string,
): Resolution => {
  const aliases = aliasesFor(from);
  const alias =
    aliases === undefined ? undefined : matchAlias(aliases, specifier);
  const aliased = alias?.locations
    .map((location) => sourceFileOf(location, has))
    .find((found) => found !== undefined);
  if (aliased !== undefined) {
    return FILE(aliased);
  }
  const inBase =
    aliases?.baseUrl === undefined
      ? undefined
      : sourceFileOf(joinPosix(aliases.baseUrl, specifier), has);
  if (inBase !== undefined) {
    return FILE(inBase);
  }
  const { name, subpath } = splitPackageSpecifier(specifier);
  if (workspace.isWorkspace(name)) {
    const entry = workspace.resolve(name, subpath);
    return entry === undefined ? UNRESOLVED : FILE(entry);
  }
  return alias?.isSpecific === true ? UNRESOLVED : EXTERNAL;
};

export const createResolver = ({
  files,
  manifests,
  aliasesFor,
}: ResolverInputs): ((from: string, specifier: string) => Resolution) => {
  const has = (path: string): boolean => files.has(path);
  const bare: Bare = {
    has,
    workspace: workspaceResolver(manifests, has),
    aliasesFor,
  };
  const packageImports = packageImportsResolver(manifests, has);
  const entryOf = directoryEntries(manifests, has);

  return (from, raw) => {
    const specifier = raw.startsWith("#") ? raw : raw.replace(QUERY, "");
    if (PROTOCOL.test(specifier)) {
      return EXTERNAL;
    }
    if (isRelative(specifier)) {
      const found = sourceFileOf(
        joinPosix(directoryOf(from), specifier),
        has,
        entryOf,
      );
      if (found !== undefined) {
        return FILE(found);
      }
      return isAsset(specifier) ? { kind: "asset" } : UNRESOLVED;
    }
    if (specifier.startsWith("#")) {
      return packageImports(from, specifier);
    }
    if (specifier.startsWith("/")) {
      return UNRESOLVED;
    }
    return resolveBare(bare, from, specifier);
  };
};

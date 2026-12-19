import { Order } from "effect";

import { groupBy } from "../collections/group-by.js";

const LANGUAGE_EXTENSIONS: Readonly<Record<string, ReadonlyArray<string>>> = {
  TypeScript: ["ts", "tsx", "mts", "cts"],
  JavaScript: ["js", "jsx", "mjs", "cjs"],
  Vue: ["vue"],
  Svelte: ["svelte"],
  Astro: ["astro"],
  C: ["c", "h"],
  "C++": ["cc", "cpp", "cxx", "hpp", "hh"],
  Rust: ["rs"],
  Go: ["go"],
  Zig: ["zig"],
  Java: ["java"],
  Kotlin: ["kt", "kts"],
  Scala: ["scala"],
  Groovy: ["groovy"],
  "C#": ["cs"],
  "F#": ["fs"],
  Python: ["py"],
  Ruby: ["rb"],
  PHP: ["php"],
  Perl: ["pl"],
  Lua: ["lua"],
  R: ["r"],
  Julia: ["jl"],
  Shell: ["sh", "bash", "zsh"],
  PowerShell: ["ps1"],
  Elixir: ["ex", "exs"],
  Erlang: ["erl"],
  Haskell: ["hs"],
  OCaml: ["ml"],
  Clojure: ["clj"],
  Elm: ["elm"],
  Swift: ["swift"],
  "Objective-C": ["m", "mm"],
  Dart: ["dart"],
  Solidity: ["sol"],
  SQL: ["sql"],
  GraphQL: ["graphql", "gql"],
  "Protocol Buffers": ["proto"],
  HTML: ["html"],
  CSS: ["css"],
  SCSS: ["scss"],
  Less: ["less"],
  Terraform: ["tf"],
};

const LANGUAGE_BY_EXTENSION: ReadonlyMap<string, string> = new Map(
  Object.entries(LANGUAGE_EXTENSIONS).flatMap(([language, extensions]) =>
    extensions.map((extension) => [extension, language] as const),
  ),
);

export const languageOf = (path: string): string | undefined => {
  const extensionStart = path.lastIndexOf(".");
  return extensionStart > path.lastIndexOf("/") + 1
    ? LANGUAGE_BY_EXTENSION.get(path.slice(extensionStart + 1).toLowerCase())
    : undefined;
};

export const isSourceLanguage = (path: string): boolean =>
  languageOf(path) !== undefined;

export const OTHER_LANGUAGE = "Other";

export const languageNameOf = (path: string): string =>
  languageOf(path) ?? OTHER_LANGUAGE;

export type LanguageShare = {
  readonly name: string;
  readonly files: number;
  readonly loc: number;
};

const byLinesThenName = Order.combine(
  Order.flip(
    Order.mapInput(Order.Number, (language: LanguageShare) => language.loc),
  ),
  Order.mapInput(Order.String, (language: LanguageShare) => language.name),
);

export const languageBreakdown = (
  files: ReadonlyArray<{ readonly path: string; readonly loc: number }>,
): ReadonlyArray<LanguageShare> =>
  [...groupBy(files, (file) => languageNameOf(file.path))]
    .map(([name, group]) => ({
      name,
      files: group.length,
      loc: group.reduce((sum, file) => sum + file.loc, 0),
    }))
    .toSorted(byLinesThenName);

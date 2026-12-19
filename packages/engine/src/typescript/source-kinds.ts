import { languageOf } from "../universe/languages.js";

export type ParseOptions = {
  readonly lang: "ts" | "tsx" | "jsx";
  readonly sourceType: "module" | "unambiguous" | "commonjs";
};

const DECLARATION_FILE = /\.d\.[cm]?ts$/iu;

export const isScriptPath = (path: string): boolean => {
  const language = languageOf(path);
  return language === "TypeScript" || language === "JavaScript";
};

export const isTypeScriptPath = (path: string): boolean =>
  languageOf(path) === "TypeScript";

export const isDeclarationPath = (path: string): boolean =>
  DECLARATION_FILE.test(path);

const LANGUAGE_BY_EXTENSION: ReadonlyMap<string, ParseOptions["lang"]> =
  new Map([
    ["ts", "ts"],
    ["mts", "ts"],
    ["cts", "ts"],
    ["tsx", "tsx"],
  ]);

const SOURCE_TYPE_BY_EXTENSION: ReadonlyMap<
  string,
  ParseOptions["sourceType"]
> = new Map([
  ["cjs", "commonjs"],
  ["cts", "commonjs"],
  ["js", "unambiguous"],
  ["jsx", "unambiguous"],
]);

export const parseOptionsOf = (path: string): ParseOptions => {
  const extension = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
  return {
    lang: LANGUAGE_BY_EXTENSION.get(extension) ?? "jsx",
    sourceType: SOURCE_TYPE_BY_EXTENSION.get(extension) ?? "module",
  };
};

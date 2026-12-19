import type { Tri } from "../../report/typescript-strictness.js";
import type { LoadedTsconfig } from "./config-file.js";

const STRICT_PARTS = [
  "alwaysStrict",
  "noImplicitAny",
  "strictNullChecks",
  "strictFunctionTypes",
  "strictBindCallApply",
  "strictPropertyInitialization",
  "noImplicitThis",
  "useUnknownInCatchVariables",
  "strictBuiltinIteratorReturn",
] as const;

type Found =
  | { readonly kind: "set"; readonly value: unknown }
  | { readonly kind: "unknown" }
  | { readonly kind: "unset" };

const UNSET: Found = { kind: "unset" };
const UNKNOWN: Found = { kind: "unknown" };

const lookup = (config: LoadedTsconfig, key: string): Found => {
  const own: unknown = config.options[key];
  if (own !== undefined && own !== null) {
    return { kind: "set", value: own };
  }
  for (const ref of config.extends.toReversed()) {
    const found = ref.config === undefined ? UNKNOWN : lookup(ref.config, key);
    if (found.kind !== "unset") {
      return found;
    }
  }
  return UNSET;
};

const booleanOf = (found: Found, fallback: Tri): Tri => {
  if (found.kind === "unset") {
    return fallback;
  }
  return found.kind === "set" && typeof found.value === "boolean"
    ? found.value
    : "unknown";
};

const stringOf = (found: Found): string | null =>
  found.kind === "set" && typeof found.value === "string" ? found.value : null;

export const explicitFlagOf = (config: LoadedTsconfig, key: string): Tri => {
  const found = lookup(config, key);
  return found.kind === "set" && typeof found.value === "boolean"
    ? found.value
    : "unknown";
};

export type Posture = {
  readonly strict: Tri;
  readonly strictExceptions: ReadonlyArray<string>;
  readonly noUncheckedIndexedAccess: Tri;
  readonly exactOptionalPropertyTypes: Tri;
  readonly noImplicitOverride: Tri;
  readonly verbatimModuleSyntax: Tri;
  readonly isolatedModules: Tri;
  readonly allowJs: Tri;
  readonly checkJs: Tri;
  readonly target: string | null;
  readonly module: string | null;
  readonly moduleResolution: string | null;
};

const exceptionsOf = (
  config: LoadedTsconfig,
  strict: Tri,
): ReadonlyArray<string> =>
  STRICT_PARTS.filter((part) => {
    const found = lookup(config, part);
    return (
      found.kind === "set" &&
      typeof found.value === "boolean" &&
      found.value !== strict
    );
  });

export const postureOf = (
  config: LoadedTsconfig,
  strictByDefault: Tri,
): Posture => {
  const strict = booleanOf(lookup(config, "strict"), strictByDefault);
  const flag = (key: string): Tri => booleanOf(lookup(config, key), false);
  return {
    strict,
    strictExceptions: exceptionsOf(config, strict),
    noUncheckedIndexedAccess: flag("noUncheckedIndexedAccess"),
    exactOptionalPropertyTypes: flag("exactOptionalPropertyTypes"),
    noImplicitOverride: flag("noImplicitOverride"),
    verbatimModuleSyntax: flag("verbatimModuleSyntax"),
    isolatedModules: flag("isolatedModules"),
    allowJs: flag("allowJs"),
    checkJs: flag("checkJs"),
    target: stringOf(lookup(config, "target")),
    module: stringOf(lookup(config, "module")),
    moduleResolution: stringOf(lookup(config, "moduleResolution")),
  };
};

export const chainOf = (config: LoadedTsconfig): ReadonlyArray<string> => {
  const paths = config.extends.flatMap(({ config: base }) =>
    base === undefined ? [] : [...chainOf(base), base.path],
  );
  return [...new Set(paths)];
};

export const unresolvedOf = (config: LoadedTsconfig): ReadonlyArray<string> => {
  const specifiers = config.extends.flatMap(({ specifier, config: base }) =>
    base === undefined ? [specifier] : unresolvedOf(base),
  );
  return [...new Set(specifiers)];
};

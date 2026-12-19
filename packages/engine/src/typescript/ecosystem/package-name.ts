const NODE_BUILTINS = new Set([
  "assert",
  "async_hooks",
  "buffer",
  "child_process",
  "cluster",
  "console",
  "constants",
  "crypto",
  "dgram",
  "diagnostics_channel",
  "dns",
  "domain",
  "events",
  "fs",
  "http",
  "http2",
  "https",
  "inspector",
  "module",
  "net",
  "os",
  "path",
  "perf_hooks",
  "process",
  "punycode",
  "querystring",
  "readline",
  "repl",
  "stream",
  "string_decoder",
  "sys",
  "timers",
  "tls",
  "trace_events",
  "tty",
  "url",
  "util",
  "v8",
  "vm",
  "wasi",
  "worker_threads",
  "zlib",
]);

const PACKAGE_NAME = /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/iu;

type SpecifierTarget =
  | { readonly kind: "builtin"; readonly name: string }
  | { readonly kind: "package"; readonly name: string };

const firstSegment = (specifier: string): string =>
  specifier.split("/")[0] ?? "";

const targetOf = (specifier: string): SpecifierTarget | undefined => {
  if (specifier.startsWith("node:")) {
    const name = firstSegment(specifier.slice("node:".length));
    return name === "" ? undefined : { kind: "builtin", name };
  }
  const name = specifier.startsWith("@")
    ? specifier.split("/").slice(0, 2).join("/")
    : firstSegment(specifier);
  if (NODE_BUILTINS.has(name) && !specifier.startsWith("@")) {
    return { kind: "builtin", name };
  }
  return PACKAGE_NAME.test(name) ? { kind: "package", name } : undefined;
};

const BUN_MODULE = /^bun:[a-z]+$/u;

export const tableKeyOf = (specifier: string): string | undefined => {
  if (BUN_MODULE.test(specifier)) {
    return specifier;
  }
  const target = targetOf(specifier);
  if (target === undefined) {
    return undefined;
  }
  return specifier.startsWith("node:") ? `node:${target.name}` : target.name;
};

export type SpecifierClass =
  | {
      readonly kind: "builtin" | "package" | "undeclared";
      readonly name: string;
    }
  | undefined;

export const classifySpecifier = (
  specifier: string,
  known: ReadonlySet<string>,
): SpecifierClass => {
  const target = targetOf(specifier);
  if (target === undefined) {
    return undefined;
  }
  if (specifier.startsWith("node:")) {
    return { kind: "builtin", name: target.name };
  }
  if (known.has(target.name)) {
    return { kind: "package", name: target.name };
  }
  return {
    kind: target.kind === "builtin" ? "builtin" : "undeclared",
    name: target.name,
  };
};

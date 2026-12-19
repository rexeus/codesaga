import type { FirstParentCommit } from "../../history/first-parent.js";
import type { Trends } from "../../report/typescript-trends.js";
import { isProjectTsconfigPath } from "../../universe/project-files.js";
import { parseTsconfig } from "../tsconfig/config-file.js";
import type { LoadedTsconfig, RawTsconfig } from "../tsconfig/config-file.js";
import { explicitFlagOf } from "../tsconfig/effective-options.js";
import { directoryOf, joinPosix } from "../tsconfig/posix-path.js";

type FlagEvent = Trends["events"][number];

const FLAGS = ["strict", "noUncheckedIndexedAccess"] as const;

const MAX_EXTENDS_DEPTH = 10;

type Configs = ReadonlyMap<string, RawTsconfig>;
type Flags = Readonly<Record<(typeof FLAGS)[number], boolean | "unknown">>;

type ConfigFlags = {
  readonly line: number;
  readonly path: string;
  readonly flags: Flags;
};

type Lines = Map<number, Map<string, RawTsconfig>>;

type ConfigHistory = {
  readonly commits: ReadonlyArray<
    Pick<FirstParentCommit, "time" | "changes" | "line" | "absorbs">
  >;
  readonly texts: ReadonlyMap<string, string>;
};

const resolveExtends = (
  configs: Configs,
  directory: string,
  specifier: string,
): string | undefined => {
  if (!specifier.startsWith(".")) {
    return undefined;
  }
  const target = joinPosix(directory, specifier);
  return [target, `${target}.json`].find((path) => configs.has(path));
};

const load = (
  configs: Configs,
  path: string,
  trail: ReadonlyArray<string> = [],
): LoadedTsconfig | undefined => {
  const raw = configs.get(path);
  if (
    raw === undefined ||
    trail.includes(path) ||
    trail.length >= MAX_EXTENDS_DEPTH
  ) {
    return undefined;
  }
  const directory = directoryOf(path);
  return {
    ...raw,
    path,
    directory,
    extends: raw.extends.map((specifier) => {
      const target = resolveExtends(configs, directory, specifier);
      return {
        specifier,
        config:
          target === undefined
            ? undefined
            : load(configs, target, [...trail, path]),
      };
    }),
  };
};

const flagsOf = (configs: Configs, path: string): Flags | undefined => {
  const config = load(configs, path);
  if (config === undefined) {
    return undefined;
  }
  return {
    strict: explicitFlagOf(config, "strict"),
    noUncheckedIndexedAccess: explicitFlagOf(
      config,
      "noUncheckedIndexedAccess",
    ),
  };
};

const allFlags = (lines: Lines): ReadonlyMap<string, ConfigFlags> =>
  new Map(
    [...lines].flatMap(([line, configs]) =>
      [...configs.keys()].flatMap((path) => {
        const flags = flagsOf(configs, path);
        return flags === undefined
          ? []
          : [[`${line}:${path}`, { line, path, flags }] as const];
      }),
    ),
  );

const dayOf = (seconds: number): string =>
  new Date(seconds * 1000).toISOString().slice(0, 10);

const handedOver = (
  known: ReadonlyMap<string, ConfigFlags>,
  absorbs: ReadonlyArray<number>,
  line: number,
): ReadonlyMap<string, ConfigFlags> => {
  const handed = new Map(known);
  for (const config of known.values()) {
    const key = `${line}:${config.path}`;
    if (absorbs.includes(config.line) && !handed.has(key)) {
      handed.set(key, { ...config, line });
    }
  }
  return handed;
};

const flipsOf = (
  before: ReadonlyMap<string, ConfigFlags>,
  after: ReadonlyMap<string, ConfigFlags>,
  date: string,
): ReadonlyArray<FlagEvent> =>
  [...after]
    .toSorted(([, left], [, right]) => left.path.localeCompare(right.path))
    .flatMap(([key, { line, path, flags }]) =>
      FLAGS.flatMap((flag): Array<FlagEvent> => {
        const to = flags[flag];
        const from = before.get(key)?.flags[flag];
        if (typeof to !== "boolean" || from === "unknown" || from === to) {
          return [];
        }
        const firstOn =
          from === undefined &&
          to &&
          ![...before.values()].some(
            (other) => other.line === line && other.flags[flag] === true,
          );
        return from !== undefined || firstOn
          ? [{ date, path, flag, from: from ?? null, to }]
          : [];
      }),
    );

const withText = (
  lines: Lines,
  version: {
    readonly line: number;
    readonly path: string;
    readonly oid?: string;
  },
  texts: ReadonlyMap<string, string>,
): void => {
  const { line, path, oid } = version;
  const text = oid === undefined ? undefined : texts.get(oid);
  const raw = text === undefined ? undefined : parseTsconfig(text);
  const configs = lines.get(line) ?? new Map<string, RawTsconfig>();
  lines.set(line, configs);
  if (raw === undefined) {
    configs.delete(path);
  } else {
    configs.set(path, raw);
  }
};

export const flagEventsOf = (
  history: ConfigHistory,
): ReadonlyArray<FlagEvent> => {
  const lines: Lines = new Map();
  let known = allFlags(lines);
  const events: Array<FlagEvent> = [];
  for (const { time, changes, line = 0, absorbs = [] } of history.commits) {
    const own = changes.filter(({ path }) => isProjectTsconfigPath(path));
    const before = handedOver(known, absorbs, line);
    for (const absorbed of absorbs) {
      lines.delete(absorbed);
    }
    for (const { path, oid } of own) {
      withText(
        lines,
        { line, path, ...(oid === undefined ? {} : { oid }) },
        history.texts,
      );
    }
    if (own.length > 0 || absorbs.length > 0) {
      const next = allFlags(lines);
      events.push(...flipsOf(before, next, dayOf(time)));
      known = next;
    }
  }
  return events;
};

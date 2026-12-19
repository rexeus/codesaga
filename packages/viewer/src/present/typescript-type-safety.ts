import { formatShareExact } from "./code-stats.js";
import { formatCount, formatNoun, formatPerThousand } from "./format.js";
import type { TypeScriptDeepDive } from "./typescript-summary.js";

type TypeSafety = NonNullable<TypeScriptDeepDive["typeSafety"]>;
type Part = TypeSafety["production"];
type Count = keyof Part["counts"];

const ESCAPE_KINDS: readonly {
  readonly key: Count;
  readonly label: string;
  readonly entity: string;
}[] = [
  { key: "anyOutsideAssertions", label: "Explicit any", entity: "slot-1" },
  { key: "assertionChains", label: "Type assertions", entity: "slot-2" },
  { key: "nonNull", label: "Non-null assertions", entity: "slot-3" },
  { key: "tsExpectError", label: "@ts-expect-error", entity: "slot-4" },
  { key: "tsIgnore", label: "@ts-ignore", entity: "slot-5" },
  { key: "tsNocheck", label: "@ts-nocheck", entity: "slot-6" },
  { key: "lintDisables", label: "Lint disables", entity: "slot-7" },
];

export type EscapeSet = {
  readonly label: string;
  readonly rate: string;
  readonly caption: string;
  readonly fileShare: string;
  readonly segments: readonly {
    readonly label: string;
    readonly entity: string;
    readonly count: number;
  }[];
};

const escapeSet = (label: string, part: Part): EscapeSet | null =>
  part.files === 0
    ? null
    : {
        label,
        rate: formatPerThousand(part.escapesPer1000),
        caption: `${formatNoun(part.escapes, "site")} in ${formatNoun(part.lines, "line")} of ${formatNoun(part.files, "file")}`,
        fileShare: `${formatShareExact(part.filesWithEscape, part.files)} of the files have one`,
        segments: ESCAPE_KINDS.map(({ key, label: kind, entity }) => ({
          label: kind,
          entity,
          count: part.counts[key],
        })),
      };

export const escapeSets = ({ production, tests }: TypeSafety): EscapeSet[] =>
  [escapeSet("Production code", production), escapeSet("Tests", tests)].filter(
    (set) => set !== null,
  );

export type KindRow = {
  readonly label: string;
  readonly entity: string;
  readonly production: Cell;
  readonly tests: Cell | null;
};

type Cell = { readonly count: string; readonly rate: string };

const cellOf = (part: Part, key: Count): Cell => ({
  count: formatCount(part.counts[key]),
  rate: formatPerThousand(part.per1000[key]),
});

export const kindRows = ({ production, tests }: TypeSafety): KindRow[] =>
  ESCAPE_KINDS.map(({ key, label, entity }) => ({
    label,
    entity,
    production: cellOf(production, key),
    tests: tests.files === 0 ? null : cellOf(tests, key),
  }));

export type CounterpartRow = {
  readonly label: string;
  readonly note: string;
  readonly cell: Cell;
};

const COUNTERPARTS: readonly {
  readonly key: Count;
  readonly label: string;
  readonly note: string;
}[] = [
  {
    key: "unknown",
    label: "unknown",
    note: "the type that must be checked before use",
  },
  {
    key: "satisfies",
    label: "satisfies",
    note: "checks a value without widening its type",
  },
  {
    key: "typePredicates",
    label: "Type predicates",
    note: "x is T, narrowing with a function",
  },
  {
    key: "any",
    label: "any keywords",
    note: "every one, whether it is an escape or not",
  },
  {
    key: "asAny",
    label: "as any",
    note: "casts to any; one site each",
  },
  {
    key: "doubleAssertions",
    label: "as unknown as T",
    note: "casts through a second type; one site each",
  },
  {
    key: "benignAny",
    label: "any with no better type",
    note: "rest parameters and generic constraints; not an escape",
  },
];

export const counterpartRows = ({ production }: TypeSafety): CounterpartRow[] =>
  COUNTERPARTS.map(({ key, label, note }) => ({
    label,
    note,
    cell: cellOf(production, key),
  }));

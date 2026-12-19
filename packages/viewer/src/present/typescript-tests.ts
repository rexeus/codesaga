import { formatShareExact } from "./code-stats.js";
import { formatCount, formatNoun } from "./format.js";
import type { TypeScriptDeepDive } from "./typescript-summary.js";

type Tests = NonNullable<TypeScriptDeepDive["tests"]>;

const ASSERTION_LABELS = ["none", "1", "2–3", "4 or more"];
const ASSERTION_ENTITIES = ["slot-other", "slot-1", "slot-3", "slot-7"];

type TestFact = { readonly label: string; readonly count: string };

export type TestsView = {
  readonly headline: string;
  readonly frameworks: string;
  readonly assertionSegments: readonly {
    readonly label: string;
    readonly count: number;
    readonly share: string;
    readonly entity: string;
  }[];
  readonly marks: readonly TestFact[];
  readonly focusedFiles: readonly string[];
  readonly focusedMore: string | null;
};

export const testsView = ({
  files,
  frameworks,
  cases,
  assertions,
  skipped,
  focused,
  todo,
  parameterized,
  snapshots,
  typeTests,
  focusedFiles,
  focusedFileCount,
}: Tests): TestsView => {
  const withBody = assertions.reduce((sum, count) => sum + count, 0);
  return {
    headline: `${formatNoun(cases, "case")} in ${formatNoun(files, "file")}`,
    frameworks:
      frameworks.length === 0
        ? "No test framework detected"
        : frameworks.join(", "),
    assertionSegments: ASSERTION_LABELS.map((label, index) => ({
      label,
      count: assertions[index] ?? 0,
      share: formatShareExact(assertions[index] ?? 0, withBody),
      entity: ASSERTION_ENTITIES[index] ?? "slot-other",
    })),
    marks: [
      { label: "Parameterized (each)", count: formatCount(parameterized) },
      { label: "Skipped", count: formatCount(skipped) },
      { label: "Focused (only)", count: formatCount(focused) },
      { label: "Todo", count: formatCount(todo) },
      { label: "Snapshot checks", count: formatCount(snapshots) },
      { label: "Type tests", count: formatCount(typeTests) },
    ],
    focusedFiles,
    focusedMore:
      focusedFileCount > focusedFiles.length
        ? `and ${formatNoun(focusedFileCount - focusedFiles.length, "more file")}`
        : null,
  };
};

export const testsTeaser = ({
  files,
  cases,
  skipped,
  focused,
}: Tests): string => {
  const marked = [
    ...(skipped === 0 ? [] : [`${formatCount(skipped)} skipped`]),
    ...(focused === 0 ? [] : [`${formatCount(focused)} focused`]),
  ];
  return [formatNoun(files, "file"), formatNoun(cases, "case"), ...marked].join(
    " · ",
  );
};

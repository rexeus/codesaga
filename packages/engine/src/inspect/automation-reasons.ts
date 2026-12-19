import type { ClassifiedCommit } from "../automation/classify.js";
import { groupBy } from "../collections/group-by.js";

const MAX_TOOLS = 3;

const percent = (part: number, whole: number): string => {
  const value = (part / whole) * 100;
  return value < 0.5 ? "<1%" : `${Math.round(value)}%`;
};

const toolsOf = (commits: ReadonlyArray<ClassifiedCommit>): string =>
  [
    ...groupBy(
      commits.flatMap(({ tools }) => tools),
      (tool) => tool,
    ),
  ]
    .toSorted(
      ([a, own], [b, other]) => other.length - own.length || a.localeCompare(b),
    )
    .slice(0, MAX_TOOLS)
    .map(([tool]) => tool)
    .join(", ");

const reasonFor = (
  commits: ReadonlyArray<ClassifiedCommit>,
  total: number,
  verb: string,
): ReadonlyArray<string> =>
  commits.length === 0
    ? []
    : [
        `${percent(commits.length, total)} of ${total} commits in the window were ${verb} ${toolsOf(commits)}`,
      ];

export const automationReasons = (
  commits: ReadonlyArray<ClassifiedCommit>,
): ReadonlyArray<string> => [
  ...reasonFor(
    commits.filter(
      ({ class: commitClass }) => commitClass === "agent-assisted",
    ),
    commits.length,
    "co-authored by",
  ),
  ...reasonFor(
    commits.filter(({ class: commitClass }) => commitClass === "agent"),
    commits.length,
    "authored by",
  ),
];

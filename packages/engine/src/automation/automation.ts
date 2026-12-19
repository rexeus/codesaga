import { Order } from "effect";

import { monthOf, monthsOf } from "../activity/buckets.js";
import type { TimeRange } from "../analyze/analysis-window.js";
import { groupBy } from "../collections/group-by.js";
import type { Report } from "../report/report.js";
import type { ClassifiedCommit } from "./classify.js";

type AutomationInput = {
  readonly commits: ReadonlyArray<ClassifiedCommit>;
  readonly window: TimeRange;
};

type Totals = Report["automation"]["totals"];
type Tool = Report["automation"]["tools"][number];

const countOf = (
  commits: ReadonlyArray<ClassifiedCommit>,
  commitClass: ClassifiedCommit["class"],
): number => commits.filter((commit) => commit.class === commitClass).length;

export const totalsOf = (commits: ReadonlyArray<ClassifiedCommit>): Totals => ({
  human: countOf(commits, "human"),
  agentAssisted: countOf(commits, "agent-assisted"),
  agent: countOf(commits, "agent"),
  bot: countOf(commits, "bot"),
});

export const aiShareOf = ({
  human,
  agentAssisted,
  agent,
  bot,
}: Totals): number => {
  const all = human + agentAssisted + agent + bot;
  return all === 0 ? 0 : (agent + agentAssisted) / all;
};

const byCommitsThenName = Order.combine(
  Order.flip(
    Order.mapInput(Order.Number, (tool: Tool) => tool.authored + tool.assisted),
  ),
  Order.mapInput(Order.String, (tool: Tool) => tool.name),
);

const newestNameOf = (
  commits: ReadonlyArray<{ readonly tool: string; readonly time: number }>,
): string =>
  commits.reduce((newest, commit) =>
    commit.time >= newest.time ? commit : newest,
  ).tool;

const toolsOf = (
  commits: ReadonlyArray<ClassifiedCommit>,
): Report["automation"]["tools"] =>
  [
    ...groupBy(
      commits.flatMap((commit) =>
        commit.tools.map((tool) => ({ ...commit, tool })),
      ),
      (commit) => commit.tool.toLowerCase(),
    ).values(),
  ]
    .map((own): Tool => ({
      name: newestNameOf(own),
      kind: countOf(own, "bot") > 0 ? "bot" : "agent",
      authored: countOf(own, "agent") + countOf(own, "bot"),
      assisted: countOf(own, "agent-assisted"),
    }))
    .toSorted(byCommitsThenName);

export const automation = ({
  commits,
  window,
}: AutomationInput): Report["automation"] => {
  const byMonth = groupBy(commits, (commit) => monthOf(commit.time));
  return {
    totals: totalsOf(commits),
    months: monthsOf(window).map((month) =>
      Object.assign({ month }, totalsOf(byMonth.get(month) ?? [])),
    ),
    tools: toolsOf(commits),
  };
};

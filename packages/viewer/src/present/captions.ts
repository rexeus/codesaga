import { formatCount } from "./format.js";

type Resolution = "weeks" | "months";

const unitOf = (resolution: Resolution): string =>
  resolution === "weeks" ? "week" : "month";

export const commitsTitle = (resolution: Resolution): string =>
  `Commits per ${unitOf(resolution)}`;

export const churnTitle = (resolution: Resolution): string =>
  `Lines changed per ${unitOf(resolution)}`;

export const commitsSubtitle = (
  resolution: Resolution,
  buckets: number,
  average: number,
  recentEmphasised: boolean,
): string => {
  const unit = unitOf(resolution);
  const count = `${formatCount(buckets)} ${unit}s`;
  const recent = recentEmphasised ? ", last 12 highlighted" : "";
  return `${count}${recent}. The dashed line is the average of ${formatCount(Math.round(average))} a ${unit}.`;
};

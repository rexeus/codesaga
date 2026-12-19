import { escapeForTerminal } from "../escape.js";
import { columnWidth, graphemeClusters } from "./columns.js";
import type { Style } from "./style.js";

const LABEL_WIDTH = 27;
export const MAX_NAME_WIDTH = 24;

export const fitEscaped = (text: string, width: number): string => {
  const clusters = graphemeClusters(text)
    .map((cluster) => escapeForTerminal(cluster))
    .map((cluster) => ({ text: cluster, columns: columnWidth(cluster) }));
  const total = clusters.reduce((sum, { columns }) => sum + columns, 0);
  if (total <= width) {
    return clusters.map(({ text: cluster }) => cluster).join("");
  }
  let kept = "";
  let columns = 0;
  for (const cluster of clusters) {
    if (columns + cluster.columns > width - 1) {
      break;
    }
    kept += cluster.text;
    columns += cluster.columns;
  }
  return `${kept}…`;
};

export const section = (
  label: string,
  lines: ReadonlyArray<string>,
  style: Style,
): ReadonlyArray<string> =>
  lines.map((line, index) =>
    index === 0
      ? `${style.bold(label.padEnd(LABEL_WIDTH))}${line}`
      : `${" ".repeat(LABEL_WIDTH)}${line}`,
  );

export const labelledTable = (
  label: string,
  rowLabels: ReadonlyArray<string>,
  table: ReadonlyArray<string>,
  style: Style,
): ReadonlyArray<string> => {
  const labels = [
    style.bold(label.padEnd(LABEL_WIDTH)),
    ...rowLabels.map((rowLabel) => `  ${rowLabel}`.padEnd(LABEL_WIDTH)),
  ];
  return table.map((line, index) => `${labels[index] ?? ""}${line}`);
};

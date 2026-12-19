import type { Report } from "@codesaga/engine";

import { count, plural, share } from "./format.js";
import { section } from "./layout.js";
import type { Style } from "./style.js";

const SEPARATOR = " · ";

const figure = (value: number): string => count(Math.round(value * 10) / 10);

const indentation = ({ indent }: Report["stats"]["style"]): string => {
  if (indent.tabsShare === 0 && indent.spacesShare === 0) {
    return "no indentation";
  }
  return indent.tabsShare > indent.spacesShare
    ? "tabs"
    : plural(indent.width, "space");
};

export const statsLines = (
  { stats }: Report,
  style: Style,
): ReadonlyArray<string> => {
  if (stats.files === 0) {
    return section("Stats", ["no code files"], style);
  }
  return section(
    "Stats",
    [
      [
        plural(stats.files, "file"),
        plural(stats.codeLines, "line"),
        `${share(stats.tests.files, stats.files)} tests`,
      ].join(SEPARATOR),
      [
        `median file ${plural(Math.round(stats.fileLength.median), "line")}`,
        `${figure(stats.churn.median)} revisions per file`,
        `${stats.complexity.perLine.toFixed(2)} indentation levels per line`,
      ].join(SEPARATOR),
      [
        indentation(stats.style),
        `lines ${figure(stats.style.lineLength.median)} median, ${figure(stats.style.lineLength.p90)} p90`,
        `${share(stats.style.commentLines.lines, stats.codeLines)} comments`,
      ].join(SEPARATOR),
    ],
    style,
  );
};

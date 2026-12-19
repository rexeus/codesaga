import { h } from "./dom.js";
import { bindTooltip } from "./tooltip.js";

export const card = (
  title: string,
  subtitle: string,
  ...content: readonly Node[]
): HTMLElement =>
  h(
    "section",
    "card chart",
    h(
      "div",
      "chart-head",
      h(
        "div",
        "",
        h("h3", "chart-title", title),
        h("p", "chart-sub", subtitle),
      ),
    ),
    ...content,
  );

export const weightedSegment = (
  weight: number,
  entity: string,
  tip: string,
): HTMLElement => {
  const segment = h("i", entity);
  segment.style.flex = `${Math.max(weight, 0.0001)} 1 0`;
  bindTooltip(segment, { title: tip, rows: [] });
  return segment;
};

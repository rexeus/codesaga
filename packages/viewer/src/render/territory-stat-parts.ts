import type { Comparison } from "../present/code-stats.js";
import type { IconName } from "../present/icons.js";
import { h } from "./dom.js";
import { icon } from "./icons.js";

export const labelled = (glyph: IconName, label: string): HTMLElement =>
  h("div", "slabel", icon(glyph, 14, 2), label);

export const item = (
  glyph: IconName,
  label: string,
  ...body: readonly Node[]
): HTMLElement => h("div", "sitem", labelled(glyph, label), ...body);

export const caption = (...content: readonly (Node | string)[]): HTMLElement =>
  h("div", "cap", ...content);

export const percentOf = (fraction: number): string => `${fraction * 100}%`;

export const comparisonBar = (
  { value, reference }: Comparison,
  description: string,
): HTMLElement => {
  const fill = h("i", "fill");
  fill.style.width = percentOf(value);
  const mark = h("i", "ref");
  mark.style.left = percentOf(reference);
  const bar = h("div", "cmp", fill, mark);
  bar.setAttribute("role", "img");
  bar.setAttribute("aria-label", description);
  return bar;
};

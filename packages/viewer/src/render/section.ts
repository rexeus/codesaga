import { SECTION_ICONS } from "../present/sections.js";
import type { SectionId } from "../present/sections.js";
import { h } from "./dom.js";
import { icon } from "./icons.js";

export const section = (
  id: SectionId,
  eyebrow: string,
  title: string,
  description: string | readonly (Node | string)[],
  ...content: readonly Node[]
): HTMLElement => {
  const block = h(
    "section",
    "block",
    h(
      "div",
      "sec-head",
      h(
        "div",
        "",
        h("div", "eyebrow", icon(SECTION_ICONS[id], 15, 2), eyebrow),
        h("h2", "", title),
      ),
      h(
        "p",
        "",
        ...(typeof description === "string" ? [description] : description),
      ),
    ),
    ...content,
  );
  block.id = id;
  return block;
};

export const panel = (...content: readonly Node[]): HTMLElement =>
  h("div", "card panel", ...content);

export const legendItem = (
  entity: string,
  name: string,
  figure?: string,
): HTMLElement =>
  h(
    "li",
    "",
    h("span", `swatch ${entity}`),
    h("span", "", name),
    ...(figure === undefined ? [] : [h("strong", "", figure)]),
  );

export const legend = (...items: readonly HTMLElement[]): HTMLElement =>
  h("ul", "legend", ...items);

export const tableView = (build: () => readonly Node[]): HTMLElement => {
  const details = h("details", "table-view", h("summary", "", "Table view"));
  details.addEventListener(
    "toggle",
    () => {
      details.append(...build());
    },
    { once: true },
  );
  return details;
};

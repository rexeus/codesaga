import { h } from "./dom.js";
import { icon } from "./icons.js";

export const foldCard = (
  title: string,
  subtitle: string,
  teaser: string,
  ...content: readonly Node[]
): HTMLElement =>
  h(
    "details",
    "card fold",
    h(
      "summary",
      "fold-head",
      h(
        "div",
        "fold-title",
        h("h3", "chart-title", title),
        h("p", "chart-sub", subtitle),
        h("p", "fold-teaser", teaser),
      ),
      h("span", "fold-chevron", icon("chevron-down", 16, 2)),
    ),
    h("div", "fold-body", ...content),
  );

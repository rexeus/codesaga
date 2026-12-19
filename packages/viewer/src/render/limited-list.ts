import { showAllLabel, visibleRows } from "../present/row-limit.js";
import type { RowLimit } from "../present/row-limit.js";
import { h } from "./dom.js";

export const limitedList = <Row>(
  rows: readonly Row[],
  limit: RowLimit,
  className: string,
  build: (row: Row) => HTMLElement,
): HTMLElement => {
  const list = h("div", className);
  const more = h("button", "show-all", showAllLabel(rows.length, limit));
  more.type = "button";
  const draw = (showAll: boolean): void => {
    const shown = visibleRows(rows, limit, showAll);
    list.replaceChildren(...shown.map((row) => build(row)));
    more.hidden = shown.length === rows.length;
  };
  more.addEventListener("click", () => {
    draw(true);
    more.hidden = true;
    const firstNew = list.children[limit.rows];
    if (firstNew instanceof HTMLElement) {
      firstNew.tabIndex = -1;
      firstNew.focus();
    }
  });
  draw(false);
  return h("div", "limited", list, more);
};

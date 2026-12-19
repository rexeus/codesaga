import type { Report } from "@codesaga/engine";

import { formatCount, formatNoun } from "../present/format.js";
import type { IconName } from "../present/icons.js";
import type { TerritoryView } from "../present/territories.js";
import { breakAfterSlashes, h } from "./dom.js";
import { icon } from "./icons.js";
import { bindTooltip } from "./tooltip.js";

export type TreeControls = {
  readonly report: Report;
  readonly solo: boolean;
  readonly detail: number;
  readonly isStatsOpen: (key: string) => boolean;
  readonly toggleOpen: (key: string) => void;
  readonly toggleStats: (key: string) => void;
  readonly showDetail: (detail: number, focus: string) => void;
  readonly languageEntity: (language: string) => string;
};

const TRUCK_HINT =
  "People who must leave before more than half of the files have no expert";

const KIND_ICONS: Record<TerritoryView["node"]["kind"], IconName> = {
  package: "package",
  folder: "folder",
  other: "files",
};

const KIND_LABELS: Record<TerritoryView["node"]["kind"], string> = {
  package: "Package",
  folder: "Folder",
  other: "Other files",
};

export const focusable = <Element extends HTMLElement>(
  element: Element,
  id: string,
): Element => {
  element.dataset["focus"] = id;
  return element;
};

export const kindChip = ({ node, file }: TerritoryView): HTMLElement => {
  const label = file ? "File" : KIND_LABELS[node.kind];
  const chip = h(
    "span",
    "tkind",
    icon(file ? "file" : KIND_ICONS[node.kind], 15),
  );
  chip.title = label;
  chip.setAttribute("role", "img");
  chip.setAttribute("aria-label", label);
  return chip;
};

export const pathTitle = ({
  parent,
  leaf,
  other,
}: TerritoryView): HTMLElement => {
  if (other) {
    return h(
      "span",
      "path",
      h("b", "", "Other files"),
      ...(leaf === "/ (root)"
        ? []
        : [h("span", "of", " in ", ...breakAfterSlashes(`${parent}${leaf}`))]),
    );
  }
  return h(
    "span",
    "path",
    ...breakAfterSlashes(parent),
    ...(parent === "" ? [] : [document.createElement("wbr")]),
    h("b", "", ...breakAfterSlashes(leaf)),
  );
};

export const metaLine = ({
  files,
  share,
  changed,
}: TerritoryView): HTMLElement =>
  h(
    "div",
    "meta",
    h("b", "", formatNoun(files, "file")),
    ` · ${share} of the files · changed ${changed}`,
  );

export const truckPill = ({
  truckFactor,
  risk,
}: TerritoryView): HTMLElement => {
  const pill = h(
    "span",
    `pill${risk === "none" ? "" : ` ${risk === "crit" ? "crit" : "warn"}`}`,
    icon("truck", 13),
    `Truck factor ${truckFactor}`,
  );
  pill.tabIndex = 0;
  bindTooltip(pill, { title: "Truck factor", rows: [], text: TRUCK_HINT });
  return pill;
};

type Toggle = {
  readonly label: string;
  readonly expanded: boolean;
  readonly onClick: () => void;
  readonly focus: string;
  readonly glyph?: IconName;
};

export const toggleButton = ({
  label,
  expanded,
  onClick,
  focus,
  glyph,
}: Toggle): HTMLButtonElement => {
  const button = h(
    "button",
    "mini",
    ...(glyph === undefined ? [] : [icon(glyph, 13, 2)]),
    label,
    icon(expanded ? "chevron-up" : "chevron-down", 15, 2),
  );
  button.type = "button";
  button.setAttribute("aria-expanded", String(expanded));
  button.addEventListener("click", onClick);
  return focusable(button, focus);
};

export const insideLine = ({ inside }: TerritoryView): HTMLElement | null =>
  inside === null
    ? null
    : h(
        "div",
        "inside",
        icon("split", 14, 2),
        h("span", "", `${formatCount(inside.count)} territories inside`),
        h(
          "span",
          "chips-mini",
          ...inside.names.map((name) => h("span", "mc", name)),
          ...(inside.more === 0
            ? []
            : [h("span", "mc more", `+${inside.more}`)]),
        ),
      );

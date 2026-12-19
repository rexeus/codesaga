import {
  describeReading,
  moveFocus,
  resumeCell,
} from "../present/chart-focus.js";
import type { Grid } from "../present/chart-focus.js";
import { byId } from "./dom.js";
import { hideTooltip, showTooltip } from "./tooltip.js";
import type { TooltipContent } from "./tooltip.js";

export type Stops = {
  readonly grid: Grid;
  readonly start: number;
  readonly areas: readonly SVGElement[];
  readonly content: (index: number) => TooltipContent;
  readonly mark?: (index: number | null) => void;
};

type Visit = {
  readonly cell: () => number | null;
  readonly resume: (cell: number | null) => void;
};

const visits = new WeakMap<Element, Visit>();

export const visitedCell = (chart: Element): number | null =>
  visits.get(chart)?.cell() ?? null;

export const resumeAt = (chart: Element, cell: number | null): void => {
  visits.get(chart)?.resume(cell);
};

const announce = (text: string): void => {
  byId("chart-status", HTMLElement).textContent = text;
};

export const makeReachable = (svg: SVGElement, stops: Stops): void => {
  const { areas, mark } = stops;
  let current = stops.start;
  let visited = false;

  const clear = (): void => {
    areas[current]?.classList.remove("active");
    mark?.(null);
    hideTooltip();
    announce("");
  };
  const reveal = (index: number): void => {
    const area = areas[index];
    if (area === undefined) {
      return;
    }
    areas[current]?.classList.remove("active");
    current = index;
    visited = true;
    area.classList.add("active");
    mark?.(index);
    const box = area.getBoundingClientRect();
    const content = stops.content(index);
    showTooltip(content, {
      clientX: box.left + box.width / 2,
      clientY: box.top + box.height / 2,
    });
    announce(describeReading(content));
  };

  visits.set(svg, {
    cell: () => (visited ? current : null),
    resume: (cell) => {
      current = resumeCell(cell, areas.length, stops.start);
      visited = cell !== null;
    },
  });
  svg.tabIndex = 0;
  svg.addEventListener("focus", () => {
    if (svg.matches(":focus-visible")) {
      reveal(current);
    }
  });
  svg.addEventListener("blur", clear);
  svg.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      clear();
      return;
    }
    if (event.altKey || event.metaKey) {
      return;
    }
    const next = moveFocus(current, stops.grid, event.key, event.ctrlKey);
    if (next !== null) {
      event.preventDefault();
      reveal(next);
    }
  });
};

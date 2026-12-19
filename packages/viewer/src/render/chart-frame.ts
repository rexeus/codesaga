import { PLOT_ORIGIN } from "../layout/plot.js";
import type { Size, Tick } from "../layout/plot.js";
import { h, s } from "./dom.js";
import { makeReachable, resumeAt, visitedCell } from "./keyboard.js";
import type { Stops } from "./keyboard.js";

export const valueAxis = (
  ticks: readonly Tick[],
  width: number,
): SVGElement[] =>
  ticks.flatMap(({ position, label }) => {
    const text = s("text", {
      class: "tick-label",
      x: -8,
      y: position,
      "text-anchor": "end",
      dy: "0.32em",
    });
    text.textContent = label;
    return [
      s("line", {
        class: "grid",
        x1: 0,
        x2: width,
        y1: position,
        y2: position,
      }),
      text,
    ];
  });

export const timeAxis = (
  ticks: readonly Tick[],
  height: number,
): SVGElement[] =>
  ticks.map(({ position, label }) => {
    const text = s("text", {
      class: "tick-label",
      x: position,
      y: height + 16,
      "text-anchor": "middle",
    });
    text.textContent = label;
    return text;
  });

const KEYBOARD_HINT =
  "Focus the chart and use the arrow keys, Home and End to read its values.";

export type Plot = {
  readonly marks: readonly SVGElement[];
  readonly stops?: Stops;
};

export const chartSvg = (
  size: Size,
  description: string,
  plot?: Plot,
): SVGElement => {
  const marks = plot?.marks ?? [];
  const stops = plot?.stops;
  const reachable = stops !== undefined && stops.areas.length > 0;
  const svg = s(
    "svg",
    {
      width: size.width,
      height: size.height,
      viewBox: `0 0 ${size.width} ${size.height}`,
      role: reachable ? "application" : "img",
      ...(reachable ? { "aria-roledescription": "chart" } : {}),
      "aria-label": reachable
        ? `${description}. ${KEYBOARD_HINT}`
        : description,
    },
    s("g", { transform: `translate(${PLOT_ORIGIN.x} ${PLOT_ORIGIN.y})` }),
  );
  svg.firstElementChild?.append(...marks);
  if (reachable) {
    makeReachable(svg, stops);
  }
  return svg;
};

export const responsiveChart = (
  host: HTMLElement,
  draw: (width: number) => SVGElement,
): (() => void) => {
  let drawnWidth = 0;
  const render = (): void => {
    const width = Math.floor(host.clientWidth);
    if (width === drawnWidth || width === 0) {
      return;
    }
    drawnWidth = width;
    const hadFocus = host.contains(document.activeElement);
    const visited = host.firstElementChild
      ? visitedCell(host.firstElementChild)
      : null;
    const chart = draw(width);
    resumeAt(chart, visited);
    host.replaceChildren(chart);
    if (hadFocus) {
      chart.focus();
    }
  };
  new ResizeObserver(render).observe(host);
  render();
  return () => {
    drawnWidth = 0;
    render();
  };
};

export const chartFigure = (
  title: string,
  subtitle: string,
  ...headExtras: readonly Node[]
): {
  figure: HTMLElement;
  host: HTMLElement;
  caption: HTMLElement;
  note: HTMLElement;
} => {
  const host = h("div", "chart-host");
  const caption = h("figcaption", "chart-title", title);
  const note = h("p", "chart-sub", subtitle);
  const figure = h(
    "figure",
    "card chart",
    h("div", "chart-head", h("div", "", caption, note), ...headExtras),
    host,
  );
  return { figure, host, caption, note };
};

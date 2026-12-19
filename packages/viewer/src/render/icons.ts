import type { IconName } from "../present/icons.js";
import { s } from "./dom.js";
import { lucideShapes } from "./lucide-shapes.js";

export const icon = (
  name: IconName,
  size = 18,
  strokeWidth = 1.8,
): SVGElement =>
  s(
    "svg",
    {
      class: "lucide",
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": strokeWidth,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    ...lucideShapes[name].map(([tag, attributes]) => s(tag, attributes)),
  );

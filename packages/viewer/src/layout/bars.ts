import type { Zone } from "./plot.js";

export type Bar = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly radius: number;
  readonly direction: "up" | "down";
};

const BAR_RADIUS = 4;
const DEFAULT_MAX_WIDTH = 16;
const BAR_GAP = 2;
const MIN_GAPPED_STEP = 6;

export const barInZone = (
  { x, width: zoneWidth }: Zone,
  [top, bottom]: readonly [number, number],
  direction: Bar["direction"],
  maxWidth = DEFAULT_MAX_WIDTH,
): Bar => {
  const gap = zoneWidth >= MIN_GAPPED_STEP ? BAR_GAP : 0;
  const width = Math.max(1, Math.min(maxWidth, zoneWidth - gap));
  const height = bottom - top;
  return {
    x: x + (zoneWidth - width) / 2,
    y: top,
    width,
    height,
    radius: Math.min(BAR_RADIUS, width / 2, height),
    direction,
  };
};

export const barPath = (bar: Bar): string => {
  const { x, y, width, height, radius: r, direction } = bar;
  const right = x + width;
  if (direction === "up") {
    return `M${x},${y + height}V${y + r}a${r},${r} 0 0 1 ${r},${-r}H${right - r}a${r},${r} 0 0 1 ${r},${r}V${y + height}Z`;
  }
  return `M${x},${y}V${y + height - r}a${r},${r} 0 0 0 ${r},${r}H${right - r}a${r},${r} 0 0 0 ${r},${-r}V${y}Z`;
};

export type Size = { readonly width: number; readonly height: number };

export type Tick = { readonly position: number; readonly label: string };

export type Zone = { readonly x: number; readonly width: number };

const MARGIN = { top: 14, right: 6, bottom: 26, left: 38 } as const;

export const PLOT_ORIGIN = { x: MARGIN.left, y: MARGIN.top } as const;

export const plotSize = ({ width, height }: Size): Size => ({
  width: Math.max(0, width - MARGIN.left - MARGIN.right),
  height: Math.max(0, height - MARGIN.top - MARGIN.bottom),
});

export const chartSizeFor = (width: number, plotHeight: number): Size => ({
  width,
  height: plotHeight + MARGIN.top + MARGIN.bottom,
});

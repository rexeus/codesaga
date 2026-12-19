import type { Report } from "@codesaga/engine";

import { formatCount, formatPercent } from "./format.js";

export type CodeStats = Report["stats"];

export const formatWhole = (value: number): string =>
  formatCount(Math.round(value));

export const formatLevels = (value: number): string => value.toFixed(2);

export const formatShare = (part: number, whole: number): string => {
  const share = part / Math.max(1, whole);
  return part > 0 && share < 0.005 ? "<1%" : formatPercent(share);
};

export const formatShareExact = (part: number, whole: number): string => {
  if (whole <= 0 || part <= 0) {
    return "0%";
  }
  if (part >= whole) {
    return "100%";
  }
  const share = part / whole;
  if (share < 0.005) {
    return "<1%";
  }
  const rounded = Math.round(share * 100);
  return rounded >= 100 ? ">99%" : `${rounded}%`;
};

const TAIL_STEPS = 2;

export const pathTail = (path: string): string =>
  path.split("/").slice(-TAIL_STEPS).join("/");

export type Indentation = {
  readonly headline: string;
  readonly split: string;
  readonly spacesShare: number;
  readonly tabsShare: number;
};

const spacesPhrase = (width: number): string =>
  width === 0 ? "Spaces" : `${width} spaces`;

export const indentationOf = ({
  spacesShare,
  tabsShare,
  width,
}: CodeStats["style"]["indent"]): Indentation => {
  if (spacesShare === 0 && tabsShare === 0) {
    return { headline: "No indented lines", split: "", spacesShare, tabsShare };
  }
  return {
    headline: tabsShare > spacesShare ? "Tabs" : spacesPhrase(width),
    split: `${formatPercent(spacesShare)} spaces, ${formatPercent(tabsShare)} tabs`,
    spacesShare,
    tabsShare,
  };
};

export type Comparison = {
  readonly value: number;
  readonly reference: number;
};

const HEADROOM = 1.12;

export const compareOnBar = (value: number, reference: number): Comparison => {
  const scale = Math.max(value, reference) * HEADROOM;
  return scale === 0
    ? { value: 0, reference: 0 }
    : { value: value / scale, reference: reference / scale };
};

const RANGE_EDGE = 0.04;

export const rangePosition = (
  min: number,
  median: number,
  max: number,
): number => {
  const low = Math.log(Math.max(1, min));
  const high = Math.log(Math.max(1, max));
  if (high <= low) {
    return 0.5;
  }
  const at = (Math.log(Math.max(1, median)) - low) / (high - low);
  return Math.min(1 - RANGE_EDGE, Math.max(RANGE_EDGE, at));
};

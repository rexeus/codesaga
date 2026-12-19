import { namedTerritories } from "./detail-summary.js";
import { formatCount } from "./format.js";
import type { Detail, Territories } from "./territory-details.js";

export type DetailTick = {
  readonly detail: number;
  readonly label: string;
  readonly count: string;
  readonly position: number;
  readonly recommended: boolean;
};

const territoriesPhrase = (count: number): string =>
  `${formatCount(count)} ${count === 1 ? "territory" : "territories"}`;

export const detailTicks = ({
  details,
  recommendedDetail,
}: Territories): DetailTick[] =>
  details.map((detail, index) => ({
    detail: detail.detail,
    label: `Detail ${detail.detail}`,
    count: territoriesPhrase(namedTerritories(detail)),
    position: details.length > 1 ? index / (details.length - 1) : 0,
    recommended: detail.detail === recommendedDetail,
  }));

const indexOfDetail = (
  territories: Territories,
  wanted: number,
): number | null => {
  const index = territories.details.findIndex(
    ({ detail }) => detail === wanted,
  );
  return index < 0 ? null : index;
};

export const startDetail = (territories: Territories): number =>
  indexOfDetail(territories, territories.detail) ??
  indexOfDetail(territories, territories.recommendedDetail) ??
  0;

export const recommendedDetailIndex = (territories: Territories): number =>
  indexOfDetail(territories, territories.recommendedDetail) ??
  startDetail(territories);

export const sliderFill = ({ details }: Territories, index: number): number =>
  details.length > 1 ? index / (details.length - 1) : 0;

export const detailStatus = (detail: Detail): string =>
  `${formatCount(namedTerritories(detail))} non-overlapping ${namedTerritories(detail) === 1 ? "territory" : "territories"}`;

export const recommendationHeadline = ({ reason }: Territories): string => {
  const sentence = reason.charAt(0).toUpperCase() + reason.slice(1);
  return sentence.replace(": ", " · ");
};

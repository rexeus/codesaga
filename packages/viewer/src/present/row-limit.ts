import { formatCount } from "./format.js";

export type RowLimit = {
  readonly rows: number;
  readonly noun: string;
};

export const visibleRows = <Row>(
  rows: readonly Row[],
  { rows: limit }: RowLimit,
  showAll: boolean,
): readonly Row[] => (showAll ? rows : rows.slice(0, limit));

export const showAllLabel = (total: number, { noun }: RowLimit): string =>
  `Show all ${formatCount(total)} ${noun}`;

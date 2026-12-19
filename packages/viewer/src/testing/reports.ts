import type { Report } from "@codesaga/engine";

import sample from "../../../../fixtures/report.sample.json" with { type: "json" };
import { parseReport } from "../document/embedded-report.js";

export const sampleReport = (): Report => parseReport(JSON.stringify(sample));

type DeepDive = NonNullable<NonNullable<Report["deepDives"]>["typescript"]>;

export const sampleDeepDive = (): DeepDive => {
  const deepDive = sampleReport().deepDives?.typescript;
  if (deepDive === undefined) {
    throw new TypeError("The sample report has no TypeScript deep dive.");
  }
  return deepDive;
};

export const sampleBlock = <Key extends Exclude<keyof DeepDive, "coverage">>(
  key: Key,
): NonNullable<DeepDive[Key]> => {
  const block = sampleDeepDive()[key];
  if (block === undefined) {
    throw new TypeError(`The sample's deep dive has no ${key} block.`);
  }
  return block;
};

export const firstOf = <Item>(list: readonly Item[]): Item => {
  const [first] = list;
  if (first === undefined) {
    throw new TypeError("The list is empty.");
  }
  return first;
};

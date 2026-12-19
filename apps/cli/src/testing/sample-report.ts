import { readFileSync } from "node:fs";

import { Report } from "@codesaga/engine";
import { Schema } from "effect";

const sampleUrl = new URL(
  "../../../../fixtures/report.sample.json",
  import.meta.url,
);

export const sampleReport = (): Report =>
  Schema.decodeUnknownSync(Report)(JSON.parse(readFileSync(sampleUrl, "utf8")));

type Territories = Report["knowledge"]["territories"];

export const mapTerritories = (
  report: Report,
  change: (
    territories: Territories["territories"],
  ) => Territories["territories"],
): Report => ({
  ...report,
  knowledge: {
    ...report.knowledge,
    territories: {
      ...report.knowledge.territories,
      territories: change(report.knowledge.territories.territories),
    },
  },
});

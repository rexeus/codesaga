import type { Report } from "@codesaga/engine";

export const REPORT_ELEMENT_ID = "report";

const LESS_THAN_ESCAPE = "\\u003c";

export const serializeReport = (report: Report): string =>
  JSON.stringify(report).replaceAll("<", LESS_THAN_ESCAPE);

const isReport = (value: unknown): value is Report =>
  typeof value === "object" &&
  value !== null &&
  "schemaVersion" in value &&
  value.schemaVersion === 1 &&
  "activity" in value &&
  "knowledge" in value &&
  "contributors" in value &&
  Array.isArray(value.contributors);

export const parseReport = (json: string): Report => {
  const value: unknown = JSON.parse(json);
  if (!isReport(value)) {
    throw new TypeError(
      "The embedded document is not a codesaga report (schemaVersion 1).",
    );
  }
  return value;
};

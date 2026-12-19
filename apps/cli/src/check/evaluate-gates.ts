import { aiShareOf } from "@codesaga/engine";
import type { Report } from "@codesaga/engine";

import type { CheckResult } from "./check-result.js";
import { GATE_NAMES } from "./gate-limits.js";
import type { GateLimits, GateName } from "./gate-limits.js";

type Gate = {
  readonly bound: "min" | "max";
  readonly subject: string;
  readonly measure: (report: Report) => number;
  readonly format: (value: number) => string;
};

const percent = (ratio: number): string =>
  `${Number((ratio * 100).toFixed(2))}%`;

const roundedRatio = (value: number): number =>
  Math.round(value * 10_000) / 10_000;

const directoriesWhere =
  (flag: "island" | "orphaned") =>
  (report: Report): number =>
    report.knowledge.directories.filter((directory) => directory[flag]).length;

const agentShare = ({ automation }: Report): number =>
  roundedRatio(aiShareOf(automation.totals));

const GATES: Readonly<Record<GateName, Gate>> = {
  minTruckFactor: {
    bound: "min",
    subject: "truck factor",
    measure: (report) => report.knowledge.truckFactor.value,
    format: String,
  },
  maxOrphanedDirectories: {
    bound: "max",
    subject: "orphaned directories",
    measure: directoriesWhere("orphaned"),
    format: String,
  },
  maxIslandDirectories: {
    bound: "max",
    subject: "knowledge island directories",
    measure: directoriesWhere("island"),
    format: String,
  },
  maxAgentShare: {
    bound: "max",
    subject: "agent and agent-assisted share of commits",
    measure: agentShare,
    format: percent,
  },
  minActiveContributors: {
    bound: "min",
    subject: "contributors active in 90 days",
    measure: (report) => report.overview.contributors.active90,
    format: String,
  },
};

const reasonFor = (
  gate: Gate,
  actual: number,
  threshold: number,
  passed: boolean,
): string => {
  const comparison =
    gate.bound === "min"
      ? `${passed ? "at least" : "below"} the minimum of`
      : `${passed ? "within" : "above"} the maximum of`;
  return `${gate.subject}: ${gate.format(actual)}, ${comparison} ${gate.format(threshold)}`;
};

export const evaluateGates = (
  report: Report,
  limits: GateLimits,
): CheckResult => {
  const gates = GATE_NAMES.flatMap((name) => {
    const threshold = limits[name];
    if (threshold === undefined) {
      return [];
    }
    const gate = GATES[name];
    const actual = gate.measure(report);
    const passed =
      gate.bound === "min" ? actual >= threshold : actual <= threshold;
    return [
      {
        name,
        threshold,
        actual,
        passed,
        reason: reasonFor(gate, actual, threshold, passed),
      },
    ];
  });
  return {
    schemaVersion: 1,
    passed: gates.every((gate) => gate.passed),
    gates,
  };
};

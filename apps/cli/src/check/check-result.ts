import { Schema } from "effect";

const GateResult = Schema.Struct({
  name: Schema.Literals([
    "minTruckFactor",
    "maxOrphanedDirectories",
    "maxIslandDirectories",
    "maxAgentShare",
    "minActiveContributors",
  ]),
  threshold: Schema.Finite,
  actual: Schema.Finite,
  passed: Schema.Boolean,
  reason: Schema.String,
});

export const CheckResult = Schema.Struct({
  schemaVersion: Schema.Literal(1),
  passed: Schema.Boolean,
  gates: Schema.Array(GateResult),
});
export type CheckResult = typeof CheckResult.Type;

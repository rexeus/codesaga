import { Option, Schema } from "effect";

export const GATE_NAMES = [
  "minTruckFactor",
  "maxOrphanedDirectories",
  "maxIslandDirectories",
  "maxAgentShare",
  "minActiveContributors",
] as const;

export type GateName = (typeof GATE_NAMES)[number];

export const GateLimitsConfig = Schema.Struct({
  minTruckFactor: Schema.optionalKey(Schema.Natural),
  maxOrphanedDirectories: Schema.optionalKey(Schema.Natural),
  maxIslandDirectories: Schema.optionalKey(Schema.Natural),
  maxAgentShare: Schema.optionalKey(
    Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 })),
  ),
  minActiveContributors: Schema.optionalKey(Schema.Natural),
});

export type GateLimits = { readonly [Name in GateName]: number | undefined };

export type GateFlags = { readonly [Name in GateName]: Option.Option<number> };

export const resolveGateLimits = (
  config: (typeof GateLimitsConfig)["Type"] | undefined,
  flags: GateFlags,
): GateLimits => ({
  minTruckFactor: Option.getOrElse(
    flags.minTruckFactor,
    () => config?.minTruckFactor,
  ),
  maxOrphanedDirectories: Option.getOrElse(
    flags.maxOrphanedDirectories,
    () => config?.maxOrphanedDirectories,
  ),
  maxIslandDirectories: Option.getOrElse(
    flags.maxIslandDirectories,
    () => config?.maxIslandDirectories,
  ),
  maxAgentShare: Option.getOrElse(
    flags.maxAgentShare,
    () => config?.maxAgentShare,
  ),
  minActiveContributors: Option.getOrElse(
    flags.minActiveContributors,
    () => config?.minActiveContributors,
  ),
});

export const hasGates = (limits: GateLimits): boolean =>
  GATE_NAMES.some((name) => limits[name] !== undefined);

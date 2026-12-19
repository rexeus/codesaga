import type { TerritoryBadge } from "../report/badges.js";

const CATEGORY_OF: Record<TerritoryBadge["kind"], TerritoryBadge["category"]> =
  {
    island: "knowledge",
    orphaned: "knowledge",
    "one-expert": "knowledge",
    "shared-knowledge": "knowledge",
    "knowledge-fading": "knowledge",
    handover: "knowledge",
    "newcomer-friendly": "knowledge",
    "new-territory": "activity",
    "in-focus": "activity",
    quiet: "activity",
    heavyweight: "code",
    hotspot: "code",
    churning: "code",
    "deeply-nested": "code",
    "well-tested": "code",
    "type-safe": "code",
    strict: "code",
    "complex-logic": "code",
    "in-a-cycle": "code",
  };

export type EarnedBadge = Omit<TerritoryBadge, "category">;

export const withCategory = (badge: EarnedBadge): TerritoryBadge => ({
  ...badge,
  category: CATEGORY_OF[badge.kind],
});

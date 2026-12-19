import type { Report } from "@codesaga/engine";

import type { IconName } from "./icons.js";

type TerritoryBadge =
  Report["knowledge"]["territories"]["territories"][number]["badges"][number];
type ContributorBadge = Report["contributors"][number]["badges"][number];

type Tone =
  | TerritoryBadge["category"]
  | ContributorBadge["category"]
  | "crit"
  | "warn";

export type BadgeChip = {
  readonly icon: IconName;
  readonly tone: Tone;
  readonly label: string;
  readonly evidence: string;
};

export type BadgeRow = {
  readonly chips: readonly BadgeChip[];
  readonly more: { readonly count: number; readonly labels: string } | null;
  readonly all: readonly BadgeChip[];
};

const MAX_BADGES = 3;

const TERRITORY_ICONS: Record<TerritoryBadge["kind"], IconName> = {
  island: "tree-palm",
  orphaned: "ghost",
  "one-expert": "user",
  "shared-knowledge": "users",
  "knowledge-fading": "hourglass",
  handover: "arrow-right-left",
  "newcomer-friendly": "user-plus",
  "new-territory": "sprout",
  "in-focus": "crosshair",
  quiet: "snowflake",
  heavyweight: "weight",
  hotspot: "flame",
  churning: "refresh-cw",
  "deeply-nested": "indent-increase",
  "well-tested": "shield-check",
  "type-safe": "shield-half",
  strict: "lock",
  "complex-logic": "waypoints",
  "in-a-cycle": "repeat-2",
};

const RISK_TONES: Partial<Record<TerritoryBadge["kind"], "crit" | "warn">> = {
  orphaned: "crit",
  island: "warn",
  "knowledge-fading": "warn",
  "in-a-cycle": "warn",
};

const CONTRIBUTOR_ICONS: Record<ContributorBadge["kind"], IconName> = {
  "all-rounder": "layers",
  specialist: "target",
  keeper: "key-round",
  tidier: "trash-2",
  tester: "shield-check",
  documenter: "book-open",
  "night-owl": "moon",
  "early-bird": "sunrise",
  "weekend-regular": "calendar-days",
  "pair-partner": "users",
  "long-hauler": "mountain",
  explorer: "compass",
  toolsmith: "wrench",
  "type-tightener": "shrink",
  sweeper: "brush-cleaning",
  simplifier: "minimize-2",
  "test-companion": "flask-conical",
  reviewer: "eye",
  founder: "flag",
  steady: "calendar",
  "new-here": "sparkles",
  "back-again": "repeat",
};

const rowOf = (chips: readonly BadgeChip[]): BadgeRow => {
  const rest = chips.slice(MAX_BADGES);
  return {
    chips: chips.slice(0, MAX_BADGES),
    more:
      rest.length === 0
        ? null
        : {
            count: rest.length,
            labels: rest.map(({ label }) => label).join(", "),
          },
    all: chips,
  };
};

export const territoryBadges = (badges: readonly TerritoryBadge[]): BadgeRow =>
  rowOf(
    badges.map(({ kind, category, label, evidence }) => ({
      icon: TERRITORY_ICONS[kind],
      tone: RISK_TONES[kind] ?? category,
      label,
      evidence,
    })),
  );

export const contributorBadges = (
  badges: readonly ContributorBadge[],
): BadgeRow =>
  rowOf(
    badges.map(({ kind, category, label, evidence }) => ({
      icon: CONTRIBUTOR_ICONS[kind],
      tone: category,
      label,
      evidence,
    })),
  );

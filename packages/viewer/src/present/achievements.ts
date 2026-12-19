import type { Report } from "@codesaga/engine";

import { formatCount, formatDateLong } from "./format.js";
import type { IconName } from "./icons.js";

type RepositoryAchievement = Report["achievements"][number];
type Achievement = RepositoryAchievement | TypeScriptAchievement;
type TypeScriptAchievement = NonNullable<
  NonNullable<NonNullable<Report["deepDives"]>["typescript"]>["achievements"]
>[number];

const LOOKS: Record<Achievement["kind"], { icon: IconName; slot: number }> = {
  "any-free": { icon: "shield-check", slot: 1 },
  "strict-throughout": { icon: "lock", slot: 7 },
  "esm-only": { icon: "package", slot: 3 },
  "no-ts-ignore": { icon: "circle-slash", slot: 5 },
  tightened: { icon: "shrink", slot: 4 },
  "first-commits": { icon: "git-commit-horizontal", slot: 1 },
  marathon: { icon: "footprints", slot: 2 },
  community: { icon: "users-round", slot: 3 },
  "bus-proof": { icon: "bus", slot: 4 },
  polyglot: { icon: "languages", slot: 7 },
  "test-culture": { icon: "flask-conical", slot: 6 },
  unbroken: { icon: "flame", slot: 2 },
  "spring-cleaning": { icon: "brush-cleaning", slot: 5 },
  "fresh-blood": { icon: "sprout", slot: 3 },
};

const TIER_UNITS: Partial<Record<Achievement["kind"], string>> = {
  "first-commits": "commits",
  community: "contributors",
};

const ISO_DAY = /\d{4}-\d{2}-\d{2}/gu;

type Progress = {
  readonly heading: string;
  readonly figures: string;
  readonly fraction: number;
};

export type Medal = {
  readonly kind: Achievement["kind"];
  readonly typescript: boolean;
  readonly title: string;
  readonly icon: IconName;
  readonly tint: string;
  readonly reached: boolean;
  readonly complete: boolean;
  readonly tiers: {
    readonly total: number;
    readonly reached: number;
    readonly caption: string;
  } | null;
  readonly detail: string;
  readonly when: { readonly icon: IconName; readonly text: string } | null;
  readonly progress: Progress | null;
};

const tiersOf = ({ kind, tier, tiers }: Achievement): Medal["tiers"] => {
  if (tier === undefined || tiers === undefined || tiers.length < 2) {
    return null;
  }
  const threshold = formatCount(tiers[tier - 1] ?? 0);
  const unit = TIER_UNITS[kind];
  return {
    total: tiers.length,
    reached: tier,
    caption: `Tier ${tier} of ${tiers.length} · ${threshold}+${unit === undefined ? "" : ` ${unit}`}`,
  };
};

const whenOf = ({ reachedAt, holds }: Achievement): Medal["when"] => {
  if (reachedAt !== null) {
    return {
      icon: "calendar-check",
      text: `Reached ${formatDateLong(reachedAt)}`,
    };
  }
  return { icon: "check", text: holds === "state" ? "Holds today" : "Reached" };
};

const progressOf = ({ reached, progress }: Achievement): Progress | null => {
  if (progress === null) {
    return null;
  }
  const { value, target, unit } = progress;
  return {
    heading: reached ? `Next: ${formatCount(target)} ${unit}` : "Not yet",
    figures: reached
      ? `${formatCount(value)} / ${formatCount(target)}`
      : `${formatCount(value)} / ${formatCount(target)} ${unit}`,
    fraction: target === 0 ? 1 : Math.min(1, value / target),
  };
};

const medalOf = (achievement: Achievement, typescript: boolean): Medal => {
  const { kind, title, reached, progress, detail } = achievement;
  return {
    kind,
    typescript,
    title,
    icon: LOOKS[kind].icon,
    tint: `slot-${LOOKS[kind].slot}`,
    reached,
    complete: reached && progress === null,
    tiers: tiersOf(achievement),
    detail: detail.replaceAll(ISO_DAY, (day) => formatDateLong(day)),
    when: reached ? whenOf(achievement) : null,
    progress: progressOf(achievement),
  };
};

export const medals = (
  achievements: readonly Achievement[],
  typescript = false,
): Medal[] =>
  [
    ...achievements.filter(({ reached }) => reached),
    ...achievements.filter(({ reached }) => !reached),
  ].map((achievement) => medalOf(achievement, typescript));

export const achievementSummary = (
  achievements: readonly Achievement[],
): { readonly strong: string; readonly rest: string } => {
  const reached = achievements.filter(
    (achievement) => achievement.reached,
  ).length;
  const ahead = achievements.length - reached;
  return {
    strong: `${reached} of ${achievements.length}`,
    rest: ahead === 0 ? " reached" : ` reached · ${ahead} still ahead`,
  };
};

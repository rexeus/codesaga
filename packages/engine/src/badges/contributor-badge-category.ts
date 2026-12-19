import type { ContributorBadge } from "../report/badges.js";

const CATEGORY_OF: Record<
  ContributorBadge["kind"],
  ContributorBadge["category"]
> = {
  "all-rounder": "focus",
  specialist: "focus",
  keeper: "focus",
  tidier: "craft",
  tester: "craft",
  documenter: "craft",
  founder: "journey",
  "long-hauler": "journey",
  explorer: "journey",
  steady: "journey",
  "new-here": "journey",
  "back-again": "journey",
  toolsmith: "craft",
  "type-tightener": "craft",
  sweeper: "craft",
  simplifier: "craft",
  "test-companion": "craft",
  "night-owl": "rhythm",
  "early-bird": "rhythm",
  "weekend-regular": "rhythm",
  "pair-partner": "collaboration",
  reviewer: "collaboration",
};

const CATEGORY_ORDER: ReadonlyArray<ContributorBadge["category"]> = [
  "focus",
  "craft",
  "rhythm",
  "collaboration",
  "journey",
];

export type EarnedContributorBadge = Omit<ContributorBadge, "category">;

export const categorized = (
  badges: ReadonlyArray<EarnedContributorBadge>,
): ReadonlyArray<ContributorBadge> =>
  badges
    .map((badge) => ({ ...badge, category: CATEGORY_OF[badge.kind] }))
    .toSorted(
      (a, b) =>
        CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category),
    );

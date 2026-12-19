import type { ContributorBadge } from "../report/badges.js";
import { categorized } from "./contributor-badge-category.js";
import type { EarnedContributorBadge } from "./contributor-badge-category.js";
import type {
  BadgeContext,
  ContributorBadgeFacts,
} from "./contributor-badge-facts.js";
import { codeCraftBadges } from "./contributor-code-craft.js";
import { pairPartner } from "./contributor-collaboration.js";
import { documenter, tester, tidier, toolsmith } from "./contributor-craft.js";
import { allRounder, keeper, specialist } from "./contributor-focus.js";
import { explorer, founder, longHauler } from "./contributor-journey.js";
import { rhythmBadges } from "./contributor-rhythm.js";
import { tenureBadges } from "./contributor-tenure.js";

const RULES: ReadonlyArray<
  (context: BadgeContext) => EarnedContributorBadge | undefined
> = [
  allRounder,
  specialist,
  keeper,
  tidier,
  tester,
  documenter,
  toolsmith,
  pairPartner,
  founder,
  longHauler,
  explorer,
];

export const contributorBadges = (
  email: string,
  facts: ContributorBadgeFacts,
): ReadonlyArray<ContributorBadge> => {
  if (facts.commits.length === 0) {
    return [];
  }
  const context = { ...facts, email };
  return categorized([
    ...RULES.flatMap((rule) => rule(context) ?? []),
    ...codeCraftBadges(context),
    ...rhythmBadges(facts.commits, facts.now, facts.historyHasOtherOffsets),
    ...tenureBadges(facts.commits, facts.repositoryStart, facts.now),
  ]);
};

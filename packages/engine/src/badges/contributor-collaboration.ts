import { isActiveWithin } from "../contributors/activeness.js";
import { countOf } from "../report/sentences.js";
import type { BadgeContext } from "./contributor-badge-facts.js";
import { CONTRIBUTOR_BADGE_THRESHOLDS } from "./contributor-badge-thresholds.js";

const { recentWindowDays, pairPartnerCommits } = CONTRIBUTOR_BADGE_THRESHOLDS;

export const pairPartner = ({ commits, now }: BadgeContext) => {
  const paired = commits.filter(
    ({ time, humanCoAuthors }) =>
      humanCoAuthors > 0 && isActiveWithin(time, now, recentWindowDays),
  ).length;
  return paired >= pairPartnerCommits
    ? {
        kind: "pair-partner" as const,
        label: "Pair partner",
        evidence: `${countOf(paired)} commits in the last year with another person as co-author.`,
      }
    : undefined;
};

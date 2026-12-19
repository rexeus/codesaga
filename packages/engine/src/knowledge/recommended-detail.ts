export const RECOMMENDATION_ACTIVE_DAYS = 90;
export const TERRITORIES_PER_CONTRIBUTOR = 2;
export const MIN_TARGET_TERRITORIES = 4;
export const MAX_TARGET_TERRITORIES = 25;

export type DetailRecommendation = {
  readonly detail: number;
  readonly reason: string;
};

export type DetailFacts = {
  readonly details: ReadonlyArray<{
    readonly detail: number;
    readonly viableTerritories: number;
  }>;
  readonly expertiseDetail: number;
  readonly activeContributors: number;
  readonly historyContributors: number;
};

const counted = (count: number, singular: string, plural: string): string =>
  `${count} ${count === 1 ? singular : plural}`;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

export const recommendDetail = ({
  details,
  expertiseDetail,
  activeContributors,
  historyContributors,
}: DetailFacts): DetailRecommendation => {
  const anyActive = activeContributors > 0;
  const people = anyActive ? activeContributors : historyContributors;
  const allowed = clamp(
    people * TERRITORIES_PER_CONTRIBUTOR,
    MIN_TARGET_TERRITORIES,
    MAX_TARGET_TERRITORIES,
  );
  const [coarsest, ...finer] = details;
  let chosen = coarsest ?? { detail: 1, viableTerritories: 0 };
  for (const detail of finer) {
    const stillCoarse = chosen.viableTerritories < MIN_TARGET_TERRITORIES;
    if (
      detail.viableTerritories > allowed ||
      (detail.detail > expertiseDetail && !stillCoarse)
    ) {
      break;
    }
    chosen = detail;
  }
  const team = anyActive
    ? counted(people, "active contributor", "active contributors")
    : counted(people, "contributor", "contributors");
  return {
    detail: chosen.detail,
    reason: `detail ${chosen.detail}: ${counted(chosen.viableTerritories, "territory", "territories")} (without other files) for ${team}`,
  };
};

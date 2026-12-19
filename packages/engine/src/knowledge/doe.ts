export const EXPERT_RATIO = 0.7;

export type ExpertiseInput = {
  readonly adds: number;
  readonly firstAuthor: boolean;
  readonly days: number;
  readonly size: number;
};

export const degreeOfExpertise = ({
  adds,
  firstAuthor,
  days,
  size,
}: ExpertiseInput): number =>
  5.28223 +
  0.23173 * Math.log(1 + adds) +
  0.36151 * (firstAuthor ? 1 : 0) -
  0.19421 * Math.log(1 + days) -
  0.28761 * Math.log(Math.max(1, size));

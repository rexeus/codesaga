import type { Contribution } from "./contributions.js";
import { degreeOfExpertise, EXPERT_RATIO } from "./doe.js";

const SECONDS_PER_DAY = 86_400;

export const expertsOf = (
  contributions: ReadonlyArray<Contribution>,
  file: { readonly size: number; readonly headTime: number },
): ReadonlyArray<string> => {
  const degrees = contributions.map((contribution) => ({
    contribution,
    degree: degreeOfExpertise({
      adds: contribution.adds,
      firstAuthor: contribution.firstAuthor,
      days: Math.max(
        0,
        Math.floor((file.headTime - contribution.lastTime) / SECONDS_PER_DAY),
      ),
      size: file.size,
    }),
  }));
  const best = degrees.reduce(
    (max, { degree }) => Math.max(max, degree),
    -Infinity,
  );
  return degrees
    .filter(
      ({ contribution, degree }) =>
        contribution.adds > 0 && degree / best >= EXPERT_RATIO,
    )
    .map(({ contribution }) => contribution.email);
};

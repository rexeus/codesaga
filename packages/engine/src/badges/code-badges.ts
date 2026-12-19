import { countOf, percentOf } from "../report/sentences.js";
import type { CodeFacts, SiblingFacts } from "./territory-badge-facts.js";
import { TERRITORY_BADGE_THRESHOLDS } from "./territory-badge-thresholds.js";

const {
  heavyweightShare,
  heavyweightMedianFileLines,
  hotspotShare,
  churningRatio,
  churningMinRevisions,
  nestedRatio,
  nestedMinLevels,
  codeBadgeMinSiblings,
  codeBadgeFairShareFactor,
  codeBadgeMedianFactor,
} = TERRITORY_BADGE_THRESHOLDS;

type CodeContext = {
  readonly code: CodeFacts;
  readonly repository: CodeFacts;
  readonly siblings: SiblingFacts;
};

const shareOf = (part: number, whole: number): number =>
  whole === 0 ? 0 : part / whole;

const dominatesSiblings = (share: number, { count }: SiblingFacts): boolean =>
  count >= codeBadgeMinSiblings && share >= codeBadgeFairShareFactor / count;

const outstandsSiblings = (
  value: number,
  siblingMedian: number,
  { count }: SiblingFacts,
): boolean =>
  count >= codeBadgeMinSiblings &&
  value >= codeBadgeMedianFactor * siblingMedian;

const amongOthers = ({ count }: SiblingFacts): string =>
  `among itself and ${count - 1} other territories`;

const figure = (value: number): string => countOf(Math.round(value * 10) / 10);

export const heavyweight = ({ code, repository, siblings }: CodeContext) => {
  const share = shareOf(code.codeLines, repository.codeLines);
  const among = shareOf(code.codeLines, siblings.codeLines);
  const reasons = [
    ...(share >= heavyweightShare
      ? [`Holds ${percentOf(share)} of the repository's code lines.`]
      : []),
    ...(code.medianFileLines >= heavyweightMedianFileLines
      ? [`The median file has ${figure(code.medianFileLines)} lines.`]
      : []),
  ];
  return reasons.length > 0 && dominatesSiblings(among, siblings)
    ? {
        kind: "heavyweight" as const,
        label: "Heavyweight",
        evidence: `${reasons.join(" ")} It holds ${percentOf(among)} of the code lines ${amongOthers(siblings)}.`,
      }
    : undefined;
};

export const hotspot = ({ code, repository, siblings }: CodeContext) => {
  const share = shareOf(code.revisionLines, repository.revisionLines);
  const among = shareOf(code.revisionLines, siblings.revisionLines);
  return share >= hotspotShare && dominatesSiblings(among, siblings)
    ? {
        kind: "hotspot" as const,
        label: "Hotspot",
        evidence: `${percentOf(share)} of the repository's revisions times lines sit here, the hotspot measure of codeheat, and ${percentOf(among)} ${amongOthers(siblings)}.`,
      }
    : undefined;
};

export const churning = ({ code, repository, siblings }: CodeContext) =>
  code.medianRevisions >=
    Math.max(
      churningMinRevisions,
      churningRatio * repository.medianRevisions,
    ) &&
  outstandsSiblings(code.medianRevisions, siblings.medianRevisions, siblings)
    ? {
        kind: "churning" as const,
        label: "Churning",
        evidence: `The median file changed ${figure(code.medianRevisions)} times, the repository's ${figure(repository.medianRevisions)}; ${amongOthers(siblings)} the median is ${figure(siblings.medianRevisions)}.`,
      }
    : undefined;

export const deeplyNested = ({ code, repository, siblings }: CodeContext) =>
  code.complexityPerLine >=
    Math.max(nestedMinLevels, nestedRatio * repository.complexityPerLine) &&
  outstandsSiblings(
    code.complexityPerLine,
    siblings.complexityPerLine,
    siblings,
  )
    ? {
        kind: "deeply-nested" as const,
        label: "Deeply nested",
        evidence: `${code.complexityPerLine.toFixed(2)} indentation levels per line, the repository's ${repository.complexityPerLine.toFixed(2)}; ${amongOthers(siblings)} the median is ${siblings.complexityPerLine.toFixed(2)}.`,
      }
    : undefined;

import type { Report } from "@codesaga/engine";

import { territoryBadges } from "./badges.js";
import type { BadgeRow } from "./badges.js";
import { formatAgo, formatPercent } from "./format.js";
import { personEntities } from "./people.js";
import type { Territory } from "./territory-details.js";
import { insideOf, territoryKey } from "./territory-tree.js";
import type { Inside } from "./territory-tree.js";

export const TERRITORY_CARDS_SHOWN = 12;
const EXPERTS_SHOWN = 3;
export const LOW_TRUCK_FACTOR = 2;

export type ExpertView = {
  readonly name: string;
  readonly entity: string;
  readonly active: boolean;
  readonly share: string;
  readonly weight: number;
};

type OwnerView = {
  readonly name: string;
  readonly share: string;
  readonly kind: "human" | "agent" | "bot";
};

export type TerritoryView = {
  readonly node: Territory;
  readonly key: string;
  readonly parent: string;
  readonly leaf: string;
  readonly other: boolean;
  readonly file: boolean;
  readonly inside: Inside | null;
  readonly files: number;
  readonly changed: string;
  readonly share: string;
  readonly sizeFraction: number;
  readonly truckFactor: number;
  readonly risk: "crit" | "warn" | "none";
  readonly experts: readonly ExpertView[];
  readonly segments: readonly ExpertView[];
  readonly unclaimed: number;
  readonly moreExperts: number;
  readonly lineOwners: readonly OwnerView[] | null;
  readonly badges: BadgeRow;
};

const parentOf = (
  path: string,
  file: boolean,
): { parent: string; leaf: string } => {
  if (path === ".") {
    return { parent: "", leaf: "/ (root)" };
  }
  const steps = path.split("/");
  const leaf = `${steps.pop() ?? ""}${file ? "" : "/"}`;
  return { parent: steps.length === 0 ? "" : `${steps.join("/")}/`, leaf };
};

const shareOfFiles = (files: number, total: number): string => {
  const share = files / Math.max(1, total);
  return files > 0 && share < 0.005 ? "<1%" : formatPercent(share);
};

const riskOf = (truckFactor: number): TerritoryView["risk"] => {
  if (truckFactor <= 1) {
    return "crit";
  }
  return truckFactor === LOW_TRUCK_FACTOR ? "warn" : "none";
};

export const isSolo = ({ overview }: Report): boolean =>
  overview.contributors.allTime === 1;

const SOLO_BADGES = new Set([
  "new-territory",
  "in-focus",
  "quiet",
  "heavyweight",
  "hotspot",
  "churning",
  "deeply-nested",
  "well-tested",
]);

const isFile = (
  { kind, path, files }: Territory,
  { repository }: Report,
): boolean => kind === "folder" && files === 1 && path === repository.scope;

export const territoryViews = (
  territories: ReadonlyArray<Territory>,
  report: Report,
): TerritoryView[] => {
  const totalFiles = report.knowledge.files;
  const now = report.generatedAt;
  const solo = isSolo(report);
  const entityOf = personEntities(report.contributors);
  const biggest = Math.max(1, ...territories.map(({ files }) => files));
  return territories.map((territory) => {
    const segments = territory.experts.map(
      ({ name, email, active, files, share }): ExpertView => ({
        name,
        entity: entityOf(email),
        active,
        share: formatPercent(share),
        weight: files,
      }),
    );
    const claimed = segments.reduce((sum, { weight }) => sum + weight, 0);
    return {
      node: territory,
      key: territoryKey(territory),
      ...parentOf(territory.path, isFile(territory, report)),
      other: territory.kind === "other",
      file: isFile(territory, report),
      inside: insideOf(territory),
      files: territory.files,
      changed: formatAgo(territory.lastChangedAt, now),
      share: shareOfFiles(territory.files, totalFiles),
      sizeFraction: territory.files / biggest,
      truckFactor: territory.truckFactor,
      risk: riskOf(territory.truckFactor),
      experts: segments.slice(0, EXPERTS_SHOWN),
      segments,
      unclaimed: Math.max(0, territory.files - claimed),
      moreExperts: Math.max(0, segments.length - EXPERTS_SHOWN),
      lineOwners:
        territory.lineOwners === undefined
          ? null
          : territory.lineOwners.owners
              .slice(0, EXPERTS_SHOWN)
              .map(({ name, share, kind }) => ({
                name,
                share: formatPercent(share),
                kind,
              })),
      badges: territoryBadges(
        solo
          ? territory.badges.filter(({ kind }) => SOLO_BADGES.has(kind))
          : territory.badges,
      ),
    };
  });
};

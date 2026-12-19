import type { Report } from "@codesaga/engine";

import { contributorBadges } from "./badges.js";
import type { BadgeRow } from "./badges.js";
import {
  formatAgo,
  formatCount,
  formatDateLong,
  formatMonth,
} from "./format.js";
import { initialsOf, personEntities } from "./people.js";
import { isSolo } from "./territories.js";

type Contributor = Report["contributors"][number];
type Status = Contributor["status"];
type Badge = Contributor["badges"][number];

export type StatusFilter = "all" | Status;

export const PEOPLE_SHOWN = 12;
const FOLDER_CHIPS_SHOWN = 2;
export const RECENT_WEEKS = 12;
const GROUP: Record<Status, number> = { active: 0, new: 1, dormant: 2 };
const FILTERS: readonly { filter: StatusFilter; label: string }[] = [
  { filter: "all", label: "All" },
  { filter: "active", label: "Active" },
  { filter: "new", label: "New" },
  { filter: "dormant", label: "Dormant" },
];

const folderName = (path: string): string => (path === "." ? "root" : path);

export type PersonRow = {
  readonly key: string;
  readonly name: string;
  readonly initials: string;
  readonly entity: string;
  readonly status: Status;
  readonly since: string;
  readonly weekly: readonly number[];
  readonly folders: readonly string[];
  readonly moreFolders: number;
  readonly badges: BadgeRow;
  readonly lastAgo: string;
  readonly lastDate: string;
};

const orderContributors = (
  contributors: readonly Contributor[],
): Contributor[] =>
  contributors.toSorted(
    (left, right) =>
      GROUP[left.status] - GROUP[right.status] ||
      right.activeDays - left.activeDays ||
      left.name.localeCompare(right.name, "en", { sensitivity: "base" }),
  );

const SOLO_HIDDEN = new Set<Badge["kind"]>(["keeper", "all-rounder"]);

export const personRows = (report: Report): PersonRow[] => {
  const entityOf = personEntities(report.contributors);
  const solo = isSolo(report);
  return orderContributors(report.contributors).map((person) => ({
    key: person.email,
    name: person.name,
    initials: initialsOf(person.name),
    entity: entityOf(person.email),
    status: person.status,
    since: `since ${formatMonth(person.firstCommitAt)} · ${formatCount(person.commits)} ${person.commits === 1 ? "commit" : "commits"}`,
    weekly: person.weekly,
    folders: person.areas
      .slice(0, FOLDER_CHIPS_SHOWN)
      .map(({ path }) => folderName(path)),
    moreFolders: Math.max(0, person.areas.length - FOLDER_CHIPS_SHOWN),
    badges: contributorBadges(
      solo
        ? person.badges.filter(({ kind }) => !SOLO_HIDDEN.has(kind))
        : person.badges,
    ),
    lastAgo: formatAgo(person.lastCommitAt, report.generatedAt),
    lastDate: formatDateLong(person.lastCommitAt),
  }));
};

const matches = (status: Status, filter: StatusFilter): boolean => {
  if (filter === "all") {
    return true;
  }
  return filter === "active" ? status !== "dormant" : status === filter;
};

export type FilterOption = {
  readonly filter: StatusFilter;
  readonly label: string;
  readonly count: number;
};

export const filterOptions = (rows: readonly PersonRow[]): FilterOption[] => {
  if (rows.length < 2) {
    return [];
  }
  return FILTERS.map(({ filter, label }) => ({
    filter,
    label,
    count: rows.filter(({ status }) => matches(status, filter)).length,
  })).filter(({ filter, count }) => filter === "all" || count > 0);
};

export const rowsWithFilter = (
  rows: readonly PersonRow[],
  filter: StatusFilter,
): PersonRow[] => rows.filter(({ status }) => matches(status, filter));

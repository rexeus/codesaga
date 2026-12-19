import type { IconName } from "./icons.js";

export type SectionId =
  | "stories"
  | "activity"
  | "pull-requests"
  | "knowledge"
  | "stats"
  | "typescript"
  | "achievements"
  | "team"
  | "bots";

export const SECTION_ICONS: Record<SectionId, IconName> = {
  stories: "sparkles",
  activity: "activity",
  "pull-requests": "git-pull-request",
  knowledge: "brain",
  stats: "chart-column",
  typescript: "file-code",
  achievements: "trophy",
  team: "users",
  bots: "bot",
};

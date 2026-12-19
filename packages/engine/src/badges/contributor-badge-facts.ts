import type { DateTime } from "effect";

import type { ClassifiedCommit } from "../automation/classify.js";
import type { FactsLookup } from "../typescript/trends/facts-lookup.js";

export type ContributorBadgeTerritory = {
  readonly path: string;
  readonly kind: "package" | "folder" | "other";
  readonly paths: ReadonlyArray<string>;
  readonly activeExperts: ReadonlyArray<string>;
};

export type ContributorBadgeFacts = {
  readonly commits: ReadonlyArray<ClassifiedCommit>;
  readonly now: DateTime.Utc;
  readonly repositoryStart: number | undefined;
  readonly territories?: ReadonlyArray<ContributorBadgeTerritory>;
  readonly historyContributors: number;
  readonly historyHasOtherOffsets: boolean;
  readonly isCodePath: (path: string) => boolean;
  readonly factsLookup?: FactsLookup;
  readonly founded: { readonly files: number; readonly ofFiles: number };
};

export type BadgeContext = ContributorBadgeFacts & {
  readonly email: string;
};

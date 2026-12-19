import type { TerritoryTypeScript } from "../report/typescript-territory.js";

export type TerritoryExpert = {
  readonly files: number;
  readonly soleFiles: number;
  readonly firstTime: number;
  readonly lastTime: number;
};

export type CodeFacts = {
  readonly files: number;
  readonly codeLines: number;
  readonly medianFileLines: number;
  readonly medianRevisions: number;
  readonly revisionLines: number;
  readonly complexityPerLine: number;
};

export type SiblingFacts = {
  readonly count: number;
  readonly codeLines: number;
  readonly revisionLines: number;
  readonly medianRevisions: number;
  readonly complexityPerLine: number;
};

export type TerritoryBadgeInput = {
  readonly kind: "package" | "folder" | "other";
  readonly path: string;
  readonly paths: ReadonlyArray<string>;
  readonly truckFactor: number;
  readonly island: boolean;
  readonly orphaned: boolean;
  readonly experts: ReadonlyArray<TerritoryExpert>;
  readonly fileFirstCommits: ReadonlyArray<number>;
  readonly code: CodeFacts;
  readonly repository: CodeFacts;
  readonly siblings: SiblingFacts;
  readonly lastChangeTime: number | undefined;
  readonly recentCommits: number;
  readonly peerRecentCommits: number;
  readonly startTime: number | undefined;
  readonly typescript?: TerritoryTypeScript | undefined;
  readonly firstCommits: ReadonlyArray<{
    readonly time: number;
    readonly paths: ReadonlyArray<string>;
  }>;
};

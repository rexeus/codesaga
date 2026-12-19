import { groupBy } from "../collections/group-by.js";

export const TERRITORY_MIN_FILES = 3;

export const BIG_SHARE = 0.4;

export const BIG_MIN_FILES = 30;

export const BIG_MAX_FILES = 150;

export const BIG_FILES_SHARE = 0.25;

export const MAIN_EXPERT_SHARE = 0.5;

export type TreeTerritory = {
  readonly path: string;
  readonly kind: "package" | "folder" | "other";
  readonly paths: ReadonlyArray<string>;
};

export type SplitPlan = {
  readonly folders: ReadonlyArray<{
    readonly path: string;
    readonly paths: ReadonlyArray<string>;
  }>;
  readonly other: ReadonlyArray<string>;
  readonly reason: string;
  readonly expertiseGain: number;
  readonly dominant: boolean;
};

export type SplitContext = {
  readonly totalFiles: number;
  readonly expertsOf: (path: string) => ReadonlyArray<string>;
};

type Cut = {
  readonly folders: ReadonlyMap<string, ReadonlyArray<string>>;
  readonly stray: ReadonlyArray<string>;
};

const cutBelow = (
  prefix: string,
  paths: ReadonlyArray<string>,
  stray: ReadonlyArray<string>,
): Cut => {
  const below = (path: string): string => path.slice(prefix.length);
  const inFolders = paths.filter((path) => below(path).includes("/"));
  const folders = groupBy(
    inFolders,
    (path) => `${prefix}${below(path).split("/")[0]}`,
  );
  const enough = [...folders].filter(
    ([, files]) => files.length >= TERRITORY_MIN_FILES,
  );
  const leftovers = [
    ...stray,
    ...paths.filter((path) => !below(path).includes("/")),
    ...[...folders]
      .filter(([, files]) => files.length < TERRITORY_MIN_FILES)
      .flatMap(([, files]) => files),
  ];
  const [only] = enough;
  return enough.length === 1 && only !== undefined
    ? cutBelow(`${only[0]}/`, only[1], leftovers)
    : { folders: new Map(enough), stray: leftovers };
};

type Expertise = {
  readonly counts: ReadonlyMap<string, number>;
  readonly withExpert: number;
};

const expertiseOf = (
  paths: ReadonlyArray<string>,
  expertsOf: SplitContext["expertsOf"],
): Expertise => {
  const counts = new Map<string, number>();
  let withExpert = 0;
  for (const path of paths) {
    const experts = expertsOf(path);
    withExpert += experts.length > 0 ? 1 : 0;
    for (const email of experts) {
      counts.set(email, (counts.get(email) ?? 0) + 1);
    }
  }
  return { counts, withExpert };
};

const shareOf = ({ counts, withExpert }: Expertise, email: string): number =>
  (counts.get(email) ?? 0) / withExpert;

const mainExpertOf = (expertise: Expertise): string | undefined => {
  const [first, second] = [...expertise.counts].toSorted(
    ([, a], [, b]) => b - a,
  );
  return first !== undefined &&
    first[1] !== second?.[1] &&
    shareOf(expertise, first[0]) >= MAIN_EXPERT_SHARE
    ? first[0]
    : undefined;
};

const isBig = (files: number, totalFiles: number): boolean =>
  files >
    Math.min(
      BIG_MAX_FILES,
      Math.max(BIG_MIN_FILES, BIG_FILES_SHARE * totalFiles),
    ) || files > BIG_SHARE * totalFiles;

type Folder = {
  readonly path: string;
  readonly expertise: Expertise;
  readonly expert: string | undefined;
};

const differ = (a: Folder, b: Folder): boolean =>
  a.expert !== undefined &&
  b.expert !== undefined &&
  a.expert !== b.expert &&
  shareOf(a.expertise, b.expert) < MAIN_EXPERT_SHARE &&
  shareOf(b.expertise, a.expert) < MAIN_EXPERT_SHARE;

const distinctLeaders = (
  folders: ReadonlyArray<Folder>,
): ReadonlyArray<Folder> => {
  const chosen: Array<Folder> = [];
  for (const folder of folders) {
    if (
      folder.expert !== undefined &&
      chosen.every((one) => differ(one, folder))
    ) {
      chosen.push(folder);
    }
  }
  return chosen;
};

const reasonOf = (
  leaders: ReadonlyArray<Folder>,
  files: number,
  totalFiles: number,
): string | undefined => {
  const [first, second] = leaders;
  if (first !== undefined && second !== undefined) {
    return `${first.path} and ${second.path} have different experts`;
  }
  return isBig(files, totalFiles) ? `big: ${files} files` : undefined;
};

export const planSplit = (
  { path, kind, paths }: TreeTerritory,
  { totalFiles, expertsOf }: SplitContext,
): SplitPlan | undefined => {
  if (kind === "other") {
    return undefined;
  }
  const { folders, stray } = cutBelow(
    path === "." ? "" : `${path}/`,
    paths,
    [],
  );
  if (folders.size < 2) {
    return undefined;
  }
  const sized = [...folders]
    .map(([folder, files]) => {
      const expertise = expertiseOf(files, expertsOf);
      return {
        path: folder,
        paths: files,
        expertise,
        expert: mainExpertOf(expertise),
      };
    })
    .toSorted(
      (a, b) => b.paths.length - a.paths.length || (a.path < b.path ? -1 : 1),
    );
  const leaders = distinctLeaders(sized);
  const reason = reasonOf(leaders, paths.length, totalFiles);
  return reason === undefined
    ? undefined
    : {
        folders: sized.map(({ path: folder, paths: files }) => ({
          path: folder,
          paths: files,
        })),
        other: stray,
        reason,
        dominant: paths.length > BIG_SHARE * totalFiles,
        expertiseGain: Math.max(0, leaders.length - 1),
      };
};

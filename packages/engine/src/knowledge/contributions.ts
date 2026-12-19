import { isContributorCommit } from "../automation/classify.js";
import type { ClassifiedCommit } from "../automation/classify.js";

export type Human = {
  readonly email: string;
  readonly name: string;
  readonly commits: number;
  readonly lastTime: number;
};

export type Contribution = {
  readonly email: string;
  readonly adds: number;
  readonly firstAuthor: boolean;
  readonly lastTime: number;
};

export const humansOf = (
  commits: ReadonlyArray<ClassifiedCommit>,
): ReadonlyMap<string, Human> => {
  const humans = new Map<string, Human>();
  for (const commit of commits) {
    if (!isContributorCommit(commit)) {
      continue;
    }
    const { email, name } = commit.author;
    const before = humans.get(email);
    humans.set(email, {
      email,
      name,
      commits: (before?.commits ?? 0) + 1,
      lastTime: Math.max(before?.lastTime ?? 0, commit.time),
    });
  }
  return humans;
};

type Tally = { readonly adds: number; readonly lastTime: number };
type Tallies = Map<string, Map<string, Tally>>;

const tally = (
  tallies: Tallies,
  path: string,
  commit: ClassifiedCommit,
  added: number,
): void => {
  const byPerson = tallies.get(path) ?? new Map<string, Tally>();
  const before = byPerson.get(commit.author.email);
  byPerson.set(commit.author.email, {
    adds: (before?.adds ?? 0) + added,
    lastTime: Math.max(before?.lastTime ?? 0, commit.time),
  });
  tallies.set(path, byPerson);
};

export const contributionsByFile = (
  commits: ReadonlyArray<ClassifiedCommit>,
  paths: ReadonlySet<string>,
): ReadonlyMap<string, ReadonlyArray<Contribution>> => {
  const tallies: Tallies = new Map();
  const oldest = new Map<string, ClassifiedCommit>();
  for (const commit of commits) {
    const contributor = isContributorCommit(commit);
    for (const { path, added, previousLife } of commit.changes) {
      if (previousLife === true || !paths.has(path)) {
        continue;
      }
      oldest.set(path, commit);
      if (contributor) {
        tally(tallies, path, commit, added);
      }
    }
  }
  return new Map(
    [...tallies].map(([path, byPerson]) => {
      const first = oldest.get(path);
      const firstEmail =
        first !== undefined && isContributorCommit(first)
          ? first.author.email
          : undefined;
      return [
        path,
        [...byPerson].map(([email, { adds, lastTime }]) => ({
          email,
          adds,
          lastTime,
          firstAuthor: email === firstEmail,
        })),
      ];
    }),
  );
};

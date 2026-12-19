import type { FileChange, HistoryCommit } from "../history/history.js";
import type { Identity } from "../people/identities.js";
import { SIGNATURES } from "./signatures.js";
import type { PersonPattern, Signature } from "./signatures.js";

type CommitClass = "agent" | "bot" | "agent-assisted" | "human";

type Person = HistoryCommit["author"];

type CommitSignals = Pick<
  HistoryCommit,
  "author" | "committer" | "trailers" | "markers"
>;

type Classification = {
  readonly class: CommitClass;
  readonly tools: ReadonlyArray<string>;
};

export type ClassifiedCommit = Classification & {
  readonly time: number;
  readonly offsetMinutes: number;
  readonly subject: string;
  readonly author: Identity;
  readonly humanCoAuthors: number;
  readonly changes: ReadonlyArray<FileChange>;
  readonly changedFiles: number;
};

const GITHUB_NOREPLY = /^(\d+)\+.+@users\.noreply\.github\.com$/iu;
const BOT_ACCOUNT = /(?:\[bot\]|(?:^|[-_])bot)$/iu;
const NOREPLY_LOGIN = /^(?:\d+\+)?(.+)@users\.noreply\.github\.com$/iu;
const PERSON_WITH_EMAIL = /^(.*?)\s*<([^>]*)>$/u;
const ADDRESS = /^[^@\s]+@[^@\s]+$/u;
const BODY_CO_AUTHOR = /^co-authored-by:\s*[^<>]*<([^<>]+)>\s*$/iu;

const githubIdOf = (email: string): number | undefined => {
  const id = GITHUB_NOREPLY.exec(email)?.[1];
  return id === undefined ? undefined : Number(id);
};

const isPerson = (pattern: PersonPattern, person: Person): boolean =>
  pattern.email === person.email.toLowerCase() ||
  pattern.name?.test(person.name) === true ||
  (pattern.githubId !== undefined &&
    pattern.githubId === githubIdOf(person.email));

const isSignedBy = (signature: Signature, person: Person): boolean =>
  signature.people?.some((pattern) => isPerson(pattern, person)) === true;

export const isBotAccount = (name: string): boolean =>
  BOT_ACCOUNT.test(name.trim());

const botAccountOf = (person: Person): string | undefined => {
  if (isBotAccount(person.name)) {
    return person.name;
  }
  const login = NOREPLY_LOGIN.exec(person.email)?.[1];
  return login !== undefined && isBotAccount(login) ? login : undefined;
};

const coAuthorsOf = (signals: CommitSignals): ReadonlyArray<Person> =>
  signals.trailers
    .filter(({ key }) => key.toLowerCase() === "co-authored-by")
    .map(({ value }) => {
      const [, name = value, email = ""] = PERSON_WITH_EMAIL.exec(value) ?? [];
      return { name, email };
    });

const bodyCoAuthorsOf = (signals: CommitSignals): ReadonlyArray<Person> =>
  signals.markers.flatMap((line) => {
    const email = BODY_CO_AUTHOR.exec(line)?.[1];
    return email === undefined ? [] : [{ name: "", email }];
  });

const hasMarkerTrailer = (
  signature: Signature,
  signals: CommitSignals,
): boolean =>
  signals.trailers.some(({ key, value }) =>
    (signature.trailers ?? []).some(
      (pattern) =>
        pattern.key.toLowerCase() === key.toLowerCase() &&
        (pattern.value?.test(value) ?? true),
    ),
  );

const hasMarkerLine = (signature: Signature, signals: CommitSignals): boolean =>
  signals.markers.some((line) =>
    (signature.messageLines ?? []).some((pattern) => pattern.test(line)),
  );

const assistingAgentsOf = (
  signals: CommitSignals,
  signatures: ReadonlyArray<Signature>,
): ReadonlyArray<string> => {
  const helpers = [
    signals.committer,
    ...coAuthorsOf(signals),
    ...bodyCoAuthorsOf(signals),
  ];
  const names = signatures
    .filter(
      (signature) =>
        signature.kind === "agent" &&
        (helpers.some((person) => isSignedBy(signature, person)) ||
          hasMarkerTrailer(signature, signals) ||
          hasMarkerLine(signature, signals)),
    )
    .map(({ name }) => name);
  return [...new Set(names)];
};

const automatedAuthorOf = (
  author: Person,
  signatures: ReadonlyArray<Signature>,
): (Classification & { readonly class: "agent" | "bot" }) | undefined => {
  const signature = signatures.find((candidate) =>
    isSignedBy(candidate, author),
  );
  if (signature !== undefined) {
    return { class: signature.kind, tools: [signature.name] };
  }
  const botAccount = botAccountOf(author);
  return botAccount === undefined
    ? undefined
    : { class: "bot", tools: [botAccount] };
};

export const humanCoAuthorsOf = (
  signals: CommitSignals,
  signatures: ReadonlyArray<Signature> = SIGNATURES,
): number => {
  const author = signals.author.email.toLowerCase();
  const people = coAuthorsOf(signals)
    .filter(({ email }) => ADDRESS.test(email))
    .filter((person) => automatedAuthorOf(person, signatures) === undefined)
    .map(({ email }) => email.toLowerCase())
    .filter((key) => key !== author);
  return new Set(people).size;
};

export const classifyCommit = (
  signals: CommitSignals,
  signatures: ReadonlyArray<Signature> = SIGNATURES,
): Classification => {
  const automated = automatedAuthorOf(signals.author, signatures);
  if (automated !== undefined) {
    return automated;
  }
  const assistants = assistingAgentsOf(signals, signatures);
  return assistants.length === 0
    ? { class: "human", tools: [] }
    : { class: "agent-assisted", tools: assistants };
};

export const authorKind = (
  author: Person,
  signatures: ReadonlyArray<Signature> = SIGNATURES,
): "agent" | "bot" | "human" =>
  automatedAuthorOf(author, signatures)?.class ?? "human";

export const isContributorCommit = ({ class: commitClass }: Classification) =>
  commitClass === "human" || commitClass === "agent-assisted";

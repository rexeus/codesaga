import { parseMarkers, parseTrailers } from "./message.js";
import type { Trailer } from "./message.js";
import { parseRawEntry } from "./raw-entry.js";
import type { BlobFields, RawEntry } from "./raw-entry.js";

type Change = BlobFields & {
  readonly path: string;
  readonly renamedFrom?: string;
  readonly removed?: true;
  readonly added: number;
  readonly deleted: number;
};

type Person = { readonly name: string; readonly email: string };

export type Commit = {
  readonly sha: string;
  readonly parents: ReadonlyArray<string>;
  readonly time: number;
  readonly committerTime: number;
  readonly offsetMinutes: number;
  readonly author: Person;
  readonly committer: Person;
  readonly subject: string;
  readonly trailers: ReadonlyArray<Trailer>;
  readonly markers: ReadonlyArray<string>;
  readonly changes: ReadonlyArray<Change>;
};

export const PARSER_VERSION = 6;

export const LOG_FORMAT_ARGS = [
  "--diff-merges=off",
  "-M",
  "--raw",
  "--no-abbrev",
  "--numstat",
  "-z",
  "--use-mailmap",
  "--no-show-signature",
  "--format=%x01%H%x00%P%x00%at%x00%ct%x00%aI%x00%aN%x00%aE%x00%cN%x00%cE%x00%(trailers:unfold,separator=%x1f)%x00%B%x00",
] as const;

const COMMIT_MARKER = "\u0001";
const HEADER_FIELDS = 10;
const OFFSET = /([+-])(\d{2}):(\d{2})$/u;
const NUMSTAT = /^(\d+|-)\t(\d+|-)\t(.*)$/su;

type Phase = "header" | "entry" | "rawPath" | "renamedFrom" | "renamedTo";

type OpenCommit = Omit<Commit, "changes"> & { changes: Array<Change> };

const secondsOf = (field: string | undefined): number =>
  field === undefined || field === "" ? NaN : Number(field);

const lineCount = (field: string | undefined): number =>
  field === undefined || field === "-" ? 0 : Number(field);

const offsetMinutesOf = (date: string): number => {
  const [, sign, hours = "0", minutes = "0"] = OFFSET.exec(date) ?? [];
  const total = Number(hours) * 60 + Number(minutes);
  return sign === "-" ? -total : total;
};

const openCommit = (sha: string, fields: ReadonlyArray<string>): OpenCommit => {
  const [
    parents,
    time,
    committerTime,
    date,
    authorName,
    authorEmail,
    committerName,
    committerEmail,
    trailers,
    message,
  ] = fields;
  const parsedTrailers = parseTrailers(trailers ?? "");
  return {
    sha,
    parents: (parents ?? "").split(" ").filter((parent) => parent !== ""),
    time: secondsOf(time),
    committerTime: secondsOf(committerTime),
    offsetMinutes: offsetMinutesOf(date ?? ""),
    author: { name: authorName ?? "", email: authorEmail ?? "" },
    committer: { name: committerName ?? "", email: committerEmail ?? "" },
    subject: (message ?? "").split("\n", 1)[0]?.trim() ?? "",
    trailers: parsedTrailers,
    markers: parseMarkers(message ?? "", parsedTrailers),
    changes: [],
  };
};

export class LogParser {
  #tail = "";
  #phase: Phase = "entry";
  #open: OpenCommit | undefined;
  #sha = "";
  #header: Array<string> = [];
  #counts = { added: 0, deleted: 0 };
  #renamedFrom = "";
  #raw = new Map<string, RawEntry>();
  #rawPaths = 0;
  #rawEntry: RawEntry | undefined;

  push(chunk: string): ReadonlyArray<Commit> {
    const tokens = (this.#tail + chunk).split("\0");
    this.#tail = tokens.pop() ?? "";
    return tokens.flatMap((token) => this.#consume(token));
  }

  end(): ReadonlyArray<Commit> {
    const last = this.#tail === "" ? [] : this.#consume(this.#tail);
    this.#tail = "";
    return [...last, ...this.#close()];
  }

  #consume(token: string): ReadonlyArray<Commit> {
    if (this.#phase === "header") {
      this.#readHeaderField(token);
      return [];
    }
    if (this.#phase === "rawPath") {
      this.#readRawPath(token);
      return [];
    }
    if (this.#phase === "renamedFrom") {
      this.#renamedFrom = token;
      this.#phase = "renamedTo";
      return [];
    }
    if (this.#phase === "renamedTo") {
      return this.#readRenamedTo(token);
    }
    return token.startsWith(COMMIT_MARKER)
      ? this.#begin(token.slice(COMMIT_MARKER.length))
      : this.#readEntry(token);
  }

  #readRenamedTo(path: string): ReadonlyArray<Commit> {
    this.#open?.changes.push({
      path,
      renamedFrom: this.#renamedFrom,
      ...this.#counts,
      ...this.#raw.get(path)?.blob,
    });
    this.#phase = "entry";
    return [];
  }

  #close(): ReadonlyArray<Commit> {
    const finished = this.#open;
    this.#open = undefined;
    return finished === undefined ? [] : [finished];
  }

  #begin(sha: string): ReadonlyArray<Commit> {
    const finished = this.#close();
    this.#sha = sha;
    this.#header = [];
    this.#raw = new Map();
    this.#phase = "header";
    return finished;
  }

  #readHeaderField(token: string): void {
    this.#header.push(token);
    if (this.#header.length === HEADER_FIELDS) {
      this.#open = openCommit(this.#sha, this.#header);
      this.#phase = "entry";
    }
  }

  #readRawPath(path: string): void {
    this.#rawPaths -= 1;
    if (this.#rawPaths === 0) {
      if (this.#rawEntry !== undefined) {
        this.#raw.set(path, this.#rawEntry);
      }
      this.#phase = "entry";
    }
  }

  #readEntry(token: string): ReadonlyArray<Commit> {
    const entry = token.replace(/^\n/u, "");
    const rawEntry = parseRawEntry(entry);
    if (rawEntry !== undefined) {
      this.#rawEntry = rawEntry;
      this.#rawPaths =
        rawEntry.status === "R" || rawEntry.status === "C" ? 2 : 1;
      this.#phase = "rawPath";
      return [];
    }
    const match = NUMSTAT.exec(entry);
    if (this.#open === undefined || match === null) {
      return [];
    }
    const [, added, deleted, path = ""] = match;
    this.#counts = { added: lineCount(added), deleted: lineCount(deleted) };
    if (path === "") {
      this.#phase = "renamedFrom";
    } else {
      const raw = this.#raw.get(path);
      this.#open.changes.push({
        path,
        ...this.#counts,
        ...raw?.blob,
        ...(raw?.status === "D" ? { removed: true } : {}),
      });
    }
    return [];
  }
}

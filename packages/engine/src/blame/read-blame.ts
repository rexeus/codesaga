import { Effect, Stream } from "effect";

import type { GitCommandFailed, GitError } from "../git/git-errors.js";
import { Git } from "../git/git.js";
import { BlameParser, blameArgs } from "./parse-blame.js";
import type { LineAuthors } from "./parse-blame.js";

const BLAME_CONCURRENCY = 8;

export type Blame = {
  readonly files: ReadonlyMap<string, LineAuthors>;
  readonly failed: ReadonlySet<string>;
};

export const NO_BLAME: Blame = { files: new Map(), failed: new Set() };

const blameFile = (file: string): Effect.Effect<LineAuthors, GitError, Git> =>
  Effect.gen(function* () {
    const git = yield* Git;
    const parser = new BlameParser();
    yield* git.stream(blameArgs(file)).pipe(
      Stream.runForEach((chunk) =>
        Effect.sync(() => {
          parser.push(chunk);
        }),
      ),
    );
    return parser.end();
  });

const isAbsentFromHead = ({ stderr }: GitCommandFailed): boolean =>
  /no such path/iu.test(stderr);

type Outcome = LineAuthors | "absent" | "failed";

const outcomeOf = (file: string): Effect.Effect<Outcome, GitError, Git> =>
  blameFile(file).pipe(
    Effect.catchTag("GitCommandFailed", (error) =>
      Effect.succeed<Outcome>(isAbsentFromHead(error) ? "absent" : "failed"),
    ),
  );

export const readBlame = (
  files: ReadonlyArray<string>,
): Effect.Effect<Blame, GitError, Git> =>
  Effect.forEach(files, outcomeOf, { concurrency: BLAME_CONCURRENCY }).pipe(
    Effect.map((outcomes) => {
      const blamed = new Map<string, LineAuthors>();
      const failed = new Set<string>();
      files.forEach((file, index) => {
        const outcome = outcomes[index];
        if (outcome === "failed") {
          failed.add(file);
        } else if (typeof outcome === "object") {
          blamed.set(file, outcome);
        }
      });
      return { files: blamed, failed };
    }),
  );

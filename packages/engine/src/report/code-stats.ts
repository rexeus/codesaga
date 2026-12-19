import { Schema } from "effect";

const Count = Schema.Natural;
const Share = Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 }));

const ChangedFile = Schema.Struct({
  path: Schema.String,
  revisions: Count,
});

export const CodeStats = Schema.Struct({
  files: Count,
  codeLines: Count,
  fileLength: Schema.Struct({
    min: Count,
    median: Schema.Finite,
    max: Count,
    histogram: Schema.optionalKey(Schema.Array(Count)),
    longestFile: Schema.NullOr(Schema.String),
  }),
  languages: Schema.Array(
    Schema.Struct({ name: Schema.String, files: Count, lines: Count }),
  ),
  tests: Schema.Struct({ files: Count, lines: Count }),
  churn: Schema.Struct({
    median: Schema.Finite,
    p90: Schema.Finite,
    revisions: Count,
    revisionLines: Count,
    histogram: Schema.optionalKey(Schema.Array(Count)),
    mostChanged: Schema.Array(ChangedFile).check(Schema.isMaxLength(5)),
  }),
  complexity: Schema.Struct({
    perLine: Schema.Finite,
    medianFile: Schema.Finite,
    deepestLevel: Count,
    histogram: Schema.optionalKey(Schema.Array(Count)),
    deepestFile: Schema.NullOr(
      Schema.Struct({ path: Schema.String, perLine: Schema.Finite }),
    ),
  }),
  style: Schema.Struct({
    indent: Schema.Struct({
      spacesShare: Share,
      tabsShare: Share,
      width: Count,
    }),
    lineLength: Schema.Struct({ median: Schema.Finite, p90: Schema.Finite }),
    commentLines: Schema.Struct({ lines: Count, share: Share }),
    conventionalCommits: Schema.optionalKey(
      Schema.Struct({ commits: Count, conventional: Count, share: Share }),
    ),
    commitSize: Schema.optionalKey(
      Schema.Struct({
        commits: Count,
        median: Schema.Finite,
        p90: Schema.Finite,
      }),
    ),
  }),
});
export type CodeStats = typeof CodeStats.Type;

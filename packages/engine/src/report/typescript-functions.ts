import { Schema } from "effect";

const Count = Schema.Natural;
const Share = Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 }));

const FunctionEntry = Schema.Struct({
  name: Schema.String,
  path: Schema.String,
  line: Count,
  complexity: Count,
  lines: Count,
});

const FunctionsPart = Schema.Struct({
  files: Count,
  codeLines: Count,
  functions: Count,
  complexity: Schema.Struct({
    bands: Schema.Array(Count),
    p50: Schema.Finite,
    p90: Schema.Finite,
    max: Count,
  }),
  over15: Schema.Struct({
    functions: Count,
    share: Share,
    lines: Count,
    lineShare: Share,
  }),
  top: Schema.Array(FunctionEntry).check(Schema.isMaxLength(5)),
  lengths: Schema.Array(Count),
  longParameterLists: Count,
  maxDepth: Count,
});
export type FunctionsPart = typeof FunctionsPart.Type;

export const Functions = Schema.Struct({
  production: FunctionsPart,
  tests: FunctionsPart,
});
export type Functions = typeof Functions.Type;

export const ComplexityAndChange = Schema.Struct({
  files: Count,
  shallow: Schema.optionalKey(Schema.Literal(true)),
  revisions: Count,
  complexFiles: Count,
  complexRevisions: Count,
  complexRevisionShare: Share,
  hotspots: Schema.Array(
    Schema.Struct({
      path: Schema.String,
      complexity: Count,
      revisions: Count,
    }),
  ).check(Schema.isMaxLength(5)),
});
export type ComplexityAndChange = typeof ComplexityAndChange.Type;

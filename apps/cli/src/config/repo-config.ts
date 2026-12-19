import { Result, Schema, SchemaIssue } from "effect";

import { GateLimitsConfig } from "../check/gate-limits.js";

const Matcher = Schema.Trim.check(Schema.isNonEmpty());

const Signature = Schema.Struct({
  name: Schema.NonEmptyString,
  emails: Schema.optionalKey(Schema.Array(Matcher)),
  names: Schema.optionalKey(Schema.Array(Matcher)),
}).check(
  Schema.makeFilter(
    ({ emails = [], names = [] }) =>
      emails.length + names.length > 0 ||
      "Expected at least one entry in emails or names",
  ),
);

const Detail = Schema.Int.check(Schema.isGreaterThanOrEqualTo(1));

const RepoConfig = Schema.Struct({
  include: Schema.optionalKey(Schema.Array(Schema.String)),
  exclude: Schema.optionalKey(Schema.Array(Schema.String)),
  since: Schema.optionalKey(Schema.String),
  limit: Schema.optionalKey(Schema.Natural),
  detail: Schema.optionalKey(Detail),
  depth: Schema.optionalKey(Detail),
  blame: Schema.optionalKey(Schema.Boolean),
  signatures: Schema.optionalKey(
    Schema.Struct({
      bots: Schema.optionalKey(Schema.Array(Signature)),
      agents: Schema.optionalKey(Schema.Array(Signature)),
    }),
  ),
  gates: Schema.optionalKey(GateLimitsConfig),
});

export type RepoConfig = (typeof RepoConfig)["Type"];

const decodeText = Schema.decodeUnknownResult(
  Schema.fromJsonString(RepoConfig),
  {
    onExcessProperty: "error",
    errors: "all",
  },
);

const formatProblems = SchemaIssue.makeFormatterStandardSchemaV1({
  leafHook: (issue) =>
    issue._tag === "UnexpectedKey"
      ? "unknown key"
      : SchemaIssue.defaultLeafHook(issue),
});

const keyPath = (
  path: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }>,
): string =>
  path.reduce<string>((text, segment) => {
    const key = typeof segment === "object" ? segment.key : segment;
    if (typeof key === "number") {
      return `${text}[${key}]`;
    }
    return text === "" ? String(key) : `${text}.${String(key)}`;
  }, "");

export const decodeRepoConfig = (
  text: string,
): Result.Result<RepoConfig, ReadonlyArray<string>> =>
  Result.mapError(decodeText(text), ({ issue }) =>
    formatProblems(issue).issues.map(({ path = [], message }) =>
      path.length === 0 ? message : `${keyPath(path)}: ${message}`,
    ),
  );

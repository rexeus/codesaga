import type { FactsResult, SourceText } from "@codesaga/engine";

export const PARSE_CHILD_ENV = "CODESAGA_PARSE_CHILD";

export type ChildReady =
  | { readonly type: "ready"; readonly version: string }
  | { readonly type: "unavailable"; readonly reason: string };

export type ParseKind = "facts" | "digest";

export type ParseRequest = {
  readonly type: "parse";
  readonly kind: ParseKind;
  readonly sources: ReadonlyArray<SourceText>;
};

export type ParseReply = {
  readonly type: "verdicts";
  readonly results: ReadonlyArray<FactsResult<unknown>>;
};

const hasType = (value: unknown, type: string): value is { type: string } =>
  typeof value === "object" &&
  value !== null &&
  "type" in value &&
  value.type === type;

export const isChildReady = (value: unknown): value is ChildReady =>
  (hasType(value, "ready") &&
    "version" in value &&
    typeof value.version === "string") ||
  (hasType(value, "unavailable") &&
    "reason" in value &&
    typeof value.reason === "string");

export const isParseReply = (value: unknown): value is ParseReply =>
  hasType(value, "verdicts") &&
  "results" in value &&
  Array.isArray(value.results);

export const isParseRequest = (value: unknown): value is ParseRequest =>
  hasType(value, "parse") &&
  "kind" in value &&
  (value.kind === "facts" || value.kind === "digest") &&
  "sources" in value &&
  Array.isArray(value.sources);

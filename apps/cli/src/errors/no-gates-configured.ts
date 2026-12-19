import { Schema } from "effect";

export class NoGatesConfigured extends Schema.TaggedError<NoGatesConfigured>()(
  "NoGatesConfigured",
  {},
) {}

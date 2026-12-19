import { Schema } from "effect";

export class GatesFailed extends Schema.TaggedError<GatesFailed>()(
  "GatesFailed",
  { failed: Schema.Natural, total: Schema.Natural },
) {}

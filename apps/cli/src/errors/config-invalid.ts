import { Schema } from "effect";

export class ConfigInvalid extends Schema.TaggedError<ConfigInvalid>()(
  "ConfigInvalid",
  {
    file: Schema.String,
    problems: Schema.Array(Schema.String),
  },
) {}

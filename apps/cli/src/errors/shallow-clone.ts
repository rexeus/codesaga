import { Schema } from "effect";

export class ShallowClone extends Schema.TaggedError<ShallowClone>()(
  "ShallowClone",
  {},
) {}

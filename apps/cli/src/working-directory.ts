import { Context } from "effect";

export const WorkingDirectory = Context.Reference<string>(
  "codesaga/WorkingDirectory",
  { defaultValue: () => process.cwd() },
);

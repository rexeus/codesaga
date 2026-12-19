import { Context, Effect } from "effect";

export type ParseProgressReport = {
  readonly update: (done: number, total: number) => Effect.Effect<void>;
};

export const ParseProgress = Context.Reference<ParseProgressReport>(
  "@codesaga/engine/typescript/ParseProgress",
  { defaultValue: () => ({ update: () => Effect.void }) },
);

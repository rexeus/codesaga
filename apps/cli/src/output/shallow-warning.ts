import { Console, Effect } from "effect";

export const warnIfShallow = (shallow: boolean): Effect.Effect<void> =>
  shallow
    ? Console.error(
        "codesaga: shallow clone: history before its oldest fetched commit is missing; run git fetch --unshallow for full results",
      )
    : Effect.void;

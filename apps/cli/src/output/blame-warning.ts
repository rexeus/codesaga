import { Console, Effect } from "effect";

export const warnIfBlameSkipped = (
  lineOwners: { readonly skippedFiles: number } | undefined,
): Effect.Effect<void> => {
  const skipped = lineOwners?.skippedFiles ?? 0;
  return skipped === 0
    ? Effect.void
    : Console.error(
        `codesaga: git blame failed for ${skipped} ${skipped === 1 ? "file" : "files"}; line owners cover the rest`,
      );
};

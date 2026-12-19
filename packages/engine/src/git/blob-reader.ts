import { Effect, Stream } from "effect";

import { FrameParser } from "./blob-frames.js";
import type { Frame } from "./blob-frames.js";
import { GitCommandFailed } from "./git-errors.js";
import type { GitError } from "./git-errors.js";
import { Git } from "./git.js";

export type BlobRef = {
  readonly oid: string;
  readonly mode?: string;
};

export type SkipReason =
  | "binary"
  | "symlink"
  | "submodule"
  | "too-large"
  | "unreadable";

export type BlobRead =
  | { readonly oid: string; readonly text: string }
  | { readonly oid: string; readonly skipped: SkipReason };

const SKIPPED_BY_MODE = new Map<string, SkipReason>([
  ["120000", "symlink"],
  ["160000", "submodule"],
]);
const FULL_ID = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/u;

export const skipBeforeReading = ({
  oid,
  mode,
}: BlobRef): SkipReason | undefined => {
  if (!FULL_ID.test(oid)) {
    return "unreadable";
  }
  return mode === undefined ? undefined : SKIPPED_BY_MODE.get(mode);
};

const skipped = (oid: string, reason: SkipReason): BlobRead => ({
  oid,
  skipped: reason,
});

const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

const decode = (oid: string, content: Uint8Array): BlobRead => {
  try {
    return { oid, text: decoder.decode(content) };
  } catch (error) {
    if (error instanceof RangeError) {
      return skipped(oid, "too-large");
    }
    return skipped(oid, "binary");
  }
};

const malformed = (header: string) =>
  new GitCommandFailed({
    args: ["cat-file", "--batch"],
    exitCode: -1,
    stderr: `unexpected output: ${header}`,
  });

const readOf = (frame: Frame): Effect.Effect<BlobRead, GitError> => {
  if ("malformed" in frame) {
    return Effect.fail(malformed(frame.malformed));
  }
  if ("content" in frame) {
    return Effect.succeed(decode(frame.oid, frame.content));
  }
  return Effect.succeed(
    skipped(frame.oid, "tooLarge" in frame ? "too-large" : "unreadable"),
  );
};

export type ReadOptions = {
  readonly maxBytes?: number;
};

export const readBlobs = (
  blobs: ReadonlyArray<BlobRef>,
  options: ReadOptions = {},
): Stream.Stream<BlobRead, GitError, Git> =>
  Stream.unwrap(
    Effect.gen(function* () {
      const git = yield* Git;
      const refused = blobs.flatMap((blob): Array<BlobRead> => {
        const reason = skipBeforeReading(blob);
        return reason === undefined ? [] : [skipped(blob.oid, reason)];
      });
      const requested = blobs
        .filter((blob) => skipBeforeReading(blob) === undefined)
        .map(({ oid }) => oid);
      if (requested.length === 0) {
        return Stream.fromIterable(refused);
      }
      return Stream.concat(
        Stream.fromIterable(refused),
        git.bytes(["cat-file", "--batch"], `${requested.join("\n")}\n`).pipe(
          Stream.mapAccum(
            () => new FrameParser(options.maxBytes),
            (parser, chunk) => [parser, parser.push(chunk)],
            { onHalt: (parser) => parser.end() },
          ),
          Stream.mapEffect((frame) => readOf(frame)),
        ),
      );
    }),
  );

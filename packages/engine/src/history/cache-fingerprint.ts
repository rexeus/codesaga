import { Effect, FileSystem, Path } from "effect";

import { Git } from "../git/git.js";
import { LOG_FORMAT_ARGS, PARSER_VERSION } from "./parse-log.js";

const sha256 = (text: string): Effect.Effect<string> =>
  Effect.promise(() =>
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
  ).pipe(
    Effect.map((digest) =>
      Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0"),
      ).join(""),
    ),
  );

const textOrEmpty = (
  git: Git["Service"],
  args: ReadonlyArray<string>,
): Effect.Effect<string> =>
  git.text(args).pipe(
    Effect.map((output) => output.trim()),
    Effect.orElseSucceed(() => ""),
  );

export const logFingerprint = (
  root: string,
  skipCommits: ReadonlySet<string>,
): Effect.Effect<string, never, Git | FileSystem.FileSystem | Path.Path> =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const git = yield* Git;
    const readOrEmpty = (file: string) =>
      fs
        .readFileString(path.resolve(root, file))
        .pipe(Effect.orElseSucceed(() => ""));
    const graftsFile = yield* textOrEmpty(git, [
      "rev-parse",
      "--git-path",
      "info/grafts",
    ]);
    const mailmapFile = yield* textOrEmpty(git, [
      "config",
      "--type=path",
      "--get",
      "mailmap.file",
    ]);
    const mailmapBlob = yield* textOrEmpty(git, [
      "config",
      "--get",
      "mailmap.blob",
    ]);
    return yield* sha256(
      JSON.stringify({
        args: LOG_FORMAT_ARGS,
        parserVersion: PARSER_VERSION,
        replaceRefs: yield* textOrEmpty(git, [
          "for-each-ref",
          "--format=%(refname) %(objectname)",
          "refs/replace/",
        ]),
        grafts: graftsFile === "" ? "" : yield* readOrEmpty(graftsFile),
        workTreeMailmap: yield* readOrEmpty(".mailmap"),
        mailmapFile,
        mailmapFileContent:
          mailmapFile === "" ? "" : yield* readOrEmpty(mailmapFile),
        mailmapBlob,
        mailmapBlobId:
          mailmapBlob === ""
            ? ""
            : yield* textOrEmpty(git, [
                "rev-parse",
                "--verify",
                "--quiet",
                mailmapBlob,
              ]),
        shallow: [...skipCommits].toSorted(),
      }),
    );
  });

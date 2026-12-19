import type { TypeScriptParser } from "@codesaga/engine";
import { NodeServices } from "@effect/platform-node";
import { ConfigProvider, Console, Effect, Layer, Runtime, Stdio } from "effect";

import { runCli } from "../cli.js";
import { WorkingDirectory } from "../working-directory.js";
import { inProcessParserLayer } from "./in-process-parser.js";
import { stubGithub, unscripted } from "./stub-github.js";
import type { GithubReply, GithubRequest } from "./stub-github.js";

export type JourneyOptions = {
  readonly args: ReadonlyArray<string>;
  readonly cwd?: string;
  readonly env?: Record<string, string>;
  readonly github?: (request: GithubRequest) => GithubReply;
  readonly parser?: Layer.Layer<TypeScriptParser>;
  readonly stdoutIsTerminal?: boolean;
};

export type JourneyResult = {
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: number;
  readonly githubRequests: ReadonlyArray<GithubRequest>;
};

export const journey = (
  options: JourneyOptions,
): Effect.Effect<JourneyResult> =>
  Effect.gen(function* () {
    const stdout: Array<string> = [];
    const stderr: Array<string> = [];
    const captured: Console.Console = {
      ...globalThis.console,
      log: (...values) => {
        stdout.push(values.map(String).join(" "));
      },
      error: (...values) => {
        stderr.push(values.map(String).join(" "));
      },
    };
    const github = stubGithub(options.github ?? (() => unscripted));
    const environment = Layer.mergeAll(
      NodeServices.layer,
      options.parser ?? inProcessParserLayer,
      github.layer,
      Stdio.layerTest({
        stdoutIsTerminal: Effect.succeed(options.stdoutIsTerminal ?? false),
      }),
      Layer.succeed(
        ConfigProvider.ConfigProvider,
        ConfigProvider.fromEnvRecord(options.env ?? {}),
      ),
    );
    const exit = yield* runCli(options.args).pipe(
      Effect.provideService(Console.Console, captured),
      Effect.provideService(WorkingDirectory, options.cwd ?? process.cwd()),
      Effect.provide(environment),
      Effect.exit,
    );
    let exitCode = 0;
    Runtime.defaultTeardown(exit, (code) => {
      exitCode = code;
    });
    return {
      stdout: stdout.join("\n"),
      stderr: stderr.join("\n"),
      exitCode,
      githubRequests: github.requests,
    };
  });

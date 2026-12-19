import { locateRepository } from "@codesaga/engine";
import type {
  AnalyzeError,
  AnalyzeOptions,
  GithubError,
} from "@codesaga/engine";
import { Effect, Option } from "effect";
import type { FileSystem, Path } from "effect";
import type { ChildProcessSpawner } from "effect/process";

import { ConfigInvalid } from "../errors/config-invalid.js";
import { version } from "../version.js";
import { loadRepoConfig } from "./load-repo-config.js";
import type { RepoConfig } from "./repo-config.js";

export type SettingFlags = {
  readonly since: Option.Option<string>;
  readonly compare: Option.Option<string>;
  readonly include: ReadonlyArray<string>;
  readonly exclude: ReadonlyArray<string>;
  readonly limit: Option.Option<number>;
  readonly detail: Option.Option<number>;
  readonly blame: Option.Option<boolean>;
};

export type Settings = Pick<
  AnalyzeOptions,
  "since" | "include" | "exclude" | "signatures" | "detail"
> & {
  readonly blame: boolean;
  readonly limit: number | undefined;
  readonly gates: RepoConfig["gates"];
  readonly sinceFromConfig: boolean;
  readonly configFile: string;
};

export const resolveSettings = (
  cwd: string,
  flags: SettingFlags,
): Effect.Effect<
  Settings,
  AnalyzeError | ConfigInvalid,
  ChildProcessSpawner.ChildProcessSpawner | FileSystem.FileSystem | Path.Path
> =>
  Effect.gen(function* () {
    const { file, config } = yield* locateRepository(cwd).pipe(
      Effect.flatMap(loadRepoConfig),
    );
    const sinceFromConfig =
      Option.isNone(flags.since) &&
      Option.isNone(flags.compare) &&
      config.since !== undefined;
    return {
      since: sinceFromConfig
        ? config.since
        : Option.getOrUndefined(flags.since),
      include:
        flags.include.length > 0 ? flags.include : (config.include ?? []),
      exclude:
        flags.exclude.length > 0 ? flags.exclude : (config.exclude ?? []),
      signatures: config.signatures,
      limit: Option.getOrElse(flags.limit, () => config.limit),
      detail: Option.getOrElse(
        flags.detail,
        () => config.detail ?? config.depth,
      ),
      blame: Option.getOrElse(flags.blame, () => config.blame ?? false),
      gates: config.gates,
      sinceFromConfig,
      configFile: file,
    };
  });

export const engineOptions = (
  settings: Settings,
): Pick<
  AnalyzeOptions,
  "since" | "include" | "exclude" | "signatures" | "detail" | "toolVersion"
> => ({
  since: settings.since,
  include: settings.include,
  exclude: settings.exclude,
  signatures: settings.signatures,
  detail: settings.detail,
  toolVersion: version,
});

export const blameConfigSince =
  (settings: Settings) =>
  <A, E extends AnalyzeError | GithubError, R>(
    analysis: Effect.Effect<A, E, R>,
  ): Effect.Effect<A, E | ConfigInvalid, R> =>
    Effect.mapError(analysis, (error) =>
      error._tag === "InvalidSince" && settings.sinceFromConfig
        ? new ConfigInvalid({
            file: settings.configFile,
            problems: [
              `since: invalid "${error.input}": use <n>d, <n>w, <n>m, <n>y or YYYY-MM-DD`,
            ],
          })
        : error,
    );

import { Effect } from "effect";

import type { GitCommandFailed, GitError } from "../git/git-errors.js";
import { Git } from "../git/git.js";
import { NotAGithubRemote } from "./github-errors.js";

export type GithubRepository = {
  readonly host: string;
  readonly port: number | null;
  readonly owner: string;
  readonly name: string;
};

const NAME = String.raw`[\w.-]+`;
const URL_FORM = new RegExp(
  String.raw`^(?:(https?)|ssh|git|git\+ssh|ssh\+git)://(?:[^/]*@)?([^/:@]+)(?::(\d+))?/(${NAME})/(${NAME}?)(?:\.git)?/?$`,
  "u",
);
const SCP_FORM = new RegExp(
  String.raw`^(?:[^@/:]+@)?([^/:@]+):(${NAME})/(${NAME}?)(?:\.git)?/?$`,
  "u",
);

const SSH_ALIAS = "ssh.github.com";
export const DOTCOM = "github.com";

type UrlParts = {
  readonly host: string | undefined;
  readonly port: string | undefined;
  readonly owner: string | undefined;
  readonly name: string | undefined;
};

const partsOf = (url: string): UrlParts => {
  const form = URL_FORM.exec(url);
  if (form !== null) {
    const [, httpScheme, host, port, owner, name] = form;
    return {
      host,
      port: httpScheme === undefined ? undefined : port,
      owner,
      name,
    };
  }
  const [, host, owner, name] = SCP_FORM.exec(url) ?? [];
  return { host, port: undefined, owner, name };
};

const parseRemoteUrl = (url: string): GithubRepository | undefined => {
  const { host, port, owner, name } = partsOf(url);
  if (
    host === undefined ||
    owner === undefined ||
    name === undefined ||
    name === "." ||
    name === ".."
  ) {
    return undefined;
  }
  const lowerHost = host.toLowerCase();
  return lowerHost === SSH_ALIAS
    ? { host: DOTCOM, port: null, owner, name }
    : {
        host: lowerHost,
        port: port === undefined ? null : Number(port),
        owner,
        name,
      };
};

const withoutCredentials = (url: string): string =>
  url.replace(/^([a-z+]+:\/\/)[^/]*@/iu, "$1");

export const readOrigin: Effect.Effect<
  GithubRepository,
  NotAGithubRemote | GitError,
  Git
> = Effect.gen(function* () {
  const git = yield* Git;
  const url = yield* git.text(["remote", "get-url", "origin"]).pipe(
    Effect.map((output) => output.trim()),
    Effect.catchTag(
      "GitCommandFailed",
      (failure): Effect.Effect<never, NotAGithubRemote | GitCommandFailed> =>
        Effect.fail(
          failure.stderr.includes("No such remote")
            ? new NotAGithubRemote({ remote: null })
            : failure,
        ),
    ),
  );
  const repository = parseRemoteUrl(url);
  return repository === undefined
    ? yield* new NotAGithubRemote({ remote: withoutCredentials(url) })
    : repository;
});

import { Schema } from "effect";

export class GithubTokenMissing extends Schema.TaggedError<GithubTokenMissing>()(
  "GithubTokenMissing",
  { host: Schema.String },
) {}

export class GithubHostUnconfirmed extends Schema.TaggedError<GithubHostUnconfirmed>()(
  "GithubHostUnconfirmed",
  { host: Schema.String },
) {}

export class NotAGithubRemote extends Schema.TaggedError<NotAGithubRemote>()(
  "NotAGithubRemote",
  { remote: Schema.NullOr(Schema.String) },
) {}

export class GithubRateLimited extends Schema.TaggedError<GithubRateLimited>()(
  "GithubRateLimited",
  { resetAt: Schema.NullOr(Schema.String) },
) {}

export class GithubTokenRejected extends Schema.TaggedError<GithubTokenRejected>()(
  "GithubTokenRejected",
  { host: Schema.String },
) {}

export class GithubRequestFailed extends Schema.TaggedError<GithubRequestFailed>()(
  "GithubRequestFailed",
  { status: Schema.NullOr(Schema.Int), message: Schema.String },
) {}

export type GithubError =
  | GithubTokenMissing
  | GithubTokenRejected
  | GithubHostUnconfirmed
  | NotAGithubRemote
  | GithubRateLimited
  | GithubRequestFailed;

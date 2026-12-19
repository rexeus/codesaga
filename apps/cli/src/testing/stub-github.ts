import { Effect, Layer, Schema } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

const RequestBody = Schema.fromJsonString(
  Schema.Struct({
    variables: Schema.Struct({
      q: Schema.String,
      cursor: Schema.NullOr(Schema.String),
    }),
  }),
);

export type GithubRequest = {
  readonly url: string;
  readonly authorization: string | undefined;
  readonly search: string;
  readonly cursor: string | null;
};

export type GithubReply = {
  readonly status?: number;
  readonly headers?: Readonly<Record<string, string>>;
  readonly body?: unknown;
};

export const searchResult = (nodes: ReadonlyArray<unknown>): GithubReply => ({
  body: {
    data: {
      search: {
        issueCount: nodes.length,
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes,
      },
    },
  },
});

export const unscripted: GithubReply = {
  status: 500,
  body: { message: "unscripted request" },
};

export const stubGithub = (
  reply: (request: GithubRequest) => GithubReply,
): {
  readonly requests: Array<GithubRequest>;
  readonly layer: Layer.Layer<HttpClient.HttpClient>;
} => {
  const requests: Array<GithubRequest> = [];
  const client = HttpClient.make((request) => {
    const { variables } = Schema.decodeSync(RequestBody)(
      request.body._tag === "Uint8Array"
        ? new TextDecoder().decode(request.body.body)
        : "",
    );
    const recorded: GithubRequest = {
      url: request.url,
      authorization: request.headers["authorization"],
      search: variables.q,
      cursor: variables.cursor,
    };
    requests.push(recorded);
    const scripted = reply(recorded);
    return Effect.succeed(
      HttpClientResponse.fromWeb(
        request,
        new Response(JSON.stringify(scripted.body ?? {}), {
          status: scripted.status ?? 200,
          headers: scripted.headers ?? {},
        }),
      ),
    );
  });
  return { requests, layer: Layer.succeed(HttpClient.HttpClient, client) };
};

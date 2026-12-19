import { NodeServices } from "@effect/platform-node";
import {
  ConfigProvider,
  Effect,
  Layer,
  Queue,
  Schema,
  Sink,
  Stdio,
  Stream,
} from "effect";
import type { Cause, Scope } from "effect";

import { runCli } from "../cli.js";
import { WorkingDirectory } from "../working-directory.js";
import { inProcessParserLayer } from "./in-process-parser.js";
import { stubGithub, unscripted } from "./stub-github.js";
import type { GithubReply, GithubRequest } from "./stub-github.js";

const ToolResult = Schema.Struct({
  isError: Schema.Boolean,
  content: Schema.Array(
    Schema.Struct({ type: Schema.String, text: Schema.String }),
  ),
  structuredContent: Schema.optionalKey(Schema.Unknown),
});

const Response = Schema.Struct({
  jsonrpc: Schema.Literal("2.0"),
  id: Schema.optionalKey(Schema.Union([Schema.Finite, Schema.String])),
  result: Schema.optionalKey(Schema.Unknown),
});

export type McpSessionOptions = {
  readonly env?: Record<string, string>;
  readonly github?: (request: GithubRequest) => GithubReply;
};

export type McpSession = {
  readonly request: (
    method: string,
    params?: unknown,
  ) => Effect.Effect<unknown>;
  readonly callTool: (
    name: string,
    args: Record<string, unknown>,
  ) => Effect.Effect<typeof ToolResult.Type>;
};

const offerResponse =
  (responses: Queue.Queue<typeof Response.Type>) => (line: string) =>
    Schema.decodeUnknownEffect(Response)(JSON.parse(line)).pipe(
      Effect.flatMap((response) => Queue.offer(responses, response)),
      Effect.orDie,
    );

const startServer = (cwd: string, options: McpSessionOptions) =>
  Effect.gen(function* () {
    const stdin = yield* Queue.unbounded<Uint8Array, Cause.Done>();
    const stdout = yield* Queue.unbounded<string | Uint8Array>();
    const responses = yield* Queue.unbounded<typeof Response.Type>();
    yield* runCli(["mcp"]).pipe(
      Effect.provideService(WorkingDirectory, cwd),
      Effect.provide([
        NodeServices.layer,
        inProcessParserLayer,
        stubGithub(options.github ?? (() => unscripted)).layer,
        Layer.succeed(
          ConfigProvider.ConfigProvider,
          ConfigProvider.fromEnvRecord(options.env ?? {}),
        ),
        Stdio.layerTest({
          stdin: Stream.fromQueue(stdin),
          stdout: () => Sink.forEach((chunk) => Queue.offer(stdout, chunk)),
        }),
      ]),
      Effect.forkScoped,
    );
    yield* Effect.addFinalizer(() => Queue.end(stdin));
    const decoder = new TextDecoder();
    let pending = "";
    yield* Queue.take(stdout).pipe(
      Effect.flatMap((chunk) => {
        pending += typeof chunk === "string" ? chunk : decoder.decode(chunk);
        const complete = pending.split("\n");
        pending = complete.pop() ?? "";
        return Effect.forEach(complete, offerResponse(responses));
      }),
      Effect.forever,
      Effect.forkScoped,
    );
    return { stdin, responses };
  });

export const startMcpSession = (
  cwd: string,
  options: McpSessionOptions = {},
): Effect.Effect<McpSession, never, Scope.Scope> =>
  Effect.gen(function* () {
    const { stdin, responses } = yield* startServer(cwd, options);
    const encoder = new TextEncoder();
    const send = (message: object) =>
      Queue.offer(
        stdin,
        encoder.encode(`${JSON.stringify({ jsonrpc: "2.0", ...message })}\n`),
      );
    let nextId = 1;
    const request = (method: string, params?: unknown) =>
      Effect.gen(function* () {
        const id = nextId++;
        yield* send({ id, method, params });
        while (true) {
          const response = yield* Queue.take(responses);
          if (response.id === id) {
            return response.result;
          }
        }
      });
    yield* request("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "journey", version: "0.0.0" },
    });
    yield* send({ method: "notifications/initialized" });
    return {
      request,
      callTool: (name, args) =>
        request("tools/call", { name, arguments: args }).pipe(
          Effect.flatMap(Schema.decodeUnknownEffect(ToolResult)),
          Effect.orDie,
        ),
    };
  });

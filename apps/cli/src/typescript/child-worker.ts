import { fork } from "node:child_process";

import type { FactsResult, SourceText } from "@codesaga/engine";

import type { PoolWorker, WorkerStart } from "./parse-pool.js";
import {
  isChildReady,
  isParseReply,
  PARSE_CHILD_ENV,
} from "./parse-protocol.js";
import type { ParseKind } from "./parse-protocol.js";

export type ChildCommand = {
  readonly entry: string;
  readonly execArgv: ReadonlyArray<string>;
};

type Verdicts = ReadonlyArray<FactsResult<unknown>> | undefined;

export const forkWorker = (command: ChildCommand): Promise<WorkerStart> =>
  new Promise((resolve) => {
    const child = fork(command.entry, [], {
      env: { ...process.env, [PARSE_CHILD_ENV]: "1" },
      execArgv: [...command.execArgv],
      stdio: ["ignore", "ignore", "inherit", "ipc"],
      serialization: "advanced",
    });
    let pending: ((verdicts: Verdicts) => void) | undefined;
    let started = false;

    const worker: PoolWorker = {
      run: (sources: ReadonlyArray<SourceText>, kind: ParseKind) =>
        new Promise<Verdicts>((done) => {
          pending = (verdicts) => {
            done(verdicts?.length === sources.length ? verdicts : undefined);
          };
          child.send({ type: "parse", kind, sources }, (error) => {
            if (error !== null) {
              pending?.(undefined);
              pending = undefined;
            }
          });
        }),
      stop: () => {
        child.kill();
      },
    };
    const start = (result: WorkerStart): void => {
      if (!started) {
        started = true;
        resolve(result);
      }
    };
    const died = (reason: string): void => {
      pending?.(undefined);
      pending = undefined;
      start({ kind: "unavailable", reason });
    };

    child.on("message", (message: unknown) => {
      if (isChildReady(message)) {
        start(
          message.type === "ready"
            ? { kind: "ready", version: message.version, worker }
            : { kind: "unavailable", reason: message.reason },
        );
      } else if (isParseReply(message)) {
        const answer = pending;
        pending = undefined;
        answer?.(message.results);
      }
    });
    child.on("error", (error) => {
      died(error.message);
    });
    child.on("exit", () => {
      died("the parser process exited before it was ready");
    });
  });

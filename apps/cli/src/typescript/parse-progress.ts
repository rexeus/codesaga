import { ParseProgress } from "@codesaga/engine";
import { Clock, Effect, Layer } from "effect";

const MIN_INTERVAL_MS = 100;
const CLEAR_LINE = "\r\u001B[K";
const MIN_ESTIMATE_ELAPSED_MS = 3_000;
const ESTIMATE_STEP_SECONDS = 5;
const SECONDS_PER_MINUTE = 60;

export type ProgressOutput = {
  readonly isTTY?: boolean | undefined;
  readonly write: (text: string) => unknown;
};

const formatted = (count: number): string => count.toLocaleString("en-US");

const remainingText = (
  elapsedMs: number,
  done: number,
  total: number,
): string | undefined => {
  if (done <= 0 || elapsedMs < MIN_ESTIMATE_ELAPSED_MS) {
    return undefined;
  }
  const seconds =
    Math.ceil(
      (elapsedMs * (total - done)) / done / 1_000 / ESTIMATE_STEP_SECONDS,
    ) * ESTIMATE_STEP_SECONDS;
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
  return minutes === 0
    ? `${seconds}s`
    : `${minutes}m ${seconds % SECONDS_PER_MINUTE}s`;
};

export const parseProgressLayer = (output: ProgressOutput) =>
  Layer.effect(
    ParseProgress,
    Effect.gen(function* () {
      if (output.isTTY !== true) {
        return { update: () => Effect.void };
      }
      let lastWrite = Number.NEGATIVE_INFINITY;
      let startedAt: number | undefined;
      let shown = false;
      const clear = Effect.sync(() => {
        if (shown) {
          output.write(CLEAR_LINE);
          shown = false;
        }
      });
      yield* Effect.addFinalizer(() => clear);
      return {
        update: (done: number, total: number) =>
          Effect.gen(function* () {
            const now = yield* Clock.currentTimeMillis;
            startedAt = done === 0 ? now : (startedAt ?? now);
            if (done >= total) {
              yield* clear;
            } else if (now - lastWrite >= MIN_INTERVAL_MS) {
              lastWrite = now;
              shown = true;
              const left = remainingText(now - startedAt, done, total);
              output.write(
                `${CLEAR_LINE}Reading TypeScript history: ${formatted(done)} / ${formatted(total)} file versions${left === undefined ? "" : `, about ${left} left`}`,
              );
            }
          }),
      };
    }),
  );

import type { FactsResult, SourceText } from "@codesaga/engine";

import type { ParseKind } from "./parse-protocol.js";

type Verdict = FactsResult<unknown>;

export type PoolWorker = {
  readonly run: (
    sources: ReadonlyArray<SourceText>,
    kind: ParseKind,
  ) => Promise<ReadonlyArray<Verdict> | undefined>;
  readonly stop: () => void;
};

export type WorkerStart =
  | {
      readonly kind: "ready";
      readonly version: string;
      readonly worker: PoolWorker;
    }
  | { readonly kind: "unavailable"; readonly reason: string };

export type PoolReadiness =
  | { readonly kind: "ready"; readonly version: string }
  | { readonly kind: "unavailable"; readonly reason: string };

export type Pool = {
  readonly ready: () => Promise<PoolReadiness>;
  readonly factsOf: (
    sources: ReadonlyArray<SourceText>,
  ) => Promise<ReadonlyArray<Verdict>>;
  readonly digestsOf: (
    sources: ReadonlyArray<SourceText>,
  ) => Promise<ReadonlyArray<Verdict>>;
  readonly stop: () => void;
};

const BATCH_FILES = 500;
const BATCH_CHARACTERS = 2_000_000;
const MAX_CRASHES_PER_BATCH = 40;

const BATCH_TIMEOUT_MS = 30_000;
const BATCH_TIMEOUT_MS_PER_MEGABYTE = 1_000;

const CRASHED: Verdict = { kind: "skipped", reason: "parser-crashed" };

const batchesOf = (
  sources: ReadonlyArray<SourceText>,
): ReadonlyArray<ReadonlyArray<SourceText>> => {
  const batches: Array<Array<SourceText>> = [];
  let characters = 0;
  for (const source of sources) {
    const current = batches.at(-1);
    if (
      current === undefined ||
      current.length >= BATCH_FILES ||
      characters + source.text.length > BATCH_CHARACTERS
    ) {
      batches.push([source]);
      characters = source.text.length;
    } else {
      current.push(source);
      characters += source.text.length;
    }
  }
  return batches;
};

const timeoutOf = (sources: Batch): number =>
  BATCH_TIMEOUT_MS +
  (BATCH_TIMEOUT_MS_PER_MEGABYTE *
    sources.reduce((sum, { text }) => sum + text.length, 0)) /
    1_000_000;

const within = async <A>(
  work: Promise<A>,
  milliseconds: number,
): Promise<A | undefined> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const silence = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => {
      resolve(undefined);
    }, milliseconds);
  });
  try {
    return await Promise.race([work, silence]);
  } finally {
    clearTimeout(timer);
  }
};

type Lane = { worker: PoolWorker | undefined; crashes: number };

type Batch = ReadonlyArray<SourceText>;

type Call = {
  readonly batches: ReadonlyArray<Batch>;
  readonly results: Array<ReadonlyArray<Verdict> | undefined>;
  readonly next: () => number;
  readonly kind: ParseKind;
};

class WorkerPool implements Pool {
  readonly #start: () => Promise<WorkerStart>;
  readonly #size: number;
  readonly #alive = new Set<PoolWorker>();
  readonly #idle: Array<PoolWorker> = [];
  #first: Promise<WorkerStart> | undefined;

  constructor(start: () => Promise<WorkerStart>, size: number) {
    this.#start = start;
    this.#size = size;
  }

  async ready(): Promise<PoolReadiness> {
    this.#first ??= this.#startWorker().then((started) => {
      if (started.kind === "ready") {
        this.#idle.push(started.worker);
      }
      return started;
    });
    const started = await this.#first;
    return started.kind === "ready"
      ? { kind: "ready", version: started.version }
      : started;
  }

  factsOf(sources: ReadonlyArray<SourceText>): Promise<ReadonlyArray<Verdict>> {
    return this.#parseAll(sources, "facts");
  }

  digestsOf(
    sources: ReadonlyArray<SourceText>,
  ): Promise<ReadonlyArray<Verdict>> {
    return this.#parseAll(sources, "digest");
  }

  async #parseAll(
    sources: ReadonlyArray<SourceText>,
    kind: ParseKind,
  ): Promise<ReadonlyArray<Verdict>> {
    if ((await this.ready()).kind !== "ready") {
      return sources.map(() => CRASHED);
    }
    const batches = batchesOf(sources);
    const results: Array<ReadonlyArray<Verdict> | undefined> = [];
    let cursor = 0;
    const next = () => cursor++;
    await Promise.all(
      Array.from({ length: Math.min(this.#size, batches.length) }, () =>
        this.#runLane({ batches, results, next, kind }),
      ),
    );
    return batches.flatMap(
      (batch, index) => results[index] ?? batch.map(() => CRASHED),
    );
  }

  stop(): void {
    for (const worker of this.#alive) {
      worker.stop();
    }
    this.#alive.clear();
    this.#idle.length = 0;
  }

  async #startWorker(): Promise<WorkerStart> {
    const started = await this.#start();
    if (started.kind === "ready") {
      this.#alive.add(started.worker);
    }
    return started;
  }

  async #claimWorker(): Promise<PoolWorker | undefined> {
    const reused = this.#idle.pop();
    if (reused !== undefined) {
      return reused;
    }
    const started = await this.#startWorker();
    return started.kind === "ready" ? started.worker : undefined;
  }

  async #replace(lane: Lane): Promise<void> {
    if (lane.worker !== undefined) {
      lane.worker.stop();
      this.#alive.delete(lane.worker);
    }
    lane.crashes += 1;
    if (lane.crashes > MAX_CRASHES_PER_BATCH) {
      lane.worker = undefined;
      return;
    }
    const started = await this.#startWorker();
    lane.worker = started.kind === "ready" ? started.worker : undefined;
  }

  async #parse(
    lane: Lane,
    sources: Batch,
    kind: ParseKind,
  ): Promise<ReadonlyArray<Verdict>> {
    if (lane.worker === undefined) {
      return sources.map(() => CRASHED);
    }
    const results = await within(
      lane.worker.run(sources, kind),
      timeoutOf(sources),
    );
    if (results !== undefined) {
      return results;
    }
    await this.#replace(lane);
    if (sources.length === 1) {
      return [CRASHED];
    }
    const middle = sources.length >> 1;
    return [
      ...(await this.#parse(lane, sources.slice(0, middle), kind)),
      ...(await this.#parse(lane, sources.slice(middle), kind)),
    ];
  }

  async #runLane(call: Call): Promise<void> {
    const lane: Lane = { worker: await this.#claimWorker(), crashes: 0 };
    await this.#drain(lane, call);
    if (lane.worker !== undefined) {
      this.#idle.push(lane.worker);
    }
  }

  async #drain(lane: Lane, call: Call): Promise<void> {
    if (lane.worker === undefined) {
      return;
    }
    const index = call.next();
    if (index >= call.batches.length) {
      return;
    }
    lane.crashes = 0;
    call.results[index] = await this.#parse(
      lane,
      call.batches[index] ?? [],
      call.kind,
    );
    await this.#drain(lane, call);
  }
}

export const makePool = (
  start: () => Promise<WorkerStart>,
  size: number,
): Pool => new WorkerPool(start, size);

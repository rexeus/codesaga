export type Frame =
  | { readonly oid: string; readonly content: Uint8Array }
  | { readonly oid: string; readonly unreadable: true }
  | { readonly oid: string; readonly tooLarge: true }
  | { readonly malformed: string };

type OpenFrame = {
  readonly oid: string;
  readonly isBlob: boolean;
  readonly discard: boolean;
  readonly length: number;
  readonly parts: Array<Uint8Array>;
  received: number;
};

const NEWLINE = 10;
const HEADER = /^([0-9a-f]+) (\w+) (\d+)$/u;
const MISSING = /^(\S+) missing$/u;

const concat = (first: Uint8Array, second: Uint8Array): Uint8Array => {
  const both = new Uint8Array(first.length + second.length);
  both.set(first);
  both.set(second, first.length);
  return both;
};

const joined = (parts: ReadonlyArray<Uint8Array>, length: number) => {
  const [only] = parts;
  if (parts.length === 1 && only !== undefined) {
    return only.subarray(0, length);
  }
  const content = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    content.set(part.subarray(0, length - offset), offset);
    offset += part.length;
  }
  return content;
};

const completed = (open: OpenFrame): Frame => {
  if (!open.isBlob) {
    return { oid: open.oid, unreadable: true };
  }
  return open.discard
    ? { oid: open.oid, tooLarge: true }
    : { oid: open.oid, content: joined(open.parts, open.length - 1) };
};

export class FrameParser {
  #header: Uint8Array = new Uint8Array(0);
  #open: OpenFrame | undefined;
  #broken = false;
  readonly #maxBytes: number;

  constructor(maxBytes = Number.POSITIVE_INFINITY) {
    this.#maxBytes = maxBytes;
  }

  push(chunk: Uint8Array): ReadonlyArray<Frame> {
    const frames: Array<Frame> = [];
    let position = 0;
    while (position < chunk.length && !this.#broken) {
      if (this.#open === undefined) {
        position = this.#readHeader(chunk, position, frames);
      } else {
        position = this.#readContent(chunk, position, frames);
      }
    }
    return frames;
  }

  end(): ReadonlyArray<Frame> {
    const open = this.#open;
    this.#open = undefined;
    return open === undefined ? [] : [{ oid: open.oid, unreadable: true }];
  }

  #readHeader(
    chunk: Uint8Array,
    position: number,
    frames: Array<Frame>,
  ): number {
    const newline = chunk.indexOf(NEWLINE, position);
    if (newline === -1) {
      this.#header = concat(this.#header, chunk.subarray(position));
      return chunk.length;
    }
    const line = new TextDecoder().decode(
      concat(this.#header, chunk.subarray(position, newline)),
    );
    this.#header = new Uint8Array(0);
    const missing = MISSING.exec(line)?.[1];
    if (missing !== undefined) {
      frames.push({ oid: missing, unreadable: true });
      return newline + 1;
    }
    const [, oid = "", type = "", size = ""] = HEADER.exec(line) ?? [];
    if (oid === "") {
      this.#broken = true;
      frames.push({ malformed: line.slice(0, 200) });
      return chunk.length;
    }
    this.#open = {
      oid,
      isBlob: type === "blob",
      discard: type !== "blob" || Number(size) > this.#maxBytes,
      length: Number(size) + 1,
      parts: [],
      received: 0,
    };
    return newline + 1;
  }

  #readContent(
    chunk: Uint8Array,
    position: number,
    frames: Array<Frame>,
  ): number {
    const open = this.#open;
    if (open === undefined) {
      return position;
    }
    const end = Math.min(chunk.length, position + open.length - open.received);
    if (!open.discard) {
      open.parts.push(chunk.subarray(position, end));
    }
    open.received += end - position;
    if (open.received === open.length) {
      frames.push(completed(open));
      this.#open = undefined;
    }
    return end;
  }
}

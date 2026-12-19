type LineCount = { readonly name: string; readonly lines: number };

export type LineAuthors = ReadonlyMap<string, LineCount>;

export const blameArgs = (file: string): ReadonlyArray<string> => [
  "blame",
  "--line-porcelain",
  "-w",
  "HEAD",
  "--",
  file,
];

const AUTHOR = "author ";
const AUTHOR_MAIL = "author-mail ";
const ANGLE_BRACKETS = /^<|>$/gu;

export class BlameParser {
  #tail = "";
  #name = "";
  #email = "";
  readonly #authors = new Map<string, LineCount>();

  push(chunk: string): void {
    const lines = (this.#tail + chunk).split("\n");
    this.#tail = lines.pop() ?? "";
    for (const line of lines) {
      this.#consume(line);
    }
  }

  end(): LineAuthors {
    if (this.#tail !== "") {
      this.#consume(this.#tail);
      this.#tail = "";
    }
    return this.#authors;
  }

  #consume(line: string): void {
    if (line.startsWith("\t")) {
      if (line.trim() !== "") {
        this.#count();
      }
    } else if (line.startsWith(AUTHOR)) {
      this.#name = line.slice(AUTHOR.length);
    } else if (line.startsWith(AUTHOR_MAIL)) {
      this.#email = line
        .slice(AUTHOR_MAIL.length)
        .replace(ANGLE_BRACKETS, "")
        .toLowerCase();
    }
  }

  #count(): void {
    const before = this.#authors.get(this.#email);
    this.#authors.set(this.#email, {
      name: this.#name,
      lines: (before?.lines ?? 0) + 1,
    });
  }
}

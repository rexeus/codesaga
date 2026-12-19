export type CommentSyntax = {
  readonly line: ReadonlyArray<string>;
  readonly block: ReadonlyArray<readonly [open: string, close: string]>;
};

const C_BLOCK = ["/*", "*/"] as const;
const HTML_BLOCK = ["<!--", "-->"] as const;

const NONE: CommentSyntax = { line: [], block: [] };
const SLASH: CommentSyntax = { line: ["//"], block: [C_BLOCK] };
const SLASH_HASH: CommentSyntax = { line: ["//", "#"], block: [C_BLOCK] };
const MARKUP: CommentSyntax = { line: ["//"], block: [C_BLOCK, HTML_BLOCK] };
const HASH: CommentSyntax = { line: ["#"], block: [] };
const DASH: CommentSyntax = { line: ["--"], block: [] };
const SQL: CommentSyntax = { line: ["--"], block: [C_BLOCK] };
const CSS: CommentSyntax = { line: [], block: [C_BLOCK] };
const HTML: CommentSyntax = { line: [], block: [HTML_BLOCK] };

const SYNTAX_OF_LANGUAGES: ReadonlyArray<
  readonly [CommentSyntax, ReadonlyArray<string>]
> = [
  [
    SLASH,
    [
      "TypeScript",
      "JavaScript",
      "C",
      "C++",
      "Rust",
      "Go",
      "Zig",
      "Java",
      "Kotlin",
      "Scala",
      "Groovy",
      "C#",
      "F#",
      "Swift",
      "Objective-C",
      "Dart",
      "Solidity",
      "Protocol Buffers",
      "SCSS",
      "Less",
    ],
  ],
  [SLASH_HASH, ["PHP", "Terraform"]],
  [MARKUP, ["Vue", "Svelte", "Astro"]],
  [
    HASH,
    [
      "Python",
      "Ruby",
      "Perl",
      "R",
      "Julia",
      "Shell",
      "PowerShell",
      "Elixir",
      "GraphQL",
    ],
  ],
  [DASH, ["Lua", "Haskell", "Elm"]],
  [SQL, ["SQL"]],
  [CSS, ["CSS"]],
  [HTML, ["HTML"]],
];

const SYNTAX_BY_LANGUAGE: ReadonlyMap<string, CommentSyntax> = new Map(
  SYNTAX_OF_LANGUAGES.flatMap(([syntax, languages]) =>
    languages.map((language) => [language, syntax] as const),
  ),
);

export const commentSyntaxOf = (language: string | undefined): CommentSyntax =>
  (language === undefined ? undefined : SYNTAX_BY_LANGUAGE.get(language)) ??
  NONE;

export type CommentCounter = {
  readonly add: (line: string, start: number) => boolean;
  readonly count: () => number;
};

export const commentCounter = (syntax: CommentSyntax): CommentCounter => {
  const openers = new Set(
    [...syntax.line, ...syntax.block.map(([open]) => open)].map((marker) =>
      marker.codePointAt(0),
    ),
  );
  let count = 0;
  let closer: string | undefined;
  const add = (line: string, start: number): boolean => {
    if (closer !== undefined) {
      count += 1;
      closer = line.includes(closer, start) ? undefined : closer;
      return true;
    }
    if (!openers.has(line.codePointAt(start))) {
      return false;
    }
    const block = syntax.block.find(([open]) => line.startsWith(open, start));
    if (block !== undefined) {
      count += 1;
      closer = line.includes(block[1], start + block[0].length)
        ? undefined
        : block[1];
    } else if (
      !line.startsWith("#!", start) &&
      syntax.line.some((marker) => line.startsWith(marker, start))
    ) {
      count += 1;
    }
    return false;
  };
  return { add, count: () => count };
};

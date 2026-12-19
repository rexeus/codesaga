const NEEDS_ESCAPE = /[\\\p{Cc}\u2028\u2029\u202A-\u202E\u2066-\u2069]/gu;

export const escapeForTerminal = (text: string): string =>
  text.replaceAll(NEEDS_ESCAPE, (character) =>
    character === "\\"
      ? "\\\\"
      : `\\u${(character.codePointAt(0) ?? 0).toString(16).padStart(4, "0")}`,
  );

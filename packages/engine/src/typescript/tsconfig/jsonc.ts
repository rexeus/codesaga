const STRINGS_AND_COMMENTS =
  /("(?:[^"\\]|\\.)*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//gu;
const STRINGS_AND_TRAILING_COMMAS = /("(?:[^"\\]|\\.)*")|,(\s*[}\]])/gu;

export const parseJsonc = (text: string): unknown => {
  const withoutComments = text
    .replace(/^\uFEFF/u, "")
    .replace(
      STRINGS_AND_COMMENTS,
      (_match, string: string | undefined) => string ?? " ",
    );
  const json = withoutComments.replace(
    STRINGS_AND_TRAILING_COMMAS,
    (_match, string: string | undefined, closing: string | undefined) =>
      string ?? closing ?? "",
  );
  try {
    const value: unknown = JSON.parse(json);
    return value;
  } catch {
    return undefined;
  }
};

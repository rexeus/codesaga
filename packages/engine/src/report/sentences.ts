export const countOf = (value: number): string => value.toLocaleString("en-US");

export const nounOf = (
  value: number,
  singular: string,
  plural = `${singular}s`,
) => `${countOf(value)} ${value === 1 ? singular : plural}`;

export const territoryNameOf = (path: string, sentenceStart = false): string =>
  path !== "." ? path : `${sentenceStart ? "The" : "the"} repository root`;

export const percentOf = (share: number): string =>
  `${Math.round(share * 100)}%`;

export const hourLabelOf = (hour: number): string =>
  `${String(hour).padStart(2, "0")}:00`;

const MAX_SUBJECT_CHARACTERS = 72;

export const quotedSubject = (subject: string): string => {
  const characters = Array.from(
    new Intl.Segmenter().segment(subject),
    ({ segment }) => segment,
  );
  if (characters.length === 0) {
    return "";
  }
  const cut =
    characters.length > MAX_SUBJECT_CHARACTERS
      ? `${characters.slice(0, MAX_SUBJECT_CHARACTERS - 1).join("")}…`
      : subject;
  return `"${cut}"`;
};

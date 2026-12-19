const INITIALS = 2;

export const initialsOf = (name: string): string => {
  const words = name.match(/[\p{L}\p{N}]+/gu) ?? [];
  const [first] = words;
  if (first === undefined) {
    return "?";
  }
  const last = words.at(-1) ?? first;
  const letters =
    words.length === 1
      ? Array.from(first).slice(0, INITIALS)
      : [Array.from(first)[0], Array.from(last)[0]];
  return letters.join("").toUpperCase();
};

const COLORED_PEOPLE = 7;

export const personEntities = (
  contributors: readonly { readonly email: string }[],
): ((email: string) => string) => {
  const slots = new Map(
    contributors
      .slice(0, COLORED_PEOPLE)
      .map(({ email }, index) => [email, `slot-${index + 1}`]),
  );
  return (email) => slots.get(email) ?? "slot-other";
};

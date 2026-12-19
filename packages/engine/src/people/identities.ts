export type Identity = {
  readonly email: string;
  readonly name: string;
};

type Authorship = {
  readonly name: string;
  readonly email: string;
  readonly time: number;
};

export const buildIdentities = (
  authorships: ReadonlyArray<Authorship>,
): ReadonlyMap<string, Identity> => {
  const newest = new Map<string, Authorship>();
  for (const authorship of authorships) {
    const email = authorship.email.toLowerCase();
    const before = newest.get(email);
    if (before === undefined || authorship.time >= before.time) {
      newest.set(email, authorship);
    }
  }
  return new Map(
    [...newest].map(([email, { name }]) => [email, { email, name }]),
  );
};

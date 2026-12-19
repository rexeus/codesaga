import { Order } from "effect";

import { authorKind } from "../automation/classify.js";
import type { Signature } from "../automation/signatures.js";
import { roundReported } from "../report/precision.js";
import type { Report } from "../report/report.js";
import type { LineAuthors } from "./parse-blame.js";

export type LineOwners = NonNullable<
  Report["knowledge"]["directories"][number]["lineOwners"]
>;

type LineOwner = LineOwners["owners"][number];

const MAX_OWNERS = 5;

export type Ownership = {
  readonly files: ReadonlyMap<string, LineAuthors>;
  readonly failed: ReadonlySet<string>;
  readonly signatures: ReadonlyArray<Signature>;
  readonly identities: ReadonlyMap<string, { readonly name: string }>;
};

type Counted = Pick<LineOwner, "name" | "email" | "lines">;

const byLinesThenName = Order.combine(
  Order.flip(Order.mapInput(Order.Number, (owner: Counted) => owner.lines)),
  Order.combine(
    Order.mapInput(Order.String, (owner: Counted) => owner.name),
    Order.mapInput(Order.String, (owner: Counted) => owner.email),
  ),
);

export const lineOwnersOf = (
  paths: ReadonlyArray<string>,
  { files, failed, identities, signatures }: Ownership,
): LineOwners => {
  const byEmail = new Map<string, { name: string; lines: number }>();
  let lines = 0;
  for (const path of paths) {
    for (const [email, author] of files.get(path) ?? []) {
      const total = byEmail.get(email);
      byEmail.set(email, {
        name: total?.name ?? author.name,
        lines: (total?.lines ?? 0) + author.lines,
      });
      lines += author.lines;
    }
  }
  const owners = [...byEmail]
    .map(([email, total]) => ({
      email,
      name: identities.get(email)?.name ?? total.name,
      lines: total.lines,
    }))
    .toSorted(byLinesThenName)
    .slice(0, MAX_OWNERS)
    .map((owner): LineOwner =>
      Object.assign({}, owner, {
        share: roundReported(owner.lines / lines),
        kind: authorKind(owner, signatures),
      }),
    );
  return {
    skippedFiles: paths.filter((path) => failed.has(path)).length,
    lines,
    owners,
  };
};

export const lineOwnersField = (
  lineOwners: LineOwners | undefined,
): { readonly lineOwners?: LineOwners } =>
  lineOwners === undefined ? {} : { lineOwners };

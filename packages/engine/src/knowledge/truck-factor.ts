import { Order } from "effect";

export const removalOrder = <P>(
  fileExperts: ReadonlyArray<ReadonlyArray<P>>,
  tieBreak: Order.Order<P>,
): ReadonlyArray<P> => {
  const removed: Array<P> = [];
  while (fileExperts.length > 0) {
    const remaining = fileExperts.map((experts) =>
      experts.filter((person) => !removed.includes(person)),
    );
    const uncovered = remaining.filter((experts) => experts.length === 0);
    if (uncovered.length * 2 > fileExperts.length) {
      break;
    }
    const filesOf = new Map<P, number>();
    for (const person of remaining.flat()) {
      filesOf.set(person, (filesOf.get(person) ?? 0) + 1);
    }
    const [next] = [...filesOf.keys()].toSorted(
      Order.combine(
        Order.flip(
          Order.mapInput(Order.Number, (person: P) => filesOf.get(person) ?? 0),
        ),
        tieBreak,
      ),
    );
    if (next === undefined) {
      break;
    }
    removed.push(next);
  }
  return removed;
};

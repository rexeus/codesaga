import { formatDateLong, formatNoun } from "./format.js";
import type { TypeScriptDeepDive } from "./typescript-summary.js";

type Event = NonNullable<
  NonNullable<TypeScriptDeepDive["trends"]>["events"]
>[number];

export type EventRow = {
  readonly date: string;
  readonly flag: string;
  readonly change: string;
  readonly on: boolean;
  readonly configs: string;
  readonly paths: string;
};

const changeOf = ({ from, to }: Event): string => {
  if (from === null) {
    return `created with it ${to ? "on" : "off"}`;
  }
  return to ? "turned on" : "turned off";
};

const sameChange = (a: Event, b: Event): boolean =>
  a.date === b.date && a.flag === b.flag && a.from === b.from && a.to === b.to;

const rowOf = (events: readonly Event[]): EventRow => {
  const [first] = events;
  if (first === undefined) {
    throw new TypeError("A group of events has an event.");
  }
  const more = events.length - 1;
  return {
    date: formatDateLong(first.date),
    flag: first.flag,
    change: changeOf(first),
    on: first.to,
    configs:
      more === 0
        ? first.path
        : `${first.path} and ${formatNoun(more, "more config")}`,
    paths: events.map(({ path }) => path).join(", "),
  };
};

export const eventRows = (events: readonly Event[]): EventRow[] => {
  const groups: Event[][] = [];
  for (const event of events) {
    const group = groups.find(
      ([head]) => head !== undefined && sameChange(head, event),
    );
    if (group === undefined) {
      groups.push([event]);
    } else {
      group.push(event);
    }
  }
  return groups.toReversed().map((group) => rowOf(group));
};

import { DateTime, Effect, Option, Schema } from "effect";

export class InvalidSince extends Schema.TaggedError<InvalidSince>()(
  "InvalidSince",
  { input: Schema.String },
) {}

export class InvalidCompare extends Schema.TaggedError<InvalidCompare>()(
  "InvalidCompare",
  {
    input: Schema.String,
    reason: Schema.Literals(["duration", "withSince"]),
  },
) {}

export type TimeRange = { readonly since: string; readonly until: string };

const RELATIVE = /^([1-9]\d*)([dwmy])$/u;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/u;

const COUNT_BACK: Readonly<
  Record<string, (now: DateTime.Utc, amount: number) => DateTime.Utc>
> = {
  d: (now, days) => DateTime.subtract(now, { days }),
  w: (now, weeks) => DateTime.subtract(now, { weeks }),
  m: (now, months) => DateTime.subtract(now, { months }),
  y: (now, years) => DateTime.subtract(now, { years }),
};

const parseRelative = (
  since: string,
  now: DateTime.Utc,
): Option.Option<DateTime.Utc> => {
  const [, amount = "", unit = ""] = RELATIVE.exec(since) ?? [];
  const countBack = COUNT_BACK[unit];
  return countBack === undefined
    ? Option.none()
    : Option.some(countBack(now, Number(amount)));
};

const parseIsoDate = (since: string): Option.Option<DateTime.Utc> =>
  ISO_DATE.test(since)
    ? Option.filter(DateTime.make(since), (date) =>
        DateTime.formatIso(date).startsWith(since),
      )
    : Option.none();

const isUsableStart = (start: DateTime.Utc, now: DateTime.Utc): boolean =>
  Number.isFinite(DateTime.toEpochMillis(start)) &&
  !DateTime.isGreaterThan(start, now);

export const resolveTimeRange = (
  since: string,
): Effect.Effect<TimeRange, InvalidSince> =>
  Effect.gen(function* () {
    const now = yield* DateTime.now;
    const start = Option.filter(
      Option.orElse(parseRelative(since, now), () => parseIsoDate(since)),
      (date) => isUsableStart(date, now),
    );
    if (Option.isNone(start)) {
      return yield* new InvalidSince({ input: since });
    }
    return {
      since: DateTime.formatIso(start.value),
      until: DateTime.formatIso(now),
    };
  });

export type ComparedRanges = {
  readonly current: TimeRange;
  readonly previous: TimeRange;
};

export const resolveComparedRanges = (
  duration: string,
): Effect.Effect<ComparedRanges, InvalidCompare> =>
  Effect.gen(function* () {
    const now = yield* DateTime.now;
    const current = Option.filter(parseRelative(duration, now), (start) =>
      isUsableStart(start, now),
    );
    const previous = Option.flatMap(current, (start) =>
      DateTime.make(
        2 * DateTime.toEpochMillis(start) - DateTime.toEpochMillis(now),
      ),
    );
    if (Option.isNone(current) || Option.isNone(previous)) {
      return yield* new InvalidCompare({ input: duration, reason: "duration" });
    }
    const since = DateTime.formatIso(current.value);
    return {
      current: { since, until: DateTime.formatIso(now) },
      previous: {
        since: DateTime.formatIso(previous.value),
        until: since,
      },
    };
  });

export const toEpochSeconds = (iso: string): number =>
  DateTime.toEpochMillis(DateTime.makeUnsafe(iso)) / 1000;

export const isoOfEpochSeconds = (seconds: number): string =>
  DateTime.formatIso(DateTime.makeUnsafe(seconds * 1000));

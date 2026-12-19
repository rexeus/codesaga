import { isContributorCommit } from "../automation/classify.js";
import type { ClassifiedCommit } from "../automation/classify.js";
import { groupBy } from "../collections/group-by.js";
import type { Report } from "../report/report.js";
import { localDayOf, localHourOf, weekdayOfDay } from "./buckets.js";

const WEEKDAYS = 7;
const HOURS = 24;

export const punchcard = (
  commits: ReadonlyArray<ClassifiedCommit>,
): Report["punchcard"] => {
  const cells = groupBy(
    commits.filter((commit) => isContributorCommit(commit)),
    ({ time, offsetMinutes }) =>
      weekdayOfDay(localDayOf(time, offsetMinutes)) * HOURS +
      localHourOf(time, offsetMinutes),
  );
  return Array.from({ length: WEEKDAYS }, (_row, weekday) =>
    Array.from(
      { length: HOURS },
      (_cell, hour) => cells.get(weekday * HOURS + hour)?.length ?? 0,
    ),
  );
};

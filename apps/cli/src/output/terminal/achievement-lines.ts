import type { Report } from "@codesaga/engine";

import { escapeForTerminal } from "../escape.js";
import { section } from "./layout.js";
import type { Style } from "./style.js";

const SEPARATOR = " · ";

export const achievementLines = (
  { achievements }: Report,
  style: Style,
): ReadonlyArray<string> => {
  const reached = achievements.filter((achievement) => achievement.reached);
  return section(
    "Achievements",
    [
      [
        `${reached.length} of ${achievements.length}`,
        ...reached.map(({ title }) => escapeForTerminal(title)),
      ].join(SEPARATOR),
    ],
    style,
  );
};

import type { Report } from "@codesaga/engine";

import { escapeForTerminal } from "../escape.js";
import { section } from "./layout.js";
import type { Style } from "./style.js";

const TOP_STORIES = 3;

export const storyLines = (
  report: Report,
  style: Style,
): ReadonlyArray<string> =>
  section(
    "Stories",
    report.stories
      .slice(0, TOP_STORIES)
      .map(
        ({ title, detail }) =>
          `${escapeForTerminal(title)}: ${escapeForTerminal(detail)}`,
      ),
    style,
  );

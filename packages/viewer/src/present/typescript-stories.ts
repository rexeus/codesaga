import type { Report } from "@codesaga/engine";

import type { IconName } from "./icons.js";
import { TYPESCRIPT_STORY_LOOKS } from "./typescript-story-looks.js";

type Story = Report["stories"][number];

export type StoryLine = {
  readonly icon: IconName;
  readonly title: string;
  readonly detail: string;
};

const isTypeScriptKind = (
  kind: Story["kind"],
): kind is keyof typeof TYPESCRIPT_STORY_LOOKS =>
  kind in TYPESCRIPT_STORY_LOOKS;

export const typeScriptStoryLines = (stories: readonly Story[]): StoryLine[] =>
  stories.flatMap(({ kind, title, detail }) =>
    isTypeScriptKind(kind)
      ? [{ icon: TYPESCRIPT_STORY_LOOKS[kind].icon, title, detail }]
      : [],
  );

export const moduleEraStory = (stories: readonly Story[]): Story | null =>
  stories.find(({ kind }) => kind === "module-era") ?? null;

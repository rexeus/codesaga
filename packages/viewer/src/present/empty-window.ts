import type { Report } from "@codesaga/engine";

export const emptyWindowNotice = ({ window }: Report): string | null =>
  window.commits === 0 ? "No commits in the window." : null;

import type { ClassifiedCommit } from "../automation/classify.js";
import { OTHER_LANGUAGE, languageNameOf } from "../universe/languages.js";
import { ACHIEVEMENT_THRESHOLDS } from "./thresholds.js";

const { polyglotLanguages, polyglotMinShare } = ACHIEVEMENT_THRESHOLDS;

export type LanguageLines = {
  readonly name: string;
  readonly lines: number;
};

export const significantLanguages = (
  languages: ReadonlyArray<LanguageLines>,
): ReadonlyArray<LanguageLines> => {
  const total = languages.reduce((sum, { lines }) => sum + lines, 0);
  return languages.filter(
    ({ name, lines }) =>
      name !== OTHER_LANGUAGE && lines > 0 && lines / total >= polyglotMinShare,
  );
};

const netLinesByLanguage = (
  { changes }: ClassifiedCommit,
  isCodePath: (path: string) => boolean,
): ReadonlyMap<string, number> => {
  const net = new Map<string, number>();
  for (const { path, added, deleted } of changes) {
    if (isCodePath(path)) {
      const name = languageNameOf(path);
      net.set(name, (net.get(name) ?? 0) + added - deleted);
    }
  }
  return net;
};

export const firstPolyglotTime = (
  commits: ReadonlyArray<ClassifiedCommit>,
  isCodePath: (path: string) => boolean,
): number | undefined => {
  const lines = new Map<string, number>();
  for (const commit of commits.toReversed()) {
    const net = netLinesByLanguage(commit, isCodePath);
    if (net.size > 0) {
      for (const [name, change] of net) {
        lines.set(name, Math.max(0, (lines.get(name) ?? 0) + change));
      }
      const languages = [...lines].map(([name, count]) => ({
        name,
        lines: count,
      }));
      if (significantLanguages(languages).length >= polyglotLanguages) {
        return commit.time;
      }
    }
  }
  return undefined;
};

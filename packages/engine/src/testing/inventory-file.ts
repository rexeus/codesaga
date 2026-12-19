import { commentSyntaxOf } from "../stats/comments.js";
import { measureText } from "../stats/measure-text.js";
import { universeStats } from "../stats/universe-stats.js";
import type { InventoryFile } from "../universe/inventory.js";
import { languageOf } from "../universe/languages.js";

export const linesOf = (count: number): string => "x\n".repeat(count);

export const inventoryFile = (
  path: string,
  text: string = linesOf(50),
): InventoryFile => ({
  path,
  ...measureText(text, commentSyntaxOf(languageOf(path))),
});

export const universeStatsOf = (
  universe: ReadonlyArray<InventoryFile>,
  commits: Parameters<typeof universeStats>[0]["window"],
) =>
  universeStats({
    universe,
    history: commits,
    window: commits,
    isCodePath: () => true,
  });

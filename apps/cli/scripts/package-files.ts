import { copyFile, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const packageRoot = path.resolve(import.meta.dirname, "..");
const repositoryRoot = path.resolve(packageRoot, "../..");
const blobBase = "https://github.com/rexeus/codesaga/blob/main/";

const RELATIVE_LINK = /\]\((?!https?:|#|mailto:)([^)\s]+)\)/gu;

await Promise.all(
  ["LICENSE", "THIRD_PARTY_NOTICES.md"].map((file) =>
    copyFile(path.join(repositoryRoot, file), path.join(packageRoot, file)),
  ),
);

const source = await readFile(path.join(repositoryRoot, "README.md"), "utf8");
const readme = source.replaceAll(
  RELATIVE_LINK,
  (_, target: string) => `](${new URL(target, blobBase).href})`,
);
await writeFile(path.join(packageRoot, "README.md"), readme);
console.log(
  "Wrote LICENSE, THIRD_PARTY_NOTICES.md and README.md for the npm package.",
);

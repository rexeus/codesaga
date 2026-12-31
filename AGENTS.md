# AGENTS.md

codesaga is a published CLI that tells the story of a git repository: activity, people, knowledge, and AI agents. Humans get a terminal view and a dashboard, agents get JSON and MCP tools. TypeScript with Effect 4. The README has the map; `CLAUDE.md` is a symlink to this file.

## Commands

- `pnpm check` is the gate. It also builds and test-installs the npm package.
- One test file: `pnpm --filter <package> exec vitest run src/<file>.test.ts`.
- From source: `pnpm --silent --filter codesaga dev analyze ../.. --json`. It runs in `apps/cli`, so paths are relative to that folder.
- The CLI embeds `packages/viewer/dist/assets.js`. After a viewer change, run `pnpm --filter @codesaga/viewer build` before you run a CLI test file directly, or it tests the old viewer.

## Fit the work to the change

What could break, and who would notice, decides how much you check. For a removal, a text, a style, a rename, or a fix in one place: make it, run the checks of the files you touched, read your diff once, and let CI run the rest. Run `pnpm check` once on the finished change when behaviour changes across modules. Take your time where a mistake is expensive: the JSON report that scripts and agents parse, the metrics (a wrong number looks like a right one), what is said about people, reading untrusted repositories, `--github` (it sends the user's token), and the release. Stop checking when no result would change what you do next.

## Architecture

- `packages/engine` turns git history into the report. It reaches the platform only through Effect services, so every rule can be tested without a terminal or a browser.
- `packages/viewer` draws the finished report in one offline HTML file. It is plain browser code that imports engine types only, and it takes its figures from the report, so page and JSON cannot disagree.
- `apps/cli` owns arguments, terminal and JSON output, and exit codes. It joins the other two through their entry points. It also runs the TypeScript parser, in child processes, because the native parser can crash its process.
- Inside a package, one folder per responsibility. Types and errors live with the module that owns them; there is no shared `types.ts` or `errors.ts`.
- If a lint rule blocks an import, the import is wrong, not the rule.
- Git output, paths, author names, and file contents come from strangers' repositories: validate them at the boundary, escape them in the terminal, and use `textContent` in the viewer.

## Effect 4

The pinned release differs from Effect 3 and from what you recall. Look symbols up in `.repos/effect` (source in `packages/effect/src`, examples in `ai-docs/src`, changes from version 3 in `migration/`). `pnpm install` creates that clone; never edit it.

- The CLI modules live at `effect/cli`, and constructors are PascalCase: `Flag.String`, `Flag.Boolean`.
- `string` and `lines` of `ChildProcessSpawner` succeed even when the command exits non-zero. Use `spawn` and check `exitCode`.

## Limits

- Never rank people or score them, by lines or by anything else. Counts are context, not a leaderboard. Badges and stories state a fact against a fixed threshold and compare nobody.
- The user's token leaves the machine only with `--github`. A config file cannot turn that on, because a cloned repository is untrusted.
- In `--json` mode, stdout carries the JSON document and nothing else; in `mcp`, only protocol messages. Everything else goes to stderr.
- Ask first: the report contract (`schemaVersion`, and any field renamed, removed, or given another meaning), commands, flags, exit codes, a new runtime dependency, and upgrades of Effect or the toolchain.
- Merging the Version Packages pull request publishes to npm. That is the owner's decision.
- A change that users of `codesaga` can see needs a changeset, including one to the README, which is the npm page.

Code says what it does: no comments, and no documentation beyond README and AGENTS.md. Decisions belong in the pull request. Chat is German; everything in the repository is English.

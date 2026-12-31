# codesaga

codesaga tells the story of a git repository from its history: how active it is, who built it, who knows which code and whether they are still around, and how much of the work AI agents and bots do.

It reads the local history, so it works offline, for any host and any language, without a token. Humans get a terminal summary and a dashboard. Agents and scripts get versioned JSON.

## Getting started

Requires Node.js 22.12 or newer, `git` on your PATH, and the full git history.

```bash
npx codesaga analyze                      # the story in the terminal
npx codesaga analyze --html               # the dashboard in the browser
npx codesaga analyze --json               # the same as JSON, for agents and scripts
npx codesaga inspect packages/billing     # who knows this code, and are they still here?
npx codesaga check --min-truck-factor 2   # fail CI when knowledge risk is too high
```

To install it, run `npm install --global codesaga`.

## Commands

`codesaga <command> --help` lists every flag.

- **`analyze [path]`** tells the story of a repository, or of one path in it.
- **`inspect <path-or-glob...>`** says who knows a file, a directory, or a quoted glob.
- **`check [path]`** compares the repository with limits you set and exits with 5 when one fails.
- **`mcp`** serves the three as MCP tools: `claude mcp add codesaga -- npx codesaga mcp`.

| Flag                        | Meaning                                                                    |
| --------------------------- | -------------------------------------------------------------------------- |
| `--since <when>`            | Narrow the activity to `90d`, `6w`, `3m`, `1y`, or `YYYY-MM-DD` until now  |
| `--compare <duration>`      | The last months against the ones before, such as `3m`                      |
| `--include`, `--exclude`    | Globs of files that count as code, or do not; repeatable                   |
| `--html`                    | Write `codesaga-report.html` (one file, works offline) and open it         |
| `--out <file>`, `--no-open` | Where the dashboard goes; do not open the browser                          |
| `--json`, `--limit <n>`     | One JSON document on stdout; entries per list (default 25, `0` for all)    |
| `--blame`                   | Also show who wrote the lines that exist today; slow on large repositories |
| `--github`                  | Also read pull requests and reviews from GitHub                            |

`--github` is the only flag that uses the network. It sends the repository name and your token (`GH_TOKEN`, `GITHUB_TOKEN`, or `gh auth token`) to GitHub. For GitHub Enterprise, name the host in `GH_HOST`.

| Exit code | Meaning                                                                 |
| --------- | ----------------------------------------------------------------------- |
| 0         | Success                                                                 |
| 1         | Unexpected failure                                                      |
| 2         | Usage error, an invalid `.codesaga.json`, or `check` in a shallow clone |
| 3         | Not inside a git repository, or `git` is not installed                  |
| 4         | `inspect` matched no file                                               |
| 5         | `check`: at least one limit failed                                      |

### Defaults and CI

A `.codesaga.json` in the repository root sets defaults for the team. Flags win over it.

```json
{
  "exclude": ["**/*.generated.ts"],
  "gates": { "minTruckFactor": 2, "maxOrphanedDirectories": 0 },
  "signatures": {
    "bots": [{ "name": "Acme CI", "emails": ["ci@acme.example"] }]
  }
}
```

In CI, check out the whole history (`fetch-depth: 0` in `actions/checkout`), then run `npx codesaga check`.

## Reading the result

- An **expert** knows a file well, estimated from who created it, how much they added, and how recently. It is an estimate, not a fact.
- The **truck factor** is how many people can leave before more than half of the code has no expert.
- A **knowledge island** has one person as the only expert on most of its files. **Orphaned** code has mostly experts who are no longer active.
- **Territories** are areas of the code: packages or top-level folders, split further where they are big or different people know their parts.
- **Automation** counts commits by bots, by agents, and by humans with an agent. It is a lower bound, because many tools leave no trace.
- **Deep dive: TypeScript** counts escape hatches, compiler strictness, complex functions, imports, and tests.
- Numbers about people are context. codesaga does not rank or score anyone.

One person with several email addresses counts as several people until a `.mailmap` joins them. The parsed history is cached in `.git/codesaga`; delete that folder to clear it.

## For agents

With `--json`, stdout holds exactly one JSON document; everything else goes to stderr. `schemaVersion` versions its shape: new fields may appear, but a field is not renamed or removed without a new version.

Paste this into the `AGENTS.md` or `CLAUDE.md` of a repository:

```md
Before editing unfamiliar code or choosing reviewers, run `npx codesaga inspect <path> --json` and read `matches`:

- `experts` know these files best. Suggest those with `active: true` as reviewers.
- `island: true` means one person is the only expert: keep the change small and ask them to review. `orphaned: true` means nobody active knows it well: add tests before you change behavior.
- `typescript` has the `hardest` functions, `importedBy` (read these before you change an export), and `testedBy` (run these).
```

## Development

Node.js 24 and pnpm. `packages/engine` turns git history into the report, `packages/viewer` renders the dashboard, and `apps/cli` is the published command.

```bash
pnpm install
pnpm --filter codesaga dev analyze ../..   # run the CLI from source
pnpm check                                 # the gate that CI runs
```

A visible change needs a changeset (`pnpm changeset`). Merging the Version Packages pull request publishes to npm.

MIT, see [LICENSE](LICENSE). Bundled third-party code is listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

export type PersonPattern = {
  readonly email?: string;
  readonly name?: RegExp;
  readonly githubId?: number;
};

type TrailerPattern = { readonly key: string; readonly value?: RegExp };

export type Signature = {
  readonly name: string;
  readonly kind: "agent" | "bot";
  readonly people?: ReadonlyArray<PersonPattern>;
  readonly trailers?: ReadonlyArray<TrailerPattern>;
  readonly messageLines?: ReadonlyArray<RegExp>;
};

export const SIGNATURES: ReadonlyArray<Signature> = [
  {
    name: "Claude Code",
    kind: "agent",
    people: [{ email: "noreply@anthropic.com" }],
  },
  {
    name: "Claude Code",
    kind: "agent",
    trailers: [{ key: "Claude-Session" }],
  },
  {
    name: "Claude Code",
    kind: "agent",
    messageLines: [/Generated with \[Claude Code\]/iu],
  },
  {
    name: "Claude Code",
    kind: "agent",
    people: [{ githubId: 209_825_114, name: /^claude\[bot\]$/iu }],
  },
  {
    name: "GitHub Copilot",
    kind: "agent",
    people: [{ githubId: 198_982_749, name: /^copilot-swe-agent\[bot\]$/iu }],
    trailers: [{ key: "Agent-Logs-Url" }],
  },
  {
    name: "GitHub Copilot",
    kind: "agent",
    people: [{ githubId: 223_556_219 }],
    trailers: [{ key: "Copilot-Session" }],
  },
  {
    name: "Cursor",
    kind: "agent",
    people: [{ email: "cursoragent@cursor.com" }],
    trailers: [{ key: "Made-with", value: /^cursor$/iu }],
  },
  {
    name: "Cursor",
    kind: "agent",
    people: [{ githubId: 206_951_365, name: /^cursor\[bot\]$/iu }],
  },
  {
    name: "Codex",
    kind: "agent",
    people: [{ email: "noreply@openai.com" }],
    messageLines: [/Generated with \[Codex\]/iu],
  },
  {
    name: "Codex",
    kind: "agent",
    people: [
      { githubId: 199_175_422, name: /^chatgpt-codex-connector\[bot\]$/iu },
    ],
  },
  {
    name: "Jules",
    kind: "agent",
    people: [{ githubId: 161_369_871, name: /^google-labs-jules\[bot\]$/iu }],
  },
  {
    name: "Devin",
    kind: "agent",
    people: [
      {
        email: "noreply@cognition.ai",
        githubId: 158_243_242,
        name: /^devin-ai-integration\[bot\]$/iu,
      },
    ],
    messageLines: [/Generated with \[Devin\]/iu],
  },
  {
    name: "Aider",
    kind: "agent",
    people: [{ email: "aider@aider.chat", name: /\(aider\)$/iu }],
  },
  {
    name: "Amp",
    kind: "agent",
    people: [{ email: "amp@ampcode.com" }],
    trailers: [{ key: "Amp-Thread-ID" }],
  },
  {
    name: "OpenHands",
    kind: "agent",
    people: [{ email: "openhands@all-hands.dev" }],
  },
  {
    name: "Factory",
    kind: "agent",
    people: [{ githubId: 138_933_559, name: /^factory-droid\[bot\]$/iu }],
  },
  {
    name: "Kiro",
    kind: "agent",
    people: [{ email: "noreply@kiro.dev" }],
  },
  {
    name: "Junie",
    kind: "agent",
    people: [
      {
        email: "junie@jetbrains.com",
        githubId: 311_396_830,
        name: /^junie-the-developer\[bot\]$/iu,
      },
    ],
  },
  {
    name: "Cline",
    kind: "agent",
    people: [
      {
        email: "noreply@cline.bot",
        githubId: 276_134_852,
        name: /^cline-cloud\[bot\]$/iu,
      },
    ],
  },
  {
    name: "Gemini Code Assist",
    kind: "agent",
    people: [{ githubId: 176_961_590, name: /^gemini-code-assist\[bot\]$/iu }],
  },
  {
    name: "Windsurf",
    kind: "agent",
    people: [{ githubId: 189_301_087, name: /^windsurf-bot\[bot\]$/iu }],
  },
  {
    name: "Dependabot",
    kind: "bot",
    people: [{ githubId: 49_699_333, name: /^dependabot\[bot\]$/iu }],
  },
  {
    name: "Renovate",
    kind: "bot",
    people: [
      {
        email: "bot@renovateapp.com",
        githubId: 29_139_614,
        name: /^renovate\[bot\]$/iu,
      },
    ],
  },
  {
    name: "GitHub Actions",
    kind: "bot",
    people: [{ githubId: 41_898_282, name: /^github-actions\[bot\]$/iu }],
  },
  {
    name: "GitHub Actions",
    kind: "bot",
    people: [{ email: "actions@github.com" }],
  },
  {
    name: "pre-commit.ci",
    kind: "bot",
    people: [{ githubId: 66_853_113, name: /^pre-commit-ci\[bot\]$/iu }],
  },
  {
    name: "Sweep",
    kind: "bot",
    people: [
      { githubId: 128_439_645, name: /^sweep-ai(?:-deprecated)?\[bot\]$/iu },
    ],
  },
];

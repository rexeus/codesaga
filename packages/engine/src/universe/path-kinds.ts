import { matchesAny } from "./globs.js";

const TEST_PATH_PATTERNS = [
  "**/test/**",
  "**/tests/**",
  "**/__tests__/**",
  "**/spec/**",
  "**/test-utils/**",
  "**/test-helpers/**",
  "**/__mocks__/**",
  "**/__fixtures__/**",
  "**/*.test.*",
  "**/*.spec.*",
  "**/*_test.go",
  "**/test_*.py",
  "**/*_test.py",
];

const DOC_PATH_PATTERNS = [
  "**/docs/**",
  "**/doc/**",
  "**/*.md",
  "**/*.mdx",
  "**/*.rst",
  "**/*.adoc",
  "**/README*",
];

const RELEASE_METADATA_PATTERNS = [
  "**/.changeset/**",
  "**/changelog*",
  "**/changes*",
  "**/history*",
  "**/release*",
];

const CONFIGURED_TOOLS = [
  "vite",
  "vitest",
  "next",
  "nuxt",
  "astro",
  "svelte",
  "webpack",
  "rollup",
  "rolldown",
  "tsup",
  "tsdown",
  "esbuild",
  "eslint",
  "prettier",
  "jest",
  "playwright",
  "cypress",
  "tailwind",
  "postcss",
  "babel",
  "commitlint",
  "lint-staged",
  "turbo",
  "knip",
  "drizzle",
  "vue",
  "remix",
  "metro",
  "storybook",
  "oxlint",
  "oxfmt",
  "biome",
  "stylelint",
  "docusaurus",
  "gatsby",
  "capacitor",
  "wrangler",
];

const TOOLING_PATH_PATTERNS = [
  "**/.github/**",
  "**/.gitlab-ci.yml",
  "**/.circleci/**",
  "**/Dockerfile*",
  "**/package.json",
  "**/pnpm-lock.yaml",
  "**/package-lock.json",
  "**/yarn.lock",
  "**/bun.lock*",
  `**/{${CONFIGURED_TOOLS.join(",")}}.config.{js,cjs,mjs,ts,cts,mts,json}`,
  "**/.babelrc*",
  "**/.commitlintrc*",
  "**/.lintstagedrc*",
  "**/.stylelintrc*",
  "**/tsconfig*.json",
  "**/turbo.json",
  "**/.oxlintrc.json",
  "**/.eslintrc*",
  "**/.prettierrc*",
  "**/biome.json",
  "**/renovate.json",
  "**/.changeset/config.json",
];

const isReleaseMetadata = matchesAny(RELEASE_METADATA_PATTERNS);
const isDocumentation = matchesAny(DOC_PATH_PATTERNS);

export const isTestPath: (path: string) => boolean =
  matchesAny(TEST_PATH_PATTERNS);

export const isDocPath = (path: string): boolean =>
  isDocumentation(path) && !isReleaseMetadata(path.toLowerCase());

export const isToolingPath: (path: string) => boolean = matchesAny(
  TOOLING_PATH_PATTERNS,
);

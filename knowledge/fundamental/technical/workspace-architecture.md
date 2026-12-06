# Workspace Architecture

## Layout

The repository is an npm-workspaces monorepo (`apps/*`, `packages/*` and `tests/reporter`). The root package `rdd-toolkit` is private. All workspace packages are private, versioned `0.0.0`, ESM (`"type": "module"`) and scoped `@rdd-toolkit/*`.

| Workspace | Package | Kind | Current content |
|-----------|---------|------|-----------------|
| `apps/cli` | `@rdd-toolkit/cli` | TypeScript library build with an executable | The `rdd` CLI foundation: command registry, argument analysis, help, outcome mapping, process wiring. Ships no product commands. See [cli.md](../product/cli.md). |
| `apps/studio` | `@rdd-toolkit/studio` | TypeScript library build | `src/index.ts` exporting `packageName` only. No React, Vite or server code. |
| `apps/sandbox` | `@rdd-toolkit/sandbox` | React 19 + Vite app | `App.tsx` renders a list from `src/mockData.ts` (three hard-coded mock folders). |
| `packages/core` | `@rdd-toolkit/core` | TypeScript library build | Failure categories (`RddFailure`, `isRddFailure`) and working-directory resolution (`resolveWorkingDirectory`). |
| `packages/methodology` | `@rdd-toolkit/methodology` | TypeScript library build | `src/index.ts` exporting `packageName` only. It bundles no methodology resources. |
| `packages/agents` | `@rdd-toolkit/agents` | TypeScript library build | `src/index.ts` exporting `packageName` only. No agent adapters. |
| `packages/schemas` | `@rdd-toolkit/schemas` | TypeScript library build | `src/index.ts` exporting `packageName` only. No schemas. |
| `tests/reporter` | `@rdd-toolkit/test-reporter` | TypeScript build with a CLI (`dist/cli.js`) | Test execution reporter and its tests. Development infrastructure only; see [test-infrastructure.md](../testing/test-infrastructure.md). |

Every library workspace still exports `packageName`, a placeholder string constant used by smoke tests. Only `cli` and `core` implement product behavior (the CLI foundation). `studio`, `methodology`, `agents` and `schemas` remain placeholders. `tests/reporter` is test tooling, not product functionality.

`cli` declares a dependency on `agents` but does not use it yet.

## Declared dependency graph

Declared in each `package.json` (`"*"` workspace ranges):

- `core` → `schemas`, `methodology`
- `agents` → `core`
- `cli` → `core`, `agents`
- `studio` → `core`
- `sandbox` → none. It is independent and no other workspace depends on it. `AGENTS.md` designates `apps/sandbox/` as the project's isolated Sandbox root.
- `test-reporter` → none, and no workspace depends on it.

`schemas` and `methodology` have no workspace dependencies.

## Package exports

Library workspaces export a single entry (`.`) with `types: ./dist/index.d.ts` and `default: ./dist/index.js`, and list `dist` under `files`. Workspace consumers therefore resolve through built `dist` output, which is why dependent tasks require the dependency build first (see build-and-tooling.md).

Public interfaces:

- `core`: `RddFailure`, `isRddFailure`, the `FailureCategory` type, `resolveWorkingDirectory` and its options type.
- `cli`: `run`, `runMain`, `CommandRegistry`, `CommandRegistrationError`, `EXIT_CODES`, and the command definition types.

`cli` additionally declares `"bin": { "rdd": "./bin/rdd.js" }` and lists `bin` under `files`. `bin/rdd.js` is a tracked shim (mode 755) that imports `dist/main.js`, so the executable requires a build. npm links it as `node_modules/.bin/rdd` in the repository, so `npx rdd` works from the root after `npm install && npm run build`.

## Other repository content

- `.claude/skills/`: ten installed RDD Skills (see [installed-methodology.md](../methodology/installed-methodology.md)).
- `knowledge/fundamental/`: this knowledge.
- `tests/`: `README.md` (testing entry point), `status/` (generated results) and `reporter/` (the workspace above).
- Root documents: `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `PRODUCT_METHODOLOGY.md` (empty), `README.md`, `LICENSE` (MIT), `RDD-TOOLKIT-ROADMAP.md` (planning input, not system state).

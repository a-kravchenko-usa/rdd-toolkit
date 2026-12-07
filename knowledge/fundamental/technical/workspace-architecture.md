# Workspace Architecture

## Layout

The repository is an npm-workspaces monorepo (`apps/*`, `packages/*`, `tests/reporter`, `tools/methodology` and `tools/distribution`). The root package is named **`rdd-toolkit-repository`**, is private and has no `version` (so a stray root `npm pack` cannot produce a second `rdd-toolkit-<version>.tgz`; the distributed package `rdd-toolkit` is built by `tools/distribution`, see [distribution.md](distribution.md)). All workspace packages are private, versioned `0.0.0`, ESM (`"type": "module"`) and scoped `@rdd-toolkit/*`.

| Workspace | Package | Kind | Current content |
|-----------|---------|------|-----------------|
| `apps/cli` | `@rdd-toolkit/cli` | TypeScript library build with an executable | The `rdd` CLI: command registry, argument analysis, help, outcome mapping, process wiring with cooperative interruption and signal relay, and the `init`, `adopt`, `update`, `validate`, `agents` and `agent` commands. See [cli.md](../product/cli.md), [project-initialization.md](../product/project-initialization.md), [project-adoption.md](../product/project-adoption.md), [methodology-updates.md](../product/methodology-updates.md), [project-validation.md](../product/project-validation.md) and [agent-integrations.md](../product/agent-integrations.md). |
| `apps/studio` | `@rdd-toolkit/studio` | TypeScript library build | `src/index.ts` exporting `packageName` only. No React, Vite or server code. |
| `apps/sandbox` | `@rdd-toolkit/sandbox` | React 19 + Vite app | `App.tsx` renders a list from `src/mockData.ts` (three hard-coded mock folders). |
| `packages/core` | `@rdd-toolkit/core` | TypeScript library build | Failure categories (`RddFailure`, `isRddFailure`), working-directory resolution (`resolveWorkingDirectory`), read-only methodology access (`getMethodologyVersion`, `listMethodologyResources`, `readMethodologyResource`) and project initialization and adoption (`initializeProject`, `adoptProject` and the read-only `readProjectManifest`, in `src/initialization/`, the only Core code that writes, always through its one port module). structural validation (`validateProject` in `src/validation/`, read-only, through the same port) and the methodology update (`updateProject` in `src/update/`, which writes only through the same port module). See [project-initialization.md](project-initialization.md), [project-adoption.md](../product/project-adoption.md), [project-validation.md](project-validation.md) and [methodology-updates.md](methodology-updates.md). |
| `packages/methodology` | `@rdd-toolkit/methodology` | TypeScript library build with data | The distributed methodology: `resources/` (16 resources, version `2.0.0`), `manifest.json`, the development-only `version-ledger.json`, pure format functions with no filesystem access, the structural rule sets (`src/structure/`: the rule format and the `2.0.0` set as literal data, separate from the resources) and the update location sets (`src/update/`: the location-set identity function and the accepted list as literal data, plus the development-only `update-location-record.json`). See [distributed-methodology.md](../methodology/distributed-methodology.md). |
| `packages/agents` | `@rdd-toolkit/agents` | TypeScript library build | The Agent Adapter Contract (with its optional `unmanagedNote` and `admits`), the registry (`claude-code` only), the Claude Code adapter, detection, the agent session and the signal policy. `src/process.ts` is the only module in the product that executes a process or reads the filesystem for an agent. Depends only on Core. See [agent-integrations.md](../product/agent-integrations.md). |
| `packages/schemas` | `@rdd-toolkit/schemas` | TypeScript library build | The project data contract (`src/project.ts`): the project manifest format version 1 (parse, validate, serialize), the manifest path and the required project directories, as pure functions. Exports `packageName` too. |
| `tests/reporter` | `@rdd-toolkit/test-reporter` | TypeScript build with a CLI (`dist/cli.js`) | Test execution reporter and its tests. Development infrastructure only; see [test-infrastructure.md](../testing/test-infrastructure.md). |
| `tools/methodology` | `@rdd-toolkit/methodology-tools` | TypeScript build with a CLI (`dist/cli.js`) | Development commands for the distributed methodology (`regenerate`, `verify`, `locations`), the permanent gate and anchor tests on the distributed copy, (its former packaged-install test is replaced by the distribution tests). Development infrastructure only; no npm script or task invokes it. See [distributed-methodology.md](../methodology/distributed-methodology.md). |
| `tools/distribution` | `@rdd-toolkit/distribution-tools` | TypeScript build with a CLI (`dist/cli.js`) and a separate acquisition entry (`dist/acquire.js`) | Builds, verifies and records the Toolkit's one distribution tarball: the packing command, the contract files, the content verification, the installed-package harness, the gates, the evidence and consistency tooling, the npm refusal probe, the multi-Node and Linux runs. Development infrastructure only (`files: []`); the package it builds contains no part of it. See [distribution.md](distribution.md). |

Every library workspace still exports `packageName`, a placeholder string constant used by smoke tests. Only `cli`, `core`, `methodology`, `schemas` and `agents` implement product behavior (the CLI with project initialization and the agent commands, the distributed methodology, the project data contract and the agent integrations). `studio` remains a placeholder. `tests/reporter` and `tools/methodology` are development tooling, not product functionality.

`cli` uses `agents` through its public entry point only (a CLI guard enforces it).

## Declared dependency graph

Declared in each `package.json` (`"*"` workspace ranges):

- `core` → `schemas`, `methodology` (Core is the only runtime reader of the distributed copy; it uses `schemas` for the project manifest)
- `schemas` → `methodology` (it reuses the logical-path, version and resource-kind definitions)
- `agents` → `core`
- `cli` → `core`, `agents`
- `studio` → `core`
- `sandbox` → none. It is independent and no other workspace depends on it. `AGENTS.md` designates `apps/sandbox/` as the project's isolated Sandbox root.
- `test-reporter` → none, and no workspace depends on it.
- `methodology-tools` → `methodology` (runtime) and `core` (development only, so its tests read the distributed copy through Core's public interface). No workspace depends on it.
- `distribution-tools` → `methodology` (runtime) and, for affected-scope selection and tests, `cli`, `core`, `agents`, `schemas`, `methodology-tools` and `typescript` (development only). No workspace depends on it.

`methodology` has no workspace dependencies. The CLI does not depend on `methodology` or `schemas`.

## Package exports

Library workspaces export a single entry (`.`) with `types: ./dist/index.d.ts` and `default: ./dist/index.js`, and list `dist` under `files`. Workspace consumers therefore resolve through built `dist` output, which is why dependent tasks require the dependency build first (see build-and-tooling.md).

Public interfaces:

- `core`: `RddFailure`, `isRddFailure`, the `FailureCategory` type, `resolveWorkingDirectory` and its options type, `getMethodologyVersion`, `listMethodologyResources`, `readMethodologyResource` and the `MethodologyResource` and `MethodologyLocation` types; `initializeProject`, `adoptProject`, `readProjectManifest`, `validateProject` with the validation types listed in [project-validation.md](project-validation.md), `updateProject`, `COORDINATION_STATE_PATH` and the update types listed in [methodology-updates.md](methodology-updates.md), `PROJECT_DIRECTORIES`, `PROJECT_MANIFEST_PATH`, `isIntegrationId`, `isValidLogicalPath`, the `ResourceKind` type and the initialization and adoption types listed in [project-initialization.md](project-initialization.md).
- `methodology`: the format functions, `methodologyLocation`, the structural rule functions and catalog (`STRUCTURE_RULE_SETS`, `parseStructureRuleCatalog`, `selectStructureRuleSet`, `structureRuleSetIdentity`), the update location functions (`ACCEPTED_UPDATE_LOCATION_SETS`, `updateLocationSetIdentity`, the `UpdateLocation` type) and types listed in [distributed-methodology.md](../methodology/distributed-methodology.md), and `packageName`.
- `schemas`: `PROJECT_DIRECTORIES`, `PROJECT_MANIFEST_PATH`, `PROJECT_MANIFEST_FORMAT_VERSION`, `parseProjectManifest`, `serializeProjectManifest`, `isToolkitVersion`, `isIntegrationId`, `ProjectManifestFormatError`, the manifest types and `packageName`.
- `agents`: `AGENT_ADAPTERS`, `listAgentAdapters`, `findAgentAdapter`, `agentIntegrationSources`, `describeInvocation`, `detectAgent`, `detectAgents`, `versionText`, `startAgentSession`, the default limits, and the contract and result types listed in [agent-integrations.md](../product/agent-integrations.md), and `packageName`.
- `cli`: `run`, `runMain`, `CommandRegistry`, `CommandRegistrationError`, `CommandInterrupted`, `createInitCommand`, `createAdoptCommand`, `createUpdateCommand`, `createValidateCommand`, `createAgentsCommand`, `createAgentCommand`, `EXIT_CODES`, and the command definition types.

`cli` additionally declares `"bin": { "rdd": "./bin/rdd.js" }` and lists `bin` under `files`. `bin/rdd.js` is a tracked shim (mode 755) that imports `dist/main.js`, so the executable requires a build. npm links it as `node_modules/.bin/rdd` in the repository, so `npx rdd` works from the root after `npm install && npm run build`.

## Other repository content

- `.claude/skills/`: twelve installed RDD Skills (see [installed-methodology.md](../methodology/installed-methodology.md)).
- `knowledge/fundamental/`: this knowledge.
- `tests/`: `README.md` (testing entry point), `status/` (generated results in `TEST-STATUS.md` and recorded manual verification in `TEST-STATUS-by-hand.md`) and `reporter/` (the workspace above).
- `.gitattributes`: marks the distributed methodology's resources, manifest and ledger `-text`.
- Root documents: `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `PRODUCT_METHODOLOGY.md` (heading only), `README.md`, `LICENSE` (MIT), `RDD-TOOLKIT-ROADMAP.md` (planning input, not system state).

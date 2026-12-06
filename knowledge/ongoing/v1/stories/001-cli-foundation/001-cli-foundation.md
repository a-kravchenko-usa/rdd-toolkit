# 001-cli-foundation

- **Name:** CLI Foundation
- **Version:** v1
- **Status:** Reconciled / Closed

## Relevant tags

- `+product/cli.md`
- `+technical/workspace-architecture.md`
- `+technical/build-and-tooling.md`
- `+testing/test-infrastructure.md`

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped | |
| 4. Tasks | Completed | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- `01-spec.md` approved by the Product Owner on 2026-12-05, as written.
- OQ-1 to OQ-6 resolved as recommended: bare `rdd` prints help, exit 0; `--version` prints the bare version; exit codes 0/1/2/130; `--cwd <path>` with symlinks resolved to the canonical path; nested commands not required now; final npm package name deferred to Story 008.
- No Issues or Release Blockers registered; `v1` registries are empty and no Known Behavior applies.
- `02-plan.md` drafted 2026-12-05, awaiting Product Owner approval. Key decisions:
  - argument parsing uses `node:util` `parseArgs`, with no new runtime dependencies
  - Core owns failure categories and working-directory resolution: `..` resolved lexically, then symlinks resolved with `realpath`
  - `help` and `version` are reserved command names
  - shipped commands register in `apps/cli/src/commands/index.ts`, which is empty in this Story
  - local installation is verified by packing the workspaces and installing them offline into a temporary prefix
  - Test Pyramid classification is Backend Utility: 0 E2E scenarios and no `SC-*`
- Sandbox recommendation: Skip, because there is no interactive UI. The outcome is to be recorded after plan approval.
- 2026-12-05 PO review: architecture, test classification and Sandbox skip accepted. The PO found a contradiction in plan §6.3: `rdd --cwd <missing> x` was expected to exit 1, but with no shipped command it is a usage error (exit 2).
  - The approved FR-014 and AC-014 contain the same contradiction: with no shipped command, the installed executable cannot reach a working-directory failure under the approved precedence.
  - 2026-12-05: the PO approved option B, correcting FR-014 and AC-014 in `01-spec.md` (identifiers preserved; correction recorded in spec §12). The installed executable now covers help, version and a usage error. A working-directory failure (exit 1 with the exact stderr message) is verified through the installed package's public interface, using a test-only probe command. No shipped command was added, and argument-validation precedence is unchanged. Plan §6.2 (install row) and §6.3 revised accordingly.
  - Independently of that decision, the plan §6.2 rows for `process.test.ts` and `side-effects.test.ts` now state that command-dependent invocations use the test fixture.
- 2026-12-05: the PO approved `02-plan.md` (including the option B correction); Plan marked `Completed`. Sandbox `Skipped` by PO decision (no interactive UI to prototype). Next stage: `/tasks`, not started.
- 2026-12-05: `03-tasks.md` drafted: four dependent parent slices (Core primitives, CLI engine, runnable executable, local installation and Story-level gate), awaiting Product Owner approval. No `SC-*` exist (plan §6.1); no Show-Runner profiles or product obligations apply. Slice 4.1 is a feasibility checkpoint: if offline installation needs the registry, stop and revise the plan with the Product Owner.
- 2026-12-05: the PO approved `03-tasks.md` as written; Tasks marked `Completed` (the breakdown is approved; no implementation checkbox is complete). Next stage: `/implement`, not started.
- 2026-12-05: Implement completed: 4 of 4 parent slices verified (full `npm test`: 189 executed, 189 passed; one failed attempt retained in Slice 2, see the circuit-breaker ledger). No Show-Runner review applies. No Issues registered. Local implementation only; not a release. Next stage: `/reconcile`, not started.
- 2026-12-05: Reconcile completed in default mode.
  - All FR-001 to FR-016 and AC-001 to AC-016 are Implemented, re-verified with a full recorded `npm test` (189/189 at `dirty:5135a90caae2`) and passing build, lint and typecheck.
  - Fundamental updated: new `product/cli.md`; `README.md`, `technical/workspace-architecture.md`, `technical/build-and-tooling.md` and `testing/test-infrastructure.md` revised.
  - Issue Q-001 registered (Open, non-blocking): an internal path appears in the `--version` error when the CLI's `package.json` is unreadable.
  - No release blockers.
  - Story closed. Local verification only; not a release.

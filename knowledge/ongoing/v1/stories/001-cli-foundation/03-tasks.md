# 001-cli-foundation — Tasks (Vertical Slices)

Inputs: approved `01-spec.md` and `02-plan.md` (Product Owner, 2026-12-05). Sandbox: `Skipped` (no `02b-sandbox-notes.md`). Plan §7 gives the four delivery boundaries used below. Every slice depends on the one before it, and Slice 1 is the only foundational primitive (the CLI cannot exist without Core's failure categories and directory resolution).

Verification commands: `npm test` is the only supported way to execute tests; each gate uses `npm test -- --workspace <dir>` (repeatable) so results are recorded in `tests/status/TEST-STATUS.md`. No `SC-*` identifiers exist: the plan classifies the Story as Pure Engine / Backend Utility with 0 E2E scenarios (plan §6.1).

## Slice List

- [x] **1. Core primitives: failure categories and working-directory resolution**
  - **Scope:** `packages/core`: `src/failure.ts`, `src/working-directory.ts`, `src/index.ts` exports (plan §1.1). Keeps the existing `packageName` export. Demoable as the Core public interface resolving directories deterministically and classifying failures.
  - **Dependencies:** None
  - **Requirements:** FR-009 (categories), FR-011, FR-012 (Core side), FR-013 (Core side); AC-009 (categories), AC-011, AC-012 (Core side), AC-013 (Core side)
  - **Data & Classifications:** None. Reads only the filesystem metadata of the requested directory; writes nothing (plan §5).
  - **Cross-Cutting:** Constitution §6 Local-first, Version control independence, Filesystem truth, Shared Core. Product obligations: N/A (empty Product Methodology).
  - [x] **1.1 Failure categories:** `FailureCategory`, `RddFailure`, `isRddFailure`
  - [x] **1.2 Working-directory resolution:** the seven-step rule of plan §1.1, including lexical `.`/`..`, then `realpath`
  - [x] **1.3 Core public exports:** `src/index.ts`
  - **Verify (after full parent slice):** `npm run typecheck`, `npm run lint`; `npm test -- --workspace packages/core --workspace packages/agents --workspace apps/cli --workspace apps/studio` (Core and all of its dependents), which must run `packages/core/test/failure.test.ts`, `working-directory.test.ts`, `boundary.test.ts` and the unchanged smoke tests. Unlocked SC-*: None (plan §6.1: 0 E2E scenarios).
  - **Show-Runners (after tests pass):** None. No Show-Runner profiles are configured (`knowledge/fundamental/show-runners/` does not exist) and the slice has no user-facing surface.

- [x] **2. CLI engine: registration, argument analysis, help and outcome mapping**
  - **Scope:** `apps/cli/src`: `command.ts`, `parse.ts`, `help.ts`, `outcome.ts`, `run.ts` (plan §1.2 to §1.5). Demoable in-process: `run(argv, …)` prints global and command help, dispatches test-only commands, and returns the specified exit codes with the specified messages. No process wiring yet.
  - **Dependencies:** 1
  - **Requirements:** FR-002, FR-003, FR-005, FR-006, FR-007, FR-008, FR-009 (exit-code mapping and messages), FR-010 (output form), FR-012 (CLI side); FR-016 (help lists no commands); AC-002, AC-003, AC-005, AC-006, AC-007, AC-008, AC-009 (mapping, messages, no stack traces), AC-012 (CLI side), AC-016 (help lists no commands)
  - **Data & Classifications:** None. No persisted data; arguments and paths are treated as data (spec §8 Security).
  - **Cross-Cutting:** Constitution §6 Methodology authority (the engine only hosts commands), Shared Core (imports only `@rdd-toolkit/core`), English output (BR-7), stable exit-code and message contract (BR-8). Product obligations: N/A.
  - [x] **2.1 Command definitions and `CommandRegistry`:** validation rules and sorted listing (plan §1.3)
  - [x] **2.2 Argument analysis and outcome mapping:** informational scan, command candidate, strict parse, message catalog, `EXIT_CODES`, error formatting (plan §1.4, §1.5)
  - [x] **2.3 Help rendering and `run`:** global and command help, dispatch, Core directory resolution, handler contract (plan §1.2, §4)
  - **Verify (after full parent slice):** `npm run typecheck`, `npm run lint`; `npm test -- --workspace apps/cli`, which must run `apps/cli/test/registry.test.ts`, `help.test.ts`, `run.test.ts` and the unchanged smoke test. Unlocked SC-*: None (plan §6.1).
  - **Show-Runners (after tests pass):** None. No profiles are configured; the terminal help text is covered by the golden-output tests and the Product Owner's review at Tasks/Reconcile.

- [x] **3. Runnable `rdd` executable: process wiring, version and bin shim**
  - **Scope:** `apps/cli`: `src/version.ts`, `src/main.ts`, `src/commands/index.ts` (empty `builtInCommands`), `src/index.ts` exports, tracked `bin/rdd.js` (mode 755), `package.json` (`bin`, `files`), `package-lock.json` update, and the test-only `test/fixtures/test-cli.mjs` (plan §1.2, §1.6). Demoable: `node apps/cli/bin/rdd.js --help`, `--version`, and `npx rdd --help` from the repository root after `npm install && npm run build`.
  - **Dependencies:** 2
  - **Requirements:** FR-001 (executable and symbolic-link invocation, locally), FR-004, FR-009 (SIGINT exit code), FR-010 (streams, broken pipe), FR-011 (deleted working directory through a process), FR-013, FR-016; AC-001 (the part not needing installation), AC-004, AC-009 (SIGINT, exit codes as a process), AC-010, AC-011 (process-level cases), AC-013, AC-016
  - **Data & Classifications:** None. The only runtime read is the CLI's own `package.json`, and only when `--version` is requested (plan §2).
  - **Cross-Cutting:** Constitution §6 Local-first, Version control independence, Sandbox isolation (no `apps/sandbox` dependency), Distribution integrity (not affected; packaging is Story 008). The fixture is not shipped (`files` excludes it). Product obligations: N/A.
  - [x] **3.1 Version reading:** `readPackageVersion` (plan §1.2)
  - [x] **3.2 Process wiring:** `runMain`, SIGINT and EPIPE handling, `process.exitCode` (plan §1.6)
  - [x] **3.3 Registration point and exports:** `commands/index.ts` (empty), `src/index.ts`
  - [x] **3.4 Executable:** `bin/rdd.js`, `package.json` `bin` and `files`, `npm install` to record the lock file, then build
  - [x] **3.5 Test fixture:** `test/fixtures/test-cli.mjs` with its test-only commands
  - **Verify (after full parent slice):** `npm run build`, `npm run typecheck`, `npm run lint`; `npm test -- --workspace apps/cli`, which must run `version.test.ts`, `process.test.ts`, `side-effects.test.ts`, `boundary.test.ts` and all Slice 2 tests. Confirm the shim's executable mode is 755 and `npm ls` reports no problems. Unlocked SC-*: None (plan §6.1).
  - **Show-Runners (after tests pass):** None. No profiles are configured and no user-facing surface beyond the terminal output already covered in Slice 2.

- [x] **4. Local installation verification and Story-level gate**
  - **Scope:** `apps/cli/test/install.test.ts` (plan §6.3): `npm pack` of the five chain workspaces, offline install into a temporary prefix with isolated HOME/cache/userconfig, installed `rdd` invocations, the probe-script check of the installed package's public interface, cleanup, and the global npm prefix comparison. Demoable: the installed `rdd` runs from a terminal.
  - **Dependencies:** 3
  - **Requirements:** FR-001, FR-014, FR-015 (whole-Story verification, recording and gates); AC-001, AC-014, AC-015
  - **Data & Classifications:** None. All writes are to an OS temporary directory that is removed afterwards, and the real global npm prefix is asserted unchanged.
  - **Cross-Cutting:** Constitution §6 Local-first (offline; no publication, no network), Distribution integrity (not affected; no tarball-content or packaging policy is asserted, which belongs to Story 008). Product obligations: N/A.
  - [x] **4.1 Feasibility first:** prove that offline installation of the packed tarballs with `"*"` workspace ranges works. If npm requires the registry, **stop and revise the plan with the Product Owner** instead of improvising (plan §8).
  - [x] **4.2 Installed-executable checks:** `rdd --help` (0), `rdd --version` (0, equals the `package.json` version), `rdd nope` (2)
  - [x] **4.3 Public-interface check:** probe script with the test-only `probe` command, exit 1, stderr exactly `rdd: error: working directory does not exist: "<missing absolute path>"`
  - [x] **4.4 Cleanup and isolation:** remove the temporary directory; assert global npm prefix `lib/node_modules` and `bin` names are identical before and after
  - **Verify (after full parent slice):** `npm run build`, `npm run lint`, `npm run typecheck`; full `npm test` (all workspaces), so every new test is recorded in `tests/status/TEST-STATUS.md` and the run is not partial. Measure and report the added duration of the installation test (plan §8). Unlocked SC-*: None (plan §6.1).
  - **Show-Runners (after tests pass):** None. No profiles are configured and the slice has no user-facing surface.

## Coverage

Every approved requirement maps to the slices that deliver (D) and verify (V) it. Where several slices appear, each delivers part, as scoped above.

| Requirement | Slices | | Criterion | Slices |
|---|---|---|---|---|
| FR-001 | 3, 4 | | AC-001 | 3, 4 |
| FR-002 | 2 | | AC-002 | 2 |
| FR-003 | 2 | | AC-003 | 2 |
| FR-004 | 3 | | AC-004 | 3 |
| FR-005 | 2 | | AC-005 | 2 |
| FR-006 | 2 | | AC-006 | 2 |
| FR-007 | 2 | | AC-007 | 2 |
| FR-008 | 2 | | AC-008 | 2 |
| FR-009 | 1, 2, 3 | | AC-009 | 1, 2, 3 |
| FR-010 | 2, 3 | | AC-010 | 3 |
| FR-011 | 1, 3 | | AC-011 | 1, 3 |
| FR-012 | 1, 2 | | AC-012 | 1, 2 |
| FR-013 | 1, 3 | | AC-013 | 1, 3 |
| FR-014 | 4 | | AC-014 | 4 |
| FR-015 | 4 | | AC-015 | 4 |
| FR-016 | 2, 3 | | AC-016 | 2, 3 |

- `SC-*`: none are planned (plan §6.1), so there is nothing to map.
- Plan verification matrix: all 12 test files and fixtures of plan §6.2 are assigned: Slice 1 (`failure`, `working-directory`, Core `boundary`), Slice 2 (`registry`, `help`, `run`), Slice 3 (`version`, `process`, `side-effects`, CLI `boundary`, `fixtures/test-cli.mjs`), Slice 4 (`install`).
- Product obligations: none apply (empty Product Methodology). Show-Runners: none configured.
- Fundamental updates (`workspace-architecture`, `build-and-tooling`, `test-infrastructure`, possibly a CLI contract file) are deliberately not slices; they are made at `/reconcile` (plan §5).

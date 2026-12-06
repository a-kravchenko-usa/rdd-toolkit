# 003-project-initialization — Tasks (Vertical Slices)

**Inputs:** `01-spec.md` (approved, 19 FR, 20 AC), `02-plan.md` (revision 2, approved, SC-001 to SC-005; sections cited as "plan §x"), Sandbox `Skipped`.

**Conventions**
- Tests are executed only through `npm test` (recorded in `tests/status/TEST-STATUS.md`). Direct `vitest` runs are not evidence (`tests/README.md`).
- "Standard gate" in a `Verify` line means: `npm run build`, `npm run typecheck`, `npm run lint`, then `npm test -- --workspace <each listed workspace>`. Dependents of a changed workspace are always included (plan §6.5: a schemas change includes core, agents, cli, studio and `tools/methodology`; a Core change includes agents, cli, studio and `tools/methodology`). After a slice's tests run, the new test files must appear in `TEST-STATUS.md` (discovery check).
- Verification runs after the whole parent slice. Sub-slices are code checkpoints only.
- Product Methodology: no obligations apply (`PRODUCT_METHODOLOGY.md` holds only its heading). Show-Runners: none configured (`knowledge/fundamental/show-runners/` does not exist), so no slice has a review. No project-defined data classification exists, so "Data" lists the affected data only.
- Slices follow capabilities, not the plan §7 boundaries (§7 is input): slice 1 is plan §7.1, slices 2 to 5 re-cut §7.2 and §7.3 by user-visible capability, and slice 6 is §7.4.

## Slice List

- [x] **1. Project manifest contract (foundation)**
  - **Scope:** `packages/schemas`: `src/project.ts` with `PROJECT_MANIFEST_PATH`, `PROJECT_DIRECTORIES` (`knowledge`, `knowledge/fundamental`, `knowledge/ongoing`, `.rdd`), `PROJECT_MANIFEST_FORMAT_VERSION = 1`, `parseProjectManifest`, `serializeProjectManifest`, `isToolkitVersion`, `isIntegrationId`, the manifest types, and `ProjectManifestFormatError` (plan §1.2). New dependency `schemas → methodology` (plan §1.1). Exported from the package index. A pure foundational primitive: it must exist first because every later slice reads, writes or plans the manifest. Demo: a manifest round-trips to canonical bytes and every invalid form is rejected with a one-line reason.
  - **Dependencies:** None
  - **Requirements:** FR-006, FR-007 (format and serialization); AC-004 (strictness, determinism, no timestamps or machine data, at the format level), AC-009 (every invalid-manifest form at the parser level), AC-015 (the integration form in the format), AC-018 (schemas guard). Completed with slice 3 (AC-004) and slice 2 (AC-009).
  - **Data & Classifications:** Manifest format version 1: methodology and Toolkit versions, resource paths, kinds, sizes and SHA-256 values. No personal data, no credentials. No project-defined classification applies (plan §5).
  - **Cross-Cutting:** Independent versioning (two separate version fields); filesystem truth (strict validation, no repair); no filesystem, `process`, `Date`, network or VCS code in schemas. Non-applicable: Sandbox isolation, agent independence (no agent code).
  - [x] **1.1 Dependency and graph:** add `@rdd-toolkit/methodology` to `packages/schemas`, keeping `schemas` and `methodology` acyclic.
  - [x] **1.2 Constants, types, `parseProjectManifest` and `serializeProjectManifest`** with every rule in plan §1.2 (sorted entries, case-duplicate paths, reserved `.rdd/`, key order, final LF).
  - [x] **1.3 Tests and guard:** `packages/schemas/test/project.test.ts` and `packages/schemas/test/boundary.test.ts`.
  - **Verify (after full parent slice):** Standard gate for `packages/schemas`, `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. New tests: `packages/schemas/test/project.test.ts`, `packages/schemas/test/boundary.test.ts`. The existing offline installation tests (`apps/cli/test/install.test.ts`, `tools/methodology/test/packaged-install.test.ts`) must still pass, which shows the new dependency resolves from packed tarballs. Scenarios: None. Rationale: a pure module, with no user-facing surface; scenarios need the command (slice 3).
  - **Show-Runners (after tests pass):** None. No profile exists, and the slice has no user-facing surface.

- [x] **2. Preview what `rdd init` would do (`rdd init --dry-run`)**
  - **Scope:** Read-only behavior end to end.
    - Core `src/initialization/`: `types.ts`, a project-root-bound port with read operations only (`inspect`, `listNames`, `readPrefix`, project-relative path validation) in `project-file-system.ts`, `plan.ts` (installed kinds, planned entries, classification rules 1 to 7 and the case-variant rule), and `engine.ts` up to the dry run (plan §1.3, §1.4). It covers request validation, examination of an existing manifest (valid → `already-initialized`, invalid → refusal, none → plan), the verified methodology read (damaged distribution refuses before anything else), `previewed` and `refused` results, and the `initializeProject` and constants exports. The Core guard's import rule is narrowed to the single port module (the write rule comes with slice 3).
    - CLI: `readToolkitVersion` shared by `main.ts` and `init`; `createInitCommand` with `--dry-run`, registered in `builtInCommands`; `init-output.ts` for help text, preview, refusal, already-initialized and the single-line operational failures; `Exit codes:` added to command help; CLI guard changed to "ships exactly `init`" plus the `process.stdin` prohibition (plan §1.6, §1.7, §4).
    - **Sequencing decision (for approval):** until slice 3 a real run (without `--dry-run`) behaves as final when the plan has conflicts or an invalid or valid manifest exists, and stops with a temporary fixed operational failure when the plan is acceptable. Slice 3 removes that stop and its test.
    - Demo: `rdd --cwd <dir> init --dry-run` prints the plan or the refusal, and an initialized directory reports "Already initialized".
  - **Dependencies:** 1
  - **Requirements:** FR-001, FR-002, FR-003, FR-004 (derivation and planned bytes), FR-005 (planned directories, `knowledge/` explicit), FR-008, FR-009, FR-011, FR-012.1, FR-012.3, FR-013, FR-016 and FR-017 (the outcomes above), FR-019.1 to .4 (reads only). AC-001, AC-006, AC-009, AC-010, AC-016; contributes to AC-002, AC-005, AC-013, AC-017. NFR-1, NFR-3, NFR-5, NFR-7.
  - **Data & Classifications:** Reads the user's project: the names in the root, `knowledge/` and `.rdd/` (when present), the planned files (bounded reads) and an existing manifest (at most 1 MiB). Writes nothing. No project-defined classification applies.
  - **Cross-Cutting:** Local-first; version control independence (`.git` and `.gitignore` appear only as listed names); methodology authority (no file name in application code); filesystem truth; project isolation; shared Core (the CLI imports Core only); output privacy (root printed once, FR-016). Non-applicable: write safety and signals (slices 3 and 4), agent independence.
  - [x] **2.1 Core types and read-only port**, with path validation and the narrowed import rule in `packages/core/test/boundary.test.ts`.
  - [x] **2.2 Manifest examination, methodology read, planning and classification, `previewed` and `refused` results.**
  - [x] **2.3 CLI command, output formatting, version source, command-help exit codes, built-in registration, temporary real-run stop, CLI guard.**
  - **Verify (after full parent slice):** Standard gate for `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology` (and `packages/schemas`, unchanged but a dependency). New or changed tests:
    - Core: `initialization.test.ts` (planning, preview, already-initialized, invalid manifest in dry run and real run, damaged distribution, dry run writes nothing), `initialization-conflicts.test.ts`, `initialization-access.test.ts`, `boundary.test.ts`.
    - CLI: `init-output.test.ts`, `init.test.ts`, `help.test.ts`, `boundary.test.ts`.
    - Guards: the existing `tools/methodology` guard still passes with no init-test patterns flagged.
    - Scenarios: None unlocked. SC-001, SC-003 and SC-005 need a real run, so they run at slice 3. Rationale: slice 2 has no writing behavior to observe end to end.
  - **Show-Runners (after tests pass):** None. No profile is configured, so none applies; the terminal output contract is fixed by plan §4.

- [x] **3. Initialize a folder (`rdd init`)**
  - **Scope:** The write path.
    - Port write operations (`makeDirectory`, `writeTemporary` with the per-invocation ownership registry, `verifyTemporary`, `publish` through `link`, `removeTemporary` for registered records only) and the full narrowed Core write guard with its allowlist (plan §1.5.2, §1.7).
    - Engine apply: directories first, then resources, then the manifest last as the commit point; `checkParents` before every mutation; exclusive creation; `EEXIST` handling for directories; cleanup in `finally`; the `initialized` result with `created`, `unchanged` and `leftovers`; convergence of reruns (plan §1.5).
    - CLI: removal of the slice 2 stop; the `initialized` output; the success report on stdout.
    - Process-level tests of the built `rdd`, and `side-effects` extended.
    - Demo: `rdd init` on an empty or ordinary folder creates the structure and manifest; a second run changes nothing; a conflicting folder is refused and untouched, then initializes after the user moves the conflicting files.
  - **Dependencies:** 2
  - **Requirements:** FR-001, FR-004, FR-005, FR-006, FR-007 (real bytes), FR-010, FR-012.2, FR-014.1 to .4 (publication and containment), FR-016, FR-017, FR-019 (writes inside the root only). AC-002, AC-003, AC-004, AC-005, AC-007, AC-008, AC-013, AC-018 (complete); contributes to AC-012, AC-014, AC-017. NFR-2, NFR-4, NFR-5, NFR-6.
  - **Data & Classifications:** Writes the project's four methodology files, four directories and `.rdd/manifest.json`. These hold methodology text, checksums, versions and project-relative paths. No personal data or credentials. No project-defined classification applies.
  - **Cross-Cutting:** Knowledge integrity (additive, exclusive creation, no overwrite, no rollback); project isolation; filesystem truth (the manifest records only what was created or verified, BR-7); local-first; version control independence; shared Core; the narrowed Core guard approved by the Product Owner on 2026-12-06 (CLI stays read-only). Non-applicable: signals and failure reporting beyond what the engine cannot avoid (slice 4).
  - [x] **3.1 Port write operations and ownership registry,** with `project-file-system.test.ts` and the narrowed write guard.
  - [x] **3.2 Engine apply, commit point and `initialized` result,** with convergence and preserved-directory behavior (plan §1.5.4).
  - [x] **3.3 CLI real run and success output; `init-process.test.ts` and extended `side-effects.test.ts`.**
  - **Verify (after full parent slice):** Standard gate for `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. Tests:
    - `packages/core/test/project-file-system.test.ts` (new), `initialization.test.ts` (extended with the apply cases: clean and existing directories, the three `knowledge/` variants, repeated runs, preview equals real run, the read-only-root dry-run-versus-write case), `boundary.test.ts` (full narrowed rule).
    - `apps/cli/test/init-output.test.ts` and `init.test.ts` (extended), `init-process.test.ts` (new: AC-002, AC-013, AC-014 success outcomes, AC-012, AC-017), `side-effects.test.ts` (extended), `boundary.test.ts`.
    - Scenarios unlocked: SC-001, SC-003, SC-005.
  - **Show-Runners (after tests pass):** None. No profile is configured.

- [x] **4. Truthful failure and interruption**
  - **Scope:** Failure and interruption behavior.
    - Core: error-code to reason mapping, `failed` and `interrupted` results, `created` lists and `leftovers`, collisions after planning, parent re-check failures, ownership failures, abort checks before each step up to the commit point and none after it (plan §1.5.1, §1.5.3).
    - CLI: `CommandContext.signal`, `handlesInterruption`, `CommandInterrupted`, the `run()` interruption hook and mapping to exit 130, the `runMain` SIGINT and SIGTERM behavior for interruption-handling commands (existing commands unchanged), failure, leftover and interrupted reports, the `rdd: warning:` form (plan §1.6, §4).
    - The test-only fixture CLI with pause hooks.
    - Demo: a write failure reports the failing path and what was created, nothing is deleted, and a rerun completes; SIGINT or SIGTERM during init reports the interruption and a rerun converges; a signal after the manifest was published still reports success with exit 0.
  - **Dependencies:** 3
  - **Requirements:** FR-014 (completed: collisions, parent re-check, ownership, atomicity under interruption), FR-015, FR-016 and FR-017 (failure, interrupted and leftover outputs, exit 130), FR-012.2 (interruption convergence). AC-011 (complete), AC-012 (complete: parent swap), AC-014 (complete: every outcome), AC-020 (in-process collision and concurrency cases). NFR-8.
  - **Data & Classifications:** The same project files as slice 3, in failure and interrupted states. Temporary files `.rdd/init-<hex>.tmp` are transient and never part of the project. No project-defined classification applies.
  - **Cross-Cutting:** Knowledge integrity (never delete what is not provably this run's own); failure and concurrency model (plan §7 / spec §7: no claim against a hostile writer, an OS crash or an uncatchable kill); existing CLI contracts preserved (additive only, plan §8). Non-applicable: Sandbox, agent independence.
  - [x] **4.1 Core failure results, collisions, parent checks, ownership failures and abort checks,** with `initialization-faults.test.ts` and `initialization-commit.test.ts`.
  - [x] **4.2 CLI interruption wiring and report formats,** with `run.test.ts`, `process.test.ts` and `init-output.test.ts` extended.
  - [x] **4.3 Fixture CLI pause hooks and the process-level interruption tests** (four pause points, SIGINT and SIGTERM).
  - **Verify (after full parent slice):** Standard gate for `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. Tests:
    - Core: `initialization-faults.test.ts` and `initialization-commit.test.ts` (new), `project-file-system.test.ts` (ownership and parent-check cases extended).
    - CLI: `init-output.test.ts`, `run.test.ts`, `process.test.ts` (extended), `init-process.test.ts` (extended with the four interruption pause points and the post-commit-point case).
    - Scenario unlocked: SC-004 (SIGINT, and the SIGTERM variant).
    - Limits stated in the test report: no assertion about OS crashes, uncatchable kills or a parent swap after the final re-check.
  - **Show-Runners (after tests pass):** None. No profile is configured.

- [x] **5. Agent-selection extension point (no visible agent option)**
  - **Scope:** `integrations` in `InitializationRequest`: validation (invalid ids, duplicates, colliding or unplanned paths are internal errors), integration directories and files in the plan, preview, conflict classification and apply, attribution in plan entries, and the manifest's `integrations` array (plan §1.2, §1.3). The shipped CLI passes none, exposes no agent option and detects no agents. Demo: a test-only integration contributes a directory and a file that behave exactly like core resources and appear in the manifest under its identifier, while `rdd init --agent x` stays a usage error.
  - **Dependencies:** 3 (and, transitively, 1 and 2)
  - **Requirements:** FR-018; AC-015 (complete); AC-004 (integration form). BR-6, NFR-5.
  - **Data & Classifications:** Test-only integration files and the manifest's `integrations` entries. No personal data. No project-defined classification applies.
  - **Cross-Cutting:** Agent independence (no adapter, no detection, no agent-specific file); the manifest keeps core `resources` entries unchanged in meaning and position. Non-applicable: write-safety changes (the integration uses the slice 3 and 4 mechanisms unchanged).
  - [x] **5.1 Request validation and planning of integration entries,** including conflict classification and preview attribution.
  - [x] **5.2 Apply and manifest recording,** with the byte-fidelity and unchanged-core-entries assertions.
  - **Verify (after full parent slice):** Standard gate for `packages/schemas`, `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. Tests: `packages/core/test/initialization.test.ts` (integration cases extended), `packages/schemas/test/project.test.ts` (integration form, already present), `apps/cli/test/init.test.ts` (`--agent x` is an unknown-option usage error and help does not mention agents). Scenarios: None. Rationale: the extension point has no user-facing surface in this Story, so it is verified at the Core and CLI test layers (plan §6.1).
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **6. Story-level verification and acceptance evidence**
  - **Scope:** Verification that needs the whole feature: the installed-package scenario, concurrent processes, manual checks M-1 and M-2, and the full recorded run (plan §6.3, §7.4).
    - Extend `apps/cli/test/install.test.ts` (SC-002).
    - Complete `init-process.test.ts` with the two-process concurrency run (30 iterations).
    - Record M-1 (case-sensitive APFS disk image; if `hdiutil` is unavailable, record the limitation) and M-2 (the `1.0.0` installed file set) in `tests/status/TEST-STATUS-by-hand.md` and `03-implementation-log.md`.
    - Confirm discovery of every new test file in `TEST-STATUS.md`.
    - State the "not asserted" limits (plan §6.3) in the log.
    - No product code changes are planned here. A defect found here returns to the slice that owns it, following the failure rules.
  - **Dependencies:** 1, 2, 3, 4, 5
  - **Requirements:** AC-019 (complete), AC-020 (complete: process-level concurrency), AC-017 (complete with M-1), AC-003 (M-2 observation), AC-012 and AC-013 (final process-level confirmation). Coverage audit of FR-001 to FR-019, AC-001 to AC-020 and NFR-1 to NFR-8 against recorded evidence.
  - **Data & Classifications:** Temporary directories, an isolated `HOME`, a temporary disk image (M-1) and packed tarballs. No project data; nothing outside the temporary areas. None otherwise.
  - **Cross-Cutting:** Local-first and distribution integrity (offline installed package); platform limits stated (macOS and Node 24 only; a case-sensitive volume only through M-1 and the simulated port); the 2-strike circuit breaker applies. Non-applicable: Sandbox, agent independence.
  - [x] **6.1 Installed-package initialization (SC-002).**
  - [x] **6.2 Two-process concurrency (AC-020).**
  - [x] **6.3 Manual checks M-1 and M-2.**
  - [x] **6.4 Full `npm run build`, `lint`, `typecheck` and `npm test`,** a discovery check and a coverage audit.
  - **Verify (after full parent slice):** `npm run build`, `npm run typecheck`, `npm run lint` and full `npm test` (all workspaces). Tests: the extended `apps/cli/test/install.test.ts` and `apps/cli/test/init-process.test.ts`. Scenario unlocked: SC-002. All of SC-001 to SC-005 must show passing results in `TEST-STATUS.md` from executions of the final revision. An Onion estimated over ten minutes requires Product Owner approval first (the plan estimates 20 to 40 s for the new suites).
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice delivers verification only.

## Coverage

**Scenarios:** SC-001, SC-003, SC-005 → slice 3. SC-004 → slice 4. SC-002 → slice 6. Every scenario has one unlocking parent slice.

**Functional requirements** (delivered in; verified complete at):

| FR | Delivered in | Verified complete at |
|---|---|---|
| FR-001 | 2, 3 | 3 |
| FR-002 | 2 | 2 |
| FR-003 | 2 | 2 |
| FR-004 | 2, 3 | 3 |
| FR-005 | 2, 3 | 3 |
| FR-006 | 1, 3 | 3 |
| FR-007 | 1, 3 | 3 |
| FR-008, FR-009 | 2 | 2 |
| FR-010 | 3 | 3 |
| FR-011 | 2 | 3 (preview equals real run) |
| FR-012 | 2 (.1, .3), 3 (.2) | 3 |
| FR-013 | 2 | 2 |
| FR-014 | 3 (.1 to .4), 4 | 4 |
| FR-015 | 4 | 4 |
| FR-016, FR-017 | 2, 3, 4 | 4 |
| FR-018 | 5 | 5 |
| FR-019 | 2, 3 | 6 |

**Acceptance criteria** (verified complete at):

| AC | Slice | AC | Slice |
|---|---|---|---|
| AC-001 | 2 | AC-011 | 4 |
| AC-002 | 3 | AC-012 | 4 (final confirmation in 6) |
| AC-003 | 3 (M-2 in 6) | AC-013 | 3 (final confirmation in 6) |
| AC-004 | 3 (format in 1, integrations in 5) | AC-014 | 4 |
| AC-005 | 3 | AC-015 | 5 |
| AC-006 | 2 | AC-016 | 2 |
| AC-007 | 3 | AC-017 | 6 (M-1) |
| AC-008 | 3 | AC-018 | 3 (guards begin in 1 and 2) |
| AC-009 | 2 (parser in 1) | AC-019 | 6 |
| AC-010 | 2 | AC-020 | 6 (in-process cases in 4) |

**Non-functional requirements and business rules** are verified through the acceptance criteria as mapped in spec §9: NFR-1 (2, 6), NFR-2 (1, 3), NFR-3 (2), NFR-4 (3), NFR-5 (2, 3), NFR-6 (3, 6), NFR-7 (every slice), NFR-8 (4). BR-7 is covered by slices 3 and 4.

**Dependency order:** 1 → 2 → 3 → {4, 5} → 6. Slices 4 and 5 are independent of each other, but implementation is sequential.

**Applicable-obligation check:** Product obligations: none. Sandbox decisions: none (`Skipped`). Plan-listed manual checks M-1 and M-2: slice 6. Fundamental updates are deferred to `/reconcile` (plan §5). No Issue registered; Q-001 is unchanged and unrelated.

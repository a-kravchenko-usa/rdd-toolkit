# 005-existing-project-adoption — Tasks (Vertical Slices)

**Inputs:** `01-spec.md` (approved, revision 3 with clarifications C-1 to C-13; 20 FR, 18 AC, 9 BR, 8 NFR), `02-plan.md` (revision 2, approved; decisions PD-1 to PD-6, scenarios SC-001 to SC-005; sections cited as "plan §x"), Sandbox `Skipped` (no interactive UI).

**Conventions**
- Tests are executed only through `npm test` (recorded in `tests/status/TEST-STATUS.md`). Direct `vitest` runs are not evidence (`tests/README.md`).
- "Standard gate" in a `Verify` line means (plan §6.5): `npm run build`, `npm run typecheck`, `npm run lint`, then `npm test -- --workspace <each listed workspace>`. Dependents of a changed workspace are always included: a Core change includes `packages/agents`, `apps/cli`, `apps/studio` and `tools/methodology`; an Agents change includes `apps/cli` and `tools/methodology`. After a slice's tests run, its new test files must appear in `TEST-STATUS.md` (discovery check).
- Verification runs after the whole parent slice. Sub-slices are code checkpoints only.
- No expected set in any test names a methodology file, a skill or a count; it is derived from Core's `listMethodologyResources` (plan §6.1). Fixtures are temporary and built from the bundled resources; no real project, Clutchbook, real agent or network.
- Product Methodology: no obligations apply (`PRODUCT_METHODOLOGY.md` holds only its heading); re-checked against the approved plan. Show-Runners: none configured (`knowledge/fundamental/show-runners/` does not exist), so no slice has a review. No project-defined data classification exists, so "Data" lists the affected data only. Issues: none registered; `Q-002` (Resolved) is reused through the listing rule in slices 1 and 2; `Q-003` (Open) is context for the pointer note (slice 4) only; no Known Behavior applies.
- No manual or real-agent check is planned (plan §6.5); a by-hand case-sensitive-volume check runs only if the Product Owner asks.
- The 2-strike circuit breaker applies to every slice's gate; failed attempts are recorded in `03-implementation-log.md`.
- **Sequencing decision (for approval).** Slices follow capabilities; plan §7's five boundaries are input. Slice 1 is §7.1 (a pure foundational move, needed first because adoption reuses the moved code). §7.2 is split into slice 2 (read-only inspection, classification, recognition and the report and refusal results) and slice 3 (the confirmed write), so the first Core increment has no write path. §7.3 is slice 4; plan §7 lets it precede the Core adoption slices, and it is placed after them only because nothing before slice 5 needs it. §7.4 is split into slice 5 (the whole command, with its goldens and scenarios) and slice 6 (interruption, process-level evidence, installation), the way Story 003 split initialization from interruption. `adoptProject` is exported, the Core entry-point guard changed and `rdd adopt` registered only in slice 3 and slice 5 respectively; before them the work is reachable through `runAdoption` in tests only, and the Story is not released between slices. Slice 7 is §7.5's Story-level gate.

## Slice List

- [x] **1. Core sharing refactor (foundation, no behavior change)**
  - **Scope:** `packages/core/src/initialization/` (plan §1.2), pure moves with no change to any behavior, message or result of `rdd init`.
    - `bundled.ts`: `readBundled`, `resolveSources`, `validateIntegrationContent`, `manifestIntegrations` and the core resource-record builder, moved from `engine.ts`.
    - `apply.ts`: `apply`, `installFile`, `checkParents`, `removePendingTemporaries`, `ApplyFault`, the interruption marker, failure reasons, `describeError`, labels and attribution helpers, moved from `engine.ts`. `runInitialization` stays exported from `engine.ts`.
    - `entry-examination.ts`: `examineEntry` (case-variant check, `inspect` without following links, the `Q-002` refresh, link and type checks, children listing), extracted from `plan.ts`'s `classifyExisting`, which becomes `examineEntry` plus the unchanged content decision.
    - Core guard: `entry-examination.ts` is added to the read-only modules (no mutating port operation); no other guard row changes.
    - Demo: the whole existing suite, unchanged, still passes, with the same access counts and goldens, so `rdd init` behaves exactly as before.
  - **Dependencies:** None
  - **Requirements:** NFR-5 (shared Core), NFR-6 (existing behavior unchanged), AC-018 (Core and Agents part). Enables FR-013, FR-016 and FR-019 by reuse.
  - **Data & Classifications:** None changed. Fixture projects in temporary directories only. No project-defined classification applies (plan §5).
  - **Cross-Cutting:** Shared Core; knowledge integrity (the write path is moved, not altered); filesystem truth; version control independence. Non-applicable: CLI, Agents, schemas, adoption behavior.
  - [x] **1.1 Extract `entry-examination.ts`** and rewire `plan.ts` (`rdd init`'s reads unchanged).
  - [x] **1.2 Extract `bundled.ts`** and rewire `engine.ts`.
  - [x] **1.3 Extract `apply.ts`** and rewire `engine.ts`; add `entry-examination.ts` to the read-only guard row.
  - **Verify (after full parent slice):** Standard gate for `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. Tests: every existing Core initialization suite (`initialization*.test.ts`, including the fault and commit matrices in both modes and the access suite, `project-manifest-read.test.ts`), every CLI `init` and `agent` suite and the Agents suites pass **unchanged and without edited assertions**; `packages/core/test/boundary.test.ts` (read-only row). Scenarios: None. Rationale: a behavior-neutral refactor with no new user-facing surface; the unchanged existing scenarios (Story 003 and 004) are the evidence.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **2. Core adoption, read-only: inspection, classification, recognition, report and refusal**
  - **Scope:** `packages/core/src/initialization/` (plan §1.3 steps 1 to 9, §1.4), reachable through `runAdoption(request, fileSystem)` only. `adoptProject` is not exported yet.
    - `adoption-types` (the request and result types of plan §1.3 and §3) and `adoption-inspection.ts`: the planned set built from the bundled `governing` and `template` resources, each selected integration's contribution, `PROJECT_DIRECTORIES` and the manifest path, validated with `orderPlannedEntries`; the path-order walk (absent or problem parent short-circuits, shared names-only listings, the `Q-002` refresh); the file and directory state tables, with a differing-size file never read and an equal-size file read to its bundled size at most.
    - Recognition (D-1): the count of identical `governing` entries. Blocking findings from the inspection alone: item 1 (`.rdd` and manifest-path conflicts, with init's texts) and item 2 (`methodology-not-recognized`, `noneFound`), in order. An invalid existing manifest fails at once with `rdd init`'s message (PD-1).
    - `runAdoption` steps 1 to 9: request validation, manifest examination (a valid manifest returns `already-initialized`, with no methodology read and no source called), the verified bundled read, source resolution, inspection, recognition, blocking findings, the interruption check, and the mode result: `inspected` (report), `refused` (`confirm` with a blocking finding, nothing written). No manifest is constructed or serialized in this slice, and a confirmed run without a blocking finding is not implemented (slice 3).
    - Core guard: `adoption-inspection.ts` is added to the read-only modules.
    - Demo: against temporary fixtures, `runAdoption` classifies every inspected entry, reports recognized, partial and unrecognized projects, returns the ordered blocking findings and the complete inspection, makes zero mutating port calls, and touches nothing inside `knowledge/fundamental/` or `knowledge/ongoing/`.
  - **Dependencies:** 1
  - **Requirements:** FR-002 (report and eligibility, Core side), FR-004 (selection reaches Core as sources), FR-005, FR-006, FR-007, FR-008, FR-009, FR-014 (nothing under Knowledge read), FR-016 (Core side), FR-017 (contribution inspected, uncomputable contribution fails first), FR-020 (Core guards). AC-002, AC-004, AC-006, AC-007, AC-008, AC-012, AC-015 (fresh inspection between calls) at Core level; AC-017 (static Core guards). BR-2, BR-3, BR-4, BR-6, BR-7, BR-8. NFR-2, NFR-3, NFR-5.
  - **Data & Classifications:** The user's files at the inspected paths, read for comparison only and never copied, printed or persisted; inspection results (paths, kinds, states, reasons; no size, checksum or bytes of a non-identical file). No project-defined classification applies.
  - **Cross-Cutting:** Methodology authority (only paths, kinds, sizes and bytes of distributed resources are compared, BR-4); filesystem truth; knowledge integrity (read-only slice); version control independence; local-first; shared Core. Non-applicable: write path, manifest, CLI, Agents changes.
  - [x] **2.1 Types, request validation and the planned set,** with the first `adoption.test.ts` cases (set, order, the bundled-kinds rule).
  - [x] **2.2 Walk and classification** (file and directory states, parent short-circuits, listings), with the AC-006 matrix.
  - [x] **2.3 Recognition, blocking findings, `already-initialized`, PD-1 and the mode results** (`inspected`, `refused`), with the AC-004 and AC-007 cases and the source-order cases.
  - [x] **2.4 Access instrumentation:** `adoption-access.test.ts`.
  - **Verify (after full parent slice):** Standard gate for `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. New or extended tests: `packages/core/test/adoption.test.ts` (new: the AC-006 matrix per kind including case-sensitive-volume simulation, structure states, recognition cases, every `.rdd` item-1 case and the invalid manifest in both modes, source order with a damaged fixture methodology, uncomputable contribution, fresh inspection between two calls, the blocked and unrecognized projects returning the complete inspection with the write path never entered, result shapes), `packages/core/test/adoption-access.test.ts` (new: only planned paths inspected, the exact listings, nothing inside `knowledge/fundamental/` or `knowledge/ongoing/`, differing-size files never read, equal-size files read with `maxBytes` equal to the bundled size, zero mutating calls in report mode, equal counts for 5,000-entry directories), `packages/core/test/boundary.test.ts` (read-only row). Every Story 003 and 004 test still passes unchanged. Scenarios: None. Rationale: no CLI exists yet; SC-001 to SC-005 run the built `rdd` (slices 5 and 6), and the Core behavior is verified here through the lower layers the plan assigns (plan §6.3).
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **3. Core adoption, confirmed: the manifest and the write**
  - **Scope:** `packages/core/src/initialization/` and `packages/schemas` (test only); plan §1.3 steps 10 and 11.
    - Manifest construction (FR-010, FR-011), only for a confirmed run with no blocking finding: format 1, bundled version, Toolkit version, `resources` from identical core entries (init's record builder), `integrations` from selected sources holding only identical files (an integration with none is recorded with empty `resources`), serialized with `serializeProjectManifest`.
    - The write through the shared `apply` with a plan of `.rdd` and `.rdd/manifest.json`: `adopted`, `failed` and `interrupted` results; the commit point, parent re-checks, ownership-checked cleanup and the concurrency model are init's, reused.
    - `adoptProject` bound to the Node port and exported from Core with the new types; the Core guard now asserts exactly three initialization entry points (`adoptProject`, `initializeProject`, `readProjectManifest`).
    - Demo: `adoptProject` on a temporary project writes exactly `.rdd/` and a manifest that lists only the identical resources; a project made by `initializeProject` and stripped of `.rdd/` yields init's exact bytes; injected faults and interruptions leave no manifest.
  - **Dependencies:** 2
  - **Requirements:** FR-003 (Core side), FR-010, FR-011, FR-012, FR-013, FR-015, FR-016 (repeat adoption), FR-017 (integration recorded), FR-019 (Core side). AC-003, AC-005, AC-008, AC-011, AC-013, AC-014 at Core level. BR-1, BR-5, BR-7. NFR-4, NFR-5.
  - **Data & Classifications:** Affected data: the new manifest (paths, kinds, sizes, SHA-256 of identical resources only; no timestamp, absolute path or marker) in temporary projects. No project-defined classification applies.
  - **Cross-Cutting:** Knowledge integrity (exclusive, non-replacing publication; nothing but `.rdd/` and the manifest is written); filesystem truth (only verified records); shared Core; the failure and concurrency model of `rdd init` applies unchanged. Non-applicable: CLI, Agents, terminal output.
  - [x] **3.1 Manifest construction and serialization,** with the content cases, the empty-`resources` integration and the `project.test.ts` round-trip in `packages/schemas`.
  - [x] **3.2 The write, results and `adoptProject`;** convergence with `initializeProject` (core only and with a source) byte for byte; repeat adoption; the race in which a manifest appears after the examination.
  - [x] **3.3 Faults, interruption, commit point and overlapping pairs:** `adoption-faults.test.ts`.
  - [x] **3.4 Core guard:** the three entry points.
  - **Verify (after full parent slice):** Standard gate for `packages/schemas`, `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. New or extended tests: `packages/core/test/adoption.test.ts` (extended: manifest content and canonical bytes, FR-011 convergence, integration recording, confirmed results, repeat adoption), `packages/core/test/adoption-faults.test.ts` (new: an injected error at every mutating step with the init fault suite's error codes, interruption at every step and after the commit point, a parent swapped for a link at each step, leftovers, 200 overlapping in-process pairs of adoption with adoption and with `initializeProject`), `packages/schemas/test/project.test.ts` (extended), `packages/core/test/boundary.test.ts` (entry-point row). Every Story 003 and 004 test still passes unchanged. Scenarios: None. Rationale: Core only; the user-facing scenarios need the command (slices 5 and 6).
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **4. Agents: the optional unmanaged-file note (PD-3)**
  - **Scope:** `packages/agents` (plan §1.5).
    - `AgentAdapter` gains the optional pure member `unmanagedNote?(path): string | undefined`; the Claude Code adapter returns the FR-017 sentence for `CLAUDE.md` only, building the file name from the existing `POINTER` declaration, so `packages/agents/src/claude-code.ts` gains no literal the `tools/methodology` guard forbids; the test-only adapters omit it.
    - Conformance: for every adapter that defines it, pure, no absolute path, `undefined` outside the contribution.
    - Demo: the Claude Code adapter answers the note for its pointer path and nothing else, and a test-only adapter without the member still conforms.
  - **Dependencies:** 1 (plan §7; the change itself touches only Agents)
  - **Requirements:** FR-017 (the pointer statement), AC-010(e) (a test-only adapter works without the member). NFR-5 (agent independence: Core and the CLI never learn what `CLAUDE.md` means).
  - **Data & Classifications:** None. The note text contains no path, user or machine data. No project-defined classification applies.
  - **Cross-Cutting:** Agent independence; the `tools/methodology` guard on development-copy names stays unchanged (Story 004 D-3). Non-applicable: Core, CLI, persistence.
  - [x] **4.1 Contract member and Claude Code implementation,** with `claude-code.test.ts`.
  - [x] **4.2 Conformance rules and a test-only adapter without the member:** `contract-conformance.test.ts`.
  - **Verify (after full parent slice):** Standard gate for `packages/agents`, `apps/cli`, `tools/methodology` (plan §6.5). Tests: `packages/agents/test/claude-code.test.ts` and `contract-conformance.test.ts` (extended), `tools/methodology/test/boundary.test.ts` (unchanged, must pass), the existing Agents and CLI suites unchanged. Scenarios: None. Rationale: a contract member with no user-facing surface until the command prints it (slice 5).
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **5. `rdd adopt`: report, refusal and confirmed adoption**
  - **Scope:** `apps/cli` (plan §1.6, §4), the whole command end to end.
    - `commands/adopt.ts`: `createAdoptCommand({ adopt?, getToolkitVersion?, adapters? })`, `handlesInterruption: true`, options `confirm` and `agent`; order: `parseAgentSelection` (usage errors before anything is read), the Toolkit version, `adoptProject`, the result switch; the initialized-project refusal with `--agent` in the CLI, with init's exact message.
    - `commands/adopt-output.ts`: pure formatting of the inspection block, the managed-resources statement, the summary lines, the blocking report, the failure and interruption reports and the already-initialized messages (plan §4), reusing `conflictText` and `leftoverWarnings`. The `rdd adopt --help` text.
    - `commands/index.ts` registers `adopt`; global help lists it first.
    - CLI guard: ships exactly `adopt`, `agent`, `agents`, `init`; a rule that the adopt command files contain no `process.env`.
    - Demo: `rdd adopt` on a customized fixture prints the report and changes nothing; `rdd adopt --confirm` writes the manifest and prints what was recorded and what is not managed; refusals, the initialized project and usage errors behave as specified.
  - **Dependencies:** 3, 4
  - **Requirements:** FR-001, FR-002, FR-003, FR-004, FR-008 (messages), FR-009 (kind column), FR-016 (messages), FR-017, FR-018, FR-019 (output forms), FR-020 (CLI guards and static evidence). AC-001, AC-002, AC-003, AC-004, AC-005 (CLI part), AC-006, AC-007, AC-008, AC-009, AC-010, AC-011, AC-015, AC-016 (goldens). BR-1, BR-5, BR-8, BR-9. NFR-1, NFR-3, NFR-5, NFR-6. Scenarios SC-001, SC-002, SC-003, SC-005.
  - **Data & Classifications:** The report (project-relative paths, kinds, states, reasons) on stdout and stderr; the manifest written through Core. No file content, checksum or size of a user file is printed. No project-defined classification applies.
  - **Cross-Cutting:** Shared Core (the CLI parses and formats only; no `.rdd` or manifest literal, no filesystem access); agent independence (a test-only adapter works through `createAdoptCommand`); local-first; version control independence; the exit-code table is unchanged. Non-applicable: process-level signal evidence and installation (slice 6).
  - [x] **5.1 `adopt-output.ts` and the goldens** for every row of plan §4.2 and §4.3, with and without integrations and with a test-only adapter: `adopt-output.test.ts`.
  - [x] **5.2 `adopt.ts`, registration and help;** `adopt.test.ts` (usage errors before any Core call, the initialized-project refusal, the Toolkit-version failure, the `--help` golden, global help) and the CLI guard rows.
  - [x] **5.3 Scenarios and side effects:** `adopt-scenarios.test.ts` (SC-001, SC-002, SC-003, SC-005 against the built `rdd`), `side-effects.test.ts` extended.
  - **Verify (after full parent slice):** Standard gate for `apps/cli` (plan §6.5). Tests: `apps/cli/test/adopt.test.ts`, `adopt-output.test.ts` and `adopt-scenarios.test.ts` (new), `side-effects.test.ts` and the help tests (extended), `apps/cli/test/boundary.test.ts` (updated), every existing CLI suite unchanged. Scenarios unlocked: **SC-001, SC-002, SC-003, SC-005**. SC-004 needs slice 6.
  - **Show-Runners (after tests pass):** None. No profile is configured (`knowledge/fundamental/show-runners/` does not exist), so no applicable review exists for this user-facing slice; the Product Owner may still request one.

- [x] **6. Interruption, process-level evidence and installation**
  - **Scope:** `apps/cli` tests and its test-only fixture CLI (plan §1.6, §6.3, PD-6).
    - `apps/cli/test/fixtures/test-cli.mjs` (test-only, not shipped): `adopt-paused`, the real `runAdoption` with the existing pausing port (`dir:<n>`, `temp:<n>`, `after-manifest-link`) and the handshake file.
    - `adopt-process.test.ts`: determinism across two runs, `--cwd` spellings, with and without a pseudo-terminal and between equivalent fixtures with the `Project root:` line excluded; no absolute path outside it; stdout and stderr split; exit codes 0, 1, 2, 130 and termination by SIGTERM; `fs-trace.mjs` evidence (no `.git` or `.gitignore`, nothing outside the inspected set and permitted listings); environment-independence runs (with and without `.git`, empty `PATH`, canary environment values, no `HOME`); the tripwire `claude` and the unwritten standard-input pipe (runtime behavior); SIGINT and SIGTERM at each `adopt-paused` point; 30 two-process pairs of adoption with adoption and with `rdd init`.
    - `install.test.ts` extended: from the packed chain installed offline, `rdd adopt --confirm` on a stripped `rdd init` project yields the original manifest bytes, identical to the repository build.
    - SC-004 added to `adopt-scenarios.test.ts`.
    - Demo: interrupted and failed confirmed runs end with the specified report and no manifest, a rerun converges, and the installed package adopts exactly as the repository build does.
  - **Dependencies:** 5
  - **Requirements:** FR-005 (runtime trace), FR-011 (installed package), FR-013 and FR-019 (process level), FR-018 (determinism, exit codes), FR-020 (runtime trace, runtime behavior, environment independence; PD-6 keeps the four kinds of evidence distinct and claims no unprovided evidence). AC-005 (installed), AC-012 (runtime trace), AC-013, AC-014 (processes), AC-015 (read-only root), AC-016, AC-017. NFR-1, NFR-2, NFR-3, NFR-4. Scenario SC-004.
  - **Data & Classifications:** Temporary fixture projects and an isolated `HOME`; handshake and trace files in a temporary directory. No personal data, no credentials. No project-defined classification applies.
  - **Cross-Cutting:** Local-first and distribution integrity (offline installed package; platform limits stated, macOS and Node 24 only); version control independence; agent independence (no process runs; the tripwire proves the executable is never run); the failure and concurrency model of `rdd init`. Non-applicable: Sandbox.
  - [x] **6.1 `adopt-paused` in the fixture CLI and SC-004,** including the read-only-root case.
  - [x] **6.2 `adopt-process.test.ts`** (determinism, trace, tripwire, environment independence, signals, process pairs).
  - [x] **6.3 Installed-package scenario** in `install.test.ts`.
  - **Verify (after full parent slice):** Standard gate for `apps/cli`. Tests: `apps/cli/test/adopt-process.test.ts` (new), `install.test.ts` and `adopt-scenarios.test.ts` (extended). Scenarios unlocked: **SC-004**. Test names and Story evidence use the PD-6 evidence categories, and no evidence kind that is not provided is claimed.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice delivers verification only.

- [x] **7. Story-level verification**
  - **Scope:** No new product behavior. The full gate, the coverage audit and the evidence audit.
    - Full `npm run build`, `typecheck`, `lint` and `npm test` across every workspace; the discovery check (every new test file appears in `TEST-STATUS.md`).
    - Audit that SC-001 to SC-005 show passing results from executions of the final revision, that every FR, AC, BR and NFR is covered as in the table below, that the AC-017 evidence categories are the PD-6 ones, and that no existing assertion was weakened.
    - Implementation log with the limits (platform, case-sensitive volume by hand only on request, no real-agent check).
  - **Dependencies:** 1, 2, 3, 4, 5, 6
  - **Requirements:** AC-018, NFR-6, NFR-7, NFR-8; a completeness check of every requirement.
  - **Data & Classifications:** None.
  - **Cross-Cutting:** Platform limits stated (macOS and Node 24 only); the 2-strike circuit breaker; Fundamental updates are made at `/rdd-reconcile` (plan §5), not here. Non-applicable: Sandbox.
  - [x] **7.1 Full build, lint, typecheck and `npm test`,** the discovery check and the coverage audit.
  - [x] **7.2 Implementation log with limits.**
  - **Verify (after full parent slice):** `npm run build`, `npm run typecheck`, `npm run lint` and the full `npm test` (all workspaces). Tests: all of the above. Scenarios: all of SC-001 to SC-005 must show passing results in `TEST-STATUS.md` from executions of the final revision. Plan §6.5 estimates the full run well under ten minutes; if a run is estimated to exceed ten minutes, the Product Owner is asked first.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice delivers verification only.

## Coverage

**Scenarios:** SC-001, SC-002, SC-003, SC-005 → slice 5. SC-004 → slice 6. Slice 7 confirms all five together. Every scenario has exactly one unlocking parent slice.

**Functional requirements** (delivered in; verified complete at):

| FR | Delivered in | Verified complete at |
|---|---|---|
| FR-001 | 5 | 5 |
| FR-002 | 2 (Core), 5 | 5 |
| FR-003 | 3 (Core), 5 | 5 |
| FR-004 | 2 (sources), 5 (usage) | 5 |
| FR-005 | 2 | 2 (runtime trace at 6) |
| FR-006, FR-007 | 2 | 2 |
| FR-008 | 2 (findings), 5 (messages) | 5 |
| FR-009 | 2 (data), 5 (kind column) | 5 |
| FR-010 | 3 | 3 |
| FR-011 | 3 | 3 (CLI at 5, installed package at 6) |
| FR-012 | 3 | 5 (SC-001 tree diff) |
| FR-013 | 1 (moved), 3 | 3 (process level at 6) |
| FR-014 | 2, 3 | 5 (SC-001) |
| FR-015 | 2, 3 | 5 (SC-003) |
| FR-016 | 2 (Core), 3 (repeat), 5 (messages) | 5 |
| FR-017 | 2, 3 (recording), 4 (note), 5 | 5 |
| FR-018 | 5 | 6 (determinism, exit codes) |
| FR-019 | 3 (Core), 5 (output) | 6 (process level) |
| FR-020 | 2, 3 (Core guards), 5 (CLI guards) | 6 (runtime evidence) |

**Acceptance criteria** (verified at):

| AC | Verified at |
|---|---|
| AC-001 | 5 |
| AC-002 | 2 (Core, zero mutations), 5 (SC-001 step 1, side effects) |
| AC-003 | 3 (Core), 5 (SC-001 step 2) |
| AC-004 | 2 (Core), 5 (SC-005 step 1) |
| AC-005 | 3 (Core convergence), 5 (SC-002 step 1), 6 (installed package) |
| AC-006 | 2 (matrix), 5 (SC-003) |
| AC-007 | 2 (Core), 5 (SC-005) |
| AC-008 | 2 (Core), 3 (repeat), 5 (SC-001 step 3) |
| AC-009 | 5 (SC-005 step 2) |
| AC-010 | 4 (note), 5 (SC-002, SC-003, test-only adapter) |
| AC-011 | 3 (Core), 5 (SC-003) |
| AC-012 | 2 (`adoption-access`), 6 (runtime trace) |
| AC-013 | 3 (`adoption-faults`), 6 (SC-004, `adopt-process`) |
| AC-014 | 3 (in-process pairs), 6 (process pairs) |
| AC-015 | 2 (fresh inspection between calls), 5 (SC-003), 6 (SC-004 read-only root) |
| AC-016 | 5 (goldens), 6 (process) |
| AC-017 | 2, 3, 5 (static guards), 6 (trace, behavior, environment independence, PD-6) |
| AC-018 | 1 (Core and Agents suites unchanged), 5 (CLI suites unchanged), 7 (complete) |

**Business rules and non-functional requirements:** BR-1 → 3, 5. BR-2, BR-3, BR-4 → 2 (BR-3 also 3). BR-5 → 3, 5. BR-6 → 2. BR-7 → 2, 3. BR-8 → 2, 5. BR-9 → 5. NFR-1 → 5, 6. NFR-2 → 2, 6. NFR-3 → 2, 3, 5, 6. NFR-4 → 3, 6. NFR-5 → 1 to 5. NFR-6 → 1, 5, 7. NFR-7 → 1 to 7 (temporary fixtures from the bundled resources). NFR-8 → 7.

**Product obligations:** Product Methodology: none apply (re-checked against the approved plan). Show-Runners: none configured. Issues: none registered; `Q-002` reused (slices 1, 2); `Q-003` context only (slice 4); no Known Behavior applies.

**Plan §6.3 test files** (placed in): `adoption` → 2 and 3. `adoption-access` → 2. `adoption-faults` → 3. Core `boundary` → 1 (read-only row), 2 (row), 3 (entry points). `project` (schemas) → 3. `claude-code`, `contract-conformance` → 4. `adopt`, `adopt-output` → 5. `adopt-scenarios` → 5 (SC-001, SC-002, SC-003, SC-005) and 6 (SC-004). `side-effects`, help tests, CLI `boundary` → 5. `adopt-process`, `install` → 6. Methodology-tools `boundary` → unchanged, run at 1, 4 and 7.

**Plan §7 boundaries** (placed in): §7.1 → 1. §7.2 → 2 and 3. §7.3 → 4. §7.4 → 5 and 6. §7.5 → 7.

**Dependency order:** 1 → 2 → 3 → (4 after 1) → 5 → 6 → 7.

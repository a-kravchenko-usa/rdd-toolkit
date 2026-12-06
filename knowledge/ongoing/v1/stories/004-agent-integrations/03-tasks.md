# 004-agent-integrations — Tasks (Vertical Slices)

**Inputs:** `01-spec.md` (approved, revision 2 with clarifications C-1 to C-11; 25 FR, 22 AC), `02-plan.md` (revision 2, approved; decisions D-1 to D-5, scenarios SC-001 to SC-006; sections cited as "plan §x"), Sandbox `Skipped` (no interactive UI).

**Conventions**
- Tests are executed only through `npm test` (recorded in `tests/status/TEST-STATUS.md`). Direct `vitest` runs are not evidence (`tests/README.md`).
- "Standard gate" in a `Verify` line means: `npm run build`, `npm run typecheck`, `npm run lint`, then `npm test -- --workspace <each listed workspace>`. Dependents of a changed workspace are always included: a Core change includes `packages/agents`, `apps/cli`, `apps/studio` and `tools/methodology`; an Agents change includes `apps/cli` and `tools/methodology`. After a slice's tests run, its new test files must appear in `TEST-STATUS.md` (discovery check).
- Verification runs after the whole parent slice. Sub-slices are code checkpoints only.
- No expected set in any test names a skill or a count; it is derived from Core's `listMethodologyResources` (plan §6.1).
- Product Methodology: no obligations apply (`PRODUCT_METHODOLOGY.md` holds only its heading). Show-Runners: none configured (`knowledge/fundamental/show-runners/` does not exist), so no slice has a review. No project-defined data classification exists, so "Data" lists the affected data only.
- The compatibility record (FR-024, AC-020) is complete in the approved plan §0. No slice repeats it. Mock-based tests are never cited as proof of Claude Code compatibility (NFR-7).
- Real-agent checks R-1 to R-7 (plan §6.6) are **not** part of any slice or gate. They run only on explicit Product Owner request; R-4 and R-5 need separate approval (slice 6).
- **Sequencing decision (for approval).** Slices follow capabilities, not the plan §7 boundaries (§7 is input): slice 1 is plan §7.1 (a pure foundational primitive, needed first because planning, preview, apply and the manifest of every later slice depend on it). Slice 2 combines §7.2 with the `init` side of §7.4. Slice 3 is detection (§7.3 in part, with its CLI command). Slices 4 and 5 split §7.3's agent start from its signal policy, the way Story 003 split initialization from interruption. Until slice 5, `rdd agent` has no signal relay: a signal ends it by the CLI's existing default behavior. The Story is not released between slices, and slice 5 must pass before any commit that is meant as a product state.

## Slice List

- [x] **1. Integration sources in Core (foundation)**
  - **Scope:** `packages/core`, generic and agent-free (plan §1.3).
    - `IntegrationSource` and `InstallableResource` types, and the `integrationSources` request field next to the existing `integrations` data form. Both lists are validated together.
    - Resolution order in `runInitialization`: usage validation, manifest examination (a valid manifest returns `already-initialized` with no methodology read and no source called), the verified read of every resource, each source's `contribute` (an `RddFailure("operational")` it throws propagates unchanged, anything else is a programming error), then `validateIntegrations`, planning and apply.
    - `integrationPaths` attribution on `initialized`, `failed` and `interrupted` results (`{}` without integrations). `previewed` and `refused` already carry attribution.
    - Read-only `readProjectManifest(root)` (absent, valid, or the existing invalid-manifest failure).
    - No change to `plan.ts` classification or listings beyond what the plan states. The Core guard's export list is updated.
    - Demo: a Core-local test source contributes the fixture distribution's `skill` resources, and an initialization behaves exactly like core resources, appears in the manifest under its id, and is attributed in every result.
  - **Dependencies:** None
  - **Requirements:** FR-001 (Core side: any conforming contribution works unchanged), FR-003 (runtime collisions as programming errors), FR-011 (examination order only), FR-014 (classification, preserved directories and listings for integration directories), FR-015 (manifest recording), FR-016 (safety model for integration entries), FR-018 (`readProjectManifest` only). Core parts of AC-001, AC-007 (order), AC-010, AC-011, AC-012. NFR-3, NFR-5.
  - **Data & Classifications:** Manifest `integrations` entries (id, path, kind, size, SHA-256) and test-source files in temporary directories. No personal data, no credentials. No project-defined classification applies (plan §5).
  - **Cross-Cutting:** Knowledge integrity (additive, exclusive creation, no overwrite); filesystem truth; shared Core; local-first; version control independence. The Core guard keeps forbidding child processes, `process.env`, `process.stdin` and `Date` in initialization sources. Non-applicable: agent code, CLI, signals, process execution.
  - [x] **1.1 Types, request validation and source resolution order,** with `initialization-integrations.test.ts`.
  - [x] **1.2 Attribution in results and manifest recording.**
  - [x] **1.3 `readProjectManifest`,** with `project-manifest-read.test.ts`, and the Core guard export update.
  - [x] **1.4 Extend the existing fault and commit matrices** (`initialization-faults.test.ts`, `initialization-commit.test.ts`) to run again with a Core-local test source: injected errors and interruption at every step, collisions, parent swaps, overlapping pairs, the commit point, ownership.
  - **Verify (after full parent slice):** Standard gate for `packages/core`, `packages/agents`, `apps/cli`, `apps/studio`, `tools/methodology`. New or extended tests: `packages/core/test/initialization-integrations.test.ts` (new), `project-manifest-read.test.ts` (new), `initialization-faults.test.ts` and `initialization-commit.test.ts` (extended), `boundary.test.ts` (export list). Every Story 003 test passes unchanged. Scenarios: None. Rationale: a Core primitive with no user-facing surface; the scenarios need the command (slice 2).
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice has no user-facing surface.

- [x] **2. Initialize with Claude Code (`rdd init --agent claude-code`)**
  - **Scope:** The install path, end to end.
    - `packages/agents`: the Agent Adapter Contract, `describeInvocation`, the frozen registry (`claude-code` only), the optional `adapters` test seam, `agentIntegrationSources`, the Claude Code adapter (identity, the contribution derived from Core's `skill` list with the off-layout failure, the `CLAUDE.md` pointer `@AGENTS.md` + LF with kind `template`, the invocation description and `refusePrompt` per D-4) and a test-only adapter (plan §1.2, §1.4).
    - Agents guard, part 1: shipped registry exactly `claude-code`, no `test/` import, runtime dependencies only `@rdd-toolkit/*`, no filesystem writes, no network or version-control imports (plan §1.8).
    - `tools/methodology` boundary guard: the narrow D-3 exception for exactly the two declarations in `packages/agents/src/claude-code.ts`, asserted present.
    - CLI: `--agent <ids>` with `parseAgentSelection`, wiring to `agentIntegrationSources`, ` (<id>)` attribution in preview, created, unchanged, conflict, failure and interruption output, the summary forms, the FR-011 refusal for real and `--dry-run`, and the `init --help` text. The CLI boundary guard allows importing Agents only through its entry point. `init` runs no process and reads no `PATH`.
    - Test infrastructure: the `init-paused` fixture CLI extended with `--agent`, the test-only `fs-trace` preload, and `apps/cli/test/agent-scenarios.test.ts` (new) holding SC-001, SC-003 and SC-004.
    - Demo: `rdd init --agent claude-code` on an empty folder, on a machine without Claude Code, creates the core resources, the twelve `.claude/skills/rdd-*/SKILL.md` files (methodology 2.0.0) and `CLAUDE.md`, recorded in the manifest. A rerun and a differing `CLAUDE.md` behave as specified.
  - **Dependencies:** 1
  - **Requirements:** FR-001, FR-002, FR-003, FR-008, FR-009 (init side), FR-010, FR-011, FR-012, FR-013, FR-014, FR-015, FR-016 (process level), FR-017, FR-020 (the refusal rule as adapter data), FR-025 (`init --help`). AC-001 (contract, registry and conformance), AC-004, AC-005 (init side), AC-006, AC-007, AC-008, AC-009, AC-010, AC-011, AC-012, AC-013, AC-016 (adapter table), AC-021 (`init` help). Contributes to AC-018 (init never opens a canary). NFR-2, NFR-3, NFR-4, NFR-5, NFR-6, NFR-9 (init runs), BR-1, BR-2, BR-4, BR-10.
  - **Data & Classifications:** Writes the integration's skill files and `CLAUDE.md` into the user's project and records them in the manifest. The agent's version and availability are neither read nor stored. No personal data or credentials. No project-defined classification applies.
  - **Cross-Cutting:** Methodology authority (skills are byte-identical, derived by kind, never by name); knowledge integrity (a user's existing `.claude/` content and an identical `CLAUDE.md` are preserved, any other conflict refuses everything); agent independence (contract plus registry, the test-only adapter proves reuse); no process execution or `PATH` access in `init` (FR-009, FR-023); Story 003 output is byte-identical without `--agent`; version control independence. Non-applicable: detection and agent start (slices 3 to 5).
  - [x] **2.1 Contract, registry, `describeInvocation`, `agentIntegrationSources`, the test-only adapter and the conformance suite** (`contract-conformance.test.ts`), with Agents guard part 1.
  - [x] **2.2 Claude Code adapter:** contribution, pointer, invocation description, `refusePrompt` (`claude-code.test.ts`), and the D-3 exception in `tools/methodology/test/boundary.test.ts`.
  - [x] **2.3 CLI `--agent`:** `agent-selection.ts` with its tests, `init` wiring, attribution and summary output, FR-011 refusal, `init --help`, CLI guard import rule.
  - [x] **2.4 Process-level tests and fixtures:** `fs-trace` preload, `init-paused --agent`, `init-process.test.ts` extended (interruption at integration steps, 30 two-process pairs, path with spaces and non-ASCII), `side-effects.test.ts` extended, `agent-scenarios.test.ts` with SC-001, SC-003, SC-004.
  - **Verify (after full parent slice):** Standard gate for `packages/core`, `packages/agents`, `apps/cli`, `tools/methodology`. Tests:
    - Agents: `contract-conformance.test.ts`, `claude-code.test.ts` (new), `boundary.test.ts` (new, part 1).
    - CLI: `agent-selection.test.ts` (new), `init.test.ts`, `init-output.test.ts`, `help.test.ts`, `init-process.test.ts`, `side-effects.test.ts`, `boundary.test.ts` (extended), `agent-scenarios.test.ts` (new).
    - Guards: `tools/methodology/test/boundary.test.ts` (the D-3 exception).
    - Every Story 003 golden passes unchanged without `--agent` (AC-004).
    - Scenarios unlocked: SC-001, SC-003, SC-004 (SIGINT and SIGTERM variants).
  - **Show-Runners (after tests pass):** None. No profile is configured, so none applies; the terminal output contract is fixed by plan §4.

- [x] **3. Detect available agents (`rdd agents`)**
  - **Scope:** The first of the two process-executing operations, end to end.
    - `packages/agents`: `src/process.ts` with `findExecutable` (absolute `PATH` entries only, regular executable, links allowed, first match) and `runVersionQuery` (no shell, no `env` option, no input, 4096-byte stdout cap, own process group, `SIGTERM` at the limit then `SIGKILL` after the grace period, `SIGKILL` on abort and on process exit); `src/detection.ts` with `detectAgents` and `detectAgent`, the seams (`adapters`, `searchPath`, `timeLimitMs`, `graceMs`, `signal`), the result table of plan §1.5 and the version-text sanitation (first line, control characters removed, 120 characters).
    - Agents guard, part 2: `node:child_process` only in `src/process.ts`, one `spawn` (the version query) at this slice, no `exec*`, `fork`, `spawnSync`, `shell:` or `env:`, only the query's stdout is piped, no credential or configuration names (plan §1.8).
    - CLI: `createAgentsCommand({ detect? })` (no arguments, `handlesInterruption: true`, `CommandInterrupted` on abort), deterministic padded output, `agents --help`, the `agents` line in global help, registration in `builtInCommands`, the CLI guard "ships exactly `agents`, `init`". The test-only adapter takes part through the `adapters` seam.
    - Demo: `rdd agents` prints `claude-code  Claude Code  available    <version line>` with a mock `claude`, `not found` without one, `not usable  <reason>` for a failing or hanging one, and creates nothing.
  - **Dependencies:** 2
  - **Requirements:** FR-004, FR-005, FR-006, FR-007, FR-019 (the detection part: bounded, ended at the limit and on interruption, nothing left running), FR-022 (detection never reads agent configuration or credentials), FR-023 (the query is one of the two operations), FR-025 (`agents --help` and global help). AC-001 (complete: the test-only adapter in `rdd agents`), AC-002, AC-003, AC-015 (the detection cases), AC-018 (detection never opens a canary), AC-019 (guard part and the tripwire matrix for `init`, help, version and usage errors versus `agents`), AC-021 (`agents` and global help so far). NFR-1, NFR-2, NFR-3, NFR-4, NFR-5, BR-3, BR-6, BR-9.
  - **Data & Classifications:** Reads the search-path entries and one version line (at most 4096 bytes, shown on the terminal only). Writes nothing. The version text is external output, outside the Toolkit's guarantees (C-10). No project-defined classification applies.
  - **Cross-Cutting:** Agent independence and the process-execution boundary (one designated module, FR-023); shared Core and Agents (the CLI only presents, NFR-5); local-first (no network of the Toolkit's own); privacy (no path or executable location in output); `PATH` is the only environment variable read. Non-applicable: installation, agent start and signal relay to an agent (slices 4 and 5).
  - [x] **3.1 `process.ts`:** `findExecutable` and `runVersionQuery`, with the timeout, output cap and group-kill behavior.
  - [x] **3.2 `detection.ts`** with `detection.test.ts` and Agents guard part 2.
  - [x] **3.3 `rdd agents` command, output, help and registration,** with `agents-command.test.ts`, `help.test.ts` and the CLI guard update.
  - [x] **3.4 Process-level tests** in `agent-process.test.ts` (new): the tripwire matrix for `agents`, interruption of `rdd agents` while the query ignores SIGTERM, the canary scan and `fs-trace` for detection; `side-effects.test.ts` extended.
  - **Verify (after full parent slice):** Standard gate for `packages/agents`, `apps/cli`, `tools/methodology` (and `packages/core`, unchanged but a dependency). Tests: `packages/agents/test/detection.test.ts` (new) and `boundary.test.ts` (extended); `apps/cli/test/agents-command.test.ts` (new), `agent-process.test.ts` (new), `help.test.ts`, `side-effects.test.ts`, `boundary.test.ts`. Scenarios: None unlocked. Rationale: SC-002 and SC-005 need `rdd agent` (slice 4); SC-002 step 1 is covered here by `agents-command` and `agent-process` at the same observable level.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the output contract is fixed by plan §4.

- [x] **4. Start Claude Code in a project (`rdd agent`)**
  - **Scope:** The second process-executing operation, end to end, without the signal relay.
    - `packages/agents`: `startAgentProcess` in `process.ts` (no shell, no `detached`, no `env` option, `stdio: "inherit"`, `cwd` the project root, `argv0` the adapter's executable, exactly one child) and `session.ts` with `startAgentSession`: adapter, empty-prompt and refused-prompt checks (usage), project and integration checks through `readProjectManifest`, availability through `detectAgent`, the start with `describeInvocation`, and the `ended` result with `exitCode` or `signal`; `spawn` errors become `cannot start <Display name>: <code>`.
    - Agents guard, part 3: exactly two `spawn` calls, `"inherit"` for the agent start, no stream of the agent read, no permission, model, settings or sandbox flags and no credential names.
    - CLI: `createAgentCommand({ start? })` with the required `id`, `--prompt <text>`, the result mapping of plan §1.7 (usage 2, operational 1, exit 0), the dash-leading `--prompt=<text>` rule left unchanged, the `agent` line in global help, `agent --help` (the signal and exit-130 statements are finished in slice 5), the CLI guard "ships exactly `agent`, `agents`, `init`".
    - Demo: `rdd agent claude-code --prompt "/rdd-specify Add a login page"` in an initialized project starts the mock agent in the root with one argument after `--`, prints nothing of its own, and returns its exit status; every refusal starts nothing.
  - **Dependencies:** 3 (detection) and, transitively, 1 and 2
  - **Requirements:** FR-017 (consumed by the start), FR-018, FR-019 (one child, no early end on a normal exit), FR-020, FR-021, FR-022, FR-023, FR-025 (`agent` help and global help so far). AC-005 (complete: the tripwire is run by `agents` and `agent`), AC-014, AC-016 (complete: process-level and guard), AC-017, AC-018 (complete), AC-019 (complete), AC-021 (so far). NFR-2, NFR-4, NFR-5, NFR-7, BR-3, BR-5, BR-8.
  - **Data & Classifications:** Reads the project manifest (read-only, at most 1 MiB, no installed file checked) and starts the agent with the caller's environment unread. Writes nothing. The agent's own streams are external output (C-10). No project-defined classification applies.
  - **Cross-Cutting:** Agent independence and credentials (no credential read, written or passed beyond the inherited environment; no permission, model or sandbox flag; never answers or pre-answers a prompt, FR-022); process-execution boundary; project isolation (the agent's `cwd` is the root, the Toolkit writes nothing); BR-5 (no agent management; the D-4 refusal protects against subcommand dispatch); shared Core and Agents. Non-applicable: signal relay, `C-11`, `relaysSignals` (slice 5).
  - [x] **4.1 `startAgentProcess` and `session.ts`** (checks, start, ending), with `session.test.ts` for the refusal order and messages, `describeInvocation` arguments reaching `spawn`, endings and `spawn` errors.
  - [x] **4.2 Agents guard part 3.**
  - [x] **4.3 `rdd agent` command, result mapping, help and registration,** with `agent-command.test.ts`, `help.test.ts` and the CLI guard update.
  - [x] **4.4 Process-level tests:** `agent-process.test.ts` extended (cwd, argv, environment and streams with and without a prompt, exit N and signal endings, every AC-016 prompt in `--prompt=<text>` form arriving as one unchanged argument and no `pwned` file, empty captured output, the tripwire matrix completed, the canary scan and `fs-trace` for the start), `side-effects.test.ts` extended, and SC-002 and SC-005 in `agent-scenarios.test.ts`.
  - **Verify (after full parent slice):** Standard gate for `packages/agents`, `apps/cli`, `tools/methodology` (and `packages/core`, unchanged but a dependency). Tests: `packages/agents/test/session.test.ts` (new), `boundary.test.ts` (extended); `apps/cli/test/agent-command.test.ts` (new), `agent-process.test.ts`, `agent-scenarios.test.ts`, `help.test.ts`, `side-effects.test.ts`, `boundary.test.ts`. Scenarios unlocked: SC-002, SC-005.
  - **Show-Runners (after tests pass):** None. No profile is configured, so none applies; the output and exit-code contract is fixed by plan §1.7 and §4.

- [x] **5. Interrupting a running agent and its detection truthfully**
  - **Scope:** The signal policy and the CLI relay mode.
    - `packages/agents`: the signal policy of plan §1.6 step 5 in `session.ts`, with the `signals` and `controllingTerminal` seams and `hasControllingTerminal()` (`/dev/tty` opened `O_RDONLY | O_NOCTTY`, closed at once, nothing read): SIGTERM relayed once, SIGINT relayed once only without a controlling terminal, never an early exit, never `SIGKILL`; the C-11 handling (signals recorded from the start of the session, a recorded signal aborts detection and starts nothing, the pre-spawn check, a signal during `spawn` applied once the child exists); `interruptedBy` in the result.
    - CLI: `relaysSignals` on `CommandDefinition` (rejected together with `handlesInterruption`), `CommandContext.onSignal`, `CommandInterrupted.signal`, and the `runMain` wiring (persistent SIGINT and SIGTERM listeners for a relaying command, never `endAtOnce`, SIGTERM re-raised after stderr drains, otherwise 130). `rdd agent` is registered with `relaysSignals: true` and maps an interrupted ending to `CommandInterrupted`. Commands without the flag, and `init`'s cooperative mode, are unchanged.
    - `agent --help` states the signal behavior, the accepted residual paths R-a and R-b, and the exit codes 0, 1 and 130 (plan §4).
    - Demo: under a pseudo-terminal one typed interrupt reaches the mock agent once and `rdd` ends after it with 130; without a terminal SIGINT and SIGTERM sent to `rdd` alone reach it exactly once; an interrupt during detection starts nothing.
  - **Dependencies:** 4
  - **Requirements:** FR-019 (complete, with C-5, C-7 and C-11), FR-018 (the interrupted endings), FR-025 (`agent --help` complete), NFR-9. AC-015 (complete), AC-021 (complete), AC-014 (the interrupted endings). Records the accepted residual paths R-a and R-b as not asserted.
  - **Data & Classifications:** None. No data is read or written beyond slice 4; signals carry no data. No project-defined classification applies.
  - **Cross-Cutting:** Interruption safety (no child left behind by a handled path, nothing started after an interrupt, no interruption lost before the start); existing CLI contracts preserved (commands without the new flag behave as in Story 003); process-execution boundary unchanged (the only new filesystem access is the `/dev/tty` open, allowed in `process.ts` by the guard). Non-applicable: installation, detection output format, any change to the manifest.
  - [x] **5.1 CLI relay mode:** `relaysSignals`, `onSignal`, `CommandInterrupted.signal`, `runMain` wiring, with `registry.test.ts`, `run.test.ts` and `process.test.ts` extended.
  - [x] **5.2 Signal policy and C-11 in `session.ts`,** with the policy table (controlling terminal yes or no, SIGINT or SIGTERM) and the recorded-signal cases in `session.test.ts`.
  - [x] **5.3 `rdd agent` wiring and `agent --help` completion.**
  - [x] **5.4 Pseudo-terminal and no-terminal process tests** in `agent-process.test.ts` (handshake files, no sleeps, a pid check for remaining processes) and SC-006 in `agent-scenarios.test.ts`.
  - **Verify (after full parent slice):** Standard gate for `packages/agents`, `apps/cli`, `tools/methodology` (and `packages/core`, unchanged but a dependency). Tests: `packages/agents/test/session.test.ts` (extended); `apps/cli/test/registry.test.ts`, `run.test.ts`, `process.test.ts`, `agent-command.test.ts`, `agent-process.test.ts`, `agent-scenarios.test.ts`, `help.test.ts`, `boundary.test.ts`. Scenario unlocked: SC-006. Limits stated in the test report: no assertion for R-a, R-b, an uncatchable kill of the Toolkit or processes the agent starts.
  - **Show-Runners (after tests pass):** None. No profile is configured, and the behavior is terminal and process level.

- [x] **6. Story-level verification and acceptance evidence**
  - **Scope:** Verification that needs the whole feature.
    - Extend `apps/cli/test/install.test.ts` (packed chain installed offline: `rdd init --agent claude-code` gives a tree and bytes identical to the repository build; `rdd agents` with an empty mock `PATH` prints `not found`).
    - Confirm that the six scenarios pass together from executions of the final revision, and the discovery of every new test file in `TEST-STATUS.md`.
    - Coverage audit of FR-001 to FR-025, AC-001 to AC-022 and NFR-1 to NFR-9 against recorded evidence, and confirmation that AC-020 is satisfied by plan §0.
    - Record the "not asserted" limits and the evidence in `03-implementation-log.md`.
    - Real-agent checks R-1 to R-7 are **not run by this slice**. They are run, and recorded by hand in `tests/status/TEST-STATUS-by-hand.md`, only if the Product Owner explicitly requests them (R-4 and R-5 separately). Without a request, AC-022 is recorded as not run.
    - No product code changes are planned here. A defect found here returns to the slice that owns it, following the failure rules.
  - **Dependencies:** 1, 2, 3, 4, 5
  - **Requirements:** AC-001 to AC-021 (final confirmation), AC-020 (audit), AC-022 and NFR-8 (only on explicit request), NFR-1 (offline installed package), NFR-6 (macOS, Node 24, paths with spaces and non-ASCII), NFR-7 (no mock test cited as compatibility evidence).
  - **Data & Classifications:** Temporary directories, an isolated `HOME` with canary files, packed tarballs. A real-agent check, if requested, uses the real `HOME` and records only names and modification times of the agent's own files, never contents (plan §6.6). No project data otherwise.
  - **Cross-Cutting:** Local-first and distribution integrity (offline installed package); platform limits stated (macOS and Node 24 only); the 2-strike circuit breaker applies. Final packaging belongs to Story 008. Fundamental updates are made at `/rdd-reconcile` (plan §5). Non-applicable: Sandbox.
  - [x] **6.1 Installed-package scenario** in `install.test.ts`.
  - [x] **6.2 Full `npm run build`, `lint`, `typecheck` and `npm test`,** the discovery check and the coverage audit.
  - [x] **6.3 Implementation log with limits;** real-agent checks only on request.
  - **Verify (after full parent slice):** `npm run build`, `npm run typecheck`, `npm run lint` and the full `npm test` (all workspaces). Tests: the extended `apps/cli/test/install.test.ts`. Scenarios: all of SC-001 to SC-006 must show passing results in `TEST-STATUS.md` from executions of the final revision. An onion estimated over ten minutes requires Product Owner approval first (plan §6.5 estimates under ten minutes, with 20 to 40 seconds added by the signal and pair tests).
  - **Show-Runners (after tests pass):** None. No profile is configured, and the slice delivers verification only.

## Coverage

**Scenarios:** SC-001, SC-003, SC-004 → slice 2. SC-002, SC-005 → slice 4. SC-006 → slice 5. Slice 6 confirms all six together. Every scenario has one unlocking parent slice.

**Functional requirements** (delivered in; verified complete at):

| FR | Delivered in | Verified complete at |
|---|---|---|
| FR-001 | 1, 2 | 2 |
| FR-002 | 2 | 2 |
| FR-003 | 1, 2 | 2 |
| FR-004, FR-005, FR-006 | 3 | 3 |
| FR-007 | 3 | 3 |
| FR-008 | 2 | 2 |
| FR-009 | 2 | 2 (the `init` side; tripwire matrix at 4) |
| FR-010 | 1, 2 | 2 |
| FR-011 | 1, 2 | 2 |
| FR-012 | 2 | 2 (installed package at 6) |
| FR-013 | 2 | 2 (real behavior only by AC-022) |
| FR-014 | 1, 2 | 2 |
| FR-015 | 1, 2 | 2 |
| FR-016 | 1, 2 | 2 |
| FR-017 | 2 (data), 4 (use) | 2 |
| FR-018 | 1 (`readProjectManifest`), 4, 5 (interrupted endings) | 5 |
| FR-019 | 3 (detection), 4 (one child), 5 (signals) | 5 |
| FR-020 | 2 (adapter rule), 4 (`--prompt=`, delivery) | 4 |
| FR-021 | 4 | 4 |
| FR-022 | 2, 3, 4 | 4 |
| FR-023 | 3, 4 | 4 |
| FR-024 | Approved plan §0 (no slice work) | 6 (audit) |
| FR-025 | 2 (`init`), 3 (`agents`, global), 4 (`agent`, global), 5 (`agent` complete) | 5 |

**Acceptance criteria** (verified at):

| AC | Verified at |
|---|---|
| AC-001 | 1 (Core part), 2 (conformance, registry), 3 (test-only adapter in `rdd agents`); complete at 3 |
| AC-002, AC-003 | 3 |
| AC-004, AC-006, AC-007, AC-008, AC-009, AC-010, AC-011, AC-012, AC-013 | 2 (Core parts at 1; AC-008 also at 6) |
| AC-005 | 2 (`init` side), 3 (matrix for `agents`), 4 (matrix completed for `agent`) |
| AC-014, AC-017 | 4 (AC-014 interrupted endings at 5) |
| AC-015 | 3 (detection), 4 (one child), 5 (complete) |
| AC-016 | 2 (adapter table), 4 (complete) |
| AC-018, AC-019 | 2 (init), 3, 4 (complete) |
| AC-020 | Approved plan §0; audit at 6 |
| AC-021 | 2, 3, 4; complete at 5 |
| AC-022 | 6, only on explicit Product Owner request; otherwise recorded as not run |

**Non-functional requirements and business rules:** NFR-1 → 3, 6. NFR-2 → 2, 3. NFR-3 → 1, 2, 3. NFR-4 → 2, 3, 4. NFR-5 → 1 to 4. NFR-6 → 2, 6. NFR-7 → 2 to 6 (no mock test is cited as compatibility proof). NFR-8 → 6. NFR-9 → 2, 5. BR-1, BR-2, BR-4, BR-10 → 2. BR-3, BR-6, BR-9 → 3. BR-5, BR-8 → 4. BR-7 → guards in 2 to 4.

**Product obligations:** Product Methodology: none apply (re-checked against the approved plan). Show-Runners: none configured. Methodology 2.0.0 Bug Fix Lifecycle: no product impact (plan §5); no slice work. Issues: none registered; `Q-002` (Resolved) is reused through the listing rule in slices 1 and 2; no Known Behavior applies.

**Plan §6.3 test files** (placed in): `initialization-integrations`, `project-manifest-read`, extended fault and commit suites → 1. `contract-conformance`, `claude-code`, `agent-selection`, the D-3 guard, `init` goldens → 2. `detection`, `agents-command` → 3. `session`, `agent-command` → 4 and 5. `agent-process` → 3, 4, 5. `init-process` → 2. `side-effects` → 2, 3, 4. `help` → 2 to 5. `boundary` (Agents, CLI) → 2 to 4. `install` and `agent-scenarios` → 6 and 2, 4, 5. Plan §6.6 real-agent checks → slice 6, only on request.

# 004-agent-integrations — Implementation Log

Execution record for `03-tasks.md`. Each entry lists code checkpoints, the verification actually run through `npm test` (recorded in `tests/status/TEST-STATUS.md`), and the next action. Nothing is committed by this Story's implementation unless the Product Owner directs it.

## Slice 1. Integration sources in Core — completed 2026-12-06

**Code (all sub-slices):**
- `packages/core/src/initialization/types.ts`: `InstallableResource`, `IntegrationContribution`, `IntegrationSource`, `IntegrationPaths`; `InitializationRequest.integrationSources`; `integrationPaths` on `initialized`, `failed` and `interrupted`.
- `engine.ts`: identifiers validated across both lists in `validateRequest`; manifest examination first (a valid manifest returns `already-initialized` before any methodology read or source call); `readBundled` reads every kind only when a source is present; `resolveSources` gives each source its own copy of the bytes, lets an operational `RddFailure` propagate unchanged, turns any other `RddFailure` into a programming error and validates the contribution shape and content before planning; attribution maps for every written result.
- `manifest-examination.ts` (extracted from `engine.ts`, now returns the parsed manifest) and `project-manifest.ts` with the read-only `readProjectManifest(root)`; both exported through the Core index.
- No change to `plan.ts`: listings and classification for integration directories already behave as FR-014 requires.
- CLI test literals (`init-output.test.ts`, `init.test.ts`) gained `integrationPaths: {}`, as accepted in plan §1.3 ("apart from the empty map"). No CLI source changed.

**Tests added or extended:**
- New: `packages/core/test/initialization-integrations.test.ts` (16 tests), `project-manifest-read.test.ts` (6 tests).
- Extended: `initialization-faults.test.ts` and `initialization-commit.test.ts` now run every existing matrix twice, core only and with a Core-local source that installs the distributed `skill` resources (injected errors and interruption at every step, collisions, parent swaps, 200 overlapping pairs, the commit point, ownership). Helpers in `initialization-helpers.ts` (`skillSource`, `skillSourceTree`, `bundledAllResources`). `boundary.test.ts` gained the export-list and read-only-manifest guards. `initialization.test.ts` expects `integrationPaths: {}`.

**Verification (after the full parent slice):**
- `npm run build`, `npm run typecheck`, `npm run lint`: passed (a first lint run reported an unused import and a missing `cause`; both fixed before the gate).
- `npm test -- --workspace packages/core --workspace packages/agents --workspace apps/cli --workspace apps/studio --workspace tools/methodology`: 689 executed, 689 passed, 0 failed (recorded 2026-12-06 14:30–14:33, commit `256b034` plus working tree).
- Discovery check: the new test files appear in `TEST-STATUS.md`.
- Scenarios: none unlocked by this slice. Show-Runners: none configured.
- Iteration runs of Vitest directly in `packages/core` were used while developing (unrecorded, not evidence). Two assertion fixes were made before the gate (the `integrationPaths` field in one existing expectation; an explicit array check on contributions). No failed attempt occurred in a recorded gate run.

**Next action:** slice 2 (done below).

## Slice 2. Initialize with Claude Code (`rdd init --agent claude-code`) — completed 2026-12-06

**Code (all sub-slices):**
- `packages/agents/src`: `contract.ts` (`AgentAdapter`, `AgentInvocation`, `AgentContribution`, `describeInvocation`), `registry.ts` (frozen `AGENT_ADAPTERS` with `claude-code` only, `listAgentAdapters`, `findAgentAdapter`, `agentIntegrationSources`; the optional `adapters` argument is the test seam), `claude-code.ts` (contribution derived from Core's `skill` resources by layout, the pointer `CLAUDE.md` with the 11 approved bytes and kind `template`, the invocation description, the D-4 single-lowercase-word refusal), `index.ts`. `tsconfig.json` gained `types: ["node"]`.
- Plan deviation, no behavior change: `AgentInvocation` does not repeat the executable name (plan §1.2 listed it in both places); `describeInvocation` takes it from `adapter.executable`, so there is one source of truth.
- `packages/core/src/index.ts` re-exports `isIntegrationId`, `isValidLogicalPath` and `ResourceKind`, so Agents depends only on Core (plan §1.1).
- `apps/cli/src/commands`: `agent-selection.ts` (`parseAgentSelection`: empty value, empty element before any id is judged, unknown, duplicate), `init.ts` (`--agent <ids>`, usage errors before anything else, `integrationSources` through `agentIntegrationSources`, FR-011 refusal for an initialized project, `adapters` seam, help text), `init-output.ts` (` (<id>)` attribution in preview, refusal, created, unchanged, failure and interruption lists; `Dry run with integration …` and `Initialized with methodology … and integration …` summaries). Output without `--agent` is unchanged.
- `tools/methodology/test/boundary.test.ts`: the D-3 exception (exactly the two declarations in `packages/agents/src/claude-code.ts`, asserted present once each, plus a test that no other source names a development-copy file).
- Test infrastructure: `apps/cli/test/fixtures/fs-trace.mjs` (preload recording every filesystem path), `mockExecutable` and `fsTracePath` in `process-helpers.ts`, `startPausedInit` accepting extra arguments (so `init-paused --agent claude-code` works).

**Tests added or extended:**
- Agents (new): `contract-conformance.test.ts` (shipped registry, seam, conformance of `claude-code`, a test-only adapter and a second one, in `test-adapter.ts`), `claude-code.test.ts`, `boundary.test.ts` (guard part 1).
- CLI (new): `agent-selection.test.ts`, `agent-scenarios.test.ts` (SC-001, SC-003, SC-004 with SIGINT and SIGTERM). Extended: `init.test.ts` (help golden, `--agent` cases, FR-011, invalid selections run nothing), `init-output.test.ts` (attribution goldens), `init-process.test.ts` (path with spaces and non-ASCII, canary and fs-trace, interruption at integration steps for both signals, 30 two-process pairs), `side-effects.test.ts`, `boundary.test.ts` (Agents imported only through its entry point).
- SC-003 uses a user `.claude` with 3,000 user skill directories; the fs-trace shows no path below `.claude/` other than planned paths and the names-only listings of the existing directories, each listed at most twice.

**Verification (after the full parent slice):**
- `npm run build`, `npm run typecheck`, `npm run lint`: passed (a first lint run flagged missing Node globals in `fs-trace.mjs`, fixed before the gate; a first scenario run failed because the preload tried to assign `fs.promises`, a getter, fixed before the gate; neither was a recorded gate run).
- `npm test -- --workspace packages/core --workspace packages/agents --workspace apps/cli --workspace apps/studio --workspace tools/methodology`: 765 executed, 765 passed, 0 failed.
- Scenarios unlocked and passing: SC-001, SC-003, SC-004. Show-Runners: none configured.
- Not asserted here: nothing in this slice runs a process, so the tripwire matrix for `agents` and `agent` comes in slices 3 and 4.

**Next action:** slice 3 (done below).

## Slice 3. Detect available agents (`rdd agents`) — completed 2026-12-06

**Code (all sub-slices):**
- `packages/agents/src/process.ts` (the only module that executes a process or reads the filesystem): `findExecutable` (absolute `PATH` entries only, regular executable, links allowed, first match) and `runVersionQuery` (`spawn(path, ["--version"], { stdio: ["ignore","pipe","ignore"], detached: true })`, no shell, no `env` option, own process group, `SIGTERM` at the limit then `SIGKILL` after the grace period, `SIGKILL` at once on abort and on process exit, resolves only after the query has ended).
- `detection.ts`: `detectAgent`, `detectAgents` (returns `{ results, interrupted }`), the states of plan §1.5 with their fixed reasons, `versionText` (first line, C0/DEL/C1 removed, trimmed, 120 characters); the `executable` path is carried in the `available` result only so `rdd agent` can start the same file, and the CLI never prints it.
- Implementation notes, no change of behavior: (1) output beyond 4096 bytes is read and discarded rather than the stream being destroyed, so a query that writes more than the cap is not killed by SIGPIPE and still reports `available`; storage stays at 4096 bytes and the time limit bounds the reading; (2) `spawn` can throw synchronously (for example `ENOEXEC`), so it is wrapped and reported as "could not be started".
- CLI: `commands/agents.ts` (`createAgentsCommand({ detect, adapters })`, `handlesInterruption: true`, `CommandInterrupted("agent detection was interrupted")`, output with columns padded to the longest id and name and a fixed 11-character state column), registered in `builtInCommands`; global help lists it.

**Tests added or extended:**
- Agents: `detection.test.ts` (23 tests: every lookup and result case with mock executables, timeouts with SIGTERM ignored, abort, no caching, canary environment and files, test-only adapter), `mocks.ts`; `boundary.test.ts` extended (spawn only in `process.ts` and exactly once at this point, no `exec*`/`fork`/`shell:`/`env:`, the only `"pipe"` is the query's stdout, filesystem names limited to `access`, `constants`, `stat`).
- CLI: `agents-command.test.ts` (goldens for every state, the test-only adapter, usage errors, interruption, help), `agent-process.test.ts` (the tripwire matrix: `--help`, `--version`, usage errors, every `init` form and refusal never run `claude`, `agents` runs it with `--version` only; canary scan and fs-trace for detection; SIGINT and SIGTERM during a query that ignores SIGTERM end it and follow the CLI contract), `side-effects.test.ts` extended, `boundary.test.ts` (ships exactly `agents` and `init`), `init.test.ts` and `process.test.ts` goldens updated for the wider command column.

**Verification (after the full parent slice):**
- `npm run build`, `npm run typecheck`, `npm run lint`: passed (one lint error, a `let` that is never reassigned, fixed before the gate).
- `npm test -- --workspace packages/core --workspace packages/agents --workspace apps/cli --workspace apps/studio --workspace tools/methodology`: 809 executed, 808 passed, 1 failed. The failure was a Story 003 expectation in `apps/cli/test/process.test.ts` that pinned the old width of the global-help command column (`init  Initialize…`); the new `agents` command widens the column. Diagnosis: expected consequence of the approved change, not a defect. The expectation was updated, and `npm test -- --workspace apps/cli` was rerun once: 266 executed, 266 passed. The other workspaces passed in the first run and were not affected by the test-only edit. One failed recorded attempt, so no circuit breaker.
- Scenarios: none unlocked (plan: SC-002 and SC-005 need `rdd agent`). Show-Runners: none configured.

**Next action:** slice 4 (done below).

## Slice 4. Start Claude Code in a project (`rdd agent`) — completed 2026-12-06

**Code (all sub-slices):**
- `packages/agents/src/process.ts`: `startAgentProcess` (the second and last `spawn`: no shell, no `detached`, no `env` option, `stdio: "inherit"`, `cwd` the project root, `argv0` the adapter's executable, one child; returns `{ send(signal), result }` so slice 5 can relay a signal without changing the start). `session.ts`: `startAgentSession` checks the id, the empty and refused prompt (usage, before any filesystem access), then the project and its manifest through `readProjectManifest`, the integration and the availability through `detectAgent`, and only then starts; results `usage`, `refused`, `failed` and `ended` (with `displayName`, `exitCode`, `signal`).
- `apps/cli/src/commands/agent.ts`: `createAgentCommand({ start, adapters })` with the required `id`, `--prompt <text>`, the result mapping of plan §1.7 (usage 2; refusal and start failure 1; exit N and signal endings 1 with the stated cause; exit 0 prints nothing), registered in `builtInCommands`. No signal relay yet (slice 5): `rdd agent` is not registered as handling interruption until then.
- The dash-leading rule is unchanged: such a prompt is written `--prompt=<text>`, and `--prompt -p` stays `option "--prompt" requires a value`.

**Tests added or extended:**
- Agents: `session.test.ts` (refusal order and messages, the pointer file not required, hostile prompts arriving as one argument after `--`, the test-only adapter through the seam, exit and signal endings, spawn failures), `boundary.test.ts` (exactly two `spawn` calls; the agent start's call has no `detached`, `shell` or `env`; `stdio: "inherit"` once; the only `"pipe"` is the query's stdout), `mocks.ts` (a recording Node mock agent).
- CLI: `agent-command.test.ts` (result mapping, what the session receives, usage errors that run nothing, help), `agent-process.test.ts` extended (cwd, argv, environment and streams with and without a prompt, stdin passthrough, exit N and ending by a signal, hostile prompts in `--prompt=<text>` form with no `pwned` file, single-word refusals not repeating the prompt, every refusal starting nothing, canary and fs-trace for the start), `agent-scenarios.test.ts` (SC-002 and SC-005), `side-effects.test.ts` and `boundary.test.ts` (ships exactly `agent`, `agents`, `init`), `process-helpers.ts` (`execWithInput`, `agentExecutable`, `agentRecords`).
- The `agent` help carries the credentials, permissions and prompt statements; its signal and exit-130 statements, and the golden for the whole text, are completed in slice 5.

**Verification (after the full parent slice):**
- `npm run build`, `npm run typecheck`, `npm run lint`: passed.
- `npm test -- --workspace packages/core --workspace packages/agents --workspace apps/cli --workspace apps/studio --workspace tools/methodology`: 841 executed, 841 passed, 0 failed.
- Scenarios unlocked and passing: SC-002, SC-005. The tripwire matrix is complete: `--help`, `--version`, usage errors, every `init` form and refusal, and the refusals of `rdd agent` run nothing; `agents` and a successful `agent` run only `--version` before the start. Show-Runners: none configured.

**Next action:** slice 5 (done below).

## Slice 5. Interrupting a running agent and its detection truthfully — completed 2026-12-06

**Code (all sub-slices):**
- `packages/agents`: `session.ts` implements the signal policy of plan §1.6. From the moment the id and prompt checks pass, every SIGINT and SIGTERM is recorded; one that arrives before the agent starts (manifest read, detection, the last check) ends any version query, starts nothing and returns `{ status: "interrupted", signal }`; once the agent runs, SIGTERM is relayed once, SIGINT once only without a controlling terminal, each signal evaluated on its own, and the session waits for the agent and never forces it. `ended` carries `interruptedBy`. `process.ts` gained `hasControllingTerminal` (`/dev/tty` opened `O_RDONLY | O_NOCTTY` and closed at once). Seams: `signals`, `controllingTerminal`, and two `hooks` that mark the last check and the start. Because `spawn` is synchronous, a signal arriving while the start is in progress is handled once the child exists, which the policy then applies; no window loses it.
- `apps/cli`: `relaysSignals` on `CommandDefinition` (rejected with `handlesInterruption`), `CommandContext.onSignal`, `CommandInterrupted.signal`, `RunDependencies.onRelaying` and `onInterruptedBy`, and the `runMain` wiring (persistent SIGINT and SIGTERM listeners for a relaying command, never `endAtOnce`; SIGTERM is re-raised after stderr drains when the command names it). `rdd agent` is registered with `relaysSignals: true` and maps interrupted endings to `CommandInterrupted` (exit 130, or termination by SIGTERM); an agent that exits 0 after an interrupt gives exit 0. `agent --help` now states the interruption behavior, the two accepted residual paths and the exit codes.
- `session.ts` holds the started agent in an object, not a `let`, to satisfy the lint rule; behavior unchanged.

**Tests added or extended:**
- Agents: `session.test.ts` (the policy table for terminal yes or no and SIGINT or SIGTERM, per-signal evaluation, no forced end, `interruptedBy`, and C-11: a signal during the manifest read, during detection with the query ended, at the last check and while the start is in progress), `boundary.test.ts` (`/dev/tty` opened only to read and only in `process.ts`; the session has no `SIGKILL`, `SIGSTOP`, `.kill(` or `process.kill`), `mocks.ts` (a mock agent that counts signals).
- CLI: `registry.test.ts`, `run.test.ts` (the relay contract), `process.test.ts` with a `relay` fixture command (every signal handed to the command, no early end even on a second signal, SIGTERM re-raised after the report, an outcome of its own after a signal), `agent-command.test.ts` (interrupted mappings, signals reaching the session, help), `agent-scenarios.test.ts` with SC-006 (pseudo-terminal through `/usr/bin/script -q /dev/null` fed from a FIFO, and no terminal through a detached process), `process-helpers.ts` (`runUnderPty`, `signalAgentExecutable`, `alive`, `waitForFile`).
- SC-006 passed on three consecutive full runs of the scenario file before the gate.
- Not asserted, as planned: the residual paths R-a and R-b, an uncatchable kill of the Toolkit, and processes the agent starts.

**Verification (after the full parent slice):**
- `npm run build`, `npm run typecheck`, `npm run lint`: passed (one `prefer-const` error fixed before the gate; a first SC-006 run hung because the pty helper waited on a pipeline that ended only when its FIFO closed, fixed in the helper before the gate; neither was a recorded gate run).
- `npm test -- --workspace packages/core --workspace packages/agents --workspace apps/cli --workspace apps/studio --workspace tools/methodology`: 874 executed, 874 passed, 0 failed.
- Scenario unlocked and passing: SC-006. Show-Runners: none configured.

**Next action:** slice 6 (done below).

## Slice 6. Story-level verification and acceptance evidence — completed 2026-12-06

**Code:** none in the product. `apps/cli/test/install.test.ts` gained two tests: the packed chain installed offline into an isolated prefix runs `init --agent claude-code` with a search path that holds no `claude`, and the resulting tree, bytes and manifest equal those of the repository build; `rdd agents` through the installed executable prints `not found`, the installed help lists `agent` and `agents`, and `rdd agent claude-code` refuses with `Claude Code is not available: not found on the search path`.

**Verification (after the full parent slice):**
- `npm run build`, `npm run typecheck`, `npm run lint`: passed.
- Full `npm test` (all workspaces): 1,123 executed, 1,122 passed, 1 failed. The failure was the `tools/methodology` heuristic guard (AC-005 of Story 002): the new install test both computes the repository root and named the skills folder in a literal. Diagnosis: the guard did its job; the literal was not needed. The literal was removed (the test now checks `CLAUDE.md`, `.claude/` and the manifest), and `npm test -- --workspace tools/methodology --workspace apps/cli` was rerun once: 524 executed, 524 passed. One failed recorded attempt, so no circuit breaker. The other workspaces (agents 86, core 265, methodology 190, schemas 26, reporter 30, studio, sandbox) ran in the full run and none of their files changed afterwards.
- `TEST-STATUS.md` holds passing records for SC-001 to SC-006 from the final revision (SC-004 and SC-006 with their variants) and for every new test file. The three older `failed` records belong to tests that no longer exist (renamed in earlier Stories) and are unrelated.
- Discovery check: every new test file appears in `TEST-STATUS.md` (conformance 19, claude-code 12, detection 23, session 18, Agents guard 14, Core integrations 16, manifest reading 6, selection 6, `agents` 13, `agent` 20, process 11, scenarios 12, install 9).

**Coverage audit (requirement → evidence in `TEST-STATUS.md`, by slice):**
- FR-001 to FR-003, AC-001: Core `initialization-integrations`, Agents `contract-conformance` (shipped adapter, a test-only adapter and a second one), `init.test.ts` and `agents-command.test.ts` (test-only adapter through the seam).
- FR-004 to FR-007, AC-002, AC-003: `detection.test.ts`, `agents-command.test.ts`, `agent-process.test.ts`.
- FR-008 to FR-011, AC-004 to AC-007: `agent-selection.test.ts`, `init.test.ts`, `init-output.test.ts`, SC-001, SC-005, the tripwire matrix.
- FR-012 to FR-016, AC-008 to AC-012: `claude-code.test.ts`, Core integration and fault suites (both modes), SC-001, SC-003, SC-004, `init-process.test.ts`, `install.test.ts`.
- FR-017, AC-013: `claude-code.test.ts`, conformance.
- FR-018 to FR-021, AC-014 to AC-017: `session.test.ts`, `agent-command.test.ts`, `agent-process.test.ts`, SC-002, SC-005, SC-006, Agents guard.
- FR-022, FR-023, AC-018, AC-019: canary and fs-trace tests in `agent-process.test.ts` and `init-process.test.ts`, `side-effects.test.ts`, the Agents, CLI and Core guards, the tripwire matrix.
- FR-024, AC-020: plan §0 (approved), no code. FR-025, AC-021: help goldens in `init.test.ts`, `agents-command.test.ts`, `agent-command.test.ts`, `process.test.ts`.
- NFR-1 to NFR-7, NFR-9: the same evidence; NFR-6 by the paths with spaces and non-ASCII characters in SC-002 and `init-process.test.ts`. NFR-8 and AC-022: see below.

**Not run (by design):**
- Real-agent checks R-1 to R-7 (plan §6.6) and therefore AC-022. They run only on the Product Owner's explicit request, and R-4 and R-5 call a model and need separate approval. Nothing in `tests/status/TEST-STATUS-by-hand.md` was changed. No claim of Claude Code compatibility is made beyond plan §0: every test above uses mocks, and none is evidence that the real agent discovers the Skills, loads `AGENTS.md` through the pointer, accepts the prompt or behaves under interrupt as the mocks do (NFR-7).
- Limits stated in the tests and the help: the residual signal paths R-a (SIGINT sent to the Toolkit alone while it has a controlling terminal reaches the agent 0 times) and R-b (a signal sent to the whole process group reaches it twice) are accepted and not asserted; an uncatchable kill of the Toolkit and processes the agent starts are not protected; macOS and Node 24 are the only verified platform; the pseudo-terminal tests depend on `/usr/bin/script` and `mkfifo`.

**Implementation notes for reconcile (Fundamental updates listed in plan §5 still to be made by `/rdd-reconcile`):** the plan deviations recorded in the slice entries above (the executable name lives only on the adapter; output beyond 4096 bytes is drained rather than the stream being destroyed; Core re-exports three names for Agents; `session` test hooks), the new test infrastructure (fs-trace preload, pseudo-terminal runner, mock agents), and the guard changes (D-3 exception, Agents guard, CLI guard).

## Real-agent verification (plan §6.6), 2026-12-06

On the Product Owner's explicit requests, recorded by hand in `tests/status/TEST-STATUS-by-hand.md` (section "Story 004, real-agent verification"), against the real Claude Code (2.1.97, then 2.1.337 after its own update):
- **R-1, R-2, R-3, R-5, R-6, R-7: passed.** `rdd agents` reports the real version; the installed tree, pointer and manifest match AC-008 and D-1; the twelve skills appear in autocomplete (R-3, by the Product Owner, 2.1.97); `/rdd-register-story` ran as the installed skill (R-5); interrupt behavior matches AC-015 as far as observed (R-6, by the Product Owner, 2.1.337); no Toolkit file contains a credential or machine data (four scans).
- **R-4: failed to confirm.** Asked, without tools, for the first heading of the instructions loaded from `AGENTS.md`, the agent (2.1.337) answered that no `AGENTS.md` is in its context and that only the user-level `CLAUDE.md` is loaded. This contradicts the memory listing seen in R-3 on 2.1.97, where `AGENTS.md` appeared as `@`-imported. Cause not established; one run only.
- **AC-022 is not satisfied in full**: every item is verified except that `AGENTS.md` is in Claude Code's instructions, which is contradicted and returns to the Product Owner (FR-024: a finding that contradicts a specification assumption). Nothing in the product, plan or specification was changed because of it. Reconcile has not started.

### R-4 controlled canary experiment, 2026-12-06 (Claude Code 2.1.337)

Two model calls, authorized by the Product Owner. A random identifier was temporarily appended to the isolated project's `AGENTS.md` and a fresh session was asked for it, once through the Toolkit and once with `claude -- <prompt>` directly, in the same directory, with the same executable, model and settings. **Neither session returned the identifier**; both said that only the user-level `~/.claude/CLAUDE.md` was loaded, and the first added that no project-level `CLAUDE.md` was loaded. No tool was used. `AGENTS.md` was restored byte for byte (SHA-256 equal to the manifest), and the manifest, product, plan and specification were untouched.

What it supports: a Toolkit launch defect is **not supported** (the outcome is identical without the Toolkit); the cause lies in native Claude Code behavior or the environment (trust state, location, settings or a change in 2.1.337), **not established**. The premise of decision D-1 did not hold in this run. AC-022's `AGENTS.md` item stays open and returns to the Product Owner. Proposed smallest next step, a no-model-call control in a home-based copy of the project with `/context`, then at most one more model call. Details in `tests/status/TEST-STATUS-by-hand.md`.

### R-4 location and trust investigation, 2026-12-06 (prepared, no model call)

The Product Owner accepted the canary results and authorized a location and trust investigation without more model calls. A control project was created at `~/rdd-r4-control` by `cp -Rp` of the isolated temporary project (identical by `diff -r`; manifest, `AGENTS.md`, the pointer and all 16 resources verified byte for byte; neither `AGENTS.md` nor `CLAUDE.md` modified; no agent configuration, permission, credential or trust state read or changed). The Product Owner's interactive sessions in it (trust dialog, `/memory`, `/context`) are not yet run. Location, trust state and import behavior are kept as three separate potential causes, none eliminated yet. Details in `tests/status/TEST-STATUS-by-hand.md`.

### R-4 location and trust investigation: Product Owner's observations, 2026-12-06 (no model call)

The Product Owner pasted `/memory` and `/context` from a Claude Code 2.1.337 session (folder not stated; probably the home-based control project, an inference): `AGENTS.md` is `@`-imported and counted at 4.9k tokens beside `CLAUDE.md` (16 tokens) and the user-level file (1k), and the twelve `rdd-` skills are listed as **Project** skills. So the pointer as installed is followed on 2.1.337 in at least one folder: import behavior alone and a Toolkit installation defect are not supported as the cause. Location (temporary directory, no `~/.claude` above it) and the original folder's trust state are not yet separated. Proposed next step, no model call: a fresh copy under `/private/tmp` with trust accepted, then `/memory` and `/context`. Details and the questions still open to the Product Owner are in `tests/status/TEST-STATUS-by-hand.md`.

### Final R-4 verification and disposition of AC-022, 2026-12-06

The control session's working directory was confirmed from the agent's storage names and times only: `/Users/you/rdd-r4-control`. One authorized model call there (a fresh session through the Toolkit, random canary appended to `AGENTS.md`, no tools) returned the exact identifier; `AGENTS.md` was restored byte for byte (SHA-256 equal to the manifest). **R-4 passed in the control project.** The earlier unsuccessful results in the original temporary project stand as historical evidence and are not reinterpreted. **AC-022 is satisfied in the verified environment** (macOS, Claude Code 2.1.97 and 2.1.337, the Product Owner's login and settings, the home-based control project for the `AGENTS.md` item), **with a documented environment-dependent limitation**: in the original temporary project the same installed files did not reach the model on 2.1.337, with or without the Toolkit; the cause (location, trust history, or something else) is not established. No claim of universal compatibility. No product, methodology, specification or plan change. Reconcile has not started.


# 004-agent-integrations — Reconciliation

Reconciled 2026-12-06 in default mode.

**Inputs:**
- [`01-spec.md`](./01-spec.md): approved (revision 2: 25 FR, 22 AC, 10 BR, 9 NFR), including the Product Owner decisions OQ-1 to OQ-8 and the plan-stage clarifications C-1 to C-11
- [`02-plan.md`](./02-plan.md): approved (revision 2), decisions D-1 to D-5 (D-6 closed), scenarios SC-001 to SC-006
- [`03-tasks.md`](./03-tasks.md): approved, all six parent slices and all sub-slices checked
- [`03-implementation-log.md`](./03-implementation-log.md), including the real-agent verification entries
- `tests/status/TEST-STATUS.md` and `tests/status/TEST-STATUS-by-hand.md` (section "Story 004, real-agent verification")
- the working-tree source (`packages/core`, `packages/agents`, `apps/cli`) and tests

**Entry gate:**
- Specify, Plan and Tasks: Completed, with Product Owner approvals recorded in the hub. Sandbox: `Skipped` by Product Owner decision.
- Implement: Completed. All 6 parent slices are checked, each with recorded verification. The Product Owner accepted the implementation results and the documented deviations from the approved plan on 2026-12-06. Two gates each failed once and were fixed and rerun once (a Story 003 help-golden width in slice 3, and a Story 002 guard heuristic triggered by a literal in the slice 6 install test); the 2-strike circuit breaker never tripped.
- Show-Runner reviews: none are required (no profiles are configured).
- Product Methodology obligations: none (`PRODUCT_METHODOLOGY.md` holds only its heading).
- Real-agent verification (plan §6.6): run on the Product Owner's explicit requests, recorded by hand, with a final disposition of AC-022 (below).

The gate is satisfied.

## 1. Verification evidence

**Re-verified during reconciliation on the exact working tree that is being closed (before the Fundamental edits, which touch no code):**
- `npm run build`, `npm run typecheck` and `npm run lint` passed.
- Full `npm test`: **1,123 executed, 1,123 passed, 0 failed** (apps/cli 314, packages/core 265, tools/methodology 210, packages/methodology 190, packages/agents 86, tests/reporter 30, packages/schemas 26, apps/studio 1, apps/sandbox 1), recorded in `tests/status/TEST-STATUS.md`.
- SC-001 to SC-006 each show passing records of the final revision (SC-004 and SC-006 with their SIGINT and SIGTERM, terminal and no-terminal variants). `TEST-STATUS.md` still holds two old `failed` records for tests that no longer exist (renamed in earlier Stories); they are unrelated.

**Real-agent verification (Claude Code 2.1.97 and 2.1.337, the Product Owner's existing login, isolated projects), by hand:**

| Check | Outcome |
|---|---|
| R-1 `rdd agents` | Passed (2.1.97 and 2.1.337) |
| R-2 `rdd init --agent claude-code` | Passed: 16 resources byte-identical, pointer 11 bytes, manifest valid, 24 links resolve |
| R-3 launch, skills, memory (Product Owner) | Passed on 2.1.97: setup and login by the Product Owner, twelve `rdd-` skills in autocomplete, `/memory` listing `AGENTS.md` as `@`-imported, exit 0. Origin labels first observed later in `/context` (Project skills) |
| R-4 `AGENTS.md` in context | **Failed in the first temporary project** (model answer, then two controlled canary runs with and without the Toolkit, 2.1.337); **passed in the home-based control project** (`/memory`, `/context` 4.9k tokens, and a fresh Toolkit-started session returned the random canary with no tools; file restored byte for byte) |
| R-5 invoke a skill | Passed: `/rdd-register-story` ran as the installed skill and stopped without creating anything (no development version) |
| R-6 interrupts (Product Owner, 2.1.337) | Passed: single Ctrl-C keeps the session, double exits 0, SIGTERM to the Toolkit ends agent and Toolkit with 143, Ctrl-Z, `jobs`, `fg` |
| R-7 credential scan | Passed, four scans: no credential, machine data or version text in Toolkit-authored files or the project |

The earlier unsuccessful R-4 results are kept as history and are not reinterpreted. **Final disposition of AC-022: satisfied in the verified environment, with an environment-dependent instruction-loading limitation** (tracked as Issue `Q-003`). No claim of universal Claude Code compatibility or of an established root cause is made.

## 2. Requirement audit

Outcome key: **Implemented** (delivered as specified and verified), **Changed** (delivered differently, with approval). No requirement is Partial, Deferred or Dropped.

### Functional requirements

| ID | Outcome | Evidence |
|---|---|---|
| FR-001 | Implemented | `contract.ts`; `contract-conformance.test.ts`; Core `initialization-integrations.test.ts`; `init.test.ts` (test-only adapter) |
| FR-002 | Implemented | Frozen registry `["claude-code"]` (conformance, Agents guard); the `adapters` seam is unreachable from the shipped CLI (CLI guard) |
| FR-003 | Implemented | Conformance suite; Core collision cases as programming errors |
| FR-004 | Implemented | `detection.test.ts` (lookup and every result case); R-1 on the real agent |
| FR-005 | Implemented, with an approved implementation deviation | The query runs only `--version` (mock records, canary tests, tripwire matrix). Output beyond 4,096 bytes is read and discarded rather than the stream being destroyed, so an over-long answer is not killed by SIGPIPE (accepted with the implementation results) |
| FR-006 | Implemented | `detection.test.ts`; `agents-command.test.ts` |
| FR-007 | Implemented | `agents-command.test.ts`, `agent-process.test.ts`, SC-002 step 1, `install.test.ts`; R-1 |
| FR-008 | Implemented | `agent-selection.test.ts`, `init.test.ts`, SC-005 step 2 |
| FR-009 | Implemented | SC-001 (runs A and B), the tripwire matrix; `install.test.ts` on a search path without `claude` |
| FR-010 | Implemented | `init-output.test.ts`, `init.test.ts`, SC-001 steps 1 and 2 |
| FR-011 | Implemented | `init.test.ts`, SC-001 step 4, `side-effects.test.ts` |
| FR-012 | Implemented | `claude-code.test.ts`, SC-001, `install.test.ts`; R-2 (twelve skills for methodology 2.0.0, derived by kind) |
| FR-013 | Implemented | `claude-code.test.ts` (pointer bytes), SC-001, SC-003 (identical pointer `unchanged`), SC-005 (differing content refuses); real behavior: loaded in the home-based control project, not in the first temporary project (Q-003) |
| FR-014 | Implemented | SC-003 (3,000 user skills, access trace), SC-005, Core listings suite |
| FR-015 | Implemented | Core `initialization-integrations.test.ts`, SC-001, R-2 |
| FR-016 | Implemented | Core fault and commit suites run in both modes, `init-process.test.ts`, SC-004 |
| FR-017 | Implemented | `claude-code.test.ts`, conformance |
| FR-018 | Implemented | `session.test.ts`, `agent-command.test.ts`, `agent-process.test.ts`, SC-002, SC-005; R-3 to R-6 |
| FR-019 | Implemented | `session.test.ts` (policy table, signals before the start), `process.test.ts`, SC-006 (pseudo-terminal and no terminal); R-6. The residual paths R-a and R-b are accepted limitations (C-5), not asserted |
| FR-020 | Implemented | `claude-code.test.ts`, `agent-process.test.ts` (hostile prompts, no `pwned` file), SC-005 step 5, Agents guard |
| FR-021 | Implemented | `agent-process.test.ts` (output is only the agent's markers), Agents guard |
| FR-022 | Implemented | Canary and access-trace tests (`init-process`, `agent-process`), `side-effects.test.ts`, guards; R-7 |
| FR-023 | Implemented | Agents guard (two `spawn` calls in `process.ts`), CLI and Core guards, the tripwire matrix |
| FR-024 | Implemented | Plan §0 (compatibility record, evidence classes); real-agent checks added evidence of class R |
| FR-025 | Implemented | Help goldens in `init.test.ts`, `agents-command.test.ts`, `agent-command.test.ts`, `process.test.ts` |

### Acceptance criteria

| ID | Outcome | Evidence |
|---|---|---|
| AC-001 | Implemented | Conformance on the shipped adapter and two test-only ones; `init.test.ts` and `agents-command.test.ts` with a test-only adapter; guards |
| AC-002 | Implemented | `detection.test.ts` (all cases, timeouts, canaries), `agent-process.test.ts` |
| AC-003 | Implemented | `agents-command.test.ts`, `agent-process.test.ts`, `side-effects.test.ts` |
| AC-004 | Implemented | `agent-selection.test.ts`, `init.test.ts`, SC-005 |
| AC-005 | Implemented | SC-001, the tripwire matrix (`agent-process.test.ts`) |
| AC-006 | Implemented | `init-output.test.ts`, `init.test.ts`, SC-001 |
| AC-007 | Implemented | `init.test.ts`, SC-001 step 4 |
| AC-008 | Implemented | `claude-code.test.ts`, SC-001, `install.test.ts`; R-2 on the real project |
| AC-009 | Implemented | `claude-code.test.ts`, SC-001, SC-003, SC-005; real behavior by AC-022 |
| AC-010 | Implemented | Core suites, SC-003, SC-005 |
| AC-011 | Implemented | Core suite, SC-001 (manifest byte-identical across directories); R-2 |
| AC-012 | Implemented | Fault and commit suites in both modes, `init-process.test.ts`, SC-004 |
| AC-013 | Implemented | `claude-code.test.ts`, conformance |
| AC-014 | Implemented | `session.test.ts`, `agent-command.test.ts`, `agent-process.test.ts`, SC-002 |
| AC-015 | Implemented | `session.test.ts`, `process.test.ts`, SC-006; real behavior by R-6 |
| AC-016 | Implemented | `claude-code.test.ts`, `agent-process.test.ts`, `session.test.ts`, SC-005, Agents guard |
| AC-017 | Implemented | `agent-process.test.ts`, Agents guard |
| AC-018 | Implemented | Canary and access-trace tests, `side-effects.test.ts`, guards |
| AC-019 | Implemented | Guards, the tripwire matrix |
| AC-020 | Implemented | Plan §0 |
| AC-021 | Implemented | Help goldens |
| AC-022 | **Implemented in the verified environment, with a documented limitation** | R-1 to R-7, the controlled canary experiment and the final canary; see §1 and §6. Not a claim about other versions, folders or machines |

### Scenarios

| ID | Outcome | Evidence |
|---|---|---|
| SC-001 | Implemented | `agent-scenarios.test.ts`, passing |
| SC-002 | Implemented | `agent-scenarios.test.ts`, passing |
| SC-003 | Implemented | `agent-scenarios.test.ts`, passing (3,000 user skill directories, access trace) |
| SC-004 | Implemented | `agent-scenarios.test.ts`, SIGINT and SIGTERM, passing |
| SC-005 | Implemented | `agent-scenarios.test.ts`, passing |
| SC-006 | Implemented | `agent-scenarios.test.ts`, six steps, passing on three consecutive runs and in the full runs |

### Non-functional requirements and business rules

NFR-1 to NFR-7 and NFR-9: Implemented (no network of the Toolkit's own; byte-identical `init` output on any machine; bounded work; no Toolkit-authored machine data; shared code in `core` and `agents`; macOS and paths with spaces and non-ASCII verified; mock-based tests never cited for compatibility; interruption safety). **NFR-8** (real-agent checks only on explicit request, recorded by hand): Implemented; the model-calling checks (R-4, R-5, the canary experiments) ran only on separate Product Owner authorization. BR-1 to BR-10: Implemented and enforced by the guards and tests above. Applicable data classifications: none defined by the project. Applicable cross-cutting and constitutional obligations (local-first, version control independence, methodology authority, filesystem truth, knowledge integrity, agent independence, shared Core, project isolation, distribution integrity): met as the plan §5 table states; Story 008 owns final packaging.

### Decisions, clarifications and deviations

- **D-1 to D-5 and C-1 to C-11** are implemented as approved. D-6 was closed as a resolved known naming conflict and verified by R-3 and R-5.
- **Spec 003 amendments** (spec §11): FR-002, FR-018.4 and AC-015 of Story 003 are superseded for the shipped CLI (it now ships `agent`, `agents`, `init` and `init` accepts `--agent`); FR-019.1 is unchanged (`init` runs no process). Reflected in Fundamental; Story 003's historical documents are not edited.
- **Deviations from the approved plan, accepted by the Product Owner with the implementation results (2026-12-06), none changing behavior:** the executable name lives only on the adapter; output beyond 4,096 bytes is drained, not destroyed; Core re-exports `isIntegrationId`, `isValidLogicalPath` and `ResourceKind` so Agents depends only on Core; `startAgentSession` has two test hooks; the CLI's `rdd agent` is a separate relay mode (`relaysSignals`), registered in slice 5 after the start in slice 4 (the sequencing decision approved with the tasks).
- **Findings from real-agent verification:** the pointer (D-1) works on 2.1.337 in a project under the home directory and did not reach the model in the first temporary project; see §3, §6 and Issue `Q-003`.

## 3. Registries

- **`ISSUES.md`:** new **`Q-003` (Open)**, the environment-dependent instruction-loading finding above, with a pointer to this report and to the by-hand evidence. `Q-001` and `Q-002` are unchanged (Resolved; `Q-002` was reused through clarification C-6 of Story 003). No Known Behavior applies to this Story, and none was assigned.
- **`RELEASE-BLOCKERS.md`:** unchanged, empty. Only the Product Owner designates a Release Blocker; none is proposed here. The Product Owner may wish to decide whether `Q-003` should be one.
- The residual signal paths R-a and R-b are limitations accepted by the Product Owner in the approved specification (clarification C-5), documented in `product/agent-integrations.md`; they are not registered as Issues.

## 4. Fundamental knowledge

**New:** [`product/agent-integrations.md`](../../../../fundamental/product/agent-integrations.md): the adapter contract and registry, `rdd init --agent`, the Claude Code installation and pointer, `rdd agents`, `rdd agent`, prompts, signals and lifecycle, the trust boundary, the real-agent verification table, the facts about Claude Code relied on and the environment-dependent limitation.

**Updated** (each against verified implementation):
- `product/cli.md`: three commands, the signal-relay mode (`relaysSignals`, `onSignal`, `onRelaying`, `onInterruptedBy`, `CommandInterrupted.signal`), the `agents` and `agent` summary, the boundaries (ships exactly `agent`, `agents`, `init`; process execution only in those two; Agents imported only through its entry point), the installed-package behavior.
- `product/project-initialization.md`: the `--agent` option, attribution and the new summaries, the refusal for an initialized project, the listings of integration directories, the manifest `integrations` record, the replacement of the old "integration extension point" section by "Integrations and `--agent`", and the limitations.
- `technical/project-initialization.md`: integration sources and their resolution, `integrationPaths`, `manifest-examination.ts`, `project-manifest.ts`, the new Core exports and guards, the test seams.
- `technical/workspace-architecture.md`: `agents` is no longer a placeholder (and `cli` uses it), new public interfaces.
- `testing/test-infrastructure.md`: current test counts (1,123 in 58 files), the agent suites, mock agents, the pseudo-terminal runner, the access trace, the Agents guard and the extended guards, the statement that mock results are not compatibility evidence, and the by-hand real-agent record.
- `methodology/distributed-methodology.md`: `rdd init --agent` now installs the skills; the integration reads every kind.
- `README.md`: index, "Last verified" and "Not yet established".

**No change:** `technical/build-and-tooling.md` (no tooling change), `methodology/installed-methodology.md` (the development copy is unchanged). Not promoted: speculation about the cause of `Q-003`, the abandoned plan alternatives and the proposed but unrun diagnostics. All links in Fundamental resolve.

## 5. Story closure

- `Relevant tags` in the hub: `+product/agent-integrations.md` added; the others remain valid canonical paths.
- Reconcile is `Completed`, `04-reconcile.md` is linked, and the Story status is `Reconciled / Closed`.
- The Version Control Hub `v1.md` marks `004-agent-integrations` as `Completed`; the version's lifecycle status stays `In Development`.
- Both hubs were checked against each other and against the registries: consistent.

## 6. Limitations

- **Local verification only.** This closure is a local, working-tree verification on macOS 27.2.1 with Node 24.22.2. It is not deployment, packaging or release readiness: Story 008 owns packaging, and the final npm package, installation and release verification are not established.
- **Claude Code compatibility is verified, not universal.** The real-agent checks cover Claude Code 2.1.97 (version, install, skill discovery, memory listing) and 2.1.337 (everything else) on one machine, with the Product Owner's login and settings ("auto mode on", a user-level `CLAUDE.md`, no personal skills). Other versions, machines and folders are not verified. No minimum version is enforced.
- **Environment-dependent instruction loading (`Q-003`, Open).** In the first temporary verification project the installed pointer and `AGENTS.md` did not reach the model on 2.1.337, with and without the Toolkit; in a project under the home directory they did. Location and trust history are both possible causes and were not separated at the Product Owner's direction; the cause is not established. A Toolkit defect is not supported by the evidence.
- **Signals.** The residual paths R-a and R-b, an uncatchable kill of the Toolkit and processes the agent starts are accepted and not asserted. Job control was observed to work on 2.1.337 (Ctrl-Z, `jobs`, `fg`).
- **Test infrastructure.** The pseudo-terminal and signal tests need `/usr/bin/script` and `mkfifo` (macOS). The R-3 and R-6 observations are the Product Owner's, recorded as reported; the sessions of R-4 and R-5 stored sessions of their own in the agent's state, and timestamps of the agent's own files do not show which process wrote them.
- **Not provided, by scope:** support for any agent other than Claude Code, adding an integration to an initialized project, adopting existing agent folders, validation and updates of installed integration files, and Studio use (later Stories).
- Story closure is not issue closure or release approval.

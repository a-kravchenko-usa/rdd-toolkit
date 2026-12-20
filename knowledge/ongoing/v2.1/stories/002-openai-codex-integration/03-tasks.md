# 002-openai-codex-integration — Tasks (Vertical Slices)

Breakdown of [02-plan.md](./02-plan.md) Revision 2 against [01-spec.md](./01-spec.md) Revision 4. Sandbox is skipped. Checkboxes show recorded progress ([03-implementation-log.md](./03-implementation-log.md)), and of the real-agent experiments parts A-I and A-II have been run.

## What can run when

| Slice | Depends on slices | Real-agent gate | Can start today, after Tasks approval |
|---|---|---|---|
| 1. Codex in a new project | None | None | **Yes** |
| 2. Add and complete an integration | 1 | None | **Yes**, after 1 |
| 3. Update Codex Skills | 1 | None | **Yes**, after 1; independent of 2 |
| 4. Studio command dispatch, two agents | 1 | **G-1** (sub-slice 4.1) | No |
| 5. Studio, Codex capabilities | 2, 4 | **G-2** (sub-slice 5.1) | No |
| 6. Package, statements and limitations | 1, 2, 3, 4, 5 | None of its own | No |
| 7. Real-agent acceptance | 6 | **G-3** (sub-slice 7.1) | No |

## Rules for executing this breakdown

- **Gates.** Sub-slices 4.1, 5.1 and 7.1 are gates. A gate is checked only when its real runs were authorized by the Product Owner, were performed, and their results are recorded in `03-implementation-log.md`. No later sub-slice of the same parent slice, including its tests and scaffolding, is implemented before its gate is checked. A fixture result, a source reading or a prediction never checks a gate.
- **While a gate is closed**, the slices that do not depend on it proceed. Use `/rdd-implement 1`, `/rdd-implement 2` and `/rdd-implement 3` as targeted runs. A full run stops at 4.1 and reports the gate.
- **Two kinds of verification, never mixed.** Every `Verify` line in Slices 1 to 6 is deterministic and uses fixture executables only. Real agents run only in 4.1, 5.1 and Slice 7, as described in [02-experiments.md](./02-experiments.md). Passing one kind is never reported as passing the other.
- **Claude Code regression** is part of every parent-slice gate from Slice 1 on: the golden comparison captured in 1.2 and the existing Claude Code suites of the affected workspaces (AC-024). A difference stops the slice.
- **Tests are run through `npm test`** with workspace selection, so results are recorded. Failures follow the two-strike rule of `TEST_METHODOLOGY.md`.
- **Known interim failures in `tools/distribution`.** From 1.3 until Slice 6, assertions there that enumerate the registered agents or the packaged files are expected to fail, because the package contract is updated once, with its approvals, in Slice 6. Each is recorded by name when first seen, none is skipped or weakened, and no full green run is claimed before Slice 6.
- **Not in any slice:** changes to methodology `2.2.0`, to Story v3/001, to personal agent configuration or memory, and Fundamental updates (Reconcile).

## Slice List
- [x] **1. Codex in a new project**
  - **Scope:** A registered `codex` integration that can be installed, adopted, validated, detected and started without a prompt ([plan §2.2, §2.3](./02-plan.md#22-the-codex-adapter)). It contains nothing that depends on unverified Codex prompt handling: until Slice 4 the adapter refuses every prompt, so neither the CLI nor Studio can send one.
  - **Dependencies:** None. No real-agent gate.
  - **Requirements:** FR-001, FR-002, FR-003 (installed files), FR-004, FR-007 (examining and recording), FR-009, FR-010, FR-011 (start without a prompt); AC-001, AC-002, AC-003, AC-007 (project without a manifest), AC-009, AC-010, AC-011 (without a prompt), AC-024 (baseline), AC-025, AC-026 (CLI paths)
  - **Data & Classifications:** Files under `.agents/skills/` and the existing project manifest, format unchanged. No project-defined classifications exist.
  - **Cross-Cutting:** Test isolation before anything else (1.1). Version control independence: all fixture projects work without Git. Assertion changes from [plan §12](./02-plan.md#12-existing-assertions-that-will-change) that are caused by a second registered id. Product obligations: none defined.
  - [x] **1.1 Close the test environment against real agents.** One helper that builds a closed `PATH` for every test and harness that can detect or start an agent; `codex` added beside `claude` in the existing tripwires; the installed-package helper no longer takes Node's directory into its search path ([commands-run.ts:71](../../../../../tools/distribution/src/commands-run.ts)); a guard test that fails if `codex` or `claude` resolves to anything outside a test's own fixture directory. Done and green **before** `codex` is registered.
  - [x] **1.2 Capture the Claude Code baseline.** From the unmodified adapter: installed bytes, manifest bytes, `rdd agent claude-code` argument lists and Studio dispatch argument lists (new, continued, with model, with effort), stored as golden fixtures with a comparison test.
  - [x] **1.3 Add and register the adapter.** `skillsRoot` on the contract, `codex.ts` with contribution and identity, prompt refusal for every prompt, registry entry, conformance and boundary tests including the per-adapter argument allowlist.
  - [x] **1.4 CLI surfaces for a new project.** `init`, `init --dry-run`, `adopt` on a project without a manifest, `validate`, `agents`, `agent codex` without a prompt; help and supported-id messages; the one hardcoded product name in CLI help made agent-neutral.
  - [x] **1.5 Guard against agent-id branching.** No behavior in Core, CLI or Studio sources keyed on `claude-code` or `codex`.
  - **Verify (after full parent slice):** Deterministic. `npm run typecheck`, `npm run lint`, `npm test -- --workspace packages/agents --workspace packages/core --workspace apps/cli --workspace apps/studio`, covering: the isolation guard; golden comparison unchanged; install, conflict, dry-run and no-process cases; adopt with partly matching files; validate clean and after a deletion; `agents` in its three states; `agent codex` exit codes and signals; prompt refused before anything starts. `SC-*`: none unlocked here, because SC-001 ends in a Studio send and is unlocked by Slice 5.
  - **Show-Runners (after tests pass):** None. No profiles are configured in this project.

- [x] **2. Add and complete an integration**
  - **Scope:** `rdd init --agent <ids>` on an initialized project, as the generic completion operation of [plan §3.1](./02-plan.md#31-adding-and-completing-an-integration-fr-005-fr-006-br-06), including its CLI output and the new `adopt` refusal message. No code path writes to a path the integration already records.
  - **Dependencies:** 1. No real-agent gate. Independent of 3 and 4.
  - **Requirements:** FR-005, FR-006, FR-007 (initialized project); AC-004, AC-005, AC-006, AC-007 (initialized project), AC-023, AC-034, AC-035, AC-036
  - **Data & Classifications:** Project manifest, extended in place and replaced atomically; new files under an integration's own paths. Ownership rules of [plan §3.3](./02-plan.md#33-ownership-and-a-later-agent-on-agentsskills-nfr-005).
  - **Cross-Cutting:** Knowledge integrity and independent versioning (no Knowledge access, no methodology update), coordination with `rdd update` through the existing lock, the reviewed change to Core guard G-2 listed in plan §12. No repair mechanism.
  - [x] **2.1 Classification and refusals.** The closed table of recorded and unrecorded files, and every refusal that precedes it, with one test per cell and per refusal, run for `codex`, `claude-code` and a test adapter.
  - [x] **2.2 Apply and commit.** Lock, reclassification under it, exclusive file creation, rechecks, manifest replacement as the commit point, fault and interruption tests.
  - [x] **2.3 CLI wiring.** Dry run, completed, nothing needed, recorded files reported as not repaired, refusals, exit codes, and the `adopt` message.
  - **Verify (after full parent slice):** Deterministic. `npm run typecheck`, `npm run lint`, `npm test -- --workspace packages/core --workspace apps/cli`, including the golden comparison and both installation orders producing identical bytes. Unlocks **SC-003** and **SC-005**.
  - **Show-Runners (after tests pass):** None. No profiles are configured in this project.

- [x] **3. Update Codex Skills**
  - **Scope:** `rdd update` for a recorded `codex` integration through the single new admission rule of [plan §3.2](./02-plan.md#32-updates-at-a-second-location-fr-008). Decision rules, plan identifier, confirmation and apply path unchanged.
  - **Dependencies:** 1. No real-agent gate. Independent of 2 and 4.
  - **Requirements:** FR-008; AC-008
  - **Data & Classifications:** Recorded Skill files under `.agents/skills/` and the project manifest, only through a confirmed update plan.
  - **Cross-Cutting:** Security boundary: the set of writable locations grows only by declared root times bundled Skill name. Methodology `2.2.0` resources and its accepted location set unchanged. Product obligations: none defined.
  - [x] **3.1 Admission rule.** The four conditions of plan §3.2, each with an accepting and a refusing test, including a root inside `knowledge/` or `.rdd/`, a wrong name, differing bytes and a non-Skill kind.
  - [x] **3.2 End-to-end update.** Constructed earlier-version projects: both integrations in one plan, a conflicting edited Codex Skill, and a project that does not record `codex`.
  - **Verify (after full parent slice):** Deterministic. `npm run typecheck`, `npm run lint`, `npm test -- --workspace packages/core --workspace packages/agents --workspace apps/cli`, including existing update suites and the golden comparison. Unlocks **SC-004**.
  - **Show-Runners (after tests pass):** None. No profiles are configured in this project.

- [x] **4. Studio command dispatch, two agents**
  - **Scope:** Everything that sends a prompt to Codex, and the two-agent letter: the invocation form, `rdd agent codex --prompt`, per-agent channel messages, per-agent availability, agent choice and preselection, sending all nine commands, the additional-mention warning, and the agent id on each terminal ([plan §2.4, §4, §5](./02-plan.md#24-deterministic-skill-selection)).
  - **Dependencies:** 1. **Blocked by gate G-1** (4.1). Does not depend on 2 or 3.
  - **Requirements:** FR-011 (prompt), FR-012, FR-013, FR-014, FR-015, FR-016; AC-012, AC-014, AC-015, AC-016, AC-017, AC-038 (deterministic part)
  - **Data & Classifications:** Authenticated channel messages; `lastAgent`, in memory only. User text is passed on unchanged and is not stored.
  - **Cross-Cutting:** Security: exact-key message validation, server-side agent check, no substitution of another agent, no detection on a timer, startup or page load, no undocumented Codex mechanism unless PD-1 grants one. Agent independence: Studio keeps one module importing the Agents package.
  - [x] **4.1 GATE G-1: verify Skill invocation on a real Codex.** *Prerequisites: P-1 (a working Codex provided by the Product Owner) and P-2 (authorization for part A-I).* Run A0, A1 with A2, A3, A4 and A8 and record the evidence. Checked only when: the intended Skill ran from the initial prompt in a folder without Git; `AGENTS.md` was discovered there; and the Product Owner decided **PD-1** (same-name Skills) on the recorded results of A3, A4 and A8. **If A1 or A2 fails: stop, investigate a supported alternative or identify the Codex limitation, and report before implementing 4.2 to 4.5.**
  - [x] **4.2 Codex invocation.** The form settled at G-1 in the adapter, the two prompt refusals, `rdd agent codex --prompt`, exact argument tests. *Form settled by spec D12 and D14: path-qualified, fail closed, to the [compatibility contract](./02-plan.md#codex-compatibility-contract-for-command-dispatch), including its refusal and its tests for unsupported and special-character paths.*
  - [x] **4.3 Server, per agent.** Message shapes, availability per integration, `agent` on preview, dispatch, result and terminal details, `lastAgent`.
  - [x] **4.4 Page, per agent.** Agent choice row, disabled Send before a choice, preselection, re-preview with a new revision on agent change, board availability as a union, one-agent letter unchanged.
  - [x] **4.5 Additional-mention warning.** `commandNotice` in the adapter and its line in the letter; tests that Send stays enabled and that the text reaches the fixture process byte for byte. *With it, the untrusted-project line approved after experiment A9.*
  - **Verify (after full parent slice):** Deterministic, with fixture executables. `npm run typecheck`, `npm run lint`, `npm test -- --workspace packages/agents --workspace apps/cli --workspace apps/studio`, covering: nine-command dispatch table, preview switch between agents, per-agent availability, idle session starts no agent process, missing and unusable Codex, prompt refusals, warning and byte-exact argv, Claude golden comparison. `SC-*`: none unlocked here; SC-002 and SC-006 also need Slice 5. Hand the letter to the Product Owner for a look, since Sandbox was skipped; this is not a test result.
  - **Show-Runners (after tests pass):** None. User-facing, but no profiles are configured in this project.

- [x] **5. Studio, Codex capabilities**
  - **Scope:** Effort choice, Agent Default and typed model id, the continuation hint, and the Change control with per-terminal lookup if G-2 allows it ([plan §2.2, §5, §8](./02-plan.md#8-model-selection-strategy-d9-approved)).
  - **Dependencies:** 4, and 2 for SC-002 and SC-006. **Blocked by gate G-2** (5.1).
  - **Requirements:** FR-017, FR-018, FR-019, FR-020; AC-018, AC-019, AC-020, AC-021, AC-026 (Studio paths)
  - **Data & Classifications:** Model and effort choices become arguments of one agent process. Nothing is persisted, in the project or in Codex's configuration.
  - **Cross-Cutting:** Security: closed set of efforts enforced by the Toolkit, model id validated by the adapter and passed as one value, the only configuration-class argument is the approved effort override. No catalog, discovery, fallback model, terminal-output parsing or private-state access.
  - [x] **5.1 GATE G-2: verify effort, model argument and `/model` on a real Codex.** *Prerequisites: P-1 and P-2 (authorization for part A-II).* Run A5 with A7, and A6, and record the evidence. Checked only when the effort override took effect without changing `config.toml`, the typed id reached Codex, and A6 is recorded. **If A5 fails: stop and return to the Product Owner.** A6 decides whether 5.4 ships a Change control for Codex.
  - [x] **5.2 Effort and model.** Declared efforts and `modelInput` in the adapter, the text field, server validation, argument construction, no second session when Codex rejects a model.
  - [x] **5.3 Continuation hint.** No Codex conversation recorded, no resume argument, the `codex resume` words in the letter.
  - [x] **5.4 Change control per terminal.** Lookup by the terminal's own agent id. Codex's `/model` declaration and hint only as A6 allows.
  - [x] **5.5 Capability-driven rendering.** A test adapter with no optional members shows no model, effort, continuation or Change control and still sends.
  - **Verify (after full parent slice):** Deterministic, with fixture executables. `npm run typecheck`, `npm run lint`, `npm test -- --workspace packages/agents --workspace apps/cli --workspace apps/studio`, including the argument allowlist guard and the Claude golden comparison with model and effort. Unlocks **SC-001**, **SC-002** and **SC-006**.
  - **Show-Runners (after tests pass):** None. User-facing, but no profiles are configured in this project.

- [x] **6. Package, statements and limitations**
  - **Scope:** The Codex integration in the self-contained package, and everything the product says about it: README, package disclosures and platform statement, known limitations as established by then.
  - **Dependencies:** 1, 2, 3, 4, 5. No gate of its own.
  - **Requirements:** FR-021; AC-027, AC-033 (statements and unchanged resources), AC-024 (installed package)
  - **Data & Classifications:** None beyond package contents and documentation.
  - **Cross-Cutting:** Distribution integrity. Inventory entries and disclosure text are presented for Product Owner approval as those contracts require. Re-read the package contracts at the time, in case Story v3/001 has resumed. No publication.
  - [x] **6.1 Package contract.** Inventory and exclusions for the new files and for `.agents` and `.codex`; the interim `tools/distribution` failures closed by their intended assertion changes.
  - [x] **6.2 Installed-package checks.** Init, add, validate, agents and a Studio dispatch with fixture executables from the packed candidate, on the closed search path from 1.1.
  - [x] **6.3 Statements and limitations.** How to use Codex; no Studio-managed continuation, worded as in FR-019; same-name Skills as decided in PD-1, and the [Codex compatibility contract](./02-plan.md#codex-compatibility-contract-for-command-dispatch) including the path limitation (spec D14); additional `$name` mentions; any condition G-1 found for folders without Git; untrusted projects; the two Claude-specific places in `2.2.0`, with no claim for the migration path. **No statement of verified Codex compatibility beyond what G-1 and G-2 recorded**; Slice 7 adds the rest.
  - **Verify (after full parent slice):** Deterministic. `npm run typecheck`, `npm run lint`, and a full `npm test`, plus a guard that the distributed methodology resources are byte-identical to `2.2.0`. `SC-*`: none new; all six pass in the full run. Ask the Product Owner first if the full run is estimated to exceed ten minutes.
  - **Show-Runners (after tests pass):** None. No profiles are configured in this project.

- [x] **7. Real-agent acceptance**
  - **Scope:** The acceptance runs of Group B in [02-experiments.md](./02-experiments.md#b-acceptance-gate-g-3-slice-7) on the build from Slice 6, their recorded evidence, and the statement updates that the evidence allows. No feature work.
  - **Dependencies:** 6. **Blocked by gate G-3** (7.1).
  - **Requirements:** FR-003 (in a real session), FR-012 (in a real session), FR-022, FR-023; AC-013, AC-022, AC-028, AC-029, AC-030, AC-031, AC-032, AC-037, AC-038 (real-agent part), AC-039, and the real-Codex parts of AC-018 and AC-019
  - **Data & Classifications:** Throwaway projects with synthetic content outside the repository. Session records stay outside tracked files; only sanitized excerpts and digests are recorded.
  - **Cross-Cutting:** Handoff isolation as approved: separate agent homes, Claude auto memory off for the launch, a fresh copy of the project folder at each handoff, no modification of personal configuration, no deletion of existing memory. A methodology `2.2.0` incompatibility is reported before any change is proposed. A criterion whose run fails or is not performed is reported as not met and is not reworded.
  - [x] **7.1 GATE G-3: authorization and preconditions.** *Prerequisites: P-1; P-2 for Group B, with its ceiling set by the Product Owner; P-3, the isolation preconditions checked on the day.* Record the personal-configuration digests before the first session. If the isolated Claude Code session loads instructions from outside the test project, stop and report.
  - [x] **7.2 B1: full Story lifecycle on Codex, in a folder without Git.** AC-013, AC-028, AC-029, AC-030, AC-039.
  - [x] **7.3 B2: Claude Code, then Codex, then Claude Code.** AC-031, AC-032.
  - [x] **7.4 B3 and B4: real sends from Studio.** AC-022, AC-018, AC-019, AC-037, AC-038.
  - [x] **7.5 Record and clean up.** Evidence in `03-implementation-log.md`, personal-configuration digests re-checked, isolated homes signed out and removed, statements updated to what was verified and on which Codex version (AC-033).
    - *Product Owner decision, 2026-12-16, on accepting G-3: the sign-out of the isolated homes and the removal of the test folders are not to be performed now; the raw evidence is preserved and its cleanup needs a separate approval. Everything else in this sub-slice is done. See [04-evidence-preservation.md](./04-evidence-preservation.md).*
  - **Verify (after full parent slice):** Real-agent evidence for every listed criterion, each recorded as passed, failed or not performed. Deterministic: `npm test -- --workspace tools/distribution` after the statement updates. `SC-*`: none, since scenarios are fixture-based.
  - **Show-Runners (after tests pass):** None. No profiles are configured in this project.

## Coverage

| Requirement | Delivered in | Deterministic verification | Real-agent verification |
|---|---|---|---|
| FR-001 | 1 | 1 | — |
| FR-002 | 1 | 1; SC-001 in 5 | — |
| FR-003 | 1 | 1 | G-1 (A2), 7 (B1) |
| FR-004 | 1 | 1; SC-001 in 5 | — |
| FR-005 | 2 | 2 (SC-003, SC-005); SC-002 in 5 | — |
| FR-006 | 2 | 2 (SC-003); SC-006 in 5 | — |
| FR-007 | 1, 2 | 1, 2 | — |
| FR-008 | 3 | 3 (SC-004) | — |
| FR-009 | 1 | 1 | — |
| FR-010 | 1 | 1 | — |
| FR-011 | 1, 4 | 1, 4 | G-1 (A1) |
| FR-012 | 4 | 4 | G-1 (A1 to A4, A8), 7 (B1, B4) |
| FR-013 | 4 | 4 | — |
| FR-014 | 4 | 4; SC-002 in 5 | — |
| FR-015 | 4 | 4; SC-006 in 5 | — |
| FR-016 | 4 | 4 | 7 (B3) |
| FR-017 | 5 | 5 (SC-001, SC-006) | G-2 (A5, A7), 7 (B3) |
| FR-018 | 5 | 5 | G-2 (A6), 7 (B3) |
| FR-019 | 5 | 5 (SC-002) | — |
| FR-020 | 5 | 5 | — |
| FR-021 | 6 | 6 | 7 (statement updates) |
| FR-022 | 7 | — | 7 (B1) |
| FR-023 | 7 | — | 7 (B2) |

| Acceptance criteria | Slice |
|---|---|
| AC-001, AC-002, AC-003, AC-009, AC-010, AC-011, AC-025 | 1 |
| AC-007 | 1 (no manifest), 2 (initialized) |
| AC-024 | Baseline in 1, compared at every gate, installed package in 6 |
| AC-026 | 1 (CLI), 5 (Studio) |
| AC-004, AC-005, AC-006, AC-023, AC-034, AC-035, AC-036 | 2 |
| AC-008 | 3 |
| AC-012, AC-014, AC-015, AC-016, AC-017 | 4 |
| AC-018, AC-019 | 5 deterministic, 7 real-agent part |
| AC-020, AC-021 | 5 |
| AC-027 | 6 |
| AC-033 | 6, completed in 7 |
| AC-013, AC-022, AC-028, AC-029, AC-030, AC-031, AC-032 | 7, real agent only |
| AC-037 | 7, real agent, with feasibility evidence and PD-1 at G-1 |
| AC-038 | 4 deterministic, 7 real-agent part |
| AC-039 | 7, real agent, with feasibility evidence at G-1 |

| Scenario | Unlocked by |
|---|---|
| SC-001 First Codex project, init to send | 5 |
| SC-002 Two agents in one project | 5 |
| SC-003 Completing without repairing | 2 |
| SC-004 One update for both integrations | 3 |
| SC-005 Interrupted completion, competing update | 2 |
| SC-006 Refusals start and change nothing | 5 |

Applicable Product Methodology obligations: none. Applicable Show-Runner profiles: none configured.

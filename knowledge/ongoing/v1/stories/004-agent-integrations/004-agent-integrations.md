# 004-agent-integrations

- **Name:** AI Agent Integrations
- **Version:** v1
- **Status:** Reconciled / Closed

## Relevant tags

- `+product/cli.md`
- `+product/project-initialization.md`
- `+product/agent-integrations.md`
- `+technical/project-initialization.md`
- `+technical/workspace-architecture.md`
- `+methodology/distributed-methodology.md`
- `+methodology/installed-methodology.md`
- `+testing/test-infrastructure.md`

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped | Product Owner decision, 2026-12-06: no interactive UI to prototype |
| 4. Tasks | Completed | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed | [03-implementation-log.md](./03-implementation-log.md); parent slices completed: 6 of 6 |
| 6. Reconcile | Completed | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **2026-12-06: reconciled in default mode; Reconcile is `Completed` and the Story status is `Reconciled / Closed`.** All 25 FR, 22 AC and 6 SC audited as Implemented (AC-022 in the verified environment, with a documented environment-dependent limitation); the full gate re-verified on the final tree (1,123 of 1,123 passed). Fundamental updated (new `product/agent-integrations.md`; `cli`, `project-initialization` (product and technical), `workspace-architecture`, `test-infrastructure`, `distributed-methodology` and the index). **Issue `Q-003` registered (Open)**: Claude Code 2.1.337 did not load the project instructions in the first temporary project; cause not established; no Release Blocker designated. Closure is not release approval. Nothing is committed.
- **2026-12-06: implementation of all six parent slices is complete; Implement is `Completed`.** Final gate: 1,123 tests in the full run, one `tools/methodology` guard failure fixed and rerun once (524 passed), SC-001 to SC-006 passing. No Show-Runners apply and no Issue was registered. Real-agent checks R-1 to R-7 (and AC-022) were not run: they need the Product Owner's explicit request, and R-4 and R-5 separate approval. Details in `03-implementation-log.md`. Next stage: `/rdd-reconcile`, not started. Nothing is committed.
  - **Real-agent verification (Product Owner requests, 2026-12-06): R-1, R-2, R-3, R-5, R-6 and R-7 passed; R-4 failed to confirm that `AGENTS.md` is in the agent's context (Claude Code 2.1.337), which contradicts the memory listing of R-3 (2.1.97). AC-022 is not satisfied in full; the `AGENTS.md` item returns to the Product Owner.** See `tests/status/TEST-STATUS-by-hand.md` and `03-implementation-log.md`.
  - **R-4 canary experiment (2.1.337, two authorized model calls):** neither the Toolkit-started nor the directly started session returned the canary, and both reported no project-level instructions; a Toolkit launch defect is not supported, the cause is not established (native Claude Code behavior or environment), and decision D-1's premise did not hold in this run. The AC-022 `AGENTS.md` item stays open for the Product Owner. See `tests/status/TEST-STATUS-by-hand.md`.
  - **R-4 location and trust investigation (no model call):** the Product Owner's `/memory` and `/context` (2.1.337, folder not stated, probably the home-based control) show `AGENTS.md` loaded through the pointer (4.9k tokens) and the twelve skills as Project skills; so the pointer works in at least one folder. Location and trust state are not separated; the next proposed step is a fresh `/private/tmp` copy. The AC-022 `AGENTS.md` item stays open until the folder and trust details are confirmed.
  - **Final R-4 verification and AC-022 (Product Owner authorization, one model call):** in the confirmed home-based control project (`/Users/you/rdd-r4-control`) the Toolkit-started session returned the exact canary and `AGENTS.md` was restored byte for byte. **AC-022 is satisfied in the verified environment, with the environment-dependent limitation documented** (the same files did not reach the model in the original temporary project; cause not established; no universal-compatibility claim). Earlier unsuccessful results are preserved as history. Next stage: `/rdd-reconcile`, not started.
- **2026-12-06: the Product Owner approved `03-tasks.md` (six parent slices); Tasks is `Completed`.** The approval covers the slice order, dependencies, coverage, parent-level gates and the two decisions below (slices 4 and 5 split; real-agent checks only on explicit request). Next stage: `/rdd-implement`, not started. Nothing is committed. Breakdown as drafted:
  1. Integration sources in Core (foundation; no scenario).
  2. `rdd init --agent claude-code` (unlocks SC-001, SC-003, SC-004).
  3. `rdd agents` (detection; no scenario).
  4. `rdd agent` without signal relay (unlocks SC-002, SC-005).
  5. Interrupting a running agent and its detection (unlocks SC-006).
  6. Story-level verification.
  - Every FR, AC and SC is mapped (script-checked). No Show-Runners or Product Methodology obligations apply. No issue is registered.
  - **Decisions for the Product Owner:**
    - Slices 4 and 5 split agent start from signal relay. Until slice 5, `rdd agent` has no relay, and the Story is not released between slices.
    - Real-agent checks R-1 to R-7 are not part of any gate. They run only on explicit request (R-4 and R-5 need separate approval); without a request AC-022 is recorded as not run.
- **2026-12-06: the Product Owner approved Plan revision 2; Plan is `Completed` and Sandbox is `Skipped`.** The approval covers decisions D-1 to D-5, clarifications C-1 to C-8, the six scenarios SC-001 to SC-006 and the Sandbox skip, with five final corrections that are now incorporated:
  1. An existing `CLAUDE.md` byte-identical to the approved pointer is `unchanged`. Differing content and every other Story 003 conflict condition refuse (new C-9, SC-003).
  2. The single-lowercase-word prompt rule is accepted for v1 as protection against potential Claude Code subcommand dispatch. Its message never repeats the prompt (C-4 corrected).
  3. Privacy and output guarantees cover Toolkit-controlled data only. External executable output is not guaranteed (new C-10).
  4. The signal residual paths R-a and R-b are accepted. An interruption during detection or the transition to agent start is never lost (new C-11, SC-006 step 6).
  5. D-6 is closed as a resolved known naming conflict. Real discovery is still verified by R-3, and no real-agent compatibility is claimed from static inspection or mocks.
  - C-1 to C-11 are applied to `01-spec.md` (listed in its §13), with identifiers unchanged.
  - Next stage: `/rdd-tasks`, not started. No real-agent check has run. Nothing is committed.
- **2026-12-06: `02-plan.md` revised to revision 2 for the committed RDD Methodology 2.0.0 (commit `256b034`); Plan stays `Awaiting Approval`.** Revision 1 was never approved, so this approval gate covers revision 2.
  - **Unchanged:** the architecture and decisions D-1 to D-5. The adapter derives skills from Core's list by kind, and no test names a skill or a count, so the 2.0.0 set needs no code-level change. It has twelve `rdd-` skills and adds `rdd-fix` and `rdd-reconcile-fix`.
  - **D-6 resolved:** no `rdd-` name matches a Claude Code built-in command (documentation plus a byte search of the 2.1.97 executable). The question of whether a project skill can replace the built-in `/plan`, `/tasks` and `/sandbox` no longer arises.
  - **New clarification C-8:** the specification's 1.0.0 examples and counts (§2, §5, FR-012, FR-017, AC-010, §10) are updated to 2.0.0, with no change in meaning. It is not yet applied, like C-1 to C-7.
  - **Scenarios:** SC-002 uses `/rdd-specify`. SC-003 also checks that a user skill with a 1.0.0 name (`plan`) is preserved. SC-005 takes its conflicting skill path from Core's list. R-3 and R-5 use the `rdd-` commands. The scenario count (six) and the IDs are unchanged.
  - **Bug Fix Lifecycle:** no product impact. Its Skills are installed like the others, and `rdd init` creates no `fixes/` folder.
  - Remaining Product Owner decisions: D-1 to D-5, and approval of C-1 to C-8.
- **2026-12-06: `02-plan.md` (revision 1) drafted; Plan is `Awaiting Approval`.** Key points:
  - **Compatibility record (FR-024, plan §0):** built from official documentation and read-only local inspection (`claude --version`, `claude --help`, text in the installed 2.1.97 executable). No real-agent check was run.
  - **Architecture:**
    - Core gains generic integration sources, resolved after the manifest check, plus attribution in results and a read-only `readProjectManifest`.
    - `@rdd-toolkit/agents` holds the contract, the registry (`claude-code` only), detection, agent start and the only process-executing module.
    - The CLI adds `init --agent`, `agents`, `agent` and a signal-relay command mode.
  - **Test Pyramid:** User-Facing Feature with six scenarios, SC-001 to SC-006. Real-agent checks R-1 to R-7 run only on explicit request; R-4 and R-5 call the model and need separate approval.
  - **Sandbox recommendation:** Skip (no interactive UI).
- **Product Owner decisions needed before Plan approval (plan §0.6):**
  - **D-1:** install the `CLAUDE.md` pointer with the exact bytes `@AGENTS.md` and LF. Claude Code before 2.1.277, including the installed 2.1.97, does not read `AGENTS.md`.
  - **D-2:** record the pointer with kind `template`; the manifest format stays 1.
  - **D-3:** a narrow exception in the `tools/methodology` guard for the adapter's two literals.
  - **D-4:** refuse a prompt that is a single lowercase word. Claude Code's parser runs such a prompt as one of its own commands even after `--`, for example `update`.
  - **D-5:** exactly-once signal delivery cannot be achieved on two residual paths (Node offers no `setpgid` or `tcsetpgrp`).
  - **D-6:** the built-in `/plan`, `/tasks` and `/sandbox` versus the project skills, unverified on 2.1.97, to be checked in R-3. *(Resolved by methodology 2.0.0; see the revision 2 entry above.)*
  - Proposed specification clarifications C-1 to C-7 are not yet applied to `01-spec.md`.
- **2026-12-06: the Product Owner approved `01-spec.md` revision 2 (25 FR, 22 AC), including the amendments listed in its §11. Specify is `Completed`.** Next stage: `/plan`, not started. Where an earlier note below says the specification is not yet approved, this entry supersedes it.
- 2026-12-06: Story registered in `v1`. First draft of `01-spec.md` covered Claude Code and Gemini CLI (27 FR, 23 AC). It was never approved and is superseded by revision 2.
- **2026-12-06 Product Owner decision (scope):** RDD Toolkit v1 officially supports **Claude Code only**. Gemini CLI is removed from Story 004 and from the v1 release requirements. Agent Independence stays a constitutional and architectural principle. A shared, extensible Agent Adapter Contract is defined with Claude Code as its only production adapter, and extensibility is verified by a lightweight test-only adapter. No speculative abstractions, configuration or infrastructure for future agents. Gemini CLI, Codex and others may come in future versions; no Story is registered and no version is assigned. `RDD-TOOLKIT-ROADMAP.md` was updated accordingly (product constraint, Story 004 action, specification prompt and acceptance gate). Historical Story 002 documents that mention other agents are left unchanged.
- **2026-12-06 Product Owner decisions on the first draft's open questions:**
  - OQ-1 approved: explicit, non-interactive selection; `--agent <ids>` and `rdd agents` are kept as extensible interfaces.
  - OQ-2 superseded by the Claude-only scope (Gemini invocation question no longer exists).
  - OQ-3: verify how Claude Code loads `AGENTS.md` in Plan; any adapter-owned `CLAUDE.md` pointer needs the Product Owner's approval of its exact content in Plan.
  - OQ-4 approved: adding integrations to an initialized project stays outside this Story.
  - OQ-5 revised: installation is independent of local agent availability, so Claude Code files can be installed when Claude Code is not installed. Consequently `rdd init`, including selection and dry runs, executes no external process; detection belongs only to `rdd agents` and `rdd agent`.
  - OQ-6 approved: keep `rdd agent <id> [--prompt <text>]` and the shared invocation description.
  - OQ-7 approved: detection is executable lookup plus a bounded `--version` query.
  - OQ-8: only the amendments needed under the revised scope are approved (spec §11).
- **Superseded first-draft requirements** (removed or replaced in revision 2): all Gemini CLI requirements and acceptance criteria; multi-agent combinations (union, order independence, one agent's conflict blocking another's files); refusal of `init --agent` when the agent is unavailable and detection during `init` (now none); the amendment to Story 003 FR-019.1 (now unnecessary, since `init` still runs no child process).
- **Revision 2 additions** requested by the Product Owner: a trust-boundary table separating Toolkit guarantees from external executable behavior; signal, process-group and lifecycle requirements (FR-019); safe prompt delivery (FR-020); a mandatory Claude Code compatibility investigation in Plan (FR-024); alignment of listings, preserved directories and C-6 with Story 003; a rule that mock-based tests are never presented as proof of real compatibility.
- Revision 2: 25 FR, 22 AC, 10 BR, 9 NFR. Plan, Sandbox, Tasks and implementation have not started; no real-agent experiment was run for this revision. Nothing is committed.
- Mandatory Plan investigations (each returns to the Product Owner if the result differs from the specification's assumption): `AGENTS.md` loading and the pointer file; safe prompt delivery; exactly-once signal delivery; Skills discovery, invocation and trust prompts.
- Product Methodology and Show-Runners: none apply. Issue pointers: none registered; `Q-001` unrelated; `Q-002` (Resolved) reused through clarification C-6; no Known Behavior applies.
- Facts from the first draft's research that still apply: the distributed skills are agent-neutral (frontmatter `name` and `description` only, relative links three levels up); Claude Code is installed on the development machine (2.1.97); real agents keep state and login under the home directory, so real-agent checks cannot use an isolated home.

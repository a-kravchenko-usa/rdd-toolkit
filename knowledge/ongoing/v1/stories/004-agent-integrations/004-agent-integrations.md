# 004-agent-integrations

- **Name:** AI Agent Integrations
- **Version:** v1

## Relevant tags

- `+product/cli.md`
- `+product/project-initialization.md`
- `+technical/project-initialization.md`
- `+technical/workspace-architecture.md`
- `+methodology/distributed-methodology.md`
- `+methodology/installed-methodology.md`
- `+testing/test-infrastructure.md`

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed | [01-spec.md](./01-spec.md) |
| 2. Plan | Awaiting Approval | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Not Started | |
| 4. Tasks | Not Started | |
| 5. Implement | Not Started | |
| 6. Reconcile | Not Started | |

## Key Decisions / Open Questions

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
  - **D-6:** the built-in `/plan`, `/tasks` and `/sandbox` versus the project skills, unverified on 2.1.97, to be checked in R-3.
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

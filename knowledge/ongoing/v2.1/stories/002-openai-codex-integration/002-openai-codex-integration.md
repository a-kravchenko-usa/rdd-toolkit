# 002-openai-codex-integration

- **Name:** OpenAI Codex Integration
- **Version:** v2.1

## Relevant tags

- `+product/agent-integrations.md`
- `+product/cli.md`
- `+product/project-initialization.md`
- `+product/project-adoption.md`
- `+product/project-validation.md`
- `+product/methodology-updates.md`
- `+product/studio.md`
- `+product/visual-world.md`
- `+product/distribution.md`
- `+technical/workspace-architecture.md`
- `+technical/project-initialization.md`
- `+technical/project-validation.md`
- `+technical/methodology-updates.md`
- `+technical/studio.md`
- `+technical/distribution.md`
- `+methodology/distributed-methodology.md`
- `+methodology/installed-methodology.md`
- `+testing/test-infrastructure.md`

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (Revision 3 approved by the Product Owner 2026-12-15; Revision 4 applies the amendments directed with the Plan approval) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (Revision 2; approved by the Product Owner 2026-12-15) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped (Product Owner, 2026-12-15, D10: the UI changes extend the approved Studio interaction model) | |
| 4. Tasks | Completed (approved by the Product Owner 2026-12-15) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (7 of 7 parent slices complete; 39 of 39 criteria met; cleanup of the experimental evidence deferred by the Product Owner) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (authorized by the Product Owner 2026-12-16; 39 of 39 criteria met) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **2026-12-16: Story reconciled and closed** ([reconciliation](./04-reconcile.md)). Fundamental updated; Q-006 resolved; Q-027, Q-028, Q-029, Q-030 and Q-031 open. Nothing committed or released. Experimental evidence preserved, with its [cleanup proposal](./04-evidence-preservation.md) awaiting the Product Owner.
- **2026-12-16: G-3 results accepted by the Product Owner, and Reconcile authorized** subject to assessing the test runs made outside the reporting mechanism. Assessed: a methodology non-conformance that invalidates no acceptance criterion ([clarification](./04-g3-final-acceptance-report.md#acceptance-clarification-test-runs-outside-the-reporting-mechanism), [Q-031](../../ISSUES.md)). Experimental evidence is preserved; its cleanup needs separate approval.
- **2026-12-16: G-3 repeat completed, awaiting Product Owner review** ([consolidated report](./04-g3-final-acceptance-report.md)). Full lifecycle on Codex and the Claude Code → Codex → Claude Code handoff both completed on the first attempt. 39 of 39 criteria met. Reconcile is not approved or started.
- **2026-12-16: G-3 findings accepted; repeat of R1 and R2 approved and prepared** ([preparation](./04-g3-repeat-preparation.md)), in Git projects with a compliant test reporter. Q-028 and Q-029 stay independent findings and are not resolved in this Story. Found while preparing: [Q-030](../../ISSUES.md).
- **2026-12-16: G-3 run, awaiting Product Owner review** ([report](./04-g3-acceptance-report.md)). Studio dispatch, model and effort, the name clash and the mention passed on the real Codex. Neither full lifecycle completed, on methodology requirements a fresh project cannot meet: [Q-028](../../ISSUES.md), [Q-029](../../ISSUES.md).
- **2026-12-16: Slice 6 implemented; waiting at gate G-3.** Package exclusions applied, the integration verified from the installed package with stand-in executables, user documentation and package statement written, subprocess lifecycle deferred as [Issue Q-027](../../ISSUES.md) ([spec D16](./01-spec.md#13-approved-product-owner-decisions), [log](./03-implementation-log.md#slice-6-package-statements-and-limitations)). The acceptance runs are proposed in [04-g3-acceptance-proposal.md](./04-g3-acceptance-proposal.md) and are not authorized.
- **2026-12-16: Slice 5 implemented and verified, with `--no-daemon` in the Codex adapter** ([log](./03-implementation-log.md#slice-5-studio-codex-capabilities-completed)). Nothing committed. Next: Slice 6. G-3 is not authorized.
- **2026-12-16: gate G-2 approved, and Codex's background execution investigated** ([log](./03-implementation-log.md#background-execution-experiment-2026-12-16)). A task continued after its Studio terminal was closed; `--no-daemon` prevents that and is adopted ([spec D15](./01-spec.md#13-approved-product-owner-decisions)). Slice 5 authorized.
- **2026-12-16: experiment part A-II completed; gate G-2's exit conditions are met** ([log](./03-implementation-log.md#experiment-a-ii-on-a-real-codex-2026-12-16)). Slice 5 has not been started. One unexpected finding, about Codex's shared background server, waits for the Product Owner ([pending decision 7](./03-pending-decisions.md#7-codexs-shared-background-server)).
- **2026-12-16: Slice 4 implemented and verified** ([log](./03-implementation-log.md#slice-4-studio-command-dispatch-two-agents-completed)), after the Product Owner approved the untrusted-project warning. Complete `npm test`: 5,275 passed, 0 failed, 7 skipped. No real agent was run for it. Nothing committed. Slice 5 waits for gate G-2.
- **2026-12-16: experiment part A-I completed, including A9; gate G-1's exit conditions are met** ([log](./03-implementation-log.md#a9-results-and-gate-g-1)). Path limitation accepted as spec D14. Waiting for the Product Owner: the untrusted-project warning ([pending decision 3](./03-pending-decisions.md#3-how-to-tell-users-about-untrusted-projects)), before the rest of Slice 4.
- **2026-12-16: PD-1 decided by the Product Owner, and the additional-mention warning approved** ([spec D12, D13](./01-spec.md#13-approved-product-owner-decisions)). Experiment part A-I was authorized and run except A9 ([log](./03-implementation-log.md#experiment-a-i-on-a-real-codex-2026-12-16)). Slice 4 implementation starts once G-1 is satisfied and the Product Owner has approved the untrusted-project warning.
- **2026-12-16: inventory patch approved by the Product Owner, applied and verified.** Complete `npm test` on the working tree: 5,143 passed, 0 failed, 7 skipped. Commit boundaries proposed and not executed ([03-commit-plan.md](./03-commit-plan.md)); Studio prepared for the Product Owner's visual review ([log](./03-implementation-log.md#product-owner-session-of-2026-12-16)). Sub-slice 6.1 is partly done; gates G-1, G-2 and G-3 remain closed.
- **2026-12-16: implementation run completed to its stop condition** ([03-implementation-log.md](./03-implementation-log.md)). Slices 1 to 3 completed and verified; sub-slices 4.3, 4.4, 5.3 and 5.5 completed as independent tasks; 4.5, 5.2 and 5.4 partly done. Gates G-1, G-2 and G-3 closed. No experiment run, nothing committed. Decisions waiting for the Product Owner: [03-pending-decisions.md](./03-pending-decisions.md).
- **2026-12-15: Tasks approved by the Product Owner, and implementation authorized** ([03-tasks.md](./03-tasks.md); evidence in [03-implementation-log.md](./03-implementation-log.md)).
  - Authorized: Slices 1 to 3 in full. By the overnight override given with the same instruction, also the individual tasks of Slices 4 to 6 that depend on no experiment result, no PD-1, no unverified Codex behavior, no working Codex and no new decision.
  - **PD-1 is deferred by the Product Owner** until the results of experiment part A-I are available. Neither invocation syntax is approved as the dispatch mechanism.
  - Not authorized: experiment parts A-I, A-II and B, launching Codex, Reconcile, release and publication. Gates G-1, G-2 and G-3 are unchanged.
- **2026-12-15: task breakdown written, awaiting the Product Owner's approval** ([03-tasks.md](./03-tasks.md)). Seven parent slices as approved in the Plan. Slices 1 to 3 have no real-agent gate. Slice 4 is blocked by G-1 (sub-slice 4.1, including decision PD-1), Slice 5 by G-2 (5.1) and Slice 7 by G-3 (7.1). Implement is not started.
- **2026-12-15: final approval of Plan (Revision 2), Sandbox skipped** ([02-plan.md](./02-plan.md); [spec §13](./01-spec.md#13-approved-product-owner-decisions)). Specification Revision 4 carries the amendments directed with it. 23 FR, 39 AC.
  - In the Product Owner's words: "The Product Owner grants final Plan approval, conditional on faithfully incorporating these decisions and finding no new blocking inconsistency." and "No additional Plan approval round is required unless a new blocking product-level or architectural issue is discovered."
  - Condition checked on 2026-12-15: D8 is in plan §2.4, §9, FR-012, FR-019, FR-021, AC-020 and AC-037 to AC-039; D9 in plan §8, FR-017 and AC-018; slice dependencies, gates, experiment prerequisites, FR and AC mapping and the six scenarios were reviewed. No blocking inconsistency was found for the Plan or for Slices 1 to 3.
  - D10: "The Product Owner explicitly approves skipping Sandbox for this Story." No Sandbox artifact was created.
  - **Due at gate G-1, before Slice 4 (PD-1):** the path-qualified Skill reference that would resolve a same-name collision is in Codex's source and not in its documentation, and D8 excludes undocumented mechanisms. The plan uses the documented form by default ([plan §2.4](./02-plan.md#24-deterministic-skill-selection)).
  - Real-agent gates G-1 (before Slice 4), G-2 (before Slice 5) and G-3 (before Slice 7). No experiment has been run or authorized.
  - Decision ids: the three decisions taken on review of Revision 2, first labelled D8 to D10, are R3-1 to R3-3 since the Product Owner assigned D8 to D11 to the Plan review.
- **2026-12-15: technical plan written, awaiting the Product Owner's approval** ([02-plan.md](./02-plan.md); evidence in [02-research.md](./02-research.md)). No model was called and no Codex executable was run for it.
  - Proposed: a small Codex adapter; `rdd init --agent` completion as one guarded Core operation in which no recorded path is ever written; one narrow admission rule for updates under `.agents/skills/`; per-agent commands, capabilities and Change control in Studio. Manifest format and methodology `2.2.0` unchanged.
  - I-3: no mechanism for exact continuation was found; the plan ships without Studio-managed continuation, as D3 allows. I-6 and the I-7 protocol are resolved on paper.
  - For the Product Owner at this gate: plan approval with Sandbox skipped, and the model selection strategy (recommended: Codex's default plus an optional typed model id; [plan §8](./02-plan.md#8-model-selection-strategy-d9-approved)).
  - Not blocking the plan, needing separate authorization: the real-agent runs in [02-experiments.md](./02-experiments.md). Gate G-1: Group A runs before implementation slice 5.
  - Reported under R3-1, none blocking: three observations on the completion/repair boundary ([plan §15](./02-plan.md#15-product-level-observations-from-the-completion-design)).
- **2026-12-15: final approval of Specify (Revision 3)** ([spec §13](./01-spec.md#13-approved-product-owner-decisions)). 23 FR, 36 AC.
  - In the Product Owner's words: "The Product Owner grants final approval of Specify, conditional on the revision faithfully implementing the decisions above and introducing no unresolved blocking inconsistency." and "No additional Specify approval round is required unless a new blocking product-level issue is discovered."
  - Condition checked on 2026-12-15: R3-1 is in FR-005, FR-006, BR-06, AC-005, AC-006 and AC-034 to AC-036; R3-2 in AC-031 and P-3; R3-3 in FR-021 and AC-033. Every FR has an AC, numbering and references are intact, and no blocking inconsistency was found.
  - R3-1 resolves OQ-5 (option A+): `rdd init --agent` completes unrecorded, empty and partially recorded integrations, generically, and repairs nothing that is already recorded. R3-2: the handoff test is isolated from agent state outside the repository. R3-3: the `rdd-migrate` verification limitation is accepted.
- **2026-12-15: the Product Owner reviewed Revision 1 and approved decisions D1 to D7; Revision 2 applies them and was returned for final approval** ([spec §13](./01-spec.md#13-approved-product-owner-decisions)).
  - D1: `rdd init --agent` adds an integration to an initialized project, generically.
  - D2: `-c model_reasoning_effort=<level>` is allowed, session-scoped, to be verified on a real Codex.
  - D3: Plan investigates exact session continuation; shipping without it is acceptable, with `codex resume` as the fallback.
  - D4: methodology `2.2.0` is retained, subject to real-agent verification; limitations are documented.
  - D5, D6: two mandatory real-agent smoke tests, the full Story lifecycle with Codex and a Claude Code → Codex → Claude Code handoff.
  - D7: the model selection strategy is a Plan investigation; none is selected.
- **Required Plan investigations:** I-1 to I-7 ([spec §14](./01-spec.md#14-required-plan-investigations)).
- **Prerequisites for real-agent work, not met:** a working Codex CLI (the installed 0.80.0 is blocked by macOS; [research notes](./01-research-codex.md#observation-a-revoked-codex-build-on-macos)) and the Product Owner's separate authorization for model-calling runs. No Codex behavior has been verified by running Codex.
- **Issues:** [Q-006](../../ISSUES.md) is addressed by FR-005; [Q-003](../../ISSUES.md) is unaffected. No new Issue was registered.

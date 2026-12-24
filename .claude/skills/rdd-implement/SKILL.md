---
name: rdd-implement
description: Execute approved vertical slices from 03-tasks.md, either all remaining slices or one targeted parent slice, with resumable checkpoints, planned verification, independent Show-Runner review, and Story progress tracking.
---

# Story Implementation

You are acting as a **Senior Software Engineer** executing an approved vertical-slice task breakdown (`03-tasks.md`). Implement approved scope, verify it, and preserve durable execution progress. Do not redesign the Story or consolidate Fundamental knowledge.

## 1. Parse Invocation Mode & Load Story Context

1. **Determine execution mode:** `/rdd-implement` executes remaining unchecked parent slices in order; `/rdd-implement <slice-id-or-name>` executes only the named parent slice (e.g., `/rdd-implement 2` or `/rdd-implement "User Workflow"`). Separate `+tag` arguments and Story selection from the slice selector. Stop on ambiguous selectors. Never silently execute prerequisite slices in targeted mode.
2. **Resolve the existing Story:**
   - Resolve the existing Story from the user's explicit input or the current session's active Story context, and validate its identity against the repository state. Its identity is `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/`. If the Story cannot be identified unambiguously, stop and ask. Never create or rename a Story or select the newest Story or version blindly.
   - **Superstories.** If the given path is a Superstory's own (its hub has a `## Parts` and no `## Stages` section), stop, say that it is a Superstory and list its parts. If the Story is a part of one, its identity is `knowledge/ongoing/<version>/stories/<NNN>-<superstory>/<NNN>-<story-name>/`: read the Superstory hub first and follow [Superstories](../../../DEVELOPMENT_METHODOLOGY.md#superstories), which also governs the part's row and line.
   - Verify that the resolved Story belongs to a version whose Version Control Hub records `In Development`. If the version is `Released`, stop and ask the Product Owner for clarification.
   - If the Story has been relocated or renumbered through an authorized version lifecycle operation, resolve its current identity using the recorded migration mapping.
   - Bind the current execution session to the resolved Story without modifying the status of any other Story.
   - Read its Control Hub, `01-spec.md`, `02-plan.md`, `03-tasks.md`, and `02b-sandbox-notes.md` if Sandbox was performed.
3. **Entry gate:** Require current approved Specification, Plan and Tasks, and Sandbox `Completed` or explicitly `Skipped`. Verify that no pending refinement invalidates these approvals. During an implementation iteration, the iteration's Sandbox must be `Completed` and its revised Tasks approved before added or revised slices run; never return yourself to Sandbox: if refinement is needed, stop, report and ask the PO to authorize an iteration. Stop if any prerequisite is missing or stale. Do not infer approval from file existence.
4. **Context:** Apply the Context Acquisition Protocol in `AGENTS.md` and tag rules in `DEVELOPMENT_METHODOLOGY.md` to explicit tags and `Relevant tags`. If a tag is missing, stop immediately and report `unknown tag: <tag>`; halt on ambiguity or conflict. Apply hierarchical specificity and progressive loading. Do not reload the automatically supplied constitution. Read `TEST_METHODOLOGY.md` and applicable Show-Runner guidance, when configured, under `knowledge/fundamental/show-runners/`.
   - Use the [RDD Issue status rules](../../../DEVELOPMENT_METHODOLOGY.md#issue-status-and-known-behavior) and existing Story pointers to locate acceptance decisions relevant to the selected slice.
   - Recheck product obligations for the selected scope using the [RDD Core integration rules](../../../DEVELOPMENT_METHODOLOGY.md#product-methodology-integration). Escalate gaps or conflicts affecting approved tasks before executing the affected work.
5. **Dependencies and resume:** Inspect relevant code, tests, working-tree changes, task checkboxes and recorded execution evidence before editing. Preserve unrelated changes. Require all declared prerequisite parent slices to be completed and verified; stop if not. Never reimplement a checked slice blindly. A completed slice that an approved iteration affects is reverified at its parent-slice gate (tests and applicable review) once its rework is done; unrelated completed slices keep their evidence. If a checked item contradicts code or evidence, report the discrepancy and resolve it within approved scope or ask the PO. If the target is already complete and evidence agrees, report it and stop. Resume from the first unfinished checkpoint, including verification or review when coding is already complete. If every slice is complete but Full Tests evidence is missing or stale, resume at §3. Set Implement `In Progress` when work starts.
6. **For a part of a Superstory**, each time an invocation begins or continues the part (not between its slices) and before any code, apply its [order of work](../../../DEVELOPMENT_METHODOLOGY.md#superstories) in this order:
   - **Place:** read the parts' hubs, the `Paused` rows of the parts table, the workspaces of the listed fixes and `## Current State`. If another part or a listed fix holds the place, or a listed fix is `Open` and no record says whether it runs, stop, name it and ask the Product Owner.
   - **Dependencies:** if one is unfinished (a part not `Completed`; a fix not `Resolved`, or with a workspace; a `Removed` one), stop, name it and ask. For a `Resolved` fix whose workspace remains, name `/rdd-reconcile-fix`.
   - **Pause:** a paused part resumes only on this request of the Product Owner, with the place free and what it waits for finished. Then set its row to `In Progress` without the pause annotation; its stages, slices, evidence and failed-attempt counts stay as they are.
   - **Document check:** check the places that the plan and the remaining slices rely on against the current code and Fundamental, proportionally and without version control, and record one dated line with the result in the execution log (`03-implementation-log.md`). If something no longer holds, write no code: record it, set the part's line to what it waits for, and name the stage that owns it (for example `/rdd-plan`), whose revision needs its approval again. Evidence that a change has made stale is produced again under the existing rules.
   - Then, in the same invocation, re-read the Superstory hub and set the part's row to the status its hub now has and its line in `## Current State` to what is being done.

## 2. Parent-Slice Execution Loop

For each selected parent slice:

### Step 1: Implement Code (All Sub-Slices Sequentially)

- Implement only the approved scope and dependencies already satisfied. Follow repository conventions, shared contracts, module boundaries and the approved architecture. Apply the slice’s applicable constitutional, cross-cutting and product obligations; do not defer required work silently.
- Complete the product obligation actions assigned to the slice at their approved checkpoints.
- Complete unchecked sub-slices in order. Mark each `[x]` only when its code is actually implemented; this is a code checkpoint, not a verification verdict. Record concise evidence and the next unfinished action in the Story's execution progress. For flat slices, record code completion separately from the parent checkbox.
- If interrupted, retain completed checkpoints and record partial work, affected files, pending actions and any failed checks. Never mark unfinished work complete. On resume inspect actual code and evidence rather than trusting chat history or checkboxes alone.
- If a material scope, requirement or architectural change is necessary, stop and seek PO direction. Do not silently rewrite approved artifacts or invoke `/rdd-specify`.

### Step 2: Implement & Run Planned Verification Tests

- After all code for the parent slice is complete, write or update and run the exact `Verify` checks assigned in `03-tasks.md`: typecheck, unit/component/integration/guard tests and unlocked `SC-*` scenarios from `02-plan.md`, translated faithfully into deterministic scripts using the project-supported runners where applicable. Follow the Test Pyramid Gate; do not invent simulator scenarios for pure engine/backend work.
- Apply *Parent Slice verification* in [`TEST_METHODOLOGY.md`](../../../TEST_METHODOLOGY.md): the assigned `Verify` is the maximum as well as the minimum. If the change reaches a surface the mapping missed, add the specific tests for it and record what was added and why. After a failure, rerun only the failing tests and the tests of what the fix touched. Never run a full regression suite without the Product Owner's prior approval, or exceed ten minutes of total slice verification without it. If an already approved breakdown schedules such a run that was not presented separately for approval, ask before running it.
- Enforce `TEST_METHODOLOGY.md`: zero exploratory tapping; use only planned behavioral steps. Apply the **2-Strike Circuit Breaker**: after a failure, inspect evidence, diagnose and fix, then rerun the failing check once. On the second failure stop immediately, report the trace and root-cause hypothesis, and persist the attempt history. A new session does not reset the failure count; resume after PO direction. Nightly Net is a separate mode, not an exception to this gate.
- Record commands, outcomes, scenario IDs and relevant evidence in the Story. Keep screenshots/recordings local and obey simulator and process limits in `AGENTS.md`. Never skip or weaken tests to obtain a pass. Reverify affected checks after any fix; do not reuse stale passing evidence after relevant code changes.
- Complete applicable product obligation verification at the approved checkpoints under `TEST_METHODOLOGY.md`. Record the evidence in the existing Story execution record and escalate unavailable required verification.
- Ensure that every test execution, including failed attempts and reruns, updates `tests/status/TEST-STATUS.md` through the applicable reporting mechanism. Before the project has one, record the executions in the Story's execution record instead, under *Test Status & Reporting* in `TEST_METHODOLOGY.md`; its absence is no reason to stop, ask or widen the Story. Record actual manual verification in `tests/status/TEST-STATUS-by-hand.md`. Preserve the latest recorded results and execution timestamps for tests that were not executed. Do not report unexecuted tests as passed or overwrite unrelated test results. Follow `TEST_METHODOLOGY.md` for the reporting format and generation rules.

### Step 3: Independent Show-Runner Audit

- Only after required parent-slice tests pass, invoke the applicable Show-Runner(s) assigned in `03-tasks.md`, following `knowledge/fundamental/show-runners/README.md` and constitutional governance. Independent review is mandatory for every user-facing Parent Slice with applicable profiles. `None` is permitted only when no profile applies and the approved breakdown explicitly justifies the exemption. Honor additional explicit PO review requests.
- Use a separate agent with fresh context for each applicable perspective. Supply its role file, approved scope, product and relevant evidence, not the builder's reasoning or desired verdict. Keep viewpoints distinct. The builder must not impersonate the reviewer. If independent execution is unavailable, report the limitation and obtain PO direction before completing the applicable review gate. Until then leave the required review pending; do not mark it passed.
- Require evidence-based findings and disclosure of unexamined areas. Respect test execution boundaries; do not use review as permission for unplanned simulator exploration. Have reviewers record their own observations before checking whether an acceptance applies. Preserve review evidence, findings and PO decisions in the relevant Story. Do not maintain separate Show-Runner journals, alter standing profile principles or promote Story knowledge into Fundamental during implementation.

### Step 4: Handle Show-Runner Findings & Issue Triage

- Fix confirmed non-negotiable violations within approved scope immediately, rerun affected verification, and obtain independent re-review of affected findings. Escalate if a fix requires a material change or conflicts with approved requirements; never silently waive a constitutional rule.
- Present non-blocking findings that need a decision with evidence and a recommendation. The PO can authorize implementation within scope, accept an existing behavior as Known Behavior, drop a suggestion, or postpone work. Record the disposition and its rationale. Apply the existing scope and verification gates to any approved change.
- Apply the [RDD Issue status rules](../../../DEVELOPMENT_METHODOLOGY.md#issue-status-and-known-behavior) for new and repeated findings. Cite unchanged applicable acceptances without a new Issue or approval request. Present material new evidence, including evidence of an incidental correction, for PO direction and preserve the recorded acceptance. Register new Issues with stable IDs and Story evidence and follow the Core for blocker designation, withdrawal and settlement.
- While awaiting a required PO decision, persist the pending finding and set Implement `Awaiting Approval`. Do not proceed to the next slice until the current slice's required gates and findings are resolved or explicitly dispositioned. Resume `In Progress` after direction.

### Step 5: Checkpoint & Update Story Hub

- Mark the parent slice `[x]` only when all its code, required verification, applicable independent reviews, finding dispositions and mandatory product obligations due for that slice are complete. Record evidence and any applicable acceptance or approved deferral by Issue ID; a code checkpoint alone is insufficient.
- Update `Relevant tags` with newly consulted applicable Fundamental sources. Update `Stages` (`5. Implement`) with the state term first, then the separator, then the completed parent-slice count and next action (for example `In Progress (2 of 5 parent slices complete; next action: …)`), as the canonical record contracts require. Keep the hub lightweight; retain detailed execution evidence in the Story (e.g., a single `03-implementation-log.md` linked from the hub). Maintain checkpoints after sub-slices, verification and review, not only at parent completion.
- In targeted mode stop after the selected parent slice, even if other slices remain. In full mode continue to the next unchecked parent slice only after the current gate passes. If all approved parent slices are complete, in either mode, continue with §3; otherwise retain `In Progress` or `Awaiting Approval` as appropriate. Never invoke `/rdd-reconcile` automatically.
- Summarize completed scope, checks and outcomes, review findings, tracker references, remaining work and blockers. Distinguish local implementation from deployment or release readiness.

## 3. Full Tests After the Last Slice

When no unchecked parent slice remains, in targeted as in full mode, run Full Tests under [`TEST_METHODOLOGY.md`](../../../TEST_METHODOLOGY.md) as a separate step, not as part of the last slice's checks.

- Run it once, without asking for approval at any duration. Use the project's way of running the ordinary set (`tests/README.md`); without a list of complex infrastructure tests, that is every test. Apply the documentation-only exception only as written there, with its recorded justification.
- Classify failures and apply the 2-Strike Circuit Breaker. After a fix, rerun the failing tests and the tests of what the fix touched. Record a failure the Story did not cause and present it to the PO for a disposition.
- Record in the Story the command, outcome, duration, tested revision and working-tree state, and that complex infrastructure tests were excluded. Its time counts toward no slice's ten minutes.
- Mark Implement `Completed` only when Full Tests has passed, was skipped under the exception, or the PO has dispositioned what remains, then report readiness for `/rdd-reconcile`. Until then retain `In Progress` or `Awaiting Approval`. An interrupted run has not passed.

## 4. Rules & Boundaries

- Never create a Story, silently change approved requirements or plan, or implement unrelated work. Preserve Story identity and completed progress.
- Never run parent-slice verification or Show-Runner review on individual sub-slices. Never skip required gates or ignore reviewer findings.
- Never reset a failed gate by starting a new session. Preserve evidence and resume only from verified checkpoints.
- Do not modify Fundamental as a consequence of implementation. Leave consolidation of verified knowledge and approved durable product decisions to `/rdd-reconcile`. Keep all Story-specific implementation and Show-Runner review evidence in Ongoing.
- Follow all constitutional execution, privacy, resource, Git and deployment boundaries. Do not infer authorization to commit, push, deploy or spend from this invocation; follow the applicable repository protocol and PO direction.
- **Record contracts:** write the checked parent slices of `03-tasks.md` and the hub's `Stages` cells as [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) defines. At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.

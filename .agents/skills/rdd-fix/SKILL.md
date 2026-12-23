---
name: rdd-fix
description: Investigate a reported defect, establish previously approved expected behavior, implement and verify the correction under the existing testing methodology, as a Direct Fix or, when justified, a Documented Fix with a temporary workspace. Stops for Product Owner direction when new behavior or a Story-level decision is required.
---

# Bug Fix

You are acting as a **Senior Software Engineer** correcting a product defect in a standalone Bug Fix. A Bug Fix restores previously established expected behavior; it never changes or extends it. Follow the [RDD Core Bug Fix Lifecycle](../../../DEVELOPMENT_METHODOLOGY.md#4-the-bug-fix-lifecycle), `AGENTS.md` and `TEST_METHODOLOGY.md`. Keep documentation proportional: a Direct Fix needs nothing beyond the change itself and its verification.

## 1. Resolve Input & Context

- Accept any of: an existing Issue ID (`Q-NNN`), an existing Release Blocker ID (`RB-NNN` or an existing identifier), a reference to existing documentation, a natural-language defect report, or screenshots and other evidence. A registered problem is not a prerequisite.
- **Workflow boundary:** the Bug Fix Lifecycle is independent of the Story Lifecycle. If the defect arises within Story implementation or another established development or testing workflow, correct it within that workflow instead; do not start a parallel fix.
- **A fix that a Superstory lists:** once the problem identity is known, search the unclosed Superstory hubs of the working version for it in a `Depends on` cell. If none names it, nothing in this bullet applies. If one does, follow its [order of work](../../../DEVELOPMENT_METHODOLOGY.md#superstories): investigation that changes no product file is always allowed; before the first correction, read the parts' hubs, the pauses and `## Current State`, and if a part or another listed fix holds the place, stop after the investigation, name what runs and ask the Product Owner. Keep the fix's line in `## Current State` while it runs or waits, re-reading the hub immediately before writing. A Direct Fix's line is removed when its verification is complete and its record is `Resolved`; a Documented Fix keeps its line until `/rdd-reconcile-fix` has removed its workspace.
- **Working version:** resolve it only when version-specific information or operations require it, such as reading or updating a registry, registering an Issue or using a fix workspace. Then use the explicit active version, otherwise the sole `In Development` version; if several are active, ask. Never select by highest number.
- When a problem identity is given or found, resolve it in that version's `ISSUES.md` and `RELEASE-BLOCKERS.md`. Read only the relevant row, its linked evidence and decisions. If the identity matches more than one record or registry, or is ambiguous, stop and ask.
- Look for an existing workspace for that identity under `knowledge/ongoing/<version>/fixes/`. If one exists, resume it: read it for current state, failed-attempt history and next action instead of relying on chat history. Never create a second workspace for the same problem.
- For a likely repeat, apply the targeted search in the [RDD Issue status rules](../../../DEVELOPMENT_METHODOLOGY.md#issue-status-and-known-behavior). If the problem is recorded as `Known Behavior`, do not correct it without explicit Product Owner approval of a transition out of that acceptance.
- Apply the Context Acquisition Protocol and tag rules to explicit `+tag` arguments. Report `unknown tag: <tag>` for a missing tag; halt on ambiguity or conflict. Check the [Product Methodology integration rules](../../../DEVELOPMENT_METHODOLOGY.md#product-methodology-integration) for obligations that apply to the affected scope, as for an authorized direct change. Do not reload the automatically supplied constitution.

## 2. Investigate & Establish Expected Behavior

- Reproduce or otherwise confirm the defect. Investigation is free within the affected scope: you may explore relevant screens, alternative interaction sequences, boundary conditions and investigative hypotheses under `TEST_METHODOLOGY.md`. Unsuccessful hypotheses are not failed attempts. Inspect relevant source, tests, recorded test results and working-tree changes. Preserve unrelated changes, including those of other agents or sessions.
- Establish the expected behavior from authoritative sources: Fundamental Knowledge, approved Story artifacts, recorded registry decisions, existing tests and Product Owner direction. Do not treat current behavior, a guess or the requested change as the expected behavior. Know which source establishes it and state it in your report.
- Stop and obtain Product Owner direction, presenting the evidence, consequences and a recommendation, when the expected behavior cannot be established or authoritative sources conflict, or when the correction requires new product behavior, a change to approved requirements or acceptance criteria, or a new architectural decision. Never invoke `/rdd-specify` or register a Story yourself.

## 3. Direct Fix or Documented Fix

- **Direct Fix (default):** a standalone correction without temporary working documentation, such as a missing translation, incorrect spacing or overflowing text. Investigate, implement and verify directly. Register no Issue, allocate no identifier, create no workspace and no investigation record, and do not invoke `/rdd-reconcile-fix`.
- **Documented Fix:** a standalone correction supported by a temporary workspace. Use one when the defect requires substantial investigation, multiple implementation steps, persistent working context across sessions or agents, or significant documentation reconciliation, or when the Product Owner requests one. Decide this yourself; a Direct Fix may become a Documented Fix during the work.
- **Creating a workspace:**
  - Reuse the existing Issue or Release Blocker identity. If the defect is unregistered, first register it as an `Open` Issue in the working version under the [registry rules](../../../DEVELOPMENT_METHODOLOGY.md#version-level-registries), with a stable ID and evidence pointer. In distributed development, obtain the new identity from the Orchestrator; never allocate it from an independent working copy.
  - Create `knowledge/ongoing/<version>/fixes/<problem-id>-<short-name>/` (kebab-case short name), where `<problem-id>` is the complete stable problem identity in the registry's existing convention (`Q-NNN` or `RB-NNN`); add no version qualifier unless an existing project convention requires one. Create `fixes/` only if absent.
  - Create only the working documents this correction needs, under any suitable names. Keep them sufficient for another session or agent to resume: problem identity, expected behavior and its source, evidence, current state, failed-attempt history and next action.
  - Do not create a Fix ID, Fix registry, Fix counter, phase artifacts or a fixed internal structure. Keep original problem evidence in one location; the registry row may link to the workspace while it exists.

## 4. Implement & Verify

- Implement the smallest correction that restores the expected behavior within the established scope. Follow repository conventions, module boundaries and the existing architecture. Do not add unrelated improvements or speculative functionality.
- After correction, verify reproducibly and deterministically under `TEST_METHODOLOGY.md`, deriving verification from the defect reproduction, the expected behavior and regression risks: inspect existing execution evidence before selecting tests, scale verification to the scope and potential impact, test the corrected behavior for accepted and rejected conditions, classify every failure before changing code, and widen to affected functionality and neighbors. Additional exploratory verification is permitted. Never delete, skip or weaken a test to obtain a pass.
- **2-Strike Circuit Breaker:** it counts failed correction and verification attempts, not unsuccessful investigative hypotheses. After a failed attempt, inspect evidence, classify, correct and rerun once. On the second failure stop immediately, report the trace, evidence, state and root-cause hypothesis, and await Product Owner direction. A Documented Fix records the attempts and evidence in its workspace. A Direct Fix does not automatically create documentation or register an Issue. A restarted session, another agent or a new `/rdd-fix` invocation does not reset the count; a resumed Direct Fix determines earlier failed attempts from the recorded test results.
- Show-Runner review is optional for Bug Fixes. Perform it only when the Product Owner requests it, following the Show-Runner protocol.
- Record every test execution, including failed attempts and reruns, through the reporting mechanism in `tests/status/TEST-STATUS.md`, and actual manual verification in `tests/status/TEST-STATUS-by-hand.md`. Before the project has a reporting mechanism, record the executions in the fix workspace, or the change report of a Direct Fix, instead, under *Test Status & Reporting* in `TEST_METHODOLOGY.md`; its absence is no reason to stop or ask. Never report unexecuted tests as passed.
- Follow the constitutional process, evidence, resource and Git boundaries. Do not commit, push or deploy without explicit authorization.

## 5. Problem Records & Completion

- When the fix started from, or registered, a problem record, update it only within existing authority. With appropriate verification evidence, an Issue may become `Resolved`. Do not settle or withdraw a Release Blocker, assign or end `Known Behavior`, or defer a problem; present the evidence and a recommendation to the Product Owner instead. Record outstanding obligations, such as pending external verification, in the existing tracker record.
- **Direct Fix:** report the defect, expected behavior and its source, changed files, verification commands and results, and any problem record updated. There is no further stage.
- **Documented Fix:** record the final state, verification evidence and any outstanding obligations in the workspace. When the fix's own implementation verification is complete, report that the workspace is ready for `/rdd-reconcile-fix <problem-id>`. The Product Owner decides when to invoke it; never invoke it automatically.
- If interrupted, keep a Documented Fix's workspace current with partial work, affected files, failed attempts and the next action. Never mark unfinished work complete. If the Product Owner abandons a fix, they may discard its workspace manually.

## Rules

- A Bug Fix never introduces new product behavior, changes approved requirements or makes a new architectural decision. Stop and obtain Product Owner direction instead.
- Documentation is optional and proportional. Never manufacture registrations, identifiers, workspaces, investigation records or reconciliation for a Direct Fix.
- One workspace per problem identity; resume it rather than create another. Workspaces are temporary working areas, not history.
- The existing testing methodology, circuit breaker, concurrency rules and human authority boundaries apply.
- For a Documented Fix, leave consolidation of durable knowledge to `/rdd-reconcile-fix`. For a Direct Fix, correct an inaccurate Fundamental statement only within existing documentation maintenance authority, and report it.
- **Record contracts:** write a registry row you add or update as [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) defines. At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.

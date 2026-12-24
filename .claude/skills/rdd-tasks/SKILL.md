---
name: rdd-tasks
description: Decompose the latest approved technical plan and applicable Sandbox decisions into thin, demoable vertical slices in 03-tasks.md with parent-slice verification gates. Does not modify application source code.
---

# Split Story into Tasks (Vertical Slices)

You are acting as a **Technical Lead & Delivery Planner**.

Translate the approved plan into small, independently verifiable thin vertical slices. Preserve approved requirements and decisions; do not redesign the feature or implement application code.

## 1. Resolve Tags & Load Story Context

- Resolve the existing Story from the user's explicit input or the current session's active Story context, and validate its identity against the repository state. Its identity is `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/`. If the Story cannot be identified unambiguously, stop and ask. Never create a Story or select the newest Story or version blindly.
- **Superstories.** If the given path is a Superstory's own (its hub has a `## Parts` and no `## Stages` section), stop, say that it is a Superstory and list its parts. If the Story is a part of one, its identity is `knowledge/ongoing/<version>/stories/<NNN>-<superstory>/<NNN>-<story-name>/`: read the Superstory hub first and follow [Superstories](../../../DEVELOPMENT_METHODOLOGY.md#superstories), which also governs the part's row and line.
- Verify that the resolved Story belongs to a version whose Version Control Hub records `In Development`. If the version is `Released`, stop and ask the Product Owner for clarification.
- If the Story has been relocated or renumbered through an authorized version lifecycle operation, resolve its current identity using the recorded migration mapping.
- Bind the current execution session to the resolved Story without modifying the status of any other Story.
- Read the Control Hub, `01-spec.md`, latest `02-plan.md`, and `02b-sandbox-notes.md` when Sandbox was performed. Require explicit PO approval of the current specification and plan, and Sandbox `Completed` or explicitly `Skipped`. An existing artifact alone is not approval. If a refinement is pending or an artifact is stale, stop and report the required preceding stage. Never invoke `/rdd-specify` to revise a Story.
- Apply the Context Acquisition Protocol in `AGENTS.md` and tag rules in `DEVELOPMENT_METHODOLOGY.md` to explicit `+tag` arguments and the hub's `Relevant tags`. If a tag is missing, stop immediately and report `unknown tag: <tag>`; halt on ambiguity or conflict. Apply hierarchical specificity and load relevant knowledge progressively. Do not reload the automatically supplied constitution.
- Recheck applicable obligations against the approved artifacts using the [Product Methodology integration rules](../../../DEVELOPMENT_METHODOLOGY.md#product-methodology-integration). Route gaps in the approved scope or verification to the appropriate preceding stage.
- Read `TEST_METHODOLOGY.md` and applicable Show-Runner knowledge, when configured, under `knowledge/fundamental/show-runners/`. Inspect affected code only as necessary to establish feasible slice boundaries and dependencies.
- If `03-tasks.md` already exists, read it and preserve the Story identity. If implementation has begun, change the breakdown only under an implementation iteration that the PO explicitly authorized and whose Sandbox is `Completed` (see `/rdd-sandbox`); otherwise stop and obtain PO direction. In an iteration, add parent slices (their numbers continue the existing numbering) and revise only the slices the iteration affects; never reset or reopen unrelated completed work. A completed slice that the iteration affects is reopened or followed by an explicit rework slice, as the PO approves, and the revised breakdown's coverage of `FR-*`, `AC-*` and `SC-*` is verified again. Mark Tasks `In Progress` when decomposition begins.

## 2. Decompose into Thin Vertical Slices

1. **Slice Over Layer:** Never create horizontal-only slices (e.g., all database tables followed by all UI screens), except where a pure foundational primitive is strictly required first. Each parent slice delivers a complete, demoable, verifiable increment of value appropriate to its scope.
2. **Choose List Structure by Complexity:** Use a flat list for straightforward stories and nested numbered sub-slices (`1.1`, `1.2`) for complex parent slices. Sub-slices are sequential code checkpoints, not independent delivery gates.
3. **Dependencies & Traceability:** Order parent slices by prerequisites. Declare dependencies by slice ID or `None`. Map every `FR-*` and `AC-*` to the parent slices delivering and verifying it. Preserve stable IDs for unaffected slices on revision. Include approved Sandbox decisions in the relevant scope; reference the notes rather than duplicating them.
4. **Same-Slice Completion:** Assign applicable obligations from the approved plan to each parent slice: affected data and applicable project-defined classifications (or `None`), cross-cutting and product obligations. Reference authoritative requirements and planned changes rather than copying specialized rules. Explicitly identify non-applicable obligations. If the plan lacks necessary decisions, stop and request clarification or `/rdd-plan` refinement rather than inventing them.
5. **Parent-Slice Verification Gates Only:** Attach `Verify` and `Show-Runners` at the parent level, never at sub-slice level. Under *Parent Slice verification* in [`TEST_METHODOLOGY.md`](../../../TEST_METHODOLOGY.md), specify the narrowest exact checks that prove the slice's requirements (typecheck, unit/component/integration/guard tests as applicable), named so that they run as written (suite, file or filter), the unlocked `SC-*` IDs from `02-plan.md`, and one duration estimate for the slice. A whole component suite needs a stated reason. Schedule no full regression suite, except one presented separately with its reason and estimate. Full Tests, which follows the last slice, is not a slice check and needs no approval: state its estimate once, separately, under `## After All Slices`. Follow the Test Pyramid Gate; use `None` with rationale when no behavioral scenarios are required. Do not duplicate scenario steps or invent exploratory tests. All required verification and applicable independent Show-Runner review occur after the full parent slice is implemented.
6. **Assign Relevant Show-Runners:** Independent Show-Runner review is mandatory for every user-facing Parent Slice with applicable profiles. Identify all applicable Show-Runner files for each such slice. Assign `None` only when no profile applies, with an explicit rationale. Honor additional explicit PO review requests. Follow the established independent review protocol after required parent-slice tests pass. Do not assign obsolete or invented roles.

## 3. Save `03-tasks.md` & Update Story Hub

Write or revise `03-tasks.md` inside the existing Story using this structure:

```markdown
# <NNN>-<story-name> — Tasks (Vertical Slices)

## Slice List
- [ ] **1. <Parent Slice Title>**
  - **Scope:** <Files/modules, components, interfaces and behavior delivered; Sandbox decision references if applicable>
  - **Dependencies:** <Parent slice IDs or None>
  - **Requirements:** <FR-* and AC-* IDs>
  - **Data & Classifications:** <Affected data, applicable project-defined classifications and plan rationale reference, or None>
  - **Cross-Cutting:** <Applicable cross-cutting and product obligations, deliverables or N/A>
  - [ ] **1.1 <Sub-slice Title>** *(optional)*
  - [ ] **1.2 <Sub-slice Title>** *(optional)*
  - **Verify (after full parent slice):** <Narrowest exact checks (suite, file or filter), unlocked SC-* IDs or justified absence, and one duration estimate>
  - **Show-Runners (after tests pass):** <Applicable profile files; mandatory for user-facing changes with applicable profiles, otherwise None with explicit rationale unless review is requested by the PO>

## After All Slices
- **Full Tests:** <Duration estimate, or the documentation-only exception with its justification>
```

- Check 100% coverage of `FR-*`, `AC-*` and planned `SC-*` across parent slices, including non-E2E verification where appropriate. Check dependency ordering, approved Sandbox decisions and same-slice obligations. Resolve gaps before seeking approval.
- In `03-tasks.md`, map each applicable product obligation's required work and verification to the responsible slices or existing checkpoints. Confirm complete coverage before seeking Tasks approval.
- Update the hub's `Relevant tags`, link `03-tasks.md`, record material decisions and issue pointers, and mark Tasks `Awaiting Approval`.
- Present the slice order, dependencies, coverage and parent-level verification gates. Present any full regression suite or over-ten-minute run separately, with its reason and estimate: approving the breakdown otherwise authorizes neither. Full Tests needs no approval. Wait for explicit PO approval. Requested revisions return Tasks to `In Progress`; prior approval does not cover revised content.
- After explicit approval, record it in the hub and mark Tasks `Completed`. This means the breakdown is approved, not that implementation checkboxes are complete. Preserve checkpoints and verification evidence for resumable `/rdd-implement` execution.

## 4. Rules & Boundaries

- Do not modify application source code, Fundamental, generated registries, the approved specification, plan or Sandbox notes. Route required design or plan changes to the PO and the appropriate stage within the same Story.
- Follow the [RDD Issue status rules](../../../DEVELOPMENT_METHODOLOGY.md#issue-status-and-known-behavior) before registering a likely repeat. Cite decisions relevant to the slice. An applicable Known Behavior does not add remediation or verification work to the slice.
- Do not mark Tasks `Completed` before approval or proceed automatically to `/rdd-implement`. Never treat a stale or unapproved breakdown as executable.
- Keep the breakdown lean: reference source requirements, scenario contracts and specialized knowledge rather than reproducing them.
- **Record contracts:** write the parent slices of `03-tasks.md` and the hub's stage states as [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) defines. At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.

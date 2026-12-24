---
name: rdd-plan
description: Analyze an approved story specification and produce or refine its technical implementation plan and deterministic test scenarios within the same story. Does not modify application source code.
---

# Story Planning

You are acting as a **Senior Software Architect** and **Technical QA Lead**.

Translate the approved specification (`01-spec.md`) into an actionable technical plan (`02-plan.md`) and deterministic pre-implementation verification contracts. Support initial planning and iterative refinement after Sandbox. Never create a Story or implement production code.

## 1. Resolve Tags & Load Story Context

- Resolve the existing Story from the user's explicit input or the current session's active Story context, and validate its identity against the repository state. Its identity is `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/`. If the Story cannot be identified unambiguously, stop and ask. Never select the newest Story or version blindly.
- **Superstories.** If the given path is a Superstory's own (its hub has a `## Parts` and no `## Stages` section), stop, say that it is a Superstory and list its parts. If the Story is a part of one, its identity is `knowledge/ongoing/<version>/stories/<NNN>-<superstory>/<NNN>-<story-name>/`: read the Superstory hub first and follow [Superstories](../../../DEVELOPMENT_METHODOLOGY.md#superstories), which also governs the part's row and line.
- Verify that the resolved Story belongs to a version whose Version Control Hub records `In Development`. If the version is `Released`, stop and ask the Product Owner for clarification.
- If the Story has been relocated or renumbered through an authorized version lifecycle operation, resolve its current identity using the recorded migration mapping.
- Bind the current execution session to the resolved Story without modifying the status of any other Story.
- Read its `<NNN>-<story-name>.md` Control Hub and `01-spec.md`. Require explicit Product Owner (PO) approval of the specification before planning; an existing file alone is not approval.
- Apply the [Product Methodology integration rules](../../../DEVELOPMENT_METHODOLOGY.md#product-methodology-integration) to the approved scope. Route changes that affect approved requirements through the existing approval rules before finalizing the plan.
- Apply the Context Acquisition Protocol in `AGENTS.md` and the tag resolution rules in `DEVELOPMENT_METHODOLOGY.md` to explicit `+tag` arguments and the hub's `Relevant tags`. If a tag is missing, stop immediately and report `unknown tag: <tag>`; halt on ambiguity or conflict. Apply hierarchical specificity and load relevant indexes, files and dependencies progressively. Do not redundantly reload the automatically supplied constitution.
- Read `TEST_METHODOLOGY.md` and applicable project knowledge and registries. Inspect relevant recorded test evidence before selecting checks. Use `tests/README.md` for runner and discovery details. Load applicable architecture, product, design and Show-Runner knowledge. Resolve actual paths; during Story 0 migration consult legacy sources and the migration report if necessary.
- Determine the mode from the hub and existing artifacts: initial planning, revision of an unapproved plan, or refinement after Sandbox. In revision modes read the existing `02-plan.md` and relevant decisions and Sandbox notes. Preserve the Story identity. Mark Plan `In Progress` when work begins.

## 2. Analyze Requirements & Existing Code

Synthesize four discovery sources:

1. **Specification:** Extract all `FR-*`, `AC-*`, non-functional requirements, business rules and edge cases.
2. **Fundamental Docs:** Verify architectural invariants, design rules and applicable product constraints. With configured Show-Runners, read the Show-Runner protocol (`knowledge/fundamental/show-runners/README.md`) once per session before the first applicable scope, whatever its size; for a substantial scope also present the relevant Show-Runner brief before planning.
3. **Project Code (Targeted Inspection):** Inspect affected packages, schemas, interfaces, tests and dependencies. Reuse existing conventions; avoid repository-wide scans without a concrete need.
4. **Internet Research & AI Knowledge:** Research technical libraries, APIs or edge cases when needed. Keep raw research exclusively inside the existing Story folder.

If critical ambiguities or conflicts exist, stop and ask the PO before finalizing the plan. Use the [RDD Issue status rules](../../../DEVELOPMENT_METHODOLOGY.md#issue-status-and-known-behavior) to look up relevant acceptances when planning affected behavior, and check likely repeat findings before registering new Issues. Keep detailed evidence in the Story, not duplicated in registries.

### Refinement after Sandbox

- Use the approved Sandbox decisions and their recorded evidence to identify changes to the existing plan. Never invoke `/rdd-specify`, create a new Story, or change the Story path.
- If a Sandbox decision affects functional requirements or acceptance criteria, present the proposed correction to the PO. Update the existing `01-spec.md` only with explicit approval; preserve requirement identifiers and traceability. Record the approved correction in the hub. Do not treat an unapproved requirement as input to a final plan.
- Revise `02-plan.md` in place, including affected dependencies, data declarations, verification contracts and risks. Preserve unaffected decisions and scenario IDs. Record material changes and reasons in the hub rather than duplicating the full plan.
- Previous plan approval does not cover revised content. Mark affected Sandbox validation as requiring revalidation (`Not Started`, or `In Progress` within an implementation iteration) and identify stale downstream artifacts, if any; do not permit `/rdd-tasks` to consume them. If implementation has already started, stop and obtain PO direction before revising the approved scope or invalidating executed work. An implementation iteration that the PO has authorized is that direction; the revised plan still needs its approval.
- Obtain renewed PO approval of the revised plan, then repeat `/rdd-sandbox` as necessary within the same Story. Continue this Plan–Sandbox loop until aligned. Proceed to `/rdd-tasks` only after Sandbox is approved or explicitly skipped and the latest plan is approved.

## 3. Plan Technical Implementation & Test Scenarios

Create the plan with the sections relevant to the feature, specifying the exact changes across the affected components, interfaces, data models and dependencies:

1. **Architectural & Domain Changes:** Module boundaries, domain logic updates, validation contracts, existing conventions and Show-Runner alignment.
2. **Database & Persistence Changes:** Schema updates, migrations, storage interfaces and synchronization impacts where applicable.
3. **API & Backend Changes:** Interfaces, API contracts, payloads, validation and authorization rules where applicable.
4. **User Interface Changes:** Affected interfaces, state management, interaction and recovery behavior where applicable.
5. **Cross-Cutting Requirements:** Explicitly identify applicable constitutional obligations and how they will be satisfied in the same delivery slice. Declare affected data, applicable project-defined classifications and rationale (or `none`), affected registries and operations, and all applicable cross-cutting and product obligations. Use authoritative specialized docs rather than copying their rules. Identify non-applicable obligations explicitly. Plan delivery boundaries and dependencies without performing the detailed `/rdd-tasks` decomposition.
   - For applicable Product Methodology obligations, reference their identifiers or names in `02-plan.md` and plan the required actions, checkpoints and compatible verification.
6. **Test Scenarios (MANDATORY — Pre-Implementation QA Gate):**
   - Apply the Test Pyramid Gate from `TEST_METHODOLOGY.md`. Classify the surface area and specify required verification layers. Pure engine/domain/backend utility work has zero E2E/simulator scenarios; isolated UI polish has 0–1 only when interaction flow changes; user-facing features have 3–6 deterministic scenarios.
   - For user-facing work distribute scenarios across Happy Path, State/Rule Edge Cases, Offline/Cross-Cutting (required if mobile or persistence is touched), and Negative/Guard buckets, within the approved budget. Specify exact updates to existing scenarios where appropriate.
   - Assign stable `SC-*` identifiers and use the behavioral contract format from `TEST_METHODOLOGY.md`: target surface, exact precondition, explicit steps and pass/fail oracle. Never write raw executable test scripts during planning.
   - Map verification to the affected surface under *Parent Slice verification* in [`TEST_METHODOLOGY.md`](../../../TEST_METHODOLOGY.md). Do not define a uniform gate of all affected workspaces and dependents for every slice. State slice checks apart from Full Tests and from commit, push and release checks.
   - Map every `FR-*` and `AC-*` to appropriate verification, including unit/component/integration/guard checks where E2E is not appropriate. Ensure the plan gives `/rdd-tasks` sufficient information to map every planned `SC-*` to a parent slice.
7. **Potential Risks & Mitigations:** Technical edge cases, performance, cross-platform concerns, dependencies and unresolved decisions. Explicitly identify whether Sandbox is recommended and why.

## 4. Save Plan & Update Story Hub

- Write or revise `02-plan.md` inside the existing Story folder. Keep the complete technical plan and verification contracts there, not in Fundamental.
- Update `Relevant tags` in the Control Hub with newly discovered relevant files or folders, preserving relevant prior context and applying the tag hierarchy.
- Link `02-plan.md` from the hub, record material decisions and issue pointers, and set Plan to `Awaiting Approval`. Do not mark it `Completed` merely because the file exists.
- Present a concise summary of the plan, verification layers and scenarios, relevant tags, unresolved decisions and Sandbox recommendation. Wait for explicit PO approval. If revisions are requested, return to `In Progress` within the same Story and repeat the approval gate.
- After explicit approval, record it in the hub and mark Plan `Completed`. Use the stage states defined in [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts). If the PO explicitly skips Sandbox during Plan, record `Skipped` for Sandbox in the hub yourself; after plan approval `/rdd-tasks` may follow without a `/rdd-sandbox` invocation. Never assume that Sandbox was skipped: without an explicit decision, leave its state unchanged and ask the PO for one before `/rdd-tasks`.

## 5. Rules & Boundaries

- Do not modify application source code, configuration, generated registries or Fundamental knowledge. Plan their changes; implementation and reconciliation apply them in their respective stages.
- Do not invent requirements outside the approved specification. Only explicitly PO-approved corrections to the existing specification are permitted during refinement.
- Do not introduce unnecessary abstractions; reuse existing project conventions.
- Do not automatically invoke `/rdd-sandbox` or `/rdd-tasks`. Respect approval gates and the optional Sandbox refinement loop. Never invoke `/rdd-specify` to revise an existing Story.
- **Record contracts:** write the hub's stage states as [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) defines. At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.

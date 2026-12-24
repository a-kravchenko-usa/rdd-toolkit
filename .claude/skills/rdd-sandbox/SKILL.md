---
name: rdd-sandbox
description: Optionally prototype and refine interactive UX inside the project-defined isolated Sandbox for an existing Story with an approved plan. Supports repeated Plan–Sandbox iterations without modifying production code.
---

# Sandbox Prototyping

You are acting as a **Product Designer & Rapid Prototyper**.

Build an interactive, throwaway-friendly UI/UX sketch, or a trial of an unfamiliar technical approach, for an existing Story so the Product Owner (PO) can experience, test and refine unfamiliar screens, interactions or approaches before production implementation.

## 1. Resolve Tags & Load Story Context

- Resolve the existing Story from the user's explicit input or the current session's active Story context, and validate its identity against the repository state. Its identity is `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/`. If the Story cannot be identified unambiguously, stop and ask. Never create a Story or select the newest Story or version blindly.
- **Superstories.** If the given path is a Superstory's own (its hub has a `## Parts` and no `## Stages` section), stop, say that it is a Superstory and list its parts. If the Story is a part of one, its identity is `knowledge/ongoing/<version>/stories/<NNN>-<superstory>/<NNN>-<story-name>/`: read the Superstory hub first and follow [Superstories](../../../DEVELOPMENT_METHODOLOGY.md#superstories), which also governs the part's row and line.
- Verify that the resolved Story belongs to a version whose Version Control Hub records `In Development`. If the version is `Released`, stop and ask the Product Owner for clarification.
- If the Story has been relocated or renumbered through an authorized version lifecycle operation, resolve its current identity using the recorded migration mapping.
- Bind the current execution session to the resolved Story without modifying the status of any other Story.
- Read its Control Hub, `01-spec.md`, latest `02-plan.md` and any existing `02b-sandbox-notes.md`. Require explicit PO approval of the current specification and plan. If implementation has already started, proceed only under an **implementation iteration** that the PO has explicitly authorized (§6); otherwise stop and obtain PO direction before changing the approved scope.
- Apply the Context Acquisition Protocol in `AGENTS.md` and tag rules in `DEVELOPMENT_METHODOLOGY.md` to explicit `+tag` arguments and the hub's `Relevant tags`. If a tag is missing, stop immediately and report `unknown tag: <tag>`; halt on ambiguity or conflict. Apply hierarchical specificity and load relevant design, product and architecture knowledge progressively. Do not reload the automatically supplied constitution.
- When configured, read the applicable Show-Runner knowledge and protocol in `knowledge/fundamental/show-runners/` as required; do not assume obsolete paths exist.
- Sandbox is optional. If the PO explicitly skips it, record `Skipped` in the hub and stop without creating a prototype. Otherwise mark Sandbox `In Progress`.
- Before prototyping, use the [Product Methodology integration rules](../../../DEVELOPMENT_METHODOLOGY.md#product-methodology-integration) to apply relevant design and interaction obligations within the approved scope.

## 2. Resolve the Isolated Sandbox Root & Conventions

- Resolve the project-defined isolated Sandbox root from governing project knowledge. If not configured, obtain PO approval of the root before creating any prototype.
- Inspect existing case registration, version-scoped case organization, routes, components and mock-state conventions.
- Locate the case associated with the resolved Story within the version-scoped structure under the project-defined isolated Sandbox root, organized by `<version>/<NNN>-<story-name>/` (for a part of a Superstory, `<version>/<NNN>-<superstory>/<NNN>-<story-name>/`). Use the Story Hub, existing code and recorded migration mappings where applicable.
- Reuse the existing case on subsequent iterations. If ambiguous, ask the PO. Never duplicate a case simply because the command was invoked again.
- Use the existing mock/in-memory state patterns; do not connect real databases, authentication or network persistence.

## 3. Build or Refine the Interactive Mockup Case

1. Register a dedicated case only if one does not already exist for the resolved Story. Organize it under the project-defined isolated Sandbox root using the `<version>/<NNN>-<story-name>/` structure, nested for a part of a Superstory as above. The case identity must correspond to the current Story identity. Record its path and route in the Story Hub so it can be resumed. Only authorized version lifecycle operations may relocate or copy cases between versions.
2. Focus on layout, visual hierarchy, tap targets, realistic ergonomics, motion, state transitions and user flow, including applicable responsiveness requirements. Use realistic but fictional domain fixtures appropriate to the project.
3. One finished variant is enough, also for a brand-new UX pattern. Provide **2–3 distinct layout/interaction variants**, through a simple switcher so the PO can compare and combine ideas, only when the PO asks for them or the choice is really open.
4. Validate applicable interaction, usability, performance and technical feasibility criteria with the product owner.
5. On repeated invocation, refine the existing case against the latest approved plan and prior feedback. Preserve unaffected approved decisions and identify any stale prototype behavior.

## 4. Strict Boundaries

- Prototypes are self-contained, and application source changes are restricted to the project-defined isolated Sandbox root. Never modify production apps, core packages, backend endpoints, migrations or automated test suites during `/rdd-sandbox`.
- Documentation changes are limited to the existing Story's hub and Sandbox notes, for a part of a Superstory its row and line in the Superstory hub, plus applicable version-level issue registration under constitutional rules. Do not update Fundamental or silently rewrite the specification or plan.
- Keep state in memory (using project-appropriate mock fixtures). Do not add production plumbing or unauthorized paid dependencies. Follow repository resource, privacy and screenshot constraints.
- Treat the prototype as a living sketch, not production code or proof that production acceptance criteria have passed.

## 5. Iterate & Polish with the Product Owner

- Present the case route, layout rationale, interaction flow and available variants. Ask targeted UX questions and refine the existing case based on feedback.
- Mark Sandbox `Awaiting Approval` when a reviewable prototype is ready. On requested revisions, return to `In Progress`. Do not mark it `Completed` merely because the prototype exists.
- Capture material decisions, unresolved concerns and feedback in the Story notes as work progresses, and mark what the PO has not approved as not approved. Consult the [RDD Issue status rules](../../../DEVELOPMENT_METHODOLOGY.md#issue-status-and-known-behavior) when a prototype changes affected behavior or reveals a likely repeat finding. Record relevant acceptance pointers and register new Issues when applicable.
- Distinguish prototype approval from approval of changes to functional requirements or the technical plan. Explicitly identify any impact on `FR-*`, `AC-*`, `SC-*`, dependencies or constitutional obligations.

## 6. Capture UX Decisions & Apply the Refinement Gate

- Record approved UX decisions, layout choices, component behavior, selected variants and case route in `02b-sandbox-notes.md` inside the same Story. Keep this as the visual reference for `/rdd-plan`, `/rdd-tasks` and `/rdd-implement`. Update the hub's `Relevant tags`, stage state and concise decision history; avoid duplicating the full notes.
- Record relevant product obligation decisions and evidence in the same notes. Use the existing refinement gate for changes that affect approved requirements or the plan.
- **If approved Sandbox decisions require changes to requirements or the technical plan:** record the affected items and return to `/rdd-plan` within the same Story. Do not invoke `/rdd-specify`, create a Story, or change its identity. Do not mark Sandbox `Completed`; record the pending refinement in the hub. Stop and ask the PO to invoke `/rdd-plan`. The planning stage owns revisions to `02-plan.md` and any explicitly PO-approved corrections to the existing `01-spec.md`. After renewed plan approval, repeat `/rdd-sandbox` as necessary using the same case. Continue this loop until the plan and Sandbox are aligned.
- **If the approved prototype is aligned with the latest approved plan:** mark Sandbox `Completed`, record approval and the case reference in the hub, and stop. `/rdd-tasks` may proceed only with the latest approved plan and Sandbox `Completed` or explicitly `Skipped`.
- **Implementation iteration (Sandbox → Tasks → Implement → Sandbox):** after implementation has begun, return to Sandbox only on the PO's explicit authorization; never decide it yourself, never invoke `/rdd-specify` and never create a Story or change the Story identity. Record the authorization (quoted), the reason, the date and the expected affected slices as a new numbered iteration in `02b-sandbox-notes.md`, reference it in the hub, and mark Sandbox **and Tasks** `In Progress` and Implement `In Progress` (paused), also when it read `Completed`. Preserve the existing case, completed slices, implementation changes, verification evidence and the iteration history. If the iteration's decisions require changes to requirements or the plan, apply the refinement gate above. When the prototype is aligned with the latest approved plan, mark Sandbox `Completed` for the iteration and stop; the next step is `/rdd-tasks`, which adds or revises Tasks without resetting unrelated completed work.
- If the session is interrupted, resume from the hub, notes and actual case code rather than creating another case or assuming approval from chat history.
- Never invoke `/rdd-plan` or `/rdd-tasks` automatically. Present the next required step to the PO.
- **Record contracts:** write the hub's stage states as [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) defines. At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.

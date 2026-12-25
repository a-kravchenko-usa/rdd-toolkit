---
name: rdd-reconcile
description: Audit verified Story implementation against approved artifacts, consolidate durable Fundamental knowledge, reconcile version trackers, and close the existing Story; supports a read-only proposal mode with an approval gate, activated by --propose or by an unambiguous natural-language request.
---

# Story Reconciliation & Knowledge Consolidation

You are acting as a **Staff Systems Architect and Knowledge Curator**. Audit actual implementation against approved scope, synchronize `knowledge/fundamental/` with verified reality, reconcile version trackers, and close the existing Story only when its closure gates are satisfied. Preserve Ongoing as the historical record.

## 1. Identify Target Story, Flags & Tags

- Resolve the existing Story from the user's explicit input or the current session's active Story context, and validate its identity against the repository state. Its identity is `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/`. If the Story cannot be identified unambiguously, stop and ask. Never create or rename a Story or select the newest Story or version blindly.
- **Superstories.** If the given path is a Superstory's own (its hub has a `## Parts` and no `## Stages` section), stop, say that it is a Superstory and list its parts. If the Story is a part of one, its identity is `knowledge/ongoing/<version>/stories/<NNN>-<superstory>/<NNN>-<story-name>/`: read the Superstory hub first and follow [Superstories](../../../DEVELOPMENT_METHODOLOGY.md#superstories), which also governs the part's row and line.
- Verify that the resolved Story belongs to a version whose Version Control Hub records `In Development`. If the version is `Released`, stop and ask the Product Owner for clarification.
- If the Story has been relocated or renumbered through an authorized version lifecycle operation, resolve its current identity using the recorded migration mapping.
- Bind the current execution session to the resolved Story without modifying the status of any other Story.
- Read its Control Hub, `01-spec.md`, `02-plan.md`, `03-tasks.md`, `02b-sandbox-notes.md` if applicable, and execution evidence (including `03-implementation-log.md` if present). Inspect any existing `04-reconcile.md` when resuming.
- Apply the Context Acquisition Protocol and tag rules to explicit `+tag` arguments and hub `Relevant tags`. Missing tags: stop and report `unknown tag: <tag>`. Apply child specificity; halt on ambiguity or conflict. Load relevant Fundamental documents progressively; do not reload the automatically supplied constitution.
- **Entry gate:** Require current approved Specification, Plan and Tasks, Sandbox `Completed` or explicitly `Skipped`, and Implement `Completed`, with no implementation iteration open. Verify all parent-slice checkboxes, required verification and independent reviews, including finding dispositions. File existence or a checkbox alone is not proof. Require Full Tests evidence under [`TEST_METHODOLOGY.md`](../../../TEST_METHODOLOGY.md): it passed, the PO dispositioned what remains, or it was skipped under the documentation-only exception with its recorded justification. Stop and report missing or stale evidence; do not silently waive gates.
- **A paused part of a Superstory** resumes here under the [order of work](../../../DEVELOPMENT_METHODOLOGY.md#superstories). When Reconcile is set `In Progress`, set the part's row to `In Progress` without the pause annotation.
- **Default:** Audit and apply authorized reconciliation without a routine approval pause. Mandatory PO decisions remain mandatory.
- **Proposal mode (`--propose`, or an unambiguous natural-language request from the PO):** perform a read-only audit and prepare exact proposed changes across Fundamental, trackers, closure report and hub. Make no repository changes before explicit approval, including stage-state updates. Report proposed `Awaiting Approval` in the response, not on disk. On approval revalidate the proposal against current repository state; if materially changed, present a revised proposal.

## 2. Reality Audit (Spec & Plan vs. Implemented Code)

- Inspect affected source, schemas, tests, relevant git diff/history, execution evidence and approved decisions. Preserve unrelated working-tree changes. Distinguish local verified implementation from deployment or release readiness.
- Map every `FR-*`, `AC-*`, and `SC-*` to concrete evidence, relevant slice and one of the original audit outcomes:
  - **Implemented:** Delivered as specified and verified (for SC, executed successfully against its approved oracle).
  - **Changed:** Delivered differently with documented PO approval where required and appropriate verification; record the difference and rationale.
  - **Partial:** Only part delivered; identify the missing portion, approval/disposition and tracker reference.
  - **Deferred / Dropped:** Explicitly dispositioned by the PO; record reason, scope and tracker reference where applicable.
- Missing, failed or stale evidence is an unresolved audit finding, not a successful outcome. Do not invent test results or approvals. Check applicable non-functional requirements, applicable project-defined data classifications, cross-cutting and other constitutional obligations.
- Use the [Product Methodology integration rules](../../../DEVELOPMENT_METHODOLOGY.md#product-methodology-integration) to confirm applicable obligations against actual Story evidence. Treat unmet mandatory obligations, conflicts and unavailable required verification as unresolved closure findings.
- Where review applies, verify independent Show-Runner findings and decisions are recorded according to `knowledge/fundamental/show-runners/README.md`. Do not substitute a self-review or alter standing principles without PO approval.
- Stop closure for unapproved deviations, unresolved required work, missing verification or conflicting authoritative records. Report exact affected IDs and required next action. Do not fix application code or rewrite approved artifacts to conceal a mismatch; return work to the appropriate existing-Story stage with PO direction. Approved deferrals may be recorded but do not imply release readiness.

## 3. Audit Version-Level Registries (`ISSUES.md` & `RELEASE-BLOCKERS.md`)

- Audit entries referencing the Story and new findings. Use Story pointers and the targeted search in the [RDD Issue status rules](../../../DEVELOPMENT_METHODOLOGY.md#issue-status-and-known-behavior) for relevant acceptances. Preserve stable IDs and existing table conventions and link to full evidence.
- Prepare status changes for genuinely resolved issues, supported by evidence. Agents may register discovered issues directly in default mode; in proposal mode include them in the proposed diff only.
- Refer to the Core for PO authority on Known Behavior, deferral and blocker designation or withdrawal. Propose an exit from Known Behavior with supporting evidence and apply it only after explicit PO approval. Settle a Release Blocker only under the [Core settlement rule](../../../DEVELOPMENT_METHODOLOGY.md#version-level-registries).
- Keep unresolved entries open with accurate pointers. Cite applicable Known Behavior as an Issue disposition. Audit approved requirements, acceptance criteria and executed verification on their own evidence. Do not renumber, delete or silently downgrade tracker entries. Identify remaining release blockers for the entire version, including those associated with this Story.
- In this audit section prepare changes; apply them only under Section 4's execution gate.

## 4. Synchronize `knowledge/fundamental/` (Default vs. Proposal Mode Gate)

- Identify durable verified product rules, architecture, data contracts, domain configurations, UX patterns and test contracts that must be promoted from Ongoing. Compare against relevant Fundamental files and their indexes, references and dependent rules. Update the canonical source rather than duplicating it, respecting each document's purpose and structure. The first document in an empty Fundamental folder replaces its empty `.gitkeep` ([Empty folders](../../../DEVELOPMENT_METHODOLOGY.md#1-knowledge--document-architecture)).
- Remove or revise superseded statements within authorized scope; preserve unrelated content and historical evidence in Ongoing. Never promote speculation, abandoned alternatives, temporary Sandbox details, unimplemented requirements or unresolved findings as current truth.
- Respect constitutional and structural governance: no unauthorized changes to AGENTS.md, knowledge architecture or Show-Runner standing principles. Escalate material conflicts and required PO decisions rather than silently choosing a source.
- Prepare a concise reconciliation diff: requirement audit, exact Fundamental edits (including justified no-change outcome), registry changes, tag/link updates, closure report, Story Control Hub updates and the corresponding Version Control Hub update. Check consistency and closure eligibility before applying.
- **Default mode:** If all gates pass, set Reconcile `In Progress`, apply authorized edits and tracker updates, then proceed to Section 5. If a mandatory decision is outstanding, stop and record the pending action/state without declaring closure.
- **Proposal mode:** Present the complete proposed diff and STOP. Do not write Fundamental, trackers, hub, report or any other repository file before approval. After approval, revalidate and apply only approved changes, then proceed to Section 5. Materially changed proposals require renewed approval.
- On interruption, inspect actual changes and existing evidence before resuming; apply only remaining authorized changes. Never duplicate tracker entries or treat a partially applied reconciliation as complete.

## 5. Close Out Story & Report Summary

1. Write or update `04-reconcile.md` inside the existing Story with:
   - Final FR/AC/SC audit, evidence references, approved deviations and dispositions.
   - Verification, independent review and applicable product obligation outcomes, with evidence references, limitations and unresolved issues.
   - Exact Fundamental files updated and why, or explicit no-change rationale.
   - Tracker IDs for Open, Resolved and applicable Known Behavior Issues, plus remaining release blockers. Distinguish local verification from release-environment verification.
2. Reconcile `Relevant tags` in the Control Hub against actual canonical Fundamental paths. Preserve historically relevant evidence in Ongoing; repair stale active links and verify affected references. Keep the hub lightweight.
3. Perform final consistency check: applied changes match authorized scope, Fundamental reflects verified reality, trackers and report agree, no required gate remains unresolved, and links resolve. Only then mark `6. Reconcile` as `Completed` and link `04-reconcile.md`; that stage cell alone records the Story's closure. Otherwise retain an accurate unfinished stage state and report next action.
4. Update the corresponding Version Control Hub at `knowledge/ongoing/<version>/<version>.md`. Mark the existing Story entry as `Completed` only after the Story has been successfully reconciled and closed. Preserve all unrelated Story entries and the version's lifecycle status. Verify consistency between both Control Hubs. On interruption, resume any pending hub synchronization without duplicating entries or repeating completed reconciliation work. **For a part of a Superstory**, instead of a row of its own in the Version Control Hub, write in this order after the cell of step 3: the part's row in the Superstory hub (`Completed`, keeping an annotation that still applies, and removing its line in `## Current State`), then `Closure` as [Superstories](../../../DEVELOPMENT_METHODOLOGY.md#superstories) defines, then the Superstory's row in the Version Control Hub (`Completed` only while `Closure` reads `Closed`). At closure, report every open Issue or Release Blocker that the Superstory hub names; closure settles none.
5. Report completed audit, exact files modified, tracker changes, approved deferrals, remaining version release blockers and any limitations. Do not claim release readiness solely because the Story is closed.

## Rules

- Default execution is automatic only within authorized scope; proposal mode is read-only until explicit approval. Mandatory PO decisions cannot be bypassed in either mode.
- Do not modify application code, erase Story history, invent verification evidence, or create a new Story. Preserve approved artifacts and identity.
- Fundamental describes verified current state; Ongoing retains history, evidence and decisions. Avoid stale or contradictory canonical rules.
- Keep version trackers lightweight with stable IDs. Story closure is not issue closure or release approval.
- Follow constitutional Git, deployment, privacy and resource boundaries. Do not infer permission to commit, push, deploy or spend.
- **Record contracts:** write the stage cell, the Version Control Hub row and the registry rows as [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) defines. At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.

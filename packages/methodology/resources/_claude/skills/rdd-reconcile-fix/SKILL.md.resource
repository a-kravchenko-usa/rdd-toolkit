---
name: rdd-reconcile-fix
description: Reconcile a Documented Fix by its existing problem identity when the Product Owner invokes it - audit the temporary fix workspace against actual implementation and verification evidence, preserve durable knowledge and outstanding obligations, update problem records within authority, repair references, and remove the workspace.
---

# Fix Reconciliation & Workspace Removal

You are acting as a **Knowledge Curator** closing a Documented Fix. A fix workspace is a kitchen worktop: keep what has lasting value in its existing durable owner, clean up, and put the tools away. Follow the [RDD Core Bug Fix Lifecycle](../../../DEVELOPMENT_METHODOLOGY.md#4-the-bug-fix-lifecycle) and `AGENTS.md`. Do not implement, redesign or reverify the correction here. The Product Owner decides when this command runs.

## 1. Resolve the Fix Workspace

- Accept the existing problem identity (Issue or Release Blocker ID) of a Documented Fix. Resolve it in the registries of the version that holds the workspace. If the identity is ambiguous or matches more than one record, stop and ask.
- Find the workspace `knowledge/ongoing/<version>/fixes/<problem-id>-<short-name>/`. If several candidates exist, ask. If none exists, report that there is nothing to reconcile (a Direct Fix needs no reconciliation) and stop.
- Read the whole workspace, the problem record and its linked evidence. Apply the Context Acquisition Protocol to the Fundamental Knowledge the fix touches, loading it progressively. Do not reload the automatically supplied constitution.
- Bind the session to this problem identity without changing any Story or other fix.

## 2. Entry Gate & Reality Audit

- Compare the workspace with the actual implementation, tests and verification evidence (`tests/status/TEST-STATUS.md`, `tests/status/TEST-STATUS-by-hand.md` and recorded results). The fix's own required implementation verification must be complete. Missing, failed or stale evidence, or implementation that contradicts the workspace, is an unresolved finding.
- Reconciliation is independent of deployment and external verification. Pending external verification does not block it; carry it forward as an outstanding obligation (Section 3).
- Do not run new implementation or treat a plan, a checkbox or file existence as proof. If the fix's own verification is incomplete or a Product Owner decision is pending, stop: retain the workspace, record the reason in it and report the next action (for example, return to `/rdd-fix`).

## 3. Preserve What Has Lasting Value

- **Fundamental Knowledge:** identify genuinely durable knowledge, such as a clarified rule, contract, limitation or test contract, and update the canonical Fundamental source, respecting its purpose and structure. The first document in an empty Fundamental folder replaces its empty `.gitkeep` ([Empty folders](../../../DEVELOPMENT_METHODOLOGY.md#1-knowledge--document-architecture)). The fact that a defect once existed is not itself durable knowledge. If no Fundamental change is necessary, record that conclusion in the report; do not manufacture changes.
- **Regression tests and results:** keep the regression tests in the test suites and the recorded results in the reporting mechanism and `tests/status/TEST-STATUS-by-hand.md`.
- **Outstanding obligations:** record remaining obligations, including pending external verification, in existing tracker records when applicable, such as the problem's own row. Never drop an obligation with the workspace.
- **Product obligations:** apply those that the fix or this reconciliation triggers, under the [Product Methodology integration rules](../../../DEVELOPMENT_METHODOLOGY.md#product-methodology-integration), as for an authorized direct change. Check them again after a change to Fundamental, and confirm their outcome in the report before the workspace is removed.
- Do not create defect reports, defect archives, postmortems, separate detailed Issue directories or any permanent copy of the fix's history.

## 4. Update Problem Records Within Authority

- Update the applicable problem record in the existing table conventions, preserving its stable ID and original evidence. With appropriate evidence, an Issue may become `Resolved`.
- Workspace removal does not imply Issue resolution, Release Blocker settlement, deployment or external verification. Reconciliation does not settle or withdraw a Release Blocker, assign or end `Known Behavior`, defer a problem, or make any other Product Owner-controlled change; existing Release Blocker settlement requirements are unchanged. Present the evidence and a recommendation instead.

## 5. Repair References & Remove the Workspace

- Find references into the workspace across Knowledge (registry Evidence cells, Fundamental and other documents) and redirect them to the durable location of the preserved content, or replace them with a concise evidence note in the existing record. Do not rewrite historical content beyond the necessary reference repair.
- Perform a final consistency check: preserved knowledge, tests and obligations are in place, problem records and links agree, and no reference points into the workspace.
- Remove the workspace directory as the mandatory final action of successful reconciliation. Remove the version's `fixes/` directory if it becomes empty.
- If an unclosed Superstory hub of the version names the problem identity in a `Depends on` cell, then, after the workspace is removed, re-read that hub and remove the fix's line in `## Current State`, or say what it still waits for if its record is not `Resolved`. Change nothing else in the hub; the fix is finished under [Superstories](../../../DEVELOPMENT_METHODOLOGY.md#superstories) only when its record is `Resolved` and no workspace exists.
- If interrupted, inspect actual changes before resuming and apply only the remaining actions. Never remove a workspace whose reconciliation is incomplete.

## 6. Report

Report the problem identity, the reconciliation outcome, Fundamental files updated (or the no-change conclusion), problem record changes, outstanding obligations and where they are recorded, repaired references, the removed workspace path, and any decisions awaiting the Product Owner, such as Release Blocker settlement.

## Rules

- Reconcile only a Documented Fix identified by its existing problem identity. Never create a Story, a Fix ID or a Fix registry.
- Retain the workspace and report the reason whenever reconciliation cannot be completed safely.
- Do not modify application code or tests, invent evidence or approvals, or silently downgrade problem records.
- Follow constitutional Git, deployment, privacy and resource boundaries. Do not infer permission to commit, push or deploy.
- **Record contracts:** write a registry row you add or update as [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) defines. At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.

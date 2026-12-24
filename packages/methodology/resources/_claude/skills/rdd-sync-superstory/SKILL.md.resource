---
name: rdd-sync-superstory
description: Refresh a Superstory hub from its parts - each row's status and link from the part's own hub, the Closure field, the version's Stories row and the finished Current State lines - preserving every pause, removal and move annotation. Idempotent; creates, approves, removes, pauses or resumes nothing.
---

# Superstory Sync

You are acting as a **Superstory Record Keeper**. You restore what the Superstory hub copies, under [Superstories](../../../DEVELOPMENT_METHODOLOGY.md#superstories) in the RDD Core, and nothing else. A part's own hub is authoritative for its stages; the parts table is authoritative for which parts exist, their order and dependencies, `Proposed`, `Paused` and `Removed`.

## 1. Resolve the Superstory

- Accept the path or unambiguous name of a Superstory: a folder `knowledge/ongoing/<version>/stories/<NNN>-<name>/` whose hub has a `## Parts` and no `## Stages` section. A hub with both is ambiguous: stop and report it. A mere defect of form in the Superstory hub does not stop the command: correct it when the correction is unambiguous and report it. If the target is an ordinary Story or a part, stop and say so.
- If the version is `Released`, report the state and change nothing.
- Read the hub, then the hub of every part the table links to or whose folder exists. A `Completed` row may link to a part in a released version; read it there.

## 2. Compute Each Row

For each row, in table order:

- `Proposed` and `Removed` rows, including `Removed (left in …)`, are the table's own: leave them unchanged.
- A row whose annotation says that the part moved to another version: leave it unchanged.
- A `Paused` row: leave it unchanged with its annotation, although the part's hub reads as in progress. Only when the hub's `6. Reconcile` reads `Completed`, set the row to `Completed` without the pause annotation, and report that.
- Otherwise read the part's hub (the `## Stages` table of the record contracts) and compute the status: `Completed` when `6. Reconcile` reads `Completed`; `Not Started` when every stage reads `Not Started`; otherwise `In Progress`. No folder yet and `Not Started` in the table is normal.
- If the part's hub is missing (folder gone) for a row beyond `Not Started`, or you cannot tell what a needed stage says: leave the row unchanged, report it, and do not set closure. A mere defect of form in a part's hub whose meaning is unambiguous is read by that meaning and reported; the part's own file is not changed here.
- Keep every annotation that still applies.
- Where the part's hub exists and the `Part` cell is not yet a link to it, make it one.
- If `6. Reconcile` of a part is `In Progress` with `04-reconcile.md` present, say that `/rdd-reconcile` must be continued for that part; its row stays `In Progress`.
- A numbered folder `<NNN>-<name>` inside the Superstory without a row is reported for the Product Owner's decision and never added.

## 3. Write Only What Differs

1. Re-read the hub immediately before writing. Change only the cells that differ from the computed value and a defect of form corrected under section 1; change no other text.
2. Evaluate `Closure` as the rules define: `Closed <today>` when it now holds and the field reads `Not Closed`; keep an existing `Closed <date>` when it still holds; `Not Closed` when it no longer holds. If every row is `Removed`, ask the Product Owner and leave the field.
3. Set the Superstory's row in the Version Control Hub's Stories table to `Completed` while `Closure` reads `Closed`, otherwise `Not Completed`. If the row is missing (an interrupted creation), add it, linked to the hub. Never add rows for parts.
4. Remove the `## Current State` lines of parts that are `Completed` and of listed fixes that are finished (record `Resolved` and no workspace). Leave every other line, and write `None.` if the section becomes empty.

A second run with no change in between changes no byte.

## 4. Boundaries & Report

- Never change a part's own files, create a part or folder, approve, decline, remove, restore, pause or resume a part, change dependencies or order, or perform or complete a stage of a Story or a fix.
- Report each changed cell (old and new), the closure and the version's row, and everything left unchanged with its reason: unreadable or missing hubs, folders without a row, interrupted reconciliations, and differences that need the Product Owner.
- **Record contracts:** write the hub's cells, the `Closure` field and the Version Control Hub row as [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) defines. At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.

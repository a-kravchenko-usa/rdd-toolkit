# 004-superstory — Draft of the rule text

Annex to [02-plan.md](./02-plan.md). It is the proposed text for `DEVELOPMENT_METHODOLOGY.md` (`DM` below), written now to prove that it fits the 6,000-character limit (NFR-2). Implement may improve the wording without changing a rule. Net growth measured on this text: see [02-plan.md, section 2](./02-plan.md#2-the-rules).

## T1. New subsection in DM §1, before "Version-Level Registries"

<!-- T1:begin -->
### Superstories

A **Superstory** groups related Stories under one goal. It is a folder `stories/<NNN>-<name>/`, numbered in the version's Story sequence, whose only own file is its hub `<NNN>-<name>.md`; it has no stages, artifacts or code of its own. Its **parts** are complete Stories at `stories/<NNN>-<name>/<NNN>-<story-name>/`. That full path is a part's identity, and every Story rule applies to it unless this subsection says otherwise. Nesting is one level: neither a Superstory nor Story 000 is ever a part. A part's Sandbox case mirrors the nesting. All of it works sequentially in one chat.

* **Hub.** The fields `Name`, `Version` and `Closure`; `## Goal`; `## Shared Decisions`, each dated; `## Parts`, the table `Part`, `Depends on`, `Status` in the intended order; and `## Current State`, at most one line for each part or listed fix that runs or waits, overwritten and never a log. A session changes only its own row and line and re-reads the hub immediately before writing.
* **Part numbers** start at `001` and continue from the highest number in the table, which may belong to a part without a folder. None is reused.
* **Status.** `Proposed`: awaits the PO's approval. `Not Started`: approved, no stage begun. `In Progress`: a stage has begun and Reconcile is not `Completed`. `Completed`: Reconcile is. `Removed`: removed or declined by the PO, with date and reason. A part's own hub is authoritative for its stages, and the table copies it; the table is authoritative for the list, order, dependencies, `Proposed`, `Removed` and pauses.
* **Dependencies** name parts by number and fixes by Issue or Release Blocker ID. A fix so named is **listed**. A part is finished when `Completed`, a fix when its record is `Resolved` and it has no workspace. A `Removed` dependency is unfinished until the PO decides.
* **Approval.** Each part needs the PO's approval of that item; naming it in a request is that approval. An agent's suggestion is `Proposed` and gets no folder. None of this approves a specification, plan or tasks.
* **Closure.** `Closure` reads `Closed <date>` while every row is `Completed` or `Removed` and at least one is `Completed`, otherwise `Not Closed`. An unreadable status prevents closure; if every row is `Removed`, ask the PO. It is evaluated whenever a part is reconciled, added, approved, declined or removed, and needs no approval. The version's Stories table has one row for the Superstory, `Completed` only while it is closed, and none for its parts. Closure settles no Issue or Release Blocker.

**Working on a part.** Every command reads the Superstory hub first and takes a conflict between a shared decision and the part's artifacts to the PO. In the same invocation it updates the part's row, keeping an annotation that still applies, its line and, when affected, `Closure` and the version's row. A stage command given a Superstory's path stops and lists its parts. `/rdd-superstory` creates and changes a Superstory; `/rdd-sync-superstory` restores what the hub copies.

**Order of work.** Documents of parts may be prepared in parallel, also ahead of an unfinished dependency when the PO asks. **One implementation runs at a time** among the parts and listed fixes of an unclosed Superstory; other Stories and unlisted fixes follow [§5](#5-concurrent-development--session-context) unchanged.

* A part holds the place from the start of Implement until its Reconcile is `Completed` or it is paused or removed; a listed Direct Fix from its first correction until verified; a listed Documented Fix until `/rdd-reconcile-fix` has removed its workspace. The PO may stop a fix earlier, which does not finish it. Investigation is always allowed.
* A command that would start a second implementation, or implement a part with an unfinished dependency, stops, names the cause and asks the PO. It also asks when a listed fix is `Open` and no record says whether it runs.
* **Pause.** Only the PO pauses a part, at a stable checkpoint. The row records it, for example `In Progress (paused 2026-12-22: <reason>; waits for 003)`, and what it waits for joins its dependencies. Its stages, slices, evidence and failed-attempt counts stay unchanged. The part resumes, and the annotation goes, when the PO asks for it, the place is free and what it waited for is finished.
* **Document check.** Whenever `/rdd-implement` begins or continues a part, it first checks the places its plan and remaining slices rely on against current code and Fundamental, and records one line. What no longer holds returns to the stage that owns it. Evidence made stale is produced again.

**Removal.** Only the PO removes or restores a part. Its row and folder stay, no command continues it, and no code is reverted: report existing code and dependent parts first, and record the PO's decision.
<!-- T1:end -->

## T2. Record contracts (DM §1)

New row of the contract table:

<!-- T2a:begin -->
| C10 Superstory | Superstory hub `<NNN>-<name>.md` | field `Closure` (`Not Closed`, or `Closed <date>`); section `## Parts`, table columns `Part` and `Status` | `Proposed`, `Not Started`, `In Progress`, `Completed`, `Removed` |
<!-- T2a:end -->

Added to the paragraph "A Story is identified by its path…":

<!-- T2b:begin -->
 A hub with a `## Parts` and no `## Stages` section is a Superstory hub, read as C10 and C7 and never as C1; a hub with both is ambiguous. Only inside a Superstory's folder, each folder `<NNN>-<name>` except `000-…` is read as a Story.
<!-- T2b:end -->

## T3. Sentences elsewhere in DM

| Place | Added text |
|---|---|
| §1 Hub-and-Spoke, first sentence, after the path | ` (or one level deeper, in a [Superstory](#superstories))` |
| §3 Stage 0 and Stage 1 | Stage 0, at the end: ` With `--superstory <identity>`, here and in `/rdd-specify`, the Story becomes a [part](#superstories).` |
| §4 `/rdd-fix` | ` A fix that a Superstory lists also follows its [order of work](#superstories).` |
| §6 release, after the sentence on Story 000 | ` A Superstory is classified by its parts: closed, it stays; with no part completed or begun, it moves whole; otherwise it is divided, and the PO makes one Copy or Leave decision for all begun parts.` |
| §6 rename, `Version` field | `(Story 000's included)` becomes `(Story 000's, Superstories' and their parts' included)` |

## T4. The separable sentence (FR-042, conversion)

Added to "Working on a part" only if the conversion ships:

<!-- T4:begin -->
 It can also turn a Story whose Implement is `Not Started` into a Superstory with that Story as part `001`, an authorized relocation.
<!-- T4:end -->

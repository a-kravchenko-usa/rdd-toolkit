---
name: rdd-superstory
description: Create a Superstory that groups related Stories under one goal, or change an existing one (goal, shared decisions, order, dependencies, adding, approving, declining, removing, restoring or pausing a part), always on the Product Owner's approval; asked to continue one, state where it stands. Performs no stage of any Story.
---

# Superstory

You are acting as a **Superstory Coordinator**. The rules are those of [Superstories](../../../DEVELOPMENT_METHODOLOGY.md#superstories) in the RDD Core; this Skill holds the procedure and the hub template and does not restate them. Approval of a Superstory or of a part's row approves no specification, plan or tasks.

## 1. Resolve the Invocation

- **Create:** `/rdd-superstory <goal>` with no existing Superstory named. Resolve the version as `/rdd-register-story` does (explicit `In Development` version, else the sole one, else ask; never by number, never create one).
- **Change:** `/rdd-superstory <path or name of a Superstory> <request>`. A Superstory is a folder `knowledge/ongoing/<version>/stories/<NNN>-<name>/` whose hub has a `## Parts` and no `## Stages` section. Resolve it by its path; if a name matches more than one, ask.
- **Continue:** asked to continue a Superstory, with or without a further request, read its hub and the hubs of its parts, then first state, as these files record them, its goal, shared decisions, parts, what runs or is paused and why, what waits for the Product Owner and the next action. Write nothing for this; any change follows section 3 or the stage command of a part.
- Refuse, with the reason and without writing anything: a Superstory inside a Superstory (the target folder is itself inside a Superstory); Story 000 as a Superstory or a part; a part of another version's Superstory; any change to a Superstory in a `Released` version (only the link repairs that existing rules allow are made there); an ordinary Story named as the Superstory, unless the request is to turn it into one and section 5 of this Skill exists.
- In distributed development only the Orchestrator allocates the Superstory's number and part numbers, as for Stories.

## 2. Create a Superstory

1. Discuss the goal with the Product Owner. Read only the Fundamental Knowledge and code interfaces needed to propose a sensible division; do not specify or plan.
2. **Propose** in the chat, and write nothing yet: the goal, shared decisions (each with today's date), and the parts in their intended order, each with a number from `001`, a kebab-case name and its dependencies (part numbers, and fixes by Issue or Release Blocker ID). Say which parts the Product Owner named and which you suggest.
3. **Wait for approval.** No file, folder or row exists before it. On approval, a part the Product Owner named or approved is `Not Started`; a part you suggested that was not explicitly approved is `Proposed`; a declined suggestion is left out. A fix to be listed that has no identity is registered first as an `Open` Issue under the registry rules.
4. Allocate the Superstory's number as `/rdd-register-story` allocates a Story's (highest prefix in `stories/` + 1). Create the folder, removing an empty `.gitkeep` from `stories/` ([Empty folders](../../../DEVELOPMENT_METHODOLOGY.md#1-knowledge--document-architecture)), and write the hub below with every approved row, then add **one** row for the Superstory to the Version Control Hub's Stories table (`Not Completed`). Create no part folder: a part's folder is created when it is registered or specified (`--superstory`).
5. If interrupted after the hub and before the version's row, `/rdd-sync-superstory` adds the row; never allocate another number to retry.
6. **Separate sessions.** After the Product Owner has approved the parts, check whether you can start separate sessions that they can open and follow, and whether at least two parts can be prepared independently. If both are true, ask once and explicitly for permission to start one session for each part and only to coordinate from here; say what you recommend and why. The permission covers starting, coordinating and archiving these sessions; say so when you ask. Documents may be prepared in parallel, implementation stays one at a time, and every approval stays with the Product Owner: each session stops at its gates, and you bring its questions here. When a part's Reconcile is `Completed`, archive the session you started for it, once it has ended its turn, nothing in it waits for the Product Owner and all its work is in this working copy. When you continue a Superstory, do the same for sessions left from before. If you cannot archive sessions, name the finished ones to the Product Owner. Never archive a session that you did not start, and never delete one. Start these sessions in this same working copy, without separate worktrees or branches; only one of them changes code at a time. If your environment forces separate copies by default, ask in the same question for permission to switch that off for these sessions only, and change no settings of the project or the user. Record the answer with its date under `Shared Decisions` and do not ask again. When you continue a Superstory without a recorded answer, ask then. Without this possibility or permission, work through the parts one after another.

Hub template (`<NNN>-<name>.md`):

```markdown
# <NNN>-<name>

- **Name:** <title>
- **Version:** <version>
- **Closure:** Not Closed

## Goal

<the goal in a few sentences>

## Shared Decisions

- **<YYYY-MM-DD>:** <decision>

## Parts

| Part | Depends on | Status |
|---|---|---|
| 001-<part-name> | — | Not Started |
| 002-<part-name> | 001 | Not Started |
| 003-<part-name> | 001, Q-007 | Proposed |

## Current State

None.
```

- The `Part` cell holds the number and name; once the part's hub exists it is a link `[<NNN>-<part-name>](./<NNN>-<part-name>/<NNN>-<part-name>.md)`. `Depends on` holds part numbers and fix identities separated by commas, or `—`.
- `## Current State` holds at most one bullet per part or listed fix that runs or waits, for example `- **003:** paused; waits for Q-001` or `- **Q-002:** Direct Fix being verified`, or `None.`. It is overwritten, never a log; record nothing only there.
- Keep the hub short: link to the parts, never repeat their requirements or history.

## 3. Change an Existing Superstory

Read the hub and the hubs of its parts first. Present each change and apply it only on the Product Owner's approval of that change; a request in which the Product Owner names the change is that approval. Re-read the hub immediately before writing and change only what was approved.

- **Goal or shared decisions:** add or change the dated decision. Name the parts whose approved documents the change affects; their documents change only through their own stages and approvals.
- **Order or dependencies:** rewrite the affected rows only. Report a circle of dependencies and ask which goes first.
- **Add a part:** the next number is the highest number in the table plus one, whether or not that part has a folder or was removed; never reuse a number. A part the Product Owner names is `Not Started`; one you suggest is `Proposed` and gets no folder.
- **Approve or decline a `Proposed` part:** approval makes it `Not Started`; declining makes it `Removed (declined <YYYY-MM-DD>: <reason>)`.
- **Remove a part** (Product Owner only): first report which parts depend on it and, if its implementation began, which code already exists. Record the Product Owner's decision about that code in the annotation, for example `Removed (removed <YYYY-MM-DD>: <reason>; code kept as decided)`. Its folder stays as history with its stages unchanged; revert no code and continue no command on it.
- **Restore a removed part** (Product Owner only): remove the `Removed` annotation and set the status that the part's hub gives (`Not Started` without a folder).
- **Pause a part** (Product Owner's explicit decision only, at a stable checkpoint, for example between parent slices): set the status to `Paused`, annotated with the date, the reason and what it waits for, for example `Paused (2026-12-22: growth is wrong; waits for Q-001)`, and add what it waits for to `Depends on`. Leave the part's stages, slices, evidence and failed-attempt counts unchanged. `Paused` stays until `/rdd-implement` or `/rdd-reconcile` resumes the part under the order of work, or the part is completed or removed.
- After any change, update the affected lines of `## Current State`, evaluate `Closure` and set the Superstory's row in the Version Control Hub accordingly, as the rules define. If every row is `Removed`, ask the Product Owner whether to close it.

## 4. Boundaries & Report

- Never perform or complete a stage of a part or a fix, create a part folder, approve a part, remove, pause or resume one on your own, or start an implementation. Never edit a part's own files.
- Report the hub path, every row written or changed, `Closure`, the version's row and the next action for each waiting part (for example `/rdd-specify --superstory <path> <requirements>` or `/rdd-register-story --superstory <path> <title>`).
- **Record contracts:** the Superstory hub and the Version Control Hub row are machine-readable records; write them as [Machine-Readable Record Contracts](../../../DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts) defines. At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.

## 5. Turn a Story into a Superstory

Only on the request `/rdd-superstory <path of a Story> <request to turn it into a Superstory>`, under the conversion sentence of [Superstories](../../../DEVELOPMENT_METHODOLOGY.md#superstories). It is an authorized relocation of that one Story.

1. **Check, and refuse with the reason, writing nothing:** the target must be an ordinary Story (its hub has a `## Stages` and no `## Parts` section) at `stories/<NNN>-<name>/` of an `In Development` version, and its `5. Implement` must read `Not Started`. Refuse a Story whose implementation has begun, a part, a Superstory, Story 000 and a Story of a `Released` version.
2. **Propose and wait for approval:** the new paths, the Superstory hub, and the list of structural links that will be repaired and of occurrences that cannot be classified. Nothing is written before the Product Owner approves.
3. **Relocate.** The folder `stories/<NNN>-<name>/` keeps its number and name. Create `stories/<NNN>-<name>/001-<name>/` and move into it every file and folder of the Story unchanged, its hub renamed to `001-<name>.md`; the hub's title heading becomes `# 001-<name>`, and nothing else in any file changes: stages, approvals, decisions and evidence stay. Move the Story's Sandbox case from `<version>/<NNN>-<name>/` to `<version>/<NNN>-<name>/001-<name>/`.
4. **Write the Superstory hub** at the former hub's path, from the template of section 2: the Story's `Name` and `Version`, `Closure: Not Closed`, the goal the Product Owner gives, a dated shared decision that records the conversion and the part's former path, and the row `[001-<name>](./001-<name>/001-<name>.md)` with `—` and the status its hub gives.
5. **Repair links** to the Story's files so that they point into the part, by the structural link rules of `/rdd-rename-version` (link destinations, link text that mirrors them, path identifiers in inline code), in the Markdown of `knowledge/`; relative links inside the moved files that leave the folder gain one level. The version's Stories row is **not** repaired: it stays with the Superstory. Report every occurrence that cannot be classified instead of rewriting it.
6. If interrupted, inspect the actual files and complete only what is missing; never create a second part or Superstory. Report the old and new paths, the repaired links by class and what was left.

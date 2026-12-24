# Research notes — Superstory in Studio

Discovery of 2026-12-23, by reading the code and documents at `351d1cd`. Nothing was run in a browser.

## 1. What Story 004 left to Studio, checked against the code

| Left by [Story 004, section 4](../004-superstory/01-spec.md#4-scope--out-of-scope) | Studio now |
|---|---|
| A drawing for a Superstory | `packages/presentation/src/world/ongoing.ts` (`kindOf`) recognizes `stories/<NNN>-<name>` by name only, so a Superstory is drawn as a Story's construction site. The records message carries no Superstory (`packages/core/src/snapshot/message.ts`), so it has "no information" |
| Recognition of nested Stories and their documents | Recognition ends at depth 4 below `knowledge/ongoing`. Nested Stories are ordinary buildings and their documents ordinary billboards, although their states already arrive in the message |
| Actions board for nested Stories, none for a Superstory | `storyBoardOf` gives a board to every folder recognized as a Story: the Superstory has one that offers all six stage commands, nested Stories have none |
| Nested targets | `targetSegments` (`packages/core/src/shared/targets.ts`) accepts a Story path of exactly five segments; the page and the server both use it, so a nested Story is refused |
| Terminal names | `TerminalCloud.tsx` names a terminal "Story NNN" from the same five segments; a nested target would read "Project" |
| Faster refresh for nested hubs | `apps/studio/src/server/records.ts` reads again only after a change at most six segments deep. A nested hub has seven, so its change waits for the 20-second reading |
| Buttons for the two new commands | `packages/agents/src/command-contract.ts` holds a fixed list of ten commands; neither new command is in it |

Also found:

- **The release count** already includes nested Stories, because they arrive by path. A Superstory that is itself not closed, and approved parts that have no folder yet, are not counted by anything.
- **Core already reads** a Superstory hub: name, closure, and the parts in table order with their statuses (`readSuperstoryHub`). Only the message to the page leaves it out.
- **A missing, unreadable or ambiguous hub** is read by Core as an ordinary Story without information, and the folders inside are then not read at all: only the hub says that a folder is a Superstory.
- **The public website** draws the world from the same shared package and message, so a change to the message is a change to that contract.
- **Public Documentation:** 13 pages mention Superstories; `guides/parallel-work.md` says that RDD Studio does not show them yet (PM-1).
- **Deeper nesting later:** nothing found prevents it, as long as a Story is identified by its full path and its parent, not by a second fixed depth.

## 2. Methodology gap: a pause cannot be read

- A pause is recorded only as an annotation of the part's status, for example `In Progress (paused 2026-12-22: growth is wrong; waits for Q-001)`. The parts table is authoritative for it (RDD Core §1, Superstories).
- The record contracts say of everything after the state term: "human annotation: readers ignore it and never interpret it" (RDD Core §1, Machine-Readable Record Contracts, State cells). Contract C10 has the terms `Proposed`, `Not Started`, `In Progress`, `Completed` and `Removed`, and no pause.
- So Studio may read `In Progress` and nothing more. The part's own hub does not help: a pause leaves its stages unchanged.
- **Effect:** with one part paused and another being implemented, both have a begun Implement stage and an unfinished Reconcile. Studio would show two parts being implemented, where the methodology allows one.

**Readable today without any change:** finished parts and the total, closure, `Proposed` (waits for approval), a nested Story's `Awaiting Approval`, and which nested Stories have begun Implement.

**Not readable, of the same kind:** whether a fix listed in the hub is being worked on, and what `## Current State` says in words. Both stay visible in the hub document's text.

**State of methodology `3.1.0`:** frozen on 2026-12-23, in no published Toolkit. `3.0.0` was corrected after its freeze and before publication on the Product Owner's authorization (Issue `Q-033`), so there is a precedent. `DEVELOPMENT_METHODOLOGY.md` grew by 5,996 of the 6,000 characters approved in Story 004, so an added sentence needs a new allowance.

### Decision of the Product Owner, 2026-12-23

`Paused` becomes a status of the parts table, for example `Paused (2026-12-22: growth is wrong; waits for Q-001)`. The rule that readers never interpret annotations keeps no exception. The part's hub does not change during a pause, and the table stays authoritative for pauses.

**Checked against every rule, Skill, reader and page that handles a pause: no problem found.**

- Nothing is lost: a part can be paused only after its implementation has begun, so `Paused` implies that it was in progress; its hub keeps the stages.
- Closure is unaffected: a `Paused` row is neither `Completed` nor `Removed`.
- The term begins no other term of the set, so the reader's rule for state cells holds.
- No hub in `knowledge/` uses the old form, and no published Toolkit contains it. Only test data does.

**The correction must state one thing explicitly:** `/rdd-sync-superstory`, and a stage command that revises a paused part's documents (for example `/rdd-plan`), set the row from the part's hub, which reads as in progress. They must leave `Paused` in place; only resuming the part, its completion or its removal ends it.

## 3. What helps when a Superstory's hub is missing or broken

Checked on 2026-12-23 by reading the Skills, `apps/studio/src/server/workingTree/service.ts` and its tests. Not tried in a browser.

| Means | Does it help? |
|---|---|
| `/rdd-sync-superstory` | **No.** It finds its target by a hub with `## Parts` and no `## Stages`. Without a hub it has no target; with both sections it stops and reports; with neither, the folder is not a Superstory to it |
| `/rdd-superstory` | **No.** Its change mode needs the same hub, and its create mode makes a new folder with a new number |
| Studio's Working Tree Review | **Not safely for one file.** It shows a deleted hub that Git tracks and can restore it, but **Discard Changes acts on every discardable change in the list or on none**: the server refuses a request that names fewer files (`not-exact`). Restoring the hub there would also undo every other uncommitted change and delete new files |
| The file put back from Git or a backup outside Studio | **Yes**, when such a copy exists. Studio cannot know whether one exists |
| The hub opened in Studio and corrected | **Yes** when the text can be opened: the hub holds both sections, or neither |

So the sentence names the file and the remedy, and points neither to a command nor to Discard Changes. Restoring a single file in Working Tree Review would be a change of that feature and is outside this Story.

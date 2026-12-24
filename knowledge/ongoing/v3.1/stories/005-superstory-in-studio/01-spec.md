# 005-superstory-in-studio — Specification

Status of this document: **Approved** by the Product Owner on 2026-12-23, with the change on paused parts that this text incorporates (FR-033). FR-030 and AC-014 were corrected with the approval of the plan on the same day (section 12, question 5). The places about the building, its flag and the "paused" sign were corrected after the Sandbox, with the Product Owner's approval of the same day (section 12). Decisions: section 12. Evidence: [research-notes.md](./research-notes.md).

## 1. Overview

A **Superstory** groups related Stories, its parts, under one goal ([RDD Core, Superstories](../../../../../DEVELOPMENT_METHODOLOGY.md#superstories)). This Story gives it its place in RDD Studio: a building and a hub object of its own in the Ongoing city, nested Stories that work like ordinary ones, and the commands that belong to a Superstory.

Studio shows what the project records and sends commands to the agent. It changes no status.

## 2. Problem Statement

Studio recognizes Stories at one depth only. Today a Superstory is drawn as an ordinary Story without information, and its actions board offers six stage commands that the agent refuses. The Stories inside look like plain folders without stages or actions ([notes, section 1](./research-notes.md#1-what-story-004-left-to-studio-checked-against-the-code)).

## 3. Goals

1. From outside, the user sees how far a Superstory is and whether it needs them.
2. Inside, nothing has to be learned again: nested Stories are ordinary Stories.
3. Everything a Superstory needs can be started from Studio.
4. Studio never guesses. What it cannot read, it says it cannot read.

## 4. Scope & Out of Scope

**In scope**

- Recognition and drawing of a Superstory and its hub, and of nested Stories and their documents.
- The commands for a Superstory, a new Story inside it, and a new Superstory from the New Story letter.
- Actions board, terminals, refresh and the release letter for nested Stories.
- The words of all of it in the entries' list and captions, and the public Documentation (PM-1).

**Out of scope**

- Whether a fix listed in the hub is being worked on, and the text of `## Current State` (Product Owner, 2026-12-23).
- The reason and date of a pause or removal, and what a part depends on: annotations and a column that programs do not read. All of it stays readable in the hub document.
- Turning an ordinary Story into a Superstory from Studio. The command remains available in a terminal.
- Restoring a single file in Working Tree Review.
- A Superstory inside a Superstory. Nothing is built for it (NFR-5).
- Any change to the methodology. The correction this Story depends on is separate work (section 11).
- The Product Owner's trial on a real project, which comes after this Story is closed.

## 5. User Stories

- As a Product Owner, I look at the city and see that a Superstory waits for me and has 2 of 4 parts finished. Its words and its hub object tell me that one part is also paused.
- As a Product Owner, I enter it and work on a nested Story exactly as I do on any other.
- As a Product Owner, I start the next approved part, or a new Superstory, without typing paths.
- As a Product Owner, I am told quietly when the hub's table is out of date, and which command corrects it.

## 6. Functional Requirements

### Recognition

- **FR-001** A folder `<version>/stories/<NNN>-<name>/` is shown as a Superstory when, and only when, the project's records read its hub as a Superstory hub. The name, the content of the folder and an earlier reading never decide it.
- **FR-002** Every folder directly inside a Superstory that has the name form of a Story is a Story, and its documents are Story documents. Nothing deeper is recognized, and no numbered folder inside an ordinary Story.

### The Superstory from outside

- **FR-003** In the city a Superstory is a building of its own kind: a stepped high-rise of three towers grown into one, with one flag on the roof of the tallest tower. It is clearly different from a Story's construction site, a plain folder and every other object. The building is fixed: its towers stand for nothing, and their number, proportions and colors never change. Only its height follows the amount of documents, as a Story's does. It is not a tree or a diagram.
- **FR-004** The flag shows one icon and the count of FR-005, for example "2/4", from the records alone. The icon is the first of these that is true:

  | Order | Icon | When |
  |---|---|---|
  | 1 | Waiting for you | at least one part reads `Proposed`, or a nested Story whose part is not `Removed` has a stage that reads `Awaiting Approval` |
  | 2 | In progress | at least one part reads `In Progress` |
  | 3 | Paused | at least one part reads `Paused` |
  | 4 | Not started | at least one part is counted, and every counted part reads `Not Started` |
  | 5 | Finished | `Closure` reads `Closed <date>` |

  When none is true, the flag shows the count without an icon. When no part is counted, it shows no count, and "no parts" if there is no icon either. When `Closure`, the parts table or the status of any row cannot be read, it says "no information" and nothing else.

  Nothing else is shown on the building. Further states that are true at the same time, and a table that is out of date, are said in words (FR-031) and on the hub object. The flag never moves. It grows longer with the number, up to 999 parts, and its text always has the same size.

- **FR-005** **One counting rule applies everywhere in Studio:** X is the number of `Completed` parts, and Y the number of all parts except `Removed` and `Proposed` ones. `Proposed` parts are given separately as waiting for the user's decision. When Y is zero, Studio says that no part is approved yet, not "0 of 0". When the status of any row cannot be read, no "X of Y" is given. The flag writes the count as "X/Y"; what it shows without a count is said in FR-004.
- **FR-006** Closure comes from the field `Closure` only and is never derived from the count. "3 of 3 parts finished" and "not closed" can both be true, for example while a proposed part waits; both are then said.

### Inside

- **FR-007** A Superstory is entered, left, searched and followed live like any other folder. Inside stand its hub, its nested Stories and whatever else is on disk, each only if it exists there.
- **FR-008** A nested Story looks and works like an ordinary Story in every respect: construction site, hub card, documents, stage states, task boxes, actions board with its guidance, letter, terminals and read-only documents in a released version. Its stages are shown as its own hub records them. The one difference is the sign of FR-033.

- **FR-033** A nested Story whose row in the parts table reads `Paused` carries the "paused" sign: a flat, still banner with the word "PAUSED", which hangs from a thin bar at the top of its building or scaffolding and runs down the middle of the front, over about 70 % of the height and 60 to 65 % of the width. It may cover the middle of the floors, which stay recognizable on both sides. It covers no name and no neighboring building. The crane stays as it is; a finished Story has none, and the banner hangs on its front. The entries' list and its actions board say in words that the Story is paused. Everything else about it stays like an ordinary Story: its stages are shown as its own hub records them, and its commands stay available. The sign comes from the table alone. When the table or that row cannot be read, or the row cannot be matched with the folder, there is no sign.

### The hub object

- **FR-009** The Superstory's hub is a recognizable object of its own, different from a Story's hub card. It shows the parts in the table's order, each with its number, name and recorded status, the count of FR-005 and the closure. It opens its document like every other object.
- **FR-010** It makes visible that approved parts have not been started: `Not Started` parts are distinguishable at a glance, and the words say which of them have no folder yet. The city shows no object for a part without a folder.
- **FR-011** A Superstory with more parts than the object can hold stays readable. It never hides that there are more, and the words give every part.
- **FR-012** A part whose number and name cannot be read from its row, or whose status cannot be read, is shown as "no information" in its place in the order.

### A table that is out of date

- **FR-013** Studio compares the status of a row with the part's own hub, when the nested Story exists and all its stages can be read. They differ when the hub gives another of `Not Started`, `In Progress` and `Completed` than the row, by the methodology's definitions of these statuses. `Proposed` and `Removed` rows are never compared. A `Paused` row differs only when the hub reads `Completed`.
- **FR-014** When a difference lasts, Studio says calmly, in the Superstory's words and on its hub object, that the table is out of date, names the part and both statuses, and suggests `/rdd-sync-superstory`. The hint is quiet, looks different from "waiting for you", and disappears when the two agree. The table's status stays the one that is shown and counted.
- **FR-015** No hint appears for the short time in which an agent updates the two one after the other. The plan proposes the delay. In a version that is not recorded `In Development` no hint appears.
- **FR-016** Studio never runs the command by itself.

### A hub that is missing or cannot be used

- **FR-017** A folder with the name form of a Story in `stories/` that contains at least one numbered folder of its own, and whose hub is missing, cannot be read, or shows neither a Story nor a Superstory (both sections or neither), is a neutral "no information" building. It looks like neither a Story nor a Superstory, offers no commands of either kind, and can still be entered.
- **FR-018** It gives the reason and one short sentence on what the user can do. The sentence promises only what works ([notes, section 3](./research-notes.md#3-what-helps-when-a-superstorys-hub-is-missing-or-broken)):
  - missing: "Put `<hub file>` back from Git or a backup.";
  - cannot be read: "Check that `<hub file>` opens, or put it back from Git or a backup.";
  - both sections or neither: "Open the hub and correct its sections: a Superstory has Parts and no Stages."

  It names no command and does not point to Discard Changes.
- **FR-019** The same building is used when the project's records as a whole could not be read or have not been read yet, with that reason and no advice.
- **FR-020** Until the hub can be used again, the folders inside are ordinary folders without states or actions. Afterwards everything returns without a reload.

### Commands

- **FR-021** A Superstory offers exactly two commands on its hub object and in the entries' list: `/rdd-superstory` and `/rdd-sync-superstory`. It has no stage commands. Sync is marked as suggested only while the hint of FR-014 is shown. In a version recorded `Released` neither can be started, and the reason is said. When the version's status cannot be read, both stay available without a suggestion, as on a Story's board.
- **FR-022** Their letters start with the Superstory's path. Further text is optional.
- **FR-023** Inside a Superstory of a version recorded `In Development` stands one New Story action. It starts `/rdd-specify --superstory <path>`. For any other version it is absent and the level says why.
- **FR-024** Its letter lists the approved parts that have no folder yet (rows that read `Not Started`), by number and name in the table's order, and "Another Story". Nothing is preselected, and Send waits for the choice. Choosing a part fills in its number and name. With "Another Story", the user must describe the Story. When no approved part is without a folder, there is no list. `Proposed` parts are not offered.
- **FR-025** The New Story letter of a version's `stories/` folder has a choice between "Story" and "Superstory", with "Story" selected. "Superstory" sends `/rdd-superstory` with the user's text, which is required, and shows one short sentence, for example: "A Superstory groups several Stories under one goal." The choice appears only where `/rdd-superstory` is installed.
- **FR-026** All existing rules of the letter, of availability for each agent and of dispatch apply to these commands. Studio checks again from disk, before it starts anything, that the target is still what the letter says. A command for a Superstory is refused when the folder no longer reads as one; the letter is kept.
- **FR-027** The commands of a nested Story carry its full path.
- **FR-028** Wherever Studio names a target in words (a terminal, the letter, the list of sessions), a nested Story is told apart from an ordinary Story with the same number, and a Superstory is named as one.

### Refresh and release

- **FR-029** A change in a Superstory's hub, a nested Story's hub or its task list reaches the page as fast as the same change in an ordinary Story.
- **FR-030** When the version has a Superstory that is not closed, the release letter says so first and calls the remaining Stories "other Stories", for example: "1 Superstory not closed (2 of 4 parts finished); 0 other Stories not completed". The other Stories are those outside the Superstories just named, so that no part is told twice. A closure that cannot be read is said as unknown, in the same first place. Without such a Superstory the sentence stays exactly as today and counts nested Stories as ordinary ones. It only informs and never blocks Send.

### Words

- **FR-031** Everything that FR-004 to FR-020 show, and every state of a Superstory that the flag leaves out, is said in words, in the entries' list and the captions, and is never told by color or movement alone. States are said as recorded, never as verified.

### Sandbox

- **FR-032** The Product Owner chooses the building and its flag in the Sandbox. The flag is shown there by day and by night with every icon, without an icon, with several states true at once, with "no information", and with numbers from "2/4" to "999/999". The hub object, the neutral building and a nested Story with and without the "paused" sign are shown there too, beside an ordinary Story and a plain folder.

## 7. Business Rules

- **BR-1** The methodology defines Superstories. Studio reads records, enforces nothing, and no function depends on a record being readable.
- **BR-2** The parts table is authoritative for which parts exist, their order, `Proposed`, `Removed` and `Paused`. A part's own hub is authoritative for its stages. Studio shows each as what it is and never mixes them into one status: a paused nested Story shows its own stages and, as a separate sign, the pause of the table.
- **BR-3** Unknown is never shown as zero, as not started or as an earlier value.
- **BR-4** Annotations are never read, sent to the page or interpreted.

## 8. Non-Functional Requirements

- **NFR-1** **A project without a Superstory looks and works exactly as before.** One exception was accepted by the Product Owner on 2026-12-23: the choice in the New Story letter (FR-025), in projects that have the command installed.
- **NFR-2** A project whose methodology version does not define Superstories sees no change at all.
- **NFR-3** Keyboard use, visible focus, reduced motion, light and dark, and contrast follow the rules that the existing objects follow.
- **NFR-4** The page receives only what it draws. New are, for a Superstory: its path, closure, and each part's number, name and status, or why it cannot be read. No other document text, no absolute path, and nothing leaves the machine.
- **NFR-5** A Story is identified by its full path and its parent, not by a second fixed depth, so that this design does not make deeper nesting hard later. If the plan or the Sandbox finds a design that would, the Product Owner is told.
- **NFR-6** The shared presentation draws Superstories for every consumer from the data supplied, without real capabilities. A consumer that supplies no commands shows no actions.

**Product obligations.** **PM-1** applies. The impact check of 2026-12-23 shows no drift before this Story. Affected are the pages that describe the city, its commands and Superstories: the four pages under `studio/`, `guides/parallel-work`, `reference/platforms`, `reference/skills`, `reference/glossary` and `story-lifecycle/specify`. Further pages that declare a changed source are checked too; 18 declare `product/studio.md` and 7 `product/visual-world.md`. Superstories stay "In development". The Toolkit's own statement of what Studio shows is checked as well. **PM-2** adds no work.

## 9. Acceptance Criteria

- **AC-001** (FR-001, FR-002) A Superstory hub gives a Superstory, a Story hub a Story. A numbered folder inside an ordinary Story, and one inside a nested Story, stay ordinary folders.
- **AC-002** (FR-003, FR-032) The Product Owner has chosen the building and its flag in the Sandbox, by day and by night, and has approved the hub object and the neutral building.
- **AC-003** (FR-004, FR-006) For each icon of FR-004 the flag shows exactly what the records say. When waiting, in progress and paused are true together, the flag shows waiting, and the words and the hub object say all three. Two finished and two not started parts give "2/4" without an icon, and so do four finished parts without a closure, as "4/4". An unreadable row, table or closure gives "no information". A `Closed` field, and nothing else, gives the icon for finished.
- **AC-004** (FR-005) Two `Completed`, one `Paused`, one `Not Started`, one `Removed` and one `Proposed` row give "2/4" on the flag, "2 of 4 parts finished" in the words, on the hub object and in the release letter, and one part waiting for a decision. Only `Proposed` or `Removed` rows give neither "0 of 0" nor "0/0". One unreadable row gives no count.
- **AC-005** (FR-007, FR-008, FR-027) Inside a Superstory a nested Story shows the same objects, states, board, suggestions and letter as an ordinary Story with the same records, and each of its six commands is sent with its full path. In a released version its documents are read-only.
- **AC-020** (FR-033) Of two nested Stories with the same stages, only the one whose row reads `Paused` carries the sign, says so in the entries' list and on its board, and still offers the commands that the other offers. Its stages are drawn the same. The sign goes when the row no longer reads `Paused`. An unreadable table, an unreadable row and an ordinary Story outside a Superstory show no sign.
- **AC-006** (FR-009 to FR-012) The hub object shows the parts in the table's order, tells apart every status and approved parts not started, and names those without a folder in words. No object stands for them in the city. A large table and an unreadable row are shown truthfully.
- **AC-007** (FR-013 to FR-016) A lasting difference shows the hint with the part and both statuses. A difference that ends within the delay shows none. A paused part whose hub reads as in progress, a `Proposed` or `Removed` row, an unreadable stage and a released version show none. No command starts without Send.
- **AC-008** (FR-017 to FR-020) A deleted, an unreadable and an ambiguous hub each give the neutral building with the right reason and sentence and without commands. The sentence names neither a command nor Discard Changes. Restoring the hub brings everything back without a reload. An ordinary Story without a hub and without numbered folders inside looks as before.
- **AC-009** (FR-021, FR-022, FR-026) A Superstory offers its two commands and no stage command. In a released version both are withheld with the reason. A folder that stopped being a Superstory before Send is refused, nothing starts and the letter is kept.
- **AC-010** (FR-023, FR-024) With one approved part without a folder, one with a folder and one `Proposed`, the letter lists the first and "Another Story", with nothing chosen and Send waiting. Choosing the part sends its path, number and name. "Another Story" without text is refused. Without such a part there is no list. Outside `In Development` the action is absent and the reason is said.
- **AC-011** (FR-025, NFR-1, NFR-2) "Story" is selected and works as before. "Superstory" shows the sentence and sends `/rdd-superstory` with the text; blank text is refused. Without the installed command the letter is unchanged.
- **AC-012** (FR-028) Terminals started for Story `001`, for part `001` of Superstory `004` and for Superstory `004` have three different names.
- **AC-013** (FR-029) A change in a nested hub or task list, and in a Superstory's hub, is shown without waiting for the periodic reading.
- **AC-014** (FR-030) The letter names one and several unclosed Superstories and an unreadable closure first, then the other Stories, without counting a named Superstory's parts among them. Without a Superstory, and when all are closed, the sentence is the one of today. Send stays available.
- **AC-015** (FR-031, NFR-3) Every state is available in words and by keyboard, and the existing checks for contrast and reduced motion hold for the new objects.
- **AC-016** (NFR-1, NFR-2, NFR-6) Projects without a Superstory give the same city, words and commands as before, apart from the accepted exception. A project on methodology `3.0.0` gives no difference. A consumer without commands shows the Superstory and no actions.
- **AC-017** (NFR-4, BR-4) The data sent to the page holds the items of NFR-4 and no annotation or other text of the hub.
- **AC-018** (NFR-5) The plan states how a Story's identity and parent are determined, and that no part of the design prevents deeper nesting.
- **AC-019** (PM-1) The affected public pages are checked, updated and valid, and the impact check shows no drift after Reconcile.

## 10. Edge Cases

| Case | Behavior |
|---|---|
| A new Superstory with approved parts and no folders | It can be entered: its hub stands there, and the New Story action |
| A nested folder without a row in the table | It stands as an ordinary nested Story. The hub object shows the table's rows only; `/rdd-sync-superstory` reports such a folder when it is run |
| A row beyond `Not Started` whose folder is gone | The row is shown as recorded. It is not offered for starting, and no hint appears, because there is no hub to compare with |
| Two rows with the same number, or a part that cannot be matched with one folder | Both are shown as recorded. Neither is compared or offered for starting |
| A nested Story without a hub | The same as an ordinary Story without a hub today |
| The user stands inside when the hub disappears | They stay in the folder, which follows FR-020 |
| `Closure` reads `Closed`, but a row is unfinished | Both are shown as recorded |
| A closed Superstory in a version in development | Both commands and New Story stay available. Adding a part reopens it, by the methodology |
| A Superstory divided at a release | The source keeps the rows of parts that moved, and Studio shows them as recorded, without a hint. In the destination, finished parts that stayed in the released version count as finished and have no folder |
| An ordinary Story is turned into a Superstory while Studio runs | The city follows the disk: the Story's building goes and the Superstory's appears |
| Several agents, the command installed for one only | The existing rule: each agent's availability is said on its own |

## 11. Dependencies

- **Condition for starting Implement: the methodology correction.** `Paused` becomes a status of the parts table, with date, reason and what it waits for as an annotation. It stays until the part is resumed, completed or removed; neither `/rdd-sync-superstory` nor a stage command that revises a paused part's documents replaces it. It is separate work under the unpublished number `3.1.0`, within the approved 6,000 characters. After the approval of this specification the Product Owner receives the exact text before and after, everything it touches, the new identity and the agent checks to run again, and nothing is changed before that is approved. Plan, Sandbox and Tasks do not wait for it.
- [Story `v3.1/004`](../004-superstory/004-superstory.md) delivered the methodology, the record contract and Core's reading. Both Stories ship in the same Toolkit release.
- Studio's existing city, records, commands, board, letter and release letter ([studio.md](../../../../fundamental/product/studio.md), [visual-world.md](../../../../fundamental/product/visual-world.md)).
- The shared presentation package and its data contract, which the public website uses.
- `Q-021` (`Known Behavior`): on a level with many documents the actions button lies partly under the path chips. The same holds inside a nested Story and is not changed here.

## 12. Decisions and Open Questions

**Open questions:** none.

**Decided by the Product Owner on 2026-12-23:**

| Question | Decision | Where |
|---|---|---|
| The methodology gap | `Paused` becomes a status of its own, as separate work before Implement | Section 11 |
| Fixes and `## Current State` | Left out | Section 4 |
| 1 Starting a Superstory | A choice in the New Story letter; the city does not change; the exception to "exactly as before" is accepted | FR-025, NFR-1 |
| 2 Approved parts without a folder | Chosen in the letter; visible on the hub object | FR-010, FR-024 |
| 3 The table is out of date | The table is shown, with a quiet, delayed hint | FR-013 to FR-016 |
| 4 No usable hub | A neutral building with the reason and true advice, without commands | FR-017 to FR-020 |
| 5 The release letter | A separate statement that only informs. Corrected with the approval of the plan: the Superstory first, then "other Stories" | FR-030 |
| A paused part inside (change given with the approval) | A "paused" banner on the front of the nested Story's building, and words in the entries' list and on its board. Accepted exception to "looks exactly like an ordinary Story" | FR-008, FR-033 |
| Counting | One rule everywhere; `Removed` not counted, `Proposed` separate | FR-005 |
| The building and its flag (decided in the Sandbox) | One fixed building. Its flag shows one icon and the count instead of every state; the words and the hub object say the rest | FR-003, FR-004 |

**Decided in the draft without a question and approved by the Product Owner with the specification:**

| Point | Choice | Where |
|---|---|---|
| What "in progress" means | A part in which any stage has begun, as the methodology defines it, not only one being implemented. Several can be in progress while their documents are prepared | FR-004 |
| What "waiting for you" means | A proposed part, or a stage of a nested Story awaiting approval. Other questions of an agent are not recorded in a readable form | FR-004 |
| An unreadable row | No "X of Y" at all, instead of a number that may be wrong | FR-005 |
| Released versions | No hint and no commands for a Superstory | FR-015, FR-021 |
| Turning a Story into a Superstory | Not offered in Studio | Section 4 |

These labels are local to this document and are not Issue identifiers.

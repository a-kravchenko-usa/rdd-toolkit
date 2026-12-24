# 005-superstory-in-studio — Technical Plan

Input: [01-spec.md](./01-spec.md), approved on 2026-12-23. Evidence: [research-notes.md](./research-notes.md) and the code at `3f0a76e`. Approved by the Product Owner on 2026-12-23 with the five recommendations of section 10 and one change to the release letter (4.6), which this text incorporates. The places about the building, its flag and the "paused" sign were corrected after the Sandbox and approved on the same day.

## 1. Summary

1. Core already reads a Superstory. The records message starts to carry it, as an optional addition.
2. The shared world recognizes a Superstory **from that record**, and a Story by its parent. No second fixed depth is added.
3. Three drawings are new: the building, its hub object and the neutral building. The Story's site gets a "paused" banner on its front.
4. The existing pill, board, letter and dispatch carry the new commands. Nothing new is invented for interaction.

| Where | What changes |
|---|---|
| `packages/core` | The message, one fact about an unusable hub, the shapes of targets |
| `packages/agents` | Two command ids (ten become twelve) and their targets |
| `packages/presentation` | Recognition, words, drawings, board, letter, contract text |
| `apps/studio` | Refresh rule, checks before a command starts, terminal names, wiring |
| `public-documentation` | PM-1 |

**Not changed:** the methodology, the record reader's rules, `rdd validate` and its warnings, the CLI, the observation, any dependency.

**Classification** (Test Pyramid Gate): user-facing feature, five browser scenarios. **Show-Runners:** none is configured. **Sandbox:** required by the Product Owner; nothing drawn is final before it.

**Implement does not start** before the [methodology correction](./methodology-correction-paused.md) is approved and applied. Sandbox and Tasks do not wait.

## 2. What identifies a Story (NFR-5, AC-018)

- **Identity:** the full project-relative path.
- **Parent:** the folder that directly contains it.
- **A folder holds Stories** when it is a version's `stories/`, or when the records contain it as a Superstory.
- **An entry is a Story** when its parent holds Stories, its name has the Story form, and it is not itself a Superstory. **An entry is a Story document** when its parent is a Story.

These rules refer only to the parent, so they hold at any depth. That Superstories go one level deep is decided in one place, Core's reader, which follows the methodology. Allowing more later means changing that reader; the message, recognition, targets, refresh and words stay. Found nothing that would prevent it.

## 3. Data

### 3.1 The records message (`packages/core/src/snapshot/message.ts`)

```ts
interface SuperstoryFact {
  path: string;                                   // project-relative
  closed: string | null | { no: Reason };         // the date; null for "Not Closed"
  parts: PartFact[] | { no: Reason };             // in the table's order
}
interface PartFact {
  part: { number: string; name: string } | { no: Reason };
  status: "Proposed" | "Not Started" | "In Progress" | "Paused" | "Completed" | "Removed" | { no: Reason };
}
// read records gain:  superstories?: SuperstoryFact[]
// StoryFact gains:    hub?: "missing" | "unreadable" | "ambiguous" | "neither"
```

- **`superstories`** is present only when the project has one. Every other project's message stays byte for byte the same.
- **`hub`** is present only for a folder in `stories/` that contains a numbered folder and has no usable hub (FR-017), and only under a contract set that defines Superstories. Core's reader supplies it, because "neither section" cannot be told from a broken stage table today.
- **The `Part` cell** is read when the message is built, not in the record reader, so `rdd validate` gives no new warning. Accepted are `003-high-scores` and a link with exactly that text: three digits other than `000`, a hyphen, and a name without spaces or slashes, 255 characters at most. Anything else is `invalid`. So no annotation can pass as a name (BR-4).
- **Not sent:** the Superstory's own `Name`, goal, decisions, dependencies, annotations and `## Current State`.

### 3.2 The snapshot contract

The additions are optional members, which `CONTRACTS.md` defines as compatible, so `snapshot` stays at major 1. `validateSnapshot` gets rules for the new members only. An older snapshot stays valid and is drawn as before; an older consumer ignores the additions.

### 3.3 Derived facts (new pure module `world/superstory.ts`)

| Function | Rule |
|---|---|
| Count | FR-005, the one implementation for the building, hub object, words and release letter |
| Folder of a part | Nested Stories with the same number: none means "no folder yet"; exactly one with the same name is the part's folder; anything else, or a number used by two rows, is "cannot be matched" |
| Flag of the building | FR-004: the first icon in the fixed order and the count, or the count alone, "no parts" or "no information" |
| States in words | Every state on its own, for the words and the hub object |
| Paused | The matched row reads `Paused` |
| Startable parts | `Not Started` rows with a readable number and name, a unique number and no folder |
| Differences | FR-013. From the six stages: all `Not Started` gives `Not Started`; Reconcile `Completed` gives `Completed`; otherwise `In Progress`. Sandbox `Skipped` alone does not count as begun |

**Waiting for you** also counts a nested Story that has no row in a readable table. When the table, or any row, cannot be read, the flag says "no information". The words then do not claim that Story, because the part might be `Removed`; the Story's own building still shows it.

### 3.4 The delay before "out of date" is shown

A difference is shown once the same part has shown the same two statuses **for two minutes without interruption**. A change of either status starts the time again.

- **Why two minutes:** the agent writes the two files one after the other in one invocation, and a permission question may stand between them. The hint is quiet and points at nothing urgent, so a late hint costs little and a false one costs trust.
- One small framework-free class with an injected scheduler, held by `World`. After a page reload the time starts again.

## 4. The world (`packages/presentation`)

### 4.1 Recognition and levels

- `ongoing.ts` stays the one module that names Ongoing's folders. `kindOf` receives the facts and gains three kinds: Superstory, Superstory hub, and folder without a usable hub.
- **Inside a Superstory** the hub stands first, as in a version, so that it is not at the end of many parts. Then come the folders, the other files and the New Story action.
- **Nested Stories** go through the same functions as ordinary ones, so they get the same objects, words, board and letter.
- **Without a usable hub** the entries inside are ordinary folders and documents. A hub that can be opened stands there as an ordinary document and can be corrected in Studio.
- Everything returns with the next record, through the existing adoption and follow rules; no reload is needed.

### 4.2 Drawings (`foundation/objects`)

| Object | State it is given |
|---|---|
| `superstory` (building) | The flag only: one icon or none, and a short text or none |
| `superstory-hub` (flat document) | The parts in order with number, name, status and "no folder", the count, closure, out of date |
| `unknown-hub` (neutral building) | None |
| `construction-site` (existing) | Optional `paused`: a banner on the front of the building; the crane is not changed |

- The foundation still recognizes nothing and draws what it is told. A malformed state is drawn as "no information".
- A hub object that cannot hold every part says how many more there are, as the task list does today. The words list all.
- The Superstory's building is fixed and nothing on it moves. Only its height follows the documents, as a Story's does, and only the flag's length follows its text. The measures are those of the [Sandbox notes](./02b-sandbox-notes.md).
- All SVG text, light and dark, contrast and reduced motion follow the existing guards.

### 4.3 Words

The entries' list and captions say every state, for example: "Superstory, 2 of 4 parts finished, 1 paused, 1 part waits for your decision, not closed (recorded)". For the neutral building: the reason and the sentence of FR-018. For a table out of date: "The parts table is out of date: 003 reads Not Started, its own hub In Progress. `/rdd-sync-superstory` corrects it."

### 4.4 The Superstory's two commands

**The same `actions` pill and board as a Story's**, on the Superstory's hub object and as a row of the entries' list. The board has two rows, `/rdd-superstory` and `/rdd-sync-superstory`, each with a Run, and room for the reason or the difference.

- `StoryBoard` keeps its interface; its frame is shared with a new `SuperstoryBoard`.
- `World` gets an optional handler `superstoryBoard`. Without it no pill stands there, so an existing consumer of `board` never receives a Superstory (NFR-6).
- Sync is suggested only while the hint is shown. `Released` withholds both with the reason; an unreadable version status withholds nothing (FR-021).
- A paused nested Story says so in words at the head of its board. Its rows and suggestions stay as they are (FR-033).

### 4.5 The letter

| Letter | What is new |
|---|---|
| New Story in `stories/` | A choice "Story" or "Superstory", shown when at least one offered agent has `/rdd-superstory` installed. "Superstory" changes the command and shows the sentence; the typed text is kept |
| New Story in a Superstory | The list of startable parts and "Another Story", nothing preselected |
| `/rdd-superstory`, `/rdd-sync-superstory` on a Superstory | The path stands in the text, as in a Story's letter |

- In a Superstory's New Story letter, the beginning of the command (`--superstory <path>`, then `003-high-scores` when that part is chosen) is composed by the letter and shown in the exact command. The text field holds only the user's own words, so choosing another part never damages them.
- If the chosen part stops being startable while the letter is open, the choice is cleared, the letter says so and Send waits.
- If the parts table cannot be read, there is no list and one line says why.
- The head of the letter names the target as in section 5.3.

### 4.6 The release letter

`releaseFacts` gets an optional member for Superstories. When one is not closed, `releaseRecorded` names it first and calls the rest "other Stories":

- one: "1 Superstory not closed (2 of 4 parts finished); 0 other Stories not completed";
- several: "2 Superstories not closed (004: 2 of 4 parts finished, 006: 0 of 3 parts finished); 1 other Story not completed";
- closure unreadable: "1 Superstory whose closure is unknown; 0 other Stories not completed".

The other Stories are those outside the Superstories just named, so a part is never told twice. Release Blockers and Issues follow as today. Without a Superstory, or when all are closed, the sentence stays exactly as today.

## 5. Commands and server

### 5.1 Command contract

| Command | Targets |
|---|---|
| `rdd-superstory` (new) | A Superstory; a version's `stories/` to create one |
| `rdd-sync-superstory` (new) | A Superstory |
| `rdd-specify` | Also a Superstory, for a new part |

`TargetKind` gains `superstory`. A Story target may have further numbered folders in its path. A path alone cannot say whether a folder is a Story or a Superstory, so the kind is always sent with it and checked against the records.

### 5.2 Checks before anything starts (FR-026)

All existing checks stay. New, from one fresh reading of the records from disk:

| Letter | Refused when |
|---|---|
| A nested Story | The records do not list it as a Story inside a Superstory |
| An ordinary Story | The records read the folder as a Superstory. An unreadable record refuses nothing, as today |
| A Superstory, its two commands | It does not read as a Superstory, or the version reads `Released` |
| A Superstory, New Story | It does not read as a Superstory, or the version does not read `In Development`, or nothing follows the path |
| A new Superstory | As New Story today; blank text |

One new refusal class, `target-changed`, says what the folder no longer is. The letter is kept. The server checks the Superstory, not the chosen part: the page follows the part live (4.5), the text can be edited freely, and the Skill resolves the part itself.

### 5.3 Names (FR-028)

One pure function gives the words for a target, used by the terminal's header, the letter and the board:

| Target | Words |
|---|---|
| Story `001` | "Story 001" |
| Part `001` of Superstory `004` | "Story 004/001" |
| Superstory `004` | "Superstory 004" |
| New part of `004` | "New Story in Superstory 004" |

The terminal's record gets the target kind for a Superstory only. The list of sessions names a command and a terminal today, not a target, so it does not change.

### 5.4 Refresh (FR-029)

A change now also triggers a reading when it lies below `stories/` and every folder between is a numbered one, at any depth. The rule for all other paths stays.

## 6. Cross-cutting requirements

| Obligation | How it is met |
|---|---|
| Data | Project-relative paths, part numbers, names and statuses, dates. No personal data, no classification applies |
| Methodology authority | Studio reads and says. It changes no record and runs no command by itself |
| Filesystem truth | Unknown is a reason, never zero, `Not Started` or an earlier value |
| Local-first, project isolation | No new file access, network or stored data |
| Version control independence | The advice says "from Git or a backup" as words; nothing uses Git |
| Presentation deliverables | Drawings and handlers only; without handlers no actions |
| Agent independence | Both adapters compose the new commands with their existing rules. Verified with the fixture agent, not with real agents |
| Security | The page's messages stay exact and bounded. Path shapes are checked before use, and folders are examined without following links |

**PM-1.** Affected pages: the four under `studio/`, `guides/parallel-work` ("Studio does not show them yet" becomes untrue), `reference/platforms`, `reference/skills`, `reference/glossary`, `story-lifecycle/specify`, and every page that `impact` names. `studio/terminals` counts ten commands and will say twelve. Superstories stay "In development". The validator runs at the slice that changes the pages, and `impact` again after Reconcile has changed Fundamental. The package statement (`studio-records`) was read and stays true; it is read again at the end.
**PM-2.** Adds no work. The website receives the additions with a later presentation release.

## 7. Verification

### 7.1 Below the browser

| ID | Checks |
|---|---|
| UT-1 | Message: a Superstory, every status with `Paused`, annotations left out, each unreadable form, the four `hub` values, part names accepted and refused; **no new member** without a Superstory and on methodology `3.0.0` |
| UT-2 | Snapshot rules: accepted and refused form of each new member; a snapshot without them stays valid |
| UT-3 | Derived facts: the flag for each icon, for several states at once in the fixed order, and without an icon, a count or information; the count of AC-004, zero, an unreadable row, two rows with one number, matching, differences for every pair of statuses |
| UT-4 | Delay with a fake scheduler: shown after two minutes, not before; restarted by a change; gone when the two agree; never outside `In Development` |
| UT-5 | Recognition: Superstory, nested Story and its documents; a numbered folder in an ordinary and in a nested Story stays a folder; the neutral building for each reason; a Story without a hub unchanged |
| UT-6 | Words and captions of every state, by the entries' list |
| UT-7 | Drawings in every state, the flag from "2/4" to "999/999" with its text at one size and inside its edges, the "paused" banner clear of names and neighbors, with the floors recognizable on both sides, in every stage and at several tilts, both themes, four seasons, selected or not; "no information" distinct; a large table |
| UT-8 | Boards: two commands and no stage command, suggested only with the hint, `Released`, unreadable status; the paused words; no pill without a handler |
| UT-9 | Letter: the choice, its absence without the Skill, the part list, a chosen part that goes, blank text, the exact text sent |
| UT-10 | Release statement: none and all closed (exactly the sentence of today), one, several, unreadable; the Superstory first, its parts not among the other Stories; Send stays available |
| UT-11 | Targets and names: accepted and refused paths, the three names of AC-012 |
| IT-1 | Dispatch with the fixture agent: every row of 5.2, accepted and refused; nothing starts on a refusal |
| IT-2 | Refresh: a nested hub, a nested task list and a Superstory's hub trigger a reading; an unrelated deep file does not |
| GT-1 | Existing guards: module boundaries, no inline style, contract document, text surfaces, entry sizes |
| GT-2 | **Unchanged projects** (NFR-1, NFR-2): the existing city, word and layout-baseline tests pass without a changed expectation |
| DOC-1 | Documentation validator and impact check |

**Expectations that change because the approved behavior changes:** the count of commands (ten) in two test files, and the Story 004 test that no Superstory is in the message. No other expectation may change without a stated reason.

### 7.2 Browser scenarios

In Chromium and WebKit, on Studio's own page, with synthetic projects and the fixture agent. "The test" stands in for the agent when a file changes.

### SC-001: See a Superstory and work on a nested Story [Happy Path]
- **Target Surface:** Studio's page
- **Precondition:** Version `v1` in development. Superstory `004-game` with two `Completed` parts, `003` `In Progress`, one `Paused`, one `Removed` and one `Proposed`. An ordinary Story `001`. In the hub of `003`, Specify reads `Completed` and Plan `Not Started`.
- **Steps:**
  1. Enter `v1`, then `stories`, and read the entries' list.
  2. Enter `004-game`.
  3. Open the actions of the nested Story `003` and run Plan.
  4. Send the letter.
- **Expected Result (Pass/Fail Oracle):** The list says "2 of 4 parts finished", in progress, one paused, one waiting and not closed. Inside, the hub stands first and `003` has the board of an ordinary Story. The agent is started once with `/rdd-plan` and the full nested path. The terminal's header says "Story 004/003".

### SC-002: Start an approved part, and a new Superstory [Happy Path]
- **Target Surface:** Studio's page
- **Precondition:** Superstory `004-game` with a `Not Started` part `005-menu` without a folder, a `Not Started` part with a folder, and a `Proposed` part.
- **Steps:**
  1. Inside `004-game`, activate New Story and press Send without a choice.
  2. Choose `005-menu` and send.
  3. In `stories/`, activate New Story, choose "Superstory", write a goal and send.
- **Expected Result (Pass/Fail Oracle):** The list offers `005-menu` and "Another Story" only, with nothing chosen, and the first Send starts nothing. The first start carries `/rdd-specify --superstory <path> 005-menu`, the second `/rdd-superstory` with the goal. "Story" was selected when the letter opened.

### SC-003: A paused part and a table that is out of date [Edge Case]
- **Target Surface:** Studio's page, with the page's clock controlled by the test
- **Precondition:** Superstory `004-game`. Part `002` reads `In Progress` in the table and in its own hub. Part `003` reads `Paused` in the table and in progress in its own hub.
- **Steps:**
  1. Look at `003` inside the Superstory.
  2. The test completes every stage in the hub of `002` and leaves its row. Move the clock by one minute, then past two.
  3. Open the Superstory's actions.
  4. The test corrects the row.
- **Expected Result (Pass/Fail Oracle):** `003` carries the paused sign and words, and no hint names it. After one minute there is no hint; after two the hint names `002` and both statuses, and sync is suggested. No agent starts by itself. After the correction the hint and the suggestion are gone.

### SC-004: The hub disappears and comes back [Edge Case]
- **Target Surface:** Studio's page
- **Precondition:** The user stands inside `004-game`.
- **Steps:**
  1. The test deletes the hub.
  2. Go up to `stories/` and read the entry.
  3. The test writes a hub with both sections, then the original hub.
- **Expected Result (Pass/Fail Oracle):** The user stays in the folder, whose numbered folders become ordinary ones without actions. Outside stands the neutral building with "missing" and its sentence, then with the sentence for both sections, without a command and without the words "Discard Changes". With the original hub everything returns without a reload.

### SC-005: Commands that must not start [Guard]
- **Target Surface:** Studio's page and server
- **Precondition:** One Superstory in a version in development, one in a released version.
- **Steps:**
  1. In the released version, open the Superstory's actions and look for New Story.
  2. In the other, open the letter of `/rdd-superstory` with extra text. The test removes the hub's Parts section. Send at once.
- **Expected Result (Pass/Fail Oracle):** In the released version both commands are withheld with the reason, New Story is absent and the level says why, and a nested document opens read-only. The second letter is refused with the reason, keeps its text, and the agent was never started.

### 7.3 Coverage

| Criteria | Verified by |
|---|---|
| AC-001 | UT-5 |
| AC-002 | Sandbox approval |
| AC-003, AC-004 | UT-3, UT-6, UT-7, UT-10, SC-001 |
| AC-005 | UT-5, UT-8, IT-1, SC-001, SC-005 |
| AC-006 | UT-3, UT-6, UT-7 |
| AC-007 | UT-3, UT-4, UT-8, SC-003 |
| AC-008 | UT-1, UT-5, UT-6, SC-004 |
| AC-009 | UT-8, IT-1, SC-005 |
| AC-010 | UT-3, UT-9, IT-1, SC-002, SC-005 |
| AC-011 | UT-9, IT-1, SC-002 |
| AC-012 | UT-11, SC-001 |
| AC-013 | IT-2, SC-003, SC-004 |
| AC-014 | UT-10 |
| AC-015 | UT-6, GT-1, the existing contrast and reduced-motion checks extended to the new objects |
| AC-016 | UT-1, UT-8, GT-2 |
| AC-017 | UT-1, UT-2 |
| AC-018 | Section 2, UT-5, UT-11 |
| AC-019 | DOC-1 |
| AC-020 | UT-3, UT-6 to UT-8, SC-003 |

Every requirement FR-001 to FR-033 is covered through the criterion that names it.

### 7.4 When it runs

- **Slice checks:** typecheck and lint of the affected workspaces and dependents, then only the files above that the slice changes and direct consumers of a changed contract. No whole suite and no full run.
- **Full Tests** (`npm test -- --ordinary`), once after the last slice. The last run took 12 min 34 s (2026-12-23).
- **Commit, push and release checks** are separate. No complex infrastructure test is added to the list.
- **Existing evidence:** at the Full Tests of `3623035`, 7,497 of 7,499 passed; the two failures are a known flaky latency test and `Q-080`. Neither concerns this surface.
- **Not covered automatically:** Safari and Chrome themselves, assistive technology, real agents, and how a movement looks.

## 8. Sandbox

One case, `apps/sandbox/src/experiments/v3.1/005-superstory-in-studio/`, mock data only, on the existing foundation.

**To decide there**

1. **The building and its flag.** Chosen on 2026-12-23: a stepped high-rise of three towers grown into one, and on its roof a flat, still flag with one icon and the count. The starting directions with one house, gate or window for each part were rejected.
2. **The hub object**, with few, many and unreadable parts, approved parts without a folder, and the hint.
3. **The neutral building**, beside a Story, a Superstory and a plain folder.
4. **The "paused" sign** on a Story's site. Chosen on 2026-12-23: a still banner with the word "PAUSED", which hangs from a thin bar down the front of the building.
5. **The two-row board** and the two choices in the letter.

If a decision there changes this plan, the plan is revised and approved again before Tasks.

## 9. Order and risks

Suggested order for `/rdd-tasks`, each usable on its own:

1. **A Superstory is seen from outside:** message, recognition, building, words, neutral building.
2. **Work on nested Stories:** documents, board, dispatch, names, refresh, paused sign.
3. **The hub object, the hint and the two commands.**
4. **New Story in a Superstory, a new Superstory, the release letter.**
5. **Contract text and public Documentation.**

| Risk | Mitigation |
|---|---|
| R-1. The correction is not approved or changes its form | Implement waits. Only the status `Paused` and the sign depend on it |
| R-2. **Entry size limits are nearly used up** (table below) | A decision is needed, section 10, point 2 |
| R-3. The flag shows one state although several are true | Accepted by the Product Owner, in a fixed order that begins with what waits for the user. The words and the hub object always say all |
| R-4. An agent takes longer than two minutes between its two writes | The hint appears early and goes by itself. It is quiet, and nothing runs. The value is one constant |
| R-5. A dispatch reads all records again | Measured before at 74 to 99 ms for 200 Stories; New Story and Release already do it |
| R-6. A methodology `3.0.0` project with a numbered folder inside a Story | Section 10, point 3 |
| R-7. Both Stories must ship together | Recorded in both hubs; nothing here releases anything |

Measured for this plan on 2026-12-23 with the repository's own measuring code (not a recorded test). The limit is the recorded size plus 10 %:

| Entry | JavaScript now | Limit | Left |
|---|---|---|---|
| `snapshot` | 46,543 | 47,206 | 663 bytes |
| `commands` | 60,685 | 61,848 | 1,163 bytes |
| `world` | 200,489 | 210,580 | 10,091 bytes |

## 10. Decisions of the Product Owner

All five recommendations were approved on 2026-12-23 with the plan.

1. **Delay of the hint: two minutes** (3.4).
2. **New recorded sizes.** The limits exist to catch code that is included twice by mistake. The new rules, the second board and the letter's choices will very probably exceed the first two. Recommendation: at the end of Implement, record new sizes for `snapshot`, `commands` and, if needed, `world`, after checking that the growth is this Story's own code. You see the numbers before they are recorded.
3. **Before the records are read, or when reading fails, Studio cannot know the methodology version.** FR-019 then asks for the neutral building, while NFR-2 promises no change on `3.0.0`. They meet only in one rare case: a Story folder that contains a numbered folder. Recommendation: follow FR-019. In such a project the building is neutral until the first reading, or while reading fails; after a successful reading nothing differs.
4. **The two commands stand on the same actions board as a Story's** (4.4), not as two separate buttons on the hub object. Confirmed or changed in the Sandbox.
5. **Before a part is started, the server checks the Superstory and the version, not the part** (5.2).

No Issue is registered by this plan. Nothing in the version's registries applies except `Q-021` (`Known Behavior`), which the specification already cites.

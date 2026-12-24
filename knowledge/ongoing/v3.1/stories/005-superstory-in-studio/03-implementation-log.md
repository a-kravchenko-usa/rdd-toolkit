# 005-superstory-in-studio — Implementation log

Started on 2026-12-23 at `c428dc5`, branch `v3.1`, clean working tree, by the Product Owner's `/rdd-implement`. Slices: [03-tasks.md](./03-tasks.md).

**Entry gate:** Specification, Plan, Sandbox and Tasks are approved. The [methodology correction](./methodology-correction-paused.md#6-application-and-agent-sessions-2026-12-23) is applied (`d6d88df`) and its agent checks have passed; the term `Paused` is in the `3.1.0` contract data.

## Slice 1. A Superstory is seen from outside

**Code (2026-12-23):** 1.1 message and snapshot rules; 1.2 `world/superstory.ts` and recognition by the parent; 1.3 `foundation/objects/superstory.tsx` and `unknownHub.tsx`; 1.4 words in the entries' list and captions.

**Added to the mapped checks:** `test/foundation/boundary.test.ts` and `test/world/boundary.test.ts` of `packages/presentation`: they list the modules and allowed imports, and three modules are new.

**Failed runs, all corrected:**

| Check | Attempt | Cause |
|---|---|---|
| `world/superstory`, `world/ongoing`, `guards` (8 tests) | 1 (run twice without a change in between, the second time to read the trace) | One bug: every part name was read as "no information". Wrong expectations in three new tests. The pinned number of foundation modules (86, now 88) |
| `world-contrast`, "every place" in both engines | 1 | The flag's print at night, see below. Attempt 2 passed after the decision |

**Comparison with the Sandbox:** the building with its flag, the neutral building and the places of their names were rendered from the Sandbox code and from production: 21,760 pictures (17 flags, four sizes, four scroll positions, both themes, five hours, selected or not). The markup is identical, apart from `data-` attributes and one group without attributes, which draw nothing.

**The flag's print at night.** Carried over unchanged, it has 4.29:1 (4.38:1 at dawn, 4.34:1 at dusk). The city's rule for text of this size is 4.5:1 (NFR-3), and `world-contrast.test.ts` refuses it. Both versions were shown to the Product Owner, who chose on 2026-12-23: print and stripes use the day's cream `#fff8ec` at night too (4.75:1 at night, never below 4.51:1); cloth, size and shape stay as approved. The comparison above was made before this one change.

**Verification, passed (uncommitted tree on `c428dc5`, about 2 minutes in total):** typecheck and lint; `packages/core` 4 files, 88 tests; `packages/presentation` 11 files, 427 tests; `apps/studio` 5 files, 58 tests; `tests/browser` `world-contrast` 14 tests in Chromium and WebKit. Changed expectations: Story 004's test in `apps/studio/test/records.test.ts` (as planned) and the lists of modules above. No `SC-*` in this slice. Show-Runners: none configured. PM-1: `impact` run for the record: no drift (exit 0), as no declared source has changed yet.

## Slice 2. Work on a nested Story

**Code (2026-12-23):** 2.1 targets of any depth and one function for their names (`packages/core/src/shared/targets.ts`), the check of the folder on disk before a start and the refusal `target-changed`; 2.2 the refresh rule; 2.3 `foundation/objects/pausedBanner.tsx` and the words. A nested Story's board says "Story 004/003" above its name, with "paused" beside it, so that no row moves.

**Added to the mapped checks:** `foundation/boundary`, `foundation/objects`, `guards`, `isolation`, `contract-document` (presentation), `page/porthole` (names of terminals) and `composer-render` (Studio).

**Failed runs:** one, corrected. The import guard of the `commands` entry (attempt 1) did not know `world/superstory.ts`. It is allowed now: the module is pure, and the pause and the count keep one implementation.

**Comparison with the Sandbox:** 7,680 pictures of the "paused" banner on every stage; the markup is identical.

**Verification, passed:** `packages/core` 7 tests, `packages/agents` 69, `packages/presentation` 301 (one corrected as above and run again with slice 3), `apps/studio` 114, `tests/browser` 4: **SC-001 and SC-004** in Chromium and WebKit. About 1 minute.

## Slice 3. The hub object, the quiet hint and the two commands

**Code (2026-12-23):** 3.1 `foundation/objects/superstoryHub.tsx`; 3.2 differences in `world/superstory.ts` and the delay in `world/superstory-hint.ts`; 3.3 two command ids (twelve), `SuperstoryBoard` on a frame shared with `StoryBoard` (`BoardFrame.tsx`), the handler `superstoryBoard`, the server's checks.

**Decided within the approved scope:**

- "Nothing needs to be corrected." stands on the board only where everything was read and agrees. While a difference is younger than two minutes, or something cannot be read, the board does not say it.
- Several differences: the hub object names the first and counts the others; the words name all.
- A closure that cannot be read has the words "closure: no information" in the place of "not closed". The Sandbox had no picture of it.

**Comparison with the Sandbox:** the hub object in 336 pictures (six tables, four places, both themes, seven hours). Identical by day and by night. **At twilight** the Sandbox's fixed grey would be unreadable on the half-dark paper (a state it never showed), so the city's rule for readable words on paper applies, as on every other document. The paper lights while it is selected or open, also as every other one does. The board and both letters were compared by eye with the Sandbox's page (point 4), by day and by night: the same.

**Failed runs, corrected:** attempt 1 with four failures: the guard that lets one module read a Story's guidance (the new module no longer imports from it); two new tests that expected a place no static rendering reaches (moved to the browser, `world-contrast.test.ts`); one new dispatch test that did not wait for its own agent. Three of the four results of that run were not recorded: a browser test that builds a page writes into the working tree, and the recorder then refuses the runs beside it. Such tests now run after the others.

**Verification, passed:** `packages/agents` 246, `packages/presentation` 401, `apps/studio` 69, `tests/browser` 24, among them **SC-003** and the contrast scan in Chromium and WebKit. 38 seconds. Changed expectations: the number of commands in the two planned files.

## Slice 4. Start a part, and start a new Superstory

**Code (2026-12-23):** 4.1 the New Story action inside a Superstory and its letter; 4.2 the choice in a version's letter. The letter holds what can be started (`draft.superstory`) and follows the records while it is out. Ordinary letters keep their six lines of text; the letter inside a Superstory has two, as in the Sandbox.

**Failed runs, corrected:** SC-002 and SC-005 (attempt 1, both engines): the scripts clicked a Send button that is deliberately marked as waiting, and a path chip that lay under another chip (see Observations). Both are pressed by the keyboard now. No product change.

**Verification, passed:** `packages/presentation` 293, `apps/studio` 136, `tests/browser` 4: **SC-002 and SC-005** in Chromium and WebKit. About 4 minutes, of which 2 were the failed attempt.

## Slice 5. The release letter names an unclosed Superstory

**Code (2026-12-23):** `releaseFacts` and `releaseRecorded`. **Verification, passed** together with slice 4 and once more alone: `packages/presentation` 81, `apps/studio` 41. 8 seconds. Without an unclosed Superstory the sentence is exactly the one of before.

## Observations

- **The first path chip can lie under the status chip.** Seen at 1440 px with a long project path: the "Up to date" chip then moves to the second line and covers "Ongoing". It happens on every level of either city and is older than this Story. Registered as `Q-081`.
- **Another session works in this folder.** On 2026-12-23 it registered the Stories `006` and `007`. Their files are not touched here.
- **Show-Runners** for slices 2 to 5: none configured.

## Slice 6. Public Documentation and recorded sizes

**Pages (2026-12-23):** nine pages belong to this Story's subject. Seven are edited (`studio/visual-world`, `studio/terminals`, `guides/parallel-work`, `reference/platforms`, `reference/skills`, `reference/glossary`, `story-lifecycle/specify`); `studio` and `studio/knowledge` stay true as they are. `impact` names four pages with changed sources: `studio`, `studio/knowledge`, `studio/terminals` and `reference/troubleshooting`. All were checked: [documentation-check.md](./documentation-check.md). The line numbers of four picture placeholders in the inventory fixture moved with the text.

**Sizes, measured before they were recorded** (bytes; the limit is the recorded size plus 10 %):

| Entry | | Recorded | Limit | Before this Story | Now |
|---|---|---|---|---|---|
| `snapshot` | JavaScript | 42,914 | 47,206 | 46,543 | 49,362 |
| | gzip | 12,531 | 13,785 | | 13,957 |
| `world` | JavaScript | 191,436 | 210,580 | 200,489 | 225,208 |
| | gzip | 62,760 | 69,036 | | 73,305 |
| `commands` | JavaScript | 56,225 | 61,848 | 60,685 | 71,488 |
| | gzip | 20,546 | 22,601 | | 24,534 |

Every other value is inside its limit. No module is in any of the three bundles twice (23, 99 and 38 modules), and the growth lies in the files that this Story adds or changes.

**Sizes recorded (2026-12-23).** The Product Owner approved the new sizes of `snapshot`, `world` and `commands`. A new session measured again and got the same six JavaScript values; exactly these are now in `tests/browser/baselines/sizes.json`. The style values were not part of the table and stay as recorded; they are inside their limits.

**Verification of the pages, passed:** `public-documentation` 4 files, 89 tests (attempt 1 failed on the four line numbers above).

### Commit Gate (2026-12-23, 16:41 to 16:52, about 9 minutes of runs)

The Product Owner allowed both commits. Uncommitted tree on `c428dc5`; typecheck and lint passed.

| Ring | What | Result |
|---|---|---|
| 0 | `packages/core`, `packages/agents`, `packages/presentation`, `apps/studio`, `apps/sandbox`, `public-documentation`, whole | 5,311 of 5,313 passed; the two failures are below |
| 0 | `apps/cli`, whole | 817 of 818 passed, **not recorded**: the other session saved two files of Story `007` during the run, and the recorder then refuses it. Full Tests runs it again |
| 0 | `tools/distribution` and `tools/presentation`, their ordinary files | 453 and 158 passed |
| 1 | `tests/browser`: `sizes`, the five `superstory-*` files, `world-contrast`, `commands-interface` | 48 passed, not recorded for the same reason; run again: 47 of 48, see below |
| 2 | `tests/reporter`, `packages/schemas`, `tools/migration-fixtures` | 163 passed |

| Failure | Class | Outcome |
|---|---|---|
| `packages/presentation` `entries.test.ts`: 236 names of `./foundation`, expected 227 | Out-of-date test: this Story adds exactly nine names. The file was missing from the checks mapped to slices 1 to 3 | Expectation and its reason updated; 15 of 15 passed |
| `apps/studio` `ws-add-ons.test.ts`, the control | `Q-080`, not caused by this Story | Unchanged; for the Product Owner's disposition |
| `apps/cli` SC-002 of `studio-terminal-scenarios`: 54.8 ms against 50 ms | Known flake under load | Passed alone |
| `tests/browser` SC-005 in Chromium: the board was still out 30 s after Escape | Flake: passed before and, alone, after it, without a change | [Registered](../../../../../tests/status/FLAKY.md) with the suspected cause; nothing changed on a guess |

### Verification of the pages against the committed sources (PM-1)

At `74111de`, this Story's commit: `verify-page` for `studio`, `studio/knowledge`, `studio/terminals` and `reference/troubleshooting`, each citing its section of the [check](./documentation-check.md). `impact` then reports no drift (exit 0), and the four `public-documentation` files pass, 89 of 89. **Slice 6 is complete.** Show-Runners: none configured.

## Full Tests (2026-12-23)

**Command and set:** the ordinary set of `npm test -- --ordinary`, run in parts through the same recorder, each workspace with its listed files excluded; the 32 complex infrastructure files were left out. **State:** `3a4dd53`, clean, in private copies of the commit, because another session was writing in the shared folder: a first attempt there was refused by the recorder for four workspaces. **Duration:** 221 s for everything but the browser, side by side, then 348 s for `tests/browser` alone. The results were brought into `tests/status/TEST-STATUS.md` with the reporter's own functions, with their times and revision.

**Result: 7,720 of 7,722 passed.** `apps/cli` 814, `apps/sandbox` 107, `apps/studio` 2,132, `packages/agents` 448, `packages/core` 1,278, `packages/methodology` 247, `packages/presentation` 1,209, `packages/schemas` 27, `public-documentation` 119, `tests/browser` 236, `tests/reporter` 43, `tools/distribution` 453, `tools/methodology` 396, `tools/migration-fixtures` 55, `tools/presentation` 158. Three of these first ran into a 5-second limit under load and passed alone ([registry](../../../../../tests/status/FLAKY.md)).

**Open, for the Product Owner's disposition; Implement is not complete before it:**

1. `apps/studio` `ws-add-ons.test.ts`, the control: `Q-080`, older than this Story and not caused by it.
2. `tests/browser` `superstory-refused.test.ts`, **SC-005 in Chromium**, line 38: Escape, pressed right after the actions board appeared, did not close it within 30 s.
   - **Failed attempts at this step: 2** (Commit Gate at 16:51, Full Tests at 17:05), so the limit is reached and nothing more was run or changed. It passed twice between and before them, once of these alone; WebKit always passed. The steps after line 38 did not run in the failed runs; they passed in the others.
   - **Cause, suspected and not proven:** the board is on the page a moment before `BoardFrame.tsx` attaches its Escape listener (in `useEffect`, after painting). An Escape in that moment is lost, and a second one would work. The listener's code is the same as in the Story board before this Story.
   - **Proposal:** attach the listener before painting (`useLayoutEffect`), with a test of its own, and run SC-005 again.

## After Full Tests: the lost Escape, and the dispositions (2026-12-23)

**Decided by the Product Owner:** fix the Escape as proposed, for the Story board too, with a test and one more attempt; run SC-005 and the tests the fix touches, not the full set. `Q-080` stays `Open` and does not block this Story. Implement can close.

**Cause confirmed.** A new test in `tests/browser/test/commands-interface.test.ts` presses Escape at the moment the board enters the page. Before the fix it failed in both engines, on the Story board, so the defect is older than this Story. **Fix:** `BoardFrame.tsx`, which both boards use, takes the focus and attaches its key listener in `useLayoutEffect`, before the board is painted.

**Verification, passed** (uncommitted on `3a4dd53`): typecheck and lint; `packages/presentation` 146, `apps/studio` 148; `tests/browser` 50, among them the new test, **SC-005** and the other four scenarios, in Chromium and WebKit; the six other browser files that open or could open a board, 20 of 21. The one failure, the terminal drop of `image-attachments.test.ts` in Chromium, is a registered flake that opens no board; its file passed alone. `impact`: no drift.

**Implement is completed.** The fix came after Full Tests, which was not repeated, as the Product Owner directed.

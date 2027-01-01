# 002-serious-mode — Implementation Log

For whoever goes on: read [the Skill](../../../../../.claude/skills/rdd-implement/SKILL.md), the [hub](./002-serious-mode.md), the [plan](./02-plan.md), the [tasks](./03-tasks.md) and this log.

## Standing directions of the orchestrating agent (2026-12-30)

- Slices in order. **Stop after 2, 7 and 12** with pictures kept outside the repository. Otherwise go on when a gate has passed.
- **Slice 13 was blocked** until the Product Owner had approved the wording. It was approved by the Product Owner on 2026-12-31 («Да, на оба»), and the orchestrating agent, which put it into `AGENTS.md`, released the slice the same day. `AGENTS.md` is not edited further.
- **Stop at once when:** moving a live terminal breaks what re-attachment does not; the same test fails a second time; a slice comes near ten minutes or needs a broader run; an existing assertion of the world must change beyond the planned ones; a requirement or the plan proves wrong in more than a detail.
- No commit by this agent, no push. The same answer allows one local commit of the whole Story, which the orchestrating agent makes. `CHANGELOG.md`, Fundamental and the records of Story 001 are not touched.
- **Computer: never more than half of it,** the Product Owner's direction of 2026-12-30, until he lifts it: «используй половину лоада. То есть никогда не грузи больше половины, потому что там другой сейчас еще работает чат над другим проектом.» It replaces `--maxWorkers=6` and applies to every run, Full Tests included.
  - 12 cores: everything of ours together stays at or below about 6 (600 %): workers, browsers, Studios, builds, agents. `--maxWorkers=2` for `tests/browser` and whatever starts browsers or real processes, `--maxWorkers=4` for unit and component files; builds with `--concurrency=2`. The CPU use of the whole process tree is measured in the first run of each kind; the number goes down above 600 %, and up only if it stays clearly below.
  - One thing at a time: no test beside a build, typecheck or lint, no trial beside a recorded run.
  - A run that is stopped for this is recorded as interrupted: no failed attempt, no pass.
  - Tests that measure time run alone. One that fails because of the other project's load is reported, and its bound is not loosened.
  - A slice whose verification comes near ten minutes because of this stops, with a narrower set or the reason for the orchestrating agent.
- **Never stopped:** the Sandbox server on port 5173, a `rdd studio` of the Product Owner (the installed 3.1.1, not linked to this copy) and other projects' processes. Tests use folders of their own.

- **Decisions of 2026-12-30 after the pictures of slice 7:** AC-012 and FR-013 as proposed; no "Show" at a running session; the document's kind takes no line of its own (FR-022), done in slice 8; slice 12 runs with `presentation-build` whole and last, and stops before a run that would pass ten minutes; three workers for browser tests only if the measurement with WebKit's processes stays at or below 600 %.
- **Pictures** show a neutral prompt: `PS1` is set in the synthetic project's shell, never in the user's configuration.
- **Next stop after slice 12,** with the side by side pictures. Slice 13 still blocked.
- **Before each gate:** list which guards read the changed files and add them to the slice's checks. `page-build` whenever `studio.css` or `workbench.css` changes. A correction and the run that proves it never stand in one call: the correction is seen in the file first. No file is edited while a recorded run goes on, documents included: the run is then not recorded.
- **A new browser test is tried first** outside the recorded tests, in the suite's conditions (standing clock, viewport, reduced motion), after reading the code its waits depend on. A second recorded failure still stops the work, whatever its cause.
- **`presentation-build` runs whole once more in slice 12,** after the last change of the package's entries. If the slice then comes near ten minutes, the orchestrating agent is asked first.
- **The approved case decides behavior as well as look.** Before slices 4 to 9 are closed, the part is compared with the case's code and pictures, and each difference is listed here with its reason.
- **Shadow of the document window on Knowledge** (asked on 2026-12-30): the approved case has the same values pixel by pixel; the terminal below adds the same shadow from slice 3 on. Left as it is.

## Working tree

Commit `deeec6b`, branch `v3.2`, everything of this Story uncommitted.

## Slice 1: Terminals that can move

- **Code (1.1 to 1.3) done, 2026-12-30.**
  - New `apps/studio/src/page/terminal/emulators.ts`: holds one emulator for each terminal; no browser object in it. `xterm-view.tsx`: `xtermHost()` makes, shows and parks the elements; `TerminalView` adopts and releases in a layout effect, because a released emulator must still be measured in the place it leaves. `App.tsx` makes the holder beside the controller and tells it the list of terminals. `studio.css`: `.terminal-place`, `.terminal-parking`.
  - An emulator ends when its terminal is off the list and no view shows it, so the world's closing drawing keeps its screen.
  - `tests/browser/src/fixture-page.ts` takes `plugins`, so that a fixture can build a module of Studio's page as Studio's build does.
  - Assertion change: the list of page modules in `boundary.test.ts` gets `emulators.ts` (planned rule: lists move with the code).

### Checks of Slice 1

Typecheck and lint of `apps/studio` and `tests/browser`: clean. Load before the runs 5 to 6, six workers.

| Command | Result | Time |
|---|---|---|
| `npm test -- --workspace apps/studio -- page/emulators.test page/terminals.test terminal-send-paths terminal-render world-layout attach-render test/boundary.test --maxWorkers=6` | 186 passed | 3 s |
| `npm test -- --workspace tests/browser -- emulator-move terminal-activity terminal-close-question terminal-keyboard-input terminal-rename image-attachments` | 46 passed, **4 failed** (all in the new `emulator-move`; every existing terminal test passed) | 238 s |
| `npm test -- --workspace tests/browser -- emulator-move`, after a correction of the test | 3 passed, **1 failed** | 3 s |

**Failed attempts, `emulator-move.test.ts`**

1. Both new tests, both engines. Out-of-date expectation of the new test itself: it read the drawn rows before xterm.js had drawn them, and waited for the wrong row after scrolling. A probe outside the repository, on the same fixture, showed every expected value in both engines. The test now waits for a drawn frame after a write and for the last row after scrolling, and changes the theme through the page's own function.
2. WebKit only, "keeps its screen, scroll position, selection …" (its title was shortened between the attempts; it counts as the same test, and the old title stays in `TEST-STATUS.md` as failed): `marked()` is 0 right after the mouse button is released (line 113). Chromium passed. **Hypothesis:** the same mistake once more: the selection is drawn in a later frame, and WebKit may still be finishing the scroll, which the test does not wait for either. The probe waited 400 ms after the wheel and 100 ms after the release, and found 3 marked rows before and after the move in both engines.

**Second failed attempt of one test: stopped and reported** (2-Strike Circuit Breaker).

3. **Third and last attempt, permitted by the orchestrating agent under the Product Owner's delegation of 2026-12-30,** on these conditions, all kept: wait for a state and not for a time (the rows the same over ten frames in a row, then a selection of three drawn parts); no assertion removed or weakened, two added; every other read of both tests checked for the same mistake first. `npm test -- --workspace tests/browser -- emulator-move`: **4 passed**, 6 s, `dirty:04b0c1360a1d`.

**Slice 1 complete, 2026-12-30.** Its verification took about 4 min 15 s; the estimate was 4. The five existing browser files alone took 238 s, `image-attachments` and `terminal-activity` most of it.

## Slice 2: The switch, and a first Workbench

**Complete, 2026-12-30.**

- **Server:** `shared/mode.ts` (names, words), `server/mode/{messages,service}.ts` (memory only), the literal `data-mode="world"` in `page/index.html`, replaced in `server.ts` and asserted in `run.ts` like the theme's.
- **Page:** `mode/controller.ts`; `layout/props.ts` (moved out of `WorldLayout.tsx`, with `ModePart`); `App.tsx` builds one `LayoutProps` and draws one of two layouts. `mode/SwitchChip.tsx`, `mode/place.ts`, `mode/givesWay.ts`: the world's chip.
- **Workbench:** `workbench/{WorkbenchLayout,Chips}.tsx`, `arrangement.ts`, `look.ts`, `words.ts`, `workbench.css`.
- **Place of the world's chip:** left of the theme pill; below 1024 px at the right edge under the dashed clouds (plan 4.5), both decided by the orchestrating agent on pictures. Checked by script at 480, 640, 700, 800, 900 and 1023 px, at Ongoing's root and in a version, in both engines, and recorded in `mode-switch`: nothing else moves or loses a press.
- **Brought forward from Slice 3:** the internal entry `./workbench` of the presentation package, holding only `versionsNow`, because the versions chip needs it. With it `CONTRACTS.md`, `package.json`, the guards `contract-document` and `guards`, `presentation-checks.ts` and `presentation-build.test.ts`; new `test/workbench/versions.test.ts`. All pass.
- The versions chip is text, not buttons, until the tree exists (Slice 5), and is hidden up to 1500 px as in the approved case.
- Assertion changes so far: the list of page modules in `boundary.test.ts`; the inventory's three modules.

### Checks of Slice 2

Typecheck and lint of `apps/studio`, `packages/presentation`, `tests/browser` clean, and of `tools/presentation`.

| Command | Result | Time |
|---|---|---|
| `npm test -- --workspace apps/studio -- mode-channel mode-controller workbench-arrangement workbench-chips world-layout page/render.test first-paint theme-channel boundary.test page-build page-bundle-csp --maxWorkers=6` | 220 passed, **6 failed** | 4 s |
| the same with `workbench-arrangement workbench-chips page-build` | 26 passed, **1 failed** | 1 s |
| `apps/studio`, the 11 files of the task and those that read the changed files: `emulators appearance attach-render porthole-contrast preview-styles theme-contrast theme documents-settings sessions-guards terminal-hostile-output theme-guards settings-isolation documents-protected` (attempt 3 of `page-build`, permitted) | 320 passed | 7 s |
| `packages/presentation -- workbench/ contract-document guards entries isolation fixture-classes world/boundary` | 118 passed | 2 s |
| `tools/distribution -- inventory boundary` | 66 passed, **3 failed**: the register of later declarations and the counts did not know the three new modules (planned: lists move with the code) | 2 s |
| `tools/distribution -- inventory`, after both lists were extended | 34 passed | 4 s |
| `tools/presentation -- presentation-closure presentation-build` | 59 passed | 147 s |
| `tests/browser -- emulator-move mode-switch bc-01`, against the old baselines. **Not recorded in `TEST-STATUS.md`,** because I edited a document of the Story during the run | 13 passed, **4 failed** (below) | 90 s |
| `tests/browser -- mode-switch bc-01 theme-pill-place folder-path-place studio-chips emulator-move` | 25 passed, **2 failed** | 54 s |
| `tests/browser -- mode-switch theme-pill-place bc-01` | 13 passed, **2 failed** | 33 s |
| `tests/browser -- mode-switch theme-pill-place` | 6 passed | 13 s |
| `apps/studio -- mode-controller boundary …` after the last corrections | all passed | 2 s |

**BC-01.** Against the old baselines nothing differed at 1280 px, in either engine. At 800 px exactly the chip group's extra line and the folders' path under it differed, as planned. Then the list of measured parts got the switch and the baselines were written anew; compared value by value, nothing else changed. **Superseded in slice 3,** when the switch moved below 1024 px.

**Verification took about 7 min,** with the reruns; about 4 min 30 s without them. `presentation-build` alone is 2 min 20 s.

**Failed attempts**

1. Five failures in the two new files `workbench-arrangement` and `workbench-chips`: one real mistake (at 960 px a wide Knowledge window left a terminal under its least width; corrected in `arrangement.ts`) and four mistakes of the new tests. All five pass in the second run. The sixth: `page-build.test.ts`, "follows the reduced-motion preference … in relative units": a style sheet of the page holds a size in px. I took `workbench.css` for the cause and rewrote its sizes.
2. The same `page-build` test again. **Cause, read in the test and the file and not yet tried:** it reads `src/page/studio.css` alone, and the px there is `left: -10000px` in `.terminal-parking`, written in **Slice 1**. `page-build` was not among the checks of Slice 1, so it was not seen there. Correction: `left: -625rem`. **Third attempt permitted by the orchestrating agent under the Product Owner's delegation of 2026-12-30: passed.** So slice 1 was closed with this guard broken: its checks were chosen by what the slice does, not by which guards read the files it changes. From now on those files are listed before each gate, and `page-build` runs with every change of `studio.css` or `workbench.css`.
3. `mode-switch`, first run, both engines, one test. Chromium found a real mistake: a path that had been cut once stayed cut, because its whole width was worked out from rounded values; it is measured now. WebKit found the chip near the kite at 800 px. Passed in the next run.
4. `theme-pill-place` (existing), first failure: the chip covered the satellite at 480 px. Code corrected, passed.
5. `mode-switch` again, after it had passed and was then extended to 480 px: the first new place covered a dashed cloud. Code corrected, passed. A passing run stood between, so this counts as a new failure with one attempt.

## Slice 3: Terminals in the Workbench

**Complete, 2026-12-30.**

- **Pieces taken out (3.1):** `foundation/chrome/cloud/keys.tsx` (round keys, the mark, the cloud's color variables) out of `Cloud.tsx`; `windows/TerminalParts.tsx` (header, name, minimized content) out of `TerminalCloudFrame.tsx`; `CloudArrangement` beside `WindowArrangement`. `TerminalCloudFrame` takes `startWrapped`, `useWindowStack` also gives `order`: both in `CONTRACTS.md`. `FloatingWindow` of the internal foundation takes `description`.
- **Tiles (3.2):** `workbench/{TerminalTile,MinimizedTerminal,terminalLook}.ts(x)`. The screen's place is read off the cloud's own arithmetic.
- **Layout (3.3):** `page/workbench/{Terminals.tsx,whole.ts}`. One out of view is held by `TerminalView` with `resting`, at the size it has. `SeenTracker.wrapped` tells what the user brought into view from what came back by itself.
- **Which terminals stand whole:** first written as "as many as fit"; corrected by the orchestrating agent to the approved case (plan 4.2). `whole.ts` tells a terminal opened in this page by its being chosen without ever having been in view.
- **The world's places (3.4):** `page/layout/kept.ts`; the ledger and the order of the windows outlive the world.
- **Focus on a switch:** the chosen terminal does not take the focus until the user turns to it, in either presentation (`hushed` in `App.tsx`). Otherwise a second Enter on the switch would go to its program, and a finished terminal would be seen by the switch.
- **Eighty columns at 1280 by 800 (AC-009):** with the case's column of 252 px a terminal had 77 columns in Chromium and 75 in WebKit. Until the user moves that border, the column gives way, to 212 px at 1280. Measured widths: 720 px gives 82 and 80 columns.

### Checks of Slice 3

Typecheck and lint of `apps/studio`, `packages/presentation`, `tests/browser`, `tools/presentation`: clean.

| Command (filters shortened) | Result | Time |
|---|---|---|
| `packages/presentation -- test/windows/ workbench guards entries isolation fixture-classes foundation/boundary world/boundary contract-document` | 215 passed, **2 failed** | 8 s |
| `apps/studio -- workbench- mode-controller emulators terminal-activity terminal-render terminal-connection placement-ledger porthole attach-render world-layout boundary page-build …` | 393 passed, **1 failed** | 81 s, 79 of them `terminal-activity-real` |
| `tests/browser -- workbench-terminals` | **2 failed** (one test, both engines) | 4 s |
| the four failing tests again: `guards foundation/boundary`, `workbench-chips`, `workbench-terminals` | **the same failures** | 6 s |

**Failed attempts.** Each of the four failed twice. **The second run held no correction:** my script stopped at its first check, before it wrote anything, and the test commands stood in the same call, so they ran on unchanged files. By the letter of the rule it is still the second failure, so work stopped. The causes are read from the output; the corrections are **not made**:

1. `foundation/boundary.test.ts`, list of the foundation's files: `keys.tsx` is missing from it. A list that moves with the code.
2. `guards.test.ts`, number of the foundation's modules: 92 instead of 91, for the same file.
3. `workbench-chips.test.tsx` (new), prefix of every rule: the test splits a selector at the commas inside `:is(…)`.
4. `workbench-terminals.test.ts` (new), both engines: right after the switch it reads the messages the page has sent; the new sizes are sent a moment later. It must wait for them. The rest of this test has not run yet.

**One more run of each permitted by the orchestrating agent under the Product Owner's delegation of 2026-12-30.** The corrections were seen in the files first. 1 to 3 passed.

5. `workbench-terminals`, **counted as first failures of parts that had never run,** as the orchestrating agent decided: (a) the size of the terminal brought back was read before it had been sent; the test waits for it now. (b) Back in the world the terminal that a command had started stood in front of the others: a real mistake, the world raised it again whenever it was drawn. Corrected in `WorldLayout.tsx`. Then it passed.

| Command (filters shortened) | Result | Time |
|---|---|---|
| `packages/presentation -- guards foundation/boundary`; `apps/studio -- workbench- mode-controller placement-ledger …` | 43 and 252 passed | 3 s |
| `tests/browser -- workbench-terminals mode-switch` | 4 passed, **2 failed** (5a) | 11 s |
| `tests/browser -- workbench-terminals` | **2 failed** (5b), then 2 passed | 66 s, 9 s |
| `tests/browser -- bc-01 mode-switch theme-pill-place folder-path-place studio-chips emulator-move windows-interface smart-placement sizes` | 69 passed | 65 s |
| `tests/browser -- terminal-activity` | 20 passed | 210 s |
| `packages/presentation -- test/windows/ workbench guards entries …` | 217 passed | 2 s |
| `apps/studio`, 23 files | 328 passed | 2 s |
| `tools/distribution -- inventory boundary` | 69 passed | 2 s |
| `tools/presentation -- presentation-closure`, and of `presentation-build` the five tests that look at what is built | 7 passed | 40 s |

**`presentation-build` was not run whole:** its other tests are about Git revisions and planted faults, which nothing here touches; they passed whole in slice 2. Whole it would have taken the slice past ten minutes. Total: about 8 min 55 s.

**BC-01 again,** from the old baselines, because the switch moved: at 1280 and at 800 px, in both engines, the switch is the only difference.

### Compared with the approved case (`bench.ts`, `ui/Terminals.tsx`, `ui/Desk.tsx`)

| Difference | Reason |
|---|---|
| The right column is 212 px wide at 1280 px, not 252 | Eighty columns (AC-009) |
| Closing asks by the server's rule, not for every command | The case imitates; today's rule counts (FR-033) |
| "Open terminal" is not switched off while disconnected | As in the world today (FR-028) |
| After closing, the focus goes to a terminal in view, else to "Open terminal" | The case leaves it nowhere (FR-047) |
| Minimizing gives the focus to the small terminal | As in the world today |
| At most three beside each other in the case; here as many as fit | AC-027; decision of 2026-12-30 |
| What could not be done with a terminal is said under "Open terminal" for 8 s | FR-028; the case has no such state |

## Slice 4: Documents in the Workbench

**Complete, 2026-12-30.**

- **Package:** `windows/DocumentControls.tsx` (pin, copy, marks) out of `DocumentWindows.tsx`; `DocumentWindows` takes `memory` (`DocumentPlaces`), in `CONTRACTS.md`; `workbench/WindowTile.tsx`.
- **`DocumentWorkspace`** makes its parts once and lets a presentation arrange them (`arrange`, `WorkspaceParts`); without it the world's markup is the same, byte for byte. `workbench/DocumentLine.tsx` is the Workbench's arrangement.
- **`workbench/sides.ts`, `Documents.tsx`:** one or two sides with their titles, as in the case.
- **`documents/memory.ts`,** `keepEditor` and `resumeEditor` in `editor-config.ts`: undo, selection, scroll and reading place while a document is not drawn. An editor that is left for the Preview begins anew, as today.
- **The world's window places** (documents, review, sessions, launcher) in `layout/kept.ts`. A document that is kept in the Workbench stands in the world where the replaceable window stood.

- **A conflict,** corrected as the orchestrating agent decided on the picture: the comparison takes the height of the window, the two choices and the sentence under them never leave it, and the text follows by scrolling. `DocumentWorkspace` gives the comparison and the choices as parts; the world's conflict is unchanged.
- **That the world does not raise a command's terminal again when it is shown again** is held by `workbench-terminals` in the browser: it compares place and stacking order of the world's terminals before and after.

### Checks of Slice 4

Typecheck and lint of the changed workspaces: clean.

| Command (filters shortened) | Result | Time |
|---|---|---|
| `packages/presentation -- test/windows/ workbench guards entries …` | 222 passed | 6 s |
| `apps/studio -- workbench- documents-… editor-config preview-styles boundary page-build …`, 24 files | 452 passed, **1 failed**: `workbench-chips` read an `@container` rule as a selector (mistake of the test, corrected, passed) | 1 s, 4 s |
| `tests/browser -- workbench-documents` (new) | **2 failed** (one test, both engines), twice | 67 s, 68 s |

**Failed attempts, `workbench-documents.test.ts`, the same assertion both times:** the file on disk does not go back after undo.

1. I took a standing clock for the cause (the suite's pages have a fixed `Date`, and the time between two saves is measured by it), and pressed "Save now" instead of waiting for the automatic save.
2. The same. "Save now" keeps the least interval between two saves as well (`session.ts`, `#trySave`), so with a standing clock no second save is ever sent. I had not read that before the second run.

**Cause shown outside the tests,** with the same steps in Studio: with a standing clock the second save does not come in the **world** either; with a running clock it comes in both presentations. So it is the test's, not the product's.

**One more run permitted by the orchestrating agent under the Product Owner's delegation of 2026-12-30.** Before it, the steps were tried outside the recorded tests, in the suite's own conditions. The trial found a real mistake: back in the world a document stood at its beginning, because the place it was read at was asked for before it had been written. Corrected. Then the recorded run passed.

| Command (filters shortened) | Result | Time |
|---|---|---|
| `tests/browser -- workbench-documents` | 2 passed | 8 s |
| `apps/studio`, 20 files | 424 passed | 2 s |
| `tests/browser -- copy-control source-interface preview-table-width window-escape theme-editor-dark windows-interface workbench-terminals mode-switch` | 37 passed | 43 s |
| `tools/distribution -- inventory boundary`; `packages/presentation -- windows workbench guards entries contract-document`; `tools/presentation -- presentation-closure` and five tests of `presentation-build` | 69, 154, 7 passed | 30 s |

Total: about 4 min 20 s.

### Compared with the approved case (`ui/Documents.tsx`, `ui/Document.tsx`, `bench.ts`)

| Difference | Reason |
|---|---|
| What a status adds ("v1 is recorded Released …") stands on a second line; in the case it took the folder's place and was cut | FR-022, FR-025: path and reason both readable |
| The document's kind stands in the line where the window is wide, else it begins the line under it, before what the status adds | FR-022 asks for it; the case has none |
| In a conflict the choices stand at the lower edge while the comparison is read, and at the upper one while the text is | FR-025; decision of 2026-12-30 |
| The comparison of a conflict has today's words ("Only on disk", "Only in your version") and one sentence more | FR-025: the one component of the world |
| "Save now" is pale, not switched off, when there is nothing to save | The focus would be lost with it |
| "Show on the other side" is off for the only document | It does nothing in the case |
| Two documents of the same name show their folder | The case's data has no such pair |

## Slice 5: The Knowledge tree

**Complete, 2026-12-30.**

- **Rows and states (5.1):** `packages/presentation/src/workbench/{outline,states,words}.ts`, pure. The rows are made of the world's own levels and of `listOf`, so nothing is recognized, counted or worded twice. In `world/`: `absenceWords` out of `noCityWords`, `recordLines` out of `ongoingCaptions`, `useOutOfDate.ts` out of `World.tsx`; the world says what it said (its 25 test files unchanged). `useWorld.ts` holds a snapshot to its contract as the world does; one that breaks it says so and is never "absent".
- **The tree (5.2):** `page/workbench/{Knowledge,KnowledgeWindow,icons}.tsx`, a `treegrid`.
- **Held rows, first unfolding, README (5.3).** The first unfolding is `firstUnfolded` in the package.

### Checks of Slice 5

Typecheck and lint of the changed workspaces: clean. Changed files are read by the guards `world/boundary`, `guards`, `entries`, `isolation`, `boundary`, `page-build`, `sessions-guards`.

| Command (filters shortened) | Result | Time |
|---|---|---|
| `packages/presentation -- workbench-outline workbench-states workbench-words city ongoing superstory world/ guards entries isolation contract-document` | 551 passed; after the last change `workbench world/ guards entries`: 464 passed | 10 s, 3 s |
| `apps/studio -- workbench- readme-scroll boundary page-build world-layout …` | 263 passed, **5 failed**, one cause: the snapshot of the new `workbench-knowledge` broke its contract (mistake of the test). Corrected; `workbench- world-layout readme-scroll`: 115 passed | 2 s, 1 s |
| `tests/browser -- workbench-sc-001 superstory-out-of-date`; after the last change `workbench-sc-001` | 4 passed; 2 passed | 10 s, 8 s |
| `tools/presentation -- presentation-closure`, three tests of `presentation-build`; `tools/distribution -- inventory` | 5 and 34 passed | 14 s |

Total: about 1 min 15 s. `workbench-sc-001` was tried outside the recorded tests first; it passed at its first recorded run. **SC-001 passes** in both engines.

### Compared with the approved case (`ui/Tree.tsx`, `records.ts`)

| Difference | Reason |
|---|---|
| **None in the order:** versions in development first, then the released ones, the newest first; in a version its hub, registries and files, then its folders | The case. It differs from the world's order, which AC-012 asks for by its words: **decided by the orchestrating agent on 2026-12-30** as proposed: AC-012 says "the set, names, kinds and state words equal those of the world's list; the order is the approved case's". Within these groups the order is the world's, and tested |
| Enter opens as a press does; in the case it also kept the document. A double press keeps it, as there | Plan 4.3 |
| Right on an unfolded row goes to its first action, in the case to the next row | Plan 4.3 (`treegrid`) |
| An area that is not there, records that cannot be read and an observation that stopped at its limit are said under the area's name | FR-015, FR-017; not in the case |
| "Proposed: waits for your decision", "not known: …" | The world's words |
| A folder that is empty or not known says so at its end | FR-017; not in the case's data |

## Slice 6: The tree follows the disk

**Complete, 2026-12-30.**

- **Package:** `workbench/released.ts` (the sentence of a confirmed release, with the world's own `ConfirmationTracker` and `releaseCaption`, which takes the one phrase that named the satellite as a parameter) and `workbench/reveal.ts` (the row of a place of the world, the place of a row, what is left of a place that is gone). `goneWords` out of `follow` in `world/city.ts`. The world says what it said.
- **Page:** `workbench/window.ts` (which rows of a long tree are drawn; below 150 rows of an area all are). `Knowledge.tsx` holds what is read in its place when rows come or go, and the focus when its row is gone. `KnowledgeWindow.tsx` says a release and a place that is gone in the same line as other messages.
- **One place for both presentations (FR-006):** `shared` in `layout/kept.ts`. The world gets it as `defaultPlace` and tells its own by `onPlaceChange`, both already in its contract. The entry that is chosen in the world is chosen in the tree.
- **A thousand entries (NFR-4, VC-12):** measured outside the tests, at 1440 by 900: unfolding or folding 1,000 entries 6 to 18 ms in Chromium and 8 to 18 ms in WebKit, a frame while scrolling 17 ms in the middle and 19 ms at most in both; 72 and 91 rows drawn.

### Found by the trial, before the first recorded run

1. The name of a version was written with a capital letter where a sentence begins with it ("V1 is recorded Released"), since slice 4. Corrected in `DocumentLine.tsx` and `workbench.css`, with a test.
2. Near the end of a long tree what was read moved away when entries went: the browser shortens the scroll position by itself, and it was then moved a second time. Corrected.
3. In WebKit a long tree sometimes jumped to its beginning. The rows that are not drawn were held by empty elements that came and went, so the height of the tree was not the same all the time. Each area has one element of fixed height now, and its rows have their places in it.

### Checks of Slice 6

Typecheck and lint of the changed workspaces: clean. Two trials of the new browser file passed in both engines after the corrections.

| Command (filters shortened) | Result | Time |
|---|---|---|
| `packages/presentation -- workbench world/ guards entries isolation release-sequence superstory-hint contract-document foundation/boundary` | 537 passed | 2 s |
| `apps/studio -- workbench- observation facts world-layout appearance boundary page-build page-bundle-csp sessions-guards theme-guards documents-protected` | 295 passed | 2 s |
| `tests/browser -- workbench-sc-004 workbench-sc-001 workbench-documents superstory-hub-lost mode-switch version-actions` | 22 passed | 43 s |
| `tools/presentation -- presentation-closure` | 2 passed | 1 s |

Total: about 1 min 40 s with typecheck, lint and builds. No failed attempt. Added to the planned checks: `workbench-documents` (the sentence of a status), `mode-switch` and `version-actions` (the world opens at a given place). **SC-004 passes** in both engines, except its missing release action (slice 7).

### Compared with the approved case

The case has a fixed project: nothing changes on disk, nothing is long, and it says nothing of a release. What is new here is said by the requirements alone. The look of the rows is unchanged. A place that is gone, and a release, are said in the line where the case shows its messages.

## Slice 7: Commands from the rows, and Agent sessions

**Complete, 2026-12-30.**

- **One way in (7.1):** `page/commands/entry.ts` out of `WorldLayout.tsx` and `CommandLayer.tsx`. `commands/ComposerForm.tsx` and `useRenameForm` give the letter's parts; `PaperComposer` and `RenameForm` put them on the sheet. **The letter is the same byte for byte:** 13,728 drawings (commands, targets, agents, conversations, phases, both themes) made before and after the change are equal (script outside the repository).
- **Rows (7.2):** `workbench/actions.ts` of the package, which asks the world's rules and the guidance; `closedWords` out of two sentences of `world/ongoing.ts`. `RowMenu.tsx`, `signs.ts`. The reason of a stage stands under its Story's stages; a longer one lies over what follows and moves nothing.
- **Composer (7.3):** `Composer.tsx`. A confirmed start shows its terminal at once. A command typed into a running terminal brings that one into view.
- **Agent sessions (7.4):** Studio's own list in the place of the tree. A release that is recorded meanwhile is still said.
- **Left open in slice 5 and done here:** the versions in the top line are buttons that go to the version in Knowledge (FR-020).
- The entry `./workbench` now reaches `commands/` and the agents' browser-safe rules: `presentation-checks.ts` allows it.

### Found by the trials, before the first recorded run

- `workbench-sc-002`: a count of the sizes that terminals told did not hold. Traced: **the composer changes no terminal's size.** A new terminal tells its size more than once as it starts, and one that ended gives a row to its last sentence, as today. The test waits until sizes are quiet and then allows none.

### Checks of Slice 7

Typecheck and lint of the four changed workspaces: clean. The runs from here on follow the Product Owner's limit of half the computer.

| Command (filters shortened) | Workers | Result | Time |
|---|---|---|---|
| `packages/presentation -- commands superstory-letter superstory-board rename flight workbench world/ guards entries isolation fixture-classes contract-document foundation/boundary` | 4 | 633 passed | 4 s |
| `apps/studio -- page/commands sessions-window workbench- boundary page-build page-bundle-csp world-layout appearance sessions-guards theme-guards documents-protected settings-isolation` | 4 | 426 passed, **2 failed** (below) | 2 s |
| `apps/studio -- workbench-composer workbench-actions` | 4 | 12 passed | 5 s |
| `tests/browser -- workbench-sc-002 workbench-sc-004 workbench-sc-001 commands-interface superstory-start version-actions rename-version agent-session-management` | 2 | 40 passed | 67 s |
| `tests/browser -- workbench-documents workbench-terminals mode-switch windows-interface` (added: the layouts changed) | 2 | 16 passed | 22 s |
| `tools/presentation -- presentation-closure`, five tests of `presentation-build`; `tools/distribution -- inventory boundary` | 2 | 2, 5 and 69 passed | 29 s |

Total: about 3 min 30 s with typecheck, lint and builds. **SC-002 passes, and SC-004 whole,** in both engines.

**Failed attempts:** two tests of the new `workbench-composer`, once each, mistakes of the test: it took the name of a color variable for a class, and asked for "Where it runs" before an agent was chosen, where the letter does not ask either.

**CPU, our whole process tree:** unit files with 4 workers 354 % at most, `presentation-build` 209 %. One browser test after another uses 43 % in the middle and 122 % at most, WebKit's own processes included, so two workers stay far below 600 %. In the two browser runs of the table those processes of WebKit were not counted yet. Slice 8 may use three and measures again.

### Compared with the approved case (`ui/Actions.ts`, `Tree.tsx`, `Menu.tsx`, `Composer.tsx`, `Navigation.tsx`)

| Difference | Reason |
|---|---|
| **No "Show" at a running session** | The server does not tell the page which terminal holds a conversation, and names can be changed. Not offered today either (FR-040) |
| The list of sessions has today's head, order, "Suggested" and sentences | FR-040: the one component |
| "Start a new Claude Code session" and "Reasoning effort", where the case shortened them | Plan 4.4: today's words |
| The menu's foot tells the reason of the action that is pointed at or focused; the case had it in a tooltip only | FR-056: readable by keyboard |
| "Needs you: …" before a reason that asks for direction | As the world's board says it |
| In the compact form for a rename Enter does nothing; in the case it sent | FR-038: only Send dispatches, as today |
| A version without a `stories` folder says so at New Story | The world shows no action there and gives no reason |
| Pressing an action while a command is written gives that one the focus, and says the case's sentence | The world's rule and the case's words |
| Search and changes are not in the title bar yet | Slice 8 |

## Slice 8: Search and uncommitted changes

**Complete, 2026-12-31.**

- **Search:** `SearchForm` in the place of the tree, with line icons (`icon`; the world's own are buildings). `leadOf` in `workbench/reveal.ts` asks the world's `targetOf` and says its words without the world's names. A folder is shown in the tree and unfolded, with the focus. A document opens, the results stay, and the tree stands at it afterwards.
- **Changes:** `reviewParts` in `workingTree/ReviewWindow.tsx` gives the review as parts; `ReviewWindow` puts them together. **The world's review is the same byte for byte** (2,400 drawings before and after). `Changes.tsx` has the files and the question in the Knowledge window, the difference is a title among the documents. The review ends with the last of its parts that is seen.
- **When Git is asked:** `atRoot(true)` while the key with the number is there. Nothing else asks, nothing polls (counted in the browser test).
- **`views.ts`:** what stands in the window, also after a change of the presentation.
- **FR-022 as adapted:** the kind stands in the status line from 46rem of width, else in the tooltip and in what is said of the path. No line of its own any more.
- **Keys:** `useKeptFocus` for what stands in the place of the tree and for the composer. Without it WebKit did not hear Escape after a press (found by the trial).

### Checks of Slice 8

Typecheck and lint of the three changed workspaces: clean.

| Command (filters shortened) | Workers | Result | Time |
|---|---|---|---|
| `packages/presentation -- workbench world/ guards entries isolation contract-document` | 4 | 534 passed, **1 failed** | 3 s |
| `apps/studio -- search page/working-tree working-tree workbench- boundary page-build page-bundle-csp world-layout sessions-guards settings-isolation documents-protected` | 4 | 340 passed, **1 failed** | 9 s |
| `packages/presentation -- workbench-words`; `apps/studio -- workbench-documents` | 4 | 2 and 20 passed | 14 s |
| `tests/browser -- workbench-tools workbench-documents workbench-sc-001 workbench-sc-002 workbench-sc-004 window-escape mode-switch` | 3 | 22 passed | 59 s |
| `tools/presentation -- presentation-closure`; `tools/distribution -- inventory boundary` | 2 | 2 and 69 passed | 5 s |

Total: about 2 min 15 s with typecheck, lint and builds. **CPU, WebKit's processes included:** 151 % at most with three workers for browser files, 413 % with a build. Three stay.

**Failed attempts,** once each: `workbench-words` paired quotation marks wrongly and took code for a sentence (corrected, stricter now); `workbench-documents` expected the tooltip without the kind (out of date by the decision of 2026-12-30).

**Not a Git repository in the browser test:** by `tests/README.md` such a test would have to be listed as complex infrastructure. The working tree's answers are the test's own, as in `window-escape`. The discard is held by the server's real-repository test, which is unchanged.

### Compared with the approved case (`ui/Tools.tsx`, `bench.ts`)

| Difference | Reason |
|---|---|
| Today's summary, sentences and question; Refresh as a word | FR-042: the one component |
| The difference shows Git's own header lines | As today |
| The kind of a result stands at its right, its whole path under it | FR-041: as today |
| A folder found is unfolded; the case only went to it | The world enters it |
| The question stands over the list, in the window's flow | The case covered the list with it |

## Slice 9: Launcher, Stop, and a lost connection

**Complete, 2026-12-31.**

- **Launcher:** `launcher/LauncherPanel.tsx`, out of `WorldLayout.tsx`, is the launcher's window for both presentations: focus, Escape, Tab and the way back are in one place. Its key stands beside the switch and says every state in today's words, and "Launcher" when one is in place.
- **Stop:** the question names a launcher as a way back only when one is verified in place, as in the world.
- **States:** the whole page is drawn in every state of connection, observation and capability (`workbench-page`).

### Checks of Slice 9

Typecheck and lint of the two changed workspaces: clean. No failed attempt. `workbench-sc-005` was tried first.

| Command (filters shortened) | Workers | Result | Time |
|---|---|---|---|
| `apps/studio -- launcher stop page/connection workbench- world-layout boundary page-build page-bundle-csp sessions-guards settings-isolation` | 4 | 343 passed | 7 s |
| `tests/browser -- workbench-sc-005 launcher-stop launcher-escape launcher-create launcher-manage mode-switch workbench-tools` (the last four added: the launcher's window moved) | 3 | 22 passed | 54 s |
| `tools/distribution -- inventory boundary` | 2 | 69 passed | 3 s |

Total: about 1 min 40 s. CPU at most 320 % and 148 %. **SC-005, steps 1 to 4, passes** in both engines.

### Compared with the approved case (`ui/Dialogs.tsx`)

| Difference | Reason |
|---|---|
| Both windows are Studio's own, with today's words, pictures and actions | Plan 4.4 |
| The key says also that a launcher needs attention, is being made or cannot be made | FR-043 |

## Slice 10: Nothing is lost on a switch

**Complete, 2026-12-31.** Mistakes found and corrected here:

- **The focus could land on a destructive button.** A question that is open is drawn anew by a switch, and its `autoFocus` ("End the program and close") took the focus: a second Enter on the switch would have ended the program. After a switch the focus now goes to the switch last of all (`useArrivedFocus`), except when a started command's terminal is on its way.
- **The document in front** is shared (`shared.document` in `kept.ts`): the world's foremost document, and the one in front of the side used last in the Workbench. No other window changes its place in the world's stack.
- **The world's session window** stays open, and the windows that were open keep their order instead of coming forward again. The search sail stands open at once and does not open anew.
- **A composer whose opener went with the other presentation** gives the focus to the chosen row or level when it is cancelled.

**Not kept, and not asked for by FR-004:** a name that is being typed into a pencil's field and is not saved, an open menu of a row, the unfolded Story Actions Board of the world. They close as with Escape; nothing is sent.

### Checks of Slice 10

Typecheck and lint of the two changed workspaces: clean. No failed attempt. Both new browser files were tried first.

| Command (filters shortened) | Workers | Result | Time |
|---|---|---|---|
| `apps/studio -- workbench- mode-controller emulators search launcher page/commands world-layout boundary page-build page-bundle-csp sessions-guards` | 4 | 486 passed | 3 s |
| `tests/browser -- workbench-sc-003 workbench-switch-open-work smart-placement mode-switch workbench-documents workbench-terminals workbench-sc-002 windows-interface window-escape launcher-escape` (the last seven added: focus and stack of the world) | 3 | 48 passed | 75 s |
| `tools/distribution -- inventory boundary` | 2 | 69 passed | 4 s |

Total: about 2 min. CPU 194 % at most. **SC-003 passes** in both engines. The world's own assertions are unchanged.

### Compared with the approved case

The case shows a still picture of the world and keeps nothing. No difference in look.

## Slice 11: Small windows, keyboard, borders and contrast

**Complete, 2026-12-31.**

- **Below 960 px one part at a time** (`small.ts`, `smallTerminals`, `merged` in `sides.ts`): Knowledge, Documents or Terminals, chosen in the top line. What the user asks for comes into view by itself: an opened document, a composer, a started terminal, a question. A cancelled command leads back to its row. A release and a chosen result are noticed also while Knowledge is not seen (`ProjectWatch`).
- **The pad offers only what a tile can do** (`canArrange`, `ArrangeCan` in the package's internal foundation): the rest is pale, says "Not possible here: the windows are tiled" and does nothing. In a small window there is no pad. The world's pads are unchanged.
- **Contrast:** every pair that is used is computed in both themes. The marks of stages not started or skipped were 1.9 to 1; their line is stronger now (3.1).
- **Path of the project:** where it has no room it lies unseen over the name, for its tooltip and for assistive technology.

### Found and corrected

- With the composer open, "Move left" on it exchanged the two sides of documents behind it.
- The way out of a terminal was told with "its cloud", a word of the world (FR-012).

### Checks of Slice 11

Typecheck and lint of the three changed workspaces: clean. No failed attempt: the three new browser files were tried first, and the expected values of the pad were computed before.

| Command (filters shortened) | Workers | Result | Time |
|---|---|---|---|
| `packages/presentation -- arrange workbench guards entries isolation foundation/boundary gesture-guard contract-document windows` | 4 | 264 passed | 5 s |
| `apps/studio -- workbench- boundary page-build page-bundle-csp world-layout sessions-guards mode-controller` | 4 | 291 passed | 4 s |
| `tests/browser -- workbench-sc-006 workbench-roles workbench-borders arrange-interface workbench-sc-001 workbench-sc-002 workbench-tools workbench-terminals workbench-documents workbench-sc-005 mode-switch` (the last seven added: the layout changed for all of them) | 3 | 36 passed | 88 s |
| `tools/presentation -- presentation-closure` | 2 | 2 passed | 3 s |

Total: about 2 min 40 s. CPU 253 % at most. **SC-006 passes** in both engines, at 800 by 600 and at 640 by 400, the size of a window of 1280 by 800 at 200 % zoom.

**Not done: a pass with a screen reader** (VoiceOver). Checked instead: Chromium's own accessibility tree, and roles and names in both engines. WebKit goes to buttons with Tab only while Option is held; that is a rule of the system, the same in the world.

**Accepted and the same in the world:** the border of a round key in a title bar is 1.7 to 1 against its bar; the sign in it is 9.7 to 1 and makes the control known.

### Compared with the approved case

| Difference | Reason |
|---|---|
| The top line takes two or three lines in a small window; the case left out the switch, the launcher, Auto and the observation there | FR-051: everything can be reached |
| No pad in a small window, and pale actions in the pad of a tile | FR-048; weak point 11 of the Sandbox notes |
| The marks of stages not started and skipped are a little stronger | FR-050 |

## Slice 12: Parity, and the look beside the approved case

**Complete, 2026-12-31.**

- **Parity register** (`apps/studio/test/page/fixtures/parity.ts`, drawn by `fixtures/both.tsx`, judged by `parity-register.test.ts`): P-01 to P-48, each with its words or control in both presentations, drawn from the same properties. What a still page cannot show names the test that proves it, and that test must exist. The world's deeper levels are taken from its own list of entries. The numbers were compared with the specification's table once, by script; no test reads the Story's folder, which may be renamed.
- **Guards** (`workbench-guards.test.ts`): no message, memory, clipboard, field, copied title bar or terminal head, emulator, command text, HTML from text, world drawing, Sandbox or decision by a recorded stage in the Workbench's modules; each with a planted sample.
- **The same components** (`workbench-look.test.ts`): 20 computed styles of 22 shared parts are equal in both presentations, both themes and both engines. The frame round a terminal is the one part that differs, as approved.

### Found and corrected

| Found | Correction |
|---|---|
| A snapshot that breaks its contract would have taken the whole Workbench down, documents and terminals with it: the top line read its versions unchecked | One check for all readers (`problemOf`), with a test |
| The Workbench's base type reached into the shared windows: the state word of a terminal and the text of the launcher's and stop windows stood closer than in the world | It is on the Workbench's own parts only |
| A double press on a row marked a word in it | Rows are not selectable, with a test |
| "Your text" in the composer was not in the typewriter face of the case: one selector outweighed the next | Corrected, with a test |

### Checks of Slice 12

Typecheck and lint of the three changed workspaces: clean. **One failed attempt:** `workbench-guards`, a mistake in the new test: it took "stories" and "fixes", the world's kinds of a recognized row, for folder names. It now looks for the file names and for built paths. Passed on the second run.

| Command (filters shortened) | Workers | Result | Time |
|---|---|---|---|
| `packages/presentation -- guards world/boundary city-measurement workbench entries isolation contract-document` | 4 | 179 passed | 3 s |
| `apps/studio -- parity workbench- boundary page-build page-bundle-csp sessions-guards stop launcher` | 4 | 415 passed, 1 failed | 3 s |
| `apps/studio -- terminal-performance`, alone | 1 | 4 passed | 20 s |
| `tests/browser -- workbench-look sizes world-contrast` | 3 | 34 passed | 16 s |
| `apps/studio -- workbench-guards` | 4 | 16 passed | 2 s |
| `tests/browser -- workbench-borders workbench-roles workbench-sc- workbench-documents workbench-terminals workbench-tools workbench-switch-open-work mode-switch` (added: the style sheet changed) | 3 | 32 passed | 82 s |
| `tools/distribution -- inventory boundary` | 2 | 69 passed | 2 s |
| `tools/presentation -- presentation-build presentation-closure guards`, whole and last | 2 | 103 passed | 153 s |

Total: about 4 min 40 s; estimated were 8 to 9. CPU 365 % at most.

### Measurements

| What | Before (published 3.1.1) | Now |
|---|---|---|
| Page script, compressed with gzip | 1,749,625 bytes, 546,355 | 1,836,492 bytes, 574,895 (+5 %) |
| Style sheet, compressed with gzip | 70,449 bytes, 14,611 | 97,914 bytes, 19,433 |

- A folder with 1,000 entries unfolds in 8 to 18 ms in both engines; scrolling through it takes one frame, 17 ms in the middle, 21 ms at most.
- Terminals: `terminal-performance` passes within its unchanged bounds, while another project was at work on the computer. No time before the Story was measured beside it.

### Compared with the approved case

34 pairs of pictures, outside the repository: work, a version's actions, a Superstory, composer, conflict, changes, sessions at 1440 by 900 and 1280 by 800 in both themes, and the three parts of the small window. The contents differ: those of the case are invented, Studio shows a synthetic project.

| Difference that remains | Reason |
|---|---|
| The case has no Superstory and no open menu; those pictures stand beside its work screen | They were added by the plan |
| At 1280 a document's text begins 4 px higher than in the case, whose line under the title is a little taller | Left; its cause was not looked into |
| The conflict has the world's sentences and comparison, and "Save now" is offered as in the world | Accepted by the orchestrating agent after slice 8; the comparison is the world's component |
| Differences recorded in slices 5 to 11 | As recorded there |

## Found on the way

- **Corrected fact, not a changed requirement (2026-12-30, with the orchestrating agent's permission):** the reporting of Story 001 is switched off in the shipped command and runs only when a test asks for it (`server/run.ts`, decision of 2026-12-21). Specification section 17 and plan section 2 said otherwise and are corrected. No bar in either presentation, as before.

## Next action

stop for the orchestrating agent; Slice 13 is blocked, 14 only on direction

## Slice 14: Documentation

**Complete, 2026-12-31.** Written and checked first, then open until the commit, as `verify-page` needs committed sources; see *Slice 14, closed* below.

**Directions of the orchestrating agent (2026-12-31).** Slices 10 to 12 are accepted with their recorded differences. Slice 14 starts before 13: no sentence on whether the choice of view lasts or on what Studio keeps outside a project. The pages are for a reader who has never seen the Workbench; the working name of the Story appears nowhere. After 14 stop; no Full Tests, as slice 13 changes the server. **No change and no build under `apps/` and `packages/` meanwhile: the Product Owner may be trying the present build, and a Studio that he starts from this working copy is his.**

- **Where the Workbench stands in the pages.** In sections of the pages that exist, not on a page of its own: an address is permanent, and the approved list names no new page. *RDD Studio* has the two views, the switch and the layout; *Knowledge and documents* the tree and the documents side by side; *Terminals, commands and review* the terminals and a command from a row; *The visual world* describes the World alone.
- **Availability:** Available, in the development state after 3.1.1; the published 3.1.1 has the World only.
- **Changed besides the seven pages:** `public-documentation/package.json` (two more folders that declared sources stand in), the recorded list of picture placeholders and its count (22, with `VA-22` for the Workbench). No picture was made.
- **The record of the check,** page by page, and why seven digests are open: [documentation-check.md](./documentation-check.md).

### Checks of Slice 14

| Check | Result | Time |
|---|---|---|
| Recording runner on `public-documentation`, whole, 2 workers, without the build step of `npm test` | 120 passed | 3 s |
| Lint and typecheck of `public-documentation` | Clean | |
| `tools/presentation impact` | **Not passed: 7 pages open,** those that were changed. `verify-page` refuses each: its sources have uncommitted changes | |

No failed attempt. The files under `apps/*/dist` and `packages/*/dist` were compared before and after: untouched.

### To do when the work is committed

1. `verify-page` for `studio`, `studio/visual-world`, `studio/knowledge`, `studio/terminals`, `reference/glossary`, `reference/platforms`, `reference/troubleshooting`, one by one, each with its heading in the record.
2. The impact check without an open page; then slice 14 is checked off.

### Noticed, not changed

- **Up to 1,500 px the top line does not name the versions,** as in the approved case (slice 2), and nothing in the tree called a release the latest. Corrected below.

## Correction after Slice 12: the latest release in the tree

**Complete, 2026-12-31.** A gap in parity (FR-020, P-13), found while the pages of slice 14 were written; ordered by the orchestrating agent. Slices 5 and 12 stay checked, their stale checks were run again.

- **What was missing.** The names in the top line are hidden up to 1,500 px, as in the approved case. Below that width nothing said which release is the latest, which the World always says.
- **Why the register did not notice it.** It drew the page without its style sheet, so it counted words that a page of its own width, 1,440 px, does not show. It now leaves out what `workbench.css` hides at that width, and P-13 is proved by the tree.
- **What was done.** The line of a released version reads "Released 2026-06-01 · latest", and its accessible name ends with "the latest release", or in a tie with "latest releases: v1 and v2". When a date cannot be read, a sentence under Ongoing says so in the World's words. Which release it is comes from the World's own value (`satelliteShortcut`); its two sentences got names in `shortcuts.ts`, and the World's output is the same.
- **In a narrow line the date gives way first,** with the whole text in the tooltip: "latest" and the counts of open Release Blockers and Issues stay whole. At the default width all is whole beside one count.

### A fault found on the way, and corrected

**A held arrow key stopped in a long tree (slice 6; WebKit).** The effect that moves the focus knew only that a focus was wanted, not for which row. One of an earlier drawing, after a scroll, could run after the key press and spend the wish on the old row. Measured with 300 quick presses among 1,000 entries: with the old code 265 and 268 of them did nothing, with the new one none in three runs. The test had waited after each press; it now also holds the key for 90 steps. The wish names its row.

### Checks

| Command (filters shortened) | Workers | Result | Time |
|---|---|---|---|
| `packages/presentation -- workbench world/versions shortcuts release-sequence world/boundary world/interface guards entries isolation` | 4 | 285 passed | 5 s |
| `apps/studio -- parity-register workbench- world-layout boundary page-build page-bundle-csp` | 4 | 387 passed; again after the corrections: 387 | 4 s, 4 s |
| `tests/browser -- workbench-sc-001 workbench-sc-004 workbench-sc-006 workbench-look workbench-roles workbench-borders` | 3 | **11 passed, 5 failed** | 62 s |
| `public-documentation`, whole | 4 | 120 passed | 3 s |
| `tools/presentation -- presentation-closure` | 2 | 2 passed | 2 s |
| `tests/browser -- workbench- mode-switch world-contrast` (all of the Workbench: the tree's focus changed) | 3 | 50 passed | 98 s |

**First failed attempt** of `workbench-sc-001` and `workbench-sc-004`. Two causes were mine: I had changed the row's markup after the trials and not tried again, so SC-004 read the words with a line break in them, and SC-001 used a version without registries, whose two unknown counts shorten the date. The third was the fault above. Second attempt passed. Total about 3 min. CPU 210 % at most. `presentation-build` was not run again since slice 12, although two modules of the package changed since: no entry or export did.

No Studio ran from this working copy when it was built. The pages `studio` and `studio/knowledge` and the record of their check are corrected.

## Slice 13: The mode is remembered

**Complete, 2026-12-31.** Released by the orchestrating agent the same day, after the Product Owner had approved the wording («Да, на оба»).

- **One mechanism, two files (13.1).** `server/settings/word-file.ts` is the theme's former file module; what changed in it is only that the file's name, its key and its words are given. `theme/file.ts` and `mode/file.ts` say them. `theme-file.test.ts` and `theme-channel.test.ts` are unchanged and pass.
- **The service (13.2)** reads `mode.json` for each page that is served and writes it on a choice alone. A choice that cannot be written is kept in memory for the pages of the running Studio. Nothing looks at the file in between, and no open page hears of a choice made elsewhere.
- **Planned changes of assertions.** `theme-guards` pins the shared module, names both files and holds that there is no third; `boundary.test` names that module in the theme's former place. In `mode-channel` one case that said "writes nothing" was true while the choice lived in memory; it now pins the file.
- **What is said outside the page (13.3).** `rdd studio --help`; the pages *RDD Studio* and *CLI commands*; and the package's own statement `studio-documents` in `PLATFORMS.md` and `required-disclosures.json`, which would have become untrue: it named the theme alone.
- **SC-005, step 5.** `launchStudio` of the browser tests can stop a Studio and start another on the same project. Two browser cases are in the file: the new starts, and a choice that cannot be remembered.
- **Inventory:** two modules more, 293 entries; compared with what the build makes.

**How it was run.** The Product Owner was trying the Workbench in a Studio from this working copy, so nothing was built here. The checks ran in a private copy of the whole working tree in the scratch folder, with its own build, as Full Tests of v3.1/005 did; the sources were the same, and the recorded results were brought back with the generated status file. The builds here are those of 01:01, and his data folder holds no `mode.json`.

### Checks of Slice 13

Typecheck and lint of the five changed workspaces: clean. SC-005 was tried first.

| Command (filters shortened) | Workers | Result | Time |
|---|---|---|---|
| `apps/studio -- theme-file theme-channel theme-guards settings-isolation mode-file mode-channel mode-controller first-paint boundary` | 4 | 183 passed | 6 s |
| `apps/cli -- studio.test studio-theme-scenarios` (the second added: the theme's file through the real command) | 2 | 56 passed | 2 s |
| `tests/browser -- workbench-sc-005 theme-first-picture theme-pages-follow theme-not-remembered mode-switch` (the last two added: both sentences) | 2 | 32 passed | 53 s |
| `tools/distribution -- inventory documents-statement studio-statement policy boundary` (all but the first added: the statement changed) | 2 | 136 passed, **1 failed** | 3 s |
| `public-documentation`, whole | 4 | 120 passed | 3 s |
| `tools/distribution -- inventory` | 2 | 34 passed | 4 s |

**One failed attempt:** `inventory.test.ts` also pins the count of each component, and I had raised the total alone (119 to 121 for Studio). Passed on the second run. Total about 1 min 10 s. CPU 259 % at most. **SC-005 passes whole, in both engines.**

**Impact check:** nine pages open now: `reference/cli` and `getting-started/installation` beside the seven, each with its section in the [record](./documentation-check.md).

**Not verified:** the installed package. Its own checks (`document-run.ts`) write the theme only; the mode is not among them. Linux.

### For Reconcile

`AGENTS.md` names the exception *Studio's per-user theme and presentation settings*. Fundamental still has the old name and one file: `product/studio.md` (section on the theme's file), `technical/studio.md` (the file module), and `technical/distribution.md`, `product/distribution.md`, `technical/workspace-architecture.md` to be searched. Released documents of v3.1 stay as they are.

## Commit Gate

**Authorization of the Product Owner,** 2026-12-31, in the evening, given to the orchestrating agent, which passed it on: «ты имеешь право, я тебе разрешаю там полностью все до конца имплементации сделать. То есть нужно … до реконсайла дойти и остановиться. Все, что нужно там по тестам, по имплементации, я разрешаю на ночь эту.»

- **It covers,** as the orchestrating agent set it out: this Commit Gate beyond ten minutes, a second local commit after `verify-page`, Full Tests, and fixes inside the approved scope of this Story.
- **It does not cover:** a push, Reconcile, new product behavior, changes to `AGENTS.md`, Fundamental or released versions, an addition to the list of complex infrastructure tests, or stopping the Product Owner's two Studios. The orchestrating agent makes the commits.

**Passed, 2026-12-31, 22:54 to about 23:10.** Run in the private copy, synchronized with this working tree and built there; the results were brought back with the generated status file. Nothing was built in this working copy, and both Studios of the Product Owner went on.

| Step | Command (filters shortened) | Workers | Result | Time |
|---|---|---|---|---|
| Ring 0, 1 | typecheck and lint, all workspaces (18 of 40 tasks from the cache) | 2 | clean | 11 s |
| 2 | `packages/presentation`, whole; `apps/sandbox`, whole | 4 | 1,296 and 107 passed | 13 s |
| 3 | `apps/studio`, whole | 4 | 2,575 passed; 32 skipped in ten files for Linux or another platform, none of them of this Story | 4 min 20 s |
| 4 | `apps/cli -- studio.test studio-output studio-settings-commands help boundary registry run` | 2 | 183 passed | 3 s |
| 5 | `tools/presentation`, its eight ordinary files | 2 | 178 passed | 3 s |
| 6 | `tools/distribution`, ten files | 2 | 186 passed | 8 s |
| 7 | `tools/methodology`, whole, with the development copy | 2 | 485 passed, **2 failed** | 12 s |
| 7, again | `tools/methodology -- boundary`; `apps/sandbox`, whole | 2, 4 | 17 and 107 passed | 4 s |
| Ring 1, 8 | `tests/browser -- workbench- emulator-move smart-placement launcher-escape window-escape` | 3 | 62 passed | 119 s |
| Ring 2, 9 | `tests/browser -- sc-001 sc-002 superstory-nested readme-opening theme-change` | 3 | 20 passed | 53 s |
| After the correction | the other tests that read the Sandbox's sources: `packages/presentation` (five files), `apps/studio -- boundary`, `tools/methodology -- rename-oracle` | 4, 4, 2 | 120, 88 and 66 passed | 8 s |

Reused from slice 13 and the correction after slice 12, nothing they depend on having changed: `public-documentation` whole; `tools/distribution` inventory, statements, policy, boundary; `tests/browser` mode-switch, theme-first-picture, theme-pages-follow, theme-not-remembered, world-contrast. CPU 224 % at most.

**The failure: one cause, a real fault of this Story, first failed attempt of both tests.** `tools/methodology` `boundary.test.ts` forbids the names of the methodology's own files in every source. The invented manifest of the Sandbox case (`data/project.ts`) named two of them. They carried nothing: the manifest now has empty lists. Five screens of the case are the same pixel for pixel. It was not seen earlier because no slice ran that workspace.

## First commit

`258659b` on `v3.2`, 2026-12-31, made by the orchestrating agent after the Commit Gate above; not pushed. It changed two trivial things before: a blank line at the end of `layout/kept.ts`, and the scratch path in this log's standing directions.

## Slice 14, closed

**Complete, 2026-12-31, after the commit.**

- **Second look at the nine pages** against the sources at `258659b`. Three sentences corrected, none with a declared source: that a change of view saves and sends nothing (the choice itself is kept since slice 13; it now speaks of the user's work), what lies over the tiled windows, and that in a tie it is the latest date that counts.
- **`verify-page`, nine times,** one page each with its heading in the [record](./documentation-check.md). No digest was written in any other way; no digest of zeros is left.

| Check | Result | Time |
|---|---|---|
| `tools/presentation impact` | no drift, no open page | |
| `public-documentation`, whole, by the recording runner without the build step | 120 passed | 2 s |
| Lint and typecheck of `public-documentation` | clean | |

No failed attempt. **All 14 parent slices are complete.** Full Tests follows on the committed revision.

## Commit Gate of the second commit

**Passed, 2026-12-31;** one test only on its third attempt, under a direction for it alone (below). What the commit holds: the two corrected pages, `sources.json`, five test files of `tools/presentation`, `tools/distribution` and `tests/browser`, the records and the generated status file. No product code. Run in the private copy, brought to `258659b` first, so that the results name the revision.

| Ring | Command (filters shortened) | Workers | Result | Time |
|---|---|---|---|---|
| 0 | typecheck and lint of `public-documentation` and `tools/presentation` | 2 | clean | |
| 0 | `public-documentation`, whole | 4 | 120 passed | 5 s |
| 0 | `tools/presentation -- impact local guards` | 2 | 63 passed, **1 failed** | 10 s |
| 0 | `tools/presentation`, whole, with its complex tests | 2 | 356 passed, **1 failed** | 222 s |
| 0, again | `tools/presentation -- presentation-release packed-artifact`; then `presentation-version`, which uses the same helper | 2 | 22 and 27 passed | 148 s, 68 s |
| 1 | `apps/studio -- documents-links` (corrected on 2027-01-01: it tests Studio's link check on invented projects, not the links in Knowledge, as stood here); `tools/methodology`, whole | 4, 2 | 16 and 487 passed | 3 s, 12 s |
| 2 | `packages/core` and `packages/agents`, whole: not run since 2026-12-27 | 4 | 1,284 and 449 passed | 29 s, 19 s |

Reused: everything else of the Commit Gate at the first commit, as no product code has changed. CPU 472 % at most.

**Two failures, both stale tests (class 2), first failed attempt each, passed on the second:**

- `local.test.ts` counts the picture placeholders of the real pages: 21, and 22 since `VA-22`. Slice 14 had raised the count in `public-documentation` alone.
- `presentation-release.test.ts` recreates the package as it was before its component entries existed, by emptying five entries. The internal entry `./workbench` of this Story is made of them and was not emptied, so the compiler failed before the message that the test expects. The helper now empties it too, and restores it. No assertion changed, and the release tool was right.

**Why they were not seen earlier:** both are complex infrastructure tests. Slice 12 ran `presentation-build` of this group alone, and the first Commit Gate took the ordinary files; **so `258659b` holds both stale tests, and the second commit corrects them.** Full Tests leaves complex tests out and would not have shown them.

### The other complex tests that this Story affects

No slice and neither gate had run them, although an affected complex test belongs to its slice: a gap in the checks of slices 2, 3, 11 and 13. Run now, for the same commit:

| Command (filters shortened) | Workers | Result | Time |
|---|---|---|---|
| `tools/distribution`, its 13 complex files: the real package is assembled, packed, installed and used | 2 | 253 passed, **2 failed** | 337 s |
| `tools/distribution -- assembly publication`, after the correction | 2 | 76 passed, **1 failed** | 31 s |
| `tests/browser -- bc-12` | 2 | 2 passed, **2 failed**; after the correction: 4 passed | 11 s, 11 s |
| `apps/cli -- studio-working-tree-scenarios`; `tests/reporter`, whole | 2, 4 | 4 and 107 passed | 3 s, 17 s |

**All are counts that had gone stale (class 2); the package, its installation and the entries are right.**

- `publication.test.ts` and `assembly.test.ts`: 288 files of the package, 293 since the five modules of slices 2 and 13. The first passed on its second attempt.
- `bc-12.test.ts`: 249 internal names of the foundation, 255 since slices 3 and 11, as the package's own test counts them. Passed on the second attempt.
- **`assembly.test.ts`, "assembles the 293 declared entries …": three attempts.** The work on it stopped after the second. First attempt: `expected 293 to be 288`, line 223. Second: `expected [ … ] to have a length of 212 but got 217`, line 228, the modules that run. I had corrected the first number without reading on. Looked at outside the test, with the tool's own `stageCandidate`: 217 modules, 212 and the five of this Story (`server/mode/file.js`, `messages.js`, `service.js`, `server/settings/word-file.js`, `shared/mode.js`); the two assertions after it agree already (`dist/index.js` alone admitted, four omitted as types).
  - **Direction of the orchestrating agent,** the same night, on the Product Owner's words for it («Все, что нужно там по тестам, по имплементации, я разрешаю»), after it had checked the five modules itself: one single further attempt for this one test, no standing exception.
  - **Third attempt:** line 228 reads 217; `tools/distribution -- assembly`, 2 workers: **39 passed**, 26 s.
- **`258659b` holds all of these stale tests** (`local`, `presentation-release`, `assembly`, `publication`, `bc-12`); the second commit corrects them.

## Second commit

`ef539f1` on `v3.2`, 2026-12-31, made by the orchestrating agent; not pushed.

## Full Tests

**2026-12-31, 23:25 to 23:51. Passed: 8,532 executed, 8,531 passed, 1 failed, which is confirmed flaky** and registered in [FLAKY.md](../../../../../tests/status/FLAKY.md) under `TEST_METHODOLOGY.md`, section 6.

- **Revision and tree:** `ef539f1`, clean. Run in the private copy of the repository, brought to that commit and built there; nothing was edited during the run.
- **Command:** the ordinary set of `npm test -- --ordinary`, in fifteen parts through the same recording runner, because that command takes no worker limit: for each workspace `npm test -- --workspace <workspace> -- --exclude <each of its listed files> --maxWorkers=<n>`. One part after the other, `caffeinate -i`; the tests that measure time ran alone, as the configuration does it.
- **Left out:** the 32 complex infrastructure test files of `tests/complex-tests.json`. Those that this Story affects ran at the second commit.
- **Duration:** 1,541 s, about 26 minutes. CPU at most 478 % of the 600 % allowed.
- **Not executed:** 58, skipped by their own conditions, most of them for Linux.
- No part was interrupted.

| Workspace | Workers | Complex files left out | Passed | Failed | Skipped | Time |
|---|---|---|---|---|---|---|
| `packages/schemas` | 4 | 0 | 27 | 0 | 0 | 1 s |
| `packages/methodology` | 4 | 0 | 247 | 0 | 0 | 1 s |
| `packages/core` | 4 | 1 | 1282 | 0 | 23 | 28 s |
| `packages/agents` | 4 | 0 | 449 | 0 | 1 | 17 s |
| `packages/presentation` | 4 | 0 | 1296 | 0 | 0 | 6 s |
| `apps/sandbox` | 4 | 0 | 107 | 0 | 0 | 1 s |
| `public-documentation` | 4 | 1 | 117 | 0 | 0 | 2 s |
| `tools/methodology` | 2 | 0 | 487 | 0 | 0 | 15 s |
| `tools/migration-fixtures` | 2 | 0 | 55 | 0 | 0 | 1 s |
| `tools/presentation` | 2 | 10 | 178 | 0 | 0 | 3 s |
| `tools/distribution` | 2 | 13 | 483 | 0 | 0 | 16 s |
| `tests/reporter` | 4 | 4 | 69 | 0 | 0 | 4 s |
| `apps/studio` | 4 | 1 | 2560 | 0 | 32 | 246 s |
| `apps/cli` | 4 | 1 | 815 | 0 | 2 | 423 s |
| `tests/browser` | 3 | 1 | 359 | 1 | 0 | 777 s |

**The failure.** `tests/browser`, `readme-opening.test.ts`, in Chromium at 1280 by 800: the page did not say "Up to date" within 30 s. Alone, with no code changed, the file passed, 8 of 8. Because the test concerns the order of messages at the start, and this Story changed `App.tsx`, the same opening was repeated by a script, 200 times at `ef539f1` and 140 times at `deeec6b`: it failed in neither. The Story is not shown to be its cause; the cause is not established. Nothing was changed for it.

**Implement is complete.**

## For Reconcile

**Used on 2027-01-01** by [04-reconcile.md](./04-reconcile.md), which holds the outcome and what is open. Collected on the way, as it stood before:

- **Fundamental, found by search, to be read whole then:**
  - `product/studio.md`: the two views; "there is no file tree" (Documents, limits); *the file* of the theme, now two files and the exception's new name; the status list of what Studio does not do.
  - `product/visual-world.md`: that the World is one of two views, and the switch in it. The plan expects a new `product/workbench.md` to be clearer than doubling both files.
  - `product/distribution.md` and `technical/distribution.md`: 288 entries of the package, now 293, Studio 121; the statement `studio-documents`; the installed checks write only the theme.
  - `technical/studio.md`: the two layouts on one set of properties, `layout/`, `workbench/`, `mode/`, `terminal/emulators.ts`, `settings/word-file.ts`, the guards.
  - `technical/visual-world.md` and `technical/workspace-architecture.md`: the internal entry `./workbench`, the parts taken out of `Cloud.tsx` and `PaperComposer.tsx`, 255 names of the foundation.
  - `technical/public-documentation.md`, `product/public-documentation.md`: 22 picture placeholders, two more folders of declared sources.
  - `testing/test-infrastructure.md`: the new suites and helpers, the latest Full Tests, and that a slice must also run the complex tests it affects.
- **PM-1 again after Fundamental:** the pages declare `studio.md`, `visual-world.md` and `distribution.md`, so the impact check will name them.
- **PM-3, drafts for "Unreleased"** (nothing was written to `CHANGELOG.md`):
  - New: Studio has a second view, the Workbench: your knowledge as a tree, documents beside it and terminals below, in windows that fill the page like in a code editor. "Workbench view" at the top right changes to it, "World view" back; open work stays as it is, and Studio remembers the view you chose.
  - The held arrow key and the other faults corrected on the way were never published and need no entry.
- **To tell the Product Owner before Reconcile:** the pages call the Workbench **Available**, by the existing definition; the sentence that the published 3.1.1 has the World only must change when a version with it is published.
- **Open proposals and later candidates** stand in the [hub](./002-serious-mode.md): an obligation that every feature works in both views, a question on the first start, "Show" at a running session, a mark on a folded version, and the three things that a change of view does not keep.
- **Not verified:** a screen reader; Safari and Chrome themselves; Linux; an installed package with the remembered view; a real agent in the Workbench.

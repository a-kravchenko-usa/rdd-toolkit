# 002-serious-mode — Tasks (Vertical Slices)

Breakdown of the [plan](./02-plan.md), approved on 2026-12-30. Visual reference for every slice: the approved case, [plan 4.4](./02-plan.md#44-what-production-must-match).

## Rules for Every Slice

- **The world works after each slice.** Its existing assertions stay as they are. The only planned changes are named in the slice that makes them.
- **Guards and lists move with the code:** a new built module is entered in `tools/distribution/contract/inventory.json`, and a guard's list of names is extended, in the slice that adds it.
- **Checks run as written,** recorded, one command after the other: `npm test -- --workspace <workspace> -- <filters> --maxWorkers=<n>`. A filter matches file names. New files are marked *new*. Before them: `npm run typecheck` and `npm run lint` for the changed workspaces, about 25 s in total.
- **Estimates** are for the whole verification of a slice: typecheck, lint, build and all named checks, run once. They rest on recorded and measured times: 56 browser tests in 71 s, 10 terminal-activity browser tests in 32 s, 216 Studio tests in 8 s, 131 presentation tests in 2 s, inventory in 2 s (all v3.1.1/003, 2026-12-27); typecheck and lint of a workspace 4 to 6 s, a full build 5 s. A new scenario is taken as 15 s for each engine. Other work on the computer can double them.
- **Corrected after slices 1 and 2 (2026-12-30):** terminal and image files take about 5 s for each browser test, others 1.5 to 3 s; `presentation-build` takes 2 min 20 s, and 40 s when only the five tests run that look at what is built (`-t`); `terminal-activity` takes 3 min 30 s and is not run again unless a slice changes what a terminal shows of its activity.
- **Never more than half of the computer** (the Product Owner's direction of 2026-12-30, until he lifts it; it replaces six workers, for every run, Full Tests included): everything that a run starts stays at or below about 6 of the 12 cores. `<n>` is 2 for `tests/browser` and whatever starts browsers or real processes, 4 for unit and component files, corrected by measuring the first run of each kind. One thing at a time: no test beside a build, typecheck, lint or trial. Tests that measure time run alone.
- **Estimates corrected for that limit (2026-12-30, after slice 7):** 40 browser tests took 67 s with two workers, 22 took 43 s with six in slice 6: the browser files wait more than they compute, so they take little longer. The estimates of slices 8 to 13 have a minute more.
- **Guards of the changed files** are listed before each gate and added to the slice's checks; `page-build` runs with every change of `studio.css` or `workbench.css`.
- **No full or whole-workspace suite runs between slices.** If the verification of a slice is about to pass ten minutes, it stops there and the orchestrating agent is asked.
- **Show-Runners:** none in any slice; the project has no profile.
- **Data & Classifications:** none defined by the project. Only slice 13 stores anything.
- **The Sandbox case stays as it is** and production imports nothing from it.

## Slice List

- [x] **1. Terminals that can move**
  - **Scope:** `page/terminal/emulators.ts` and `TerminalView` as adopter ([plan 3.4](./02-plan.md#34-emulators-that-outlive-a-layout)): one emulator for each terminal, parked without being resized, registered once, disposed when its terminal has gone and no view shows it. Nothing changes on the page.
  - **Why first:** the greatest risk. If a case breaks that today's re-attachment does not, work stops here and the orchestrating agent is asked.
  - **Dependencies:** None
  - **Requirements:** FR-004, FR-005 and FR-029 (terminal part), NFR-3; AC-005 (process and size); VC-05
  - **Cross-Cutting:** `xterm-view.tsx` stays the only importer of xterm.js; terminal rules and limits unchanged.
  - [x] **1.1** The store: adopt, park, close, replaceable callbacks for the focus escape and the last rows
  - [x] **1.2** `TerminalView` uses it; the world's closing drawing still finds the screen
  - [x] **1.3** A browser check that moves a live emulator between two places while a program writes: scroll position, selection, hidden cursor, mouse reporting, an alternate screen, wide characters, theme change while parked
  - **Verify (after full parent slice):**
    - `apps/studio -- emulators.test` *new* `terminals.test terminal-send-paths terminal-render world-layout attach-render boundary.test`
    - `tests/browser -- emulator-move` *new* `terminal-activity terminal-close-question terminal-keyboard-input terminal-rename image-attachments`
    - **Scenarios:** none unlocked. **Estimate: 4 min** (about 45 browser tests, three of them new)
  - **Show-Runners (after tests pass):** None: no profile exists
- [x] **2. The switch, and a first Workbench**
  - **Scope:** `shared/mode.ts`, `server/mode/` (in memory), `page/mode/controller.ts`, the literal in the served page; `LayoutProps` moved to `page/layout/props.ts`; the world's chip "Workbench view"; `WorkbenchLayout` with `Chips.tsx` (identity, connection, observation and activity, versions as plain text, switch, theme choice) over the approved ground, and `arrangement.ts` with the empty places of the windows; the internal entry `./workbench` with the versions' data (brought forward from slice 3 on 2026-12-30, because the versions chip needs it). **From here Serious Mode can be opened and looked at.**
  - **Dependencies:** 1
  - **Requirements:** FR-001 (frame), FR-003, FR-007, FR-008 (in the running Studio), FR-012, FR-020, FR-045, FR-046, NFR-1, NFR-7; AC-003, AC-007, AC-018, AC-041 (words); VC-01, VC-04, VC-06 (without the file)
  - **Cross-Cutting:** capability check and message rate as for the theme; Content Security Policy unchanged; public names in one place; inventory gets the three server and shared modules.
  - [x] **2.1** Mode on the server and in the page, with strict messages
  - [x] **2.2** `LayoutProps`, and one of two layouts drawn
  - [x] **2.3** The world's chip. Boxes before and after at 1440 and 1280 px in both engines, with the ordinary and the long path of AC-007; **pictures of both for the orchestrating agent**
  - [x] **2.4** Top line, ground and pure arrangement, with their tests
  - **Verify (after full parent slice):**
    - `apps/studio -- mode-channel` *new* `mode-controller` *new* `workbench-arrangement` *new* `workbench-chips` *new* `world-layout page/render.test first-paint theme-channel boundary.test page-build page-bundle-csp`
    - `tests/browser -- mode-switch` *new* `bc-01 theme-pill-place folder-path-place studio-chips`
    - `packages/presentation -- workbench/ contract-document guards entries isolation`, `tools/presentation -- presentation-closure presentation-build`: with the entry brought forward
    - `tools/distribution -- inventory boundary`
    - and the guards that read the changed files, listed in the [log](./03-implementation-log.md)
    - **Planned assertion change:** the baselines of BC-01 get the new chip, at both sizes, and nothing else. Corrected on 2026-12-30 with the place of the switch below 1024 px; the baselines were written anew from the old ones.
    - **Scenarios:** none unlocked. **Measured: 7 min** with reruns
  - **Show-Runners (after tests pass):** None: no profile exists
- [x] **3. Terminals in the Workbench**
  - **Scope:** `windows/TerminalParts.tsx` taken out of `Cloud.tsx` and `TerminalCloudFrame.tsx`; `TerminalTile` and `MinimizedTerminal` in the entry `./workbench`; `page/workbench/Terminals.tsx`: whole and minimized terminals, "Open terminal", closing question, activity, rename, image drop; `page/layout/kept.ts` with the world's terminal places. Switching there and back with running terminals.
  - **Dependencies:** 2
  - **Requirements:** FR-005, FR-006 (terminals), FR-010 (terminal), FR-028 to FR-035, FR-058 (terminals); AC-005, AC-026 to AC-033; VC-07, VC-11 (image drop)
  - **Cross-Cutting:** `TerminalCloudFrame` gets the one optional prop for starting minimized: `CONTRACTS.md` and its test. The entry `./workbench` now holds React: the guards that name the folders which may, and a stylesheet if it needs one. The head keeps the place for the bar of Story v3.2/001, empty.
  - [x] **3.1** Pieces taken out, the cloud unchanged
  - [x] **3.2** The two tiles
  - [x] **3.3** The terminals' part of the layout, "seen" and focus rules
  - [x] **3.4** The world finds its clouds where they were
  - **Verify (after full parent slice):**
    - `packages/presentation -- windows.test arrange.test placement-frame guards entries contract-document workbench-terminals` *new*
    - `apps/studio -- workbench-terminals` *new* `terminal-activity-seen terminal-render porthole slim-cloud attach-render world-layout boundary.test`
    - `tests/browser -- workbench-terminals` *new* `windows-interface smart-placement terminal-activity sizes.test`
    - `tools/presentation -- presentation-closure presentation-build` (the second is a complex infrastructure test; the new entry changes what it checks), `tools/distribution -- inventory`
    - **Scenarios:** none unlocked. **Measured: 8 min 55 s** with reruns, of them `terminal-activity` 3 min 30 s
  - **Show-Runners (after tests pass):** None: no profile exists
- [x] **4. Documents in the Workbench**
  - **Scope:** `windows/DocumentControls.tsx`; `WindowTile`; `page/workbench/Documents.tsx`: titles of one side in the title bar, Pin, Copy, the other side, one line of status and view, Preview and Source, conflict, read-only, held text, links and images, the plain sentence with none open; editor state and reading place in `kept`; the world's window places in `kept`. Documents open through links, history, reload and a switch from the world.
  - **Dependencies:** 3
  - **Requirements:** FR-004 (documents), FR-006 (documents), FR-010 (document window), FR-022 to FR-026, FR-058 (documents); AC-020 to AC-024; VC-07
  - **Cross-Cutting:** the document rules' tests stay unchanged; no new address and no storage.
  - [x] **4.1** Controls taken out, window tile, titles and sides
  - [x] **4.2** The line of status, view and actions around `DocumentWorkspace`
  - [x] **4.3** Undo, selection and reading place across a switch
  - **Verify (after full parent slice):**
    - `packages/presentation -- windows.test workbench-window` *new*
    - `apps/studio -- workbench-documents` *new* `documents-render documents-layer documents-windows documents-session editor-config copy-content preview-styles boundary.test`
    - `tests/browser -- workbench-documents` *new* `copy-control source-interface preview-table-width window-escape`
    - **Scenarios:** none unlocked. **Measured: 4 min 20 s** with reruns
  - **Show-Runners (after tests pass):** None: no profile exists
- [x] **5. The Knowledge tree**
  - **Scope:** the pure `outline.ts`, `states.ts` and `words.ts` of `./workbench`; `KnowledgeWindow.tsx` and `Knowledge.tsx` as a `treegrid`: Ongoing first and unfolded, Fundamental below, held rows, versions with their states, Stories with six stages, stage rows with their documents, Superstories and parts, fixes, registries, counts, the README. Pressing opens documents. No actions yet.
  - **Dependencies:** 4
  - **Requirements:** FR-009, FR-013 to FR-018, FR-027, FR-054, FR-055, FR-057; AC-009, AC-012 to AC-016, AC-025, AC-046 (without the views), AC-047, AC-049; VC-02, VC-03 (words); SC-001
  - **Cross-Cutting:** rules only in `world/`; filesystem truth: no state without a source; no module named `tree`.
  - [x] **5.1** Rows and states, compared with the world's entries' list for generated projects
  - [x] **5.2** The tree with its keys, roles and names
  - [x] **5.3** Held rows, first unfolding, README
  - **Verify (after full parent slice):**
    - `packages/presentation -- workbench-outline` *new* `workbench-states` *new* `workbench-words` *new* `city.test ongoing.test superstory.test versions.test world/boundary guards`
    - `apps/studio -- workbench-knowledge` *new* `readme-scroll boundary.test`
    - `tests/browser -- workbench-sc-001` *new*
    - **Scenarios:** SC-001. **Measured: 1 min 15 s**
  - **Show-Runners (after tests pass):** None: no profile exists
- [x] **6. The tree follows the disk**
  - **Scope:** changes without a reload that keep focus and place; a vanished place; the sentence of a confirmed release (`released.ts`); areas, folders and records that are not there, not readable or not read; 1,000 entries in a folder drawn only where they are seen; the same place in Knowledge after a switch.
  - **Dependencies:** 5
  - **Requirements:** FR-006 (place), FR-015 (hub missing), FR-017, FR-019, FR-021, NFR-4; AC-006, AC-015, AC-017, AC-019, AC-046 (1,000 entries); VC-02, VC-03 (released), VC-12 (drawing); SC-004
  - **Cross-Cutting:** nothing polls; the observation is the only source.
  - **Verify (after full parent slice):**
    - `packages/presentation -- workbench-outline workbench-released` *new* `release-sequence superstory-hint`
    - `apps/studio -- workbench-knowledge workbench-following` *new* `observation.test facts.test`
    - `tests/browser -- workbench-sc-004` *new* `superstory-hub-lost`
    - **Scenarios:** SC-004, except its missing release action, which slice 7 adds. **Measured: 1 min 40 s**
  - **Show-Runners (after tests pass):** None: no profile exists
- [x] **7. Commands from the rows, and Agent sessions**
  - **Scope:** `page/commands/entry.ts`; `ComposerForm` and the rename fields taken out of the letter; `actions.ts` and `RowMenu.tsx`; all twelve commands on their rows with suggestion and reasons; `Composer.tsx` in two halves; the started terminal without a flight; Agent sessions in the Knowledge window.
  - **Dependencies:** 6
  - **Requirements:** FR-036 to FR-040, FR-056, FR-058 (composer); AC-034 to AC-037, AC-048, AC-050 (composer); VC-07; SC-002
  - **Cross-Cutting:** guidance has one source; the letter keeps markup and class names; the world's boards and letter unchanged.
  - [x] **7.1** Entry and form shared, the world unchanged
  - [x] **7.2** Actions on the rows and the menu
  - [x] **7.3** Composer tile and the way of a sent command
  - [x] **7.4** Agent sessions
  - **Verify (after full parent slice):**
    - `packages/presentation -- commands.test superstory-letter superstory-board rename.test flight.test workbench-actions` *new*
    - `apps/studio -- page/commands sessions-window workbench-composer` *new* `workbench-actions` *new* `boundary.test`
    - `tests/browser -- workbench-sc-002` *new* `commands-interface superstory-start version-actions rename-version agent-session-management`
    - **Scenarios:** SC-002, and the last step of SC-004 (`workbench-sc-004`). **Measured: 3 min 30 s** (about 30 browser tests)
  - **Show-Runners (after tests pass):** None: no profile exists
- [x] **8. Search and uncommitted changes**
  - **Scope:** `reveal.ts`; `SearchForm` in the Knowledge window; `ReviewWindow` split into files and difference; changes with their question in the Knowledge window, the difference where documents stand; the number on its key; when Git is asked.
  - **Dependencies:** 7
  - **Requirements:** FR-041, FR-042, FR-054 (views), FR-058 (difference); AC-038, AC-039, AC-046 (views), AC-050 (difference); VC-03 (reveal), VC-07
  - **Cross-Cutting:** the Git exception unchanged: same reasons, one owner, nothing polls. The discard itself is covered by its existing real-repository test, whose code is not touched.
  - **Verify (after full parent slice):**
    - `packages/presentation -- workbench-reveal` *new* `target.test`
    - `apps/studio -- search.test page/working-tree working-tree.test workbench-tools` *new* `boundary.test`
    - `tests/browser -- workbench-tools` *new*
    - **Scenarios:** none unlocked: SC-006 uses both in slice 11. **Measured: 2 min 15 s**
  - **Show-Runners (after tests pass):** None: no profile exists
- [x] **9. Launcher, Stop, and a lost connection**
  - **Scope:** the launcher's window and key, the Stop window; every state of connection, observation and capability in words with the last state marked; reconnecting terminals; a conflict and an unsent command over a lost connection; reload.
  - **Dependencies:** 8
  - **Requirements:** FR-008 (reload), FR-025 (conflict after a loss), FR-043, FR-044, FR-046; AC-023, AC-040, AC-041; VC-07; SC-005 steps 1 to 4
  - **Cross-Cutting:** launcher and Stop use their existing components and rules.
  - **Verify (after full parent slice):**
    - `apps/studio -- launcher.test stop.test page/connection.test workbench-page` *new*
    - `tests/browser -- workbench-sc-005` *new* `launcher-stop launcher-escape`
    - **Scenarios:** SC-005 without its new start (slice 13). **Measured: 1 min 40 s**
  - **Show-Runners (after tests pass):** None: no profile exists
- [x] **10. Nothing is lost on a switch**
  - **Scope:** the whole of FR-004 to FR-006 in both directions: unsaved text, conflict, held text, undo, a moved window of the world, an unsent command, a letter in flight, search, review, an open question, a running image transfer, a rename under way. Mistakes found here are corrected here.
  - **Dependencies:** 9
  - **Requirements:** FR-004, FR-005, FR-006; AC-004, AC-005, AC-006; SC-003
  - **Cross-Cutting:** the page sends nothing because of a switch except `mode-set`.
  - **Verify (after full parent slice):**
    - `apps/studio -- workbench-kept` *new* `mode-controller emulators.test`
    - `tests/browser -- workbench-sc-003` *new* `workbench-switch-open-work` *new* `smart-placement`
    - **Scenarios:** SC-003. **Measured: 2 min**
  - **Show-Runners (after tests pass):** None: no profile exists
- [x] **11. Small windows, keyboard, borders and contrast**
  - **Scope:** one part at a time below 960 px; 200 % zoom; shared borders by dragging, keyboard and single presses, with the pad offering only what a tile can do; focus order and return, held rows and focus; reduced motion; contrast of every pair in both themes, the three mixed tones included.
  - **Dependencies:** 10
  - **Requirements:** FR-011, FR-047 to FR-051, FR-058 (borders); AC-042 to AC-044, AC-050 (borders); VC-04, VC-10, VC-11, VC-15; SC-006
  - **Cross-Cutting:** VoiceOver is recorded as not done.
  - **Verify (after full parent slice):**
    - `packages/presentation -- arrange.test`
    - `apps/studio -- workbench-arrangement workbench-contrast` *new* `workbench-knowledge`
    - `tests/browser -- workbench-sc-006` *new* `workbench-roles` *new* `workbench-borders` *new* `arrange-interface`
    - **Scenarios:** SC-006. **Measured: 2 min 40 s**
  - **Show-Runners (after tests pass):** None: no profile exists
- [x] **12. Parity, and the look beside the approved case**
  - **Scope:** the register of P-01 to P-48 with the control or text of each in both presentations; the guards against a second copy of a rule or a window piece; computed styles of the shared pieces in both presentations; production beside the case at 1440 by 900 and 1280 by 800 in both themes, and correction of every unintended difference; size of the page and time of the terminals before and after.
  - **Dependencies:** 11
  - **Requirements:** FR-001, FR-002, FR-010, FR-053, NFR-3, NFR-6; AC-001, AC-002, AC-010, AC-011; VC-08, VC-09, VC-12, VC-16
  - **Cross-Cutting:** Sandbox isolation: the comparison looks at both pages from outside. **Pictures side by side for the orchestrating agent, outside the repository:** work, tree with a version's actions, a Superstory, composer, conflict, changes, sessions, small window.
  - [x] **12.1** Register and guards, with planted violations
  - [x] **12.2** Comparison with the case and corrections
  - [x] **12.3** Measurements recorded
  - **Verify (after full parent slice):**
    - `apps/studio -- parity` *new* `boundary.test terminal-performance`
    - `packages/presentation -- guards world/boundary city-measurement`
    - `tests/browser -- workbench-look` *new* `sizes.test world-contrast`
    - **Scenarios:** none new. **Measured: 4 min 40 s** with `tools/presentation -- presentation-build` whole (2 min 20 s), after the last change of the entries. A correction reruns the files of the part it changes.
  - **Show-Runners (after tests pass):** None: no profile exists
- [x] **13. The mode is remembered**
  - **Released on 2026-12-31:** the wording in `AGENTS.md` section 6 was approved by the Product Owner on 2026-12-31 («Да, на оба»), as the orchestrating agent confirmed. Until then it was blocked; no other slice depends on it.
  - **Scope:** [plan 5.1](./02-plan.md#51-remembering-the-mode): `server/settings/word-file.ts` out of the theme's file module, `mode/file.ts`, reading for each served page, writing on a switch, memory when it cannot be written, the sentence that it was not remembered, `rdd studio --help`. **With it, everything that states what Studio keeps outside a project:** the public pages' sentences about it.
  - **Dependencies:** 2, and the confirmed wording
  - **Requirements:** FR-008, FR-059, FR-060, NFR-2, NFR-5; AC-008, AC-051; VC-06; SC-005 step 5
  - **Data & Classifications:** one word, the user's choice of view, in the per-user data folder; the project defines no classification
  - **Cross-Cutting:** the new constitutional exception. `theme-file` and `theme-channel` pass without a changed assertion. **Planned assertion change:** `theme-guards` pins the shared module and names both files; no permission is widened. Tests use folders of their own (`settings-isolation`). PM-1 for the sentences named above, with the impact check and the validator; inventory.
  - [x] **13.1** One mechanism, two files
  - [x] **13.2** Service, first picture, sentence, two Studios
  - [x] **13.3** Help text and the sentences of the pages
  - **Verify (after full parent slice):**
    - `apps/studio -- theme-file theme-channel theme-guards settings-isolation mode-file` *new* `mode-channel mode-controller first-paint`
    - `apps/cli -- studio.test`
    - `tests/browser -- workbench-sc-005 theme-first-picture theme-pages-follow`
    - `tools/distribution -- inventory`, `public-documentation`, whole: it is the Documentation validator that PM-1 asks for, 116 tests in 1 s
    - **Scenarios:** SC-005, whole. **Estimate: 4 min**
  - **Measured: about 1 min 10 s** (2026-12-31)
  - **Show-Runners (after tests pass):** None: no profile exists
- [ ] **14. Documentation**
  - **State (2026-12-31):** written, checked and validated; open are `verify-page` for seven pages and the impact check, which need committed sources ([record](./documentation-check.md)).
  - **Scope:** the public pages of the [specification's list](./01-spec.md#12-non-functional-requirements): each changed or checked for two presentations, the switch, Knowledge as a tree and the glossary's names; no page says any more that Studio has no file tree or cannot split terminals; new pictures only where a page needs one. **Not here:** sentences about remembering the mode (slice 13). Until slice 13 is done the pages say nothing about whether the choice lasts.
  - **Dependencies:** 12
  - **Requirements:** FR-052; AC-045; VC-13
  - **Cross-Cutting:** **PM-1:** impact check, `tools/presentation verify-page` page by page with the record of each check, validator; Serious Mode is **Available** by the existing definition, nothing of the vocabulary changes; the pages keep development state and released product apart. PM-2 does not apply. PM-3 is due at Reconcile; the changelog text is prepared there.
  - **Verify (after full parent slice):**
    - `public-documentation`, whole: the Documentation validator
    - `tools/presentation impact`, without open pages
    - **Scenarios:** none: no behavior changes. **Estimate: 1 min**
  - **Show-Runners (after tests pass):** None: no profile exists

## Order

1 to 12 in this order. 13 as soon as it is released, at the latest after 14. 14 after 12. If 13 is still blocked when 14 is done, Implement stays `In Progress`, Full Tests waits, and the orchestrating agent is asked.

## After All Slices

- **Full Tests:** `npm test -- --ordinary`, once. Within half of the computer, about 30 to 45 minutes, not measured: the last run took 1,336 s without that limit (v3.1.1/003, 2026-12-27), and this Story adds about 40 browser tests. How its workers are limited is settled and measured before it starts. Complex infrastructure tests are left out. The Product Owner's own trial (VC-14) follows before Reconcile.

## Coverage

| Requirements | Slices |
|---|---|
| FR-001, FR-002, FR-053 | 12; frame in 2 |
| FR-003, FR-007 | 2 |
| FR-004, FR-005, FR-006 | 10; parts in 1, 3, 4, 6 |
| FR-008 | 2, 9, 13 |
| FR-009, FR-013, FR-014, FR-016, FR-018, FR-027, FR-054, FR-055, FR-057 | 5; views of FR-054 in 8 |
| FR-010, FR-011, FR-012 | 2, 3, 4, 11, 12 |
| FR-015, FR-017, FR-019, FR-021 | 5, 6 |
| FR-020, FR-045, FR-046 | 2; FR-046 also 9 |
| FR-022 to FR-026 | 4; FR-025 also 9 |
| FR-028 to FR-035 | 3; FR-029 also 1 |
| FR-036 to FR-040, FR-056 | 7 |
| FR-041, FR-042 | 8 |
| FR-043, FR-044 | 9 |
| FR-047 to FR-051 | 11 |
| FR-052 | 14, 13 |
| FR-058 | 3, 4, 7, 8, 11 |
| FR-059, FR-060 | 13 |
| NFR-1 to NFR-7 | NFR-1 and NFR-7: 2; NFR-2: 13; NFR-3: 1, 12; NFR-4: 6; NFR-5: 13; NFR-6: 12 |

| Criteria | Slices |
|---|---|
| AC-001, AC-002, AC-010, AC-011 | 12 |
| AC-003, AC-007, AC-018 | 2 |
| AC-004, AC-005, AC-006 | 10; AC-005 also 1, 3; AC-006 also 6 |
| AC-008, AC-051 | 13; AC-008 for the running Studio in 2, 9 |
| AC-009, AC-012, AC-013, AC-014, AC-016, AC-025, AC-047, AC-049 | 5 |
| AC-015, AC-017, AC-019 | 6 |
| AC-020 to AC-024 | 4; AC-023 also 9 |
| AC-026 to AC-033 | 3 |
| AC-034 to AC-037, AC-048 | 7 |
| AC-038, AC-039 | 8 |
| AC-040, AC-041 | 9; words of AC-041 in 2 |
| AC-042, AC-043, AC-044 | 11 |
| AC-045 | 14 |
| AC-046 | 5, 6, 8 |
| AC-050 | 7, 8, 11 |

| Scenarios and checks | Slices |
|---|---|
| SC-001, SC-002, SC-003, SC-004, SC-005, SC-006 | 5; 7; 10; 6 and 7; 9 and 13; 11 |
| VC-01 to VC-06 | 1 to 4; 5, 6; 5, 6, 8; 2, 11; 1; 2, 13 |
| VC-07 to VC-12 | 3, 4, 7 to 9; 12; 12; 11; 3, 11; 6, 12 |
| VC-13, VC-14, VC-15, VC-16 | inventory 2, 3, 13 and Documentation 13, 14; the Product Owner, after Full Tests; 11; 12 |

| Product obligation | Where |
|---|---|
| PM-1 | 14; the sentences about what Studio keeps outside a project in 13; again at Reconcile |
| PM-2 | Not triggered |
| PM-3 | Reconcile |

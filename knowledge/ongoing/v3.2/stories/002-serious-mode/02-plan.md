# 002-serious-mode — Technical Plan

**Approved on 2026-12-30 by the orchestrating agent under the Product Owner's delegation of the same day** ([hub](./002-serious-mode.md#who-approves-what)). The Product Owner has not approved its content himself. Plan for the [specification](./01-spec.md). Read from the code on 2026-12-30, branch `v3.2`, revision `deeec6b`. Revised the same day after the Product Owner approved the Sandbox: arrangement, frames, tree, actions, accessibility pattern and composer are now fixed, and the mode is remembered.

**No dependency is open.** The wording of the new exception in `AGENTS.md` section 6, which [section 5.1](#51-remembering-the-mode) needs, was approved by the Product Owner on 2026-12-31 («Да, на оба») and is in `AGENTS.md`.

In code and file names the new presentation is `workbench` and the current one `world`. These are identifiers, not the public names (OQ-3). The public names stand once, in `apps/studio/src/shared/mode.ts`.

## 1. Overview

```text
App.tsx            every controller, the channel, all state          (unchanged role)
  ├─ emulators, kept state, command entry                            (new, shared by both)
  ├─ WorldLayout      ← LayoutProps → world, clouds, letter          (as today)
  └─ WorkbenchLayout  ← LayoutProps → Knowledge window, documents, terminals, chips
packages/presentation
  ├─ ./world          the two cities; its pure rules unchanged
  └─ ./workbench      INTERNAL: the same rules as rows, and the same windows as tiles
```

- **One set of props.** Both layouts receive the same `LayoutProps`, today's `WorldLayoutProps`. Neither owns a controller.
- **One set of rules.** Recognition, state words, actions and reasons stay in `packages/presentation/src/world/`. A new internal entry turns their result into rows.
- **Bodies and frames are the same components.** Preview, Source, terminal screen, review, sessions, search, launcher and Stop already render without the world. The document window and the terminal are drawn by the components that draw them in the world, tiled and without the cloud's outline.
- **Visual reference:** the approved case `apps/sandbox/src/experiments/v3.2/002-serious-mode/` ([section 4.4](#44-what-production-must-match)). Production matches it and imports nothing from it.
- **Terminals are moved, not rebuilt,** on a switch.
- **The server changes in one small thing:** it knows the last chosen mode, serves the page in it and remembers it in one per-user file.

**Surface:** User-Facing Feature / Multi-Step Flow. Six scenarios. **Show-Runners:** no profile is configured, so no brief and no review apply.

## 2. What the Code Says

| Finding | Evidence | Consequence |
|---|---|---|
| All controllers live in the page's root and outlive a layout | `App.tsx` creates terminal, command, tree, search, stop, launcher, theme and document controllers | Unsaved text, drafts, search and review survive a change of layout without new work |
| The rules of the cities are pure | `world/city.ts` (`buildCity`, `listOf`, `captionOf`, `activate`), `ongoing.ts`, `versions.ts`, `shortcuts.ts`, `superstory.ts` draw nothing | Serious Mode can use them instead of copying them. The entries' list for assistive technology already names every kind and state in words |
| They are not exported | `world/index.ts` exports `World`, `factsOf`, `lifecycleOf` and a few more | A new entry is needed |
| Some sentences name the picture | "No Ongoing city", "It stands in neither city.", "heights count only what was read", "the satellite leads to …", "Documents open from the world…" | Neutral versions, chosen by the same conditions (FR-012) |
| The composer's form is tied to the paper | `PaperComposer` returns its fields inside `PaperFrame`; `RenameForm` likewise | The form is separated from its frame |
| **A started terminal appears only when the letter has flown off** | `CommandsController.sent()` is called by `Letter` at the end of the flight; until then the terminal is `held` | Serious Mode must call `sent()` itself, also after a switch in the middle of a flight. Otherwise the terminal would never appear |
| The story guidance is separate from the board | `guidanceFor`, `superstoryGuidance`, `BoardPanel` | Reused as it is |
| Unmounting a terminal disposes its emulator | `TerminalView` creates it on mount; the controller then attaches again and gets a snapshot | A plain change of layout would lose what a snapshot cannot restore: cursor visibility, mouse encoding, scroll region (Q-009). See 3.4 |
| Source loses undo when it is unmounted, today already by choosing Preview | `SourceEditor` is rendered only in Source | The editor's state is kept across a switch (3.5) |
| Git is asked when Ongoing's root is in view | `WorkingTreeController.atRoot(shown)` | The new layout reports its own place through the same call |
| The document window's pieces are ready but two are private | `FloatingWindow` and `TitleBar` take a rectangle and a style from outside; `Copy` and `Pin` are local to `DocumentWindows.tsx` | The two move into a module of their own that both presentations use |
| The terminal's head, screen and ring are drawn inside the cloud | `Cloud.tsx` places head, keys, screen and ring by absolute coordinates; `TerminalCloudFrame.tsx` builds the head's words and the last rows | They are taken out as components with the same markup and classes; the cloud goes on using them |
| The move and resize pad always offers all eight steps | `ArrangePad` | It gets a list of what it offers; a tile offers only what it can do |
| Review shows files and difference in one body | `ReviewWindow` | It is split into two parts; the world's window shows both as today |
| Story v3.2/001 is in the code up to its slice 3 | `server/reporting/`, switched off in the shipped command (`server/run.ts`, decision of 2026-12-21) and used only by tests; the page has no code for its messages | No bar exists in either presentation. The shared head keeps the place for its `meter` slot |
| The theme's file has everything a remembered word needs, tied to the theme | `server/theme/file.ts` (recognition, no links, draft and publication), `theme-guards.test.ts` pins it word for word | The mechanism becomes shared, the two files stay apart (5.1) |
| Window places are the layout's own state | `useState` in `WorldLayout`, `DocumentWindows`, `TerminalCloudFrame`; controlled `rect` props exist | They are lifted so that the world finds its arrangement again (FR-006) |

**Checked by a trial in Chromium and WebKit** (a throwaway script outside the repository, xterm.js 6.0.0): an emulator with 200 lines, scrolled to line 50, with hidden cursor and mouse reporting on, was moved to a hidden place, received output there, was moved to a wider container and fitted. Scroll position, output, mouse mode and hidden cursor were kept and it took the focus. This shows that moving works for one emulator. It does not cover selection, an agent's full screen or a real browser.

## 3. Shared Base (no visible change)

### 3.1 `LayoutProps`

`apps/studio/src/page/layout/props.ts` takes over `WorldLayoutProps` and its parts from `WorldLayout.tsx`, unchanged, and adds:

- `mode: { current: "world" | "workbench"; onSwitch() }`;
- `place: { at?: Place; onChange(place) }`, the position in Knowledge, in the `Place` type of `./world`;
- `kept`, the page memory of 3.3.

`App.tsx` renders one of the two layouts. Never both: the world costs drawing and listens to page keys.

### 3.2 Command entry

`page/commands/entry.ts` takes the logic that is now inside `WorldLayout`: open a composer for a request with the parts of a Superstory, give the focus to one that is already out, remember what the focus returns to, the reason a command is unavailable, and the guidance of a Story or Superstory. `WorldLayout` uses it and keeps only the place where the letter flies from.

### 3.3 Kept arrangement

`page/layout/kept.ts`: a small typed store in page memory, one part for each layout. The world's part holds the rectangles, order and wrapped state of its windows and clouds. `DocumentView.rect` and `TerminalCloudFrame.rect` exist for this. `TerminalCloudFrame` gets one optional prop for starting wrapped: a compatible addition to contract `components` 1, listed in `CONTRACTS.md`. Nothing is stored outside memory.

### 3.4 Emulators that outlive a layout

`page/terminal/emulators.ts` holds one emulator for each terminal and its element.

- `TerminalView` keeps its interface. On mount it **adopts** the terminal's element into its container; on unmount it puts it back into a hidden parking place. It creates one only when none exists.
- The controller's `registerPane` is called once when the emulator is made, `unregisterPane` once when the terminal has left the list and no view shows it any more, so the 550 ms closing drawing of the world still works.
- While parked, the size observer does nothing, so no program is resized by a switch or by being out of view.
- The focus escape and the reading of the last rows go through replaceable callbacks for each terminal.
- `xterm-view.tsx` stays the only importer of xterm.js.
- **Fallback** if the first slice finds a case that breaks: today's re-attachment with its known limits. That would weaken FR-004 and goes to the Product Owner.

### 3.5 Editor state

`SourceEditor` accepts and hands back CodeMirror's `EditorState` for its window and document through `kept`. Text, selection and undo survive a switch. A state whose text differs from the session's text is dropped: the session stays the only truth. Reading place in Preview and Source is carried by the existing heading and line rule (`position.ts`).

### 3.6 Composer form

`packages/presentation/src/commands/ComposerForm.tsx`: a hook that makes the parts of the letter (head, notices, what to start, text, agents, destination, exact command, reasons, buttons) with today's markup and class names. `PaperComposer` puts them on the sheet in today's order, so its tests hold. Serious Mode puts the same parts into two halves that scroll separately, so that the text and the exact command stay in view together. `RenameForm` is treated alike.

### 3.7 Pieces of the two windows

In `packages/presentation/src/windows/`, none of them a new name of a contract entry:

- `DocumentControls.tsx`: `Copy`, `Pin` and their marks, taken out of `DocumentWindows.tsx`.
- `TerminalParts.tsx`: the head's words (state, name with its pencil, where), the round keys, and the last rows with their ring, taken out of `Cloud.tsx` and `TerminalCloudFrame.tsx`. The head has one optional place after the name for the bar of Story v3.2/001; nothing fills it here.
- `ArrangePad` (internal foundation): an optional list of the steps it offers. Without it, today's eight.

### 3.8 Internal entry `./workbench`

`packages/presentation/src/workbench/`, exported as `./workbench`, **outside every contract** like `./foundation` ("Not for consumers" in `CONTRACTS.md`; the exports guard, the stylesheet guard, the build list and the entry list of `tools/presentation/src/builders/presentation-checks.ts` change).

| Module | Content |
|---|---|
| `outline.ts` | Pure. `outlineOf(world, facts, options)`: the rows of both areas from `worldOfArea`, `listOf`'s words and the recognizer: path, display name, level, kind, words, state facts, whether it opens or can be entered, empty or unknown with reason, document count (`known`, `at-least`), actions and reasons. Children of a folder are built when it is unfolded. A Story's rows are its hub, the six stages with their documents, then every other entry |
| `actions.ts` | Pure. Which commands stand on which row (FR-056), with suggestion and reason, from the same action places, release and board rules as the world and from `guidanceFor` and `superstoryGuidance` |
| `states.ts` | Pure. Compact states for a row: six stages, slices, counts, version, Superstory. Every "no information" is its own value with a reason; there is no default |
| `reveal.ts` | Pure. Where a search result, a shortcut or a vanished place leads |
| `words.ts` | The plain sentences, chosen by the same conditions as the world's |
| `released.ts` | `ConfirmationTracker` and the plain sentence of a confirmed release |
| `WindowTile.tsx` | A document-style window that is told its place: `FloatingWindow`, `TitleBar` and the window's body |
| `TerminalTile.tsx`, `MinimizedTerminal.tsx` | `FloatingWindow` with the look of the cloud's core (its fill, line and radius, the document window's shadow) around the pieces of 3.7 |
| `index.ts` | Also exports the composer's parts, the document controls and the shortcuts' data |

Where a function of `world/` mixes a condition with a sentence, it is split into both, and the world's output stays the same (its tests compare it).

## 4. Serious Mode

### 4.1 Modules: `apps/studio/src/page/workbench/`

| Module | Content |
|---|---|
| `WorkbenchLayout.tsx` | Takes `LayoutProps`, arranges the tiles, reports place and `atRoot` |
| `arrangement.ts` | Pure: the rectangles of all windows from size, borders and what is open; the borders after a tile was given another rectangle; exchange of two neighbors; which terminals are whole and which minimized; the small-window form. Steps of 24 px, limits of the package |
| `KnowledgeWindow.tsx`, `Knowledge.tsx` | The window with its three views, and the tree |
| `RowMenu.tsx` | The rarer actions of a row |
| `Documents.tsx`, `Terminals.tsx` | Tiles around the bodies given by `App.tsx`; titles of one side in one title bar; minimized terminals and "Open terminal" |
| `Composer.tsx` | The parts of 3.6 in a tile; calls `sent()` as soon as the draft says `started` |
| `Chips.tsx` | Identity, connection with Stop, observation and activity, versions, launcher, switch, theme, the short message |
| `workbench.css` | Everything under `.workbench`; no element style and no `<style>` |

No module is named `tree` and no text field is added: two existing guards forbid both, for good reasons.

### 4.2 Behavior

- **First drawing.** Ongoing and Fundamental are unfolded. Below Ongoing the way to the page's place in Knowledge is unfolded. When there is no such place and exactly one version is `In Development`, that version and its `stories` are. Everything else is folded.
- **Held areas.** The rows of Ongoing and Fundamental stay at the upper and lower edge while their places are out of view. Pressing a held one brings it into view and does not fold it.
- **Rows and actions.** As in the approved case: New Version and New Story as words, a Superstory's usual action as a sign, the others behind one key, Run on each stage, filled when suggested, pale when withheld. The reason of a stage is told under the Story's stages while its row is pointed at or focused, else the guidance's note.
- **Documents.** The replaceable document is `pinned` in `DocumentWindows` and carries Studio's Pin control, the kept ones are the detached. Pressing the pin calls `onUnpinDocument`. Which side a document stands on is the layout's own state, kept by its key. A document coming forward follows `documentFront`.
- **Terminals.** `bodyOf(id, { visible, wrapped, … })` is used unchanged. In view means `wrapped: false`. Minimized means `wrapped: true`, with the last rows from `onTail`. `useSeen` finds a terminal by today's `data` attribute, so "Done" ends by the same rules; bringing into view reports `unwrapped`. The words come from `headingOf` and `activityOf`. **Which stand whole, as in the approved case** (corrected on 2026-12-30): one stands whole. A new one, also one that a command in this page started, takes the place of the chosen one, which rests at the size it had. Pressing a resting one brings it to stand beside the whole ones, as many as fit at the package's smallest width; the oldest rest when there is no room. When the page is first drawn here the page's chosen terminal is whole and the others rest. Minimizing or closing the last whole one leaves the sentence of the case; nothing comes into view by itself. One that another page started rests.
- **Focus of terminals.** Only the chosen one gets the focus. A terminal that a command started in another page appears without taking the focus, as today.
- **Commands.** Same requests as the world's action points. The composer is not modal, stands beside the document and changes no terminal's size; one at a time.
- **Search.** `SearchForm` in the Knowledge window. A chosen result goes through `reveal.ts`; `finder.say` gets the plain words.
- **Changes.** The files and the question of `ReviewWindow` in the Knowledge window, the difference where documents stand. The number is read through `atRoot(true)` while the key that shows it is in view and the page is visible, at most once in 5 s, and by the existing other reasons.
- **Escape and focus.** The existing `useKeptFocus`, `firstControl` and `keepFocusInside`. The innermost question takes Escape first.
- **A failure while drawing** the tree shows a sentence in its place and leaves documents and terminals working, as the world's boundary does.

### 4.3 Accessibility

**The tree is a `treegrid`,** not a `tree`. The Sandbox case used `tree` with buttons inside its items; production does not repeat that.

| Evidence (2026-12-30) | `tree` with buttons in `treeitem` | `treegrid` with buttons in cells |
|---|---|---|
| ARIA | WAI-ARIA 1.2 lets a `tree` own `treeitem` and `group` only. For controls inside an item neither it nor the Authoring Practices' tree pattern gives a rule | A `treegrid` owns `row` and `rowgroup`. The Authoring Practices describe it for a hierarchy with interactive content: Tab goes to the next focusable element of the row, Right on an unfolded or childless row goes to its first cell |
| Chromium's accessibility tree | Exposed, with level, expanded and selected; a reason between items stands there as a foreign paragraph | `treegrid`, `row` with level, expanded and selected, `gridcell`, buttons with their names |
| WebKit's inspector | Tree and items are reported as `generic`, and the expanded state is missing | `treegrid`, `row` with level and expanded state, `gridcell`, buttons with their names |

- **Row:** `aria-level`, `aria-expanded` only where it can be unfolded, `aria-selected`, `aria-setsize`, `aria-posinset`, and a name in words from the world's list (`listOf`), so that the names of its buttons do not run into it. Two cells: the entry, and its actions when it has any.
- **Keys:** one tab stop; Up, Down, Home, End without wrapping; Right unfolds, then goes to the row's first action; Left goes back, folds, then goes to the parent; Enter and Space do what a press does; Tab goes through the row's actions and then leaves. Typing letters does nothing: no shortcut is added (A-8).
- **The menu:** `menu` with `menuitem`; a withheld one is `aria-disabled` and focusable, with its reason as description; Escape gives the focus back.
- **Reasons and notes** are descriptions of their rows, not extra children of the grid.
- **Other parts:** documents are tab lists with panels; borders are changed by the package's pad, which is labeled and works by single presses. Long lists draw only what is in view and still state position and size of the whole (NFR-4).
- **Not verified:** no screen reader was used, neither here nor in the Sandbox. A pass with VoiceOver is recorded as not done, unless the Product Owner makes one himself. It is never started on his computer by an agent.

### 4.4 What production must match

The approved case at 1440 by 900 and 1280 by 800, both themes. Colors are the document tokens (`document-*`), the terminal's `--ct-*` sets and the status tokens of `appearance/palette.ts`, set as custom properties on the root of the layout.

| Kind | Elements | In production |
|---|---|---|
| **Real** in the case | Window frame, title bar, body, move and resize pad; terminal head, state word, name and pencil, round keys, screen, ring; minimized terminal's classes; inline name; rows of conversations; Preview and Source; guidance, texts, exact commands | The same components |
| **Copied** in the case | Copy and Pin; markup of a minimized terminal; chips, Stop key, theme choices, pill buttons, fields, conflict and review rules, difference lines, closing question, Stop window, launcher | The originals: `DocumentControls`, `TerminalParts`, and Studio's own components and rules of `studio.css`. No copy |
| **Derived** in the case | Terminal frame without the cloud; several titles in one bar; one line for status, path, view and actions; tree and stage rows; held areas; "…", plus and the menu; Run as a quiet word; views and badge in the title bar; small pill buttons; "Open terminal"; tiling | New, in `./workbench` and `page/workbench/`, with the case's measures |
| **Mixed tones** | Ground (light: title bar 45 % and code background; dark: terminal background 70 % and frame shadow), hairline in a body (frame border 50 % and body), row under the pointer (title bar 45 % and body) | The same three, in one module, with asserted contrast |

Two differences from the case are intended: the tree's roles (4.3), and today's words where the case shortened them.

Type: system font for controls, the approved Preview style for documents, the terminal's own font. The theme change is immediate in this layout; the sun's one-second travel belongs to the world.

### 4.5 The switch

- **In Serious Mode:** at the right of the top line, beside the launcher, reading "World view", as in the approved case. **In the world:** a chip of its own in the first line, directly left of the theme pill, reading "Workbench view" (`mode/place.ts`). The other chips, the folders' path and everything else keep place and size at 1440 and 1280 px with a path of 33 and of 48 characters (FR-007, AC-007). Below 1024 px it stands at the right edge, 144 px from the top, under the dashed clouds and the satellite, at every width.
- **Why there:** last among the chips was tried first, at every width. With a path of 48 characters at 1280 px it cut the path by 37 px and moved two chips; at 800 px its line of its own pushed the folders' path onto the search kite; at 480 px it covered the satellite. In the present places nothing else moves and nothing loses a press, from 480 to 1440 px, in both engines. The orchestrating agent decided both on pictures (2026-12-30, under the Product Owner's delegation).
- **Accepted limit:** with a state of the connection longer than an ordinary one, such as "Disconnected. Trying to reconnect…", the chips can reach the switch at 1280 px. The path is then cut earlier by its existing "…" rule (`mode/givesWay.ts`), so that no second line comes, and the chips after it stand further left. Chips that needed two lines before still take two.
- The still picture of the case read "View: World" there; both sides now name where the press leads.
- `page/mode/controller.ts` holds the page's mode and sends `mode-set`. It never waits for an answer: the switch is immediate, also without a connection. An answer that it was not remembered, or none because the connection is lost, shows one sentence in the presentation that is then in view, politely and once.
- `shared/mode.ts`: the two words, their public names, the default `world`.
- `server/mode/`: `messages.ts` (strict reading of the message and its answer) and `service.ts` (the current mode, a choice). A message is accepted only from a connection that proved the capability and counts against the existing message rate, as the theme's is.
- The server puts the current mode into each served page as one literal on the page's root container, as it does for the theme, so the first picture is right (FR-008). The page's root renders that layout only. The theme's literal stays untouched, and the server does not start without both tokens in the page.
- **Before 5.1 is implemented** the service keeps the word in memory. The file is added behind the same two calls.

## 5. Data, Persistence, API

### 5.1 Remembering the mode

**The wording in `AGENTS.md` section 6 ("Studio's per-user theme and presentation settings") was approved by the Product Owner on 2026-12-31 («Да, на оба»).** Nothing below was implemented before.

- **One mechanism, two files.** `server/theme/file.ts` becomes the shared `server/settings/word-file.ts`: reading and writing one recognized word in one file of the per-user data folder. File name, key and recognition are its parameters. `theme/file.ts` and the new `mode/file.ts` are a few lines each. Behavior of the theme does not change: `theme-file.test.ts` and `theme-channel.test.ts` pass without a changed assertion.
- **The file:** `mode.json` beside `theme.json`, exactly `{"mode":"workbench"}` or `{"mode":"world"}`, at most 1 KiB when read, mode 0600; the folder is made alone, 0700, when it is missing. Everything the shared module already guarantees holds: own regular file only, no link followed, no overwriting or removing of what is not recognized, a draft published by link or rename.
- **When it is read:** for each page that is served. So a new start, a reload and a page of another Studio get the last choice. **When it is written:** on `mode-set` only.
- **When it cannot be written:** the running Studio keeps the choice in memory and uses it for its pages until a choice is saved or it stops. The answer says that it was not remembered.
- **Two Studios.** As for the theme, the last writer counts and each Studio reads the file afresh. **Unlike the theme, open pages do not follow:** the theme's look at the file every two seconds is not taken over, because it would rearrange a page in the middle of work (FR-008, FR-060). No polling is added.
- **Words outside the page.** `rdd studio --help` says that apart from the theme and a launcher nothing is recorded outside the project; the sentence gains the choice of view, and its test with it.
- **Tests** never touch the user's folder: `settingsFolder` for a start in the test's own process and an own `HOME` for the command, both already enforced by `settings-isolation.test.ts`. The browser suite's Studio gets a folder of its own as `tests/browser/src/theme.ts` does.

### 5.2 Channel and distribution

- **Synchronization, database:** none.
- **Channel:** `{"type":"mode-set","id","mode"}` from the page, `{"type":"mode-result","id","remembered"}` back to it alone. No HTTP route, no news to other pages. Anything else closes the connection like any malformed message.
- **Distribution:** new built modules `server/mode/service.js`, `server/mode/messages.js`, `shared/mode.js`, and with 5.1 `server/mode/file.js` and `server/settings/word-file.js`, entered in `tools/distribution/contract/inventory.json`. The page stays one script and one stylesheet. Its size before and after is recorded.

## 6. Cross-Cutting Requirements

| Obligation | How it is met |
|---|---|
| Shared Core, one logic (FR-002) | Rules only in `world/`; a guard forbids their names in `page/workbench/` |
| Methodology authority | Guidance is the existing one, graphical only |
| Filesystem truth | `states.ts` has no default; tests feed every reason class |
| Project isolation, Git exception, theme exception | Unchanged. Git's reasons keep one owner, the tree controller |
| **New exception: the per-user view setting** | Its wording was approved on 2026-12-31. 5.1 does only what the theme's exception allows for its file, through the same module and guard |
| Sandbox isolation | The prototype stays in `apps/sandbox/`; production imports nothing from it |
| Distribution integrity, presentation deliverables | `./workbench` is internal, draws nothing and has no machine capability |
| Data and classifications | One word, the user's choice of view, on the user's computer. The project defines no classification |
| PM-1 | The existing definition is applied to newly implemented functionality: Serious Mode is **Available**. No term, definition or restriction is changed; the orchestrating agent tells the Product Owner before Reconcile. The pages keep the distinction between the development state and a released product. The page that names what Studio keeps outside a project (`studio`) is added to the list, with `reference/cli` for the help text. Pages of the specification's list; each page changed or checked, then verified with `verify-page`; validator at the gate of the slice that changes them; repeated at Reconcile |
| PM-2 | Not applicable: no presentation release |
| PM-3 | Entry at Reconcile |
| Database, synchronization, mobile | Not applicable |

**Guards that change,** each in the slice that needs it and nowhere else: the list of the presentation package's exports; the guard that looks for the world's import only in `WorldLayout.tsx` stays; `CONTRACTS.md` lists for the one new optional prop; the package inventory. With 5.1, `theme-guards.test.ts` changes its subject: what it pins of the theme's file module it pins of the shared one, and it names both files; no permission is widened. New guards: `page/workbench/` holds no rule, protocol message, storage, clipboard, field or world drawing, and draws no copy of a title bar control, terminal head or ring.

**Fundamental at Reconcile:** `product/studio.md`, `product/visual-world.md`, `technical/studio.md`, `technical/visual-world.md`, `testing/test-infrastructure.md`, and with 5.1 every sentence that names what Studio keeps outside the project (`product/studio.md`, `product/distribution.md`, `technical/studio.md`, `technical/workspace-architecture.md`: found by search, not by memory). A new `product/workbench.md` is likely clearer than doubling two long files.

## 7. Delivery Boundaries

Order and limits for `/rdd-tasks`, not its slices.

1. **Shared base** (section 3) with the world unchanged. First check: terminals that move (3.4).
2. **Switch, frame, navigation, states, status.**
3. **Documents.**
4. **Terminals.**
5. **Commands, Story actions, composer, sessions.**
6. **Search, changes, launcher, Stop, theme.**
7. **Small windows, keyboard, contrast, parity check.**
8. **Remembering the mode** (5.1), a delivery of its own that can wait for the wording.
9. **Documentation.**

- **One ordinary Story** (A-4). Nothing is committed, published or installed before it is complete, and the Product Owner's installed Studio is another copy (3.1.1), so no hidden switch or build constant is needed.
- **If the wording is not approved when 1 to 7 are done,** 8 and the sentences of 9 that speak of it stay open, and the orchestrating agent decides how to go on. The Story is then not complete.
- **Story v3.2/001** is suspended after slice 3 and is not touched. What it needs from here is the place in the shared head (3.7).

## 8. Verification

### 8.1 Scenarios

All run in Chromium and WebKit (`tests/browser`) against a real Studio on a synthetic project, with the fixture agent.

### SC-001: A developer reads and edits in Serious Mode [Happy Path]
- **Target Surface:** Studio page, Serious Mode, 1440 by 900
- **Precondition:** Version `v1` `In Development`; Story 001 with Specify `Completed` and Plan `Awaiting Approval`; two open Issues, no Release Blocker; Studio just opened in the world.
- **Steps:**
  1. Switch by keyboard.
  2. Go to Story 001 by keyboard and open its specification.
  3. Keep it open and open the plan beside it.
  4. Open a terminal.
  5. Edit the plan in Source and wait.
- **Expected Result (Pass/Fail Oracle):** Ongoing stands first and unfolded, Fundamental below it. The six recorded stages, "2 open" and "none open" are readable in the tree. Both documents and the terminal are visible without overlap, the terminal has at least 80 columns. The plan's status goes to Saved and the file on disk holds exactly the edit. No scene drawing is in the page.

### SC-002: A command from Story actions to its terminal [Happy Path]
- **Target Surface:** Studio page, Serious Mode, 1280 by 800
- **Precondition:** As SC-001; two offered agents (fixtures); one ended conversation; one open terminal.
- **Steps:**
  1. By keyboard, unfold Story 001 and go to its Plan row.
  2. Press Run there, choose an agent and add a sentence.
  3. Press Enter in the text, then Send.
  4. Open Agent sessions and rename the ended conversation.
- **Expected Result (Pass/Fail Oracle):** The shown command equals the arguments the fixture agent receives. Enter sent nothing. The first terminal's size did not change while the composer was open. One new terminal appears, names the command and the Story, and has the focus. The new session name is listed.

### SC-003: Switching in the middle of work [Edge Case]
- **Target Surface:** Studio page, both presentations, 1440 by 900
- **Precondition:** Two documents, one with unsaved text and saving made impossible; a terminal whose program hides the cursor, reports the mouse and prints a counter; a moved window in the world; an unsent command with agent, model and text.
- **Steps:**
  1. Switch to Serious Mode and type into the terminal.
  2. Undo once in the document.
  3. Switch back.
  4. Send the command and switch while the letter is flying.
- **Expected Result (Pass/Fail Oracle):** Text, drafts, documents, scrollback and window place are as before. The counter has no gap, the program's process identifier is the same, and no second attachment was requested. Undo reverts one edit. No save, close or discard was sent. The started terminal appears in Serious Mode and has the focus.

### SC-004: Unknown is never zero, released is read-only [Edge Case]
- **Target Surface:** Studio page, Serious Mode, 1280 by 800
- **Precondition:** A project with an unreadable Issues registry, a Story hub with one malformed stage, a folder without read permission, a Superstory with a paused part, and `v1` `In Development` with an open editor on one of its documents.
- **Steps:**
  1. Visit each of these.
  2. Type into the document, then record `v1` as `Released` on disk.
  3. Try to save and look for the release action.
- **Expected Result (Pass/Fail Oracle):** Each shows that it is not known, with its reason; no "0", "empty", "none open" or completed mark stands there. One sentence says that `v1` is recorded Released. The document is read-only, the typed text is held and offered for discarding, the file has not changed, and the missing action gives its reason.

### SC-005: Lost connection, reload and conflict [Offline]
- **Target Surface:** Studio page, Serious Mode, 1280 by 800
- **Precondition:** One edited document, one running terminal, one unsent command; the user's data folder is one of the test's own.
- **Steps:**
  1. Interrupt the channel, change the document on disk, press Send.
  2. Let it reconnect.
  3. Resolve the conflict with Keep my version.
  4. Reload.
  5. Stop Studio, start it again for the same project, then one for another project.
- **Expected Result (Pass/Fail Oracle):** While offline the state is marked as possibly out of date, the terminal says Reconnecting, and nothing is sent. After reconnection the conflict shows both texts and nothing was overwritten before the choice. After the reload Serious Mode is there again with the document and the running terminal. Both new starts open in Serious Mode, and no scene drawing was in either page at any moment. The data folder holds the one word and nothing else new.

### SC-006: Refusals and small window [Guard]
- **Target Surface:** Studio page, Serious Mode, 800 by 600, reduced motion
- **Precondition:** One terminal with a running program; no version `In Development` but one `Released`; Skill of one command missing for the only agent.
- **Steps:**
  1. By keyboard alone, open the actions of the released version, and press Run at the stage whose Skill is missing.
  2. Close the terminal and cancel; open Stop Studio and press Enter.
  3. Reach navigation, document, terminal, search and changes one after the other.
- **Expected Result (Pass/Fail Oracle):** Both stay visible, start nothing and give the same reasons as the world. The program still runs and Studio still serves. Every part is reached without horizontal scrolling, the focus is always visible, and nothing moves.

### 8.2 Other checks

| ID | Kind | What it proves |
|---|---|---|
| VC-01 | Existing suites, assertions unchanged | The world is unchanged: world, windows, commands, page and browser suites, BC-01 and contrast; only the new chip is added |
| VC-02 | Unit, `outline`, `states` | For generated projects with every kind, state and reason, rows equal the world's entries' list; stage rows and other files equal the folder; no state without a source; every command on its row with its reason |
| VC-03 | Unit, `reveal`, `words`, `released` | Every destination and sentence; no forbidden word; a release is said once |
| VC-04 | Unit, `arrangement` | For generated sizes and borders: no gap, no overlap, limits kept, a shared border changes both neighbors, exchange, which terminals are whole, small windows; kept selection when entries go |
| VC-05 | Unit, emulators | Adopt, park, close, no size while parked, one registration for each terminal |
| VC-06 | Unit and channel, mode | Message accepted and refused; served literal for each state; a choice changes no other open page; no browser storage. With 5.1: each case of AC-051 against files in a temporary folder; two instances; the theme's file untouched and its tests unchanged; the isolation guard covers the new starts |
| VC-07 | Component | Each part in each state of its model, with names, roles and refusals; composer calls `sent()` once |
| VC-08 | Component, parity register | A typed table of P-01 to P-48 with the control or text for each in **both** layouts; a missing entry or control fails |
| VC-09 | Guard | Section 6 |
| VC-10 | Contrast | Every pair in both themes |
| VC-11 | Browser | Shared borders by keyboard, by single presses and by dragging; held rows and focus; 200 % zoom; focus return; an image dropped with the terminal's size unchanged |
| VC-12 | Existing timing tests, and a measurement | Terminal echo within its bound; drawing 1,000 rows, figures recorded |
| VC-13 | Documentation validator, impact check, inventory checks | AC-045 and the package's file list |
| VC-14 | Product Owner, by hand | He tries the result before Reconcile |
| VC-15 | Browser | Roles, levels, names and descriptions of the tree in Chromium's accessibility tree and by role queries in both engines. VoiceOver: recorded as not done |
| VC-16 | Browser | Computed styles of the parts that AC-010 names are equal in both presentations and both themes; pictures of the case and of production side by side at 1440 by 900 and 1280 by 800, looked at and kept outside the repository |

The discard of changes with a real repository is a complex infrastructure test and exists (`working-tree-real.test.ts`). Its code is not changed; the new layout is covered by VC-07.

### 8.3 Coverage

| Requirements | Criteria | Verified by |
|---|---|---|
| FR-001, FR-002, FR-053 | AC-001, AC-002 | VC-08, VC-09 |
| FR-003 to FR-006, FR-008 | AC-003 to AC-006, AC-008 | SC-003, SC-005, VC-04 to VC-06 |
| FR-007 | AC-007 | VC-01 |
| FR-009 to FR-012 | AC-009 to AC-011 | SC-001, VC-03, VC-09, VC-10, VC-16 |
| FR-013 to FR-018 | AC-012 to AC-016 | SC-001, SC-004, VC-02 |
| FR-019 to FR-021 | AC-017 to AC-019 | SC-004, VC-02 to VC-04, VC-07 |
| FR-022 to FR-027 | AC-020 to AC-025 | SC-001, SC-003 to SC-005, VC-01, VC-07 |
| FR-028 to FR-035 | AC-026 to AC-033 | SC-001 to SC-003, SC-006, VC-05, VC-07, VC-11 |
| FR-036 to FR-039 | AC-034 to AC-036 | SC-002, SC-003, SC-005, SC-006, VC-07 |
| FR-040 to FR-046 | AC-037 to AC-041 | SC-002, SC-004 to SC-006, VC-07 |
| FR-047 to FR-051 | AC-042 to AC-044 | SC-001, SC-006, VC-04, VC-07, VC-10, VC-11, VC-15 |
| FR-052 | AC-045 | VC-13 |
| FR-054 to FR-058 | AC-046 to AC-050 | SC-001, SC-002, SC-004, SC-006, VC-02, VC-04, VC-07, VC-11, VC-15 |
| FR-059, FR-060 | AC-051 | SC-005, VC-06 |
| NFR-1, NFR-2, NFR-5 | — | VC-06, VC-09 |
| NFR-3, NFR-4 | — | VC-02, VC-12 |

### 8.4 When each runs

At a slice: typecheck and lint of what changed, its tests by file, and the scenarios it unlocks, named one by one. Delivery 1 also needs the world's page and browser tests that exercise the moved code. `/rdd-tasks` names them by file and cuts delivery 1 so that no slice comes near ten minutes. Full Tests once, after the last slice. Commit and push gates are separate.

## 9. Sandbox

**Done and approved by the Product Owner on 2026-12-30, as shown.** Case `apps/sandbox/src/experiments/v3.2/002-serious-mode/`, route `#/v3.2/002-serious-mode`, [notes](./02b-sandbox-notes.md). This plan first named three directions, a colors switch and an overview screen. The Product Owner discarded all three designs and the overview; one design remains and section 4 follows it. No further Sandbox round is needed: nothing in this revision changes what he saw, except the two differences named in 4.4.

## 10. Risks

| Risk | Mitigation |
|---|---|
| Moving rules out of `CityWorld`, `WorldLayout` and `PaperComposer` changes the world | Delivery 1 alone, no visible change, existing assertions unchanged, BC-01 |
| Moving a live emulator fails with a real agent's screen, a selection or in Safari | First check of the first slice; stated fallback goes to the Product Owner |
| A started terminal never appears after a switch in flight | `sent()` on mount and on `started`; SC-003 |
| The two presentations drift apart | Shared props, parity register, OQ-4 |
| "Unknown" becomes a missing badge in a dense list | `states.ts` without default, SC-004 |
| Several terminals in view fight for focus and size | One chosen terminal; no size while parked; VC-05 |
| The size of the work: 60 requirements and 48 capabilities in one Story | Thin slices, shared pieces first; a stable state after each slice |
| Taking head, keys and ring out of `Cloud.tsx` changes the cloud | Same markup and classes; the world's porthole, windows and contrast tests unchanged; VC-16 |
| One chip more pushes the world's path chips down | Not accepted at 1280 px and more with states of ordinary length (FR-007): the switch stands left of the theme pill, and a recorded test holds both widths and both path lengths in both engines. With a longer state the path is cut earlier and the chips after it stand further left: accepted (2026-12-30). Below 1024 px the switch stands apart and moves nothing |
| `treegrid` is announced as a table by some screen readers | Names and levels say the hierarchy; VC-15; the roles stand in one module and can be changed there |
| A held row covers a focused one | The list keeps their height free when it scrolls to a row; VC-11 |
| Sharing the theme's file mechanism changes the theme | Its behavior tests stay word for word; the guard moves with the code; its own delivery |
| The constitutional wording is refused or changed | Only 5.1 depends on it; the service works in memory until then |
| Story 001 changes the same modules | It is suspended; the head's place for its bar is ready |
| Two layouts grow the page (about 1.7 MB of script in the local build of 2026-12-22) | Local server, one script; size recorded, no second file |

**Open for this plan:** nothing; the constitutional wording for 5.1 was approved on 2026-12-31. Still the Product Owner's later, and not needed now: the question on the first start, an obligation for both modes (Product Methodology), and a mark for what waits in a folded version.

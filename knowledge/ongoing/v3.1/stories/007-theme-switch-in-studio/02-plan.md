# 007-theme-switch-in-studio — Technical Plan

**Approved by the Product Owner on 2026-12-23.** Revised after the approved Sandbox; the revision was approved by the Product Owner on the same day.

Plan for the approved [specification](./01-spec.md). Read from the code on 2026-12-23, with Story 005's uncommitted changes in the working tree. Places marked "after 005" are read again before Implement starts.

## 1. Overview

Three parts, all in Studio:

1. **The light.** The page keeps one choice (`light`, `dark`, `auto`) and turns it, with the user's clock, into one light: where the sun stands and which season it is. City, chips, windows and terminals all follow that light.
2. **The memory.** The server keeps the choice in one small file per user, sends it to every connected page and looks at the file every two seconds while a page is connected. This is how pages of other projects follow.
3. **The first picture.** A very small script, loaded before anything is drawn, sets the theme from the remembered choice and the browser's clock.

**No change in `packages/presentation`.** `World` already accepts a given light (`time={{ environment }}`, with the sun's hour), and `environmentAt` already answers for a given hour. Its contracts, recorded sizes and other users stay as they are (NFR-5).

**Surface:** User-Facing Feature / Multi-Step Flow. Six browser scenarios, plus unit, component, integration and guard tests.

**Show-Runners:** none are configured in this repository, so no brief and no review apply.

## 2. The light (page)

New folder `apps/studio/src/page/theme/`.

| Module | Content |
|---|---|
| `light.ts` | Pure. `lightAt(choice, now)` and `between(from, to, t)` |
| `useLight.ts` | The moment of change, through the foundation's `useAnimator` |
| `controller.ts` | The choice of this page: remembered or only here, requests on the way, the sentence of FR-020 |
| `protocol.ts` | Encoding and strict decoding of the messages |
| `ThemePill.tsx`, `words.ts` | The pill and its fixed words |
| `root.ts` | The root element's theme (today's `documents/theme.ts`, without `system`) |

### 2.1 Where the sun stands

- `auto`: `environmentAt(now)`, unchanged.
- `light` and `dark`: `environmentAt(now, { rise, set, hour })` with the sunrise and sunset of that date and the hour 12 or 0. By the existing rule the sun, or the moon, is then at its highest point. The season still comes from `now`.

No rule of the city is written a second time. A test proves that for `auto` the drawing equals the one of today, for many instants of a year (AC-001).

### 2.2 The change

- `useLight` moves the hour from where it is to the new place, on the 24-hour circle, by the shorter way; between midday and midnight, where both ways are equal, forward. Length: about 1,000 ms, final value and curve from the Sandbox.
- A new choice during the change starts from the current hour (FR-015).
- Daylight passes one half on the way. In that same step the page's theme changes for everything at once: root attribute, windows, chips, terminals, launcher (FR-005).
- With reduced motion the animator gives the final state in one step. The same is done when the page is hidden, because browsers draw no frames there.
- A normal minute of the clock in `auto` moves the sun as today, without this movement.
- **Only the city is drawn again for each frame.** The moving light lives in a small component around `World` and `OpenCountry`. `WorldLayout`, documents and terminals are drawn again once, when the theme flips. The Story board uses the final light.

### 2.3 Wiring (after 005)

- `App.tsx`: the choice comes from the new controller, and the theme from the light instead of directly from the clock.
- `WorldLayout.tsx`: receives light and theme as properties and no longer derives them; it places the pill.
- `documents/theme.ts`, the theme parts of `documents/controller.ts`, `documents/windows.ts` and `documents/protocol.ts`, and the `system` blocks of `studio.css` are removed.

## 3. The pill

- **Form.** A chip in the style of the connection chip: the word "Theme" and a button like the Stop key, with the current word. Exact drawing, icons, open form and narrow form come from the Sandbox.
- **Structure.** The button has `aria-expanded` and `aria-controls`; its name consists of the two visible words, for example "Theme Dark". The open part is a group named "Theme" with three native buttons, "Lights up", "Go dark" and "Follow the sun", with `aria-pressed` and a visible mark on the current one. The three stay reachable with Tab.
- **Folding.** Choice, Escape, a press outside, focus leaving. While open, Escape is caught before all others, so nothing else reacts, also when the focus is not in the pill (WebKit does not focus a pressed button). While folded, the pill listens to nothing.
- **Focus.** After a choice or Escape it returns to the pill's button. Folding by a press outside leaves the focus where the user put it.
- **Place.** Computed from the launcher's real width (`objectLayout`), so that it is right for every name and state. Without a launcher the pill stands at the right edge.
- **Layers.** Folded, the pill lies above the city and under the windows, like Studio's other pills. While it is open or shows its sentence, it lies above the document windows too, and still below Studio's modal questions. Windows and terminal clouds keep their order.
- **Sentence of FR-020.** Shown at the pill and announced once (`role="status"`). It leaves after 8 seconds and stays readable in the open pill until a later choice is remembered.

**Narrow windows need a change of an existing rule.** Below 900 px the identity and connection chips may use the full width today, so they can reach under the launcher and would reach the pill. Room must be kept for both. How this looks is decided in the Sandbox.

## 4. The memory (server)

New folder `apps/studio/src/server/theme/`.

### 4.1 The file

- **Place:** `theme.json` in the folder that holds `launchers/` (macOS `~/Library/Application Support/RDD Toolkit`, Linux `${XDG_DATA_HOME:-~/.local/share}/rdd-toolkit`). `launcher/locations.ts` stays the only module that knows these places and gets a function for the folder.
- **Content:** exactly `{"theme":"dark"}` and a line feed. File `0600`, folder `0700`.
- **Recognized as Studio's own** only if it is a regular file of this user, not a link, at most 1 KiB, valid UTF-8 and JSON, with the single key `theme` and one of the three words. Everything else means Auto and is never changed (FR-021).

### 4.2 Reading and writing (`file.ts`, the only module that touches the file)

- **Read:** opened without following a link. The folder itself must be a real folder of this user.
- **Write:**
  1. Check the folder. If it is missing, make exactly this one folder.
  2. Look at the file: missing, own, or not recognized. Not recognized: stop, not remembered.
  3. Write a draft with a random name beside it.
  4. Missing: publish the draft with a link operation, which never overwrites. Own: check again that it is still the same file, then rename the draft over it.
  5. Remove the draft in every case.
- **What remains open:** between the last check and the rename another program could still put a different file there. After a crash one draft of a few bytes can stay; it holds the theme word only. Both are written into Fundamental, as for document saves.

### 4.3 Service and messages

- `service.ts` holds no truth of its own: it reads the file for the first picture, for a new connection and every 2 s while at least one page is connected. A changed value is sent to all pages. A write is followed by a send at once, so pages of the same project follow immediately. Writes run one after another.
- A deleted file therefore turns open pages to Auto within seconds. The specification allows this ("at the latest").

| Message | Direction | Rule |
|---|---|---|
| `theme-state {theme}` | to every connected page | on connection and on change |
| `theme-set {id, theme}` | from the page | **only after the terminal capability is proved**, with exact keys, the existing size limit and rate, otherwise refused like every other message (AC-019) |
| `theme-result {id, remembered}` | to the page that asked | without a reason or a path |

### 4.4 The page's side

- A choice is shown at once. While its answer is on the way, `theme-state` is ignored; after "remembered" the page follows the server again.
- "Not remembered", no connection, or no capability: the choice stays in this page only, with the sentence. Later messages do not replace it; the next remembered choice ends it.

### 4.5 What is removed

- `Settings`, `settings-theme` and `settings-result` in the document protocol, `system` in `shared/theme.ts`.
- Core's `LOCAL_SETTINGS_PATH` and its place in the document access. Studio then has no way left to write `.rdd/local.json`. The four commands do not use the constant; their existing tests with such a file stay.

## 5. The first picture

**Today:** the server writes one word into the page, and for `system` the operating system decides until the page's program runs.

**New:**

- The page's root carries one literal, `data-theme-choice="auto"`, which the server replaces with the remembered word at each request. As today, Studio does not start if the literal is not there exactly once.
- A small script `assets/first-paint.js` in the page's head, before the stylesheet, sets `data-theme` (`light` or `dark`) and the `color-scheme` information of the page. For `auto` it uses `environmentAt` and the browser's clock.
- It is generated at build time from the one `environmentAt`. That function was written to run on its own for exactly this use.
- `prefers-color-scheme` disappears from Studio's own styles and code (FR-023).

**Why a script and not the server:** the server's build may not depend on the presentation package, the rule must not exist twice, and only the browser knows the clock of the page. The security policy stays unchanged, since the script is a file of Studio's own and not inline code.

**Consequence:** the page has three files beside its HTML text instead of two. The build test, the package's inventory and the product documents that say "two assets" change with it.

## 6. Data and cross-cutting obligations

- **Data:** one preference word per user. Project-defined classification: none. No project file, database or migration.
- **Constitution.** The approved text goes into `AGENTS.md` §6 as the very first step (FR-024). *Project isolation*: only `file.ts` writes, held by a guard. *Local-first*, *Shared Core* and *Agent independence* are not affected.
- **PM-1.** Impact check at every slice that changes a declared source, and again after Reconcile has changed Fundamental. Pages known to change: `studio`, `studio/visual-world`, `reference/platforms`. To check: `reference/cli`, `reference/project-structure` and what the tool names. The section identifier `appearance` stays.
- **PM-2:** no work.
- **Product texts:** the help of `rdd studio` ("nothing is recorded outside the project"), the disclosure `studio-documents`, `PLATFORMS.md`, and the package's inventory.
- **Fundamental at Reconcile:** product and technical `studio.md` and `visual-world.md`, `distribution.md`, `cli.md`, `workspace-architecture.md`, `test-infrastructure.md`. The capability is named there with its file, how it is read and written, and its guards, as the constitution's exception requires.

## 7. Verification

### 7.1 Tests must never touch the developer's own setting

Studio will read a file of the real user at every start. Every test that starts Studio therefore gets a folder of its own: a new test hook for tests that run Studio in their process, and the existing own `HOME` for tests that run the command. A guard test fails when a test start has no folder of its own. **This comes before any code that writes.**

### 7.2 Tests by layer

| ID | Layer | What it proves |
|---|---|---|
| T-1 | Unit, page | `lightAt`: Auto equal to today over a year; Light and Dark at 09:00, 13:00, 18:00, 02:00; seasons and the days between them |
| T-2 | Unit, page | `between` and `useLight` with a fake scheduler: way, length, new choice on the way, reduced motion, hidden page, nothing scheduled at rest |
| T-3 | Unit, page | The page's choice: quick choices, own answer against others' news, not remembered, no connection, end of the local choice |
| T-4 | Component | The pill: words, names, states, marks, folding, sentence; places for shortest and longest name, all launcher states and no launcher |
| T-5 | Unit, page | Contrast of the pill in both themes and all seasons; no `system` and no `prefers-color-scheme` left |
| T-6 | Integration, server | The file: every accepted and refused case of FR-021, byte for byte; permissions; missing folder; two writers; no write without a choice |
| T-7 | Integration, server | Messages: refused without the capability, bad shapes, rate; news to all pages; second instance follows; first picture's word at each request; damaged file never prevents the start |
| T-8 | Guards | Only `file.ts` writes; built page has exactly its three files, no inline code, no other address |
| T-9 | Process, `apps/cli` | The real command: choice, stop, other project, same choice; both projects unchanged; `.rdd/local.json` with `dark` ignored and unchanged; the four commands as before |
| T-10 | Existing | Presentation contracts, appearance and sizes unchanged; Documentation validator; disclosure and inventory checks |

Tests that state the old behavior (`documents-settings`, parts of `documents-bounds`, `theme`, `attach-render`, `page-build`, `world-layout`, `studio-document-scenarios`, `documents-integrity`, and the check `documents-theme-remembered` of `tools/distribution`) are changed or removed only where this specification changes that behavior.

### 7.3 Browser scenarios

In `tests/browser`, Chromium and WebKit, with synthetic projects and a settings folder of their own.

### SC-001: Dark once, dark everywhere [Happy Path]
- **Target Surface:** Studio's page, two projects
- **Precondition:** No settings file. Clock at 13:00 on 21 June. Project A with one document in Preview, one in Source and a running terminal.
- **Steps:**
  1. Open project A.
  2. Press the pill's button, then "Go dark".
  3. Stop Studio. Open project B in a new browser profile.
- **Expected Result (Pass/Fail Oracle):** At step 1 the pill reads "Auto" and the page is light. After step 2 it reads "Dark"; root, both documents, terminal, chips and launcher have dark values, no reload took place, and the file is exactly `{"theme":"dark"}`. At step 3 project B is dark and its pill reads "Dark". Neither project has a new or changed file because of the choice.

### SC-002: The change never disturbs the work [Edge Case]
- **Target Surface:** Studio's page, reduced motion off, then on
- **Precondition:** Light chosen. A terminal that echoes its input; a document in Source with unsaved text, a selection and a scroll position.
- **Steps:**
  1. Choose "Go dark" and type 40 characters into the terminal during the change.
  2. Choose "Lights up" and, before the change ends, "Go dark".
  3. Turn reduced motion on and choose "Lights up".
- **Expected Result (Pass/Fail Oracle):** All 40 characters arrive in order. Text, selection, scroll position and window places are unchanged. The sun or moon is seen at places between, and the change ends within 1.5 s. Step 2 ends in Dark. In step 3 the first picture after the choice is the final one.

### SC-003: Open pages follow [Offline / Cross-Cutting]
- **Target Surface:** Two running Studios, three pages
- **Precondition:** Two pages of project A and one of project B are open in Auto. One of A's pages has lost its connection.
- **Steps:**
  1. Choose "Go dark" in A's connected page.
  2. Choose "Lights up" in the page without a connection.
  3. Restore its connection. Choose "Follow the sun" in B.
- **Expected Result (Pass/Fail Oracle):** After step 1, B is dark within 5 s without a reload and its pill reads "Dark". After step 2 only that page is light and shows the sentence. After step 3, A's connected page reads "Auto" within 5 s, and the page of step 2 keeps Light.

### SC-004: A choice that cannot be remembered [Guard]
- **Target Surface:** Studio's page
- **Precondition:** In turn: a damaged file, an unknown word, a file over the limit, a link in its place, a folder that cannot be written.
- **Steps:**
  1. Start Studio and open the page.
  2. Choose "Go dark".
  3. Reload the page.
- **Expected Result (Pass/Fail Oracle):** Studio starts, and the pill reads "Auto". After step 2 the page is dark and shows the sentence. After step 3 it is in Auto. What was there is byte for byte unchanged, and nothing was added beside it.

### SC-005: The pill's place and the keyboard [Edge Case]
- **Target Surface:** Studio's page at 1440, 900 and 480 px
- **Precondition:** Shortest and longest project name; each state of the launcher, and none; a release satellite in the sky.
- **Steps:**
  1. Measure the pill, folded and open, against the launcher, chips, breadcrumbs, satellite and kite.
  2. With the keyboard alone: reach the pill, open it, choose each of the three.
  3. Open it, press Escape; open it, leave with Tab; open it, press outside.
- **Expected Result (Pass/Fail Oracle):** Nothing named in FR-010 overlaps, and each control takes a press at its middle. After each choice and after Escape the focus is on the pill's button. Step 3 changes no theme and closes nothing else.

### SC-006: The first picture is right [Happy Path]
- **Target Surface:** The page before its program runs
- **Precondition:** Each choice, at 13:00 and 02:00, with the system set to light and to dark; the page's main script is held back.
- **Steps:**
  1. Open the page and read the root's theme, background and color scheme.
  2. Release the script and let the page finish.
- **Expected Result (Pass/Fail Oracle):** At step 1 all values already belong to the expected theme, whatever the system says. At step 2 the theme never changes.

### 7.4 Which check covers what

| Criteria | Requirements | Checks |
|---|---|---|
| AC-001 to AC-003 | FR-001 to FR-004 | T-1, SC-001 |
| AC-004 | FR-005 | SC-001, T-2 |
| AC-005 | FR-006, FR-007 | T-4, comparison with the Sandbox by the Product Owner |
| AC-006, AC-008 | FR-008, FR-009, FR-012 | T-4, SC-005 |
| AC-007 | FR-010, FR-011 | T-4, SC-005 |
| AC-009, AC-010 | FR-013 to FR-015 | T-2, SC-002 |
| AC-011, AC-012 | FR-016, FR-017 | SC-001, T-6, T-9 |
| AC-013 | FR-018, FR-023 | SC-006, T-5 |
| AC-014 | FR-019 | SC-003, T-7 |
| AC-015 | FR-020, FR-021 | SC-004, T-3, T-6, T-7 |
| AC-016 | FR-022 | T-9 |
| AC-017 | FR-024 | The text is in `AGENTS.md` before the slice that writes the file starts |
| AC-018 | FR-025 | T-10, and a search for the old statements |
| AC-019 | NFR-1 | T-7 |
| AC-020 | NFR-3, NFR-4 | T-2, T-5 |
| AC-021 | NFR-5 | T-10 |
| AC-022 | NFR-6 | T-6, T-7 and T-9 also in the Linux container |

### 7.5 When what runs

- **Each slice:** typecheck and lint of the affected workspaces, then only the tests above that the slice changes. No whole suite.
- **Linux run** (`npm run test:linux`): only this Story's files of `apps/studio` and `apps/cli`, at the slice that finishes the memory. It is a complex infrastructure test that this change affects. Its duration is not known; an estimate is given in Tasks, and above ten minutes for the slice you are asked first.
- **`tools/distribution`:** the installed check that replaces `documents-theme-remembered` is also a complex test and belongs to the slice that changes the package's contents.
- **Full Tests** (`npm test -- --ordinary`): once after the last slice.
- **Commit, push and release checks** are separate. No entry is added to the list of complex tests.
- **Not covered automatically:** Safari and Chrome themselves, assistive technology, real agents and how the movement feels.

## 8. Sandbox (required)

One case, `apps/sandbox/src/experiments/v3.1/007-theme-switch-in-studio/`, on the existing foundation, mock data only. It touches nothing of Story 005 and can be made now.

To decide there:

1. The pill folded and open, in both themes, and its three icons.
2. Its place beside a short, a long and no project name.
3. The narrow form at 900 and 480 px, with the room that the chips give up.
4. The way of the sun and moon, the exact length and curve, and whether a short way, such as 14:00 to midday, takes less time.
5. Reduced motion.
6. Where the sentence of FR-020 stands.

If a decision changes this plan, the plan is revised and approved again before Tasks.

## 9. Order and risks

Suggested order for `/rdd-tasks`, each usable on its own. Implement starts only after Story 005 is closed.

1. **Constitution, test isolation and the first picture:** the approved text, a folder of its own for every test start, the first picture right in Auto.
2. **The pill and the light:** all three choices work in one page, with the movement, not yet remembered.
3. **The memory:** the file, other pages, the failures, the old setting removed.
4. **Texts:** help, disclosures, package inventory, public Documentation.

Between slices 2 and 3 the sentence of FR-020 would be shown after every choice. This state is not released.

| Risk | Mitigation |
|---|---|
| R-1. A frame of the city takes too long, and the change is not smooth | Only the city is redrawn. The Sandbox tried the change only on a small mock city, so its smoothness on a large project is checked during Implement, in the slice that builds the movement. The season's crossfade already works this way |
| R-2. A test run changes the developer's own setting | 7.1, first slice |
| R-3. Little room at 480 px: launcher, pill, satellite and chips | Decided in the Sandbox and measured in SC-005 |
| R-4. Story 005 still changes the same files | Start after its closure; sections marked "after 005" are read again |
| R-5. `Q-022`: the kite covers objects in small windows | Not solved here; SC-005 checks only that the pill leaves it usable |
| R-6. A colored program in a terminal keeps its own colors | Accepted in the specification |

## 10. Decision for the Product Owner

**Decided on 2026-12-23: the approved text is kept, as recommended.**

**A fresh Linux account without `~/.local/share`.** The approved text for the constitution lets Studio make "that folder", which is one folder: `rdd-toolkit`. If the folder above it is missing too, Studio may not make it, and the choice is not remembered; the page says so. On macOS the folder above always exists, and on a Linux desktop it normally does.

- **Recommended: keep the approved text.** The case is rare, nothing breaks, and the exception stays narrow.
- **Alternative:** extend the text so that Studio may also make the missing folders above. Then the choice is remembered there too, but the text needs your approval again.

No Issue is registered by this plan.

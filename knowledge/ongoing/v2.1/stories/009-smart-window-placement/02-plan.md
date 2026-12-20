# 009-smart-window-placement — Technical Plan

Status: **approved by the Product Owner on 2026-12-19**, with the clarifications recorded in section 10 (P-7 to P-10); they changed sections 1.2, 1.3, 6, 8 and 9. No `FR-*`, `AC-*` or `SC-*` identifier changed.

## 0. Summary of the approach

1. **One small pure function pair in the shared presentation package**, beside the existing default places (`windows/arrangement.ts`): `placeExpanded` chooses where a new whole terminal cloud goes; `placeMinimized` chooses where a minimized (wrapped) cloud goes. Each takes the viewport, the list of **occupied rectangles** and a few anchors, and returns a rectangle or `undefined`. `undefined` means "use today's placement", which stays exactly as it is.
2. **Three optional props on `TerminalCloudFrame`** (the cloud's shared frame): where it starts (`startAt`), a question it asks when it is minimized (`placeWrapped`), and a report of its wrapped state (`onWrappedChange`). With none of them given the frame behaves exactly as today (Landing and the Sandbox's other cases are unaffected).
3. **One small ledger in Studio's page** (`apps/studio/src/page/terminal/placement.ts`) that remembers, per terminal, the rectangle the page knows and whether it is minimized, and that gathers the occupied rectangles at the moment of a placement. **No server, protocol, Core or CLI change.**
4. **The actual bounds of the other windows are read from the page's own drawing at the moment of the operation** (the `.fw` frames of the document, review, search and sessions windows, the placeholder's words, the top-left chips), not tracked. This keeps the document windows untouched: no new prop, no new state, nothing watched between operations (FR-012).
5. **Sandbox first** (mandatory): the algorithm is prototyped in the Sandbox case with the Product Owner's configurations, then ported to production only after the explicit approval (AC-012). The plan below is what the Sandbox prototypes and the Product Owner approves; the numbers marked *tunable* are the ones the Sandbox may change.
6. **One implementation slice** is expected (`/rdd-tasks` decides), one new pure module, three small edits, one browser and one unit test file.

## 1. Architectural & Domain Changes

### 1.1 What exists today (inspected)

| Concern | Where | Today |
|---|---|---|
| An expanded cloud's start place | `packages/presentation/src/windows/arrangement.ts`: `cloudPlace(placeholder, index, top, view)`, `cloudsTop(placeholder)` | 660 by 420 px (cut to `view − 16` and `view − 24`), centred under the placeholder, its top at `placeholder.bottom + 6 + 170`, each cloud `index` places (list position) 30 px lower and to the right |
| The frame's rectangle | `windows/TerminalCloudFrame.tsx` | `start = cloudPlace(...)`; the cloud's own `moved` state (set by drag, resize, the pad and by wrapping) wins over `start`; `given` (a consumer-held rectangle) wins over both; whole clouds are clamped by `cloudLimits` (380 by 240 minimum, margin 8, top 8) |
| Minimizing (wrapping) | `TerminalCloudFrame.shape(next)`; `foundation/chrome/cloud/slimCloudShape.ts` | the rectangle is **kept**; the small cloud (`WRAPPED` 340 by 116) is drawn at the whole rectangle's top-right corner (`wrappedBox`); a drag of the small cloud moves the kept rectangle (`moveWrapped`); unwrapping redraws the whole cloud from the same rectangle, clamped |
| Where other windows are | `DocumentWindows` (pinned: `pinnedPlace`; unpinned: `unpinnedPlace`, a 320 ms glide; each user move kept in the component), `WorldLayout` (review and sessions windows' rectangles in state) | their rectangles are held inside those components; only `onRectChange` reports a user move |
| Chips, placeholders, words | `WorldLayout` (`placeholderPlace`, `archivePlace`, the `.cloud-caption`), `studio.css` `.world-chips` | the placeholder boxes are computed; the words (`.cloud-caption`) appear only when there is something to say; the chips are fixed at the top left and wrap |
| The page's test layers | `apps/studio/test/page/*` (static markup), `packages/presentation/test/windows/*`, `tests/browser/test/windows-interface.test.ts` and `arrange-interface.test.ts` (real Chromium and WebKit on the presentation fixture page) | wrapping, dragging and the contained layout are checked in the browser suite; the page tests never run effects |

**Smallest extension found:** none of these mechanisms changes. The feature adds a *choice* in front of two existing places, and a way for the frame to be told that choice.

### 1.2 The occupied rectangles (FR-003)

`occupied` is a plain list of rectangles `{x, y, w, h}` in the viewport's coordinates, gathered **once, at the operation**:

| Source | How it is read |
|---|---|
| Document, review, search and sessions windows (every open window frame) | the page's own frames, `.fw` elements inside the world's region, by `getBoundingClientRect()` (minus the region's origin). Actual bounds, whatever moved them: the user, the glide, the default place |
| Expanded terminal clouds | the ledger: the rectangle the page last knew (a smart place; or, once the user moved, resized or wrapped it, the rectangle the frame reported through `onRectChange`); an unmoved cloud that took today's placement has no entry and is read as `clampRect(cloudPlace(...), view, cloudLimits)` for its list index, exactly as the frame draws it |
| Minimized terminal clouds | the ledger: `wrappedBox(rect)` of the kept rectangle |
| The terminal placeholder and the archive placeholder | computed from the same functions that draw them (`placeholderPlace`, `archivePlace`) |
| The placeholder's words | the `.cloud-caption` element's rectangle **only while it exists** (no space is reserved for words that are not shown) |
| The top-left chips | the union of the `.world-chip` elements' rectangles (they wrap, so the union's bottom is what the minimized column starts below) |

The terminal being placed is never in its own list.

**Reliability rule (Product Owner, 2026-12-19).** Bounds are *reliable* only if every visible window and object the page knows to be present was read to a finite rectangle of positive size: the number of window frames read must equal the number the page knows are open (documents, and the review, search and sessions windows by their open state), the placeholder's words must be read when the page is showing them, and the chips must be read when the placement needs them (always for a minimized cloud). **If any is not reliable, `readBounds` reports so and the placement returns `undefined`: today's placement applies. Space is never assumed free because it could not be measured.** The reader is one small function over a root element (`readBounds(root)`), so it can be tested with a fake root (`querySelectorAll` returning objects with `getBoundingClientRect`), and by the browser suite.

### 1.3 The expanded algorithm (FR-004, FR-005, FR-006, FR-009, FR-013)

`placeExpanded(view, placeholder, occupied) → Rect | undefined`. Constants: `GAP = 8` *(tunable)*; the default size `W = min(660, view.width − 16)`, `H = min(420, view.height − 24)` (today's); the minimum `MINW = 380`, `MINH = 240` (`cloudLimits`); the usable area is the viewport inside the 8 px margin. Every occupied rectangle is treated as **inflated by `GAP`**, so a place that does not intersect an inflated rectangle keeps the gap.

0. **Stack first (Product Owner, 2026-12-19).** The *central stack* is the set of expanded terminal clouds whose top is below the placeholder's bottom and whose horizontal span overlaps the central column `[x0, x0 + W)`. If it is not empty, take its member with the lowest bottom, `s`: the only candidate is **directly below it**, `x = s.x`, `y = s.bottom + GAP`, with the height rule of step 4. If it fits, **return it**; if it does not, **return `undefined`** (today's placement): **no neighboring column and no other row is tried while a stack exists.**
1. (No central stack.) If `W < MINW` return `undefined`.
2. **Rows (y candidates):** `placeholder.bottom + GAP` (this is the "stack starts higher" of OQ-1: just under the placeholder, **not** 176 px lower) and `r.bottom + GAP` for every occupied `r` that lies at or below that row; ascending, without duplicates.
3. **Columns (x candidates), for the first terminal only:** `x0` = today's central x (centred under the placeholder, kept inside the margin), then `r.x − GAP − W` for every occupied `r` (the free band to its left, which is where a pinned document at the right sends the column) and the left margin; those that keep the whole width inside the margin; ordered by distance from `x0` (ties: the smaller x). The stack's column is thereby set by the first terminal and followed by step 0.
4. **Scan:** for each row `y` in order and each column `x` in order: if some inflated occupied rectangle covers the top edge `[x, x+W)` at `y`, the place is taken; otherwise its height is `h = min(H, bottomLimit − y, the highest occupied top below y that overlaps [x, x+W) − GAP − y)`. If `h ≥ MINH`, **return `{x, y, w: W, h}`**. (First free place, top to bottom, with the largest height that clears what is below: the newly opened terminal alone may be shorter than today's default, never below the minimum, and nothing else is resized.)
5. Nothing fit: return `undefined`.

Cost: step 0 is one candidate; the first-terminal scan is at most `(n + 1) × (n + 2)` candidates, each a pass over `n` rectangles, with `n` the open windows (a handful): a few hundred comparisons, once per terminal that appears. No sorting beyond tiny arrays; no search for a "best" place.

*Tunable in the Sandbox:* `GAP`; whether the first-terminal scan prefers a full-size place lower down over a shortened one higher up (two passes) instead of the single pass above; the preference between `x0` and the left margin when a document narrows the free band. The stack-first rule and the reliability rule are **not** tunable (decided by the Product Owner).

### 1.4 The minimized algorithm (FR-007, FR-009, FR-013)

`placeMinimized(view, occupied, top) → Box | undefined`, with the small cloud's size `340 × 116` (`WRAPPED`) and `top` = the chips' union bottom `+ GAP` (a fixed fallback when the chips cannot be read, the existing 52 px title row `TOP`).

1. The column is `x = 8`. If `view.width < 340 + 16` return `undefined`.
2. **Rows:** `top` and `r.bottom + GAP` for every occupied `r` below it; ascending.
3. **Scan:** the first row where the small box is inside the viewport margin and intersects no inflated occupied rectangle is returned; none: `undefined`.

A place freed by a close or an unminimize is found by the same scan; nothing is shifted to close a gap.

### 1.5 How the frame is told (the three optional props)

All on `TerminalCloudFrameProps`, all optional, all absent in every other consumer:

- **`startAt?: Rect`** replaces `cloudPlace(...)` as `start` (the frame still clamps and the user's own move still wins). Used at the appearance of an expanded cloud (OQ-4 included).
- **`placeWrapped?: (rect: Rect) => Rect | undefined`**, asked inside `shape(true)` with the whole rectangle. The consumer answers the **whole rectangle** that puts the small cloud in its place, built from the small box `T` as `{ ...rect, x: T.x + 340 − rect.w, y: T.y }` (because the small cloud is drawn at the whole rectangle's top-right corner, `x` may be negative, which the wrapped state already allows, `moveWrapped`). The frame keeps the rectangle it had as `before`, and the answer as `placed`. `undefined`: nothing changes, as today.
- **`onWrappedChange?: (wrapped: boolean) => void`**, so the ledger knows which clouds are small.

**Unminimize (FR-008, OQ-3):** `shape(false)` restores `before` (clamped, as the frame already does for any unwrap) **if** the kept rectangle still equals `placed` (it was not dragged since); otherwise today's rule. `before`/`placed` live in the frame's state and are dropped when used. A smart place that fell back never sets them, so today's unwrap applies.

### 1.6 Studio's wiring (FR-001, FR-005, FR-010, FR-012)

In `WorldLayout` (the one component that already holds the terminal list, the placeholder and the stack):

- **The ledger** (`placement.ts`, a small class held in a ref; no state, no re-render for a drag): `rectOf(id)`, `moved(id, rect)`, `wrapped(id, on)`, `forget(ids)`, and `occupied(view, readBounds, except)`, which assembles section 1.2.
- **Reliability.** The assembly returns `undefined` when `readBounds` reports unreliable bounds (1.2); the effect and `placeWrapped` then record nothing and answer `undefined`.
- **Appearance trigger.** A layout effect over the terminals' ids (the existing `sessionKey` already identifies the appearance of a session) places each terminal **once**, in list order, the first time its cloud is drawn (a terminal still `held` while the paper airplane flies is placed when it is drawn, so the rectangles are those of that moment; a closing one is never placed). It calls `placeExpanded`; if a rectangle comes back, it is recorded in the ledger and handed to the cloud as `startAt` through one state update that is flushed before the browser paints (one extra render, per appearance only). For terminals found at connection (`baseline`), the same effect places them in list order, each seeing the rectangles recorded for those before it. A `undefined` answer records nothing: the frame draws today's placement.
- **Reports.** `onRectChange` and `onWrappedChange` write to the ledger; they trigger nothing.
- **Wrap trigger.** `placeWrapped` calls `placeMinimized` with `occupied(except = this terminal)`; if a box comes back it is converted to the whole rectangle (1.5) and returned.
- **Forgetting.** A terminal that leaves the list is dropped from the ledger.

Nothing else in `WorldLayout`, `App`, `DocumentWindows`, the controller or the protocol changes. The terminal limit, focus, raise, selection, rename, close confirmation and the ink close behave as before.

### 1.7 Presentation boundary (FR-014, BR-5)

The new module is pure geometry (`Rect`, `Box`, numbers); it imports only the package's own `approved` limits and `foundation` types, like `arrangement.ts`. The three props pass rectangles and booleans. The presentation package's guard and isolation suites run unchanged on it. No presentation release is produced (PM-2 does not apply); Landing, which pins `presentation-1`, does not use these props.

## 2. Database & Persistence Changes

None. The ledger and the remembered rectangles are page memory only, lost on reload, as every window rectangle already is (BR-4). Declared data: none persisted; classification: none applicable; registries and operations: none affected.

## 3. API & Backend Changes

None: no message, route, limit, setting, Core or CLI change; no new server-visible request (BR-5, AC-010).

## 4. User Interface Changes

- **Expanded terminals:** a new terminal's cloud grows to a free central place if there is one (first row under the placeholder; a stack below the one before; the newly opened one may be shorter, never below 380 by 240); otherwise it opens where it does today. Its growth animation, focus and raise are unchanged; the command form's cloud still grows out of the paper airplane's vanishing point, ending in the chosen place.
- **Minimized terminals:** the small cloud goes to the upper-left column below the chips, stacked, if a place is free; otherwise it stays where it is today. Unminimizing returns the whole cloud to its earlier rectangle unless the small cloud was dragged.
- **Not changed:** the pinned and unpinned document places, the review and sessions windows, drag, resize, the pad, reduced motion, themes, the narrow layout (below 900 px the documents take the width, so a free place rarely exists and the fallback applies by the same rule).
- Whether the small cloud's move to the column is **instant or a short glide** is a presentation detail for the Sandbox (the cloud already animates its own wrap over 260 ms; the plan assumes the existing wrap animation only, no new motion, and reduced motion unchanged).

## 5. Cross-Cutting Requirements

- **Constitution (`AGENTS.md`).** §6 *Local-first*, *Project isolation*, *Presentation deliverables*: no capability is added; the pure module and three props give a presentation consumer no server, filesystem, network, storage, shell, terminal or agent access (guards run unchanged). §6 *Sandbox isolation*: the prototype lives in `apps/sandbox/`; production does not import it. §7: the Sandbox is a gate; no exploratory simulator tapping applies (this is a browser page, checked by deterministic browser and unit tests). No invariant is added or changed.
- **Data, classifications, registries:** none (section 2). No Issue is registered by planning; no Known Behavior decision applies.
- **PM-1 (Public Documentation currency), applies.** Pages to update at Implement: `studio/terminals` (the cloud's start place and stack; the **wrap** key's small cloud goes to the upper left; unwrapping restores; the fallback is today's place), `studio/visual-world` (the windows paragraph: documents are placed where they always were, and a new terminal and a minimized one look for free space first). `studio/knowledge` (the pinned window) and `reference/glossary` (**Terminal cloud**, **Document window**) are checked; the glossary's terminal-cloud entry gets one clause only if the page text says where a cloud starts. Validation: the Documentation validator at the parent-slice gate; Reconcile re-runs the impact check after its Fundamental update; the `verify-page` digests stay with `Q-036` as in Story `v3/008`.
- **PM-2:** not applicable (no presentation release).
- **Fundamental to update at Reconcile (planned, not now):** `product/visual-world.md` (the terminal clouds paragraph: where a cloud starts, the minimized column, the restoration and the fallback; the sentence "starts below … and to the right of the clouds before it" becomes the fallback), `technical/visual-world.md` (the module, the three props), `technical/studio.md` (the ledger and the layout effect), `testing/test-infrastructure.md` (the new suites). `product/studio.md` is checked.
- **Show-Runners:** `knowledge/fundamental/show-runners/` does not exist; no profile applies.
- **Performance and complexity (NFR):** one pass over a handful of rectangles per appearance or minimize; no listener, observer, timer, polling, persistence or dependency (checked by SC-004).

## 6. Test Scenarios

**Classification (Test Pyramid Gate):** *User-Facing Feature / Multi-Step Flow*, small (a placement rule seen by the user). Layers: typecheck, lint, **unit** (the pure functions, the ledger and the bounds reader over fakes), **component** (static markup of the frame with the new props), **browser** (the existing real-browser suite in Chromium and WebKit, which already checks wrapping, dragging and layout of the windows on the presentation fixture page), and the **Sandbox** gate. **Budget: four scenarios** (a minimum of three, a maximum of six): two Happy Path, one Edge Case, one Guard; the Offline bucket does not apply (nothing is stored and no connectivity is involved). No persona, simulator or real-agent test; no new scenario needs a real terminal process (the fixture page's clouds have mock bodies, as in `windows-interface.test.ts`).

**Existing evidence (inspected before selecting checks).** `tests/status/TEST-STATUS.md` records passing runs of `apps/studio` `test/page/terminal-render.test.tsx`, `world-layout.test.tsx` and the presentation window suites (latest 2026-12-19, revision `ff9d2c9…`, working tree dirty). Issue `Q-037` records a failing browser test of an earlier Story (`tests/browser/test/sc-002.test.ts`, before any change here); it is unrelated and its result is not a baseline for this Story. They run unchanged in Ring 1 for the affected workspaces (`packages/presentation`, `apps/studio`, `tests/browser`).

### SC-001: New terminals extend the central stack as far as the viewport physically allows [Happy Path]
- **Target surface:** the presentation fixture page in Chromium and WebKit at 1280 by 800, 1440 by 900 and 1920 by 1080, with the pinned document at the right (its own bounds) and the terminal placeholder; the frame's new props wired to `placeExpanded` as the page wires them. A unit-layer variant runs `placeExpanded` on a tall viewport (1920 by 1400) to cover three stacked terminals, which the browser viewports cannot hold.
- **Precondition:** one pinned document and no terminals; the placeholder's words not shown. **The expected count of stacked terminals is computed in the test, from the viewport's height, the placeholder's bottom, the gap and the minimum height 240, not written as a constant** (the plan's estimate: two at 1280 by 800 (the second barely, at about 243), two at 1440 by 900 and two at 1920 by 1080, to be confirmed in the Sandbox).
- **Steps:** (1) open terminal 1 by the placeholder; (2) open terminal 2 as a command-form terminal (the fixture raises it through the same appearance path); (3) open further terminals until one no longer fits; (4) record each terminal's rectangle and the document's; (5) repeat on a fresh page.
- **Oracle:** terminal 1 sits under the placeholder (its top is the placeholder's bottom plus the gap, not 176 px lower), in the free band left of the document, and intersects no occupied rectangle; every terminal that fits stands **directly below the previous one, in the same column**, with the 8 px gap and a height between 240 and 420 (no neighboring column is chosen while the space below the stack suffices); **the first terminal that cannot fit with a height of at least 240 has exactly today's placement** (`cloudPlace`, clamped), and the test does not require a terminal count the geometry cannot hold; no terminal intersects the document or a stacked terminal; **the document's rectangle is identical before and after every step**; the sequence gives identical rectangles on the second run. (FR-001 to FR-006, FR-009, FR-010, FR-013; AC-001 to AC-004, AC-006)

### SC-002: Minimized terminals gather in the upper-left column and return [Happy Path]
- **Target surface:** the same page, with three expanded terminals (placed by SC-001's steps or recorded positions).
- **Precondition:** chips at the top left; no window in the left column; three terminals open, **each wherever its rule puts it** (stacked or by today's placement, whichever the viewport permits).
- **Steps:** (1) minimize terminal 1, then 2, then 3; (2) close terminal 2 and minimize a fourth; (3) unminimize terminal 3 without moving it; (4) minimize it again, drag its small cloud, unminimize it.
- **Oracle:** the small clouds are at `x = 8`, the first below the chips' bottom plus the gap, each next directly below with the gap, none intersecting another window; terminal 4 takes the place terminal 2 freed and no other small cloud moved; terminal 3 after (3) has exactly the whole rectangle it had before minimizing; after (4) it opens by today's rule from where it was dragged. (FR-007, FR-008, FR-010, FR-011; AC-005, AC-008, AC-009)

### SC-003: With no suitable place, today's placement is used exactly, and nobody else moves [Edge Case]
- **Target surface:** the same page and the unit layer (`placeExpanded`, `placeMinimized` over rectangle sets), in the viewports 800 by 600, 1280 by 800, 1440 by 900 and 1920 by 1080.
- **Precondition:** (a) a document dragged and resized over the whole usable viewport; (b) the central stack full at 1440 by 900 after the terminals that fit (the next cannot reach 240 px); (c) the upper-left column blocked by a window the user placed there; (d) a viewport narrower than 900 px with the pinned document across the width; (e) a viewport too small for a 380 by 240 cloud; (f) **unreliable bounds**: an open window whose frame cannot be read (a fake root whose frame returns a zero-size or non-finite rectangle, and one with fewer frames than the page knows are open).
- **Steps:** in each, open a terminal (and, for (c), minimize one); record the rectangles of all windows before and after.
- **Oracle:** in (a), (b), (d), (e) and (f) the new terminal has **exactly** the rectangle `clampRect(cloudPlace(placeholder, index, cloudsTop(placeholder), view), view, cloudLimits)` gives today; in (c), and in (f) for a minimize, the minimized cloud stays at the top-right corner of its whole rectangle as today; in every case the other windows' rectangles are identical before and after, nothing is minimized or raised by the placement, and the user can still drag and resize the placed window with the existing limits. (FR-009, FR-010, FR-011, FR-014; AC-006, AC-007, AC-009, AC-011)

### SC-004: The feature adds no machinery and no capability [Guard]
- **Target surface:** the page's code and messages, the presentation guard suites, the ledger and layout wiring in static markup and unit tests.
- **Precondition:** the page rendered with terminals, windows and the new props; the Studio page client (`apps/cli/test/…` seam) recording every outgoing message.
- **Steps:** (1) run a full lifecycle (appear, drag, resize, wrap, unwrap, close, browser-window resize, reload); (2) inspect for listeners, observers, timers and storage added by the new modules; (3) count placement calls; (4) run the presentation `guards`, `isolation` and `world/boundary` suites.
- **Oracle:** placement runs exactly once per appearance and once per minimize, never on drag, resize, close, a window resize or another window's operation; the new modules contain no `addEventListener`, `Observer`, `setTimeout`, `setInterval`, `requestAnimationFrame` or storage use and make no import outside the package's allowed ones; the page sends no new message type; the guard suites pass unchanged; reloading forgets every position. (FR-012, FR-014, BR-4, BR-5; AC-010)

### Verification map (every requirement)

| Requirement | Verified by |
|---|---|
| FR-001 | SC-004 (placement only at its two operations); SC-001 and SC-003 (documents unaffected) |
| FR-002 | SC-001 (the document's rectangle identical throughout); existing `windows.test.tsx`, `DocumentWindows` tests unchanged |
| FR-003 | unit tests of `readBounds` (including the reliability rule: any unreadable known window gives `undefined`) over a fake root and of the occupied list's assembly (every source, the words only while shown, the terminal itself excluded); SC-001, SC-002 |
| FR-004, FR-006 | unit tests of `placeExpanded` (first row, the stack-first rule with no neighboring column tried, `undefined` when the stack cannot be extended, height rule, minimum, gap, the free band beside a document); SC-001 |
| FR-005 | SC-001 (placeholder and command-form paths), the layout-effect unit test in list order for terminals found at connection |
| FR-007 | unit tests of `placeMinimized`; SC-002 |
| FR-008 | frame component test of `before`/`placed`; SC-002 |
| FR-009 | SC-003 (the exact rectangle of today's placement, compared with `cloudPlace`) |
| FR-010, FR-011 | SC-001, SC-002, SC-003 (rectangles of the others identical; drag and resize still free) |
| FR-012, BR-4, BR-5 | SC-004 |
| FR-013 | unit determinism test (same inputs, same output, input order of `occupied` irrelevant); SC-001 repeat |
| FR-014 | SC-003, SC-004; the existing frame, arrange and window suites (Chromium and WebKit) run unchanged |
| FR-015, AC-012 | Sandbox gate with the Product Owner's recorded approval (by hand, recorded in `tests/status/TEST-STATUS-by-hand.md` only as actually performed) |
| AC-013, PM-1 | the Documentation validator at the slice gate; Reconcile's impact check |
| BR-1, BR-2, BR-3 | the unit tests above (never resizes others; the height rule; first free place) and SC-003 |

New test files (discoverable by Vitest's default rule): `packages/presentation/test/windows/placement.test.ts` (the pure functions and `readBounds`), `packages/presentation/test/windows/placement-frame.test.tsx` (the three props in static markup), `apps/studio/test/page/placement-ledger.test.ts` (the ledger and its appearance rule), `tests/browser/test/smart-placement.test.ts` (SC-001 to SC-003 in both engines). Run through `npm test` by workspace so the runs are recorded. No existing test, guard or baseline is weakened, skipped or edited to pass; `Q-036` and `Q-037` stay outside this Story.

## 7. Delivery boundary (for `/rdd-tasks`)

Expected: **one parent slice** (the behavior is only visible whole), with sub-slice checkpoints: (1) the pure module and its unit tests; (2) the frame's three props and its component tests; (3) the Studio ledger, bounds reader and `WorldLayout` wiring; (4) the browser scenarios, the Documentation updates and the parent-slice gate. The **Sandbox precedes all of it**. Nothing in this slice touches `apps/studio/src/server`, Core, the CLI or the documents' modules.

## 8. Sandbox (mandatory)

The Product Owner's gate (AC-012). **Case:** `apps/sandbox/src/experiments/v2.1/009-smart-window-placement/` (route `#/v2.1/009-smart-window-placement`), mock data only, importing the production presentation package read-only for the existing places (`cloudPlace`, `pinnedPlace`, `placeholderPlace`, the limits) and holding **its own prototype** of `placeExpanded` and `placeMinimized` (the Sandbox never becomes a production dependency; Implement ports the approved algorithm to `packages/presentation`).

The case is a stage that can be sized to presets (800 by 600, 1280 by 800, 1440 by 900, 1920 by 1080, and a free size) with the real placeholder, chips and window frames drawn as labelled rectangles (and the real small-cloud and whole-cloud shapes where the frame can be reused as it is), with controls: *Open terminal*, *Minimize*, *Unminimize*, *Close*, *Reset*, a *Document* control (pinned at the right, or dragged to cover everything), the placeholder's words on and off, drag and resize of any window, and ready-made configurations: (A) a document at the right and several expanded terminals stacked in the centre; (B) several minimized terminals in the upper left; (C) a manually enlarged document over most or all of the space; (D) no suitable place, showing the fallback; (E) the same on every viewport preset. A result drawn by the fallback is marked as such so that the Product Owner sees which rule produced it.

**Interactive requirement (Product Owner, 2026-12-19).** The case must be operable by hand and must demonstrate the placement behavior interactively: **opening** terminals (the placeholder and the command-form path), **minimizing**, **restoring** (unminimizing, with and without having dragged the small cloud), **dragging** and **resizing** any window, and the **fallback**, at each of the specified viewport sizes (800 by 600, 1280 by 800, 1440 by 900, 1920 by 1080, and a free size). Windows an actor places by hand must count as obstacles at once, and unreliable bounds (a control that hides one window's measurement) must show the fallback. **When the Sandbox is completed, its local development server is started and the exact URL of the case is given to the Product Owner** (the Sandbox's dev server, `npm run dev -w @rdd-toolkit/sandbox`, listening on the loopback address; the route is `#/v2.1/009-smart-window-placement`).

**What the Product Owner approves in it:** the first row and the stack's look, the heights (and the minimum), the gap, which column the stack takes beside a document, the minimized column and its start, the restore on unminimize, the fallback cases. The `GAP` and the single-pass rule of section 1.3 are the tunables. The approval is recorded in the hub and in `02b-sandbox-notes.md`. Any change the Product Owner asks for that alters a requirement goes through the refinement gate (plan, then Sandbox again), never through `/rdd-specify`.

## 9. Potential Risks & Mitigations

| Risk | Mitigation |
|---|---|
| **Reading rectangles from the page's frames** couples the choice to the drawing (the `.fw` class, `.world-chip`, `.cloud-caption`) | one small reader with a fake-root unit test, the class names asserted by an existing-style static-markup test, and the browser scenarios; **a source that cannot be read reliably makes the whole placement fall back to today's** (P-8), never an assumption that the space is free |
| A window **mid-glide** (unpinning, 320 ms) is measured where it is, not where it will end | accepted: the place is chosen from actual bounds at that moment (spec FR-003); the user's next window can still be moved freely |
| **Index drift of today's fallback** (a cloud that never moved is redrawn from its list index, so it shifts when an earlier terminal closes) | untouched on purpose: the fallback stays exact. A smart-placed cloud keeps its rectangle (`startAt` is fixed), which is an improvement, not a change of the fallback's rule; the Documentation does not promise the old drift |
| **Negative `x` of a whole rectangle** after a minimize (`x = T.x + 340 − w`) | the frame already allows it for a wrapped cloud (`moveWrapped`); unwrap restores `before`, or clamps as today |
| One **extra render** per appearance (the pre-paint state update) | one per terminal appearance only, on a page that renders a handful of clouds; the spec forbids work *between* operations, not at them |
| The viewport is **too small or the user's windows fill it**: the feature is then silent | by design (FR-009); the Sandbox shows it on the 800 by 600 preset so the Product Owner can judge the benefit before implementation |
| **Real-browser coverage** of the whole Studio page is incomplete (`Q-007`) | the placement is checked in Chromium and WebKit on the presentation fixture page; the Product Owner's by-hand look at the real Studio is the final acceptance, recorded as actually performed |
| A Story-wide **change of the presentation package** (shared with Landing) | the props are optional and absent for other consumers; the guard suites and the existing frame suites run unchanged; no release is produced |

**Sandbox: mandatory (specified).** The geometry is easy to get subtly wrong at one viewport and right at another, and the requested stack depends on numbers (start row, heights, gap) that only the Product Owner's eyes on several viewports can settle.

## 10. Decisions recorded

- **P-1.** The pure choice lives in the presentation package beside `cloudPlace`; Studio keeps only the ledger and the wiring.
- **P-2.** Other windows' bounds are **read at the operation** from the page's own frames; terminals' bounds are kept in the ledger because the frame owns them. Nothing is tracked for documents.
- **P-3.** First free place by a candidate-edge scan (rows, then columns by distance from the central column); the newly placed cloud takes the largest height that clears what is below, between the minimum and the default; single pass. `GAP = 8`. Tunable in the Sandbox.
- **P-4.** The minimized column is `x = 8`, below the chips; a minimized terminal's whole rectangle is shifted so the small cloud lands there; unminimize restores `before` unless dragged.
- **P-5.** An unmoved fallback cloud is not recorded; it is read as today's place for its index, so the fallback stays byte-for-byte today's.
- **P-6.** The Sandbox prototypes the algorithm in its own case; production gets a fresh port after approval.
- **P-7 (Product Owner, 2026-12-19).** P-1 to P-6 approved, including the exact existing fallback and its existing index-based position changes. **The central stack is extended first**: while a stack exists the only candidate is the place directly below it; a neighboring column is never tried before it, and when it does not fit the result is today's placement (section 1.3, step 0).
- **P-8.** **Unreliable bounds mean the fallback.** If the bounds of a visible window or object the page knows to be present cannot be reliably determined, the placement returns `undefined` (section 1.2).
- **P-9.** Test scenarios respect the viewport's real geometry and the 240 px minimum: no scenario requires a stack the geometry cannot hold; where the next terminal cannot fit, the exact fallback is verified instead (SC-001, SC-003).
- **P-10.** The lightweight, deterministic, event-driven approach is unchanged. **One implementation slice is approved.** `Q-036` and `Q-037` stay outside the Story; no existing test or guard is weakened. The Sandbox is interactive (section 8), and no production implementation starts before the Product Owner's explicit Sandbox approval.

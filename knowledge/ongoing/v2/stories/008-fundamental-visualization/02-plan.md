# 008-fundamental-visualization — Technical Plan

Revision 2 (2026-12-11), **approved by the Product Owner** with the clarifications C-1 to C-3 of §1.0 applied. Revision 1 was the draft the PO reviewed. Input: [01-spec.md](./01-spec.md) revision 2 (approved, decisions D-1 to D-6 and assumptions (b) and (c)), the Product Owner's (PO) scope constraint (a straightforward integration, maximum reuse, no unnecessary architecture or verification), and a targeted inspection of the working tree at `ae03e18`. The inspection covered the page's observation model (`observation.ts`, `tree.tsx`), `App.tsx`, `WorldLayout.tsx`, the foundation's `useNavigation`, `Scene`, `geometry`, `track`, `catalog`, `env`, `pastel/building`, `TitleBar`, `FloatingWindow`, `Breadcrumbs`, `BackRoad` and `WorldBoundary`, and the Sandbox's `04-two-cities` (`index.tsx`, `cities.ts`, `symbols.ts`). **Facts** below were observed in the code. **Decisions** are marked PD (a planning decision) or DEP (a visual departure, BR-9); all were approved by the PO (§1.0).

No Show-Runner is configured (`knowledge/fundamental/show-runners/` does not exist in this repository). `PRODUCT_METHODOLOGY.md` is empty, so no obligation applies. No `Known Behavior` decision applies. `Q-007`, `Q-013` and `RB-002` are cited, not widened.

## 1. Decisions

### 1.0 Product Owner approval (2026-12-11)

- **Approved:** the architecture of sections 2 to 5, PD-1 to PD-12, and the visual departures DEP-1 and DEP-2. The world's caption (PD-6) is approved as a recorded departure under BR-9, beside the collapse control of FR-027.
- **Sandbox: `Skipped`** (PD-11).
- **Unchanged boundaries:** the three parent slices and the straightforward integration scope stay as they are. No architecture, dependency or verification is added beyond this plan.
- **Clarifications applied in this revision:**
  - **C-1 Continuity and latency (PD-5).** The anchor-based continuity rule is accepted. The latest delivered state is applied at the next rest, without interrupting an approved animation. **No maximum update latency is claimed while the user keeps interacting**: the world catches up when it comes to rest. Applied in PD-5, VC-04, SC-003 and R-2.
  - **C-2 Valid fixtures, honest reasons.** The observation's entry and depth bounds are tested on synthetic model fixtures **for convenience**, not because macOS cannot produce them. Every filesystem fixture is valid:
    - names stay within the filesystem's name length limit (255 bytes of UTF-8 on APFS);
    - no two entries share one path, so cases such as "`show-runners` as a folder and as a file" or two names differing only in letter case on the default case-insensitive volume are never placed together.

    Applied in §7.1, SC-002, SC-005, SC-006 and R-7.
  - **C-3 The unknown tower is said visibly.** A tower whose contents are unknown keeps its approved geometry (PD-8). Its state is shown **in the world's caption** (PD-6), not only in its accessible name. No other visual element is added. Applied in PD-8, §5.3, VC-03, VC-06 and SC-002.

### 1.1 What the inspection established (facts)

- **The page already holds everything the city is drawn from.**
  - `ObservationModel.areas.knowledge.node` is the observed `knowledge/` tree. `fundamental` is one of its children, and each `Entry` holds a `name`, a `type` (`directory`, `file`, `symbolic`, `other`), `unreadable`, `hidden` and `children`.
  - A directory whose `children` is `undefined` and that is not unreadable was **not read** (a bound was reached).
  - Children arrive sorted by code unit.
  - `viewOf(model, connection)` already gives the status words, the "possibly out of date" sentence, and `showTree` (false before the first state, while scanning and while unavailable).
  - `tree.tsx` already has the fixed vocabulary: `describe()` ("contents not readable", "not read", "N entries cannot be shown") and the presence words ("absent", "not observable: it is a link", "not observable: it is not a folder").
- **The foundation already draws every object.**
  - Generic objects: the building (`docs` sets its length through `buildingLength`; its facade tone is `hashId(id) % tones`; `empty` means dark windows and no door) and the billboard.
  - Specialized objects: `city-sign`, `observation-tower` (its height is clamped to 240–300 px whatever its volume) and `file-marker` (a non-Markdown file).
  - The rest: `useNavigation`, `Scene`, `Breadcrumbs`, `BackSigns` (already a named, keyboard-operable button) and `WorldBoundary`.
- **The gaps against this specification** (each is closed by §2.3):
  1. `useNavigation` starts in Ongoing, and from Fundamental's root a push travels to Ongoing. It has no single-city mode. Its rubber-band edge without a neighbour already exists: `step` caps the pull when `hasPrev` and `hasNext` are false.
  2. It exposes no way to centre an index, to reset the level without a turn, or to say that the world is at rest.
  3. `Breadcrumbs` positions itself at a fixed place that collides with Studio's identity chips.
  4. `FloatingWindow` cannot be shorter than its limits' minimum height (180 px), so it cannot collapse to its title bar. `TitleBar` already has a `controls` slot.
  5. `WorldBoundary` draws nothing on failure. It has no fallback and no way to reset.
  6. Only folder labels and markers carry a `<title>`, and the folder labels sit in a layer with no pointer events. So no object shows its full name on hover today.
  7. The building has no "contents unknown" drawing.
  8. Every specialized object lights when selected, **even when empty** (`env.lit` ignores `empty`). An empty `show-runners/` tower would light, against FR-028.
- **Studio's page tests have no DOM.** They run static renders (`renderToStaticMarkup`), pure logic and a fake scheduler, with no DOM library and no browser. A hook's effects (focus, timing, the reaction to a change while moving) cannot be exercised automatically without adding a dependency, which NFR-7 forbids.

### 1.2 The decisions (approved as §1.0 records)

- **PD-1 Where the city lives: two new page modules, no new layer.**
  - `apps/studio/src/page/city.ts` (pure, no React) holds the mapping from the observed tree to what the world draws: the levels, volumes, ids, display names, states, words, the activation rule and the continuity rule. It is **the one place** that names `knowledge/fundamental` and `show-runners` (BR-3).
  - `apps/studio/src/page/City.tsx` (React) composes the foundation:
    - `useNavigation`, `Scene`, `BackSigns` and `Breadcrumbs`;
    - the accessible level list (PD-7) and the world caption (PD-6).

  `WorldLayout.tsx` puts `City` in place of its static open-country layer and keeps everything else. This mirrors the Sandbox's own split (`cities.ts` and `symbols.ts` against `index.tsx`) and adds no registry, interface or plug-in mechanism.
- **PD-2 Seven small foundation additions, each optional, and the Sandbox unchanged** (§2.3, F-1 to F-7; F-8 records an existing option that needs no change). Every one is data-agnostic: no name, path or RDD notion enters `page/world/`. With the new options left out, every existing caller behaves exactly as today, so the Sandbox's suite and look stay as they are.
- **PD-3 Order within a level (assumption (c)).** This is the baseline's rule as the Sandbox applies it:
  - at the root level, the entrance sign;
  - then the folders, in the observation's order (code unit);
  - then every other entry (billboards and markers) in the same order.

  An entry appearing or disappearing therefore moves no other entry relative to its neighbours (BR-6).
- **PD-4 Identity.**
  - An object's id is its **project-relative path** (`knowledge/fundamental/product`). That is the path the document window opens, so the open billboard is simply the one whose id equals the workspace's path.
  - The facade is `hashId(path)`, a pure function of the path (FR-008).
  - The sign's id is `@sign/fundamental`, which cannot collide with a path.
- **PD-5 Live changes are adopted at rest.** `City` keeps the state it draws and adopts the newest delivered state **only while the world is at rest**: no turn, no settling, no spring-back, no drag.
  - **Adopting a state** applies the continuity rule (`follow` in `city.ts`):
    - the user stays in their level;
    - the **anchor** keeps its slot on the screen. The anchor is the selected entry if it is in the level, otherwise the centred one;
    - the selection is kept by path, or cleared when its entry is gone.
  - **When the user's place vanished** (FR-020): the user is taken by the approved turn to the nearest ancestor that exists, and the caption names the vanished folder.
  - **When the city itself is gone** (FR-022, EC-10, EC-14): the user is returned to the root level without a turn, and their positions are forgotten.
  - **States delivered while moving** are held. Only the latest is adopted, once, at the next rest (FR-019, AC-020, EC-4). An approved animation (the turn, the settling, the spring-back) is never interrupted or restarted by a change. **No maximum update latency is claimed while the user keeps interacting** (C-1): a continuous scroll or drag keeps the world from resting, and the world catches up when it rests.
  - **Interpretation of AC-019 (confirmed by the PO, C-1).** The objects of a carousel stand by their index, so an entry added to or removed from **the user's own level** necessarily shifts the entries between it and the anchor by exactly one slot. The planned oracle is therefore:
    - the anchor, and every entry on the far side of it from the change, keep identical positions;
    - entries between the anchor and the change shift by one slot;
    - a change in **another** folder moves nothing. Heights change only when a volume of this level changes, and every height rescales when the level's largest changes (EC-3).
- **PD-6 The world's words: one caption, in the baseline's notice chip.** The specification requires words in the world's interface (FR-020 to FR-022, FR-024, FR-025). The approved baseline has one form for words over the world: the Sandbox's notice, a chip with `role="status"` at the bottom centre in the chrome's chip tokens.
  - **The proposal:** one persistent caption in that form, shown only while there is something to say. It carries the sentences of §5.3 and no colour-only signal.
  - **Why it needed an answer:** FR-027 calls the collapse control "the one new element of the page's chrome". The caption is a second element. It reuses an approved form, but it is new to Studio's page.
  - **The answer:** approved by the PO under BR-9 as a recorded departure (§1.0). That is an interpretation, not a change to the specification.
- **PD-7 Keyboard and assistive technology: the level list (FR-014, AC-016).**
  - **What it is:** an ordered list of native buttons, one per object of the current level, outside the scene's hidden SVG.
  - **Names:** each button's accessible name is the entry's full display name plus its kind and state in words: "folder", "folder, empty", "folder, contents not readable", "folder, not read: limit reached", "folder, N entries cannot be shown", "folder, some contents unknown", "document", "document, open", "file", "link", "other".
  - **Operation:**
    - the list is **one tab stop**, with a roving focus;
    - Arrow Up and Down, Page Up and Down, Home and End move the focus, and the carousel centres and selects the focused object (F-2);
    - Enter or Space activates the focused object: enter a folder, open a document, or nothing;
    - Tab leaves the list. The breadcrumbs (native buttons) and the back sign go up.
  - **Visible focus (a departure, DEP-2):** the list is visually hidden except the **focused button, which shows as a chip** in the breadcrumb chip style, under the caption. That chip is the visible focus, and it shows the complete name (FR-006). An empty or unknown folder never lights (FR-009, FR-023), so without the chip the focus on it would be invisible.
  - **Hidden from assistive technology:** the scene itself (the drawing), so its content is not announced twice. The back sign stays exposed as the named button it already is.
- **PD-8 DEP-1: how "contents unknown" is drawn (FR-024, AC-025, BR-9).** The baseline has no such state. The proposal is the baseline's own idiom for "no information" (the beacon's dashed ring, the certificate's dashed place) applied to the generic building:
  - the same box, with its tone at reduced opacity;
  - a dashed outline;
  - no door;
  - windows dark, even when selected.

  It is visibly different from an empty folder, which is solid, dark and without a door. The words of PD-7 and §5.3 carry the meaning; the drawing only marks the difference. A **recognized** object whose contents are unknown (only the tower) keeps its geometry and stays dark (C-1 of Story `v2/007`). Its state is shown **visibly in the world's caption** (PD-6, §5.3) while its level is shown, as well as in its accessible name (C-3). No other visual element is added for it.
- **PD-9 Nothing empty or unknown lights.**
  - **The rule:** `City` hands the drawing a selection only when the selected entry is lightable: non-empty and known. The level list and the caption still know the selection.
  - **What it covers:** the empty or unknown tower (FR-028, AC-032) without changing the shared light rule (`env.lit`). Changing that rule would change the Sandbox (NFR-7).
- **PD-10 D-4 as built.**
  - **Starting state:** the Knowledge window starts **collapsed** to its title bar (F-4).
  - **The control:** in the title bar's existing `controls` slot, a button named "Collapse Knowledge" or "Expand Knowledge", with `aria-expanded`.
  - **While collapsed:** the body stays in the page, `hidden`, and restoring only removes `hidden`, so the content is exactly as before.
  - **Arrangement:** the rectangle, its movement by the title bar and the stacking are unchanged. Nothing is stored.
  - **The breadcrumbs:** they sit on a second row under the identity chips, at the top left (F-3).
- **PD-11 Sandbox: `Skipped` (approved).**
  - **Why:** the visual baseline is approved and unchanged, and the specification keeps the Sandbox as it is. The only new visuals are DEP-1, DEP-2 and the caption of PD-6. They are small, and a Sandbox case would itself change the Sandbox.
  - **Instead:** you see them in the real Studio at the first slice's gate (SC-001, SC-002, SC-003). If you reject one there, it is corrected within that slice.
- **PD-12 Verification stays proportionate (NFR-8).**
  - **What is automated:** the rules are pure functions in `city.ts` and are tested there. The composition is checked by static render, and the boundaries by the existing guards, extended.
  - **What is by hand:** six scenarios executed by you in your browser cover what a DOM-free test cannot see: the look, the movement, focus, timing and a real document opening.
  - **What is not added:** no browser driver and no DOM library.
  - **The one new helper:** a test-only script that writes the synthetic fixture project for those scenarios.

## 2. Architectural & Domain Changes

### 2.1 Data flow

```text
App.tsx ── observation (ObservationModel), connection state, workspace path, open(path) ──► WorldLayout ──► City
City:  city.ts (pure)  observed tree ──► levelOf / objectOf / roleOf / words / follow / activate
       page/world      useNavigation({ only: "fundamental", levelOf }) ──► Scene, BackSigns, Breadcrumbs (inline)
       page            level list (buttons), caption (status chip)
City ──► App: open(path) only   (the same call the Knowledge window makes: documents.open({ path }, { push: true }))
```

`City` reads only what `App` already holds. Its one outward call is `open(path)`. It adds no request, message, route or storage (FR-017, NFR-1).

### 2.2 `city.ts`: the mapping (pure, total, tested)

- **Declared once:**
  - `FUNDAMENTAL = ["knowledge", "fundamental"]`;
  - `TOWER = "show-runners"` (recognized only directly in the root, as a `directory`, with an exact case-sensitive name).
- **`cityOf(model, connection)`** decides what can be drawn and the words that go with it (§5.3). **The city is drawn only when all of these hold:**
  - `viewOf(...).showTree`;
  - the `knowledge` area is `present` with a node;
  - `fundamental` is an observed `directory` whose children are known (not unreadable, not "not read").

  **Otherwise no project object is drawn,** and the reason is stated:
  - before any state;
  - while scanning;
  - while unavailable;
  - when `knowledge/` is absent, a link or not a folder;
  - when `fundamental` is absent, a link, a file or other, unreadable or not read.

  **While the state may be out of date** (`possiblyOutOfDate`), the last state is drawn and labelled.
- **`levelOf("fundamental", path)`** returns the level's `WorldEntry` list (PD-3), or `undefined` when the path is not an enterable folder in the drawn state. This makes `useNavigation.go` refuse to enter it (BR-5). Each folder entry carries:
  - `docs`: its volume, the Markdown documents beneath it at any depth (D-3, BR-4). It counts regular files whose name ends in `.md` (case-sensitive, the rule of Story `v2/005`) and never counts what was not read;
  - `children` and `files` whose lengths make the foundation's `empty` true **only** for a folder read and holding nothing at all (FR-023, EC-15: a folder of markers is not empty);
  - `unknown` (F-6) for unreadable, not read, or holding hidden names (FR-024);
  - and, for the accessible name, whether anything beneath it is unknown ("some contents unknown": the partial figure of FR-024).

  Volumes are computed once per adopted state (one pass over the tree; at most 20,000 entries).
- **`objectOf(item)`:**
  - the sign gives `city-sign` (`{ city: "fundamental", name: "FUNDAMENTAL", directory: "knowledge/fundamental" }`);
  - the root's `show-runners` folder gives `observation-tower`;
  - a non-Markdown file, a link or another type gives `file-marker`;
  - everything else is `undefined`, which draws the generic building or billboard.

  **`roleOf(item)`:** `sign`, `folder` or `file`.
- **`activate(item, state)`:**
  - an enterable folder gives `{ enter: path }`;
  - a Markdown billboard gives `{ open: path }`, where the path is the entry's real path, never its display name;
  - the sign, a marker, an empty folder and an unknown folder give `none` (FR-003, FR-023, FR-024).
- **`displayName(name)`** (FR-006, BR-7) replaces each C0 or C1 control character and each bidirectional formatting character (U+061C, U+200E, U+200F, U+202A to U+202E, U+2066 to U+2069) with U+FFFD, for display only. Ids, paths and opening always use the real name. Wherever a name sits inside a sentence of HTML, it is also isolated with `<bdi>`.
- **`follow(drawn, next, place)`** is the continuity rule of PD-5. It returns the new path, the anchor's new index, the selection, and the words for a vanished place or a vanished city.
- **Totality (NFR-4):** every exported function catches its own failure and answers "no city" with a neutral sentence. A malformed shape cannot reach it anyway, because `reduce()` shape-checks every node.

### 2.3 The foundation additions (`apps/studio/src/page/world/`)

| | Where | Addition (optional; the default keeps today's behavior) | For |
|---|---|---|---|
| F-1 | `useNavigation` | `only?: CityId`: start in that city and never travel (edges report no neighbour, so a push only stretches and springs back; keys at the root's edges move nothing beyond the ends) | FR-013, AC-015, D-1 |
| F-2 | `useNavigation` | `center(index, animate)` (the keys' existing move to an index); `reset()` (root level without a turn, memory and selection cleared); `atRest` (state, true when no turn, carousel tween, spring or drag is in progress; it flips once at the end of a movement, so nothing is scheduled at rest) | PD-5, PD-7, FR-019, FR-022 |
| F-3 | `Breadcrumbs` | `inline` (the container places it), as `SeasonSwitch` already has | PD-10 |
| F-4 | `FloatingWindow` | `collapsed`: only the title bar is shown, at its own height, with no resize handles; the rectangle is kept for the restore; still moved by the title bar | D-4, FR-027 |
| F-5 | `WorldBoundary` | `fallback` (drawn in the failed state) and `resetKey` (a change clears the failed state) | FR-026, NFR-4, AC-027 |
| F-6 | `geometry` + `pastel/building` + `lights.doorOf` | `WorldFolder.unknown` passed to `Placed.unknown`; the building draws DEP-1, with no door and no lit window when `unknown` | FR-024, PD-8 |
| F-7 | `Scene` | a `<title>` with the item's name on every interactive item (the full name on hover) | FR-006 |
| F-8 | `useNavigation` | `ignoreKeysIn` is already an option; Studio passes its own selector (no change to the hook) | FR-014 |

F-8 is listed only to say that it needs no change. Seven additions change code. The existing foundation guard stays as it is: no reserved name or path, only React and its own files.

### 2.4 What stays untouched

- **Code:** `packages/*`, `apps/cli`, `apps/studio/src/server`, `apps/studio/src/shared`, the observation's model and its reducer, the document controller and workspace, the terminal and the theme.
- **The Sandbox:** all of `apps/sandbox`.
- **Records:** Story 006's files and the methodology resources.
- **Dependencies:** none is added (NFR-7).

## 3. Database & Persistence Changes

None. The position in the city, the selection, the collapse, the window rectangles, the season and the cloud are **page memory only** (FR-027, assumption (b)). A reload returns to the root level, with the document restored from `#doc=` as today.

## 4. API & Backend Changes

None. There is no new route, message type, header or content-security-policy change. The city's only outward effect is the existing document `open` call.

## 5. User Interface Changes

### 5.1 The world (FR-001 to FR-015, FR-028)

- **The city:** while the city can be drawn, the world is Fundamental's city on the approved planet, with the approved values (`approved.layout`, the turn, the carousel).
  - At the root: the sign, then the folders as skyscrapers (the root's `show-runners/` as the tower), then the Markdown documents as billboards and the other entries as markers.
  - Around and beyond it: the open country (`wilderness`).
- **Input:**
  - the pointer, wheel and drag go to the world's SVG;
  - the windows and the cloud stay above it and keep their own input;
  - the keys are taken only when the focus is not in a window, the cloud, a field, a dialog, the terminal or the level list (the level list handles its own keys).
- **Activation:**
  - **Entering:** activating an enterable skyscraper enters it with the approved turn.
  - **Leaving:** the breadcrumbs (the first chip is "Fundamental", then the exact display names) and the back sign leave the level. Each level's position is remembered for the life of the page (by index, as in the baseline).
  - **Opening:** activating a billboard calls `open(path)`. The document window decides the rest with its existing words (FR-016). The open billboard is drawn selected (`openFileId` is the workspace's path).
  - **Inert:** markers and the sign do nothing when activated.

### 5.2 Studio's page (FR-026, FR-027)

- **The world:** `WorldLayout` replaces its memoized open-country layer with `<City>`. `City` is memoized on its inputs (the drawn tree, the status, the connection state, the open path, the theme, the season and the viewport), so terminal output does not redraw the world (Story `v2/007` R-4).
- **The Knowledge window:** collapsed by default, with the control of PD-10. Everything else in it is unchanged, the sentence "Documents open from the project view…" included (FR-026 changes nothing in it).
- **At 1280 by 800, at first load:**
  - the collapsed Knowledge bar sits in the top-left region above the planet's middle;
  - the root level begins with the sign at the vertical middle, its entries continuing downward;
  - the document window stays at the right (42 %), beyond the buildings' tips (at most 25 % of the width plus the planet's 150 px);
  - the cloud and its caption stay in the sky.

  So the planet, the sign and the bases of the first level are uncovered (AC-028). Below 900 CSS pixels, the arrangement of Story `v2/007` applies, and the caption sits above the bottom bar of controls.
- **The failure boundary:** `City`'s drawing and its controls are inside `WorldBoundary` (F-5). Its fallback is today's open-country scene. It resets when the next state is adopted. Navigation state lives outside the boundary, so a reset keeps the user's position. Every capability region stays a sibling of the boundary.

### 5.3 The words (FR-020 to FR-022, FR-024, FR-025; existing vocabulary reused)

| Situation | The caption says | Drawn |
|---|---|---|
| Before any state / scanning | `viewOf().status` ("Waiting for Studio…", "Reading the project's knowledge folder…") | no project object |
| Unavailable (either reason) | `viewOf().status` (the existing sentence) | no project object |
| Possibly out of date (not current, an update not applied, the connection lost, Studio stopped) | "Possibly out of date." + `viewOf().possiblyOutOfDate` | the last drawn state |
| `knowledge/` absent, a link or not a folder; `knowledge/fundamental` absent, a link, not a folder, unreadable or not read | "No Fundamental city: `knowledge/fundamental` is …" with the presence words or `describe()` | open country |
| Fundamental read and empty | "`knowledge/fundamental` has no entries." | the sign only |
| The root holds hidden names | "N entries cannot be shown." | the known entries |
| The current level holds the tower and its contents are unknown (C-3) | "`show-runners`: contents not readable." (or "not read: limit reached", or "N entries cannot be shown"), with the words of `describe()` | the tower, dark |
| The observation is `incomplete` | "Not everything was read (the observation's limit was reached): folders marked not read cannot be entered, and heights count only what was read." | the state |
| The user's place vanished | "`<name>` is no longer there." (until the next navigation) | the nearest existing ancestor |

When the area is not observable, the sentence reuses the observed view's fixed presence words (AC-023). The sentences are `role="status"` (polite), in words, and never in colour alone.

## 6. Cross-Cutting Requirements

### 6.1 Entry condition

At Implement entry, record the following in the implementation log:
- the commit (the PO's working tree at that point);
- a **baseline run** of Studio's page suites (`apps/studio/test/page/**` and `boundary.test.ts`) and of the Sandbox's suite, through the reporter. That run is the point of comparison for "no expectation weakened".

The agent commits nothing without the PO's authorization.

### 6.2 Constitutional obligations

| Obligation | How it is met | Checked by |
|---|---|---|
| Filesystem truth | only observed entries are drawn; the unknown is never empty; the words say what cannot be shown; no default or remembered entry | VC-01, VC-03, VC-04 |
| Methodology authority | the foundation recognizes nothing; `knowledge/fundamental` and `show-runners` appear once, in `city.ts` | VC-08 |
| Knowledge integrity | the world writes nothing; its one call is `open(path)` | VC-08, VC-01 (`activate`) |
| Local-first, version-control independence | no network, storage or Git in the new modules | VC-08 |
| Sandbox isolation | the foundation's additions are optional; the Sandbox is unchanged and its suite passes | VC-07, VC-11 |
| Shared Core, project isolation | no server or Core change | VC-13 |
| Distribution integrity | same page files; no new dependency | VC-13 |

### 6.3 Data, classification, registries

- **Data:** the names and structure of `knowledge/fundamental`, already held by the page. Classification: `none` (BR-10). No document content is handled by the world.
- **Registries:** no Issue or Release Blocker is registered by this plan.
  - `Q-007`, `Q-013` and `RB-002` (browsers, VoiceOver, hostile output) are carried into the verification statement unchanged.
  - The known failures of the full run (`Q-011`, `Q-012`, `Q-014`, `Q-017`, and `tests/status/FLAKY.md`) are expected and are not this Story's.
- **Recorded evidence inspected:** the latest results of `world-layout.test.tsx`, the page world guards and `observation-render` are passes at `c461a41` (Story `v2/007`). Their earlier failed attempts are history in the *Failed attempts* section.

### 6.4 Assertion change register (planned)

Each change is recorded in the implementation log with its reason. **No assertion is weakened.**
- **`world-layout.test.tsx`, "draws nothing for the project in the world…":** superseded by FR-001 and FR-004. It becomes "draws exactly the observed city, and nothing for the project when no city can be drawn". The no-tuning-control, no-slider, no-index-link and no-mock-text assertions stay.
- **The Knowledge window's expectations:** extended. Its content is unchanged, it now starts collapsed, and it has the collapse control.
- **Any assertion that the whole world layer is `aria-hidden`:** narrowed to the scene's drawing, because the level list, the breadcrumbs, the caption and the back sign are now exposed (FR-014, FR-026).
- **The page-inventory guard's file list** gains `city.ts` and `City.tsx`.

### 6.5 Delivery boundaries (input for `/rdd-tasks`, not the decomposition)

- **Parent slice 1: the city drawn and navigable; documents open.**
  - `city.ts` (levels, volumes, ids, names, objects, roles, activation, `cityOf`);
  - F-1, F-3, F-4, F-6, F-7;
  - `City.tsx` with the pointer and wheel input, the breadcrumbs and the back sign;
  - D-4 and PD-10;
  - DEP-1;
  - `open(path)`;
  - the fixture script.

  **Gate:** VC-01, VC-02, VC-05, VC-06 and VC-07 (the slice's parts), plus Studio's existing page suites. By the PO: **SC-001** and **SC-002**.
- **Parent slice 2: truthful and live.**
  - F-2 (`atRest`, `reset`), `follow` and the adoption at rest (PD-5);
  - the caption and the words of §5.3 (PD-6);
  - F-5 and the fallback.

  **Gate:** VC-03, VC-04, VC-06 (status), VC-07 (F-5). By the PO: **SC-003** and **SC-004**.
- **Parent slice 3: every way to operate, and the closing checks.**
  - The level list and its visible focus (PD-7, DEP-2), `center`, Studio's key selector;
  - the guards;
  - the measurement;
  - the full run, with the PO's agreement;
  - the distribution checks, the page size and the verification statement.

  **Gate:** VC-08 to VC-13. By the PO: **SC-005** and **SC-006**.
- **Reconcile impact (prepared, not applied here):**
  - `product/visual-world.md` and `technical/visual-world.md`: the world draws Fundamental, takes input and is exposed through the level list; the foundation's additions; DEP-1, DEP-2 and the caption.
  - `product/studio.md` and `technical/studio.md`: the composition and the collapsed Knowledge window.
  - `testing/test-infrastructure.md`.
  - `technical/build-and-tooling.md`: the page size.
  - `technical/project-observation.md`: expected unchanged.

## 7. Test Scenarios & Verification (Pre-Implementation QA Gate)

### 7.1 Classification

**User-Facing Feature / Multi-Step Flow:** 3 to 6 scenarios, here **6**. They are by-hand behavioral contracts executed **by the PO** in their browser, recorded in `tests/status/TEST-STATUS-by-hand.md` with the browser and its limits. They are not agent exploration.

Required automated layers:
- typecheck;
- unit tests (the pure rules of `city.ts` and of the foundation's additions);
- component tests (static render);
- guards.

No browser driver and no DOM library are added (NFR-7). Hook behaviors in a browser (focus, rest, timing, pointer) are covered by the scenarios.

**The fixture** (`apps/studio/test/fixtures/city-fixture.mjs`, test-only, not shipped) builds an initialized project, in a directory the PO chooses, holding these shapes:
- `knowledge/fundamental` shaped like today's (README and four folders);
- `show-runners/` with documents at the root, and `technical/show-runners` nested;
- folders with 0, 1, 5, 10 and 20 nested documents;
- a ten-level nesting and a 1,000-entry level;
- an empty folder, a folder of markers only, a mode-000 folder;
- `.txt`, `.DS_Store`, `X.MD`, `notes.md` as a folder, a link, a FIFO;
- hostile names: the longest name the volume allows (255 bytes of UTF-8 on APFS), U+202E, a newline, a control character, `%`, `#`, `?`;
- `.env.md`, a Markdown file above 2 MiB and a non-text `.md`.

**Every fixture is valid on the volume (C-2).**
- **Name length:** no name is longer than the filesystem accepts.
- **One entry per path:** no two entries share a path, and on the default case-insensitive volume no two names differ only in letter case. The root's `show-runners` as a file or as a link is therefore not built beside the folder. SC-002 reaches it by **replacing** the folder (a swap a terminal command makes). `Show-Runners` beside `show-runners`, and the two case-only names of AC-002, are covered on model fixtures.
- **Development-copy files:** none is named (the `tools/methodology` guard).

**What the model fixtures cover, and why:**
- **For convenience:** the 20,000-entry and 32-level bounds (AC-014). macOS can hold them on disk, but building them by hand is slow.
- **Because the volume's name limit forbids it:** AC-006's 300-character name, which exceeds APFS's 255-byte limit. On disk the fixture uses the longest valid name.
- **Because the volume cannot hold them:** names that are not valid UTF-8, which APFS refuses.
- **Because the default volume cannot hold them together:** case-only pairs.

### 7.2 Scenarios

### SC-001: Fundamental as a city: navigate, enter, open [Happy Path]
- **Target Surface:** `rdd studio` from the built repository, in the PO's browser on macOS, on (a) this repository and (b) the fixture project.
- **Precondition:** Studio started on the project. The page is loaded at 1280 by 800 or larger, with no document open and the theme Light.
- **Steps:**
  1. Look at the first scene.
  2. Scroll the root level with the wheel, a drag and the arrow keys; hover several skyscrapers.
  3. Enter `product` (in the repository) or the ten-level chain (in the fixture), down to the bottom; come back by an ancestor chip, then by the back sign.
  4. Click a billboard, edit it in Source and wait for it to save; click another billboard.
  5. Expand the Knowledge window, collapse it, then reload the page.
- **Expected Result (Pass/Fail Oracle):**
  - **The first scene (step 1):**
    - the sign reads "FUNDAMENTAL" with `knowledge/fundamental` beneath it;
    - (a) shows exactly four skyscrapers and one billboard, labelled with their exact names, with no count, excerpt or date;
    - the Knowledge window is collapsed to its title bar, and no window covers the planet, the sign or the bases.
  - **Navigation (steps 2 and 3):**
    - the nearest object settles in the middle;
    - selected windows light and stay lit through scrolling;
    - heights follow the volumes, and the facades vary;
    - every level shows exactly its own folders and documents;
    - the turn is the approved one;
    - a chip returns directly to its level, and each level comes back at the position it was left at.
  - **Documents (step 4):**
    - the document opens in the existing window, with Preview and Source and saving as before;
    - the world does not move;
    - the second click replaces the document;
    - the open billboard is shown selected.
  - **Collapse and reload (step 5):**
    - the window's content is unchanged after the restore;
    - after the reload: the root level, the document restored from the address, the Knowledge window collapsed again.
  - **(a) by eye:** the root's `show-runners`, if present, is the tower. In this repository there is none, so the tower is checked in SC-002.

### SC-002: The rules of the drawing: heights, facades, the tower, empty and unknown [Edge Case]
- **Target Surface:** as SC-001, on the fixture project.
- **Precondition:** the fixture as built. The mode-000 folder is unreadable.
- **Steps:**
  1. At the root, look at the folders of 0, 1, 5, 10 and 20 documents and at `show-runners/`.
  2. Hover the tower, the empty folder, the markers-only folder and the unreadable folder; try to enter each; click a `.txt` marker and the link.
  3. Enter `technical`; look at its `show-runners` folder.
  4. Switch to Dark and cycle the four seasons.
  5. Back at the root, with a terminal: make the root's `show-runners/` unreadable (`chmod 000`), then readable again; then replace it by a file of the same name, then by a link of the same name, then restore the folder.
- **Expected Result (Pass/Fail Oracle):**
  - **Heights (step 1):** in the proportion of the volumes; the 0 and 1 folders at the minimum height; the 20 folder the tallest; the tower at its approved height.
  - **The tower (step 2):** lights and enters, showing its documents.
  - **The empty folder (step 2):** stays dark when hovered, has no door and does not enter.
  - **The markers-only folder (step 2):** lights and enters.
  - **The unreadable folder (step 2):** is drawn as DEP-1 (visibly unlike the empty folder), does not enter, and its state is said in words.
  - **Markers (step 2):** clicking a marker does nothing.
  - **The nested name (step 3):** `technical/show-runners` is a generic skyscraper.
  - **Theme and seasons (step 4):** recolor every facade without changing which facade any folder has.
  - **The tower's states (step 5):**
    - while unreadable, the tower keeps its geometry, stays dark, does not enter, and **the caption visibly says** "`show-runners`: contents not readable" (C-3);
    - readable again, it lights and enters, and the sentence is gone;
    - as a file it is a marker, and as a link a marker, with no tower and no caption sentence;
    - restored as a folder, it is the tower again.
  - **The departure:** DEP-1 is confirmed by the PO's eye here.

### SC-003: The city follows the disk without losing the user [Edge Case]
- **Target Surface:** as SC-001, on the fixture project, with a terminal (Studio's cloud, or the macOS Terminal) in the project.
- **Precondition:** the user three levels deep in the chain, with a billboard selected, the level scrolled to its middle and a document of that level open. The timings below are observed with the world **at rest**: no latency is claimed while the user keeps scrolling or dragging (C-1).
- **Steps:**
  1. In another folder, add and delete Markdown files; rename a sibling folder of the current level.
  2. Add 20 Markdown files deep under a folder of the current level.
  3. Start entering a folder; while the turn runs, have a prepared command create a file in its destination.
  4. Rename the folder the user is in (`mv`).
  5. Delete the open document's file; restore it.
  6. Copy a 2,000-file tree into a folder of the root level in one command.
- **Expected Result (Pass/Fail Oracle):**
  - **Changes elsewhere (step 1):** the level, the selection and the open document stay; the anchor keeps its place. The renamed sibling disappears and reappears under its new name, with the shift of PD-5 only.
  - **Heights (step 2):** that folder grows within about a second, and every height rescales if it becomes the largest.
  - **During a turn (step 3):** the turn completes uninterrupted, and the new file is present once the level is at rest.
  - **The place vanishes (step 4):** within about two seconds, the user is turned to the nearest existing ancestor and the caption says that the old name is no longer there. No object of the old folder remains.
  - **The open document (step 5):** the window says *No longer on disk*; the billboard disappears and reappears.
  - **The bulk copy (step 6):** one change of the city, with no flicker of partial levels and no freeze.

### SC-004: Honest when Studio, the connection or the project is not current [Offline]
- **Target Surface:** as SC-001, on the fixture project.
- **Precondition:** the user two levels deep, a document open with an unsaved edit.
- **Steps:**
  1. Stop Studio (Ctrl-C).
  2. Restart Studio and reload.
  3. Rename `knowledge/fundamental` to another name.
  4. Rename it back.
  5. Make `knowledge/fundamental` a link to a folder elsewhere, then restore it.
  6. Empty `knowledge/fundamental` (move its entries out), then move one back.
- **Expected Result (Pass/Fail Oracle):**
  - **Studio stops (step 1):** the city stays; the caption says, in words, that it is possibly out of date because Studio has stopped; the unsaved text stays.
  - **Restart (step 2):** while the first examination is under way, the caption says that the project is being read and no folder is drawn. Then the city stands at its root.
  - **Fundamental renamed (step 3):** no city is drawn; the caption says that `knowledge/fundamental` is absent; the user is no longer inside anything.
  - **Fundamental back (step 4):** the city reappears without a reload, at its root.
  - **Fundamental a link (step 5):** no city, and the caption says it is a link.
  - **Fundamental empty (step 6):** the sign alone, with the caption saying that it has no entries. Then one object appears.
  - **Storage:** none of it stores anything (browser storage and `.rdd/` as before).

### SC-005: Keyboard, assistive names and reduced motion [Edge Case]
- **Target Surface:** as SC-001, on the fixture project. macOS "Reduce motion" is on for steps 4 and 5. VoiceOver is used only if the PO chooses; otherwise the browser's accessibility inspector is used.
- **Precondition:** the root level, nothing focused.
- **Steps:**
  1. With Tab only, reach the city; move with the arrow keys, Page, Home and End; enter a folder with Enter.
  2. Tab to the breadcrumbs and go back; return to the city and open a billboard with Enter; Tab out of the city and into the document window.
  3. In the accessibility inspector, read the level list's names and the breadcrumb path; focus the hostile names (the longest valid name, U+202E, a newline).
  4. Turn "Reduce motion" on; enter and leave a folder; scroll.
  5. Narrow the window below 900 CSS pixels and repeat step 1.
- **Expected Result (Pass/Fail Oracle):**
  - **Focus (steps 1 and 2):**
    - the focus is always visible: the focused-entry chip carries the full name and its state (DEP-2, confirmed by the PO's eye here);
    - the carousel centres the focused object;
    - Enter enters or opens;
    - focus is never trapped;
    - the arrows never act while the focus is in the document window or the terminal.
  - **Assistive names (step 3):**
    - each entry is announced with its name, kind and state;
    - the path reads "Fundamental / …";
    - the hostile names appear in full in the chip and the accessible name, with no reordering of neighbouring text and the replacement character visible;
    - the document opens by its real name.
  - **Reduced motion (step 4):** every movement reaches its end in one step.
  - **Narrow window (step 5):** the arrangement of Story `v2/007`, with the caption above the bottom bar.

### SC-006: Refusals, inert things, scale and the page's guarantees [Guard]
- **Target Surface:** as SC-001, on the fixture project, with the browser's console and storage inspector open.
- **Precondition:** the root level.
- **Steps:**
  1. Click the billboards of `.env.md`, of the file above 2 MiB and of the non-text `.md`; open `.env.md` from the Knowledge window too.
  2. Click `X.MD`, the FIFO and the link; activate them with the keyboard.
  3. Scroll the 1,000-entry level end to end; enter and leave the ten-level chain twice.
  4. Use the page for a while (season, windows, cloud).
- **Expected Result (Pass/Fail Oracle):**
  - **Refusals (step 1):** each billboard gives the document window's existing sentence for its class, and the world says nothing of its own. The Knowledge window gives the same result, and the world does not move.
  - **Inert things (step 2):** nothing opens and nothing enters.
  - **Scale (step 3):** no freeze the PO can notice. Any stutter is recorded as observed, not measured.
  - **The page's guarantees (step 4):**
    - no content-security-policy violation in the console;
    - browser storage holds only the terminal capability key;
    - no new request in the network log apart from the document reads the window makes.

### 7.3 Automated verification checks

| Check | Layer | What it shows | ACs |
|---|---|---|---|
| VC-01 The mapping | Unit (`city.ts`, model fixtures) | **What stands:** today's Fundamental shape gives the sign plus 4 folders plus 1 billboard and nothing else; the types and names of AC-002 and AC-003 map as specified (markers for `X.MD`, link, other; `notes.md` the folder is a folder); objects equal the observed entries one for one after a sequence of puts, removes and type swaps.<br>**Volumes and heights:** volumes count Markdown files at any depth only; heights through `place()` keep the ordering, equal volumes give equal heights, and the minimum holds.<br>**States:** empty, enterable and unknown per BR-5 (unreadable, not read, hidden names; the bound fixture: not enterable, no deeper level).<br>**Activation:** `activate` per kind, with a recording `open` called once, with the real path, only for a billboard. | AC-001 to AC-004, AC-007, AC-008, AC-014, AC-024 to AC-026, AC-005 (the call) |
| VC-02 Facades and the tower | Unit | The facade choice (`hashId(path) % tones`) is identical across sibling sets, volumes, orders and repeated mappings; eight names give more than one tone; theme and season keep the tone index. The tower is recognized only for the root's exact `show-runners` directory (not nested, not another case, not a file or link), and nothing for it is drawn when none is observed. | AC-009, AC-010 (the scaling rule: window rows and columns grow with length), AC-032 |
| VC-03 Status and no city | Unit (`cityOf`) | Every status, connection state and presence (AC-022, AC-023) gives the specified drawing decision and words. No folder is drawn before a state, while scanning or while unavailable. The last state is drawn and labelled when possibly out of date. An absent Fundamental is never an empty city. A level holding the tower with unknown contents gives the tower's caption sentence (C-3); a known tower, or none, gives none. | AC-004, AC-022, AC-023, AC-032 |
| VC-04 Continuity | Unit (`follow`) | **Changes elsewhere:** the level, the selection by path and the anchor's slot are kept.<br>**Changes in the level:** the PD-5 oracle (far side unchanged, one-slot shift between).<br>**Vanished place:** a vanished folder or ancestor (deleted, renamed, replaced by a file or link, unreadable) gives the nearest existing ancestor and its words.<br>**Vanished city:** gives the root, positions forgotten.<br>**While moving:** states delivered while moving are adopted once at rest (the decision function). | AC-008, AC-019, AC-020 (the rule), AC-021 |
| VC-05 Names | Unit + component | `displayName` replaces the listed characters only; ids and paths are untouched. A 300-character name is cut by the existing `fitLabel` and is complete in `<title>` (F-7) and in the accessible name. | AC-006 |
| VC-06 Composition | Component (static render of `WorldLayout` with fixtures at 1280 by 800) | **The world:** the objects of the root level (`data-role`, `data-object`, `data-name`), nothing else; no second sign and no journey (F-1).<br>**The accessible interface:** the level list's names, kinds and states; the breadcrumbs' "Fundamental" chip; the caption's words, the unreadable tower's sentence among them (C-3).<br>**The arrangement:** the Knowledge window collapsed with its control and its content present and hidden; the collapsed rectangle intersecting neither the planet's visible arc nor the sign's and first items' bases (computed with `place()`).<br>**Unchanged:** every Story `v2/007` checklist item still present. | AC-001, AC-003, AC-015, AC-016 (structure), AC-027, AC-028 |
| VC-07 Foundation additions | Unit + component | **F-1:** with `only`, the edge step reports no neighbour and never triggers.<br>**F-2:** `center`, `reset` and `atRest` with the fake scheduler, where a static render allows; nothing scheduled at rest.<br>**F-3:** `inline`.<br>**F-4:** title bar only, no handles, the rectangle kept.<br>**F-5:** the fallback in the failed state and the reset on a key change, called directly, with the structure test showing capabilities outside it.<br>**F-6:** the unknown building in both themes and four seasons, selected or not: no door, no lit window, different from empty.<br>**F-7:** the `<title>`.<br>**The Sandbox:** its suite passes unchanged. | AC-015, AC-024, AC-025, AC-027, AC-030 |
| VC-08 Guards | Guard (`boundary.test.ts`, extended) | **Reserved names:** `show-runners` and `knowledge/fundamental` appear in exactly one page source (`city.ts`), and still in no foundation file.<br>**Isolation:** `city.ts` and `City.tsx` import no connection, controller, protocol or server module, use no storage, network or `location`, and send nothing.<br>**Inventory:** the page list is updated, and each rule matches a planted sample.<br>**Existing guards:** they pass over the new files (no inline style, no HTML from text, no Sandbox import). | AC-005, AC-030, NFR-1 |
| VC-09 Nothing stored | Guard + existing tests | No storage in the new modules; the existing settings and layout tests pass unchanged. | AC-028 |
| VC-10 Measurement | Unit (DOM-free), prints `CITY-MEASUREMENT {json}` | **Timed:** mapping and `place()` plus the static render of the scene for a 1,000-entry level, a ten-deep tree, and a delivered state of thousands of changes, which gives exactly one mapping per state.<br>**Recording:** recorded as a measurement of one machine, not a guarantee. It fails only on a freeze-level value (one second). | AC-029 |
| VC-11 Studio unchanged | Existing suites | Studio's page, observation, document and terminal suites and the server, page-build and `page-bundle-csp` suites pass. Only the assertions of §6.4 change. | AC-027, AC-030 |
| VC-12 Contrast | Unit | The caption and the focused-entry chip use the chip tokens already asserted at 4.5 to 1 in both themes. The collapse control uses the window control tokens. | NFR-3 |
| VC-13 Untouched scope and package | Recorded diff + distribution tests | No change under `packages/*`, `apps/cli`, `apps/studio/src/server`, `apps/studio/src/shared` or `apps/sandbox`; `package-lock.json` unchanged; the distribution tests pass; the page size is recorded before and after. | AC-030 |

### 7.4 Traceability

| Requirement | Verification |
|---|---|
| FR-001 | VC-01, VC-06, SC-001 |
| FR-002 | VC-01, SC-001, SC-002 |
| FR-003 | VC-01, VC-06, SC-002, SC-006 |
| FR-004 | VC-01, VC-03, VC-06 |
| FR-005 | VC-01, VC-06, VC-08, SC-001 |
| FR-006 | VC-05, SC-005 |
| FR-007 | VC-01, VC-04, SC-002, SC-003 |
| FR-008 | VC-02, SC-002 |
| FR-009 | VC-07 (F-6), PD-9, SC-001, SC-002 |
| FR-010 | VC-07, SC-001 |
| FR-011 | VC-01, SC-001 |
| FR-012 | VC-06, SC-001 |
| FR-013 | VC-07 (F-1), VC-06 |
| FR-014 | VC-06, SC-005 |
| FR-015 | VC-01, SC-001 |
| FR-016 | VC-01, SC-006 |
| FR-017 | VC-01, VC-08, SC-006 |
| FR-018 | VC-01, VC-04, SC-003 |
| FR-019 | VC-04, SC-003 |
| FR-020 | VC-04, SC-003 |
| FR-021 | VC-03, SC-004 |
| FR-022 | VC-03, SC-004 |
| FR-023 | VC-01, VC-07, SC-002 |
| FR-024 | VC-01, VC-07, SC-002 |
| FR-025 | VC-03, SC-004 |
| FR-026 | VC-06, VC-07 (F-5), VC-11 |
| FR-027 | VC-06, VC-09, SC-001 |
| FR-028 | VC-02, SC-002 |

Business rules and NFRs:
- BR-1, BR-2: VC-01, VC-03
- BR-3: VC-08
- BR-4: VC-01
- BR-5: VC-01
- BR-6: VC-01, VC-04
- BR-7: VC-05
- BR-8: VC-01, SC-006
- BR-9: DEP-1, DEP-2 and PD-6, approved at SC-002 and SC-005
- BR-10: §6.3
- NFR-1, NFR-7: VC-08, VC-13
- NFR-2: VC-10, SC-003, SC-006
- NFR-3: VC-12, SC-005
- NFR-4: VC-07 (F-5), §2.2 totality
- NFR-5: VC-02
- NFR-6: VC-07
- NFR-8: §7.1
- AC-031: SC-001 and SC-002 together are the PO's visual acceptance

Every scenario maps to a parent slice:
- SC-001, SC-002: slice 1
- SC-003, SC-004: slice 2
- SC-005, SC-006: slice 3

### 7.5 Execution discipline

- **Onion per commit** (when the PO authorizes one).
  - Ring 0: Studio and the Sandbox (typecheck, lint, tests).
  - Ring 1: `city` and the new foundation tests.
  - Ring 2: the distribution tests and `tools/methodology` (its guard scans every workspace's tests).

  Expected well under ten minutes.
- **The full `npm test`:** once, at slice 3, with the PO's agreement.
- **Circuit breaker:** two failed attempts per failing test, then stop (TEST_METHODOLOGY §4).

## 8. Risks & Mitigations

- **R-1 Hook behavior has no automated browser test.** This covers adoption at rest, roving focus and the key selector.
  - *Mitigation:* every rule is a pure function (`follow`, `activate`, `cityOf`, the adoption decision) and is tested. The hook only wires them. SC-003 and SC-005 observe the wiring. Adding a DOM library was rejected (NFR-7).
- **R-2 `atRest` never becomes true after a movement**, which would hold states forever.
  - *Mitigation:* `atRest` is React state that flips in the last frame of a movement (F-2), not a polled value. SC-003 steps 3 and 4 would show a stale city. While the user keeps interacting, the world deliberately waits; no maximum latency is claimed for that time (C-1).
- **R-3 Index-based positions.** Entries between the anchor and a change shift by one slot (PD-5), and a level's remembered position is an index, so a level changed meanwhile comes back near, not exactly at, its old object.
  - *Mitigation:* the PO confirms the PD-5 oracle. Exact restoration by path would be a new rule, not planned.
- **R-4 Keys taken from the terminal or the editor.**
  - *Mitigation:* Studio's `ignoreKeysIn` covers the windows, the cloud, fields, dialogs and the level list. SC-005 checks it.
- **R-5 Scale.**
  - *Mitigation:* `place()` already culls what is out of view. The mapping is one pass per adopted state, and the level list is plain buttons. VC-10 measures; SC-006 observes. No optimization is planned unless a freeze is measured (NFR-2).
- **R-6 A large `ongoing/` exhausts the observation's bound** (EC-16).
  - *Mitigation:* the `incomplete` words and the unknown state. They never say "empty".
- **R-7 Some shapes are verified on model fixtures only** (§7.1, C-2):
  - the bounds, for convenience;
  - the 300-character name, which exceeds APFS's name limit;
  - names that are not valid UTF-8, which APFS refuses;
  - case-only pairs, which the default volume cannot hold together.
  - *Mitigation:* VC-01, VC-03 and VC-05 cover them, and the verification statement says which were verified on disk and which on models.
- **R-8 Browser coverage.** Only the PO's browser is used.
  - *Mitigation:* none. `RB-002`, `Q-007` and `Q-013` stay open and are stated.
- **R-9 The departures are rejected at the gate.**
  - *Mitigation:* each is isolated (F-6 for DEP-1, the chip for DEP-2, the caption for PD-6) and can be redrawn within its slice.
- **R-10 The `tools/methodology` guard and the distribution contract** (the lessons of Story `v2/005`).
  - *Mitigation:* the fixture names no development-copy file. Ring 2 includes `tools/methodology`. The distribution suite runs at slice 3.
- **Sandbox stage:** `Skipped` (PO, 2026-12-11; PD-11).

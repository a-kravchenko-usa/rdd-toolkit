# 007-visual-world-foundation — Technical Plan

Revision 2 (2026-12-10), **approved by the Product Owner** with the clarifications C-1 to C-5 of §1.1 applied. Revision 1 was the draft the PO reviewed. Input: [01-spec.md](./01-spec.md) revision 2 (approved, decisions D-1 to D-7), the Product Owner's (PO) architectural direction given with `/rdd-plan` on 2026-12-10, and a targeted inspection of the working tree (the Sandbox's `03-world-layout`, `04-two-cities` and `05-architecture-gallery`, Studio's page, its guards and build, and Story 006's record reader). Facts below were observed in the code; where the code and the Sandbox README disagree, the code is the baseline.

No Show-Runner is configured (`knowledge/fundamental/show-runners/` does not exist). `PRODUCT_METHODOLOGY.md` holds no obligation. No `Known Behavior` decision applies.

## 1. Decisions

### 1.1 Product Owner approval (2026-12-10)

- **Approved:** the architecture of sections 2 to 5, the three parent slices, PD-1 to PD-6, PI-1 and PI-3. The contrast adjustments of DEP-5 stay subject to the PO's approval, each one, before they are applied.
- **PI-2 was revised** at the PO's direction (C-2 below).
- **Sandbox: `Skipped`.** The approved visual exploration is already complete.
- **Clarifications applied in this revision:**
  - **C-1 Recognition failure is not state failure.** An entry that is not recognized gets the generic fallback. A recognized object whose state is unavailable keeps its specialized geometry and shows a neutral or indeterminate state; it never loses its architectural identity. Applied in §2.3 and VC-08.
  - **C-2 No claim that a static server render proves client-side error-boundary behavior.** Proportionate deterministic checks plus one targeted manual browser check, with no browser testing framework. Applied in PI-2, VC-11 and SC-005.
  - **C-3 The intentional ambient and state-driven animations are preserved.** Only unnecessary idle scripted rendering is avoided. Applied in PI-1 and VC-07.
  - **C-4 The Knowledge window and the whole production layout are provisional** until the real-data integration Stories. Their scope is not expanded here. Applied in §5.2.
  - **C-5 Verification stays proportional.** Existing tests and guards are reused, the six PO scenarios are kept, and no additional testing campaign is added. Applied in §7.
- **Unchanged boundaries:** the PO commits the baseline manually before Implement, and the agent commits nothing. Story 006 stays paused and untouched.

### 1.2 The decisions as proposed

The architecture in sections 2 to 5 follows from the specification and the PO's direction. These points were genuine choices or departures, and each needed an explicit answer (approved as §1.1 records).

- **PD-1 Where the foundation lives (recommended: inside Studio's page).** The foundation becomes `apps/studio/src/page/world/`, owned by Studio. The Sandbox imports it through **one bridge file** (`apps/sandbox/src/world.ts`), the way it already imports Studio's viewer and terminal adapter. *Alternative rejected:* a new workspace package (`packages/world`). It would add a workspace entry to the lockfile, a second TSX-and-CSS library build, a new edge in the Turborepo graph, new distribution enumerations and a parallel set of guards. That cost buys nothing, because the only production consumer is the page, which already bundles everything into one script. *Consequences:* every existing page guard covers the foundation automatically (FR-023), and the dependency direction stays Sandbox → Studio (FR-004).
- **PD-2 How the approved presentation hosts the rest of Studio (OQ-3, D-3).** This is the arrangement proposed in §5.2. Its points that needed an explicit answer (approved, and provisional per C-4):
  - (a) **Observed view:** a floating window, titled "Knowledge", on the left. It has **no close control**, so the only way to open a document cannot be lost.
  - (b) **Documents:** a floating window on the right, the baseline's place and default width (42%).
  - (c) **Terminals:** the open cloud hosts the existing terminal area (tabs, "New terminal", status line, confirmation). The placeholder's plus opens the cloud and starts a terminal in one action, as in the baseline. The close puff **closes the selected terminal**, with the existing confirmation when it is not idle. The cloud collapses when the last terminal closes. *Not proposed:* a puff that collapses the cloud while sessions keep running. That would be new behavior, and it would need a new visual for "terminals running while hidden" (BR-6).
  - (d) **Identity and connection state:** a chip bar at the top left, in the breadcrumb chip language.
  - (e) **Theme control:** at the top right, beside the season switch.
- **PD-3 What the unpopulated world looks like (D-1).** Recommended: Studio shows the baseline's **open country**, at rest. This is the stretch of planet the baseline draws between the two cities: the sky, the planet with its curved horizon and cut-away edge, its longitude lines, and trees placed by the baseline's own wilderness rule. There are no signs, buildings or billboards. Studio attaches **no** wheel, drag or arrow-key handling to the world: there is nothing to scroll or enter, and arrow keys must never be taken from the terminal or the editor. The PO sees it at SC-001.
- **PD-4 The approved values are the code's values at the committed baseline (FR-007).** Five of them disagree with the Sandbox README:

  | Value | In the code | In the README |
  |---|---|---|
  | City-to-city journey | **200 ms** | "default 1.9 s" |
  | Push threshold to cross | **50 px** | "default 300 px" |
  | Default page | — | The shell's default page is `03-world-layout`, not the baseline |
  | Spacing | **108 px** (`TWO_CITIES_PARAMS`) | — |
  | Rocket size | **0.85** | — |

  The plan pins the code values, read from the commit the PO makes before Implement (D-5) and recorded there. The PO confirms them at SC-003.
- **PD-5 Departures from the baseline (BR-3, AC-027).** Each is the smallest change that satisfies a constraint of the approved specification. Each is listed in the reconcile record for the PO to accept:
  - **DEP-1 Content security policy.** The baseline writes its styles as `<style>` elements in 7 places (`Breadcrumbs`, `DocumentWindow`, `SeasonSwitch`, `CloudTerminal` ×2, and `TerminalWindow` and `TerminalCloud` of the historical page). Studio's `style-src 'self'` forbids that.
    - Static rules, keyframes and `@media` rules move to one foundation stylesheet, `world.css`. In Studio it merges into the page's single stylesheet.
    - Values that change with the theme or season are passed as CSS custom properties through React style objects. React applies them through the style object model, which the policy permits, and the baseline already does this for `DocumentWindow`.
    - **No visual change is intended.**
  - **DEP-2 Reduced motion (FR-010).** The baseline animates several transitions regardless of the preference:
    - the planetary turn (750 ms, no check);
    - the carousel settle (260 ms);
    - the edge spring-back (240 ms);
    - the window entrance keyframes (`dw-in`);
    - the lit-window fades.

    The city-to-city travel still animates for 250 ms under reduced motion. Under reduced motion, each of these will reach its end state in one step, and the travel's 250 ms becomes instant. Ambient animations (smoke, beacon) already go still there (`calm`). **This changes nothing without the preference.**
  - **DEP-3 Text size.** The chrome's fonts are pixel sizes (for example `600 13px` on chips). Studio's guarantee is relative units. They will be converted to their `rem` equivalents (13 px → 0.8125 rem). **Identical at the default text size.**
  - **DEP-4 The terminal notice in the empty state.** Studio must show the permission notice, word for word and without a click, "whenever a terminal can be opened (in the empty state …)". The baseline's placeholder cloud has no text. A small caption under the placeholder carries the notice. It is a **new visible element**, the one addition the guarantee forces.
  - **DEP-5 Contrast, if needed.** Contrast of the chrome, window and terminal-on-cloud colors is computed in both themes (§7, VC-12). Any pair below 4.5 to 1 for text, or 3 to 1 for indicators (the terminal's 16 colors against the cloud fill included), gets the smallest token adjustment, proposed to the PO and **applied only after the PO approves it**. **Unknown until computed.**
- **PD-6 Delivery order (the PO's three-step sequence).** The PO's steps 2 (transfer) and 3 (the Sandbox consumes) are done **together** in parent slice 1, as a move rather than a copy. The Studio adoption is slice 2. *Reason:* a copy-then-switch order leaves two diverging implementations between the slices, exactly what FR-001 forbids. Moving and repointing at once keeps the Sandbox building at every step. It also makes the working Sandbox experiment the **visual regression check of the transfer** before Studio adopts it. Step 1 (analysis) is §2.1.
- **PI-1 Reading of AC-025(b) (idle scheduling).** All scripted motion in the foundation goes through **one** scheduler module (`motion/animator.ts`), the only foundation source allowed to call `requestAnimationFrame`, `setTimeout` or `setInterval` (a guard). The fake-scheduler test is run on that module and on the hooks that use it, which proves:
  - nothing is scheduled at rest;
  - scheduling stops when a transition ends;
  - reduced motion ends in one step.

  **What is preserved and what is excluded (C-3).**
  - **Preserved unchanged:** the intentional animations of the baseline.
    - The ambient ones (the chimney smoke, the beacon's pulsing lamp and turning cones) are declarative SVG animations, run by the browser with no script, and drawn only for objects on screen. They are moved as they are; neither the animator nor its guard touches them.
    - The state-driven ones (the planetary turn, carousel, travel, cloud, season crossfade, and the lighting and lit-window transitions) keep their approved character and timing; only their scheduling moves into the animator.
  - **Excluded:** idle scripted work, meaning a frame loop, timer or re-render that serves neither one of those animations nor a state change.
  - **Reduced motion:** it stills both kinds, as DEP-2 says.
  - **In Studio:** no object is drawn (D-1), so no ambient animation runs there.

  A DOM test environment (jsdom) would be a new dependency, so it is not added.
- **PI-2 Reading of AC-018 (a throwing scene), revised at the PO's direction (C-2).** The world is mounted inside an error boundary (`scene/WorldBoundary.tsx`), and the capability regions are its **siblings**, outside it. Verification is in three proportionate parts, each claiming only what it shows:
  - **(a) The boundary's own logic, deterministically.** Its static `getDerivedStateFromError` turns any error into the failed state, and its `render` returns nothing in that state. Both are called directly as functions, with no rendering environment.
  - **(b) The arrangement, deterministically.** A static render of Studio's layout (with a scene that does not throw) shows that the observed view, document window, cloud and theme control are **outside** the boundary's subtree. This is a check of structure only. **It does not show client-side error behavior**, and the plan does not claim that it does.
  - **(c) One targeted manual browser check.** In SC-005, the PO turns on a Sandbox-only "simulate a scene failure" control on the active experiment. It makes the scene throw inside the same `WorldBoundary` component. The PO confirms in Safari that the world disappears while the windows, cloud and controls stay usable.

  Studio's own reaction to a real scene failure in a browser is therefore verified by construction (the same component and the sibling arrangement of (b)), not by a Studio browser run. Reconcile states this limitation. No DOM environment and no browser testing framework is added.
- **PI-3 Reading of AC-023 (a planted construct).** The guard's matching rule is exercised permanently on a **planted sample** in the test itself. A forbidden construct temporarily placed in the foundation's source is not needed. The demonstration is deterministic and stays in the suite.
- **Sandbox stage: `Skipped`** (recommended, and decided by the PO in §1.1). The visual exploration is complete, and this Story makes no visual decision (BR-6). The refactored Sandbox experiment and its gallery are the parity check (SC-003).

## 2. Architectural & Domain Changes

### 2.1 What the Sandbox actually contains (analysis)

- **The baseline is `04-two-cities` (27 files) plus 53 files of `03-world-layout`**, by its imports, followed transitively. 17 of those 53 are the four other skins, `wireframe` and the skin registry: the experiment imports them only because `defaultSkin` is exported from the registry, and it draws Pastel Isometric alone. Its direct imports from `03-world-layout`:
  - `geometry`, `skin`, `season`, `sky`, `transition`, `labelFit`, `Breadcrumbs`, `DocumentWindow`, `windows/*`;
  - `terminal/{cloudShape, MockTerminal, mockShell, studioTerminal}`;
  - `skins/shared/*`, `skins/pastel-isometric/*`, `skins/index`;
  - `ongoing/{shapes (the Rocket), palette (its extras)}`;
  - `folders`, `documents/samples`.

  `05-architecture-gallery` imports `04-two-cities`.
- **Structure and look are already separated** by an interface: `WorldSkin` (with `SceneContext`, `ChromeStyle`) has five implementations. The baseline uses one, Pastel Isometric.
- **The architectural objects are pure drawing functions** `(placed, ctx, …) → SVG`, built on a small solid-geometry kit (`architecture/kit.tsx`) and one material palette. **Five of them read mock data by the entry's id:**

  | Object | Mock lookup |
  |---|---|
  | `tasksStation` | `taskSlicesOf` |
  | `noticeBoard` | `openIssuesOf` |
  | `warningBeacon` | `blockerStateOf` |
  | `versionRocket`/`versionSatellite` | `versionStateOf` (via `renderSymbol`) |
  | `constructionSite`, `controlConsole`, `acceptanceCertificate` | `storyStagesOf` (via `renderSymbol`) |

  `citySign` reads the mock `cities` table. Deciding which object an entry is (`symbols.ts`) is position-and-name recognition of RDD paths. Under BR-4 that is the consumer's job, not the foundation's.
- **Navigation is a 300-line state machine inside the experiment's component** (`04-two-cities/index.tsx`, 777 lines). It covers the carousel, the planetary turn, the travel and its gesture guard, keys, wheel, drag and hover selection. It is mixed with the tuning panel, the season crossfade, the cloud phases, mock documents and the mock shell. Its pure parts are already separate and tested (`geometry`, `transition`, `track`, `cloudShape`).
- **Motion:** 11 scripted animation loops (`requestAnimationFrame`) and 5 timers, all in `index.tsx`; declarative SVG animations for the smoke and the beacon; CSS transitions in inline styles.
- **Styles:** 7 inline `<style>` elements (DEP-1). Studio's page has none.
- **Tests:** 108 tests in 7 Sandbox files. Some test only foundation logic (`seasons`, the track and cloud parts of `twoCities`, the kit parts of `architecture`). Others need the mock tree (`symbols`, `architecture`, the city parts of `twoCities`, `missionControl`, `ongoingOrbit`, `mockData`). `tests/status/TEST-STATUS.md` holds only 79 recorded Sandbox results (the `architecture` file was never recorded, and `symbols` has grown). The baseline run at Implement entry is therefore required (§6.1).

### 2.2 Module structure of the foundation (`apps/studio/src/page/world/`)

Organized by the PO's eight concerns, mostly **moved, not rewritten**. Files are merged only where they are tiny and always used together; nothing is split into finer pieces than the baseline has.

| Folder | Concern | Contents (origin) |
|---|---|---|
| `layout/` | World geometry, spatial layout, camera and scroll maths | `geometry.ts`: planet, placement, gaps, longitudes, `Placed`, `Anchor`, and the `WorldEntry` type (03; the type comes out of the mock `folders.ts`) and the open-country rule (the baseline's `wilderness`). `transition.ts`: the planetary turn's easings and turn state (03). `track.ts`: the city-to-city travel, its gesture guard and `CityId` (04). |
| `primitives/` | Shared geometric primitives | `box.ts`: the extruded box of the generic building (03 `skins/shared`). `kit.tsx`: boxes, prisms, tubes, discs, panes and glow, the objects' solid kit (04 `architecture/kit`). `text.ts`: text measuring and label fitting (03 `skins/shared/text` + `labelFit`, merged). |
| `look/` | Materials, lighting, environment, the skin | `skin.ts`: `WorldSkin`, `SceneContext`, `ChromeStyle` (03). `mix.ts`: palette blending in linear light. `lights.ts`: lit windows and doors (03 `skins/shared/windows`). `celestial.tsx`: sun, moon, stars, glows. `chromeTokens.ts`. `materials.ts`: the objects' materials (04 `architecture/palette`). `season.ts`, `sky.ts` (03). `useResolvedTheme.ts`: light, dark or system resolved live (from the experiment's `useTheme`). `pastel/`: the Pastel Isometric skin, palette (with seasons), sky, terrain, environment, building, billboard and label (03, unchanged). |
| `objects/` | Architectural objects, physical geometry, symbolism | `states.ts`: the **drawing-state vocabulary** and its pure derivations (§2.3). `catalog.tsx`: the `WorldObject` union, the `renderObject` dispatcher with its generic fallback, and the file marker (04 `symbolShapes` + the `SymbolId` set of `symbolMap`). `env.tsx`, `labels.ts`, `sign.tsx`, `rocket.tsx` (the Rocket of 03 `ongoing/shapes` with its palette extras, plus `versionRocket` of 04 `objects`), `satellite.tsx`, `headquarters.tsx`, `factory.tsx`, `site.tsx`, `cargo.tsx` (04 `architecture/terminal`), `workshop.tsx`, `tower.tsx`, `documents.tsx`, `records.tsx`, `actions.tsx` (04 `architecture/*`). |
| `scene/` | Object rendering, interaction and selection, navigation | `Scene.tsx`: the layer order (background, celestial, far scenery, far items, terrain, near scenery, ground, near items, labels), hit areas, hover and click reporting (04 `CityScene`, without the classifier). `BackRoad.tsx` (04). `useNavigation.ts`: the carousel, turn, travel, keys, wheel, drag, hover selection and per-level memory, extracted from 04 `index.tsx` with its behavior unchanged. `WorldBoundary.tsx` (new, PI-2). |
| `motion/` | Animations and transitions | `animator.ts` (new): the one scheduler, with tween, after and cancel. It is injectable for tests, and under reduced motion it jumps to the end. `useSeason.ts`: the one-second crossfade (from 04 `index.tsx`). `useCloud.ts`: the cloud's idle, opening, open and closing phases (from 04 `index.tsx`). |
| `chrome/` | Windows, cloud, controls | `window.ts`: the pure rectangle maths and the stacking hook (03 `windows/rect` + `useWindowStack`, merged). `FloatingWindow.tsx` (03). `TitleBar.tsx`: the window's title bar and controls, extracted from 03 `DocumentWindow`. `Breadcrumbs.tsx` (03). `SeasonSwitch.tsx` (04). `cloud/cloudShape.ts`: the outline, blend and stages (04 `cloud/cloudShape` + 03 `terminal/cloudShape`, merged). `cloud/Cloud.tsx`: the placeholder, the growth, the close puff and the resize rim. **Its content is given as children** (from 04 `cloud/CloudTerminal`, without `MockTerminal` and its "MOCK" label). |
| (root) | | `index.ts`: the one public entry; it imports `world.css`. `world.css`: every static rule (DEP-1). `defaults.ts`: the approved values (PD-4, FR-007), in one place. |

**What stays in the Sandbox** (experiment code, mock data, tuning, historical work):
- the experiment shells (`04-two-cities/index.tsx`, now thin; `03-world-layout/index.tsx`; `05-architecture-gallery`);
- the mock trees (`folders.ts`, `cities.ts`, `ongoing/data.ts`), mock documents and the mock shell (`documents/*`, `terminal/{MockTerminal, mockShell}`);
- the **classification** (`symbols.ts`, `SYMBOL_MAP` rows) and the **mock state tables** (`storyStagesOf`, `versionStateOf`, `openIssuesOf`, `blockerStateOf`, `taskSlicesOf`, `versionOfHub`);
- the mock document window's content;
- every tuning panel, the time-of-day slider, the guides, the index link;
- the four other skins and `wireframe` (they **implement the foundation's `WorldSkin`**), the skin registry and `WorldScene`;
- the historical concepts (`AreaPortal`, `TerminalWindow`, `TerminalCloud`, `mission/`, the rest of `ongoing/`);
- the two existing Studio bridges (`studioViewer.ts`, `studioTerminal.ts`).

### 2.3 Abstractions: only those the code already has or needs

- **Kept interface, one polymorphism point: `WorldSkin`.** It is the existing seam between structure and look, with five implementations. Production ships one (Pastel Isometric), and the historical skins stay in the Sandbox and implement it. Keeping it costs nothing and is exactly how a future Sandbox experiment varies the look **without copying** the foundation. No new interface is introduced for skins.
- **Objects take their state as an input (the one structural change, FR-003).** The five mock lookups in §2.1 become parameters, and nothing else in the drawing changes.
  - **The `WorldObject` union.** A discriminated union `WorldObject` (`{ kind: "construction-site"; stages: StoryStages | undefined }`, `{ kind: "notice-board"; open: number | undefined }`, `{ kind: "warning-beacon"; state: BlockerState }`, `{ kind: "version-craft"; released: boolean }`, …) is drawn by `renderObject` with a `switch`, as `renderSymbol` does today. No class hierarchy and no inheritance: the objects are plain functions and stay so.
  - **Recognition failure and state failure are different (C-1).** The two are kept apart at every step:

    | Case | What is drawn |
    |---|---|
    | The consumer **does not recognize** an entry (it passes no `WorldObject`) | The generic building, billboard or file marker. This is the only case where identity is generic by design. |
    | The consumer **recognizes** an entry but its **state is unavailable** (absent, unreadable, invalid or ambiguous: the consumer passes `undefined`) | The **specialized geometry**, in the object's neutral or indeterminate state, as the baseline already draws it |
    | The consumer recognizes an entry and passes a **malformed** state | Drawn as unavailable: the specialized geometry in its neutral state, never the generic building |
    | An object's drawing code **throws** with a given state | It is drawn once more with its neutral state. Only a throw in that neutral drawing too falls back to the generic building or billboard, as the last resort that keeps the entry visible. |

    The neutral states the baseline already has:
    - **Story site:** the tarp-wrapped scaffold of five covered levels, with its crane.
    - **Control console:** every lamp unknown.
    - **Notice board:** a dash, never a zero.
    - **Beacon:** a pale lens in a dashed ring.
    - **Checklist station:** blank rows.
    - **Certificate:** an empty dashed seal place.

    The objects without a state (headquarters, factory, cargo terminal, workshop and bay, tower, documents, sign, actions) have nothing to lose.

    **The one exception: the version craft.** It has no neutral drawing in the baseline: an unknown version state is drawn as the rocket, the in-development craft. Under BR-6 this Story invents no neutral craft. `undefined` draws the baseline's rocket, unchanged. Nothing in Studio draws a version in this Story (D-1). How a version whose state cannot be read should look is left as an open point for the Ongoing data Story (roadmap 016) and the PO.

    In the Sandbox, the mock lookups keep their try-and-fall-back-to-`undefined` behavior. They therefore produce the "recognized, state unavailable" case, never the generic one.
  - **The vocabulary of `objects/states.ts`** holds only drawing states:
    - the four stage states and the optional Sandbox;
    - a version in development or released;
    - registry counts, where `undefined` means unavailable and never zero;
    - task slices;
    - the blocker state `open`, `clear` or `unknown`;
    - and their pure derivations (`isFinished`, `completedFloors`, `acceptanceOf`, `lampsOf`, `planOf`).

    It recognizes no path and reads nothing.
- **Composition, not configuration, for the windows and the cloud.** `FloatingWindow` and `Cloud` take their content as children. Studio passes its real document workspace, observed view and terminal area. The Sandbox passes its mock document and mock terminal.
- **One small consumer interface for navigation.** `useNavigation` takes a `levelOf(city, path) → readonly WorldEntry[] | undefined` function. The Sandbox passes its mock tree; Stories 015 and 016 will pass the observed project. No other extension point is added: no plug-in registry, no theme engine, no generic animation framework.
- **No new runtime or build dependency** (FR-005, NFR-2): SVG, CSS and React only.

### 2.4 Dependency direction

```text
apps/studio/src/page (App, layout)  ──►  page/world  ◄──  apps/sandbox/src/world.ts (one bridge)  ◄──  experiments 03, 04, 05
                                            │
                                            └──► react only (no Core, no server, no node:, no storage, no network, no other page module)
apps/sandbox ──► page/documents (studioViewer.ts), page/terminal (studioTerminal.ts)   [unchanged bridges]
nothing in apps/studio, packages/*, apps/cli or tools/* ──► apps/sandbox                [guarded]
```

The foundation imports **nothing** from the rest of Studio's page. The Sandbox can therefore consume it without pulling in Studio's application code, and the foundation cannot reach the channel, Core or the server.

### 2.5 Story 006 and the later Stories

- **Nothing here reads records.** No Core import, no `readProjectRecords`. Story 006 stays paused and untouched, and methodology `2.2.0` stays unfrozen (D-7).
- The drawing-state vocabulary is chosen so the later Stories can map Story 006's reader **without changing a drawing**:

  | Record value (Story 006) | Drawing state |
  |---|---|
  | Stage terms `Not Started`, `In Progress`, `Awaiting Approval`, `Completed` | The four floor and lamp states |
  | `Skipped` for the Sandbox row | The unused socket |
  | Non-values `missing`, `unreadable`, `invalid`, `ambiguous` | "No information": the neutral scaffold, a dash on the notice board, the beacon's unknown state |

  Making that mapping is roadmap Stories 015 and 016, not this Story.
- **Stories 015 and 016 will:**
  - feed `useNavigation` with the observed `knowledge/fundamental` and `knowledge/ongoing` trees;
  - classify entries (their version of `symbols.ts`);
  - map records to `WorldObject` states;
  - replace the open country with real cities;
  - attach the navigation input in Studio.

  This Story leaves all of that unbuilt but ready.

## 3. Database & Persistence Changes

None. The theme stays the one stored value (`.rdd/local.json`, unchanged), and the terminal capability stays the one browser-storage key. The season, window positions and sizes, and cloud state are page memory only (FR-017, BR-8). No schema or migration.

## 4. API & Backend Changes

None. No file under `apps/studio/src/server`, `apps/studio/src/shared`, `packages/core` or `apps/cli` changes, and no protocol, route, header or content security policy changes (FR-022, AC-022).

## 5. User Interface Changes

### 5.1 The Sandbox (slice 1)

- **`04-two-cities/index.tsx` becomes a thin composition.** It builds a mock `levelOf` from `cities.ts` and maps each entry to a `WorldObject` (classifier plus mock states), with the existing try-and-fall-back semantics. It renders the foundation's `Scene`, `BackRoad`, `Breadcrumbs`, `SeasonSwitch`, `Cloud` (with `MockTerminal` and its "MOCK" label as children) and a `FloatingWindow` holding the mock document. It keeps its tuning panel, time-of-day slider, notices for mock actions and guides.
- **The other experiments:**
  - `05-architecture-gallery` draws every object in every state through `renderObject`, with explicit states.
  - `03-world-layout` and its historical concepts change **import paths only**.
  - `02`, `00` and `01` do not change.
- **Appearance and behavior are the baseline's** (FR-020). The only differences are under reduced motion (DEP-2).

### 5.2 Studio (slice 2): the arrangement (PD-2)

**Provisional (C-4).** This arrangement, the "Knowledge" window included, is **provisional** until the real-data integration Stories (roadmap 015 and 016) replace or reshape it. It is the smallest presentation that hosts Studio's existing capabilities in the approved visual language. Its scope is **not expanded** here:
- the Knowledge window hosts the existing observed view unchanged, with no new feature, filter, layout or behavior;
- no window gains a capability it does not have today.

Reconcile describes the arrangement as provisional in Fundamental, as `product/studio.md` does for the current layout.

`App.tsx` keeps every controller and all of its wiring. A new page module, `WorldLayout.tsx`, arranges the presentation (each layer is listed by back-to-front order):

1. **The world layer.** A fixed, full-viewport `Scene` with no items and the open country (PD-3). It is inside `WorldBoundary`, decorative (`aria-hidden`), takes no pointer events and is memoized on `(theme, season, viewport)`, so terminal output and typing never re-render it (FR-025).
2. **The identity chip bar, top left.** The project's name as the page's heading, its root, and the connection state **in words** (the existing `ProjectIdentity` and `ConnectionStatus`, restyled as chips). "Studio has stopped" and "Reconnecting" appear here as today.
3. **The controls, top right.** The season switch (baseline place) and the existing `ThemeControl` (Light, Dark, System, its note when not remembered), restyled as chips. The world's palettes follow the resolved theme. Below 900 CSS pixels the chips wrap.
4. **The "Knowledge" window, left, no close control.** It holds the existing observed view (`ProjectState`) unchanged: its status, markers, activity area, and file entries that open documents.
5. **The document window, right.** It appears when a document is open and holds the existing `DocumentWorkspace` unchanged. The baseline's window tokens and reading typography apply to its body (the baseline look), subject to DEP-5. Its close control uses a **guarded close**: a new `DocumentController.requestClose()` that reuses `open()`'s existing save-first-then-stay path. If the edits cannot be saved (failure, conflict, Studio stopped), the window stays open and says why, as navigation does today (FR-013). Today's `close()` discards without saving; it stays only for the history case it already serves.
6. **The terminal cloud, in the sky.** At the baseline place, size and timing.
   - With no session, it shows the placeholder (a button named "Open terminal"), with the notice caption under it whenever a terminal can be opened (DEP-4). Activating it opens the cloud and requests a new terminal.
   - While sessions exist, the cloud is open; after a reload it opens without animation. It hosts the existing `TerminalArea`, with its tab bar, "New terminal", notice, focus-escape help, polite status line, panels and confirmation dialog. The selected emulator sits in the cloud's masked, transparent text region, as in the baseline.
   - The close puff ("Close terminal") requests closing the selected terminal, with the existing confirmation. The cloud collapses back when the last session has ended, and focus returns to the placeholder.
   - When terminals cannot be opened (unavailable, needs restart), the placeholder is disabled and the reason appears in words in the caption.
7. **Window behavior.** The three windows share the stacking rule (the one pressed comes to the front) and the resize and viewport limits. They never leave the accessible viewport. Below 900 CSS pixels, their default rectangles take the full width and stack; their content keeps its existing single-column rules.

`studio.css` keeps its component rules (workspace, terminal area, observed view). Its page-level `main` layout rules are replaced by the arrangement above. `world.css` adds the foundation's rules, and both build into the one `assets/studio.css`.

### 5.3 What Studio does not show

Studio shows no tuning control, time-of-day slider, index link, guides, mock data, sample document, sign, building, billboard or object (BR-7, D-1). It has no world navigation input (PD-3). The foundation's objects and navigation are tree-shaken out of Studio's bundle until a later Story uses them; they still exist once, in source.

## 6. Cross-Cutting Requirements

### 6.1 Entry conditions and the baseline pin (D-5, edge case "uncommitted baseline")

Before slice 1, the PO commits the baseline. The implementation log then records three things:
- the commit identity and that `apps/sandbox` is clean at it;
- the approved values read from that commit (PD-4);
- a **baseline run** of the Sandbox suite and of Studio's page suite at that commit, through the reporter (the comparison point for "no expectation weakened"). The agent commits nothing.

### 6.2 Constitutional obligations

| Obligation | How it is met | Where |
|---|---|---|
| Sandbox isolation | Production never imports the Sandbox; the direction is Sandbox → Studio through one bridge; a guard covers sources, configurations, package files and distribution files | VC-02, slices 1–2 |
| Filesystem truth | Studio draws no object, sample or invented content (D-1) | VC-10, SC-001 |
| Methodology authority | No recognition of RDD paths or states in the foundation; classification and states stay in the consumer | VC-01 |
| Distribution integrity | Same three page files; no new third-party package; the Sandbox stays excluded | VC-15 |
| Local-first, no version control | No network, storage, remote font or Git in the foundation | VC-01, VC-13 |
| Project isolation | Unchanged; no server change | VC-16 |
| Knowledge integrity | `.rdd/local.json` handling unchanged | existing theme tests |

### 6.3 Data, classification, registries

- **Data:** no new data, no classification (`none`: the foundation handles names it is given and nothing else). Story 006's records are not read.
- **Registries:** no Issue or Release Blocker is registered by this plan. `Q-007` and `RB-002` (Studio's partial browser verification) are **neither settled nor widened**: SC-001 to SC-006 are by-hand checks in Safari, and Reconcile records what stays unverified (Chrome among it) under `RB-002`.
- `rdd validate` is unavailable (D-7); the hub's records are checked by hand against the record contract.

### 6.4 Assertion change register (planned)

Recorded in the implementation log with each change's reason. **No assertion is weakened**; each change below is a moved file, an added file name, or an input passed explicitly where it was read implicitly before:

- Studio's page-inventory guard (`test/boundary.test.ts`, the exact list of page sources) gains the foundation's file names.
- Carried Sandbox tests change **import paths only**. Where an object now takes its state as a parameter, the test passes the same mock value it read implicitly before (`architecture.test.ts`: `noticeBoard`, `warningBeacon`, `tasksStation`, the craft, the site, the console, the certificate).
- Tests that import only foundation modules move, unchanged, from the Sandbox to `apps/studio/test/page/world/`: `seasons.test.ts`, the "gesture guard" and "cloud silhouette" blocks of `twoCities.test.ts`, and the "geometry kit" block of `architecture.test.ts`. Their old identities keep their last recorded result in `TEST-STATUS.md`, and their new identities are recorded on their first run.

### 6.5 Delivery boundaries (input for `/rdd-tasks`, not the decomposition)

- **Parent slice 1: the foundation, consumed by the Sandbox (PD-6).** Steps, in this order:
  1. Move the modules of §2.2 into `page/world/` and add the bridge.
  2. Repoint `03`, `04` and `05`.
  3. Make the objects take state, and move the styles to `world.css`.
  4. Extract `useNavigation`, `useSeason`, `useCloud` and `animator`, with the reduced-motion departures.
  5. Add the foundation tests and guards.

  **Gate:** VC-01 to VC-09, VC-12 (the foundation part), the Sandbox's build, typecheck, lint and tests, and **SC-003 by the PO** (parity of the Sandbox).
- **Parent slice 2: Studio adopts the world.** Steps:
  1. Add `WorldLayout.tsx`, the windows, the cloud hosting `TerminalArea`, and the chips.
  2. Add `requestClose`.
  3. Update `studio.css`.
  4. Add the Studio tests.

  **Gate:** VC-10 to VC-14, VC-16 and VC-17, Studio's existing page and server suites unchanged, and SC-001, SC-002, SC-004 and SC-005 by the PO.
- **Parent slice 3: the closing checks.** Steps:
  1. The built-page inspection and size.
  2. The distribution checks and pack inspection.
  3. The AC-014 checklist.
  4. The AC-001 inventory and the departure list (AC-027).
  5. SC-006 by the PO.
  6. The verification statement (AC-029).

  **Gate:** VC-15 and the records.
- **Reconcile impact (prepared, not applied here):**
  - `product/studio.md`: its "provisional layout" statements are replaced.
  - `technical/studio.md`: the page's `world/`, its guards and the layout.
  - `technical/workspace-architecture.md`: the Sandbox's bridge to the page foundation; the stale Sandbox row.
  - `technical/build-and-tooling.md`: the page size.
  - `testing/test-infrastructure.md`.
  - The Sandbox README.
  - Probably a new Fundamental page describing the visual world (objects, states, symbolism), decided at Reconcile.

## 7. Test Scenarios & Verification (Pre-Implementation QA Gate)

### 7.1 Classification

**User-Facing Feature** (the Studio page's whole presentation changes): **3 to 6 deterministic scenarios**, here **6**. No test in this repository drives a browser, and the specification requires the PO's acceptance in a real browser (NFR-6). So the scenarios are **by-hand behavioral contracts executed by the PO in Safari** on macOS, recorded in `tests/status/TEST-STATUS-by-hand.md`. They are not agent exploration (TEST_METHODOLOGY §4). Required automated layers: typecheck, unit tests (pure logic), component tests (static render of markup), and guard tests. Scenario E2E automation is **not** added (it would need a browser driver, a new dependency).

**Proportionality (C-5).** The checks of §7.3 are small and mostly **extensions of what exists**, not a new campaign:
- **The guards** (VC-01, VC-02, VC-04, VC-05, VC-07's call-site rule, VC-13) are added to Studio's existing `test/boundary.test.ts` and the Sandbox's suite, reusing their source-scanning helpers.
- **The component checks** (VC-10, VC-12) extend Studio's existing page render tests and reuse the existing WCAG contrast helper of `test/page/palette.test.ts`.
- **VC-14 and VC-15** are the existing suites, rerun.
- **VC-03 and VC-16** are recorded inspections, not tests.

New test files are limited to `apps/studio/test/page/world/`: the tests moved unchanged from the Sandbox (§6.4), plus one file each for the approved values (VC-06), motion (VC-07), objects (VC-08) and the boundary (VC-11). There is no stress, load, performance or cross-browser campaign, and no browser testing framework. The six PO scenarios stay six.

### 7.2 Scenarios

### SC-001: Studio opens in the world; read and edit a document; theme and season [Happy Path]
- **Target Surface:** `rdd studio` from the built repository on a fixture project, page in Safari on macOS.
- **Precondition:** an initialized project with at least two Knowledge Markdown documents. Theme stored as Light. No terminal session.
- **Steps:**
  1. Start Studio and let the page load.
  2. Open a document from the "Knowledge" window.
  3. Switch to Source, type a line, wait for autosave.
  4. Choose Dark, then System.
  5. Choose Winter, then reload the page.
- **Expected Result (Pass/Fail Oracle):**
  - **On load:** no flash at load. The world shows sky, planet and open country, with no sign, building, billboard or object and no tuning control. The project's name, root and "Connected" (in words) are shown.
  - **The document:** it opens in the right-hand floating window, its text saved and its status words shown as before.
  - **Theme:** Dark and System apply at once to the world and every window, and `.rdd/local.json` holds the theme exactly as before.
  - **Season:** Winter crossfades in about one second. After the reload the world is summer again and nothing new is stored.

### SC-002: Terminals in the cloud [Happy Path]
- **Target Surface:** as SC-001.
- **Precondition:** as SC-001, terminals available.
- **Steps:**
  1. Read the caption under the placeholder cloud; activate the cloud with the keyboard (Tab, Enter).
  2. Run `pwd`; choose "New terminal"; switch tabs with the arrow keys.
  3. Run `sleep 100` in one tab and press the close puff; cancel; press it again and confirm.
  4. Close the remaining terminal.
- **Expected Result (Pass/Fail Oracle):**
  - **The notice:** it appears word for word under the placeholder and inside the open cloud.
  - **Opening:** the cloud grows into the terminal, which starts in the project root.
  - **Tabs:** two tabs, selection by arrow keys.
  - **Closing a running terminal:** the confirmation appears for the running one, and cancel keeps it.
  - **Closing the last one:** after the last close the cloud collapses back and focus returns to the placeholder.
  - **States:** every state is announced in words in the status line.

### SC-003: The Sandbox draws and behaves as the approved baseline [Edge Case]
- **Target Surface:** the Sandbox dev server (`#/04-two-cities`, `#/05-architecture-gallery`, `#/03-world-layout`) in Safari, beside screenshots taken from the pinned baseline commit.
- **Precondition:** slice 1 complete; baseline screenshots of the same views and states recorded at the pin.
- **Steps:**
  1. In `04-two-cities` at default settings: scroll the carousel (wheel, drag, arrow keys); hover objects; enter a Story folder and go back by breadcrumb.
  2. Push past Ongoing's end, first briefly, then deliberately.
  3. Open a rocket's document; open the cloud terminal.
  4. Cycle the four seasons in light and dark.
  5. Open the gallery and step through every object, state and theme.
  6. Open `03-world-layout` and switch its skins.
- **Expected Result (Pass/Fail Oracle):**
  - **Appearance and default values:** identical to the baseline screenshots in every compared view. The default values are the pinned ones (PD-4).
  - **Selection and lights:** a selection lights windows and stays through scrolling; an empty folder stays dark.
  - **Turn and travel:** the turn takes 750 ms. A brief push springs back; a deliberate one travels.
  - **Gallery and history:** every object in every state looks as in the baseline. The historical page still works with all five skins.

### SC-004: Studio stops and reconnects with open windows [Offline]
- **Target Surface:** as SC-001.
- **Precondition:** a document open with an unsaved edit (typed in the last second) and one terminal open.
- **Steps:**
  1. Stop Studio with Ctrl-C in its terminal.
  2. Inspect the page.
  3. Start Studio again on the same project and reload.
- **Expected Result (Pass/Fail Oracle):**
  - **After the stop:** the windows and cloud stay. "Studio has stopped" is shown in words. The unsaved text stays visible and copyable. New terminals are disabled with the reason in words.
  - **After the restart:** the page opens normally, and nothing beyond what Studio stored before exists in `.rdd/` or browser storage.

### SC-005: Reduced motion and a narrow window [Edge Case]
- **Target Surface:** as SC-001 and the Sandbox's `04-two-cities`.
- **Precondition:** macOS "Reduce motion" on; browser window at about 800 CSS pixels wide.
- **Steps:**
  1. In Studio: open and close the cloud, change the season, open a document window.
  2. In the Sandbox: scroll the carousel, enter and leave a folder, travel between the cities, look at the factory and the beacon.
  3. Turn "Reduce motion" off. In the Sandbox's panel, turn on "simulate a scene failure" (a Sandbox-only control, PI-2 (c)). Then open the document window, open the cloud terminal and change the season.
- **Expected Result (Pass/Fail Oracle):**
  - **Reduced motion:** every transition reaches its end state without animated motion (DEP-2). Smoke and beacon are still.
  - **Scene failure:** the world disappears and nothing else does. The windows, the cloud and the controls stay present and usable, with no reload.
  - **Narrow window:** in Studio the windows stay inside the viewport at full width and stacked, and every control stays reachable by keyboard with visible focus.

### SC-006: Policy, nothing lost, nothing stored [Guard]
- **Target Surface:** as SC-001, with Safari's Web Inspector console open.
- **Precondition:** a document with an unsaved edit. A second page changes the same document on disk, so the first page reaches a conflict.
- **Steps:**
  1. Use the page throughout: windows moved and resized, a season chosen, cloud opened and closed.
  2. With the conflict showing, press the document window's close control.
  3. Resolve the conflict and close again.
- **Expected Result (Pass/Fail Oracle):**
  - **The console:** it reports **no** content-security-policy violation at any point.
  - **Closing in conflict:** the first close keeps the window open and states why; no text is lost.
  - **Closing after resolving:** the second close closes it.
  - **Storage:** browser storage holds only the terminal capability key, as before.

### 7.3 Automated verification checks

| Check | Layer | What it shows | ACs |
|---|---|---|---|
| VC-01 Foundation boundary | Guard | The foundation's sources import only `react` and their own files: no Core, `node:`, server, other page module, storage, network, `fetch`, WebSocket or `location`. They contain no literal of the reserved RDD names or path patterns (`ISSUES.md`, `RELEASE-BLOCKERS.md`, `01-spec.md` and the other Story document names, `stories`, `fixes`, `show-runners`, the version and Story name patterns). | AC-002, AC-028 |
| VC-02 Production never depends on the Sandbox | Guard | No source, `package.json`, `tsconfig*`, `vite.config.ts` or `vitest.config.ts` of Studio, Core, the CLI, the schemas, methodology and agents packages or the distribution tooling, and no distribution contract file, names the Sandbox. The foundation names neither the Sandbox nor `../server`. The Sandbox's bridge exists, and experiments import the foundation only through it. Each rule also matches a planted sample (PI-3). | AC-003, AC-019, AC-023 |
| VC-03 Dependencies unchanged | Recorded check | Every `package.json` dependency set and `package-lock.json` are identical to the pinned commit. | AC-004 |
| VC-04 Page guards cover the foundation | Guard (existing, extended) | The existing page scans (no HTML-string API, no storage but the capability, no external origin, no Sandbox or server import) pass over `page/world/`. The page-inventory list is updated (§6.4). The planted-sample check exists. | AC-023 |
| VC-05 No inline style element | Guard + inspection | No `<style`, `dangerouslySetInnerHTML`, `setAttribute("style"`, `cssText` or `insertRule` in the foundation or Studio's page sources (outside the existing `style-sheets.ts` adapter). The built page passes the existing bundle and policy assertions. | AC-021 |
| VC-06 Approved values | Unit | `defaults.ts` equals the values recorded at the pin, by name. These include the layout parameters (spacing 108), the turn (750 ms, rotation 75°, in-out-cubic), the travel (200 ms, 50 px, gap 140 ms), the rocket (0.85), the cloud (45 %, 10 %, 132 px, 800 ms, fades 24/12 px), the window defaults and limits, and the season crossfade (1 s). | AC-005, AC-008 |
| VC-07 Motion | Unit (fake scheduler) | The animator schedules nothing at rest. It stops when a tween ends, and replaces a running tween cleanly (theme or season changed mid-transition). Under reduced motion it reaches the end state in one call. `useSeason`, `useCloud` and the navigation's turn, carousel, spring and travel use it. A guard shows that it is the only foundation source calling `requestAnimationFrame`, `setTimeout` or `setInterval`. The declarative ambient animations are not scheduled by script and are outside this check: they are preserved and checked by VC-08 and SC-003 (C-3). | AC-009, AC-025(b) |
| VC-08 Objects | Component (static render) | Every `WorldObject` kind renders in every state it can take, in both themes, all four seasons, and selected and not. Each render is non-empty and deterministic, and every state differs from the others where the baseline says it does.
<br>**Recognition and state are kept apart (C-1):**
<ul><li>every recognized kind with an `undefined` state, and with a malformed one, draws its own specialized geometry in its neutral state, never the generic building;</li><li>no `WorldObject` draws the generic building, billboard or marker;</li><li>a drawing that throws with a state is redrawn neutral, and only a throw there too falls back to the generic building.</li></ul>
**Animations:** the smoke and beacon animations are present without reduced motion and absent with it. | AC-006, AC-009, AC-010 |
| VC-09 Carried tests | Unit / component | The moved and repointed baseline tests (§6.4) pass with no expectation weakened, compared with the baseline run (§6.1). | AC-006, AC-007, AC-010 |
| VC-10 Studio composition | Component (static render) | Studio's layout with model fixtures shows the AC-014 checklist item by item (name, root, every connection state in words, the observed view with statuses, markers and activity, each document status, the notice word for word in the empty state and with open terminals, every terminal state, "Studio has stopped", a file entry that opens a document). The world markup contains no object, sign, label or sample text, and is `aria-hidden`. No tuning control, slider or index link is present. | AC-011, AC-013, AC-014, AC-017 |
| VC-11 World failure | Unit + component (PI-2, revised) | **(a)** The boundary's `getDerivedStateFromError` and `render`, called directly, turn an error into rendering nothing. **(b)** In a static render of Studio's layout, the observed view, document window, cloud and theme control lie outside the boundary's subtree (structure only). Neither part claims client-side error behavior; the targeted browser check is SC-005 step 3. | AC-018 |
| VC-12 Accessibility and contrast | Component + unit | Roles, names and keyboard operability: the cloud button, the close puff, the window controls, the season switch (`aria-pressed`), the breadcrumbs, the theme control. WCAG contrast is computed from the chrome, window and cloud tokens in both themes: 4.5 to 1 for text, 3 to 1 for indicators and for the terminal's 16 colors on the cloud fill. Any failure goes to DEP-5. | AC-024 |
| VC-13 Nothing stored | Guard + existing tests | No storage API in the foundation. The season and window state never reach `DocumentController.setTheme` or any settings message. The existing settings tests pass unchanged. | AC-016, AC-028 |
| VC-14 Studio unchanged | Existing suites | Studio's page tests (`render`, `terminal-render`, `documents-render`, `theme`, `observation-render` and the rest) and the server, header, page-build and page-bundle suites pass with no expectation weakened. | AC-012, AC-013, AC-015, AC-021 |
| VC-15 Package | Distribution tests + inspection | The distribution tests pass unchanged. A packed tarball holds the same three page files, nothing of the Sandbox, and no new third-party entry. The page's built size (`studio.js`, `studio.css`) is recorded before (1,294,305 and 11,739 bytes at `f987f03`) and after. | AC-025(c), AC-026 |
| VC-16 Untouched scope | Recorded diff | The Story's changed files contain nothing under `apps/studio/src/server`, `apps/studio/src/shared`, `packages/*` or `apps/cli`, and no Story 006 file or methodology resource. | AC-022, AC-025(d) |
| VC-17 Guarded close | Unit (controller) | `requestClose()`: with saved text it closes. With a failed save, a conflict or a stopped channel it stays, with the same message `open()` gives, and the text is kept. | AC-012 |

AC-001 (the module inventory with single locations) and AC-027 (departures accepted) are records written at slice 3 and checked by VC-02 and VC-04. AC-029 is the verification statement at Reconcile. The PO-observed parts of AC-005, AC-007, AC-008, AC-009, AC-010, AC-024 and AC-025(a) are SC-001 to SC-006.

### 7.4 Traceability

| Requirement | Verification |
|---|---|
| FR-001 | VC-02, VC-04, AC-001 inventory, SC-003 |
| FR-002 | VC-06, VC-08, VC-09, SC-003 |
| FR-003 | VC-01 |
| FR-004 | VC-02 |
| FR-005 | VC-03 |
| FR-006 | VC-08, SC-003, SC-001 |
| FR-007 | VC-06, VC-10 |
| FR-008 | VC-09, SC-003 |
| FR-009 | VC-06, SC-002, SC-003 |
| FR-010 | VC-07, VC-08, SC-005 |
| FR-011 | VC-08, VC-09, SC-003 |
| FR-012 | VC-10, VC-14, SC-001 |
| FR-013 | VC-14, VC-17, SC-001, SC-006 |
| FR-014 | VC-10, VC-14, SC-002 |
| FR-015 | VC-10 |
| FR-016 | VC-14, SC-001 |
| FR-017 | VC-13, SC-001 |
| FR-018 | VC-10, SC-001 |
| FR-019 | VC-11 |
| FR-020 | VC-09, SC-003 |
| FR-021 | VC-15, Sandbox gates |
| FR-022 | VC-05, VC-14, VC-16, SC-006 |
| FR-023 | VC-04, VC-02 |
| FR-024 | VC-12, SC-002, SC-005 |
| FR-025 | VC-07, VC-15, §5.2 memoization, SC-005 |
| FR-026 | VC-15 |

Business rules and NFRs:
- BR-1: VC-10
- BR-2: VC-02
- BR-3 and BR-6: DEP list, AC-027
- BR-4: VC-01
- BR-5: VC-14
- BR-7: VC-10
- BR-8 and BR-9: VC-13, VC-01
- NFR-1 to NFR-7: as their ACs

Every scenario maps to a parent slice:
- SC-003: slice 1
- SC-001, SC-002, SC-004, SC-005: slice 2
- SC-006: slice 3

### 7.5 Execution discipline

- **Onion per commit (when the PO authorizes one).** Ring 0 is Studio and the Sandbox (typecheck, lint, tests). Ring 1 is the moved and new tests. Ring 2 is the distribution tests. Expected well under ten minutes, without the terminal-heavy server suites unless slice 2 touches them.
- **The full `npm test`.** It is run once at slice 3, with the PO's agreement, given its length and the known timing issues `Q-011`, `Q-012` and `Q-014`.
- **Circuit breaker:** two failed attempts per failing test, then stop (TEST_METHODOLOGY §4).

## 8. Risks & Mitigations

- **R-1 The navigation extraction changes behavior subtly.** It is the largest move: 300 lines of refs and timers.
  - *Mitigation:* the pure parts stay as they are and keep their tests (VC-09). The hook is moved as one unit, with timers replaced one-for-one by animator calls. SC-003 compares against baseline screenshots before Studio adopts anything.
- **R-2 Styles under the policy.** The custom-property and stylesheet approach is the one `DocumentWindow` and xterm already use. Whether every browser applies `style-src` to the style object model is the same open question as Story 004's risk R-1.
  - *Mitigation:* SC-006 checks the console in Safari. Chrome stays unverified under `RB-002`.
- **R-3 The terminal inside the cloud.** It now has a transparent background over the cloud fill, so the terminal palette's checked contrast moves to a new background. The tab bar and notice must fit the cloud's text region.
  - *Mitigation:* VC-12 computes it, and DEP-5 handles failures. The cloud's minimum open size (380 × 240) stays. The notice and tab bar sit above the masked emulator region.
- **R-4 World re-rendering under load.** Terminal output re-renders `App` today.
  - *Mitigation:* the world layer is memoized on primitive props and isolated in its boundary (§5.2). The existing terminal performance tests stay in VC-14.
- **R-5 Baseline drift.** The prototype is uncommitted today.
  - *Mitigation:* the §6.1 entry condition. Values and screenshots come from the pinned commit only.
- **R-6 Test identities move.** Moved tests appear under new identities in `TEST-STATUS.md`.
  - *Mitigation:* the moves are recorded in the assertion change register, and the old records are left as they are (the reporter never rewrites them).
- **R-7 The Sandbox compiles Studio sources.** It already does through the two bridges.
  - *Mitigation:* the foundation imports nothing else from Studio (VC-01), so the Sandbox's program grows only by the foundation.
- **R-8 Narrow, zoomed or large-text windows.**
  - *Mitigation:* the existing rectangle clamps, DEP-3 and the full-width stacking rule (§5.2). SC-005.
- **R-9 A recognized object loses its identity when its state cannot be read.**
  - *Mitigation:* the C-1 rule (§2.3) and its checks in VC-08. The one baseline object without a neutral state, the version craft, is recorded as an open point for roadmap Story 016.
- **Sandbox stage:** `Skipped` (PO, §1.1).

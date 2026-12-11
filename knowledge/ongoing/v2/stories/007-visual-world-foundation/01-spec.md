# 007-visual-world-foundation — Specification

Revision 2 (2026-12-10), **approved by the Product Owner** with the decisions of section 12 (D-1 to D-7) applied. Revision 1 was the draft. Raw discovery notes: [research-notes.md](./research-notes.md). Corresponds to roadmap Story 014 (a roadmap identifier only).

## 1. Overview

The Product Owner (PO) has finished a long, informal visual exploration in the Sandbox and considers it complete. This Story **transfers the approved visual language into the production Studio** and organizes it as **one shared, reusable visual foundation** that **both Studio and the Sandbox consume**. The Sandbox's active experiment is then refactored to consume that same foundation, so that no reusable visual functionality exists twice.

**The approved baseline** (the design authority of this Story) is the Sandbox's active experiment, `apps/sandbox/src/experiments/04-two-cities/`, together with the modules of `03-world-layout` it composes, **as it stands in the working tree on 2026-12-10** (uncommitted; the PO commits it manually before Implement, D-5). Its parts: the Pastel Isometric look in light and dark; the planet with its curved horizon and cut-away edge; sky, scenery and lighting; four seasons; folders as buildings and Markdown files as billboards; the symbolic objects of RDD concepts (physical architectural symbolism) in each of their states; the carousel, hover selection with lit windows, the planetary turn when entering a folder, breadcrumbs and the city-to-city travel; the floating document window; the terminal cloud. The experiments that the active experiment does not use (the four other skins, the Ongoing 1 "Launch Site" and Ongoing 2 "Mission Control" concepts, the art directions, the blank canvas and the mock-data page) are **not** part of the baseline.

This Story adds **no real data**: binding the world to the project's Fundamental and Ongoing knowledge belongs to the subsequent Stories (roadmap Stories 015 and 016).

## 2. Problem Statement

- The approved visual language exists only in the Sandbox, an isolated, never-distributed playground of mock data. The production Studio's page still has the provisional, plain layout of Stories 002 to 005.
- The Sandbox's code is not organized for reuse. Its styles are written as inline `<style>` elements that Studio's content security policy forbids, its mock data and its tuning panels are mixed with the drawing code, and the production page cannot depend on the Sandbox.
- If the production page copied the Sandbox's code, two diverging implementations of the same visuals would exist, and the later data Stories would have to touch both.

## 3. Goals

1. Studio presents the approved visual language, preserved as approved (appearance, symbolism, navigation, animation, lighting, interactions).
2. The reusable visual functionality exists **once**, in a form that Studio and the Sandbox both consume, with production never depending on the Sandbox.
3. Every existing Studio capability, guarantee and security property survives the change of presentation.
4. The Sandbox's active experiment consumes the shared foundation and looks and behaves as before.
5. The result is small, plain and maintainable: no new application, no new dependency, no speculative abstraction, and a foundation the later data Stories can feed without changing how things are drawn.

## 4. Scope & Out of Scope

**In scope**

- The reusable visual functionality of the baseline, as one shared foundation (FR-002 lists it).
- Adopting it in the existing Studio page, in place of its provisional layout, around Studio's **existing** capabilities (identity, connection state, observed view, document workspace, terminals, theme).
- Refactoring the Sandbox's active experiment (and what it needs) to consume the foundation.
- The guards, tests and records that keep the boundaries above true; proportionate verification.

**Out of scope**

- **Real data binding** in any form: reading, recognizing or classifying real project entries as versions, Stories, documents or registries; deriving Story stage or registry state; drawing a real project as buildings or objects (Stories 015 and 016). The Machine-Readable Record Contracts (Story 006, paused before Slice 5) are neither resumed nor modified, and nothing here reads them.
- New visual design, new objects, new states, new skins, further Sandbox polishing, or any visual change not needed to satisfy a constraint of this specification.
- The experiments that are not baseline (see section 1) as features; the Sandbox's tuning panels as production features.
- Visual command execution (roadmap Story 017); release animations and persistent satellites bound to releases (Story 018); the satellite and rocket **objects** are part of the object set, but nothing here triggers or animates a release.
- Any change to Studio's server, channel protocol, security gate, content security policy, routes, Core, CLI, methodology, `.rdd/local.json` format or the exit codes.
- A new application, a new rendering technology (3D, canvas or WebGL), or any new runtime or build dependency unless the PO approves it at Plan.
- A new persisted setting, or persistence of window positions or view state.
- Touch or mobile layouts; extensive performance, stress or cross-browser verification campaigns.

## 5. User Stories

- As a **developer using Studio**, I want Studio to look and feel like the approved world, with my documents and terminals in its windows, so that the knowledge of my project is a place and not a list.
- As a **developer using Studio**, I want everything I could do before (read and edit documents, run terminals, follow the observed state, choose a theme) to work exactly as before, with the same warnings.
- As the **Product Owner**, I want the approved prototype carried over unchanged, so that what I approved is what ships, and I want to see Studio and the Sandbox draw it identically.
- As a **maintainer of the later Stories**, I want the visuals implemented once, data-agnostic and independent of the Sandbox, so that binding real data later changes only what is fed in, not how things are drawn.
- As the **Product Owner**, I want production never to depend on the Sandbox, so that the Sandbox stays disposable and out of the package.

## 6. Functional Requirements

### The shared foundation

- **FR-001 One implementation.** Studio and the Sandbox consume **one** implementation of every reusable visual functionality listed in FR-002. Neither keeps a second copy, a fork or a re-implementation of it.
- **FR-002 What the foundation contains.** At least: (a) the world environment: the planet with its curved horizon and cut-away edge, the sky, terrain and scenery, the longitude lines, the sun, moon, stars and glows, and the four seasons; (b) the light and dark palettes and the blending that produces every lighting state (day, twilight, night, lit and glowing windows); (c) the object set in the approved symbolism: the generic building and billboard, the entrance signs, and every symbolic architectural object of the baseline in each of the states it can take; (d) the navigation behaviors: carousel scrolling, hover selection with lit windows (an empty folder stays dark), the planetary turn, breadcrumbs, the city-to-city travel with its guards; (e) the floating-window chrome and its stacking and resizing rules; (f) the terminal cloud; (g) the season switch.
- **FR-003 Data-agnostic.** The foundation draws what its consumer hands it: names, whether an entry is a folder or a file, which object an entry is, and that object's state. It reads no project file, calls no server, uses no browser storage, makes no network request and interprets no methodology.
- **FR-004 Dependency direction.** Studio depends on the foundation; the Sandbox depends on the foundation; the foundation depends on neither Studio's server code nor the Sandbox; **no production code (Studio, Core, the foundation, the CLI, distribution tooling) depends on the Sandbox**. This is enforced by a guard.
- **FR-005 No new technology.** The foundation is drawn with what the baseline uses: SVG and CSS driven by the existing React. No new runtime or build dependency is added unless the PO approves it at Plan.

### Preservation of the approved visual language

- **FR-006 Appearance.** Every element of the baseline that the foundation contains looks as approved: shapes, proportions, colors in every season and in both themes, label placement (names lying along buildings, plaques, filenames cut with an ellipsis), and each object in each state. The same object in the same state looks the same in Studio and in the Sandbox.
- **FR-007 Approved values.** The values the PO settled on with the Sandbox's tuning controls are the foundation's defaults and are what Studio presents. **No tuning control ships in Studio.**
- **FR-008 Navigation and interactions.** The behaviors of FR-002(d) are preserved, including their inputs (wheel, trackpad, drag, keys), the guard that keeps the city-to-city travel from being triggered by accident, and the rule that a selection stays through scrolling until another is hovered or the directory changes.
- **FR-009 Animations.** The approved animations keep their approved character and timing: the planetary turn, the carousel, the city-to-city travel, the cloud's growth into the terminal and its collapse, the season crossfade, and the lighting transitions.
- **FR-010 Reduced motion.** When the user prefers reduced motion, every animated transition of the foundation reaches its end state **without animated motion**, and every ambient animation (for example the beacon and the chimney smoke) is shown still, as the baseline's calm state does, in Studio and in the Sandbox.
- **FR-011 Lighting.** Lighting is preserved: windows light on selection (an empty folder's stay dark), occupied buildings' windows glow at night, and the sky, planet, buildings and scenery shift together between light and dark.

### Studio adopts the foundation

- **FR-012 Studio's visual environment.** The Studio page presents the world environment and the approved window, cloud and control language **in place of** the provisional layout, reusing the existing Studio application, build and server. No new application is created.
- **FR-013 Documents in a floating window.** A document opens in a floating, non-modal window of the approved chrome (above the scene, resizable from any edge or corner, never below a minimum size or outside the accessible viewport, brought to the front when pressed, closable), hosting the **existing document workspace with its behavior unchanged** (Preview and Source, editing and autosave, statuses, conflicts, links, the theme's effect on it). Closing the window never discards unsaved text silently: the existing rule that pending edits are saved or kept applies.
- **FR-014 Terminals in the cloud.** With no terminal open, the sky holds the approved placeholder cloud with a plus (a button reachable by keyboard); activating it opens a terminal by the cloud growing into it, and closing the terminal collapses it back into the cloud. It hosts the **existing terminals with their behavior unchanged**, including several tabs (at most 16), the permission notice with its exact wording whenever a terminal can be opened, the ended, unavailable, limit and reconnecting states, and the confirmation before closing a session that is not idle. How the approved single-terminal presentation accommodates several terminals is decided at Plan (section 12).
- **FR-015 Nothing is lost.** Every capability, message and guarantee that the Fundamental knowledge of Studio states remains available in the new presentation: the project's name and root, the connection state in words, the observed view with its status and markers, the activity area, the document statuses, the terminal notice and states, "Studio has stopped", and the opening of a document from an entry of the observed view. Exact words that the product fixes (for example the terminal notice, the document status words) stay word for word.
- **FR-016 Theme.** Light, Dark and System remain the one persisted setting, stored in `.rdd/local.json` exactly as today, applied at once without a reload and without a flash at load; the world's light and dark palettes follow it.
- **FR-017 Season.** The season switch is part of the world as in the baseline; its state is held in the page only (not persisted, not a setting), and its default is the world as it has always looked (summer). Theme and the season switch are the production controls; the time-of-day slider stays Sandbox tuning (D-2).
- **FR-018 What the world shows of the project.** Until the subsequent data-integration Stories, the production world is **truthful and unpopulated** (D-1): it draws the environment (planet, sky, scenery, lighting, seasons) and **no building, billboard, sign or other object for the project**, and it contains no sample or invented content. Studio's existing observed view, presented in the new visual language, remains the way to open a document.
- **FR-019 The world is presentation only.** No Studio capability depends on the world drawing successfully: if part of the world cannot be drawn, documents, terminals, observation and the theme remain reachable and truthful.

### The Sandbox consumes the foundation

- **FR-020 Refactor.** The Sandbox's active experiment consumes the foundation. Its appearance and behavior are the baseline's, unchanged, with its mock data, its tuning panels and its other experiment-only controls remaining Sandbox code. No visual polishing or new design is introduced.
- **FR-021 The Sandbox stays the Sandbox.** It keeps mock data only, stays excluded from the distribution, and still installs, builds, type-checks, lints and tests. The experiments outside the baseline are preserved as historical experiments without further feature development (D-4).

### Constraints that hold for all of it

- **FR-022 Studio's protections are unchanged.** The content security policy, every response header, the gate, the routes, the channel, the terminal capability and the one-script, one-stylesheet build (fixed names, no inline code, no external origin, system fonts) are unchanged. The foundation adds no HTTP route, no network request, no storage, no inline `<style>` element and no style written as markup text. Any deviation required to make the baseline run under them is reported and is the PO's decision.
- **FR-023 Guards cover the foundation.** The guards that protect the page's code (no HTML-string API, no clipboard or storage access, no external address, no network module) apply to the foundation's code wherever it lives.
- **FR-024 Accessibility.** Every control through which a Studio capability is used (the cloud, the windows' controls, the season switch, the breadcrumbs, opening a document) is operable by keyboard, has an accessible name and a visible focus, and states its state in words, not by color or motion alone. Text and controls in chrome and windows keep Studio's checked contrast in both themes (at least 4.5 to 1 for text, 3 to 1 for non-text indicators). Purely decorative scenery is hidden from assistive technology.
- **FR-025 Performance.** The world must not degrade the responsiveness of terminals and documents, and must not render without purpose. **Intentional animation is not restricted:** the ambient animations and the state-driven animations already present in the approved baseline (for example the factory's chimney smoke, the warning beacon's pulsing lamp and turning cones, the planetary turn, the city-to-city travel, the cloud's growth and collapse, the season crossfade and the lighting transitions) are preserved and may run continuously or on a state change as approved. What is excluded is **unnecessary idle work**: a frame loop, timer or repeated re-render that serves neither such an animation nor a state change, and work for objects that are not on screen where the baseline does none. Reduced motion applies to ambient animations as to transitions (FR-010). Studio's server, protocol and Core are unchanged, so the recorded server-side bounds are unaffected. The page's size before and after is recorded.
- **FR-026 Distribution.** The packaged Studio contains the foundation only as part of its prebuilt page; the Sandbox stays excluded; the package statement and the distribution contract change only as far as the page's built files do, and say only what was verified.

## 7. Business Rules

- **BR-1 Filesystem truth.** Production draws no fabricated project content. Production contains no sample content (D-1); if the PO ever decides otherwise, any sample is visibly and permanently labeled and never mixed with real entries.
- **BR-2 Dependency direction.** Production never depends on the Sandbox; the foundation is the only thing the two share.
- **BR-3 The baseline is the authority for appearance.** Where a production constraint (security policy, accessibility, an existing Studio guarantee) forces a departure from the baseline, the departure is the smallest that satisfies the constraint, is reported, and is the PO's decision.
- **BR-4 No methodology reasoning here.** Deciding which real project entry is a version, a Story or a registry, or in what state a Story stands, is methodology interpretation and belongs to the data Stories (and, for records, to Story 006's reader). This Story transfers how those objects and states are **drawn**; the consumer says which to draw.
- **BR-5 Existing Studio behavior is preserved.** Only the visual presentation changes. The Fundamental knowledge of Studio stays true for everything but its statements about the provisional layout.
- **BR-6 No new design decisions.** This Story makes no visual decision: what was approved is transferred; anything new is the PO's.
- **BR-7 Tuning tools are not shipped.** The sliders, the time-of-day control and the index link of the Sandbox are experiment tooling.
- **BR-8 No new persisted state.** View state (window positions and sizes, the season, the carousel position, the open document) is held in the page's memory only. The only things stored remain the theme in `.rdd/local.json` and the terminal capability in the browser's origin storage.
- **BR-9 Local-first, no version control.** The Story adds no cloud service, account, remote font or image, and neither detects nor uses Git.

## 8. Non-Functional Requirements

- **NFR-1 Security.** The security properties of Studio's page and channel are exactly as before (FR-022). The foundation handles no secret, project content or credential of its own.
- **NFR-2 Dependencies.** No new runtime or build dependency; the lockfile changes only if the PO approves one at Plan.
- **NFR-3 Maintainability.** One implementation, named modules, no copy; the foundation is data-agnostic so the later Stories change what is fed in and not how it is drawn. No abstraction exists that the transfer does not use.
- **NFR-4 Accessibility and motion.** As FR-010 and FR-024.
- **NFR-5 Performance.** As FR-025. Figures recorded are measurements, not guarantees.
- **NFR-6 Verification proportionate to the scope.** Deterministic tests for the pure logic that moves (the carried tests of the Sandbox, with no expectation weakened), guard tests for the boundaries, inspection of the built page and of the package, and **the PO's acceptance of the visual result in a real browser** (Safari, as for Story 002). No stress, load or cross-browser campaign; no simulator-style exploratory work. Real-browser verification of Studio remains partial and Chrome unverified under Release Blocker `RB-002` and Issue `Q-007`; this Story neither closes nor widens that debt silently: whatever it leaves unverified in a browser is recorded at Reconcile.
- **NFR-7 Offline and local.** Everything the world needs ships in the page; nothing is fetched.

## 9. Acceptance Criteria

**The foundation**

- **AC-001 (FR-001, FR-002).** An inventory in the Story's reconcile record lists each reusable visual module of FR-002 with its single location, and a search of the repository finds no second implementation of any of them in Studio or the Sandbox (a guard or a recorded check).
- **AC-002 (FR-003, BR-4).** A guard shows that the foundation's sources import no Core, file-system, process, network, server or storage module and contain no recognition of real project paths or states; its inputs are only what its consumer passes.
- **AC-003 (FR-004, BR-2).** A guard fails if any production source, `package.json`, build configuration or distribution file references the Sandbox, or if the foundation references the Sandbox or Studio's server code; it passes on the final tree. The Sandbox's reference to the foundation exists.
- **AC-004 (FR-005, NFR-2).** The set of dependencies in every `package.json` and the lockfile after the Story equals the set before it, or each addition is listed with the PO's recorded approval.

**Preservation**

- **AC-005 (FR-006, FR-007).** For every element that appears in Studio's page and for every object in the Sandbox's gallery, in both themes and all four seasons, Studio's and the Sandbox's renderings show the same appearance as the baseline, and **the PO accepts this in a real browser**. The foundation's default values equal the baseline's default values (compared by test where they are code values), and Studio presents no tuning control.
- **AC-006 (FR-002(c), FR-006).** The Sandbox's architecture gallery, drawing every symbolic object in every state it can take through the foundation, shows them identical to the baseline's; the baseline's object and state tests (`symbols`, `architecture`, `seasons`) pass without any expectation weakened.
- **AC-007 (FR-008).** The carried navigation tests (the track and its guards, the geometry, the transitions) pass unchanged, and the PO confirms in a real browser that the carousel, the hover selection and lights, the planetary turn, the breadcrumbs and the city-to-city travel behave as in the baseline wherever they appear.
- **AC-008 (FR-009).** The approved durations and easings are the foundation's defaults (compared by test), and the PO confirms that the planetary turn, the cloud's growth and collapse, the season crossfade and the lighting transitions are as approved.
- **AC-009 (FR-010).** With reduced motion requested, a deterministic test of the transition logic shows each transition ending in its end state in one step and the ambient animations in their still state, and the PO confirms by setting the operating system's preference that nothing moves (no transition and no ambient animation), in Studio and in the Sandbox.
- **AC-010 (FR-011).** Carried tests of the light state (selected windows lit, empty folders dark, glow at night, blending between palettes) pass unchanged, and the PO confirms the lighting in both themes.

**Studio**

- **AC-011 (FR-012).** The built Studio page shows the world environment and the approved chrome instead of the provisional layout, with no new application, build tool or server; `rdd studio` starts as before.
- **AC-012 (FR-013).** Selecting a document opens it in the floating window, which is non-modal, resizes from every edge and corner within its limits, comes to the front on press and closes; the document workspace's existing tests (Stories 004 and 005 page-level suites) pass with no expectation weakened; closing the window with unsaved or conflicting text does not lose it silently (a test of the same rule that guards navigation today).
- **AC-013 (FR-014).** With no terminal open the placeholder cloud with a plus is shown and reachable by keyboard; activating it opens a terminal and closing the terminal collapses it back; the terminal tests of Story 004 at page level pass unchanged; the permission notice is present word for word whenever a terminal can be opened; several terminals (to the existing limit of 16) can be opened, selected and closed, and every state of Story 004 is shown in words.
- **AC-014 (FR-015).** A checklist drawn from `knowledge/fundamental/product/studio.md` (the project's name and root, the connection states, the observed view with its statuses and markers, the activity area, every document status, the terminal notice and states, "Studio has stopped", the opening of a document from an observed entry) is verified item by item against the built page by a deterministic test or a recorded inspection, with no item missing.
- **AC-015 (FR-016).** Choosing Light, Dark or System applies at once to the world and to every window; the choice is written to `.rdd/local.json` exactly as before; a page loaded in a chosen theme shows no flash; the existing theme tests pass unchanged.
- **AC-016 (FR-017).** The season switch changes the season with the approved crossfade, the choice is not written anywhere, and a reload returns to the default (summer).
- **AC-017 (FR-018, BR-1).** On a project whose `knowledge/` holds entries, Studio's world draws no object, building or billboard that does not correspond to something real, and the world draws no object for the project at all (D-1); a test or inspection shows that no sample or fabricated element exists in the built page.
- **AC-018 (FR-019).** When a deliberately induced failure prevents the world from drawing (a test with a throwing scene), the observed view, document workspace, terminals and theme control remain present and operable.

**The Sandbox**

- **AC-019 (FR-020, FR-001).** The Sandbox's active experiment imports the foundation and contains no copy of its code (checked as AC-001); its appearance and behavior are the baseline's (the PO confirms by using it; the carried tests pass); its mock data, tuning panels and index link remain in the Sandbox and are absent from Studio.
- **AC-020 (FR-021).** `npm run build`, `typecheck`, `lint` and `test` pass for the Sandbox; it holds mock data only; the distribution tests that assert its exclusion pass unchanged; the experiments outside the baseline remain as historical experiments, with no feature work (D-4).

**Constraints**

- **AC-021 (FR-022, NFR-1).** The content security policy and every response header are byte for byte those of Studio before this Story (the existing header tests pass unchanged); the build's existing assertions hold (one script and one stylesheet with fixed names, no inline code, no external origin); no `<style>` element and no markup-text style written by the foundation remains in the built page (a guard on the sources and an inspection of the built page); in the PO's real-browser run the browser's console reports no policy violation.
- **AC-022 (FR-022).** No file under `apps/studio/src/server`, `packages/core`, or `apps/cli` and no protocol or route is changed by the Story (the recorded diff of the Story's files shows it).
- **AC-023 (FR-023).** The page guards that scan Studio's page sources also scan the foundation's sources, and they pass; a deliberately planted forbidden construct in the foundation makes the guard fail (shown once during the Story).
- **AC-024 (FR-024, NFR-4).** For each control named in FR-024 a test of the rendered markup shows its role, accessible name and keyboard operability, and the PO confirms visible focus; contrast computed from the foundation's own chrome and window values meets 4.5 to 1 for text and 3 to 1 for non-text indicators in both themes; decorative scenery is exposed to assistive technology as nothing.
- **AC-025 (FR-025, NFR-5).** (a) The baseline's ambient and state-driven animations are present and unchanged in the foundation (the PO sees them in Studio where they appear and in the Sandbox, and the carried tests of their parameters pass); (b) a test with a fake frame scheduler and fake timers shows that, with the scene at rest (no input, no transition, no state change), **no frame or timer is scheduled other than by an ambient animation of the baseline**, and that nothing is scheduled by anything that is not on screen where the baseline schedules nothing; (c) the page's built size before and after is recorded; (d) the Story's diff touches nothing of the server, so the recorded server-side figures are not restated.
- **AC-026 (FR-026).** The packed package, inspected, contains the foundation only within the prebuilt page, contains nothing of the Sandbox, and has the entry changes (if any) listed and explained; the package statement and the distribution contract say only what was verified, and the distribution tests pass.
- **AC-027 (BR-3, BR-6).** Every departure from the baseline that the Story made (for example to satisfy the content security policy) is listed with its reason in the Story's reconcile record, and the PO has accepted each; there is no unlisted visual change.
- **AC-028 (BR-8, BR-9, FR-017).** After using the whole page (windows moved and resized, a season chosen, a document open) nothing new is stored in `.rdd/`, in browser storage or on disk beyond what Studio stored before; a guard finds no storage, network or version-control access in the foundation.
- **AC-029 (NFR-6).** The reconcile record states exactly which checks ran, in which browser, and which remain unperformed, claiming no real-browser verification beyond the PO's actual run.

**Coverage.** FR-001: AC-001, AC-019 · FR-002: AC-001, AC-006 · FR-003: AC-002 · FR-004: AC-003 · FR-005: AC-004 · FR-006: AC-005, AC-006 · FR-007: AC-005 · FR-008: AC-007 · FR-009: AC-008 · FR-010: AC-009 · FR-011: AC-010 · FR-012: AC-011 · FR-013: AC-012 · FR-014: AC-013 · FR-015: AC-014 · FR-016: AC-015 · FR-017: AC-016, AC-028 · FR-018: AC-017 · FR-019: AC-018 · FR-020: AC-019 · FR-021: AC-020 · FR-022: AC-021, AC-022 · FR-023: AC-023 · FR-024: AC-024 · FR-025: AC-025 · FR-026: AC-026. BR-1: AC-017 · BR-2: AC-003 · BR-3 and BR-6: AC-027 · BR-4: AC-002 · BR-5: AC-012, AC-013, AC-014 · BR-7: AC-005, AC-019 · BR-8 and BR-9: AC-028. NFR-1: AC-021 · NFR-2: AC-004 · NFR-3: AC-001 · NFR-4: AC-009, AC-024 · NFR-5: AC-025 · NFR-6: AC-029 · NFR-7: AC-021.

## 10. Edge Cases

- **The prototype's baseline is uncommitted** until the PO commits it manually before Implement (D-5). If the working tree changes before then, the baseline is what the PO approved, not whatever is on disk. The agent commits nothing.
- **A page that cannot draw** (an error in the scene, a browser without a needed capability): the world falls away and the capabilities stay usable (FR-019). Chrome is unverified under `RB-002`.
- **Narrow or small windows, zoom and larger text.** The floating windows never leave the accessible viewport or shrink below their minimum; the existing single-column rule below 900 CSS pixels and the use of relative units are accommodated at Plan.
- **Theme or season changed mid-transition** (during the planetary turn, the cloud's growth or a crossfade): the transition completes or is replaced cleanly; no half-drawn state remains.
- **The channel is lost or Studio stops while windows are open.** The windows stay; the document's unsaved text stays visible and copyable; "Studio has stopped" and "reconnecting" are shown in words; new terminals are disabled while the channel is down (existing behavior).
- **Closing the terminal window with a running program.** The existing confirmation applies; the cloud collapses only after the end is confirmed.
- **Several pages of one instance.** Each page has its own window positions and season; nothing is shared or stored; documents and terminals follow the existing multi-page rules.
- **A hidden or background tab.** Animations need not run; when the tab is visible again the world is in a correct state and the terminals resize as today.
- **An empty or half-built project.** Whatever Studio shows today for it, it still shows truthfully; the world adds no placeholder that looks like content (FR-018).
- **A hostile or very long name in the observed view.** Names remain data shown as text only; the foundation never interprets or evaluates them.

## 11. Dependencies

- **Fundamental knowledge:** `product/studio.md` and `technical/studio.md` (what must survive; the page, the content security policy, the guards; the page's "provisional layout" statements this Story supersedes), `technical/workspace-architecture.md` (the Sandbox depends on nothing and nothing depends on it; the page bundles its libraries and imports no server module and no Sandbox), `technical/build-and-tooling.md`, `product/distribution.md` and `technical/distribution.md` (the package excludes the Sandbox; the statement), `testing/test-infrastructure.md` (guards and suites).
- **Stories:** 002 to 005 (closed; their guarantees are the preservation baseline). Roadmap Story 013a (here Story 006) is the roadmap's stated prerequisite; the PO directed this Story while 006 stays paused, and this Story neither reads nor needs the contracts (it reads no records).
- **Code:** the Sandbox's active experiment and the modules of `03-world-layout` it composes (section 1; the inventory is in the research notes); Studio's page (`apps/studio/src/page/`) and its build (`vite.config.ts`, the asserted style transforms); the Sandbox's two read-only bridges to Studio's viewer and terminal adapter (their future location is a Plan matter, the direction Sandbox to Studio is unchanged by this Story unless Plan shows a reason).
- **Constitution and methodology:** the invariants Filesystem truth, Methodology authority, Sandbox isolation, Distribution integrity, Local-first and Project isolation. `PRODUCT_METHODOLOGY.md` holds no obligation, so no Product Methodology obligation applies. No `Known Behavior` decision applies. Open `Q-007` and `RB-002` bear on the verification statement only.
- **Data and classification:** the Story handles no data beyond what Studio already handles and writes nothing new; the theme in `.rdd/local.json` is the only stored value it touches, unchanged.

## 12. Decisions and Open Questions

**Product Owner decisions at approval (2026-12-10).**

- **D-1 (OQ-1, Option A).** Production presents a truthful, unpopulated visual world until the subsequent data-integration Stories: the environment, the windows hosting the real documents, the cloud hosting the real terminals and Studio's existing observed view in the new language; no building, billboard or symbol for the project and no sample content. The objects, carousel, turns and travel are complete in the foundation and are seen working in the Sandbox. Options B (a labeled sample world) and C (the real tree drawn generically now) were not chosen.
- **D-2 (OQ-2).** Theme (Light, Dark, System; the one persisted setting) and the season switch (page memory only, default summer) are production controls. The time-of-day slider remains Sandbox tuning; in Studio the lighting follows the theme.
- **D-3 (OQ-3).** How the prototype's single-document and single-terminal presentation hosts the rest of Studio is resolved during Plan (remains open until then).
- **D-4 (OQ-4).** The historical (non-baseline) experiments are preserved and receive no further feature development; none is retired in this Story.
- **D-5 (OQ-5).** The PO commits the baseline manually before Implement. The agent commits nothing.
- **D-6 (clarification of FR-025 and AC-025).** Avoiding unnecessary idle rendering does not prohibit the intentional ambient or state-driven animations already present in the approved baseline; reduced-motion behavior is preserved and extends to the ambient animations.
- **D-7 (accepted limitations and boundaries).** `rdd validate` is unavailable in this repository (it is not an initialized RDD project) and the PO accepted that limitation: the repository is not initialized merely to enable validation, and the records are checked by hand against the record contract. Story 006 remains paused and untouched, and methodology 2.2.0 remains unfrozen.

**Open at the end of Specify.** Only **OQ-3**, deferred to Plan by D-3: how the approved presentation hosts several terminals and their states and notice, the observed view and its statuses, the project's name and root, the connection state, the activity area and the document statuses and conflict choices. The prototype is silent on them; Plan proposes the arrangement within the approved language, and anything that needs a new visual idea goes to the PO (BR-6).

# 005-shared-presentation-package-and-appearance-export — Specification

- **Revision:** 4 (2026-12-17). Revision 1 was reviewed by the Product Owner on 2026-12-17; Revision 2 records the decisions D-1 to D-9 and the clarifications of that review ([§12](#12-product-owner-decisions-2026-12-17)), and is approved by it.
- **Revision 3** is the Product Owner-approved correction from the Plan review of 2026-12-17: decision PD-1 (§12.4). It amends FR-049, FR-054, NFR-004 and AC-045, and adds AC-068. Requirement identifiers are unchanged.
- **Revision 4** is the Product Owner-approved correction from the Tasks review of 2026-12-17: decision TD-1 (§12.5). It amends FR-054 and AC-050, and aligns the parenthesis of AC-060 with them, so that the product inventory may follow the approved extraction. It does not expand product scope. Requirement identifiers are unchanged.
- **Companion name:** T-2, as Landing's briefs call it.
- **Discovery:** [discovery-source-state-and-architecture.md](./discovery-source-state-and-architecture.md) (the start record R-T2 and the current architecture) and [discovery-consumer-requirements.md](./discovery-consumer-requirements.md) (Landing's consumer requirements, the token mapping and the tensions).

Every requirement is mandatory **[M]** under the Product Owner's decisions of §12; no requirement is conditional or optional, and none awaits a decision.

## 1. Overview

Studio's visual presentation is implemented once, inside Studio's page. That includes:

- the Visual World foundation;
- the two-city composition;
- the window and cloud frames;
- the Story Actions Board and the letter;
- the Markdown Preview;
- the appearance rules.

This Story extracts the reusable part into **one Toolkit-owned presentation package**. **Studio itself is built from that package**, and external presentation consumers, first of all the RDD Toolkit Landing website, consume the same package through the existing presentation release mechanism.

The principle is **one implementation, multiple consumers**. Landing must never re-create or maintain any of Studio's visual components, environmental rules, city mapping or reusable interaction behavior.

The package contains presentation and pure logic over data the consumer supplies. It holds none of Studio's real capabilities: no filesystem, network, shell, terminal process, agent, persistence or server protocol. Studio keeps all of those outside the package (`AGENTS.md` §6 *Presentation deliverables*).

## 2. Problem Statement

- **Landing has to copy Studio by hand.** Landing hand-copies Studio's season and daylight rules (`apply-appearance.ts`) and 54 base colors, and tests them against a fixture captured once at `b1ee83d`. Every Studio change silently drifts from the website.
- **Studio's presentation cannot be consumed outside the page.**
  - The foundation is a source folder inside `apps/studio`, reachable only by source-path bridges inside this repository.
  - The two-city mapping, the entries list, the board, the letter and the Preview are page modules wired to Studio's controllers.
  - The foundation touches `document` during the first render.
  - It adds a page-wide `keydown` listener and uses fixed full-screen positioning.
  - It exposes no camera or navigation control at component level.
- **The Toolkit's own Sandbox already re-implements the city composition** (`04-two-cities` with mock symbol maps): the drift this Story removes.
- **Release manifest version 1 is not ready for a presentation artifact.** It reserves the `presentation` artifact kind, the contracts `appearance`, `snapshot`, `components` and the field `studioBuiltFrom` by name only, and its tool refuses `studioBuiltFrom`. Consumers therefore cannot prove that the website and Studio share one build.

## 3. Goals

1. A presentation package that Studio's page is built from, and that contains no second copy of anything Studio draws or decides presentationally.
2. External consumers render both knowledge cities, navigate them, drive the camera and observe it, with their own synthetic data, controllers and action handlers, and with no machine capability.
3. A dependency-free appearance export (Studio's season, daylight and twilight rules and its authoritative base palette) usable in a pre-rendered page's `<head>`.
4. Versioned, validated contracts (`appearance`, `snapshot`, `components`), delivered as a `presentation` artifact through the existing release mechanism, with provenance proving that Studio was built from the same artifact (`studioBuiltFrom`).
5. Studio's existing behavior preserved, except for the changes the Product Owner approves in this specification.

## 4. Scope & Out of Scope

### 4.1 In scope

1. Extraction of the Visual World foundation, and of the shareable page presentation, into one package that Studio consumes.
2. The shared Fundamental and Ongoing city composition and data-to-world mapping.
3. The `snapshot` contract, its validation and record semantics, and its pure derivation from project files.
4. Controlled navigation, camera framing, city journey, focused-entry and transition observation.
5. Injectable clock, seasons, daylight, twilight, reduced motion and ambient-motion pause.
6. The `appearance` export and base palette.
7. Window frames, the terminal cloud frame, the pure window arrangement rules, the Story Actions Board and the letter.
8. Stage suggestions and exact command composition, without dispatch.
9. Studio's Markdown Preview and Studio's read-only Source view, each as an isolated entry loaded on demand.
10. Accessibility of the shared entries, non-drag window operations and the `Q-020` correction.
11. Entry points, pre-rendering safety, scoped styles and keyboard handling, and Content Security Policy compatibility.
12. Runtime isolation guards.
13. A Toolkit Sandbox case that consumes the package like an external consumer, and Toolkit-owned synthetic fixtures.
14. Release-tool support for the `presentation` artifact, its contracts, integrity, provenance and `studioBuiltFrom` (D-3).
15. Distribution integrity and preservation of Studio's behavior.
16. The PM-1 and PM-2 obligations of this work.
17. Real-browser verification of the package and of representative Studio journeys, automated in Chromium and WebKit within a bounded strategy.
18. The allocation of every consumer accessibility requirement between the package and the consumer, and the package's contained behavior: 320 CSS pixel containers, 200 % text, touch, non-drag carousel navigation, suspension while hidden and the ambient pause.
19. The delivery chain to Landing: a verified local integration artifact, an ordered internal release, a public-presentation decision and release, final currency and provenance verification and the handover, each release operation under its own Product Owner authorization (D-8).
20. The record of the addendum's handover and a cross-repository coordination handover for the Landing Product Owner, without modifying Landing.

### 4.2 Out of scope

- **Landing's own work:** its cinematic Home, Interactive Live Demo, sample project, narrative, simulated terminal or agent content, demo orchestration, route integration, gates, adoption or publication. Landing, ClutchBook and their repositories are not modified.
- **Studio's real capabilities, never exported:**
  - document editing, autosave and the document session;
  - live terminals, the terminal emulator body and `node-pty`;
  - command dispatch and agent execution;
  - observation of a real project and the record delivery;
  - real-project Knowledge Search;
  - Working Tree Review (its controllers, Git and the review window);
  - the server, the channel, the protocols, persistence, settings and the launch claim.
- **Deferred (D-2):** N-15 Knowledge Search presentation and Working Tree Review presentation.
- **Not changed:** any second visual implementation; unrelated Studio features; existing Release Blockers `RB-003`, `RB-004`, `RB-005`; Issues `Q-021`, `Q-022`, `Q-032` and `Q-033`; any public website change or deployment.
- **Not done by any stage:** producing an ordered presentation release implicitly (PM-2). Commits, tags, pushes, publication and deployment stay with the Product Owner; this specification grants no advance authorization for any release operation (D-8). No tag is created or pushed to work around the local-only tags (§12.3).
- **Not migrated:** historical Sandbox cases and their older bridges (`studioTerminal.ts`, `studioViewer.ts`). They are kept unless a case is next changed (brief §6); the one world bridge is re-pointed (FR-055).
- **Not covered by the release:** a `rdd` CLI build matching a release's methodology version for Landing's recordings (Landing ask A-9).

## 5. User Stories

- **US-1, Studio user.** Studio looks and behaves as before, except for the approved changes, while drawn by the shared package.
- **US-2, Landing developer.** I install one `presentation` artifact from a release directory and render both cities from my synthetic snapshot with my own handlers. I never copy Studio code or values.
- **US-3, Landing developer.** I inline `environmentAt` and import `base-palette.css`, so the website's environment and base colors are exactly Studio's at every instant.
- **US-4, Landing demo author.** I set and observe city, level and focused entry, frame the camera, play transitions between snapshots, inject time, force reduced motion and pause ambient motion, and I am told when transitions start and finish.
- **US-5, Landing demo author.** I show Studio's actual board, letter, suggestions, exact command text and Preview, and none of them can dispatch, read or store anything.
- **US-6, Landing verifier.** I verify, from the release alone, that Studio was built from the artifact I install (`studioBuiltFrom`), and that the entries I use carry no Studio infrastructure.
- **US-7, Toolkit developer.** New Visual World work happens once, in the package, and Studio, the Sandbox and consumers receive it.
- **US-8, assistive technology user.** The shared entries are operable by keyboard and single pointer, named in words, with sufficient contrast at every date and time.

## 6. Functional Requirements

### 6.1 The package and its consumption by Studio

- **FR-001 [M] One package.**
  - A single Toolkit-owned presentation package holds the reusable presentation: the foundation, the composition, the frames, the components and the pure logic of this specification.
  - It is a workspace of this repository and is never a runtime dependency of the product package.
  - It is the new workspace `@rdd-toolkit/presentation` (D-1).
- **FR-002 [M] Studio is built from it.**
  - Studio's page draws the world, and every capability exported under this specification, only through the package's public entries.
  - No second copy of an exported module remains in `apps/studio`. A guard asserts both.
  - The guard covers the world, the city composition, the frames, and each of the board, letter, suggestions, composition, Preview and snapshot production that this Story includes. For each, Studio's own use calls the exported implementation.
- **FR-003 [M] Studio's behavior is preserved.**
  - With the package, Studio shows and does what it did before: layout, objects, states, words, motion, timings, navigation, windows, clouds, board, letter, Preview, accessibility names, the Content Security Policy and every other header.
  - The only exceptions are the changes this specification approves (FR-030, FR-046) and the movement of code.
  - The approved values of `defaults.ts` stay unchanged.
- **FR-004 [M] Controllers stay in Studio.** These remain Studio code outside the package:
  - the document, terminal, command, board-dispatch, search, working-tree, connection and observation controllers;
  - the server modules and the protocols;
  - the terminal emulator, the editor and the capability store.

  Each exported component receives data and handlers through its props. It holds no connection, sends no message and reads no Studio module.
- **FR-005 [M] Separable entries.** The package exposes independently importable entries. Importing one never loads another's code, except shared internals that carry no capability. At minimum:

  | Entry | Content |
  |---|---|
  | `./appearance` | Rules and palette; no React, no dependency |
  | `./appearance/base-palette.css` | Custom properties only |
  | `./world` | The world, the two-city composition, navigation, the entries list |
  | `./windows` | Frames, the terminal cloud frame, the arrangement rules |
  | `./snapshot` | Contract types, `validateSnapshot`, and derivation |

  | `./commands` | The board, the letter, the suggestion rules and the composition rules (D-2, D-4) |
  | `./preview` | Studio's Preview, with its highlighting dependencies (D-5) |
  | `./source` | Studio's Source view, read-only (D-5) |

  `./preview` and `./source` are loaded only when the consumer imports them, independently of each other and of every other entry. Entry names are confirmed at Plan.
- **FR-006 [M] Sandbox isolation.** The package depends on no Sandbox code. The Sandbox may depend on the package. The existing guard that production never names the Sandbox extends to the package.

### 6.2 Snapshot contract

- **FR-007 [M] Snapshot content.**
  - A consumer-neutral description of a project as the world draws it.
  - **The tree:** the `knowledge/fundamental` and `knowledge/ongoing` areas and their presence state, and per entry its name, type (folder, file, link, other), size where Studio's observation carries one, and children. A folder whose contents are unknown, unreadable, not read or not showable says so.
  - **The recorded facts:**
    - a whole-records state (`pending`, `unsupported`, `failed`, `read`);
    - per version folder: status, release date, Issue and Release Blocker counts with their exactness;
    - per Story: its six stage entries in contract order and its parent-slice list;
    - the "development" information Studio's facts carry.
  - It is equivalent to Studio's `ObservationView` plus `Facts`, and carries the methodology version whose record contracts produced it.
- **FR-008 [M] Validation.**
  - `validateSnapshot(snapshot)` returns every problem, each naming the rule it breaks, in a deterministic order. It never repairs, defaults or drops a value.
  - It enforces the observation's bounds (20,000 entries, 32 levels) and each closed set.
  - It runs in a browser and in Node at build time.
- **FR-009 [M] Record semantics.**
  - A fact is a value or exactly one reason (`missing`, `unreadable`, `invalid`, `ambiguous`), or the whole records are `unsupported`, `failed` or `pending`.
  - "No information" is never drawn or reported as zero, `Not Started`, "none open" or a default.
  - Recorded states are "recorded, not verified".
  - The world draws nothing of a project from an invalid snapshot. It draws the open country with words saying why, and never a partial guess.
- **FR-010 [M] Derivation from files.**
  - The derivation and the record reading it uses are reached through browser-safe entries of Core and of the methodology package (D-6). They remain the one authoritative implementation, also used by Studio's server, and no existing record semantics or operational Core behavior changes.
  - A pure, browser-safe and build-safe function derives a snapshot from a project's `knowledge/` files (path and content, or an equivalent structured form) and a declared methodology version.
  - It applies that version's record contracts as Studio does: the same readers and the same mapping; Story 000 excluded as in Studio; an undeclared or contract-less version gives `unsupported`.
  - Given the same files, it equals the snapshot Studio produces for that project (guard).
- **FR-011 [M] Studio's snapshot.** Studio's page converts its observed view and records into the snapshot form, or uses it directly, through the package's code, so that what Studio draws and what a consumer draws from an equal snapshot are equal.

### 6.3 World, composition and navigation

- **FR-012 [M] Controlled navigation and camera.**
  - **Observe:** a consumer can observe the current city, the level path and the focused (selected) entry.
  - **Set**, through a documented interface:
    - start the journey between the cities;
    - go to a level, by one flip or by Studio's turn;
    - center or frame an entry, with or without animation;
    - reset to a city's root.
  - Reset cancels running transitions and clears per-level scroll memory.
  - The consumer can allow or disallow user navigation.
  - With no control given, navigation behaves exactly as in Studio.
- **FR-013 [M] Observability.**
  - A consumer can observe hover, selection and keyboard focus of entries, each with the entry's identity and its object kind.
  - It can observe whether the world is at rest (Studio's `atRest` rule).
- **FR-014 [M] Shared two-city composition.**
  - The package applies Studio's recognition, mapping and words for both cities: objects and states, levels and order, captions and status words, breadcrumbs, the way back, the release and actions pills, the version shortcuts and their lists.
  - It also places the action points: New Story, New Version, Report a defect, Release, Story actions and the placeholder terminal cloud.
  - Every action point calls a consumer handler, and one without a handler is not offered. Studio supplies its existing handlers.
  - The names reserved to the composition stay in one module of the package, as Studio's guard requires today.
- **FR-015 [M] Entries list and focused-entry chip (N-08).**
  - Studio's native list, one button per entry of the level in view, named by display name, kind and recorded state in words, with roving focus, is part of `./world` and bound to FR-012.
  - So are the focused-entry chip and the journey row.
  - The drawing stays hidden from assistive technology.
- **FR-016 [M] Failure containment.**
  - A drawing failure shows the open country with a sentence, as in Studio, and reports the failure to an optional consumer handler.
  - A new snapshot or a reset retries.
- **FR-017 [M] Transitions between snapshots (N-09).**
  - A new snapshot is shown as Studio shows live changes: rise, sink and slide within Studio's limits.
  - A version that changes from `In Development` to `Released` plays Studio's release sequence.
  - Transitions honor reduced motion (end state in one step), the ambient pause where it applies, and cancellation on reset.
  - Their start and completion are observable through the public interface.
- **FR-018 [M] Everything else Studio draws from data:**
  - the fixes shop and patched house;
  - the pad rocket and the sky satellite, with their states, lists and the "(release being shown)" rule;
  - the stamped states of every Ongoing object.

  All of them are drawn from the snapshot alone.

### 6.4 Time, motion and appearance

- **FR-019 [M] Injectable clock.**
  - Time is injectable (an instant or a clock); the default is the real clock with Studio's minute renewal.
  - Season, daylight, twilight, sky and theme are derived from that time through FR-022's rules.
  - A consumer may also inject an explicit environment, so that a scripted scene can hold a season or an hour.
- **FR-020 [M] Reduced motion.** The user's `prefers-reduced-motion` preference is honored as in Studio. A consumer can also force reduced motion.
- **FR-021 [M] Ambient motion.**
  - A consumer can pause and resume every ambient animation: the factory's smoke, the beacon, the pad rocket's life, the kite's bobbing, and any other declarative or scripted ambient movement. Paused, they are drawn still, as under reduced motion.
  - Nothing is scheduled at rest except the clock's renewal and unpaused ambient animations.
  - Studio exposes no pause control (D-7).
- **FR-022 [M] `environmentAt`.**
  - `./appearance` exports `environmentAt(now)` returning `{ seasonFrom, seasonTo, seasonProgress, daylight, twilight, ui }` under Studio's rules:
    - northern calendar seasons with the three-day crossfade;
    - day length at 45° N;
    - noon at 12:00 by the wall clock;
    - Studio's daylight and twilight curves;
    - `ui` day while daylight is at least 0.5.
  - It is self-contained: no imports, no free variables, no transpiler helpers. `new Function("return " + environmentAt.toString())()` returns a working function.
  - It is the only implementation of these rules. Studio's theme, season, daylight and twilight come from it.
- **FR-023 [M] Reference values.**
  - `referenceValues` lists unambiguous instants (an ISO 8601 instant with its UTC offset and the IANA time zone) with their `Environment`.
  - It covers every season boundary ±3 days, sunrise, sunset, noon, midnight and twilight peaks, in at least two time zones, one of them observing daylight-saving time.
  - The values are produced by running FR-022's rules and are checked by a test against them.
- **FR-024 [M] Visibility and theme change.**
  - The clock renews when the page becomes visible again, as in Studio.
  - A change of `ui` applies at once.
  - The package's own styles hold no transition of themed `color` or `background-color` (Landing ask A-4; Plan confirms against Studio's current rules).
- **FR-025 [M] Base palette.**
  - `./appearance` exports `basePalette`, a read-only map of names to values.
  - `./appearance/base-palette.css` declares only the same values as custom properties on `:root`, named `--rdd-<group>-<name>[-<theme>][-<season>]`, with names equal to `basePalette`'s keys without the prefix.
  - Studio's own colors for these roles are read from the same source (one implementation).
- **FR-026 [M] Palette coverage.** The base palette names Studio's values by **Studio's roles**, and covers:
  - the document and chrome colors in light and dark, including the roles behind Landing's three departures (Studio's originals);
  - the status colors;
  - per season, the sky in day and night;
  - per season, the seasonal accent in day and night, as explicit values (spring's accent is `treeAlt.mid`, the others `tree.mid`);
  - the twilight wash colors with Studio's stops and opacities.

  The Plan records how each value of Landing's approved mapping table is obtained. A mapping that combines roles is Landing's to keep, and a value with no Studio source is listed, not invented.
- **FR-027 [M] Palette format.** Values are plain literals (hex or `rgb()`), with no `var()` or `color-mix()`. Renaming or removing a property is a major change of the `appearance` contract.
- **FR-028 [M] Dependency-free appearance.** `./appearance` imports no React, no drawing code, no other entry and no dependency. Its built size and the length of `environmentAt.toString()` are measured and reported (NFR-005).

### 6.5 Windows, components and accessibility

- **FR-029 [M] Frames.** `./windows` exports Studio's presentational frames:
  - the floating window with its title bar, controls, close and collapse;
  - the placeholder cloud;
  - the Porthole terminal cloud frame (wrap, close, puff, resize rim) with a consumer body (render prop or children);
  - breadcrumbs and the season switch.

  Bodies are the consumer's. No terminal emulator or document body is part of `./windows`.
- **FR-030 [M] Non-drag window operations (N-07).**
  - The floating window frame and the terminal cloud frame offer, besides dragging, a single-pointer alternative and a keyboard alternative for moving and resizing (WCAG 2.2 SC 2.5.7, 2.1.1).
  - Each alternative has accessible names and stays within the frames' clamping rules.
  - Position and size can also be controlled by the consumer.
  - The alternatives appear in Studio too (D-7). Their look and interaction are reviewed in Sandbox before Tasks.
- **FR-031 [M] Pre-rendering safety.**
  - Every browser entry can be imported in Node without a DOM, and its components render to static markup without touching `document` or `window` at import or during the first render. This covers the text measurement's canvas, the theme and motion queries, and the viewport.
  - Where an entry cannot meet this, it declares itself client-only in the `components` contract.
  - `./appearance` and `./snapshot` are fully usable in Node at build time.
- **FR-032 [M] Scoped styles.**
  - The package's stylesheets hold no `html`, `body`, `:root` or universal (`*`) rule, other than `base-palette.css`'s custom properties.
  - Every rule is confined to the package's own elements.
  - Studio's page-level rules stay in Studio's stylesheet.
- **FR-033 [M] No forced full-screen layout.**
  - The world and the frames lay themselves out in a container the consumer provides.
  - Viewport-fixed positioning is a mode, not a requirement: Studio keeps its full-screen page, and a consumer can contain the world and its windows in a region.
  - Chrome text sizes stay relative (`rem`).
- **FR-034 [M] Keyboard scoping and focus.**
  - No listener attaches to `window` or `document` in a way that cannot be scoped to the package's region. Navigation keys apply to the region the consumer designates, Studio designating its page as today.
  - Dialog-like components (the board, the letter) attach their key, resize and visibility listeners only while open.
  - Focus returns to the opener, as in Studio.
- **FR-035 [M] Content Security Policy.**
  - The package needs no `unsafe-inline` or `unsafe-eval`. It creates no `<style>` element, writes no `style` attribute string, uses no `cssText`, `insertRule`, `eval` or `new Function` at runtime, and delivers its rules as stylesheet files. React style objects remain permitted.
  - The `environmentAt` self-containment check of FR-022 is a test-time operation only.
  - Studio's policy and headers are unchanged, byte for byte.
- **FR-036 [M] Window arrangement rules.** Studio's pure arrangement rules are exported so that a consumer does not restate them:
  - default rectangles (the pinned window at the right, 42 % up to 900 px, full width below 900 CSS pixels; the unpinned window in the middle, each further one 30 px lower and right; the cloud's place and growth);
  - minimum sizes;
  - clamping;
  - the window stack.

  The controllers that apply them (one window per document, pin and unpin, the 16-terminal limit) stay Studio's.
- **FR-037 [M] Story Actions Board (N-11).**
  - Studio's board is a component taking the Story's identity, its six rows with their recorded states, the availability and reasons per row, and the suggestion from FR-039: the dashed pill, unfolding and folding, the six rows, Run offered, needing direction or withheld with words, the suggested tag and the foot note.
  - Run calls a consumer handler. The board holds no dispatch.
  - Studio's board is this component (guard).
- **FR-038 [M] Letter (N-12).**
  - Studio's Paper composer is a component taking the agent choice, the command, the target, the pre-filled editable text, where it runs (a new session with the offered model and effort choices, or earlier conversations as data) and the exact command text.
  - It covers the flight-in, crumple and fold-away presentation, and calls Send and Cancel consumer handlers. It never dispatches and holds no connection.
  - Studio's letter is this component (guard).
- **FR-039 [M] Pure logic for the board and the letter (N-13).**
  - **Suggestions.** Studio's stage-suggestion and availability rules (`guided.ts`: rows offered, needing direction or withheld, the suggestion and its words) are exported as pure functions of a Story's recorded facts and a consumer-supplied availability.
  - **Composition (D-4).** The existing pure invocation and command-composition rules of the agent adapters are extracted into a browser-safe entry of `packages/agents`: the pre-filled text rule, the offered models and efforts per agent, the warning and reminder notices, the refusals, and the exact command text for an agent, a command, a target, a text and session options.
    - Studio's server and the package use this same entry, the one authoritative implementation.
    - The entry exports no operational agent capability: no detection, executable resolution, process arguments for a launch, session start, installation contribution or file access.
  - **Versioning.** The set of agents and their choices is part of the `components` contract version.
  - **Never included:** availability detection on a real project, Skill file checks, dispatch.
- **FR-040 [M] Preview (N-14, D-5).**
  - The `./preview` entry renders consumer-supplied Markdown text with Studio's actual Preview and render model, with the v3/003 outcome:
    - raw HTML shown as text;
    - images never loaded;
    - external links opened only on click in a new tab with `noopener noreferrer`;
    - code blocks highlighted as Studio does, with the CodeMirror language packages and the highlighter Studio uses (not the editor view);
    - Studio's anchor scrolling.
  - Internal-link activation calls a consumer handler with the target path and anchor.
  - It has no editor, autosave, document session, persistence or file access.
  - Its styles are scoped to the Preview.
  - Studio's Preview is this entry (guard).
- **FR-041 [M] Source view (N-14, D-5).**
  - The `./source` entry shows a document's source with Studio's authoritative Source presentation (its source editor and configuration), forced read-only. No second Source renderer is introduced.
  - It has no write path, no autosave, no document session, no persistence and no handler that changes text; every edit attempt is refused.
  - Studio's own Source view is built from the same implementation and keeps its editing behavior only through Studio's own wiring, outside the package.
- **FR-042 [M] Runtime isolation.** No browser entry:
  - imports a `node:` module, Core's filesystem code, a server module or a protocol module;
  - uses `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `navigator.sendBeacon`, storage, cookies, IndexedDB, workers, `location` navigation, `process`, `import.meta` or dynamic import of remote code;
  - spawns a process, emulates a terminal, executes an agent or dispatches a command;
  - persists anything.

  A guard over the sources and over the built entries asserts it, with a planted sample per rule.
- **FR-043 [M] Marker.** The `./world` and `./windows` entries, and every other component entry, embed the string `rdd-toolkit-presentation-marker` and use it at runtime (for example as a `data-` attribute value on their root element), so that minification keeps it.
- **FR-044 [M] Absent identifiers.**
  - The `components` contract lists Studio infrastructure identifiers that never appear in the browser entries' built output: server endpoint paths, protocol message names, `node-pty`, `xterm`, `@xterm`, `WebSocket`, and `@codemirror` and `@lezer` for every entry except `./preview` (highlighting packages only) and `./source` (D-5). `./appearance`, `./snapshot`, `./world`, `./windows` and `./commands` contain none of them.
  - A test scans each built entry against the list.
- **FR-045 [M] Accessibility of the shared entries.**
  - Every control is a native control or has its role, accessible name and state in words.
  - The drawing is hidden from assistive technology while its list, way back, breadcrumbs and caption are exposed.
  - The contrast rules of Studio's foundation hold. They are asserted with computed contrast over the appearance model at the `referenceValues` instants and at the extremes of daylight and twilight, in both themes and every season.
- **FR-046 [M] `Q-020` and the accessibility audit (N-16).**
  - The way back's lettering reaches at least 4.5:1 in both themes at every reference instant, in the package and therefore in Studio and every consumer (D-7). The new colors are reviewed in Sandbox before Tasks. `Q-020` is then proposed for resolution with that evidence.
  - The Story records an audit of the shared entries against WCAG 2.2 AA, including SC 1.4.3, 1.4.11, 2.1.1, 2.2.2, 2.5.7 and the carousel's non-drag operation.
  - Each remaining gap is listed with its evidence and either fixed or registered as an Issue. No consumer departure mechanism for colors is offered (BR-001).

### 6.6 Contracts, package and release

- **FR-047 [M] Contracts.**
  - The Toolkit defines and documents the contracts `appearance` 1, `snapshot` 1 and `components` 1 in a contract document shipped with the package.
  - **What each contract covers:**
    - `components` covers the entries, props, handlers, controlled-navigation and observation interfaces, client-only declarations, marker, absent identifiers and agent set;
    - `snapshot` covers the content, rules and bounds;
    - `appearance` covers the function, `referenceValues`, palette names and values.
  - Each contract has an integer major version. Within a major only compatible additions are made. A removal, rename, change of meaning or tightened validation is a new major.
- **FR-048 [M] Package version.**
  - The package's version follows its contracts: major when any contract's major changes, minor for compatible additions or a visual change, patch for packaging only.
  - When nothing differs from the latest produced presentation artifact, no new artifact is produced; the previous one is carried forward.
  - A version is never reused for different bytes.
- **FR-049 [M] Packaging.**
  - ESM with type declarations.
  - `react` and `react-dom` 19 as peer dependencies.
  - Exact runtime dependencies (PD-1) only for the Markdown, CodeMirror and Lezer packages that `./preview` and `./source` use, at Studio's pinned versions. No other runtime dependency.
  - Toolkit code from other workspaces that the package needs (the pure record readers, the adapter rules) is compiled into the package.
  - **Dependency isolation**, verified by actual module resolution and not by entry names:
    - No Markdown, CodeMirror or Lezer code is reachable from `./appearance`, `./snapshot`, `./world`, `./windows`, `./commands` or `./foundation`.
    - `./preview` and `./source` load independently of each other and only on demand.
    - Where Studio's editable editor and the read-only Source view meet, exactly one compatible resolved instance of each applicable CodeMirror core module is used (no duplicate runtime).
  - **Installed versus executed.** The installed dependencies are distinguished from the executable browser payload of each entry, and both are recorded.
  - No lifecycle scripts, no `bin`, no bundled dependencies, no links.
  - Includes `LICENSE` (MIT) and complete third-party notices: every runtime dependency and anything compiled in.
  - Includes `rdd-artifact.json` `{ package, version, producedBy, contracts: { appearance, snapshot, components } }`, written once.
  - Contains no tests, fixtures, local paths, user names, e-mail addresses, credentials or Landing records.
- **FR-050 [M] Production by the release tool.**
  - `tools/presentation` can produce a `presentation` artifact through its CLI, not only a test seam, from a fresh build of the committed, tagged, clean source revision.
  - It records npm's integrity with an independent SHA-512 check, applies a package-safety rule set for the presentation kind (an allowed file set included), and carries an existing presentation artifact forward byte for byte.
  - `produce-local` can produce it for integration.
- **FR-051 [M] `studioBuiltFrom`.**
  - A release that includes a presentation artifact records `studioBuiltFrom { package, integrity }`, which equals that artifact's identity and integrity, including when the artifact is carried forward into a Documentation-only release.
  - The tool records it only after establishing that Studio's page at the artifact's producing revision is built from exactly the package content in that tarball. The method is decided at Plan; "same commit" alone is not sufficient evidence.
  - A release without a presentation artifact omits it.
- **FR-052 [M] Manifest contract (D-3).**
  - Manifest version 1 is extended compatibly: `presentation-releases/MANIFEST.md` and the tool change the `presentation` artifact kind, the contracts `appearance`, `snapshot` and `components` and the field `studioBuiltFrom` from "reserved by name only" to defined. No other field changes. Gates, coherence rules and `check` cover them.
  - **Backward compatibility is demonstrated, not assumed.** Every existing manifest and release stays valid and byte-unchanged, and existing consumer behavior is unchanged. Compatibility is verified against Landing's **actual** parser and gates: run read-only, outside Landing's repository and without changing any Landing file, on every existing release and on fixture releases with and without the presentation artifact. Accepting the field names is not by itself evidence.
  - The Toolkit's own tests restate the gates they rely on, so that no Toolkit test depends on Landing.
  - If an incompatible contract change proves necessary, work stops at that point and a separate Product Owner decision is requested.
- **FR-053 [M] Release governance (PM-2).**
  - Producing any ordered release that carries the presentation artifact remains a separate operation, authorized by the Product Owner at the existing checkpoints, and is never performed implicitly by a Story stage.
  - A public-presentation decision for it needs PM-2's currency assessment, pre-publication verification and editorial statement, extended to the presentation artifact's described product state.
  - No artifact produced by the migration baseline enters a public-presentation release (unchanged). Existing releases stay immutable.
  - Release production never stands in for unfinished implementation, verification or Reconcile obligations: a release is produced only from work whose own verification for the released content is complete.
- **FR-054 [M] Distribution integrity.**
  - The product package still bundles Studio's page, built from the package.
  - No presentation tarball, contract document or release path enters the product package (GT-X1).
  - The package adds no third-party runtime dependency to the product package: its PD-1 dependencies are the libraries Studio's page already bundles at the same versions, so the product package's third-party inventory does not expand.
  - **Permitted distribution changes** (TD-1) are only:
    - changes to Studio's built page files;
    - additions, removals and relocations of first-party modules that the approved extraction strictly requires;
    - the corresponding changes to the product distribution inventory.
  - **Prohibited:** any expansion of the product package's third-party inventory; any presentation deliverable, tarball, contract document or release path in the product package; any unrelated distribution change; and any operational behavior change beyond this Story's approved scope.
  - **Inventory delta.** Every added, removed or relocated first-party file is identified in a traceable delta against the inventory at Implement's start, with the reason for it.

- **FR-060 [M] Delivery chain and completion boundary (D-8).** The Story is complete only when a conforming ordered presentation release has been verified and handed over for Landing integration; a local integration artifact alone is insufficient. The chain, each release operation under its own explicit Product Owner authorization:
  1. a verified `local` integration artifact;
  2. an ordered `internal` release with the presentation artifact meeting Landing's applicable X-2 requirements (brief T-2 §7 items 1 to 6);
  3. a separate, recorded public-presentation decision under PM-2;
  4. a `public-presentation` release meeting Landing's applicable X-3 requirements;
  5. final currency verification, provenance verification (including `studioBuiltFrom` against package content) and the handover to the Landing Product Owner.

  Reconcile cannot record the Story closed while the chain is incomplete. If an authorization is withheld, the Story stays open with the chain's state recorded; no step is skipped or simulated.

### 6.7 Sandbox, verification support and records

- **FR-055 [M] Sandbox.**
  - The Sandbox's world bridge consumes the package, and its guard still holds.
  - A new Sandbox case for this Story (`apps/sandbox/src/experiments/v2.1/005-…`) uses only the package's public entries, with synthetic snapshots and no Studio server, as an external consumer would. It exercises:
    - controlled navigation and observation;
    - transitions between snapshots, including a release;
    - the clock and environment injection, reduced motion and the ambient pause;
    - the frames with consumer bodies and their non-drag operations;
    - the included components.
  - The other bridges are not migrated (brief §6).
- **FR-056 [M] Synthetic fixtures.** Toolkit-owned synthetic fixtures, with no real project:
  - accepted and refused snapshots (one per rule, unreadable and ambiguous records included);
  - snapshot pairs (entry added, removed, moved, stage advanced, version released);
  - project file trees with the snapshot derived from them;
  - Preview documents (tables, task lists, raw HTML, images, internal and external links, anchors);
  - board and letter inputs.
- **FR-057 [M] Source-state records.** This Story's start record is [discovery-source-state-and-architecture.md](./discovery-source-state-and-architecture.md). Implement re-establishes it before its first slice and records any difference.
- **FR-058 [M] PM-1 Documentation currency.** Section 7.3 lists the obligation and its integration points.
- **FR-059 [M] Size and performance evidence.** For each entry, the Story records:
  - its built size, raw and gzip;
  - Studio's `studio.js` and `studio.css` sizes before and after.

### 6.8 Real-browser verification, consumer accessibility and coordination

- **FR-061 [M] Real-browser verification.**
  - The extracted package and representative Studio journeys are verified in real browsers.
  - A bounded automated strategy runs in Chromium and WebKit and covers: contained rendering; navigation and the journey; transitions between snapshots; keyboard and pointer input, touch included; window operations, the non-drag alternatives included; the Preview and Source entries; and runtime isolation (no network request, storage access or forbidden global use observed in the browser).
  - It reuses established testing patterns where appropriate, creates no dependency on Landing, and any tool it adds is a development dependency of the repository only, outside the product package.
  - The Plan defines the scenario budget under `TEST_METHODOLOGY.md`.
  - Automated accessibility evidence (roles, names, focus order, contrast, keyboard operability measured in a browser) is recorded separately from actual assistive-technology verification. Neither is reported as the other; assistive-technology verification is by hand and recorded as performed or not performed.
- **FR-062 [M] Allocation of consumer accessibility requirements.** The package owns the behavior of its contained components; the consumer owns its surrounding website layout and orchestration. Every requirement has exactly one owner:

  | Requirement | Package (Toolkit) | Consumer (Landing) |
  |---|---|---|
  | 320 CSS pixel containers | The world, frames and components work in a 320 px container: nothing outside it, no horizontal scrolling inside it, frames full width below Studio's threshold measured on the container (FR-066) | Providing the container and the page reflow around it |
  | 200 % text scaling | Relative text sizes; components keep content and controls usable and unclipped at 200 % (FR-066) | The page's own text and layout |
  | Touch navigation | Carousel, journey, entries and frames operable by touch through pointer events (FR-063) | None beyond not suppressing pointer events |
  | Non-drag carousel navigation | A single-pointer alternative to dragging the carousel, and keyboard operation (FR-064) | Enabling the control where the package makes it optional |
  | Suspending unnecessary animation while hidden | Ambient and scheduled animation suspended while the document is hidden (FR-065) | None |
  | Ambient pause | The pause and resume mechanism (FR-021) | The visible pause control and its placement on the website (WCAG 2.2 SC 2.2.2) |
- **FR-063 [M] Touch.** The carousel, the journey push, entry selection and activation, and frame movement and resizing respond to touch through pointer events with the same rules as mouse input (thresholds, gesture guard, clamping). Studio's existing mouse, wheel and keyboard behavior is unchanged.
- **FR-064 [M] Non-drag carousel navigation.** The package offers a visible single-pointer control that moves the carousel by one entry either way and starts the journey at a city's edge, with accessible names (WCAG 2.2 SC 2.5.7). It is an option of the world component, off by default; Studio does not enable it, so Studio's behavior is preserved (D-7). Its look is reviewed in Sandbox.
- **FR-065 [M] Suspension while hidden.** While the document is hidden, the package runs no ambient animation and starts no scheduled tween; on becoming visible, the clock renews and ambient animation resumes unless paused or reduced. Nothing visible changes in Studio.
- **FR-066 [M] Contained layout at 320 px and 200 % text.** In contained mode the components lay out against the container's size, not the viewport's, and remain usable at a 320 CSS pixel width and at 200 % text. Studio's full-screen page keeps its current behavior.
- **FR-067 [M] Cross-repository records.**
  - The handover of the Live Demo addendum to the Toolkit as consumer requirements, confirmed by the Product Owner acting for both Landing and the Toolkit on 2026-12-17, is recorded in this Story ([discovery-consumer-requirements.md](./discovery-consumer-requirements.md)). No Landing record is modified.
  - For each of Landing's additional asks A-1 to A-13, the Story records its disposition, the precise consumer-side obligation for any part not fully accepted, and whether it blocks Landing Story 005 or 006.
  - A concise coordination handover for the Landing Product Owner is kept in this Story ([handover-landing-coordination.md](./handover-landing-coordination.md)) and updated when a contract, entry name or release fact it states changes.

## 7. Business Rules

### 7.1 Product rules

- **BR-001 One implementation.**
  - Every behavior, rule or value that the package exports is the one Studio uses.
  - No consumer-specific variant of a Studio rule or value is added: no Landing-only colors, timings or recognition, and no departure mechanism for drawing values.
  - A consumer's own departures stay in the consumer.
- **BR-002 The line between presentation and capability.**
  - **May be in the package:** drawing, presentational components, and pure functions over data the consumer supplies. That includes the pure functions that compose the exact command text and decide the board's suggestions.
  - **Never in the package:** reading or observing a project, connecting, storing, starting or attaching a process, emulating a terminal, editing or saving a document, dispatching a command, searching a real project, or touching Git.
- **BR-003 Records are recorded, not verified.** The package approves, closes, releases and verifies nothing, and shows no percentage, grade or score. It never fabricates, repairs or defaults a missing, unreadable, invalid, ambiguous or unsupported fact (`AGENTS.md` §6 *Filesystem truth*).
- **BR-004 The consumer supplies data and handlers.**
  - Every action calls a consumer handler. A control without a handler is not offered.
  - Studio's own handlers reproduce Studio's existing behavior.
- **BR-005 Studio's defaults.** Every control the package adds is optional, and leaving it out gives Studio's current behavior.
- **BR-006 Methodology authority.** The suggestion rules remain graphical guidance mirroring the Skills' gates, unchanged in meaning. No rule is added, and no consumer can make the package enforce workflow governance.

### 7.2 Contract and release rules

- **BR-007 Contract compatibility.** FR-047's versioning governs. Removing or renaming a base-palette property, a component prop or a snapshot field is a major change.
- **BR-008 Capabilities are the contract.**
  - What a contract version provides is defined by its entries and exports. The manifest carries no capability list (Landing ask A-2).
  - A consumer's required capability is checked against the contract majors and the documented exports.
- **BR-009 Releases follow PM-2.** Producing, approving and choosing releases is the Product Owner's, operation by operation. The Story's completion requires the delivery chain of FR-060; no decision of this specification authorizes in advance the production, tagging, publication or deployment of any release.

### 7.3 Product obligations (PM-1, PM-2)

- **PM-1 applies.** The Story changes declared sources and may change user-visible statements: the window alternatives and the way back's colors.
- **Impact check run at Specify** (2026-12-17): `{"drift":[]}`, exit 0. No page is affected yet, since nothing has changed.
- **Pages expected to be affected:**
  - **Pages whose declared source files move:**
    - `studio`, `studio/knowledge`, `studio/terminals`: `apps/studio/src/page/commands/PaperComposer.tsx`, `StoryBoard.tsx`, `composer.ts`, `guided.ts` and `apps/studio/src/page/world/chrome/cloud/Cloud.tsx`;
    - `reference/troubleshooting`: `apps/studio/src/page/WorldLayout.tsx`, if it changes.
  - **Pages declaring Fundamental sources that Reconcile will update:**
    - `studio`, `studio/visual-world`, `studio/knowledge`, `studio/terminals`, `reference/project-structure`, `reference/platforms` and `reference/glossary` declare `product/visual-world.md`;
    - many pages declare `product/studio.md`, if it changes;
    - the pages declaring `product/distribution.md`, if it changes.
  - **Statements that may change:** what the pages say about window movement (FR-030) and the way back (FR-046). No page describes the non-drag carousel control (FR-064), which Studio does not enable.
- **Availability terms:** none changes. The package is not a user-facing product capability, and no page describes presentation releases.
- **Integration points:**
  - **Plan** maps the source-declaration repairs, the page re-verifications and the validator.
  - **Tasks** assigns them.
  - **Implement** runs the validator at the parent-slice gates.
  - **Reconcile** runs the impact check after updating Fundamental, re-verifies each affected page through `verify-page`, and confirms the obligation.
- **PM-2 applies to the release tool's changes** and to every release of the delivery chain (FR-050 to FR-053, FR-060): each ordered release at its checkpoints, the internal approval and the public-presentation decision as separate recorded decisions, and the public-presentation release with its currency assessment against the described product revision. The final public-presentation release is produced only after Reconcile's Fundamental and Documentation updates for this Story, so that its currency assessment covers them.
- **Affected data:** synthetic fixtures only; no personal data. No project-defined data classification beyond the package privacy scan applies.

## 8. Non-Functional Requirements

### 8.1 Reliability

- **NFR-001 Determinism.** `validateSnapshot`, the mapping, the derivation, `environmentAt`, the suggestion and composition functions and the arrangement rules are pure and deterministic. The same input gives the same output in a browser and in Node.

### 8.2 Security and privacy

- **NFR-002 Security and isolation.**
  - The browser entries hold no machine capability (FR-042).
  - Consumer-supplied text (names, document text, command text) is rendered as text, never as HTML. Studio's rules for control and direction-formatting characters apply.
- **NFR-003 Privacy.** No browser entry collects, stores or transmits data. The tarball holds no local path, user name, e-mail address or credential (FR-049).

### 8.3 Performance and size

- **NFR-004 Performance.**
  - **No regression.** Studio's page keeps its behavior at rest: no frame scheduled at rest except the clock and the ambient animations. Its built size change is measured and reported, and the Plan sets a tolerance.
  - **Lean entries.** No entry includes code it does not use, and `./appearance`, `./snapshot`, `./world`, `./windows`, `./commands` and `./foundation` hold none of CodeMirror, Lezer, xterm.js or micromark; `./preview` and `./source` are loaded only on demand (D-5, PD-1).
- **NFR-005 Appearance size.**
  - `environmentAt.toString()` is compact enough for a consumer to inline in `<head>`.
  - **Target:** at most 2,048 bytes, from Landing's budget of its existing 1,290 bytes plus 2,048. The Plan confirms the target from measurement, and a test asserts the confirmed limit.

### 8.4 Accessibility, compatibility and maintainability

- **NFR-006 Accessibility.** FR-045 and FR-046 apply at every date and time the appearance model produces. Chrome text sizes are relative.
- **NFR-007 Compatibility.**
  - React 19 peers.
  - Pre-rendering under Node 24 (FR-031).
  - A strict Content Security Policy equal to Studio's `style-src 'self'; script-src 'self'` (FR-035).
  - No browser support is claimed beyond what is verified (`Q-007`).
- **NFR-008 Maintainability.** New Visual World development, and new Toolkit Sandbox experiments with it, consume the package and add no new source-path bridge or copy (brief §6).

### 8.5 Licensing

- **NFR-009 Licensing.** The package is MIT and the third-party notices are complete (FR-049; `AGENTS.md` §6 *Open-source accessibility*).

## 9. Acceptance Criteria

### 9.1 Package and Studio

- **AC-001** (FR-001, FR-006) The package exists as a single workspace named `@rdd-toolkit/presentation` (D-1). No product-package component lists it as a runtime dependency, and it imports no Sandbox path (guard with a planted sample).
- **AC-002** (FR-002) A guard fails if Studio's page imports a module of the foundation, composition, frames or included components by a path other than the package's public entries, or if any module the package exports also exists as a copy under `apps/studio`. For each included capability, a guard shows Studio's use calls the exported implementation.
- **AC-003** (FR-003, FR-004) Every existing Studio test passes unmodified in assertion, with only import paths adapted, as do the Studio page, boundary, CSP and build suites. `defaults.ts` values are unchanged (asserted). The Product Owner's by-hand comparison of Studio before and after on a synthetic project finds no unapproved difference.
- **AC-004** (FR-004) A guard shows that no package source imports a Studio controller, server, protocol, connection, capability-store, emulator or editor module.
- **AC-005** (FR-005) Importing each entry alone loads no other entry's code, checked on the built output. `./appearance` holds no React or dependency import.

### 9.2 Snapshot

- **AC-006** (FR-007, FR-008) For each rule of the `snapshot` contract, an accepted fixture returns no problem and a refused fixture returns exactly that rule's problem, in a deterministic order.
  - One fixture with several faults reports all of them.
  - A fixture beyond the 20,000-entry or 32-level bound is refused.
  - `validateSnapshot` runs under Node with no DOM.
- **AC-007** (FR-009) Fixtures with every reason class and every whole-records state draw and report "no information" with Studio's words, and never zero, `Not Started` or "none open". An invalid snapshot draws the open country with a sentence.
- **AC-008** (FR-010) For accepted and refused file-tree fixtures, including unreadable, ambiguous, invalid and contract-less records, the derived snapshot equals the expected one. A guard shows the derivation equals Studio's own production on the same files, and the derivation's entry has no `node:` import.
- **AC-009** (FR-011) For the same observed state and records, the snapshot Studio builds and a consumer's equal snapshot produce identical static markup of the world.

### 9.3 World and navigation

- **AC-010** (FR-012) Through the public interface a test:
  - observes the city, level and focused entry after user-equivalent input and after each set operation;
  - starts the journey and frames an entry;
  - resets with running transitions cancelled and scroll memory cleared.

  With no control given, the navigation tests of Studio pass unchanged.
- **AC-011** (FR-012) With user navigation disallowed, wheel, drag and key input change nothing, and programmatic operations still work.
- **AC-012** (FR-013) Hover, selection and focus are reported with entry identity and object kind; `atRest` is reported per Studio's rule.
- **AC-013** (FR-014, BR-004) With every handler absent, no action point is rendered or listed. With each handler present, activating its action calls exactly that handler with its target. The reserved-name guard names exactly one composition module of the package.
- **AC-014** (FR-015) The entries list follows navigation. Each button's name includes the display name, kind and recorded state in words. Roving focus moves by key. The drawing is `aria-hidden`.
- **AC-015** (FR-016) A planted drawing failure shows the open country with a sentence, calls the failure handler once, and is cleared by a new snapshot.
- **AC-016** (FR-017) For each snapshot pair (entry added, removed, moved, stage advanced, version released):
  - the expected transition starts;
  - start and completion are reported;
  - under reduced motion the end state comes in one step;
  - reset cancels it and reports no completion afterwards.
- **AC-017** (FR-018) Every object of the Ongoing table, in every state and in no-information, is drawn from a snapshot alone, including the fixes shop, the pad rocket and the satellite.

### 9.4 Time and appearance

- **AC-018** (FR-019) With an injected clock or environment, the sky, season, theme and daylight equal those `environmentAt` gives for that instant. With none, the real clock is used and renewed every minute.
- **AC-019** (FR-020, FR-021) Forced reduced motion ends tweens in one step. Pause stills every ambient animation (CSS and SMIL) and resume restarts it. At rest, nothing is scheduled but the clock and unpaused ambient animations.
- **AC-020** (FR-022) A test runs `new Function("return " + environmentAt.toString())()` and compares the result with `environmentAt` at every reference instant. A guard shows Studio's theme, season, daylight and twilight call `environmentAt`, and that no second implementation of the season, day-length, daylight or twilight rule exists.
- **AC-021** (FR-023) `referenceValues` covers each listed instant kind in at least two time zones, one with daylight-saving time. Every entry equals `environmentAt` at that instant.
- **AC-022** (FR-024) On visibility the clock renews. A `ui` change applies in the same render. The package's stylesheets contain no transition of `color` or `background-color` on themed elements.
- **AC-023** (FR-025, FR-027) `base-palette.css` contains only custom-property declarations on `:root`, each name matching the pattern and equal to a `basePalette` key, each value a plain literal equal to it. Studio's own color source for each role is the same constant (guard).
- **AC-024** (FR-026) A coverage table maps every value of Landing's approved mapping to a base-palette property or to a documented combination or gap. Each per-season accent and sky value equals Studio's palette, and the wash colors, stops and opacities equal Studio's.
- **AC-025** (FR-028) `./appearance` has no import. Its built size and `environmentAt.toString()` length are recorded, and the confirmed NFR-005 limit is asserted.

### 9.5 Windows and components

- **AC-026** (FR-029) Each frame renders with a consumer body, and the terminal cloud frame wraps, closes and puffs with its consumer body unchanged. `./windows` contains no emulator or document body.
- **AC-027** (FR-030) Each frame can be moved and resized:
  - by keyboard alone;
  - by single-pointer activation without dragging;
  - by controlled props.

  Every result is clamped as by dragging, and the controls have accessible names. Studio shows the same alternatives.
- **AC-028** (FR-031) Each browser entry imports in Node without a DOM and renders its components to static markup without accessing `document` or `window`, or is declared client-only in the contract (test with planted access).
- **AC-029** (FR-032) A guard parses the package's stylesheets and finds no `html`, `body`, `:root` or `*` selector outside `base-palette.css`.
- **AC-030** (FR-033) Rendered in contained mode, no frame or world element uses viewport-fixed positioning. Studio's page keeps its full-screen layout.
- **AC-031** (FR-034) In contained mode, navigation keys outside the designated region change nothing, and no `window` or `document` listener remains when no dialog-like component is open. Opening and closing the board and the letter returns focus to the opener.
- **AC-032** (FR-035) The source guard and a built-output guard find no inline `<style>`, `style` attribute string, `cssText`, `insertRule`, `eval` or runtime `new Function` in the package. Studio's CSP and headers equal the current bytes (existing test).
- **AC-033** (FR-036) The exported arrangement rules give Studio's current rectangles, minimums and stacking for fixture viewports (including below and above 900 CSS pixels). Studio's document layer uses them (guard).
- **AC-034** (FR-037) The board renders from fixture data in every row state, with the suggestion. Run calls the handler and nothing else. Studio's board is the exported component (guard), and the component contains no dispatch or protocol identifier.
- **AC-035** (FR-038) The letter renders from fixture data with the prefilled text, choices and exact command. Send and Cancel call their handlers only. Studio's letter is the exported component (guard). No dispatch, process or protocol identifier appears.
- **AC-036** (FR-039) For accepted and refused inputs, the suggestion functions give Studio's rows and suggestion. The composition functions give the exact text, choices and notices for each agent, and refuse what Studio's server refuses. Guards show that Studio's page and server call these same functions and that the agents' browser-safe entry exports no detection, launch, session, contribution or file-access function and imports no `node:` module or Core filesystem code.
- **AC-037** (FR-040) Preview fixtures (table, task list, raw HTML, image, code block, internal link with anchor, external link) render as in Studio:
  - raw HTML is text;
  - no image request is made;
  - code is highlighted as in Studio;
  - an external link opens only on click with `noopener noreferrer`;
  - an internal link calls the handler with target and anchor;
  - a given anchor scrolls into view.

  Studio's Preview is the entry (guard). No editor view, autosave, session or persistence code is in the entry.
- **AC-038** (FR-041) The Source entry shows fixture text read-only and refuses every edit, by keyboard, paste, drop and programmatic transaction. It exposes no save, autosave, session or persistence path. A guard shows Studio's Source view is built from the same implementation and that the entry adds no second renderer.

### 9.6 Isolation, marker and accessibility

- **AC-039** (FR-042) The isolation guard passes on sources and on built entries, and each planted forbidden construct is reported.
- **AC-040** (FR-043, FR-044) The built `./world`, `./windows` and other component entries contain the marker in a runtime use. A scan of each built entry finds none of the listed infrastructure identifiers, with `@codemirror` and `@lezer` allowed only in `./preview` and `./source`. Importing `./preview` or `./source` loads neither the other nor any other entry's code.
- **AC-041** (FR-045) Static markup shows names, roles and states for every control. Computed contrast meets Studio's thresholds at every reference instant and at the extremes, in both themes and every season.
- **AC-042** (FR-046) The way back's lettering measures at least 4.5:1 in both themes at every reference instant, in Studio and in a consumer rendering. The Product Owner's Sandbox review of the new colors is recorded. The audit record lists each WCAG 2.2 AA criterion checked with its result, and each remaining gap is fixed or registered as an Issue.

### 9.7 Contracts and release

- **AC-043** (FR-047, BR-007, BR-008) The contract document defines the three contracts at major 1, with every entry, export, prop, handler, rule, name and identifier list it governs. A test checks that the package's actual exports and palette names equal the document's lists.
- **AC-044** (FR-048) The version rule is tested: an unchanged package is carried forward and not rebuilt, an addition gives a minor version, a contract-major change gives a major version, and a version is never reused for different bytes.
- **AC-045** (FR-049) A packed fixture artifact passes the presentation safety rules:
  - only `package/` regular files and directories;
  - the allowed file set;
  - no scripts, `bin` or bundled dependencies;
  - peers limited to `react` and `react-dom`;
  - `dependencies` exact and limited to the PD-1 set;
  - `LICENSE` and complete notices present;
  - `rdd-artifact.json` equal to the manifest entry.

  Crafted unsafe tarballs are refused, one per rule.
- **AC-068** (FR-049, FR-054) Dependency isolation is shown on actual resolution:
  - the import closure of each built entry, resolved against the installed package, contains no Markdown, CodeMirror or Lezer module outside `./preview` and `./source`;
  - a browser load of a lightweight entry requests none of them;
  - `./preview` and `./source` each load without the other;
  - Studio's page build resolves exactly one instance of each CodeMirror core module, and the editable editor and `SourceView` work together;
  - the artifact installs offline through Landing's approved consumer installation process (run read-only, outside Landing);
  - Landing's artifact safety rules accept the amended dependency contract, with their other restrictions unchanged;
  - the product package's third-party inventory is unchanged.

  The record lists installed dependencies separately from each entry's executable browser payload.
- **AC-046** (FR-050) In a fixture repository the release tool produces, from a committed, tagged, clean revision:
  - a release with a fresh-built presentation artifact, whose integrity equals npm's and an independent SHA-512;
  - a later Documentation-only release that carries it forward byte for byte.

  `produce-local` produces one too.
- **AC-047** (FR-051) The produced manifests record `studioBuiltFrom` equal to the artifact's package and integrity, in the producing and the carrying release. A manipulated `studioBuiltFrom`, or a Studio build that does not match the tarball's content, is refused. A release without the artifact omits the field.
- **AC-048** (FR-052) `check` validates releases with the presentation artifact and every existing release unchanged and byte-identical. The contract text and the tool agree on every field (test).
- **AC-058** (FR-052) A recorded compatibility run executes Landing's actual manifest parser and gates, read-only and outside Landing's repository, on `presentation-1` to `presentation-5` and on fixture releases with and without the presentation artifact (internal and public-presentation): existing releases keep their current results, the new ones pass the gates Landing applies to them, and the Landing revision and the commands run are recorded. `git status` of Landing is unchanged before and after.
- **AC-049** (FR-053) Production of an ordered release with the presentation artifact is refused without the approval entries. A public-presentation production is refused without the decision, currency and pre-publication references.
- **AC-059** (FR-060) The Story records, before Reconcile closes it, each step of the delivery chain with its evidence: the verified local artifact; the internal release with its approval entry and the brief T-2 §7 evidence; the public-presentation decision; the public-presentation release with its currency assessment and pre-publication verification; the final currency and provenance verification, `studioBuiltFrom` checked against package content; and the handover. Each release cites its own Product Owner authorization, and each was produced after the verification of the content it carries was complete.
- **AC-050** (FR-054) The assembled product package contains Studio's page built from the package and no presentation deliverable, tarball, contract document or release path (GT-X1). Its third-party list is unchanged. Compared with the product package at Implement's start, it differs only in Studio's built page files, in first-party modules added, removed or relocated as the approved extraction strictly requires, and in the corresponding inventory entries. A recorded inventory delta names each added, removed or relocated first-party file with its reason and equals the actual difference of the inventory; a difference it does not explain fails the criterion. The existing suites show no operational behavior change beyond the Story's approved scope.
- **AC-051** (FR-054) An installed product package passes the existing installed Studio checks that do not need a browser.

### 9.8 Sandbox, fixtures and records

- **AC-052** (FR-055) The Sandbox case builds and runs using only the package's public entries and synthetic data (guard on its imports). Its tests exercise each listed capability. The world-bridge guard passes.
- **AC-053** (FR-056) Each fixture class exists, is synthetic, and is used by at least one test above.
- **AC-054** (FR-057) The implementation log records the source state re-established at Implement's start, with differences from the start record.
- **AC-055** (FR-058) At Reconcile, after Fundamental is updated:
  - the impact check is run;
  - every affected page is re-verified with `verify-page` against its record;
  - moved source declarations are repaired;
  - the Documentation validator passes.
- **AC-056** (FR-059, NFR-004, NFR-005) The size table per entry and Studio's before and after sizes are recorded. `./appearance`, `./snapshot`, `./world`, `./windows` and `./commands` contain no CodeMirror, Lezer, xterm.js or micromark code; the sizes of `./preview` and `./source` are recorded separately.
- **AC-057** (NFR-001, NFR-002, NFR-003) The pure functions give equal results in Node and a browser-equivalent environment on the fixtures. Consumer text with HTML, control and direction-formatting characters renders as text per Studio's rules. The tarball privacy scan passes.

### 9.9 Real-browser verification, accessibility allocation and coordination

- **AC-060** (FR-061) The automated browser suite runs in Chromium and WebKit and passes, covering each listed area at least once, with the scenario budget the Plan sets. Runtime isolation in the browser is shown by observing no network request beyond the test page's own files, no storage access and no forbidden global. The suite's tool is absent from the product package (GT-X1; it adds nothing to the product inventory), and no test reads the Landing repository.
- **AC-061** (FR-061) The verification record lists automated accessibility evidence and assistive-technology verification in separate sections, each with what was and was not performed.
- **AC-062** (FR-062) Every row of the allocation table is covered by a package requirement and acceptance criterion, or recorded as a consumer obligation in the coordination handover; no Landing mandatory requirement is left without an owner (review of the traceability in §14 and the handover).
- **AC-063** (FR-063) In both browsers, with touch input emulated, the carousel moves, the journey starts at an edge after the push threshold, an entry is selected and activated, and a frame moves and resizes, with the same thresholds and clamping as mouse input. Studio's existing input tests pass unchanged.
- **AC-064** (FR-064) With the option on, the control moves the carousel by one entry each way and starts the journey at an edge, is named, and is operable by a single pointer without dragging and by keyboard. With the option off (Studio), nothing of it is rendered.
- **AC-065** (FR-065) While the document is hidden, no ambient animation runs and no tween starts (observed in the browser and in a scheduler test); on becoming visible the clock renews and ambient animation resumes unless paused or reduced.
- **AC-066** (FR-066) In both browsers, at a 320 CSS pixel container and at 200 % text, the world, frames, board, letter, Preview and Source stay inside the container with no horizontal scrolling inside it, no clipped control or text, and frames full width below the threshold. Studio's page layout tests pass unchanged.
- **AC-067** (FR-067) The addendum handover is recorded with the Product Owner's confirmation; each of A-1 to A-13 has a disposition, the consumer-side obligation and its blocking effect on Landing Stories 005 and 006; the coordination handover exists; Landing's `git status` is unchanged by this Story.

## 10. Edge Cases

### 10.1 Snapshot and records

- **Empty or unpresentable areas.**
  - An empty snapshot, both areas absent, or `knowledge/ongoing` present only as a link: the open country with Studio's words.
  - Only one city can be drawn: the journey reaches the open country with the reason.
- **Unknown states.** A folder whose contents are unknown is drawn as the dashed, softened building, and is not enterable.
- **Partial records.**
  - Records `unsupported`, `failed` or `pending`: every permit is "not recorded", with no release action or shortcuts.
  - A beacon beside unreadable rows: open with no number.
  - An Issues board whose registry cannot be counted: a dash, never zero.
- **Size bounds.** A snapshot at exactly 20,000 entries and 32 levels is accepted, and one beyond is refused.
- **Hostile names:**
  - names with control or direction-formatting characters, displayed with U+FFFD and identities kept;
  - names longer than the object, cut with an ellipsis while the full name stays in the accessible name;
  - names that differ only in letter case.
- **Methodology version.** A declared version newer than the bundled contracts gives the unfrozen-contract caption as in Studio.

### 10.2 Transitions

- **Too many changes.** More than four changes at a level, or a change during a turn or journey, shows the new list at once, as in Studio.
- **Snapshot arriving mid-transition.** It waits until the current one ends. Reset cancels both.
- **Release sequences.** Two versions released in one snapshot are queued, never overlapping. A release seen at first reading plays nothing.

### 10.3 Time and appearance

- **Time edge cases:**
  - an injected time at a season boundary, a DST change or the year boundary;
  - a clock set to midnight;
  - daylight exactly at 0.5, the `ui` threshold.
- **Visibility.** The page becomes visible after hours: the clock renews at once.
- **Motion preferences.** Reduced motion is forced while the ambient animations are paused. The user's preference changes while a tween runs.

### 10.4 Windows and components

- **Window bounds.**
  - Viewports below 900 CSS pixels and at 320 px.
  - A container smaller than a window's minimum: clamped to the container, never outside it.
- **Missing handlers.** No handler at all gives a world with no action points and no placeholder cloud.
- **Undecided agent in the letter.** With two agents and none chosen, Send waits as in Studio. A typed model id is refused by the adapter's rule.
- **Preview inputs:**
  - an empty document;
  - an anchor that does not exist (no scroll, no error);
  - a link to a path outside the knowledge area (the handler receives it; the consumer decides).

### 10.5 Release and Sandbox

- **Releases.**
  - A Documentation-only release after a Studio change that alters the package content is refused unless a new presentation artifact is produced, since `studioBuiltFrom` must still be true.
  - An artifact first produced in an `internal` release carried into a `public-presentation` release requires the public-presentation decision for that release (PM-2).
- **Sandbox.** A Sandbox case that still uses an older bridge keeps working unchanged.

## 11. Dependencies

### 11.1 Toolkit dependencies

- **Story `v3/004` (Completed).**
  - The release mechanism, PM-1 and PM-2, the reserved manifest names and `--carry-artifacts`.
  - Its record states "T-2 is not specified here" and reserves the extension: FR-033, AC-030 and US-5 of v3/004.
- **Stories `v3/002` and `v3/003` (Completed).**
  - The current letter, agents, terminal clouds and Preview are the baseline to extract.
  - `Q-032` (Preview font size) stays Open and unchanged.
- **Workspaces and their invariants.**
  - **Core:** the pure record readers.
  - **`packages/agents`:** the adapter rules.
  - **`packages/methodology`:** the contract sets.
  - **`tools/presentation`**, **`tools/distribution`.**
  - **Invariants:** `AGENTS.md` §6 *Shared Core* (one implementation in Core, used by Studio and the package), *Distribution integrity*, *Presentation deliverables*, *Sandbox isolation*, *Methodology authority*, *Filesystem truth*.
- **Fundamental Knowledge** (Relevant tags in the hub). Notably `product/visual-world.md` and `technical/visual-world.md`, which Reconcile updates: the foundation's location, the guards, and the Sandbox side.
- **Issues and Release Blockers.**
  - Resolved here only with evidence and authority: `Q-020` (D-7).
  - Limitation: `Q-007` (browser verification).
  - Unaffected: `RB-003`, `RB-004`, `RB-005`.

### 11.2 Consumer dependencies

- **Landing (consumer).** These are consumer requirements, not authority.
  - Brief T-2 and the addendum: [discovery-consumer-requirements.md](./discovery-consumer-requirements.md).
  - Landing Story 006 slices 8 to 11 wait on a conforming T-2 release (X-2), and its deployable build on a `public-presentation` one (X-3).
  - The compatible manifest extension is approved by the Landing Product Owner (D-3) and verified against Landing's actual parser and gates (FR-052).
  - Landing's integration needs the applicable verified releases and coordination gates; no intermediate checkpoint of this Story unblocks Landing by itself (D-9).
  - Coordination: [handover-landing-coordination.md](./handover-landing-coordination.md).

## 12. Product Owner decisions (2026-12-17)

The Product Owner reviewed Revision 1 on 2026-12-17, accepted the registration as `v3/005` and the overall scope, and decided every open question. Quoted where the wording binds; the review in full is in the Story hub. **No open question remains.** Routine design (prop names, module layout, test layers, entry names within the decisions) is left to Plan.

### 12.1 Decisions

| ID | Decision | Where applied |
|---|---|---|
| D-1 | Option A: a new workspace named `@rdd-toolkit/presentation` | FR-001, AC-001 |
| D-2 | All Essential addendum needs approved; Knowledge Search presentation and Working Tree Review deferred. The Product Owner, "acting as both the Landing and Toolkit Product Owner", confirms the addendum "has been delivered to and accepted by Toolkit as consumer requirements"; the handover is recorded without modifying Landing | §4, FR-037–FR-041, FR-067 |
| D-3 | Activate the reserved presentation names within manifest version 1, "subject to demonstrated backward compatibility"; approved as Landing Product Owner as a compatible extension; existing manifests, releases and consumer behavior remain valid; compatibility verified against Landing's actual parser and gates, field names alone being no proof; an incompatible change needs a separate decision | FR-052, AC-048, AC-058 |
| D-4 | Extract the existing pure invocation and command-composition rules into a browser-safe agents entry; Studio's server and external consumers use the same implementation; no operational agent capability exported | FR-039, AC-036 |
| D-5 | Both an isolated Preview and a read-only Source entry; CodeMirror highlighting dependencies allowed in `./preview`, the read-only CodeMirror implementation in `./source`, both kept out of `./appearance`, `./snapshot`, `./world`, `./windows` and `./commands`; Source has no write, autosave, document-session or persistence capability and reuses Studio's authoritative Source presentation; both loadable independently and on demand | FR-005, FR-040, FR-041, FR-044, AC-037, AC-038, AC-040 |
| D-6 | Browser-safe Core and methodology entries; one authoritative record-reading and derivation implementation; no change of existing record semantics or operational Core behavior | FR-010, AC-008 |
| D-7 | Approved: the `Q-020` correction in Studio and external consumers; keyboard and single-pointer move and resize controls for the shared frames; consumer-controlled ambient pause with no new Studio control. Sandbox reviews the visual and interaction changes. Every other existing Studio behavior is preserved | FR-021, FR-030, FR-046, FR-064, AC-027, AC-042 |
| D-8 | Release production stays separate from the implementation lifecycle, and the Story is complete only when "a conforming ordered presentation release has been verified and handed over for Landing integration"; a local artifact alone is insufficient. The chain is planned (local artifact, internal release meeting X-2, separate public-presentation decision, public-presentation release meeting X-3, final currency and provenance verification and handover); every release operation needs its own explicit authorization; no advance approval to produce, tag, publish or deploy; release production never bypasses implementation, verification or Reconcile obligations | FR-053, FR-060, BR-009, AC-059 |
| D-9 | One Story; implementation sequenced so that the foundation, appearance, snapshot, world, frames and release support come early; no intermediate checkpoint is assumed to unblock Landing, whose integration needs its verified releases and coordination gates | §11.2; Plan and Tasks ordering |

### 12.2 Clarifications given with the review

| Clarification | Where applied |
|---|---|
| Real-browser verification of the package and representative Studio journeys; bounded automated Chromium and WebKit strategy over contained rendering, navigation, transitions, keyboard and pointer input, window operations, Preview and runtime isolation; established patterns reused without a Landing dependency; automated accessibility evidence distinguished from assistive-technology verification | FR-061, AC-060, AC-061 |
| Explicit responsibility for 320 CSS pixel containers, 200 % text, touch, non-drag carousel navigation, suspension while hidden and the ambient pause; no Landing mandatory requirement unowned; the package owns contained component behavior, Landing its website layout and orchestration | FR-062–FR-066, AC-062–AC-066 |
| `studioBuiltFrom` supported by actual package-content evidence; matching Git revisions are insufficient | FR-051, AC-047, AC-059 |
| Asks A-1 to A-13 reviewed, with the consumer-side obligation and blocking effect recorded; a concise coordination handover for the Landing Product Owner; Landing records not modified | FR-067, AC-067; [discovery-consumer-requirements.md §4](./discovery-consumer-requirements.md#4-additional-asks-found-in-story-005-and-story-006-not-in-brief-4-or-n-07n-17); [handover-landing-coordination.md](./handover-landing-coordination.md) |
| Release immutability, Product Methodology obligations, distribution boundaries, Issues and Release Blockers preserved | FR-053, FR-054, §7.3, §11 |
| Local-only release tags recorded as a repository synchronization limitation; no tag created or pushed | §12.3 |

### 12.3 Recorded limitation: local-only release tags

The tags `presentation-1` to `presentation-5` exist only in the local repository; `git ls-remote --tags origin` lists none (2026-12-17). This is a repository synchronization limitation, not a defect of the releases: Landing reads releases as copied files, and its gates do not consult the remote. It matters wherever evidence of the "tagged revision" is checked from the remote, such as an independent verification of the delivery chain (FR-060), which must then state it. This Story creates and pushes no tag; synchronizing tags is the Product Owner's operation.

### 12.4 Plan review decisions (2026-12-17)

| ID | Decision | Where applied |
|---|---|---|
| PD-1 | Option A: "Allow the necessary Markdown, CodeMirror and Lezer packages as exact runtime dependencies for the Preview and Source entries." The Product Owner requires: one compatible resolved instance of the applicable CodeMirror core modules; no duplicate runtime breaking Studio's editable editor or read-only Source; no Markdown, CodeMirror or Lezer code in the lightweight entries; independent, on-demand Preview and Source; exact versions and complete notices; successful offline installation by the approved consumer process; no expansion of the product package's third-party runtime inventory; installed dependencies distinguished from executable browser payload; Landing's artifact safety rules and installation verified to accept the amended contract without weakening unrelated restrictions | FR-049, FR-054, NFR-004, AC-045, AC-068 |
| Foundation entry | The additional `./foundation` entry is approved for the Toolkit's internal migration and existing Sandbox consumers only. It is not a stable external consumer contract, Landing must not depend on it, and its internal status is documented so that it never becomes a second implementation or an uncontrolled public API | Plan; `CONTRACTS.md` |
| Provenance | The two-part `studioBuiltFrom` verification is approved: exact package-content comparison and byte-identical Studio builds. No normalized equivalence is silently substituted; if the evidence cannot be established, a separate decision is requested | FR-051, AC-047 |
| Release sequence | C1 to C6 approved; `presentation-6` and `presentation-7` are expected identities, not fixed requirements. If Reconcile's currency verification changes Documentation or presentation content, the new artifact and its internal-release verification are completed before public-presentation approval is requested; the final public-presentation release carries the verified, current artifacts. No ordered release production is authorized by the Plan approval | FR-060, AC-059 |
| Verification | Playwright development dependency, bounded Chromium and WebKit strategy, size tolerances and regression guards approved; actual dependency isolation verified, not entry names; automated accessibility checks, manual Product Owner review and assistive-technology verification kept distinct; the 15–18 minute full-suite estimate is not standing execution authorization | FR-061, AC-060, AC-061, AC-068 |
| Sandbox | S1 approved with package-ready implementations for the `Q-020` correction, accessible window operations, carousel control and contained presentation; approved Studio behavior and the recorded Studio carousel limitation preserved; S2 is a separate decision after M7; the possible shortcut-list hover color is investigated at its checkpoint without changing settled behavior or registering an unverified defect | Plan §9 |

### 12.5 Tasks review decision (2026-12-17)

| ID | Decision | Where applied |
|---|---|---|
| TD-1 | Option A. Revision 3 limited the product inventory's changes to the bytes of the page's built files, while the approved plan adds and relocates shipped first-party modules that the inventory lists file by file. Permitted: changes to Studio's built page files, first-party module additions, removals and relocations strictly required by the approved extraction, and the corresponding inventory changes. Still prohibited: third-party inventory expansion, presentation deliverables, tarballs, contract documents and release paths in the product package, unrelated distribution changes, and operational behavior changes beyond the approved scope. A traceable inventory delta with a reason per file is required. "This is a specification correction aligning it with the approved architecture, not an expansion of product scope." Sandbox S1 is preserved and no new Sandbox review is required | FR-054, AC-050, AC-060 |

## 13. Conflicts with Fundamental Knowledge and governing contracts

Each is an intended change approved by §12 that becomes current truth only through Implement and Reconcile.

| Source | Current statement | Effect of this Story |
|---|---|---|
| `technical/visual-world.md` "Where it lives" | The foundation is `apps/studio/src/page/world/`, "not a workspace and has no package of its own"; the Sandbox reaches it through one bridge into Studio's source | Changes by design (D-1, FR-001, FR-055); Reconcile rewrites it |
| `product/visual-world.md` Limits | "Studio's window and cloud arrangement is **settled**" | The arrangement is unchanged; the frames gain move and resize controls (D-7, FR-030), reviewed in Sandbox |
| `product/visual-world.md` Contrast; `Q-020` | The way back's lettering is 2.8:1 and 3.0:1 | Corrected to at least 4.5:1 (D-7, FR-046); a departure from the approved baseline colors, recorded at Reconcile |
| `presentation-releases/MANIFEST.md` §3 | Version 1 is closed; the presentation names are "reserved by name only and not emitted"; the tool refuses `studioBuiltFrom` | Compatible activation within version 1 (D-3, FR-052), with demonstrated compatibility |
| `technical/workspace-architecture.md` | Library workspaces export a single entry `.`; the Sandbox declares no dependency | The package has several entries (FR-005); Core, methodology and agents gain browser-safe entries (D-4, D-6); the Sandbox may consume the package |
| `testing/test-infrastructure.md`; `technical/visual-world.md` | The repository has no DOM library or browser driver | A bounded browser suite is added as development tooling (FR-061) |
| `AGENTS.md` §6 | *Presentation deliverables* permits shared presentation implementation bundled into Studio; *Shared Core*; *Methodology authority* | Consistent; no constitutional change is needed |

## 14. Traceability to Landing's consumer requirements

### 14.1 Brief T-2

| Brief T-2 | Requirement | Acceptance |
|---|---|---|
| §3 goals 1–4 | FR-001, FR-002, FR-005, FR-022–FR-028, FR-050–FR-052, FR-060 | AC-001, AC-002, AC-005, AC-020–AC-025, AC-046–AC-048, AC-058, AC-059 |
| §4 (a) snapshot only | FR-007, FR-014, FR-018 | AC-009, AC-017 |
| §4 (b) no capability, no `node:` | FR-042, BR-002 | AC-039, AC-060 |
| §4 (c) consumer handlers, unhandled not offered | FR-014, BR-004 | AC-013 |
| §4 (d) controlled navigation and camera | FR-012, FR-013 | AC-010–AC-012 |
| §4 (e) injectable clock and season | FR-019 | AC-018 |
| §4 (f) reduced motion, ambient pause | FR-020, FR-021, FR-065 | AC-019, AC-065 |
| §4 (g) separable entries | FR-005, FR-028, NFR-004 | AC-005, AC-025, AC-040, AC-056 |
| §4 (h) pre-rendering | FR-031 | AC-028 |
| §4 (i) scoped styles, keyboard, no forced full screen | FR-032–FR-034, FR-066 | AC-029–AC-031, AC-066 |
| §4 (j) strict CSP | FR-035 | AC-032 |
| §4 (k) Studio built from it, guarded | FR-002, FR-003, FR-011 | AC-002, AC-003, AC-009 |
| Packaging (ESM, peers, no scripts, `bin`, links, `LICENSE`, `rdd-artifact.json`; exact dependencies per PD-1) | FR-049 | AC-045, AC-068 |
| §5.1 `appearance` | FR-022–FR-028 | AC-020–AC-025 |
| §5.2 `snapshot` | FR-007–FR-009 | AC-006, AC-007 |
| §5.3 `components` | FR-012–FR-018, FR-029, FR-047 | AC-010–AC-017, AC-026, AC-043 |
| §5.4 marker and identifiers | FR-043, FR-044 | AC-040 |
| §5.5 release additions | FR-050–FR-052 | AC-046–AC-048, AC-058 |
| §6 coordination, new development consumes, no retrospective migration | FR-004, FR-055, NFR-008 | AC-004, AC-052 |
| §7 (1) release with artifact and `studioBuiltFrom`, internal then public-presentation | FR-050, FR-051, FR-053, FR-060 | AC-046, AC-047, AC-049, AC-059 |
| §7 (2) evidence for (a)–(k) | as above | as above |
| §7 (3) self-containment, `referenceValues` | FR-022, FR-023 | AC-020, AC-021 |
| §7 (4) `validateSnapshot` fixtures | FR-008, FR-056 | AC-006, AC-053 |
| §7 (5) marker present, identifiers absent | FR-043, FR-044 | AC-040 |
| §7 (6) start record with v3/002 and v3/003 outcomes | FR-057 | AC-054 |
| §9 questions | D-1 (form, name), FR-012 (navigation), D-2 and D-5 (bodies) | — |

### 14.2 Live Demo addendum

| Addendum | Requirement | Acceptance |
|---|---|---|
| N-07 non-drag window operations | FR-030 | AC-027, AC-060 |
| N-08 entries list and chip | FR-015 | AC-014 |
| N-09 transitions and release sequence | FR-017 | AC-016, AC-060 |
| N-11 board | FR-037 | AC-034 |
| N-12 letter | FR-038 | AC-035 |
| N-13 suggestions and composition | FR-039 | AC-036 |
| N-14 Preview with Source view | FR-040, FR-041 | AC-037, AC-038, AC-060 |
| N-15 Knowledge Search presentation | Deferred (D-2) | — |
| N-16 `Q-020` and WCAG 2.2 AA | FR-045, FR-046, FR-062–FR-066 | AC-041, AC-042, AC-062–AC-066 |
| N-17 snapshot derivation | FR-010 | AC-008 |
| Working Tree Review | Deferred (D-2; deferred by Landing too) | — |
| §5.4 already covered by brief T-2 | FR-012–FR-019, FR-021, FR-029 | as above |
| §1 handover | FR-067 | AC-067 |

### 14.3 Additional asks

Landing's additional asks A-1 to A-13, with their dispositions, consumer-side obligations and blocking effect, are in [discovery-consumer-requirements.md §4](./discovery-consumer-requirements.md#4-additional-asks-found-in-story-005-and-story-006-not-in-brief-4-or-n-07n-17) and summarized for the Landing Product Owner in [handover-landing-coordination.md](./handover-landing-coordination.md).

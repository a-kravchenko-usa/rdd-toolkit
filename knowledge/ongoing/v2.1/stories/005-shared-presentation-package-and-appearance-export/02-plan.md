# 005-shared-presentation-package-and-appearance-export — Technical Plan

- **Revision:** 3 (2026-12-17), approved by the Product Owner on 2026-12-17. Revision 2 records the Plan review: PD-1 option A and the clarifications on `./foundation`, provenance, the release sequence, verification and Sandbox (§11). Revision 3 is the targeted refinement for TD-1 at the Tasks review: the permitted product inventory changes and the inventory delta (§11). No architecture, phase, scenario or Sandbox decision changes.
- **Specification:** [01-spec.md](./01-spec.md), Revision 4, approved; 67 FR and 68 AC, all mandatory. Revision 3 is the PD-1 correction of FR-049, FR-054, NFR-004 and AC-045, with AC-068 added; Revision 4 is the TD-1 correction of FR-054 and AC-050.
- **Decisions in force:** D-1 to D-9 (spec §12), and the Plan instruction accepting FR-064's interpretation (hub).
- **Supporting records:**
  - [plan-contracts.md](./plan-contracts.md): package and entries, contracts `appearance`, `snapshot` and `components` at major 1, and the browser-safe workspace entries;
  - [discovery-source-state-and-architecture.md](./discovery-source-state-and-architecture.md);
  - [discovery-consumer-requirements.md](./discovery-consumer-requirements.md);
  - [handover-landing-coordination.md](./handover-landing-coordination.md).
- **Grounding.** Fundamental Knowledge per the hub's tags, `TEST_METHODOLOGY.md`, `tests/README.md`, `PRODUCT_METHODOLOGY.md`, recorded evidence in `tests/status/`, and a targeted read-only inspection on 2026-12-17 of:
  - `packages/{core,methodology,agents,schemas}`;
  - `apps/studio/src/{page,server,shared}`, `apps/sandbox`;
  - `tools/{presentation,distribution}`;
  - Landing's `apps/landing/toolkit/consumer.ts` and `scripts/toolkit.ts`, at Landing `6bab007`, which was not changed.
- **Show-Runners:** none configured; no review applies.

**One implementation, multiple consumers.** Every module below either moves to its one owner or stays where it is. Nothing is copied, re-implemented for a consumer, or kept in a second version "for now" beyond a phase's temporary state, and every temporary state is listed in §5.

## 1. Architecture and package boundaries

### 1.1 Dependency direction after the Story

```text
                    @rdd-toolkit/methodology ── ./records (pure)
                              │
  @rdd-toolkit/schemas ───────┤
                              │
                    @rdd-toolkit/core ── ./browser (pure: record readers, walker, snapshot message, memory port, deriveSnapshot, shared targets/languages)
                              │
                    @rdd-toolkit/agents ── ./invocation (pure: invocation rules, descriptors, compose, command contract)
                              │                           ╲ compiled in (build-time only)
  apps/studio server ── imports "." only                    ▼
                                         @rdd-toolkit/presentation  (packages/presentation; private workspace; release artifact)
                                           ./appearance  ./appearance/base-palette.css  ./snapshot  ./world  ./windows
                                           ./commands  ./preview  ./source  ./foundation (non-contract)
                                                     ▲                      ▲
  apps/studio page ── imports @rdd-toolkit/presentation only     apps/sandbox (devDependency; contract entries for v3/005 case; ./foundation for older cases)
```

- **Presentation package dependencies.** `@rdd-toolkit/presentation` has a **build-time** dependency on `core`, `methodology` and `agents`, through their browser-safe source only. Its built `dist/internal/` holds compiled copies of exactly those modules, with specifiers rewritten to relative paths.
- **Studio's dependency on the package.** `apps/studio` gains `@rdd-toolkit/presentation` as a **development dependency**, because it is bundled into the page, as React is. It is never a runtime dependency of the product package: `tools/distribution`'s descriptor gains no component (FR-001, FR-054).
- **Sandbox.** The Sandbox declares a development dependency on the package. The package names no Sandbox path (FR-006; the existing guard is extended to `packages/presentation`).

### 1.2 What moves, splits or stays

Detail per module comes from the read-only extraction map of 2026-12-17. Line counts are approximate.

| Area | Moves to the package (one owner) | Split: package part / Studio part | Stays in Studio (operational) |
|---|---|---|---|
| Foundation | all of `page/world/` (80 files, 8,151 lines) → `src/foundation/`; `./foundation` keeps its surface | — | — |
| Appearance | season, day length, daylight, twilight, theme threshold → `environmentAt`; palette constants → `basePalette` | `sky.ts` keeps the drawing of the sky over `environmentAt`; `App.tsx` theme application keeps the `data-theme` write | `documents/theme.ts` (`:root` writer, listener bus) |
| Snapshot | `city.ts`'s types; `facts.ts` types; `PRESENCE_WORDS`; the facts parser rules (as `validateSnapshot` rules `S2`) | `facts.ts`: `reduceFacts` stays a thin wrapper over the shared parser; `observation.ts`: channel reducer stays, types move | `connection.ts`, observation protocol handling |
| Composition | `city.ts`, `ongoing.ts`, `versions.ts`, `shortcuts.ts`, `quickJump.ts`, `status.tsx`, `ShortcutButton.tsx`, `search/target.ts`, `workingTree/words.ts`, `focusWrap.ts`; `CityWorld.tsx` becomes `World` | `CityWorld.tsx` → package `World` with the controlled and observation interface; Studio keeps a ~40-line adapter wiring controllers to handlers | `search/controller`, `workingTree/controller`, `ReviewWindow.tsx`, `KiteSearch.tsx` (Studio passes it into a world slot; N-15 deferred) |
| Windows | `DocumentLayer.tsx`, `terminal/CloudPuff.tsx`, frame parts of `terminal/TerminalCloud.tsx`; arrangement constants from `DocumentLayer.tsx` and `defaults.ts` | `WorldLayout.tsx` → package `Region` shell (viewport measurement, appearance variables, window stack, chips slot, layers) / Studio `WorldLayout.tsx` keeps controller glue (terminal model words, review, search, commands) | `terminal/*` controllers, `xterm-view.tsx`, `capability-store`, `TerminalWindow` |
| Commands | `StoryBoard.tsx`, `board.ts`, `board.css`, `guided.ts`, `PaperComposer.tsx`, `PaperFrame.tsx`, `paper.ts`, `paperTiming.ts`, `flight.ts`, `paper.css`, `composer.ts` (pure draft) | `protocol.ts`: types move, `encodeClient`/`parseServerMessage` stay; `CommandLayer.tsx`: controller → callbacks adapter stays | `commands/controller.ts` |
| Composition rules | — | `server/commands.ts`: `preview` and `#offered` declarations move to `agents/compose.ts`; filesystem checks and dispatch stay | dispatch, conversations |
| Preview | `documents/markdown.ts`, `slug.ts`, `Preview.tsx`, `highlight.ts` (`highlightLines` + `languageExtension`), `preview.css` + the `.preview`/`.tok-*` rules of `studio.css` | — | — |
| Source | `source-editor.tsx` → `SourceView`; the presentation half of `editor-config.ts` (`sourceExtensions`: highlighting, theme, find, movement, read-only) | `editor-config.ts`: editing extensions (history, editing keymap, update listener) stay in Studio and compose on `sourceExtensions` | `DocumentWorkspace.tsx`, `documents/{controller,session,windows,navigation,links,…}` |
| Shared | `shared/targets.ts`, `shared/languages.ts` → Core `src/shared/`; `shared/command-contract.ts` → agents | — | `shared/{documents,theme,search,workingTree,terminal-notice}` (`FOCUS_ESCAPE_HELP` becomes a prop of the cloud frame) |

### 1.3 Contained layout, styles, keyboard, pre-rendering and the CSP

**Layout: one rule set for both modes (FR-033, FR-066).**
- Every package layer positions itself `absolute` inside the package's region: `.rdd-region`, `position: relative`, `overflow: hidden`, a size measured by a `ResizeObserver` on the region. That covers the world, chips slot, notes, entries list, shortcuts, pills, board, letter, windows, clouds and puffs.
- The window clamping, the narrow breakpoint (900 px) and the cloud placement read the **region's** size, not `window.innerWidth`.
- `layout="viewport"` (Studio) makes the region itself `position: fixed; inset: 0`. Every child box is then at the same viewport coordinates as today. The z-order is kept by preserving the current relative `z-index` order inside the region's stacking context.
- `layout="contained"` (consumers) leaves the region in the flow, at the consumer's size.

**Styles (FR-032, FR-035).**
- **Selector rule.** Every package selector's leftmost compound contains a package class (`.rdd-region`, `.preview`, `.source-view`, a frame class), and there is no `html`, `body`, `:root` or top-level `*`. A CSS-parsing guard enforces this (AC-029), with `base-palette.css` as the only exception.
- **The reduced-motion rule** becomes `.rdd-region *` inside `@media (prefers-reduced-motion: reduce)`, plus `[data-motion="reduced"]` for the consumer's forcing.
- **`preview.css`** (v3/003, byte-pinned by `preview-styles.test.ts`) is rewritten mechanically to keep each selector's specificity:
  - `:root .preview X` becomes `.preview.preview X`;
  - `:root:root` becomes a doubled class;
  - `:is(:root)` becomes `:is(.preview)`.

  The rewrite is a documented transformation of the approved stylesheet. A browser test compares computed styles of the v3/003 fixtures under the old and new sheets, and the byte-pin test is replaced by a test that the shipped sheet equals the transformation of the approved fixture. This is an approved-behavior-driven test update (FR-032); its assertions are not weakened.
- **The CSS variables** the Preview reads (`--foreground`, `--background`, `--muted`, `--accent`, `--code-background`, `--tok-*`) come from the window body's inline variables (`documentVars`), as today. The `:root` defaults stay in Studio's `studio.css`.
- **Delivery.** Stylesheets ship as files imported by their entry modules (`import "./world.css"`), as today. Studio's page still emits one `assets/studio.css`. There is no inline `<style>`, no `style` attribute string, no `cssText` or `insertRule`, and no runtime `eval` or `new Function`. Studio's CSP stays byte-identical (`server/headers.ts:10`, `page-bundle-csp.test.ts`).

**Keyboard (FR-034).**
- `useNavigation` takes `keyTarget`: `document` (Studio, today's behavior), the region element (`keyboard="region"`, the default for `layout="contained"`) or none.
- The board's and the letter's listeners (`StoryBoard.tsx:120-139`, `flight.ts:78-86`) attach only while open. In contained mode the Escape capture is bound to the region.
- `document.activeElement` becomes the region's `ownerDocument.activeElement` (`CityWorld.tsx:370`, `PaperComposer.tsx:50-64`).

**Pre-rendering (FR-031).**
- **Import-safe everywhere.**
  - `primitives/text.ts` creates its canvas lazily, only when `document` exists, and otherwise uses a deterministic fallback measurement (what the Sandbox test stubs today).
  - `kit.tsx:348` and `useResolvedTheme` read `matchMedia` only when `globalThis.matchMedia` exists.
  - The animator's `performance` and `requestAnimationFrame` are read at first use (already lazy).
- **Contract declaration.** `./world`, `./windows`, `./commands` and `./source` are declared client-only for hydration, because measurement differs between server and client. Static-markup rendering without a DOM stays supported for tests. `./appearance`, `./snapshot` and `./preview` are server-render safe.

### 1.4 Time, motion and visibility

- **Time.** `World` and `Region` take `time`. The real clock is `useClock` (minute renewal and visibility renewal, unchanged). An injected environment bypasses the clock. Studio's `App.tsx` and `WorldLayout.tsx` both derive light or dark from `environmentAt(now).ui`, replacing today's two separate `daylight ≥ 0.5` computations, which use the same rule.
- **Reduced motion** is honored from the preference, as today, or forced by `motion.reduced`. `kit.tsx`'s render-time read becomes a context value from the region, so that forcing reaches SMIL.
- **Ambient motion** (FR-021, FR-065).
  - The region carries `data-ambient="running|paused"` and `data-hidden`, set from `document.visibilityState` (a `visibilitychange` listener owned by the region).
  - CSS ambient animations (`world.css` `.sab-light`, rocket, kite) get `animation-play-state: paused` under either attribute.
  - SMIL `<animate>` elements are rendered still (their reduced-motion branch) when paused or hidden.
  - The animator refuses to start a tween while hidden and finishes running ones to their end state, as the board and flight already do on `visibilitychange`.
  - Studio passes no `ambient`, so it keeps running ambient animation. Hidden suspension applies in Studio too, which changes nothing visible.
- **Touch (FR-063).**
  - The navigation's drag uses pointer events today. The region sets `touch-action: none` on the world layer and on frame handles, so that touch drags reach the handlers.
  - The thresholds, gesture guard and clamping are unchanged.
  - Studio's mouse, wheel and key paths are untouched.

## 2. Persistence and data

- **Product data:** none. The package stores nothing, reads no file and keeps state in memory only. Studio's persistence is unchanged.
- **Release records:** `presentation-releases/ledger.jsonl` gains optional keys for presentation-carrying releases only (§6.3). Existing lines are unchanged and still re-serialize byte-equal.

## 3. Interfaces and backend changes

### 3.1 Workspace packages

| Package | Change | Behavior change |
|---|---|---|
| `@rdd-toolkit/methodology` | `./records` subpath; `resource-kinds.ts`; `methodologyLocation` moved to Core | None |
| `@rdd-toolkit/schemas` | Imports methodology's pure modules | None |
| `@rdd-toolkit/core` | `./browser` subpath; `records/read.ts` split; `snapshot/` (message, memory port, derivation); `shared/targets`, `shared/languages` | None: `readProjectRecords`, observation, documents and validation behave identically (existing suites) |
| `@rdd-toolkit/agents` | `./invocation` subpath; adapters split; `compose.ts`; command contract | None: existing adapter, composition and command tests pass unchanged |
| `apps/studio` server | `records.ts` imports `messageOf` from Core; `commands.ts` calls `compose`/`offeredAgent`; `shared/` modules re-pointed | None |
| `tools/distribution` | `contract/inventory.json` lists the new pure modules (they ship, reachable from `index.ts`); exclusion of `packages/presentation` sources asserted | Product package changes only in Studio's built page files, the first-party modules the extraction strictly requires and the corresponding inventory entries, each explained in the inventory delta (AC-050, TD-1) |

Each subpath adds a `package.json` `exports` entry with a `types` condition into `dist`. Turbo's `^build` ordering already builds dependencies first.

### 3.2 Release tool (`tools/presentation`)

- **Builders.** Today's Documentation-only builder becomes a per-kind builder interface: workspace, data files, fresh checks, package metadata, version rule. The Documentation builder is unchanged in behavior (IT-R1 to IT-R9 pass unchanged).
- **Presentation builder.**
  - **Two compiles, then binding.** Compile 1 uses the workspace sources. Compile 2 is independent: it extracts `git show <rev>` of `packages/presentation/src` and of the browser-safe modules of Core, methodology and agents. Binding: the `dist` sets and bytes are equal, and the data files (`CONTRACTS.md`, CSS, notices, `LICENSE`) equal the revision's.
  - **Fresh checks**, run in a child process on the staged package:
    - each entry imports in Node with no DOM;
    - `environmentAt` self-containment and the `toString()` limit;
    - `referenceValues` agree with `environmentAt`;
    - `validateSnapshot` refuses one fixture per rule;
    - the marker is present in each component entry;
    - the infrastructure-identifier scan per entry closure, with CodeMirror and Lezer only in `./preview` and `./source`;
    - each entry's import closure stays within its allowed set;
    - the CSS selector guard.
  - **Pack.** `npm pack --ignore-scripts --offline`, with the independent SHA-512 equal to npm's.
- **Safety rules for the `presentation` kind:**
  - an allowed path set (`dist/**`, `CONTRACTS.md`, `LICENSE`, `THIRD-PARTY-NOTICES.md`, `package.json`, `rdd-artifact.json`);
  - `peerDependencies` limited to `react` and `react-dom`;
  - `dependencies` exact and limited to the PD-1 set;
  - no scripts, `bin` or bundled dependencies;
  - the privacy scan unchanged.
- **CLI.**
  - `--presentation new|carry:<release>`. `--carry-artifacts` stays for compatibility, and a release carrying a presentation artifact by either path must pass the provenance step.
  - `--compatibility <path#anchor>` is required the first time an ordered release introduces the presentation kind (§6.4).
- **Version rule:** plan-contracts §6.
- **Provenance step:** §6.2.
- **Manifest version 1 activation:** §6.3.
- **Test-seam boundary.** `seams.introduce` stays for fixtures. Production paths never use it (existing comment and test).

### 3.3 Interfaces consumers see

The complete contract surfaces are in [plan-contracts.md §2–§5](./plan-contracts.md#2-entries).

## 4. User interface changes

| Change | Where visible | Approval |
|---|---|---|
| Way back sign uses sign-specific face and lettering tokens reaching ≥ 4.5:1 at every reference instant and season blend (`Q-020`), instead of the shared sage tone and `label.plate` (`BackRoad.tsx:114-160`, `palette.ts:94,103,136,145`), which other objects keep | Studio and consumers | D-7; colors chosen in Sandbox |
| Keyboard and single-pointer move and resize controls on `FloatingWindow` and the terminal cloud frame | Studio and consumers | D-7; form chosen in Sandbox |
| Carousel controls (previous, next, journey at an edge), option off by default | Consumers only (Studio does not enable it) | FR-064 as accepted |
| Contained mode, ambient pause | Consumers only | FR-021, FR-033 |
| Hidden-page suspension | Studio and consumers (nothing visible changes) | FR-065 |

Everything else in Studio is preserved and verified by the existing suites, the layout-equivalence checks (§8.5) and the Product Owner's by-hand comparison (AC-003).

**Accessibility gap that stays in Studio, stated accurately as the Product Owner directed.** Studio's carousel keeps its existing operation: drag, wheel, keyboard and the entries list. It offers no visible single-pointer, non-drag carousel control, because Studio does not enable the package's optional control. The audit of FR-046 records this as a WCAG 2.2 SC 2.5.7 gap for Studio, and registers it as an Issue if Studio's existing alternatives do not meet the criterion. It is not counted as resolved by the unused capability.

## 5. Migration sequence

Each phase leaves Studio **building, passing its existing suites, and behaving as before** (apart from approved changes). Phases are the dependency order for `/rdd-tasks`, which owns the final parent-slice breakdown. "Gate" lists the verification at the phase's end. Every test run goes through `npm test` (recorded).

| Phase | Content | Temporary state | Gate |
|---|---|---|---|
| **M0 Baseline** | Re-establish R-T2 (FR-057). Fresh `npm run build` at `HEAD`; record `studio.js`, `studio.css` and `index.html` sizes and digests and the page build time. Record the browser-suite environment (Node 24.22.2, Playwright cache revisions). Recorded test baseline: `npm test` (≈ 12–13 min, Product Owner's approval needed above 10 min) | none | Baseline recorded in `03-implementation-log.md` |
| **M1 Browser-safe workspace entries** | §3.1 for methodology, schemas, Core (records read split, `snapshot/message.ts` moved from Studio's server, memory port, `deriveSnapshot`, shared targets and languages) and agents (`./invocation`, `compose`, command contract). Studio's server and page re-pointed to the moved shared modules. Distribution inventory updated | Studio's page still imports its own page modules; `deriveSnapshot` exists but no consumer uses it yet | Core, methodology, schemas, agents, studio (server suites), cli, distribution: unchanged suites pass; new unit tests for the subpath purity guard, derivation equality and `compose` equivalence |
| **M2 Package skeleton, appearance, browser harness** | `packages/presentation` (package.json, tsconfig with `react-jsx` and `removeComments`, build script with the internal compile and specifier map, `CONTRACTS.md` draft, guards). `./appearance`: `environmentAt` (moves the rules out of `season.ts`/`sky.ts`; those become consumers), `referenceValues` generator, `basePalette` and `base-palette.css`; `palette.ts`, chrome tokens, the wash and Studio's status variables read them. Studio's page depends on the package for appearance. Browser harness: `playwright-core` 1.63.0 (exact, development dependency), static loopback server, Studio launcher from existing test helpers | Foundation still in `apps/studio/src/page/world/`, importing appearance from the package (a planned, guarded exception to "imports only React and its own files" for this phase only) | Appearance unit tests (self-containment, reference values, palette equality and coverage), Studio world suites unchanged (`clock.test.tsx` and others), page build and CSP tests, harness smoke |
| **M3 Foundation move** | `git mv apps/studio/src/page/world packages/presentation/src/foundation`; `./foundation` entry; the foundation guard moves to the package; the Sandbox world bridge becomes `export * from "@rdd-toolkit/presentation/foundation"` (its guard updated); test imports re-pointed (~30 files); couplings fixed (canvas, `matchMedia`, keyboard target); `Region` with `layout="viewport"` for Studio | The composition still lives in Studio's page and imports `./foundation` | All Studio page tests (import paths only), Sandbox suite, boundary guards (moved), page build and CSP; layout-equivalence browser check of Studio before and after (§8.5) |
| **M4 Snapshot** | `./snapshot`: types, `validateSnapshot` with the `S1`–`S3` rules (the facts parser moved and shared), `snapshotOf`, `deriveSnapshot` re-exported; Studio's page builds a snapshot from its view and facts; `reduceFacts` delegates to the shared parser | Studio's composition reads the snapshot, still in Studio code | Snapshot unit tests (accepted and refused per rule, bounds, determinism, Node), derivation-equals-Studio guard (AC-008), existing `facts` and `observation` suites |
| **M5 Package build and release support (early)** | Package build and pack; presentation builder, safety rules, version rule, CLI flags, provenance step (§6.2), optional ledger and manifest fields behind a refusal until compatibility is recorded; `produce-local` for the presentation kind; scratch compatibility run against Landing (§6.4) | `./world`, `./windows`, `./commands`, `./preview`, `./source` exist as stubs exporting nothing yet; the contracts document marks them "not yet provided" | `tools/presentation` suites unchanged plus new IT and GT cases (§8.4); a verified **local** artifact with `./appearance`, `./snapshot`, `./foundation`; the first compatibility record |
| **M6 Two-city composition → `./world`** | Move `city.ts`, `ongoing.ts`, `versions.ts`, `shortcuts.ts`, `quickJump.ts`, `status.tsx`, `ShortcutButton.tsx`, `search/target.ts`, `workingTree/words.ts`, `focusWrap.ts`; `CityWorld.tsx` → `World` (controlled and uncontrolled place, handle, observation and transition events, failure handler, slots for the tree and kite); the city guards (reserved names in one module) move; Studio adapter; the `.world-*` rules of `studio.css` move to package CSS | Studio's `WorldLayout.tsx` composes `World` with its controllers | Composition suites (`city`, `ongoing`, `versions`, `shortcuts`, `live`, `release-sequence`, `world-layout`, `city-measurement`) re-pointed; new controlled-navigation, observation and event tests; layout-equivalence check |
| **M7 Windows and shell → `./windows`** | Frames already in the foundation become contract exports; `DocumentLayer.tsx`, `CloudPuff.tsx`, the `TerminalCloud` frame and `Region` shell move; arrangement rules exported; Studio's `WorldLayout.tsx` keeps controller glue only | Non-drag controls not yet present | Frames, porthole, documents-layer suites; arrangement-rule tests; layout-equivalence check |
| **M8 Commands → `./commands`** | Board, letter, flight, draft functions and their CSS move; Studio's `CommandLayer.tsx` adapts the controller to callbacks; `compose`/`offeredAgent` used by page and server | — | `test/page/commands/*` re-pointed; composition-equivalence guard (page, server and consumer call the same functions); no dispatch or protocol identifier in `./commands` |
| **M9 Preview and Source → `./preview`, `./source`** | `markdown.ts`, `slug.ts`, `Preview.tsx`, `highlight.ts`, `preview.css` (rewritten selectors) and the `.preview`/`.tok-*`/`.cm-*` rules; `SourceView` and `sourceExtensions`; Studio's editable editor composes its editing extensions on `sourceExtensions` | — | Preview and editor suites re-pointed; the `preview.css` transformation test; Source refusal tests; CodeMirror and Lezer confined to these entries (closure guard) |
| **M10 Approved interaction and accessibility changes** | Sandbox-approved `Q-020` sign tokens; frame move and resize controls (Studio and consumers); carousel controls (option); hidden suspension; ambient pause; touch-action; contrast tests at reference instants; the audit (FR-046) | — | Contrast and audit records, interaction unit tests, browser SC-002 and SC-004 |
| **M11 Sandbox consumer case and browser suite** | `apps/sandbox/src/experiments/v2.1/005-shared-presentation/` (contract entries only, synthetic snapshots, no server); full browser suite SC-001 to SC-006 and BC checks; size budgets enforced | — | Browser suite in Chromium and WebKit; Sandbox import guard; size table |
| **M12 Delivery chain** | §6.5, at the Product Owner's checkpoints | — | §6.5 |

**Ordering rationale (D-9).**
- M1 to M5 establish the browser-safe base, appearance, the foundation, the snapshot and release support first. A local artifact with `./appearance` and `./snapshot` exists by M5.
- Landing is **not** unblocked by any of these. Its gates need the ordered releases of M12.

**Bulk import changes.** About 55 to 60 page test files, `boundary.test.ts`, 2 CLI tests and 2 Sandbox bridges change their import paths. The rule: in such a file only import specifiers and the path constants of source-reading tests change. A review step diffs each moved test with whitespace ignored, and any change beyond specifiers is reported. Tests that read files by path follow their file:

- `porthole-contrast`
- `preview-styles`
- `theme`
- `world-layout`
- `commands/board`
- `gesture-guard`
- `slim-cloud`
- `page-build`

## 6. Provenance, manifest activation and the delivery chain

### 6.1 Requirement

`studioBuiltFrom { package, integrity }` must be backed by evidence that Studio's page is built from the content of the released tarball (FR-051, D-8 clarification). Equal revisions are not evidence.

### 6.2 Method: input identity plus build equality

The release tool runs this at production, after packing and before placement. It runs for a new presentation artifact and for every release that carries one.

1. **Extract** the packed tarball into the staging area, at a path without `/node_modules/` (so that the distribution's third-party collector does not count it). Root `node_modules` is linked, as the Documentation build already does, so that React and the PD-1 libraries resolve to the same copies.
2. **Build A**, the page as shipped. This is `tools/distribution`'s own in-memory `buildPage` (one implementation, reused as a development dependency of `tools/presentation`) at the clean, tagged source revision. A Vite `load` hook records every module whose real path lies under `packages/presentation/`.
3. **Build B**, the page from the artifact. This is the same `buildPage`, with a `resolveId` hook mapping `@rdd-toolkit/presentation` and its subpaths into the extracted tarball. The `load` hook records every module under the extracted directory, and asserts none came from `packages/presentation/`.
4. **Require:**
   - **(i) Input identity.** Every module that Build A loaded from `packages/presentation/` exists in the tarball at the same package-relative path with identical bytes, and Build B loaded exactly that set from the extracted tarball.
   - **(ii) Output identity.** Build A's and Build B's outputs (`index.html`, `assets/studio.js`, `assets/studio.css`) are byte-identical.
5. **Record** in the ledger line, for releases with a presentation artifact only:
   - `studioBuiltFrom { package, integrity }`;
   - `studioBuild { page: { "index.html": sha256, "assets/studio.js": sha256, "assets/studio.css": sha256 }, inputs: <count>, inputsDigest: sha256 }`.
6. **Refuse** on any mismatch. A Documentation-only release that carries a presentation artifact whose content no longer equals what Studio is built from is refused with "produce a new presentation artifact" (spec §10.5).

**Why both checks.** (i) proves the package bytes Studio consumed are the tarball's. (ii) proves that substituting the tarball changes nothing in the shipped page. A page built from different presentation content cannot pass both.

**If (ii) proves non-deterministic** because of path-dependent output (risk R-2), Implement stops at that point and requests a separate Product Owner decision. No normalized equivalence is substituted silently (Plan review, 2026-12-17).

**Final provenance verification (FR-060 step 5).** The handover record recomputes (i) and (ii) from the release directory and the tagged revision, in a scratch checkout, read-only.

### 6.3 Manifest version 1 activation (D-3)

- **`MANIFEST.md`** §3 and §4 change the presentation names from "reserved" to "defined", and add §4b, "The presentation artifact". No other field changes.
- **Tool changes:**
  - `Manifest` gains an optional `studioBuiltFrom` with key order `package, integrity`, because Landing compares `JSON.stringify` (`consumer.ts:293-300`).
  - `formatProblems` accepts it only when a presentation artifact is present and refuses it otherwise.
  - A Toolkit coherence rule 5 equals Landing's.
  - Gate 6 is restated for `appearance`, `snapshot` and `components` at major 1 when a presentation artifact is present.
  - The ledger's `serialize` emits the optional keys only when present, so existing lines re-serialize byte-equal (`ledger.ts:82`).
  - `check` rebuilds manifests with the optional key.
- **The Toolkit's own gates stay stricter than Landing's** (extra fields refused, `contracts.manifest` and the approval's `by` required). Rule 3 keeping by package and version stays. These are not changes.

### 6.4 Compatibility demonstration against Landing's actual parser and gates (FR-052, AC-058)

**How the run is done.**
- **Where:** a scratch directory outside both repositories (`/private/tmp/claude-501/s/<session>/scratchpad/landing-compat/`).
  - Its script imports Landing's `apps/landing/toolkit/consumer.ts` and `apps/landing/scripts/toolkit.ts` (`precheck`) by absolute path and runs with Node 24's type stripping.
  - The scratch root holds its own `package.json` and, for rule 3, a copied pin.
- **What it writes:** nothing in Landing. Landing's `git status --porcelain` is recorded before and after and must be equal and empty.
- **Inputs:**
  - `presentation-1` to `presentation-5`, as they are;
  - fixture releases produced in a scratch copy of the Toolkit repository by the new tool: internal and public-presentation, with and without a presentation artifact, a Documentation-only release carrying a presentation artifact, and negative fixtures (a wrong `studioBuiltFrom`, a missing contract, a peer outside React).
- **Phases:** Landing's `documentation` phase (its current setting) and `visual` phase (through `context.phase`).
- **Expected:**
  - existing releases keep their current results in both phases;
  - new releases pass the gates Landing applies to them in the `visual` phase;
  - Landing's documentation-phase verdict on a release that carries a presentation artifact is recorded as observed. It is Landing's own phase behavior, not an incompatibility. If Landing's documentation phase refuses such a release, that is reported to the Product Owner (it affects when Landing can adopt the release) and is not changed here;
  - negative fixtures are refused for the expected rule.
- **Where it is recorded:** `verification/landing-compat-<date>.md` in this Story (Landing revision, commands, outputs).
- **Not a committed test.** `tools/presentation`'s guard GT-R2 forbids Landing paths in its sources and tests, so the run is not a committed test. The Toolkit's own tests restate the gates they rely on (UT-R2 extended).
- **Gate on production.** An ordered release introducing the presentation kind requires `--compatibility <path#anchor>` resolving at the tag to a passing record whose fixtures used the producing tool's revision.
- **If a needed change would be incompatible,** work stops and a separate Product Owner decision is requested (D-3).

### 6.5 Delivery chain (FR-060, D-8)

Each release step is a separate operation that needs the Product Owner's explicit authorization. This plan authorizes none.

| Step | When | What | Product Owner checkpoints |
|---|---|---|---|
| C1 Verified local artifact | End of Implement (M11 gate passed) | `produce-local` with `--presentation new`; packed-artifact suite (§8.4); provenance (i) and (ii); compatibility run; brief T-2 §7 evidence pack draft | Review of the evidence; no approval entry needed (`local`) |
| C2 Internal release | After C1, Implement `Completed` | `presentation-6` (`internal`): presentation `1.0.0` new; Documentation carried from `presentation-5` (`1.2.0`) unless Implement's PM-1 work changed pages, in which case new; `studioBuiltFrom`. X-2 evidence: brief §7 items 1–6 | CP-1 approval entry `PA-…: internal-release`, CP-2 tag, CP-3 production, CP-4 commit, CP-5 handover |
| C3 Reconcile, first part | After C2 | Fundamental updated; PM-1 impact check; affected pages re-verified (`verify-page`, after the Product Owner's commits, since it refuses uncommitted sources); Documentation validator | Commits of the reconciled state |
| C4 Public-presentation decision | After C3 | Currency assessment against the described revision; pre-publication verification; editorial statement; Landing X-3 checklist | Separate recorded decision `PA-…: public-presentation` (CP-6) |
| C5 Public-presentation release | After C4 | `presentation-7` (`public-presentation`): presentation carried from `presentation-6` (provenance re-run at the new source revision), or new if content changed; Documentation new or carried | CP-1 to CP-5 for this release |
| C6 Final verification and handover | After C5 | Final currency verification; provenance verification (§6.2, from the release directory); handover record to the Landing Product Owner; Reconcile records the chain (AC-059) and closes | Acceptance of the handover; Reconcile completion |

**Re-verification before public presentation (Plan review, 2026-12-17).** If Reconcile's currency verification (C3) changes the Documentation or the presentation artifact's content, a new artifact is produced and verified, with the provenance step and the compatibility evidence, in a new **internal** release under its own authorization, **before** public-presentation approval is requested (C4). The public-presentation release (C5) carries only verified, current artifacts.

**Release identities and Documentation versions.**
- `presentation-6` and `presentation-7` are **expected** identities, not fixed requirements. The actual ones are whatever the ledger gives at production.
- A Documentation-only change after C5, or an authorization the Product Owner withholds, leaves the Story open with the chain's state recorded. No step is simulated.

**Local-only tags.** The tags stay local unless the Product Owner synchronizes them. The handover states the limitation (spec §12.3).

## 7. Cross-cutting requirements

### 7.1 Constitutional invariants (`AGENTS.md` §6)

| Invariant | How it is met |
|---|---|
| Local-first | No network capability in the browser entries (FR-042). The browser suite asserts that no request goes beyond the loopback test server |
| Version control independence | The product gains no Git use. The release tool's Git allow-list is development tooling, unchanged |
| Methodology authority | `guided.ts` moves unchanged in meaning. Its rule-to-Skill mapping comments stay. No new rule. A guard test asserts its decisions equal those before the move on its existing fixtures |
| Filesystem truth | `validateSnapshot` reports and never repairs. Non-values stay non-values. `deriveSnapshot` runs Core's own reader |
| Knowledge integrity | The package writes nothing |
| Agent independence | `./invocation` exports no detection, launch or credential function |
| Shared Core | Record reading, the records message, observation walking and composition have one implementation, in Core and agents, used by the server and compiled into the package |
| Project isolation | Unchanged; the package has no filesystem access |
| Sandbox isolation | The package names no Sandbox path (guard extended) |
| Distribution integrity | The product package still bundles the page built from the package. GT-X1 is unchanged. The inventory changes only as TD-1 permits, with a reason recorded per first-party file (FR-054, AC-050); the third-party inventory does not change |
| Presentation deliverables | The tarball never enters the product package. The browser entries expose no machine capability. Studio's capabilities stay in Studio. Non-local releases only from tagged, clean revisions with recorded approvals |
| Open-source accessibility | MIT. `THIRD-PARTY-NOTICES.md` lists the PD-1 dependencies |

### 7.2 Data, registries and obligations

- **Affected data and classifications:** synthetic fixtures only. No project-defined classification applies (none is defined beyond the tarball privacy scan).
- **Registries.**
  - `Q-020` is proposed `Resolved` at Reconcile with the contrast evidence. The status change follows the registry rules.
  - New Issues are registered for:
    - remaining WCAG gaps found by the audit (including Studio's carousel SC 2.5.7 gap, if confirmed);
    - the planning-time side observation that `--chip-hover` may be unset for `.world-shortcut-list` (`studio.css:305`): **investigated at M6**. Settled behavior is not changed, and no defect is registered unless the investigation verifies one.
  - `RB-003`, `RB-004`, `RB-005`, `Q-007`, `Q-021`, `Q-022`, `Q-032` and `Q-033` are unchanged. The browser suite runs Playwright's Chromium and WebKit builds, not Chrome or Safari, so it does not settle `Q-007`.
- **PM-1 (Documentation currency).**
  - **Declared source paths that move:** `apps/studio/src/page/commands/{PaperComposer.tsx,StoryBoard.tsx,composer.ts,guided.ts}` and `apps/studio/src/page/world/chrome/cloud/Cloud.tsx` move. `documents/editor-config.ts` and `WorldLayout.tsx` split. Pages declaring them: `studio`, `studio/knowledge`, `studio/terminals`, `reference/troubleshooting`.
  - **Implement** updates `public-documentation/sources.json` paths in the same phase as each move, keeping the recorded digests, so the impact check reports drift and not invalid declarations, and GT-D4 and GT-D8 still pass. Implement also runs the Documentation validator at each parent-slice gate, and makes any page update a user-visible change requires: window movement and the way back's appearance, if a page states them.
  - **Reconcile:**
    1. update Fundamental (`product/visual-world.md`, `technical/visual-world.md`, `technical/studio.md`, `technical/workspace-architecture.md`, `technical/build-and-tooling.md`, `technical/distribution.md`, `product/public-documentation.md`, `technical/public-documentation.md`, `testing/test-infrastructure.md`, and `product/studio.md` if its statements change);
    2. run `impact` counting those changes;
    3. re-verify every affected page by `verify-page` with a cited record, page by page, after the Product Owner commits;
    4. run the validator;
    5. record the obligation's outcome.
  - **Affected pages through Fundamental:** spec §7.3.
  - **The final public-presentation release** (C5) is produced only after this, so that its currency assessment covers it.
  - **Publication restrictions** (installation, `RB-005` migration) are unchanged and still checked by the availability guard.
- **PM-2 (Presentation releases):** §6.5. Every checkpoint is preserved, and internal and public decisions stay separate. No artifact of `presentation-1` enters a public-presentation release (unchanged).
- **Cross-repository coordination.**
  - A-1 to A-13 keep their accepted dispositions ([discovery §4](./discovery-consumer-requirements.md#4-additional-asks-found-in-story-005-and-story-006-not-in-brief-4-or-n-07n-17)).
  - **A-2** (capabilities by contract and exports) and **A-9** (matching CLI) remain explicit Landing Story 005 obligations, to be revalidated at the handover (C6).
  - The coordination handover is updated at C2 and C6 with actual entry names, versions and release identities.
  - Landing is not modified.

## 8. Verification strategy

### 8.1 Classification (Test Pyramid Gate)

The Story is a **User-Facing Feature / Multi-Step Flow**: Studio's visible interactions change (D-7), and a consumer journey is new. Its required layers are typecheck, unit, component, integration and guard, and **3 to 6 deterministic E2E scenarios** (SC-001 to SC-006 below, each run in Chromium and WebKit). Its pure parts (appearance, snapshot, derivation, composition, release tool) are verified at unit, integration and guard level with no E2E.

### 8.2 Layers

| Layer | What | Where |
|---|---|---|
| Typecheck and lint | All workspaces; the package's `.d.ts` emitted and consumed by Studio's page typecheck | `npm run typecheck`, `npm run lint` |
| Unit | `environmentAt`, `referenceValues`, palette, `validateSnapshot` rules (accepted and refused per rule), `deriveSnapshot`, `messageOf`, `compose`, `offeredAgent`, `guide`, draft functions, arrangement rules, version rule, manifest and ledger rules | package, core, agents, presentation-tools |
| Component (static markup, no DOM) | Existing Studio page suites, re-pointed; the new `World` props, handle and events; frames with controls; board and letter from fixtures; Preview fixtures; Source read-only | `apps/studio/test/page/**`, `packages/presentation/test/**` |
| Integration | Release tool: build, binding, pack, safety, provenance, activation, carry-forward, refusals; derivation equals Studio's production on the same fixture project | `tools/presentation/test`, `packages/core/test` |
| Guard (source) | Foundation and city guards (moved); subpath purity (no `node:` in the closure); page imports only the package; isolation constructs (FR-042) with planted samples; CSS selector rule; reserved names; one implementation (no module both in the package and Studio); marker in sources; test-diff rule for moved tests | package, studio, core, agents, sandbox |
| Guard (built output) | Per-entry import closure; marker present; identifier scan with the CodeMirror and Lezer rule; no inline style or `eval`; Studio page build and CSP tests (existing) | package (on `dist`), presentation-tools (on the packed tarball), studio |
| Packed artifact | `produce-local` tarball: safety, file set, `rdd-artifact.json`, offline install into a scratch consumer, entries imported in Node, Vite build of the Sandbox consumer case from the installed tarball | presentation-tools (new IT-R10 to IT-R12) |
| Browser (E2E and browser component checks) | §8.3 | new workspace `tests/browser` (`@rdd-toolkit/browser-tests`, private, development only) |
| Distribution | Product package assembly and verification, GT-X1, inventory, and the inventory delta compared with the actual difference from the Implement-start inventory; installed Studio checks that need no browser | tools/distribution (existing suites); delta in `verification/inventory-delta.md` |
| By hand | Sandbox approvals; the Product Owner's Studio before-and-after comparison; assistive technology | §8.6 |

### 8.3 Browser suite

- **Tool.** `playwright-core` **1.63.0**, pinned exactly as a development dependency of `tests/browser` only.
  - It is installed into the repository's `node_modules` at M2. No system-wide installation is needed.
  - It uses the already-present browser builds in `~/Library/Caches/ms-playwright` (`chromium-1243`, `webkit-2359`, which match 1.63.0).
  - If they are absent on a machine, `playwright-core install chromium webkit` downloads them, and that needs the Product Owner's authorization at that time.
  - Never in the product package (GT-X1; it adds nothing to the product inventory).
- **Pattern** (reused from established practice, with no Landing dependency):
  - one test per engine;
  - the browser launched inside the test and closed on finish;
  - a static server on an ephemeral loopback port, serving the Sandbox consumer case's build with the strict policy header `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'`;
  - Studio launched through the existing test helpers on a synthetic project (the fixture agent; no real agent);
  - fixed time zone (`America/Chicago`) and injected clock;
  - `securitypolicyviolation` and console errors collected and asserted empty;
  - network requests recorded.
- **Bounds.** 6 E2E scenarios × 2 engines, and at most 16 browser component checks (BC) × 2 engines. Target wall time is at most 5 minutes, to be measured at M11.
- **Limitations.**
  - WebKit touch drags are synthesized as pointer events with `pointerType: "touch"`. Chromium uses CDP touch input. Neither is a real device.
  - These are Playwright's engine builds, not branded browsers.

#### SC-001: Contained consumer journey [Happy Path]
- **Target Surface:** Sandbox consumer case (contract entries only), Chromium and WebKit.
- **Precondition:** The consumer page is served on loopback under the strict policy. The region is 960 × 600 inside a scrolling page. The synthetic snapshot has v1 `Released`, v2 `In Development`, one Story at Plan, one fix workspace, and a Fundamental area with 5 folders. Handlers record calls. The clock is injected at 2026-06-21 14:00.
- **Steps:**
  1. Load the page and wait for `onRest`.
  2. Through the handle, `center` the v2 folder; then press Enter on the focused entry in the entries list.
  3. Drag the carousel by touch 120 px at Ongoing's root edge to start the journey; then use the carousel control's "next" button.
  4. Activate New Story; open the v2 hub's Preview in a consumer window and follow an internal link with an anchor; open the same document in `SourceView`.
- **Expected Result (Pass/Fail Oracle):**
  - `onPlaceChange`, `onSelect`, `onFocusEntry` and `onTransition` (`turn`, `journey`) are reported with the expected place and entry kinds.
  - The handler for New Story is called once with the v2 `stories` target.
  - The Preview's internal link calls the consumer's handler with target and anchor.
  - Source is read-only.
  - Every element stays inside the region's box.
  - No request leaves the server, no policy violation occurs, no console error appears, and the marker is present.

#### SC-002: Studio journey on a synthetic project [Happy Path]
- **Target Surface:** Studio started by the test helper on a synthetic project, Chromium and WebKit.
- **Precondition:** The fixture project is initialized at methodology 2.2.0, with v1 `In Development` and Story `001-x` at Specify `Completed`, Plan `Not Started`. The fixture agent is installed. The viewport is 1280 × 800 and the clock is injected.
- **Steps:**
  1. Open Studio's page; navigate to the Story's level by keyboard (arrows, Enter).
  2. Open the Story's specification; switch to Source; then back to Preview.
  3. Open the `actions` pill; choose Run on Plan; read the letter's exact command; Cancel.
  4. With the document window's arrange control, move the window by keyboard (Arrow × 3) and resize it by single-pointer buttons.
- **Expected Result (Pass/Fail Oracle):**
  - The world draws the project (the hub permit "in development (recorded)").
  - The document opens in the pinned window.
  - Preview and Source render; Source is editable in Studio only where the session allows.
  - The board suggests Plan.
  - The letter's command equals `compose(...)` for the fixture agent.
  - Cancel dispatches nothing (the server log shows no start).
  - The window's rectangle changes by the expected steps within clamping.
  - Studio's CSP is the unchanged header, with no violations.

#### SC-003: Snapshot transitions and release sequence [Edge Case]
- **Target Surface:** Sandbox consumer case, Chromium and WebKit.
- **Precondition:** As in SC-001, at the v2 `stories` level.
- **Steps:**
  1. Pass a snapshot adding one Story; wait.
  2. Pass a snapshot removing another entry and advancing a Story's stage; wait.
  3. Pass a snapshot changing v2 to `Released`, then call `reset("ongoing")` 500 ms into the sequence.
  4. Enable forced reduced motion; repeat step 1 with another entry.
- **Expected Result (Pass/Fail Oracle):**
  - Steps 1–2 report `live` start and end, about 680 ms and 620 ms (± one frame tolerance under the frozen clock stepping).
  - Step 3 reports `release` start, then `cancelled` with no `end`, and the place is Ongoing's root with no running animation (animator `pending() = 0`).
  - Step 4 reaches the end state in one step and reports `start` and `end` in the same frame.

#### SC-004: Time, motion, visibility and small containers [Edge Case]
- **Target Surface:** Sandbox consumer case, Chromium and WebKit.
- **Precondition:** The region is **320 px** wide. Text is at 200 % (root font size doubled). The clock is injected at a twilight peak from `referenceValues`.
- **Steps:**
  1. Load; open a window and the board.
  2. Pause ambient motion; then resume.
  3. Hide the page (visibility emulation), wait 2 s, and show it.
  4. Change the injected clock to night.
- **Expected Result (Pass/Fail Oracle):**
  - At 320 px and 200 %, no element extends outside the region, the region has no horizontal overflow, controls are not clipped (bounding boxes inside their parents), and frames are full width.
  - Paused (and hidden), the computed `animation-play-state` of ambient elements is `paused`, SMIL is rendered still, and the animator starts nothing.
  - On show, the clock renews and ambient motion resumes.
  - The night environment equals `environmentAt` for the instant, and `ui` switches without a color transition.
  - The way back's computed lettering contrast is at least 4.5:1 in both results.

#### SC-005: Runtime isolation and failure containment [Guard]
- **Target Surface:** Sandbox consumer case under the strict policy, Chromium and WebKit.
- **Precondition:** Network, storage access, cookies and the globals `fetch`, `XMLHttpRequest`, `WebSocket` and `EventSource` are instrumented to record calls.
- **Steps:**
  1. Load with a valid snapshot and exercise SC-001 steps 1–3.
  2. Pass an invalid snapshot (a rule `S1` violation).
  3. Pass a snapshot whose drawing is made to throw (test-only fixture object state).
  4. Pass a valid snapshot again.
- **Expected Result (Pass/Fail Oracle):**
  - No instrumented global is called, no storage or cookie access occurs, and no request goes beyond the page's own files.
  - Step 2 shows the open country with the invalid-snapshot sentence.
  - Step 3 shows the open country with a sentence and calls `onFailure` once.
  - Step 4 draws the world again.
  - No policy violation occurs.

#### SC-006: Preview and Source security boundary [Guard]
- **Target Surface:** Sandbox consumer case, `./preview` and `./source`, Chromium and WebKit.
- **Precondition:** The document contains `<script>` and `<img src=x onerror>` raw HTML, an image `![a](http://127.0.0.1:<port>/probe.png)`, a `javascript:` link, an external `https` link, and an internal link with an anchor.
- **Steps:**
  1. Render it in `Preview`.
  2. Click the external link.
  3. Click the internal link.
  4. Open it in `SourceView`; type, paste and drop text.
- **Expected Result (Pass/Fail Oracle):**
  - No script runs (a sentinel global stays unset), and the raw HTML shows as text.
  - No request reaches `/probe.png`.
  - The `javascript:` link is not activatable.
  - The external link opens only on click, as a new page with `noopener` (no `window.opener`).
  - The internal link calls the handler with target and anchor.
  - Source text is unchanged after every edit attempt, and no `onChange` exists.

#### Browser component checks (BC, at most 16, each in both engines)

| ID | Check |
|---|---|
| BC-01 | Layout equivalence: Studio before and after each move phase. Frozen clock; bounding boxes and `z-index` order of the world layer, chips, notes, entries list, pills, windows and clouds at 1280×800 and 800×600 equal the M0 baseline within 0.5 px |
| BC-02 | Window controls by keyboard and by single pointer; clamping in viewport and contained modes; accessible names |
| BC-03 | Carousel controls (option on): one step each way, journey at an edge, names. Option off: nothing rendered |
| BC-04 | Touch: carousel drag, journey push threshold, frame move and resize |
| BC-05 | Keyboard scoping: in contained mode, keys outside the region do nothing; no `window`/`document` listener remains when no dialog is open (listener instrumentation) |
| BC-06 | Focus: the board and the letter return focus to the opener; roving focus in the entries list |
| BC-07 | Automated accessibility evidence: ARIA snapshots of the world, frames, board, letter, Preview and Source (roles, names, states); the drawing is hidden from assistive technology |
| BC-08 | Computed contrast of chrome text, chips and the way back at every `referenceValues` instant in both themes |
| BC-09 | Preview computed styles: the v3/003 fixtures under the approved sheet versus the transformed sheet are equal |
| BC-10 | Reduced motion via `prefers-reduced-motion` emulation: tweens end in one step, ambient still |
| BC-11 | Hidden page: animator idle, ambient paused |
| BC-12 | Pre-render: the package's Node import and a static-markup render without a DOM, then the client mount in the browser, with no error |

### 8.4 Release-tool and packed-artifact cases (integration)

New cases, besides IT-R1 to IT-R9 and GT-R1 to GT-R3 running unchanged:

| Case | What it covers |
|---|---|
| IT-R10 | Fresh presentation build, independent compile, binding, pack, integrity |
| IT-R11 | Packed artifact installed offline into a scratch consumer with its PD-1 dependencies from the local npm cache; entries import in Node; a Vite build of a minimal consumer from the installed tarball; per-entry closure on the installed package (no Markdown, CodeMirror or Lezer outside `./preview` and `./source`); notices complete against `dependencies` (AC-068) |
| IT-R12 | Provenance (i) and (ii) pass. Refusals: a tarball with one altered `dist` byte; a Studio page source change after packing; a carried artifact after a presentation source change |
| IT-R13 | Manifest and ledger activation. Existing ledger lines re-serialize byte-equal; `check` on the committed root unchanged; `studioBuiltFrom` refused without a presentation artifact and with a wrong value; contracts union with three contracts |
| IT-R14 | Version rule: carry when equal; minor; major on a contract-major change; reuse of a version for different bytes refused |
| IT-R15 | Ordered production refused without approval entries, or without `--compatibility` on the first presentation release; public-presentation refused without the decision, currency or pre-publication references |
| GT-R4 | Crafted unsafe presentation tarballs, one per safety rule (peer outside React, non-exact dependency, script, `bin`, link, file outside the allowed set) |

### 8.5 Studio preservation

- **Existing suites.** Every Studio, Core, agents, CLI and distribution suite passes, with moved tests changed only in specifiers (test-diff rule, §5).
- **Unchanged guards.**
  - CSP header and bundle tests;
  - page build (exact file set, no `px` in `studio.css`, as today);
  - foundation guards (moved, same rules);
  - the city guard (reserved names in one module);
  - `defaults.ts` values (asserted).
- **Layout equivalence.** BC-01 at each move phase (M3, M6, M7, M9).
- **The Product Owner's by-hand comparison** of Studio before and after on a synthetic project (AC-003), recorded in `tests/status/TEST-STATUS-by-hand.md`.

### 8.6 By-hand and assistive-technology checks (never claimed as automated)

| Check | Who | Recorded as |
|---|---|---|
| Sandbox approvals (§9) | Product Owner | `02b-sandbox-notes.md` |
| Studio before and after comparison (AC-003) | Product Owner | `TEST-STATUS-by-hand.md` |
| VoiceOver on the Sandbox consumer case and Studio: entries list, frames' controls, board, letter, Preview | Product Owner (assistive technology) | `TEST-STATUS-by-hand.md`, "performed" or "not performed". Automated ARIA evidence (BC-07) is reported separately (AC-061) |
| Real touch device | Product Owner, if wanted | Optional; otherwise reported as not performed |

### 8.7 Size and performance baselines and tolerances

| Measure | Baseline | Tolerance and justification |
|---|---|---|
| `studio.js` | Fresh build at `HEAD` (M0) | **+2 %** (about 31 KB). Extraction is byte-neutral apart from the controls, the region and snapshot conversion, which are small. A larger growth signals duplicated modules (two React or CodeMirror copies) |
| `studio.css` | M0 | **+6 KB**. Scoped selectors and the controls' rules |
| `environmentAt.toString()` | First build (M2) | **≤ 2,048 bytes** (NFR-005) |
| `./appearance` (min + gzip) | M2 | Recorded; asserted at the M2 value +10 % thereafter (regression guard) |
| `./world`, `./windows`, `./snapshot`, `./commands` | First complete build (M8) | Recorded raw and gzip; asserted at +10 % thereafter. `./world` and `./windows` contain no CodeMirror, Lezer, xterm.js or micromark |
| `./preview`, `./source` | M9 | Recorded; +10 % guard |
| City mapping (`city-measurement`, DOM-free) | Existing values | Unchanged rule (fails only at freeze-level values) |
| Static scene at rest | Existing rule | Nothing scheduled at rest except the clock and unpaused ambient animations (motion tests) |

Measurements are recorded in `verification/sizes.md`. A tolerance changes only with the Product Owner's agreement.

### 8.8 Estimated execution costs (estimates, from recorded durations)

| Run | Estimate | Basis |
|---|---|---|
| Full `npm test` today | about 12–13 min | 2026-12-16 run, 12 min 15 s |
| Full `npm test` after the Story | about 15–18 min | New package, browser and release suites. An estimate, not standing authorization: each run over 10 minutes is asked for under `TEST_METHODOLOGY.md` |
| Phase gate (affected workspaces) | about 3–7 min | Studio about 2–3 min; tools/presentation about 50 s today, plus page builds for provenance (about 2 × the page build time, measured at M0); distribution suites about 4 min when affected |
| Browser suite | about 3–5 min | 6 SC + 12 BC × 2 engines; measured at M11 |
| Release production (C2, C5) | about 3–6 min each | Fresh compile, pack, two page builds |

## 9. Sandbox plan (required before Tasks)

**Principle.** No disposable second implementation.
- What exists is used through the real foundation (the existing bridge).
- What is new (the frame controls, the carousel control, the sign tokens) is prototyped as **candidate modules written to the package's conventions**, under the case folder.
- On approval, Implement **moves** them into the package (M10), and the Sandbox case then imports them from the package. No candidate code is rewritten.

| Iteration | When | Case and what is reviewed | Uses |
|---|---|---|---|
| **S1** (`/rdd-sandbox`, before Tasks) | After Plan approval | `apps/sandbox/src/experiments/v2.1/005-shared-presentation/` reviews: **(a) `Q-020`** sign-specific face and lettering candidates over every season and the day, twilight and night range, with live contrast readouts against 4.5:1; **(b) window controls**: keyboard and single-pointer move and resize on the real `FloatingWindow` and the Porthole frame, candidate forms (title-bar Arrange menu versus inline handles with buttons), focus and names; **(c) carousel controls** (consumer option) and their placement; **(d) contained consumer look**: the foundation drawn in a 320 px, 640 px and 960 px region, using today's foundation with a candidate region wrapper | The real foundation via the existing bridge; candidate modules for the new controls and tokens |
| **S2** (planned implementation iteration) | After M7, **only on the Product Owner's explicit authorization** (Stage 5 iteration rules) | The same case on the **real package**: contained `World` and `./windows` in a region, the approved controls in place, the transitions and the ambient pause | The package's contract entries |

**Approved scope (2026-12-17).** S1 is approved with package-ready implementations of the `Q-020` correction, the accessible window operations, the carousel control and the contained presentation. Approved Studio behavior and the recorded Studio carousel limitation are preserved. S2 needs a separate decision after M7.

Sandbox records decisions in `02b-sandbox-notes.md`. If a Sandbox decision changes requirements or this plan, the Plan–Sandbox loop applies.

## 10. Risks and mitigations

| ID | Risk | Mitigation |
|---|---|---|
| R-1 | Two copies of CodeMirror or the Markdown libraries in Studio's page, which would break CodeMirror's state identity | PD-1 option A (decided): exact dependencies at Studio's versions; one-instance guard on the page build; editable editor and `SourceView` mounted together in a test |
| R-2 | Page builds A and B not byte-identical because of path-dependent output (Rolldown) | Run the provenance check from M5 on, while it is cheap to diagnose; normalize only documented path artifacts with the Product Owner's decision; stop if unresolved (§6.2) |
| R-3 | Studio regressions from fixed→absolute positioning, keyboard scoping or scoped CSS | `layout="viewport"` keeps the region full-screen; BC-01 layout equivalence at each move phase; existing suites; the Product Owner's comparison |
| R-4 | Bulk test import churn weakening tests | The test-diff rule (only specifiers change), reviewed at each gate |
| R-5 | `preview.css` byte-pin versus scoping | A documented specificity-preserving transformation; BC-09 computed-style equality |
| R-6 | Distribution closure and inventory refuse new pure modules | Re-export from each `index.ts`; inventory entries and their delta lines in the phase that adds, removes or relocates the module; distribution suites at that phase's gate |
| R-7 | Landing's documentation phase refuses a release with a presentation artifact | The compatibility run records it in both phases. It is Landing's phase choice, reported to the Product Owner, and not changed here |
| R-8 | Methodology-authority perception of exporting `guided.ts` | Unchanged meaning, guard on decisions, contract text calls it graphical guidance only |
| R-9 | `verify-page` needs committed sources, so PM-1 re-verification waits for the Product Owner's commits | Planned into C3; Implement keeps declarations valid (drift, not invalid) |
| R-10 | Scope and duration (13 phases) | The early-first order (D-9); circuit breaker; the Product Owner's approval for runs over 10 min |
| R-11 | Hydration mismatch for consumers that server-render `./world` | Declared client-only (plan-contracts §5.5) |
| R-12 | Touch and engines are emulated, not devices or branded browsers | Stated in every record; optional by-hand device check; `Q-007` unchanged |
| R-13 | Local-only tags block remote verification of tagged revisions | Stated at handover; synchronizing tags is the Product Owner's operation |
| R-14 | Core's in-memory port diverges from the filesystem port's semantics (BOM, invalid UTF-8, hidden names) | The same `readRecords` and walker code run over both; the derivation-equality test runs both ports over the same fixture written to disk |
| R-15 | The Codex command text embeds an absolute root | The consumer supplies a synthetic root; contract documents it |

## 11. Product Owner decisions

### PD-1 (decided 2026-12-17): option A, exact dependencies for `./preview` and `./source`

The Product Owner approved option A. The Markdown packages (`micromark`, `mdast-util-from-markdown` and the four GFM extension pairs) and the CodeMirror and Lezer packages that `./preview` and `./source` use become **exact runtime dependencies** of `@rdd-toolkit/presentation`, at Studio's pinned versions (spec FR-049, Revision 3).

**Required, and how each requirement is met:**

| Requirement | How |
|---|---|
| One compatible resolved instance of the CodeMirror core modules | The package declares the same exact versions Studio pins, so npm hoists one copy. Studio's editable editor imports `@codemirror/*` only through those copies (it composes on `sourceExtensions`). Guard: in Studio's page build, a Vite `load`-hook record shows exactly one resolved path per `@codemirror/state`, `@codemirror/view`, `@codemirror/language` and `@lezer/highlight`. A component test mounts the editable editor and `SourceView` together |
| No Markdown, CodeMirror or Lezer code in the lightweight entries | Built-output closure guard per entry (`./appearance`, `./snapshot`, `./world`, `./windows`, `./commands`, `./foundation`), resolved against the **installed** package, not entry names. A browser network record shows no such module requested when a lightweight entry loads (AC-068) |
| Independent, on-demand Preview and Source | Closure guard: neither entry imports the other. In the browser, loading `./preview` requests no `@codemirror/view`, and loading `./source` requests no `micromark` |
| Exact versions, complete notices | Safety rule: `dependencies` exact and limited to the PD-1 set. `THIRD-PARTY-NOTICES.md` is generated from the installed packages' licenses and checked complete against `dependencies` (IT-R11) |
| Offline installation by the approved consumer process | Scratch compatibility run (§6.4) extended. It installs the artifact by Landing's process (copied release directory, exact `file:` dependency, `npm ci --offline --ignore-scripts`) in a scratch consumer, with the PD-1 packages served from the local npm cache only. It records the result. No Landing file is written |
| Landing's safety rules accept the amended contract, unrelated restrictions unchanged | The same run executes Landing's `precheck` (tarball entry safety, lifecycle scripts, `bin`, bundled dependencies, exact dependency versions, identity, coherence) on the artifact. It also runs negative fixtures (a script, a `bin`, a range dependency) to show those restrictions still refuse |
| No expansion of the product package's third-party inventory | Distribution's `bundled` set and `descriptor.json` are unchanged (assembly check, AC-050). The PD-1 packages are the ones Studio's page already bundles |
| Installed versus executable payload | `verification/sizes.md` has two tables: installed dependencies (packages, versions, installed bytes) and each entry's executable browser payload (raw and gzip of the code a consumer's build includes for that entry) |

### TD-1 (decided 2026-12-17): option A, product inventory changes of the extraction

The Product Owner approved option A at the Tasks review (spec §12.5, Revision 4). The architecture of §1 and §3.1 is unchanged; the decision fixes what the distribution may show for it and what must be recorded.

- **Permitted:** Studio's built page files; first-party module additions, removals and relocations that the approved extraction strictly requires; the corresponding entries of `tools/distribution/contract/inventory.json`.
- **Prohibited:** third-party inventory expansion; presentation deliverables, tarballs, contract documents or release paths in the product package; unrelated distribution changes; operational behavior changes beyond the approved Story scope. A change outside the permitted list stops Implement for a Product Owner decision.
- **Inventory delta.** M0 records the starting inventory. Each phase that changes it adds, in the same change, one line per file to `verification/inventory-delta.md`: path, added, removed or relocated (with both paths), owning module and reason. M11 verifies that the delta equals the actual difference and that nothing is unexplained.
- **Sequencing recorded with the approved Tasks.** `shared/targets.ts` and `shared/languages.ts`, listed under M1, move at the start of M2 with the package skeleton, because Studio's page imports them and has no permitted route to them before the package exists (Tasks Slice 4).

### Noted with this plan (approval of the plan approves them; no separate decision)

- A development dependency `playwright-core` 1.63.0 (exact) in a new private `tests/browser` workspace, using the browser builds already cached on this machine. Any future browser download needs authorization at that time.
- `tools/presentation` gains development dependencies on `vite`, `@vitejs/plugin-react` and `@rdd-toolkit/distribution-tools` (to reuse `buildPage`) for provenance.
- **The `./foundation` entry, approved as internal (2026-12-17).**
  - It is for the Toolkit's internal migration and the existing Sandbox consumers only.
  - It is not a stable external contract, and Landing must not depend on it.
  - `CONTRACTS.md` and the entry's module header state its internal status. It is excluded from the `components` contract and its compatibility rules.
  - A guard keeps it from becoming a second implementation: every module it exports exists once, and the contract entries import it rather than copying it.
  - It is listed in the handover as "do not use".
- The `preview.css` specificity-preserving rewrite and the replacement of its byte-pin test by a transformation test (FR-032).

No other open decision remains. Routine names and module layout are resolved at Implement within this plan.

## 12. Traceability

### 12.1 Functional requirements

| FR | Phase | Verification |
|---|---|---|
| FR-001 | M2 | AC-001: package and dependency guard |
| FR-002 | M3, M6–M9 | AC-002: one-implementation and import guards |
| FR-003 | all | AC-003: existing suites, BC-01, the Product Owner's comparison |
| FR-004 | M6–M9 | AC-004: controller-import guard |
| FR-005 | M2–M9 | AC-005: entry closure guard on `dist` |
| FR-006 | M2, M3 | AC-001: Sandbox-name guard |
| FR-007, FR-008 | M4 | AC-006: rule fixtures |
| FR-009 | M4, M6 | AC-007; SC-005 |
| FR-010 | M1, M4 | AC-008: derivation equality |
| FR-011 | M4 | AC-009: equal markup |
| FR-012 | M6 | AC-010, AC-011; SC-001, SC-003 |
| FR-013 | M6 | AC-012; SC-001 |
| FR-014 | M6 | AC-013; SC-001 |
| FR-015 | M6 | AC-014; BC-06, BC-07 |
| FR-016 | M6 | AC-015; SC-005 |
| FR-017 | M6 | AC-016; SC-003 |
| FR-018 | M6 | AC-017 |
| FR-019 | M2, M6 | AC-018; SC-004 |
| FR-020, FR-021 | M6, M10 | AC-019; SC-004, BC-10 |
| FR-022 | M2 | AC-020 |
| FR-023 | M2 | AC-021 |
| FR-024 | M2, M10 | AC-022; SC-004 |
| FR-025 | M2 | AC-023 |
| FR-026 | M2 | AC-024: coverage record |
| FR-027 | M2 | AC-023 |
| FR-028 | M2 | AC-025 |
| FR-029 | M7 | AC-026 |
| FR-030 | M10 (S1) | AC-027; SC-002, BC-02 |
| FR-031 | M3, M5 | AC-028; BC-12 |
| FR-032 | M3, M6–M9 | AC-029: CSS guard; BC-09 |
| FR-033 | M3, M6, M7 | AC-030; SC-001, SC-004 |
| FR-034 | M3, M6, M8 | AC-031; BC-05, BC-06 |
| FR-035 | all | AC-032; SC-001, SC-002, SC-005 |
| FR-036 | M7 | AC-033 |
| FR-037 | M8 | AC-034; SC-002 |
| FR-038 | M8 | AC-035; SC-002 |
| FR-039 | M1, M8 | AC-036: compose equivalence |
| FR-040 | M9 | AC-037; SC-006, BC-09 |
| FR-041 | M9 | AC-038; SC-006 |
| FR-042 | M2–M9 | AC-039; SC-005 |
| FR-043, FR-044 | M5–M9 | AC-040: built-output scans |
| FR-045 | M10 | AC-041; BC-07, BC-08 |
| FR-046 | M10 (S1) | AC-042; SC-004, BC-08 |
| FR-047 | M5–M9 | AC-043: contract equals exports |
| FR-048 | M5 | AC-044; IT-R14 |
| FR-049 | M5 (PD-1) | AC-045, AC-068; GT-R4, IT-R11, compatibility record |
| FR-050 | M5 | AC-046; IT-R10, IT-R11 |
| FR-051 | M5 | AC-047; IT-R12 |
| FR-052 | M5 | AC-048, AC-058; IT-R13, compatibility record |
| FR-053 | M5, C2, C5 | AC-049; IT-R15 |
| FR-054 | M1, M11 | AC-050, AC-051, AC-068: distribution suites, one-instance guard |
| FR-055 | M3, M11 | AC-052; S1, S2 |
| FR-056 | M4–M11 | AC-053 |
| FR-057 | M0 | AC-054 |
| FR-058 | M3–M9, Reconcile | AC-055: §7.2 PM-1 |
| FR-059 | M0, M2–M11 | AC-056: §8.7 |
| FR-060 | C1–C6 | AC-059 |
| FR-061 | M2, M11 | AC-060, AC-061: §8.3, §8.6 |
| FR-062 | M10, C6 | AC-062: review of the allocation against tests and the handover |
| FR-063 | M10 | AC-063; SC-001, BC-04 |
| FR-064 | M10 (S1) | AC-064; SC-001, BC-03 |
| FR-065 | M10 | AC-065; SC-004, BC-11 |
| FR-066 | M6, M7, M10 | AC-066; SC-004 |
| FR-067 | C2, C6 | AC-067: handover and discovery records |

### 12.2 Acceptance criteria

**Every AC-001 to AC-068** is verified by the layer named for its FR above. In addition:

- AC-003 needs the Product Owner's by-hand comparison;
- AC-042 needs the Sandbox S1 approval;
- AC-059 is satisfied only at C6;
- AC-061 needs the assistive-technology record (performed or not performed);
- AC-067 needs Landing's unchanged `git status`;
- AC-068 needs the offline-installation and Landing safety results of the compatibility record.

**Non-functional requirements:**

- NFR-001: unit determinism, Node and browser equality in BC-12, which with NFR-002 and NFR-003 is AC-057;
- NFR-002: SC-005, SC-006;
- NFR-003: privacy scan;
- NFR-004 and NFR-005: §8.7;
- NFR-006: BC-07, BC-08;
- NFR-007: BC-12, SC-001, SC-002;
- NFR-008: the Sandbox import guard;
- NFR-009: notices check in IT-R11.

### 12.3 Scenarios to phases (for `/rdd-tasks`)

| Scenario | Unlocked by |
|---|---|
| SC-001 | M10, M11 |
| SC-002 | M10 |
| SC-003 | M6 + M11 |
| SC-004 | M10 + M11 |
| SC-005 | M6 + M11 |
| SC-006 | M9 + M11 |
| BC-01 | M3, M6, M7, M9 (each) |
| BC-02, BC-03, BC-04, BC-08, BC-10, BC-11 | M10 |
| BC-05, BC-06, BC-07 | M8–M10 |
| BC-09 | M9 |
| BC-12 | M5 |

# 007-visual-world-foundation — Implementation log

Execution record of `/rdd-implement` (full mode). Facts only: what ran, with which exit status, and what is pending. Nothing was committed, pushed or published by the agent.

## State

| Parent slice | Code | Verification | Product Owner scenario | State |
|---|---|---|---|---|
| 1. The foundation, consumed by the Sandbox | Complete (checkpoints 1.1 to 1.7) | **Automated gate passed** (after one Product Owner-authorized extra attempt, see *Circuit breaker*) | SC-003 **passed** (Product Owner, 2026-12-10) | **Complete** |
| 2. Studio adopts the world | Complete (checkpoints 2.1 to 2.5) | **Automated gate passed** | SC-001, SC-002, SC-004, SC-005 await the Product Owner, after the one consolidated contrast review | **Complete** (contrast review applied; SC-001, SC-002, SC-004 and SC-005 passed, Product Owner, 2026-12-10) |
| 3. Closing checks | Complete (3.1 to 3.3 done) | **Full `npm test` run once (authorized): 3 failures, all known and unrelated** | SC-006 awaits the Product Owner | SC-006 **passed and accepted** (Product Owner, 2026-12-10, including the movement correction); **the departure list was accepted** (Product Owner, 2026-12-10) |

## Slice 1

### 1.1 Entry condition and baseline record

- **Baseline commit:** `c461a4139785352cd799dd37efcf8dd02c27255d` ("feat(sandbox): commit the approved visual baseline"), made at the Product Owner's request on 2026-12-10. `git status` showed no change under `apps/sandbox` at the start of Implement.
- **Approved values read from the code of that commit** (plan PD-4), all equal to the plan's table: spacing 108 (`TWO_CITIES_PARAMS`), rocket 0.85, journey 200 ms (`DEFAULT_TRAVEL_MS`), push 50 px (`DEFAULT_THRESHOLD`), gesture gap 140 ms, turn 750 ms, 75 degrees, depth cue 0.2, label fade 14 degrees, longitude lines 15 degrees, `in-out-cubic`, carousel 260 ms, settle delay 140 ms, spring-back 240 ms, release 220 ms, lock 350 ms, key bump 1,500 ms and 46 px, season crossfade 1,000 ms, cloud (45 %, 10 %, 132 px, 800 ms, fades 24 and 12 px), document window 42 % with limits 300 × 180 (margin 8, top 44), cloud limits 380 × 240 (margin 8, top 8). They are now `defaults.ts`, pinned by `defaults.test.ts`.
- **Baseline test runs** (through `npm test`, at `c461a41` with a dirty working tree of other Stories' changes):
  - Sandbox: **108 passed of 108** (7 files).
  - Studio's page, boundary and gate set (`-- test/page test/boundary test/gate test/automatic`): **405 passed of 405** (29 files).
- **Baseline reference views for SC-003:** **not captured by the agent** (no browser is driven; SC-003 is the Product Owner's). The comparison point is the Sandbox at `c461a41`; how to run it beside the refactored one is prepared when the scenario is handed over.

### 1.2 to 1.7 What was done (code checkpoints)

- **The foundation** is `apps/studio/src/page/world/`: `layout/` (geometry, transition, track), `primitives/` (box, kit, text), `look/` (skin, mix, lights, celestial, chromeTokens, materials, extras, season, sky, `useResolvedTheme`, `pastel/`), `objects/` (the architectural objects, `states.ts`, `catalog.tsx` with `WorldObject` and `renderObject`, `sign.tsx`, `rocket.tsx`), `scene/` (`Scene`, `BackRoad`, `useNavigation`, `WorldBoundary`), `motion/` (`animator`, `useSeason`, `useCloud`), `chrome/` (window maths and stack, `FloatingWindow`, `TitleBar`, `Breadcrumbs`, `SeasonSwitch`, `cloud/`), `defaults.ts`, `world.css`, and `index.ts` (explicit names only). 45 Sandbox modules (two pairs merged into one file each) were **moved** (not copied) by a script that repointed every import; the foundation holds 57 files in all, with the new ones; the Sandbox imports the foundation only through `apps/sandbox/src/world.ts`.
- **Objects take their state** (`WorldObject`): the five mock lookups became parameters; `symbols.ts`, the symbol map and the mock tables stay in the Sandbox, whose `symbolShapes.tsx` is now the adapter (`worldObjectOf`, `renderSymbol`) that maps its classification and mock state to a `WorldObject`. Recognition failure and state failure are kept apart (plan C-1): `renderObject` draws the generic building or billboard only for an unrecognized entry, a malformed state counts as unavailable, a throwing drawing is redrawn neutral, and only a throw there too gives the generic object.
- **Navigation, motion, cloud:** `useNavigation` is the baseline's carousel, flip, journey and gesture guard, moved as one unit with every `requestAnimationFrame` and timer replaced one for one by the animator (`motion/animator.ts`, the only foundation source that schedules). `useSeason` and `useCloud` likewise. `04-two-cities/index.tsx` fell from 777 to 414 lines, a composition of the foundation plus the experiment's tuning panel, time-of-day slider, mock notices, mock document, mock shell and a Sandbox-only "simulate a scene failure" control that throws inside `WorldBoundary`.
- **The historical experiments** (`03-world-layout` and its concepts) changed **import paths only**, plus: its `ongoing/shapes.tsx` takes the one `Rocket` from the foundation; its `terminal/cloudShape.ts` takes `Box`, `clamp01`, `easeInOut` and `stages` from it; its `DocumentWindow` uses the foundation's `TitleBar` and its window-control class.
- **Not changed:** nothing under `apps/studio/src/server`, `apps/studio/src/shared`, `packages/*` or `apps/cli`; no `package.json` or `package-lock.json` (VC-03: the working tree shows no manifest or lockfile change since the baseline); Story 006 untouched.

### Departures and deviations (for the reconcile record, AC-027)

| ID | What | State |
|---|---|---|
| DEP-1 | Every inline `<style>` element of the moved chrome (breadcrumbs, season switch, the cloud's two) became rules of `world.css`; theme-dependent values go through custom properties (`--chip-hover`, `--sw-hover`, `--sw-focus`, `--ct-*`, `--tc-plus`, `--w-control-hover`). The Sandbox's own `DocumentWindow` keeps its `<style>` (Sandbox code). | Done, no visual change intended |
| DEP-2 | Reduced motion: every scripted transition reaches its end in one step (animator); the lit-window and halo fades, the window entrance and the chrome transitions are stilled by one `@media (prefers-reduced-motion)` rule of `world.css`; the journey's 250 ms under reduced motion became instant; the ambient animations were already still (`calm`). | Done; nothing changes without the preference |
| DEP-3 | Chrome text sizes in `rem` (breadcrumb chips 13 px to 0.8125 rem, season switch 12.5 px to 0.78125 rem, close puff 15 px to 0.9375 rem, cloud watermark 10 px to 0.625 rem, title bar 14 px to 0.875 rem and its close 16 px to 1 rem). | Done; identical at the default text size |
| DEP-4 | Notice caption under the placeholder cloud | Slice 2 |
| DEP-5 | Contrast: see *Contrast record* | Recorded, nothing adjusted (consolidated review before slice 2's scenarios) |
| Dev-a | `lampsOf` and `planOf` stay in `objects/documents.tsx` and `objects/site.tsx` (next to the drawing types they return), not in `states.ts`; `wilderness`, `journey` and `levelKey` are in `layout/track.ts`; the structural `WorldEntry` types are in `layout/geometry.ts`; the launch-site extras palette is `look/extras.ts`. | Minor placement differences from plan §2.2, same behavior |
| Dev-b | The breadcrumb chip's capitalization rule (which recognized a version name such as `v1`) left the foundation (VC-01 forbids recognizing RDD names there): the foundation shows the names it is given and the Sandbox capitalizes (`03-world-layout/capitalise.ts`). Same text on screen. | Done |
| Dev-c | The Sandbox keeps `symbolShapes.tsx` as an adapter, so its tests keep calling `renderSymbol` and pass with import paths changed only. | Done |
| Dev-d | VC-02 reads "no distribution contract file names the Sandbox": `tools/distribution/contract/exclusions.json` names it as the segment that is **never** packed, the opposite of a dependency. The guard skips that one file and forbids a dependency, an `apps/sandbox` path or an import specifier naming the Sandbox everywhere else in production sources and manifests. | Interpretation, to confirm at the reconcile record |

### Assertion change register

No assertion was weakened, deleted or skipped.

- **Studio `test/boundary.test.ts`:** the exact list of page file names gained the foundation's 55 names (nothing removed or relaxed); one `describe` was added (VC-01, VC-02, VC-05, the scheduler rule, planted samples).
- **Sandbox tests:** import paths only (the foundation's modules are imported through `../src/world.js`); `symbols.test.ts` and `architecture.test.ts` still call `renderSymbol` with the same arguments.
- **Moved unchanged to `apps/studio/test/page/world/`:** `seasons.test.ts` (7 tests), `gesture-guard.test.ts` (the "gesture guard" block), `cloud-shape.test.ts` (the "cloud silhouette" block), `geometry-kit.test.ts` (the "geometry kit" block). The Sandbox suite is therefore **86 tests** against 108 at the baseline (22 moved); their old identities keep their last recorded result in `TEST-STATUS.md`.
- **New tests** (not changes): `defaults.test.ts` (VC-06), `motion.test.ts` (VC-07), `objects.test.ts` (VC-08), `chrome.test.tsx` (VC-12 foundation part).

### Contrast record (candidates for the consolidated review, nothing adjusted)

Computed from the foundation's own tokens in both themes (`chrome.test.tsx`, and one ad-hoc computation with `vite-node`, below). All text pairs pass 4.5 to 1: chips, current chip, window title, body, muted text, accent, controls, body text on code, the terminal text on the cloud's fill, and Studio's terminal foreground on the cloud fill in both themes; each of Studio's 16 terminal colors is at least 3 to 1 against the cloud fill in both themes. **Below the 3 to 1 non-text threshold, light theme only:** the placeholder cloud's **plus** (`#c4a095`) on the sky (`#f4d9d0`) at **1.78 to 1** and its dashed **outline** (`#cfa99d`) at **1.60 to 1**. The dark theme passes (4.20 and 3.41). The test documents exactly this set; when the Product Owner decides the consolidated proposal, the expected set becomes empty.

### Verification record (slice 1 gate, so far)

| Step | Result |
|---|---|
| `npm run build` | exit 0 (run twice; the built page is unchanged in size, `studio.js` 1,294.30 kB and `studio.css` 11.73 kB, because the page does not use the foundation yet) |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 |
| `npm test -- --workspace apps/sandbox` | exit 0, **86 passed of 86** |
| `npm test -- --workspace apps/studio -- test/page test/boundary test/gate test/automatic`, attempt 1 | exit 1: **507 passed, 2 failed** of 509 (the new guards VC-01 and VC-02: my matching rules) |
| the same, attempt 2 (after correcting both rules) | exit 1: **508 passed, 1 failed** of 509 (the VC-01 guard again) |
| VC-03 dependencies unchanged | recorded: no manifest or lockfile change since the baseline |

After the Product Owner's direction (one authorized additional attempt):

| Step | Result |
|---|---|
| the same Studio set, **attempt 3** (the authorized one, guard corrected to resolved import paths) | exit 0: **509 passed of 509** (37 files) |
| `npm test -- --workspace tools/distribution` (the dependent that packs the page) | exit 0: **584 passed of 584** (33 files) |
| `npm test -- --workspace apps/cli -- test/studio.test test/studio-output test/studio-process test/studio-settings` (the dependent's Studio tests that need no pseudo-terminal) | exit 0: **115 passed of 115** (4 files) |
| `vite build` of the Sandbox as refactored and of a copy of the baseline (both into the scratchpad) | both built; scripts 1,573,671 bytes now against 1,571,006 at the baseline, stylesheet 6,027 against 3,976 bytes (the foundation's `world.css`) |

The terminal- and process-heavy Studio and CLI suites (`studio-scenarios`, `studio-terminal-scenarios`, the server tests) were **not rerun**: this slice changes nothing under the server, the shared code, Core or the CLI, and the built page is unchanged in size (the page does not use the foundation until slice 2); they run in slice 3's single full `npm test`.

Not yet run: SC-003 (the Product Owner's).

### Circuit breaker (`TEST_METHODOLOGY.md` §4): history and resolution

- **Failing test:** `apps/studio/test/boundary.test.ts` > "Studio page world boundary (guard, Story v2/007)" > "imports only React and its own files, and reads no project, server, storage, network or location (VC-01, FR-003)".
- **Attempt 1:** failed (with the VC-02 guard) because a rule matched the word `"location"` in an `aria-current` label.
- **Attempt 2:** failed again: `src/page/world/chrome/cloud/Cloud.tsx imports ../../look/skin.js: expected … not to match /…\.\.\/(?:\.\.\/)+(?!world)…/`. Classification (§6): a defect in the new guard test, not in product code and not flaky: the rule matched any import climbing two levels, including legitimate imports between the foundation's own folders. **The breaker stopped here** and the Product Owner's direction was requested.
- **Product Owner direction (2026-12-10):** authorize exactly one additional attempt with the guard corrected to resolved import paths and proper directory containment, preserving the original boundary guarantees.
- **The correction:** each relative import is resolved against the importing file's directory and must stay inside `src/page/world` (`escapesFoundation`); the name checks (`sandbox`, `/server/`, `documents/`, `terminal/`), the allowed-import rule (React and own files only) and every other rule are unchanged, and the planted-sample test gained four cases of the new function (a legitimate `../../look/skin.js` and `./cloudShape.js` pass; `../../../terminal/…` and `../../../../server/…` from the same folder are caught). Before the attempt a static check (no test run) confirmed that none of the guard's other rules matched any foundation source.
- **Attempt 3 (the authorized one):** **passed**, 509 of 509. The count of failed attempts for this test stays at two; the third attempt was an authorized exception, and no further attempt was or is available.

### Disclosure

One ad-hoc computation (`npx vite-node` over a scratch script outside the repository, to compute the contrast figures above) made `npx` download `vite-node` from the npm registry once into the npx cache. It touched no repository file, manifest or lockfile, and no test or build uses it. Nothing else used the network.

## Next action

**SC-003 by the Product Owner** (Safari), against the baseline. Slice 1 is marked complete only after it passes; slice 2 does not start before.

### How SC-003 is set up (for the Product Owner)

The refactored Sandbox and a copy of the baseline (the Sandbox and Studio's sources exactly as at `c461a41`, extracted with `git archive`, sharing the repository's installed packages) run side by side:

- refactored, from the repository: `npm run dev -w @rdd-toolkit/sandbox`, then <http://127.0.0.1:5173/#/04-two-cities>
- baseline, from the scratchpad copy: `cd /private/tmp/claude-501/s/527847015304/scratchpad/baseline/apps/sandbox && ../../node_modules/.bin/vite --port 5174`, then <http://127.0.0.1:5174/#/04-two-cities>

The steps and the oracle are plan SC-003 (the carousel by wheel, drag and keys; hover and lit windows; entering a Story folder and going back by breadcrumb; the journey, first briefly then deliberately; a rocket's document and the cloud terminal; the four seasons in light and dark; the gallery at `#/05-architecture-gallery` object by object, state by state and theme by theme; `#/03-world-layout` with its five skins). Differences to look for are only those of DEP-1 to DEP-3: none at the default text size and without the reduced-motion preference. The scratchpad copy can be cleared by a reboot; it is recreated with the same `git archive` command.

## Slice 1 closed

SC-003 passed (the Product Owner, 2026-12-10; recorded in `tests/status/TEST-STATUS-by-hand.md`). Slice 1 is complete: code, automated gate and scenario. No Show-Runner applies (none is configured). Slice 2 starts.

## Slice 2

### 2.1 to 2.5 What was done (code checkpoints)

- **2.1 The guarded close.** `DocumentController.requestClose()` saves pending edits first (the same path as opening another document); a failed save, a conflict or a stopped channel keeps the window open, keeps the text and says why (`STAY_UNSAVED`, the sentence `open()` already used). After a successful close `Navigation.leave()` replaces the history entry so a reload does not bring the document back. `close()` is unchanged (the history case).
- **2.2 and 2.3 The layout.** `apps/studio/src/page/WorldLayout.tsx`: the world layer (the baseline's open country at rest: `Scene` with no items, inside `WorldBoundary`, `aria-hidden`, no pointer events, no navigation input, memoized on theme, season and viewport), a chip bar (project name and root, connection state in words), the controls (the existing theme control and the foundation's season switch, placed inline), the "Knowledge" window (the existing observed view, no close control, the empty-workspace hint while no document is open), the document window (the existing `DocumentWorkspace`, title bar with the guarded close) and the terminal cloud (placeholder button with the notice caption under it; opening it starts a terminal; the open cloud hosts the existing `TerminalArea`; the close puff closes the selected terminal with the existing confirmation; the cloud collapses when the last session ends and focus returns to the placeholder; sessions that already exist show the open cloud at once). `App.tsx` keeps every controller and all wiring; only its returned markup changed.
- **Foundation additions needed by Studio** (no visual change in the Sandbox): `Cloud` gained `masked`, `scroll` and `disabled`; `SeasonSwitch` gained `inline`; `useCloud` gained `jump` and an initial phase; `documentVars` moved from the Sandbox's `DocumentWindow` into the foundation (`chrome/tokens.ts`); `TitleBar`'s close label is optional.
- **2.4 Narrow windows and tokens.** Below 900 CSS pixels each window takes the full width and the controls move to a bar at the bottom (`@media (max-width: 56.25em)` in `studio.css`, which the Story v2/005 test requires); the window bodies read the pastel skin's document tokens as the page's colors; the page-level `main` and `body` rules were replaced.
- **2.5 Tests.** `test/page/world-layout.test.tsx` (the composition and its checklist, the world's failure boundary logic and sibling structure, accessibility and contrast, nothing stored), four tests of the guarded close added to `documents-controller.test.ts`, the page-inventory list gained `WorldLayout.tsx` and `tokens.ts`.

### Departures and deviations (additions to the register)

| ID | What | State |
|---|---|---|
| DEP-4 | A caption under the placeholder cloud carries the permission notice word for word (or, when terminals cannot be opened, the reason in words), because the guarantee requires the notice whenever a terminal can be opened and the baseline's placeholder has no text. The one new visible element of the Story. | Done |
| DEP-5 | Contrast, Studio's presentation: see *Consolidated contrast review* | Recorded; **awaiting the Product Owner's single decision** |
| Dev-e | The knowledge window carries the sentence the document workspace shows when nothing is open ("Documents open from the project view: choose a file entry in Knowledge."), so that capability message is not lost while no document window exists. | Done |
| Dev-f | The document window's title shows the project-relative path while the workspace still shows its own path heading and kind, so the path appears twice. | Provisional presentation (plan C-4) |

### Verification record (slice 2 gate)

| Step | Result |
|---|---|
| `npm run build` | exit 0; `studio.js` 1,399,215 bytes (1,294,305 before the Story, +104,910), `studio.css` 16,711 bytes (11,739 before, +4,972) |
| `npm run typecheck`, `npm run lint` | exit 0, exit 0 |
| `npm test -- --workspace apps/studio -- test/page test/boundary test/gate test/automatic`, attempt 1 | exit 1: 527 passed, 3 failed of 530 |
| the same, attempt 2 | exit 0: **530 passed of 530** (38 files) |
| `npm test -- --workspace apps/sandbox` | exit 0: **86 of 86** |
| `npm test -- --workspace tools/distribution` | exit 0: **584 of 584** |
| `npm test -- --workspace apps/cli -- test/studio.test test/studio-output test/studio-process test/studio-settings` | exit 0: **115 of 115** |
| VC-03, VC-16 | recorded: no change under `apps/studio/src/server`, `apps/studio/src/shared`, any manifest or the lockfile |

**Attempt 1 failures (three tests, each failed once, then passed):** (1) `theme.test.tsx` "is usable at 200% zoom…" required `@media (max-width: 56.25em)` in `studio.css`, which my replacement of the page's `body` padding rule had removed: a real regression of an existing guarantee, fixed in the product by keeping that media rule for the narrow layout (the test was not touched); (2) and (3) two defects in my new `world-layout.test.tsx` (a fixture whose shape the page did not read, and a forbidden word `index` that matches `tabindex`): corrected in the new test. No existing assertion was changed or weakened. Not rerun: the terminal- and process-heavy suites (nothing under the server, shared code, Core or CLI changed); they run in slice 3's full `npm test`.

### Consolidated contrast review (Product Owner decision pending; nothing applied)

All text pairs of the chrome pass 4.5 to 1; Studio's status colors pass 3 to 1 on the window body and the chips in both themes; Studio's 16 terminal colors pass 3 to 1 on the cloud's fill. The pairs below the thresholds are exactly these (computed from the foundation's own tokens; the tests `chrome.test.tsx` and `world-layout.test.tsx` pin this set), grouped by the token that fixes each. All are values of the approved baseline, so changing one is a visual change that the Product Owner decides, once, as a whole.

| # | Token (`world/look/pastel/palette.ts`) | Now | Pairs and ratios now (needs) | Smallest change | After | Visible effect (Studio and Sandbox share the token) |
|---|---|---|---|---|---|---|
| 1 | light `document.token.string` and `.inserted` | `#2f7a4a` | on code 4.38 (4.5) | `#2e7648` | 4.61 | 3 % darker green in code strings and added lines: imperceptible |
| 2 | light `document.token.number` | `#a4571a` | on code 4.43 (4.5) | `#a2561a` | 4.51 | 1 % darker: imperceptible |
| 3 | light `document.token.comment` | `#85797f` | on code 3.48, on body 4.02 (4.5) | `#71676c` | 4.54 / 5.25 | comments in code about 15 % darker: visible, still muted |
| 4 | dark `document.token.comment` | `#9a93b0` | on code 4.35 (4.5) | `#9d96b2` | 4.51 | 3 % lighter: imperceptible |
| 5 | light `cloud.plus` and `cloud.stroke` (the placeholder cloud's plus and dashed outline) | `#c4a095`, `#cfa99d` | on the sky 1.78 and 1.60 (3 for non-text) | `#937870`, `#93786f` | 3.04, 3.04 | the placeholder's plus and outline about 25 to 29 % darker: **visibly stronger than the approved look** (the dark theme already passes) |

Options for the Product Owner: **(A)** approve 1 to 4 and 5; **(B)** approve 1 to 4 and keep 5 as approved, recording the placeholder's faint indicator as a known limit (the control keeps its accessible name and its caption in words); **(C)** other. The recommendation is B only if the approved faintness of the placeholder matters more to you than the 3 to 1 rule for that one indicator; otherwise A. Applying is one edit to the palette file, then the computation reruns (the tests' recorded sets become empty or the kept pair).

### How SC-001, SC-002, SC-004 and SC-005 are set up (after the contrast decision)

Fixture project (prepared outside the repository): `/private/tmp/claude-501/s/527847015304/scratchpad/fixture-project` (initialized with the repository's CLI; `knowledge/fundamental/alpha.md` with a link, `beta.md`, `knowledge/ongoing/v1/v1.md`; `.rdd/local.json` holds the theme Light). Start Studio on it, from the repository's build, with:

```bash
cd /private/tmp/claude-501/s/527847015304/scratchpad/fixture-project && node /Users/you/Desktop/products/rdd_toolkit/apps/cli/bin/rdd.js studio
```

The steps and the oracle are plan SC-001 (open, read, edit, theme, season, reload), SC-002 (the terminals in the cloud), SC-004 (stop and reconnect with open windows) and SC-005 (reduced motion, a narrow window and the Sandbox's "simulate a scene failure"; the Sandbox runs with `npm run dev -w @rdd-toolkit/sandbox`).

### Consolidated contrast review: decided and applied (2026-12-10)

**Option A approved by the Product Owner: all five groups applied, once**, in `world/look/pastel/palette.ts` (nothing else): light `token.string` and `token.inserted` `#2f7a4a` to `#2e7648`; light `token.number` `#a4571a` to `#a2561a`; light `token.comment` `#85797f` to `#71676c`; dark `token.comment` `#9a93b0` to `#9d96b2`; light `cloud.plus` `#c4a095` to `#937870` and `cloud.stroke` `#cfa99d` to `#93786f`. This is the recorded departure DEP-5 (the Sandbox shows the same values, because the tokens are shared). The two tests that had pinned the failing sets now assert that no pair is below its threshold (`chrome.test.tsx`: the placeholder's plus and outline are at least 3 to 1 on the sky in both themes; `world-layout.test.tsx`: every highlighting color is at least 4.5 to 1 on the window body and on code in both themes); no other assertion changed.

Affected verification only (the full regression gate was not repeated, by the Product Owner's direction): `npm run build` exit 0; `npm test -- --workspace apps/studio -- test/page/world` exit 0, **114 of 114** (9 files: the foundation's tests and `world-layout.test.tsx`); `npm test -- --workspace apps/sandbox` exit 0, **86 of 86** (the tokens are shared). Typecheck and lint of the two edited tests and the palette passed (exit 0).

## Next action

The Product Owner's scenarios **SC-001, SC-002, SC-004 and SC-005** (Safari or the browser of their choice, stated in the record) on the built page; slice 2 is marked complete only after they pass. Handed over with the fixture and the steps in the conversation; outcomes go to `tests/status/TEST-STATUS-by-hand.md`.

## Slice 3

### 3.1 The built page and the package

- `npm run build` exit 0. Built page: `studio.js` 1,399,215 bytes and `studio.css` 16,711 bytes (1,294,305 and 11,739 at `f987f03`: +104,910 and +4,972); one script, one stylesheet, no inline `<style>`, no external origin; the foundation's `world.css` rules are in `studio.css`.
- `distribution pack --out <scratchpad>`: exit 0, `rdd-toolkit-0.0.0.tgz`, 830,088 bytes, **191 entries**, SHA-256 `992bbfde51f5510047c9abf58530f365593f737cbda658f5a114add87e738065` ("published and verified"). Evidence stays in the scratchpad, not in tracked files.
- **Entries:** the package holds exactly the same three page files (`index.html`, `assets/studio.css`, `assets/studio.js`), whose sizes equal the build's. **Nothing of the Sandbox is in it** (the one name match is the methodology's `rdd-sandbox` skill resource). No new third-party entry (no manifest, lockfile or dependency change). The count rose from 185 (the last candidate) to 191 because of six modules of Story 006's records reader in Core and methodology (`dist/records/*`), which are not this Story's; this Story adds no entry.
- The distribution tests (584 of 584) ran twice (slice 2 and the full run) and passed.

### 3.2 The records

**Module inventory with single locations (AC-001).** The foundation is `apps/studio/src/page/world/` (57 files, 165 exported names), each concern in one place: `layout/` (geometry, transition, track), `primitives/` (box, kit, text), `look/` (skin, mix, lights, celestial, chromeTokens, materials, extras, season, sky, `useResolvedTheme`, the Pastel Isometric skin in `pastel/`), `objects/` (the architectural objects, `states.ts`, `catalog.tsx`, `sign.tsx`, `rocket.tsx`), `scene/` (`Scene`, `BackRoad`, `useNavigation`, `WorldBoundary`), `motion/` (`animator`, `useSeason`, `useCloud`), `chrome/` (window maths and stack, `FloatingWindow`, `TitleBar`, `Breadcrumbs`, `SeasonSwitch`, `tokens`, `cloud/`), `defaults.ts`, `world.css`, `index.ts`. **Duplicate check** (every exported name searched for a second declaration in the Sandbox): one real duplicate was found and removed (`levelKey` in the Sandbox's `cities.ts`, now the foundation's). The remaining name matches are not second implementations of reusable visual functionality: the three historical skins (`frosted-glass`, `architectural-realism`, `art-deco-gilt`) each implement the foundation's `WorldSkin` with their own look (`building`, `billboard`, `palette`, `label`, `terrain`…), and a few one-line local helpers of the historical launch-site and Mission Control code (`clamp`, `font`, `clamp01`, a different `STAGES` list, a local `Scene` component) existed as local copies in the baseline and are left as they were.

**The AC-014 checklist against the built page.** Every item is present in the built script: the project's name and root, every connection state's words (including "Studio has stopped"), the observed view's statuses, markers and activity words, the opening of a document from an observed entry, the document statuses and actions (Unsaved changes, Cannot save, Read-only, No longer on disk, Check disk, Keep my version, Use the disk version, Recreate with my version), the terminal notice **word for word**, the terminals' unavailable and restart words, "Earlier output was dropped.", the closing confirmation ("End the program and close", "Keep it open") and the Season and Theme groups. The composition tests (`world-layout.test.tsx`) check the same items by structure.

**Departures for acceptance (AC-027, BR-3).**

| ID | Departure | Reason | State |
|---|---|---|---|
| DEP-1 | Inline `<style>` elements became `world.css` rules plus custom properties | Studio's content security policy forbids inline style elements | Done; no visual change intended; SC-001 to SC-005 passed |
| DEP-2 | Reduced motion: every scripted transition ends in one step; fades and entrances stilled by one rule; the 250 ms journey became instant | FR-010 | Done; nothing changes without the preference; SC-005 passed |
| DEP-3 | Chrome text sizes in `rem` | Studio's relative-units guarantee | Done; identical at the default text size |
| DEP-4 | A caption under the placeholder cloud carries the notice (or the reason terminals cannot open) | The notice must show whenever a terminal can be opened; the baseline's placeholder has no text | Done; the one new visible element; SC-002 passed |
| DEP-5 | Five contrast groups (code strings and added lines, numbers, comments in light; comments in dark; the placeholder's plus and outline in light) | The 4.5 to 1 and 3 to 1 thresholds | **Approved by the Product Owner (option A), applied once** |
| Dev-a to Dev-f | Placement differences, the breadcrumb capitalization rule moved to the Sandbox, the Sandbox's adapter, the VC-02 reading, the Knowledge window's hint sentence, the path shown twice (all in the register above) | Plan §2.2 placement, VC-01, FR-015 | Done; **the Product Owner's acceptance of DEP-1 to DEP-4 and Dev-a to Dev-f is requested with SC-006** |
| Dev-g | The Sandbox's `levelKey` duplicate removed (slice 3 found it) | FR-001 | Done |

**The recorded diff of the Story's files (VC-16, AC-022).** Changed by this Story: `apps/studio/src/page/` (the new `world/`, `WorldLayout.tsx`, `App.tsx`, `studio.css`, and in `documents/` `DocumentWorkspace.tsx`, `controller.ts` and `navigation.ts`), `apps/studio/test/` (`boundary.test.ts`, `page/world/`, `page/world-layout.test.tsx`, `page/documents-controller.test.ts`), all of `apps/sandbox`, this Story's folder and `tests/status/`. **Nothing** under `apps/studio/src/server`, `apps/studio/src/shared`, any manifest or `package-lock.json`, and no file of Story 006 or of the methodology resources (the working tree also holds Story 006's changes in `packages/*`, `apps/cli` and `tools/*`, which are not this Story's).

### 3.3 The full `npm test` (one authorized run)

`npm test` ran once, as authorized (about 8 minutes, exit 1): **4,071 executed, 4,068 passed, 3 failed**, 7 not executed (skipped). Per workspace, all passed except two: `apps/cli` 710, `apps/sandbox` 86, `apps/studio` **992**, `packages/agents` 104, `packages/methodology` 244, `packages/schemas` 27, `tests/reporter` 30, `tools/distribution` 584, `tools/migration-fixtures` 52; `packages/core` 975 of 976; `tools/methodology` 264 of 266 (7 skipped).

The three failures are **known and unrelated to this Story**, reported as such:

1. **`tools/methodology` `test/boundary.test.ts`, two tests** ("names no development-copy file in any runtime source" and "allows the D-3 exception only for the Claude Code adapter"): this is **Issue `Q-017`**, registered by Story v2/006 (open, no decision yet): the Sandbox file `apps/sandbox/src/experiments/04-two-cities/cities.ts` names `DEVELOPMENT_METHODOLOGY` in a comment and a string, and the guard scans `apps/sandbox/src`. The file is part of the baseline you committed (`c461a41`), so Q-017's description of it as uncommitted is now out of date, and this Story's two edits to that file (the `CityId` import and `levelKey`) do not touch the naming. I changed nothing for it; the decision Q-017 asks for is yours.
2. **`packages/core` `test/initialization-faults.test.ts`** "a write fails at every step (AC-011) > reports the path and the mapped reason, …": a 5,000 ms timeout (5,391 ms) under the full run's load. **It is already in the flaky registry** (`tests/status/FLAKY.md`) and Core is not touched by this Story. Rerun in isolation through `npm test` it **passed** (26 of 26, this test in 503 ms and 3,159 ms), as the registry records. No new entry or fix was made.

No failure is attributable to this Story's changes. `Q-011`, `Q-012` and `Q-014` did not occur in this run. The gate is therefore **not a complete passing run** of the repository, and no such claim is made.

### The verification statement (AC-029)

**Ran:** build, typecheck and lint (exit 0); the automated suites above, including the foundation's guards and tests, Studio's page, boundary and gate suites (and in the full run all 992 Studio tests), the distribution tests and a pack inspection; the Product Owner's by-hand scenarios SC-003 (slice 1) and SC-001, SC-002, SC-004 and SC-005 (slice 2), **in a browser that was not stated**. **Not performed:** SC-006; any verification in Chrome, with VoiceOver, with input methods, or of hostile terminal output (`Q-013`); a browser check of the content security policy beyond the Product Owner's SC-006 run. **Release Blocker `RB-002` and Issue `Q-007`** (Studio's partial real-browser verification) are neither settled nor widened by this Story; what the world's presentation leaves unverified in a browser (every browser other than the one used, the new windows and cloud, keyboard operation in them) is added to what they cover and is recorded at Reconcile. The foundation's failure boundary is verified by its logic, the sibling structure of the layout and the Sandbox's simulated failure in SC-005, **not** by a Studio browser run of a real scene failure (plan PI-2).

### SC-006 (for the Product Owner): policy, nothing lost, nothing stored

Run Studio on the fixture project, open the browser's Web Inspector console, and keep it open for the whole scenario:

```bash
cd /private/tmp/claude-501/s/527847015304/scratchpad/fixture-project && node /Users/you/Desktop/products/rdd_toolkit/apps/cli/bin/rdd.js studio
```

1. Use the page throughout: move and resize the windows, choose a season, open and close the cloud.
2. Open `alpha.md`, choose Source, and make a conflict. Start this command in a shell first, then at once click into the editor and **keep a key pressed (continuous typing) for about five seconds**: the page then has unsaved edits when the file changes on disk.

```bash
(sleep 3; printf '\nexternal change\n' >> /private/tmp/claude-501/s/527847015304/scratchpad/fixture-project/knowledge/fundamental/alpha.md) &
```

3. With the conflict showing, press the document window's **close control**: the window must stay open and say why, with no text lost. Resolve the conflict (for example "Keep my version") and press close again: it closes.
4. **Expected:** the console reports **no** content-security-policy violation at any point; the first close keeps the window open and states why; the second closes it; browser storage holds only the terminal capability key (`rdd-studio-terminal`) as before.

### SC-006 outcome and the correction it led to (2026-12-10)

The Product Owner reported that every checked behavior of SC-006 worked as expected, **except that the document window could not be moved** while the terminal cloud could.

- **Investigation:** not a defect introduced by the transfer. `FloatingWindow` (the baseline's `windows/FloatingWindow.tsx`) offered resizing from its eight edges and corners only; it had no move. Only the cloud could be moved (by its body, with `clampRect`), and the baseline's document window was never movable. It was a missing capability that the Studio layout made visible.
- **Correction (minimal, local, no architectural change):** a press on a window's **title bar** now drags the window. Three small additions in the foundation's chrome: `moveRect` and `dragHandleOf` in `chrome/window.ts` (`moveRect` is the cloud's own `clampRect({...start, x + dx, y + dy})`), the press, move and release handlers in `FloatingWindow.tsx` (it also raises the window, as any press does), and a `data-window-handle` and `w-titlebar` class on `TitleBar` (cursor `grab`, no text selection, `touch-action: none`) with one rule in `world.css`. A press on a control inside the title bar (the close button, a toggle) keeps its own meaning, and a press in the body, the editor or a resize handle starts no move. **Unchanged:** resizing, the viewport and minimum-size constraints (the same `clampRect`), window stacking, and the document editor and workspace.
- **Consequence to accept:** the Knowledge window (same `TitleBar`) and the Sandbox's document window (same `FloatingWindow` and `TitleBar`) can now be moved the same way. This is a new interaction the baseline did not have (Dev-h in the register), requested by the Product Owner.
- **Targeted verification** (no full gate): `npm run build`, `typecheck` and `lint` exit 0; `npm test -- --workspace apps/studio -- test/page/world test/boundary test/page-build test/page-bundle` exit 0, **186 of 186** (four new tests: the move maths, its limits, the handle rule on fake targets, the title bar's markup with the resize handles and the close control unchanged); `npm test -- --workspace apps/sandbox` exit 0, **86 of 86**. The built page is 1,399,841 and 16,790 bytes. Pointer behavior in a browser is the Product Owner's confirmation, not tested here.

### SC-006 accepted (2026-12-10)

The Product Owner confirmed that the document window moves by its title bar, and **accepted SC-006, including the movement correction (Dev-h)**. No test was run for this confirmation and nothing was committed.

### The departure list accepted (AC-027, 2026-12-10)

The Product Owner **approved the entire departure list, DEP-1 to DEP-5 and Dev-a to Dev-h**, which satisfies AC-027 (every departure from the baseline is listed with its reason and accepted). No additional test was run and nothing was committed or pushed.

## Final state

| Parent slice | State |
|---|---|
| 1. The foundation, consumed by the Sandbox | Complete (SC-003 passed) |
| 2. Studio adopts the world | Complete (SC-001, SC-002, SC-004, SC-005 passed; DEP-5 applied) |
| 3. Closing checks | Complete (package inspected, records written, one authorized full `npm test`, SC-006 passed and accepted, departures accepted) |

**Implement is `Completed`.** Material for `/rdd-reconcile` (not done here): the departure register and its acceptance; the module inventory; the verification statement and what stays unverified (every browser but the one used, VoiceOver, hostile output `Q-013`, `RB-002`/`Q-007` neither settled nor widened); Issue `Q-017` (the Sandbox's `cities.ts` names a methodology file, so two `tools/methodology` guard tests fail; its text calls the file uncommitted, now outdated; the decision is the Product Owner's); the flaky Core test in `FLAKY.md`; the open point carried to roadmap Story 016 (the version craft has no neutral drawing); and the Fundamental knowledge to update (`product/studio.md`, `technical/studio.md`, `technical/workspace-architecture.md`, `technical/build-and-tooling.md`, `testing/test-infrastructure.md`, the Sandbox README, and probably a page on the visual world). The package statement of the last candidate (`rdd-toolkit-0.0.0.tgz`) was not regenerated: no candidate evidence bundle was made for this Story.

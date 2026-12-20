# Discovery: source state (R-T2) and current architecture

Story `v3/005`, Specify. Read-only discovery recorded 2026-12-17. Nothing in the Toolkit, Landing or any other repository was changed by it. **Provenance:** *verified* means the agent ran the stated command or read the cited line in this session. *Reported* means a read-only discovery subagent of this session established it with citations, and it was not independently re-run. Line numbers are at `82b84f6`.

## 1. Repository and release state (the T-2 start record, brief T-2 §1 and §7 item 6)

| Item | State on 2026-12-17 | Provenance |
|---|---|---|
| Local `HEAD` | `82b84f6b21fb238d4ffbc794dde23f2cd36f9ba6` ("docs: complete Reconcile of v3/004 and close the Story"); working tree clean before this Story's registration | verified (`git status`, `git log`) |
| Remote `origin/main` | `82b84f6b…`, equal to local `HEAD` (`git ls-remote origin refs/heads/main`); `main...origin/main` with nothing ahead or behind | verified |
| Release tags | `presentation-1` to `presentation-5` exist **locally only**: `git ls-remote --tags origin` lists no tag. `presentation-4` → `f217cbd`, `presentation-5` → `362517c` | verified |
| Releases root | `presentation-releases/presentation-1` … `presentation-5`, `ledger.jsonl`, `MANIFEST.md` | verified |
| Preferred public-presentation release | `presentation-5`: `public-presentation`, Documentation `1.2.0` carried from `presentation-4`, describes `v3-development@811650d…`, source `362517c`, contracts `{ manifest: 1, documentationFormat: 1 }`, no presentation artifact | verified (`manifest.json`, ledger) |
| Landing's pin | `presentation-1` (internal, Documentation only), per Landing's `vendor/rdd-toolkit/manifest.json` | reported |
| Versions | v3 `In Development`; Stories 002, 003, 004 `Completed`; 001 `Not Completed` | verified |
| v3/002 OpenAI Codex integration | Completed and reconciled. It changed the page's `commands/*` (composer, protocol, controller, PaperComposer), `terminal/protocol.ts` and `WorldLayout.tsx` (6 lines); the command text stays server-composed through the agent adapters | reported; composition verified (`server/commands.ts:145`) |
| v3/003 Markdown rendering | Completed and reconciled. It changed `documents/Preview.tsx`, `markdown.ts` and added `documents/preview.css`; Issue `Q-032` (Preview text fixed at 16 px) is Open | reported; registry verified |
| v3/004 public Documentation and release mechanism | Completed and reconciled; manifest version 1 reserves the `presentation` artifact kind, the contracts `appearance`, `snapshot`, `components` and `studioBuiltFrom` **by name only** | verified (`MANIFEST.md` §3; `tools/presentation/src/manifest.ts:111` refuses `studioBuiltFrom`) |
| Show-Runners | None configured (`knowledge/fundamental/show-runners/` absent) | verified |
| PM-1 impact check | `node tools/presentation/dist/cli.js impact --json` → `{"drift":[]}`, exit 0 | verified |

**Changes since Landing's record at `b1ee83d`:** `git diff --stat b1ee83d HEAD` shows no change under `apps/studio/src/page/world/` or `apps/sandbox/src/` (reported; the world file and line counts were re-verified as unchanged). Every fact of brief T-2 §1 about the foundation therefore still holds, with the corrections below.

## 2. Revalidation of brief T-2 §1 claims

| Claim (brief T-2 §1) | Finding at `82b84f6` |
|---|---|
| `world/`: 80 files, about 8,000 lines, imports only `react` and its own files, guarded, one entry importing `world.css` | **Unchanged.** 80 files, 8,151 lines (verified). Guard: `apps/studio/test/boundary.test.ts:505-620` (import rule, forbidden constructs, reserved names, scheduling only in `animator.ts`, planted samples). `index.ts` has explicit named exports and `import "./world.css"` (reported) |
| The Sandbox reuses it through one bridge, `apps/sandbox/src/world.ts` | **Partly inaccurate (already so at `b1ee83d`).** The world bridge is single and guarded (`boundary.test.ts:584-597`), but two older bridges import other Studio page sources: `experiments/03-world-layout/terminal/studioTerminal.ts` (xterm port, theme, terminal cloud) and `experiments/03-world-layout/documents/studioViewer.ts` (`studio.css?raw`, `renderModel`, `Preview`, `LinkView`, `SourceEditor`), used by `03-world-layout`, `04-two-cities`, `06-command-composer` and `v2/010`. No guard covers them. Eight Sandbox case folders import the world bridge |
| City mapping in `city.ts`, `ongoing.ts`, `facts.ts`, `observation.ts`, `CityWorld.tsx`; `worldOfArea(tree, area, facts)` is pure; input types private | **Unchanged; signature mis-stated.** Actual: `worldOfArea(showTree: boolean, area: AreaView \| undefined, facts: Facts = initialFacts()): WorldState` (`city.ts:316-318`), total, with catch-all fallbacks. Input types are private to the page (`observation.ts`, `facts.ts`) and restated separately in the server wire types (`server/observation/types.ts`, `server/records.ts`) and in Core (`packages/core/src/observation/types.ts`); no shared module |
| `primitives/text.ts:10` calls `document.createElement("canvas")` unguarded | **Unchanged** (verified); it runs lazily at the first text measurement, i.e. during the first render |
| `scene/useNavigation.ts` adds a page-wide `keydown` listener | **Unchanged** (verified at `:367-368`, on `globalThis`, filtered by an `ignoreKeysIn` selector) |
| `studio.css` has global `:root`, `html`, `body` rules and fixed full-screen `.world-page`/`.world-layer` | **Unchanged.** Also a global `*` reduced-motion rule. **Additionally**, world components set `position: fixed` in style objects (`Breadcrumbs`, `SeasonSwitch` unless `inline`; `FloatingWindow`; `Cloud`), and `board.css`/`paper.css` hold fixed veils. `world.css` itself has no `:root`, `html` or `body` rule |
| No programmatic camera or navigation interface | **Inaccurate at hook level.** `useNavigation` returns `go`, `reset(city?)`, `travelTo(city)`, `center(index, animate?)`, `shiftBy`, `setSelectedId`, `rescale` and `atRest`, and `quickJump.ts` drives them. **Accurate at component level:** `CityWorld` exposes no camera or navigation prop or handle; control is internal to the page |
| Appearance: `season.ts` pure; `sky.ts` mixes pure rules with `skyAt`, which imports layout; `palette.ts` exposes `palettes`, `paletteOf`, `chrome` | **Unchanged.** `index.ts` exports `paletteOf`, `palettes`, `Palette` but not `chrome` (reachable as `pastelIsometric.chrome`) |
| `studio.js` 1,574,783 bytes | The `dist` on disk is 1,575,838 bytes (`studio.css` 46,640), built 2026-12-16 between the v3/002 and v3/003 commits; not proven to equal `HEAD`. Fundamental records 1,570,532 / 40,280 at the close of v2/011 |

## 3. Architecture map relevant to extraction

### 3.1 Studio page build and policy

- `apps/studio`: private, single export `.` (the server). React 19.3.1, Vite 8.4.1. Page libraries (React, CodeMirror, xterm.js, micromark) are development dependencies **bundled into one page script** (`codeSplitting: false`), never runtime dependencies of the product package.
- **Content Security Policy** (`server/headers.ts:10`, verified): `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self' ws://127.0.0.1:<port>; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`, asserted byte for byte by `test/page-bundle-csp.test.ts`. Inline `<style>`, `setAttribute('style')`, `cssText` and `insertRule` are forbidden in `src/page` except the xterm adapter. React style objects (CSSOM) are permitted.
- CSS arrives through module side effects: `world/index.ts` → `world.css`; `commands/StoryBoard.tsx` → `board.css`; `commands/PaperFrame.tsx` → `paper.css`; `terminal/xterm-view.tsx` → `xterm.css`; `main.tsx` → `studio.css`, `documents/preview.css`.

### 3.2 Where each presentational capability lives (W = foundation `world/`, P = page module)

| Capability | Location and coupling |
|---|---|
| World drawing, objects, states, layout, motion, live changes, release sequence drawing, fixes shop, pad rocket, sky satellite, way back, fruit tree, kite drawings | W (pure React) |
| Two-city composition: recognition, mapping, levels, captions, words, entries list helpers, continuity, adoption | P: `city.ts`, `ongoing.ts` (pure, total), `versions.ts`, `shortcuts.ts`, `quickJump.ts`; `CityWorld.tsx` (composition component with the entries list, focused-entry chip, pills, shortcuts, release sequence wiring; reads `document.activeElement`) |
| Window frames | W: `FloatingWindow`, `TitleBar`, `window.ts` (rect maths, stack); drag and resize by pointer capture only. P: `DocumentLayer.tsx` arranges them (pinned right at 42 %, unpinned in the middle) |
| Terminal cloud frame | W: `chrome/cloud/Cloud.tsx` (+ shapes), body is `children`. P: `TerminalCloud.tsx` (no xterm import); the emulator is `terminal/xterm-view.tsx` |
| Story Actions Board | W: `objects/storyBoard.tsx` (drawing). P: `commands/StoryBoard.tsx` (global `resize`, capture `keydown`, `visibilitychange` listeners while mounted), `board.ts`, **`guided.ts` (pure suggestion rules from `Facts`)**, `board.css` |
| Letter (Paper composer) | P only: `PaperComposer.tsx`, `PaperFrame.tsx`, `paper.ts`, `paperTiming.ts`, `flight.ts`, `composer.ts` (pure state machine), `controller.ts` (connection), `protocol.ts` (wire types) |
| Exact command text, agent list, models, efforts | **Server and `packages/agents`**: `server/commands.ts:145` calls `adapter.invocation.commandPrompt`; Claude Code `/${command} ${text}`, Codex `[$cmd](root/skillPath) text`; choices declared by the adapters (Claude Code models opus/sonnet/haiku and efforts low–max; Codex a typed model id and efforts low–max with xhigh). The adapters import `RddFailure` from `@rdd-toolkit/core`, whose single barrel also exports filesystem code: **not browser-safe as packaged** |
| Markdown Preview | P: `documents/markdown.ts` (render model, micromark + mdast + 4 GFM extensions; raw HTML as text), `Preview.tsx` (images never loaded; external links `target=_blank rel=noopener noreferrer`; internal links through an injected `linkView`; **anchor scrolling supported**), `preview.css`. **Coupled to CodeMirror language packages and `@lezer/highlight`** for code-block highlighting (`highlight.ts:1-11`, verified). Independent of the editor and the document session (the Sandbox already uses it so) |
| Source view | P: `source-editor.tsx` (CodeMirror view: an editor) |
| Knowledge Search | W: kite, sail, result icons. P: `search/*` (controller with injected `send`) |
| Working Tree Review | W: fruit tree. P: `workingTree/*` |

### 3.3 Records and the observed state (snapshot inputs)

- **Core's record readers are pure:** `packages/core/src/records/values.ts`, `markdown.ts`, `documents.ts` (C1–C9) have no `node:` import (verified by search); `documents.ts` imports contract-set types from `@rdd-toolkit/methodology`. `records/project.ts` is filesystem-bound.
- **Not reachable from a browser today:** Core exports one entry whose barrel also exports filesystem code; `packages/methodology/src/location.ts` and `checksum.ts` import `node:` modules (reported).
- Server `server/records.ts` `messageOf()` maps project records to the `records` message (pure); Story 000 is dropped there. Page `facts.ts` `reduceFacts` validates closed sets: `pending | unsupported | failed | read`; a fact is a value or a reason (`missing`, `unreadable`, `invalid`, `ambiguous`). `observation.ts` reduces the observation protocol to `ObservationView`.
- Unknown states are drawn as "no information", never defaulted (`world/objects/states.ts`); a beacon count is exact only when every row is readable.

### 3.4 Time and motion

- `App.tsx` calls `useClock()` (default `() => new Date()`, injectable), derives the theme (`daylightAt(now) >= 0.5`) and passes `now` to `WorldLayout`, which computes `skyAt(...)` and `seasonAt(now)`.
- Reduced motion: the animator reads `prefers-reduced-motion` when a tween starts; `kit.tsx` reads it at render to still SMIL; CSS rules still ambient animations.
- Only `animator.ts` schedules; at rest only the minute clock timer is pending. **There is no ambient-motion pause**: CSS infinite animations and SMIL run unless reduced motion applies.
- Global access in shareable code: canvas (text), `keydown` (navigation), `visibilitychange` (clock), `matchMedia` (theme, reduced motion), pointer capture (frames), `innerWidth`/`resize` (`WorldLayout`), board and flight listeners, `ResizeObserver` (`PaperFrame`).

### 3.5 Release tooling

- `tools/presentation/src/manifest.ts`: `ArtifactKind = "documentation" | "presentation"`; extra manifest fields refused; `studioBuiltFrom` refused (verified); contracts = union of artifact contracts plus `manifest`; gate 6 checks only `documentationFormat`.
- A `presentation` artifact can be introduced **only through a test seam** (`produce.ts:46, 244-248`); no CLI path. `--carry-artifacts <release>` carries non-documentation artifacts byte for byte.
- `safety.ts`: the file allow-list exists only for the documentation kind; a presentation tarball gets the privacy and `package.json` rules only.

### 3.6 Distribution

- The product package's page is built in memory with Studio's own Vite configuration (`tools/distribution/src/page.ts`). Third-party packages under `node_modules/` must equal the descriptor's `bundled` list. `presentation-boundary.test.ts` (GT-X1) refuses any presentation deliverable in the inventory, components or contract.
- `AGENTS.md` §6 *Presentation deliverables* already permits shared presentation implementation to be bundled into Studio inside the product package; Studio's real capabilities stay outside it. **No constitutional change is needed for this Story.**

## 4. Verification limitations relevant to this Story

- The repository has no DOM library or browser driver (Fundamental `technical/visual-world.md`): pointer, focus, real rendering and hook behavior in a browser have no automated test; by-hand checks by the Product Owner are the precedent.
- Chrome is unverified (`Q-007`); no assistive technology has been used (`product/visual-world.md`).
- The `dist` bundle sizes on disk are not proven to equal `HEAD`.

# Discovery: Landing consumer requirements

Story `v3/005`, Specify, 2026-12-17. **Status of these inputs:** consumer requirements of RDD Toolkit Landing, approved by the **Landing** Product Owner as Landing's requirements. They authorize nothing in the Toolkit and are not authority over Toolkit architecture (brief T-2 "Authority"; addendum §1). The Toolkit Product Owner decides scope, design, contracts and timing. Read-only; Landing was not modified. Landing repository `/Users/you/Desktop/products/rdd_toolkit_landing` at `6bab007` (`main`, equal to its `origin/main`).

## 1. Inputs located and read

| Required input | Location (Landing) | State | Read |
|---|---|---|---|
| Brief T-2 | `knowledge/ongoing/v1/stories/006-toolkit-integration-and-single-source-of-truth/brief-t2-presentation-package.md` | Approved by the Landing PO as consumer requirements (Story 006 Plan revision 2, 2026-12-16) | In full, by this session |
| Live Demo addendum | `knowledge/ongoing/v1/stories/005-interactive-live-demo/brief-t2-live-demo-addendum.md` | Story 005 spec revision 3, 2026-12-16, decision OQ-15 A. Its §1 states handing it over is the Landing PO's action; it is listed as still open in Story 005 (§7 below) | In full, by this session |
| Story 005 approved specification | `…/005-interactive-live-demo/01-spec.md` (revision 3, approved 2026-12-16), hub, `architecture-alignment.md`, `research-notes.md` | Specify `Completed`; later stages suspended by the Landing PO | In full, by a read-only subagent |
| Story 006 integration specification and plan | `…/006-…/01-spec.md` (revision 2 + amendment 2.1, approved), `02-plan.md` (revision 2, approved), hub, `handover-inputs.md`, `architecture-analysis.md`, tasks and log for T-2 status | Implement `In Progress`, 7 of 11 slices; slice 8 (unit D) waits for external gate X-2 (a T-2 release meeting brief §7) | By a read-only subagent |
| Appearance-token mapping and approved visual decisions | Landing Story 002 `02b-sandbox-notes.md` (UI tokens, environment, dawn and dusk), `apps/landing/styles/tokens.css`, `006-…/handover-inputs.md` §6 | Approved in Landing Story 002 | By a read-only subagent |

**No required input is missing.**

**Addendum handover (recorded 2026-12-17).** The addendum's own text says its handover is the Landing Product Owner's action, and Landing's Story 005 still lists it as open. At the review of this specification the Product Owner, "acting as both the Landing and Toolkit Product Owner", confirmed that "the Live Demo addendum has been delivered to and accepted by Toolkit as consumer requirements", and directed that the handover be recorded without modifying Landing. It is recorded here; Landing's own record of it is the Landing Product Owner's to update.

**Stale statements in Landing's records (information for Landing, no Toolkit action):** Landing's Story 005 hub and alignment record say T-2 is "not registered" and that only `presentation-1` exists; Landing's records show no adoption of `presentation-2` to `presentation-5`.

## 2. Brief T-2 (Story 006) — summary of requirements traced by the specification

- **§3 goals:** a package Studio is built from (world, data-to-city mapping, snapshot contract, window frames, appearance export); consumers supply data, controllers and camera direction; a dependency-free appearance export; included in the T-1 release mechanism with identity proving Studio and Landing share it.
- **§4 clauses (a)–(k):** (a) draws only from a passed snapshot; (b) no server, filesystem, network, storage, shell or agent capability, no `node:` import; (c) consumer supplies controller and every handler, unhandled actions not offered; (d) controlled navigation and camera (set/observe city, level, focused entry; journey; framing; user navigation allowed); (e) injectable clock and season defaulting to real clock; (f) reduced motion as Studio, plus consumer pause of ambient motion (WCAG 2.2 SC 2.2.2); (g) separable entries `./appearance` (no React, no dependency), `./appearance/base-palette.css`, `./world`, `./windows`, `./snapshot`, none pulling CodeMirror, xterm.js or the Markdown renderer, Preview only as a separate entry; (h) safe at pre-rendering or declared client-only; (i) styles and keyboard confined to the package's region, no global `html`/`body`/`:root` rules except the palette's custom properties, no unscopable page-wide listener, no forced full-screen layout; (j) strict CSP compatible; (k) Studio is built from the package, guarded, no second copy.
- **Packaging:** ESM with types; `react`, `react-dom` 19 peers; no other runtime dependency preferred, any declared exactly; no lifecycle scripts, no `bin`, no links; `LICENSE` and notices; `rdd-artifact.json` written once; browser restrictions apply only to browser entries.
- **§5.1 `appearance` v1:** `environmentAt(now)` self-contained (`new Function("return " + environmentAt.toString())()` runs); Studio's rules (seasons with 3-day crossfade, 45° N, noon 12:00, daylight and twilight curves, UI day at daylight 0.5); Studio derives from it; `basePalette`; `referenceValues` (season boundaries ±3 days, sunrise, sunset, noon, midnight, twilight peaks, ≥ 2 time zones); `base-palette.css` only custom properties on `:root` named `--rdd-<group>-<name>[-<theme>][-<season>]`; rename or removal is major.
- **§5.2 `snapshot` v1:** both knowledge trees (name, type, size, children) and per-path recorded facts; `validateSnapshot → Problem[]` with rule; "recorded, not verified" and "no information" never zero.
- **§5.3 `components` v1:** props and controlled-navigation interface of `./world` and `./windows`.
- **§5.4:** runtime marker `rdd-toolkit-presentation-marker` in `./world` and `./windows`; listed infrastructure identifiers absent (server endpoints, protocol message names, `node-pty`, `xterm`, `@codemirror`, `WebSocket`).
- **§5.5:** artifact kind `presentation`; contracts `appearance`, `snapshot`, `components`; `studioBuiltFrom { package, integrity }` equal to the presentation artifact's integrity, also in Documentation-only releases that carry it.
- **§6:** coordination with v3/002 and v3/003; new development consumes the package; no retrospective Sandbox migration required; Distribution integrity, Shared Core, Sandbox isolation preserved.
- **§7 acceptance evidence:** (1) a release with the `presentation` artifact, `producedBy`, matching `rdd-artifact.json` and `studioBuiltFrom`, `internal` at least and `public-presentation` before Landing's first deployable build; (2) test evidence for (a)–(k) including the Studio guard; (3) self-containment test and `referenceValues` from Studio's rules; (4) `validateSnapshot` accepted and rejected fixtures; (5) marker present and identifiers absent in `./world` and `./windows` build output; (6) the start record (R-T2), including v3/002 and v3/003 outcomes.
- **§9 questions:** workspace package or restructure inside `apps/studio`; controlled-navigation design; whether window bodies are exported and when; package name.

## 3. Live Demo addendum (Story 005) — needs

Landing priority: **Essential** N-07, N-08, N-09, N-11, N-12, N-13, N-14, N-16, N-17; **Desirable** N-15; **Deferred** Working Tree Review. Missing Essentials make the demo unpublishable; Landing never substitutes. The addendum restates that document editing, live terminals, command dispatch, observation, real-project search and the working tree are never exported.

| ID | Need (paraphrase) |
|---|---|
| N-07 | Window move and resize without dragging: a single-pointer and a keyboard alternative, or controlled position and size props; WCAG 2.2 SC 2.5.7 and 2.1.1 |
| N-08 | Studio's entries list and focused-entry chip, bound to controlled navigation; drawing hidden from assistive technology |
| N-09 | Animated transitions between successive snapshots (rise, sink, slide) and the release sequence; reduced motion, consumer pause and cancellation on reset; start and completion observable |
| N-11 | Story Actions Board presentation: six rows, recorded states, Run offered / needs direction / withheld, guidance; Run calls a consumer handler; Studio's board uses it (guard) |
| N-12 | Letter and command composer presentation as Studio pre-fills it; Send and Cancel call handlers; never dispatches; Studio's letter uses it (guard) |
| N-13 | Pure stage-suggestion and exact command-composition logic (or equivalent release data), browser-safe; Studio calls the same functions (guard); agent list versioned |
| N-14 | Studio's actual read-only Markdown Preview **with its Source view** as a separate entry, v3/003 outcome; internal-link activation calls a handler with target and anchor; no editor, autosave or session; "no CodeMirror" evidence asked |
| N-15 | *(Desirable)* Knowledge Search presentation over consumer data or handler |
| N-16 | `Q-020` resolved (≥ 4.5:1 both themes); shared entries meet WCAG 2.2 AA at every date and time the appearance model produces (SC 1.4.3, 1.4.11, 2.2.2, 2.5.7), by a Toolkit fix or a Toolkit-offered consumer departure mechanism |
| N-17 | Pure snapshot derivation from a project's `knowledge/` files (path and content, or structured input), applying the record contracts of the declared methodology version; equal to Studio's own derivation (guard); no `node:` in the browser entry |

## 4. Additional asks found in Story 005 and Story 006 (not in brief §4 or N-07–N-17)

Found by comparing the texts; each is the subagent's inference from the cited Landing requirements. Dispositions follow the Product Owner's decisions of 2026-12-17 ([01-spec.md §12](./01-spec.md#12-product-owner-decisions-2026-12-17)). "Blocks" states whether the disposition, as it stands, prevents Landing Story 005 (Interactive Live Demo) or Story 006 (Toolkit integration) from meeting its own approved requirements without a Landing-side change; every Landing integration still needs the applicable verified releases (FR-060).

| # | Ask (Landing source) | Disposition | Consumer-side obligation | Blocks S005 / S006 |
|---|---|---|---|---|
| A-1 | Touch navigation, and a non-drag alternative for the carousel (S005 FR-012, NFR-05) | **Accepted.** Touch through pointer events (FR-063); a single-pointer carousel control, an option off by default and not enabled in Studio (FR-064) | Enable the carousel control in the demo | No / No |
| A-2 | A machine-readable "capabilities" declaration checked by Landing's gate (S005 FR-041, AC-047b) | **Rejected** as a manifest field (BR-008): a contract version's documented entries and exports are its capabilities | Revise S005 FR-041 and AC-047(b) to check required capabilities through the contract majors and the `components` contract's documented exports | **Yes, S005** (FR-041 and AC-047(b) cannot be met as written) / No |
| A-3 | No animation frames at rest; nothing animates while hidden (S005 NFR-04) | **Accepted** (FR-021, FR-065) | None | No / No |
| A-4 | No `color`/`background-color` transitions on themed elements (S005 NFR-07) | **Accepted** for the package's styles (FR-024) | The website's own styles remain Landing's | No / No |
| A-5 | Drawing-failure containment observable by the consumer (S005 NFR-09, AC-042) | **Accepted** (FR-016) | None | No / No |
| A-6 | Reflow at 320 px and 200 % text (S005 NFR-06) | **Partly accepted.** The package owns its contained components at a 320 px container and 200 % text (FR-062, FR-066) | Landing provides the container and owns the page's layout, reflow and text around it | No / No |
| A-7 | Preview opened at a given heading (S005 FR-019) | **Accepted** (FR-040) | None | No / No |
| A-8 | Hover, tap and focus observability with stable object-kind identity (S005 FR-007) | **Accepted** for hover, selection and focus with identity and kind (FR-013); a tap is a pointer activation reported through the action's handler (FR-014, FR-063) | Key "tap" explanations on handler calls, not on a separate tap event | No / No |
| A-9 | A `rdd` CLI matching the pinned release's methodology version (S005 FR-027, FR-034b) | **Rejected as out of scope**: the CLI is not a presentation deliverable and no release carries it | Obtain a matching CLI by another route (for example built from the release's tagged source revision, noting that the tags are local-only, or a verified product package of the same methodology version) under Landing's own Story | **Possibly, S005** (FR-027 recordings and FR-034(b), if no matching CLI is available) / No |
| A-10 | Resetting per-level scroll memory through the interface (S005 FR-004 with FR-012) | **Accepted** (FR-012) | None | No / No |
| A-11 | `./snapshot` usable in Node at build (S006 FR-029) | **Accepted** (FR-008, FR-031) | None | No / No |
| A-12 | Base palette as plain literals (S006 UT-D4) | **Accepted** (FR-027) | None | No / No |
| A-13 | Window arrangement "as Studio's" kept by Landing as orchestration (S005 FR-020, AA:75; C-17) | **Partly accepted.** The pure arrangement rules are exported (FR-036); the window policies (one window per document, pin and unpin, the 16-terminal limit) and Studio's document-workspace words, such as the released-history statement, stay Studio's controllers and are not exported (FR-004) | Landing's demo orchestration applies the exported rules without restating rectangles, minimums or clamping, and owns its window policies and any statement text; S005 FR-020 and C-17 should say so | No / No |

**Landing statements that present a Toolkit decision as given (treated as proposals):** S005 BR-12 and FR-038 list Preview, board, letter, composition logic and snapshot derivation as Toolkit-owned package entries; S006 plan hard-codes `@rdd-toolkit/presentation`, its subpaths and a sample identity `presentation-2027.1.0` (actual identities are `presentation-<n>`); S006 spec mentions three artifacts (documentation, appearance, visual) while its plan and code accept exactly `documentation` and `presentation`, each at most once.

## 5. Landing's technical constraints (Story 006 and code, reported)

- Next.js 16.5.2 App Router, `output: "export"` (every route pre-rendered), React and react-dom 19.3.1; Landing Sandbox Vite 8.
- No CSP today; a future policy must allow Landing's inline appearance script by hash. Every change of `environmentAt`'s text changes that hash.
- Size: the inlined appearance script is 1,290 bytes with a budget of that **plus 2,048 bytes**; Documentation/Home routes have a 0-byte noise band on executable client code; Toolkit visual code may appear only on the routes that use it; `/demo/` budgets are set from measured entry sizes (S005 RV-07).
- Installation: release directory copied; integrity equal; tarball entries regular files under `package/` only; `name`/`version` equal the manifest; no lifecycle scripts, `bin` or bundled dependencies; exact dependency versions; `rdd-artifact.json` equal to the manifest entry; contracts equal the union; artifact kinds `documentation | presentation`, each at most once; package names in `@rdd-toolkit/`; visual phase requires contracts `appearance`, `snapshot`, `components` at major 1; `studioBuiltFrom` optional, checked when present (rule 5); every npm call `--ignore-scripts`, `npm ci --offline`.
- Gates: only `public-presentation` passes a deployable build; Landing judges by the manifest's kind (a tarball first shipped in an `internal` release can be carried into a `public-presentation` release under Landing's rules unless the Toolkit forbids it).
- Tests: Chromium and WebKit via `playwright-core`; no browser support matrix.

## 6. Appearance-token mapping (Landing Story 002, approved)

- **UI tokens:** 19 tokens × day and night (38 values), identical in every season; 35 are Studio values, **3 are Landing departures** (`muted` day and night, `border-control` night) whose Studio originals Landing also wants as `--rdd-…` properties. Studio sources: `world/look/pastel/palette.ts` `lightDocument`/`darkDocument` and `chrome`, and `studio.css` status variables (`--ok`, `--warn`, `--stopped`).
- **Mapping ambiguities found:** `surface-hover` mixes roles (day = light `codeBackground`, night = dark `controlHover`); `primary-bg-hover` night `#ffffff` has no dark-theme source (it is light `controlHover`); `shadow-flat` and `shadow-ambient` exist only inside `frameShadow` strings; status colors come from `studio.css`, a different layer.
- **Environment:** 16 values (sky day and night, accent day and night per season), "all Studio's, unmodified". Sky from `sky.base`; accent is `tree.mid` for winter, summer, autumn but **`treeAlt.mid` for spring** — no uniform rule, so explicit per-season values are needed.
- **Dawn and dusk wash:** colors `#ffb27a`, `#ff8f86`, `#c96aa0`, `#ff9a78` with stops and opacities from `world/look/celestial.tsx:38-48`; Landing departs in rendering only (fixed ellipse, plain alpha). Whether the alpha factors and offsets are Toolkit values is open on Landing's side.
- **Parity today:** Landing hand-copies Studio's rules in `apps/landing/appearance/apply-appearance.ts` and tests them against a hand-captured fixture of 553 rows at `b1ee83d` (`America/Chicago`), tolerances season ±0.0101, daylight ±0.0051, twilight ±0.0006; its browser scenario SC-003 also hard-codes two crossfade sky colors that `referenceValues` (as briefed) would not carry.

## 7. Tensions and their resolution

1. **Never-exported versus requested logic.** Dispatch and search are never exported, yet N-13 and N-15 ask for their presentational and pure parts. The line is drawn in `01-spec.md` BR-002; N-15 is deferred (D-2).
2. **"No CodeMirror" versus Studio's actual Preview.** Studio's Preview highlights code blocks with CodeMirror language packages and `@lezer/highlight`, and its Source view **is** a CodeMirror editor. "Studio's actual Preview, no second renderer" and "no CodeMirror" cannot both hold literally. Resolved by D-5: highlighting dependencies allowed in `./preview` and the read-only editor in `./source`, both kept out of every other entry.
3. **Exact command composition is not page code.** It lives in the agent adapters of `packages/agents`, which are not browser-safe as packaged. Resolved by D-4: a browser-safe agents entry.
4. **Snapshot derivation is Core's record reading.** A browser-safe derivation equal to Studio's needs Core's pure readers reachable without its filesystem code. Resolved by D-6: browser-safe Core and methodology entries.
5. **Manifest version 1 is closed** and refuses `studioBuiltFrom`; Landing's parser already accepts the reserved names under version 1. Resolved by D-3, subject to compatibility demonstrated against Landing's actual parser and gates.
6. **`Q-020` and N-07 change Studio**, because there is one implementation: a fix in the package changes what Studio shows. Resolved by D-7, with Sandbox review.
7. **"Slide"** (N-09) exists in Studio: `live/pose.ts` moves a kept entry from its old index to its new one.

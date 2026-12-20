# 008-project-readme-scroll — Technical Plan

Status: **refined after the Sandbox and approved by the Product Owner on 2026-12-18** (the first plan was approved on 2026-12-18, with the specification wording corrections recorded in 1.1; the Sandbox's approved decisions, `02b-sandbox-notes.md`, changed sections 0, 1.2, 1.3, 4, 6, 7, 8 and 9; sections 1.1, 1.4, 1.5, 2, 3 and 5 are unchanged, and no `FR-*`, `AC-*` or `SC-*` identifier changed). Inputs: the approved `01-spec.md` (OQ-1 to OQ-3 resolved 2026-12-18), `studio.md` and `visual-world.md` (product and technical), `TEST_METHODOLOGY.md`, and the code listed in section 1. No Show-Runner profiles apply to this scope (none are configured for a single small object).

## 0. Summary of the approach

1. **No server, protocol, Core or security-surface change.** The existing `doc-links` request already answers, for any project-relative path, *opens / not found / blocked (class)* through `probeExact` under the full containment, protected-name, exact-name, no-link, size and text rules. The page asks it about the single fixed target `README.md`, and opens the README with the ordinary `doc-open` as a linked project file (read-only by existing rules). Nothing new can be read, because the scroll sends only a constant the page already could send.
2. **One new presentation object** (a document-family scroll board plus its button) standing on **a place of its own before the fruit tree** on Ongoing's root, drawn by the shared presentation world and driven by one optional consumer-supplied part, as the fruit tree is. The place exists only while the part is supplied.
3. **One Studio wiring step**: the document controller keeps a three-valued README availability (unknown, available, unavailable) refreshed on the occasions that already exist (capability proven, focus, visibility) and hands the world its part.
4. **One implementation slice**, after a mandatory Sandbox.

## 1. Architectural & Domain Changes

### 1.1 Resolving the "eligibility vs. no content read" inconsistency (the Product Owner's planning direction)

`BR-1` needs *text eligibility* (not NUL, valid UTF-8, within 2 MiB), while the specification's NFR says the presence check reads no content. These are reconciled by an **existing mechanism**, not a new one: `probeExact` (Core, `packages/core/src/documents/access.ts`), the link check's probe, which opens the file by the no-link, exact-name path, reads **at most a bounded prefix** (`limits.probePrefixBytes`) **inside the server only**, decides *not text* from that prefix, compares size with `maxTextBytes`, and returns only a classification (`opens`, `not-found`, or a blocked class). **No byte of content, no name and no size reaches the page**, and nothing is retained. Eligibility is therefore established exactly as a link's Blocked or working state is today.

**Approved correction to the specification (2026-12-18):** the NFR sentence "it reads no content for it" now says that Studio reads, inside the server only, the bounded prefix of the existing link check, sends none of it to the page and keeps none of it. AC-013's "reads no directory listing" is explicitly aligned, not reinterpreted: it now says that no directory listing is sent or shown to the page, because the exact-name verification that every link check performs reads the root directory's names inside the server (cached per request, never sent). BR-1 now states that prefix validation does not guarantee that the whole file is valid text; such a README shows a scroll whose opening gives the existing *not text* sentence, and the scroll is hidden at the next check. No additional validation infrastructure is introduced.

### 1.2 Where each part lives

| Part | Place | Change |
|---|---|---|
| The scroll drawing | `packages/presentation/src/foundation/objects/readmeScroll.tsx` (beside `fruitTree.tsx`, `padRocket.tsx`), exported from `foundation/index.ts` | A **document-family board** ported from the Sandbox's `05-architecture-gallery/readmeScroll.tsx`: `readmeScroll(place: Placed, ctx: SceneContext, lit)` built on the foundation's `kitOf`, `foreshortening` and `paletteOf` (as the document boards are), so it lies along the ground on two short stays at the place's angle: a parchment sheet with a roll at each end, writing and the name "README.md", in both themes. A drawing only |
| Its place on the ground | `packages/presentation/src/world/ongoing.ts` and `city.ts` | A new place `README_PLACE = "@ground/readme"` **before** the tree's, in the city configuration's `places` (`CityConfig.places`, which the root level already builds its bare places from, `city.ts` line 203): `ongoingCity(facts, { readme })` lists it only when the consumer supplies the part. The other three places and `OPENING_PLACE = 2` are unchanged (see 1.3) |
| Its draw and its button | `packages/presentation/src/world/CityWorld.tsx` (and the world's handler type in `world/World.tsx`) | A new optional part `readme?: { onOpen(returnFocus): void }`; its presence is the whole of "shown" and adds the place; the scroll is drawn on the place's `Placed` (found as the tree's is); a native `world-shortcut` button over it, along the place, `aria-label` and `title` "Project README"; a `readmeLit` state set by pointer enter and leave, focus and blur lights the drawing, as `treeLit` does; scenery trees keep clear of it like of the tree and rocket |
| Presence and activation | `apps/studio/src/page/documents/controller.ts` (and `protocol.ts` for nothing new) | A small `readme` field of the controller's model: `unknown`/`available`/`unavailable`; `checkReadme()` sends the existing `encodeLinks(id, "README.md", ["README.md"])` as a new `Pending` kind `readme`; the reply `doc-link-outcomes` with `state: "opens"` sets *available*, every other outcome (and a `doc-refused`) sets *unavailable*; `openReadme()` calls the existing open of the path `README.md` |
| Refresh occasions | `apps/studio/src/page/App.tsx` | `checkReadme()` is called where the capability becomes proven (the first time documents can be used) and from the existing `recheck` (focus, visibility); no listener, timer or watcher is added |
| The part for the world | `apps/studio/src/page/WorldLayout.tsx` | `readme` handler built beside `treePart`, `undefined` unless the state is `available` |

### 1.3 Placement: a place of its own before the fruit tree (FR-002, FR-003), as approved in the Sandbox

The Product Owner approved, in the Sandbox (`04-two-cities`), the scroll **to the left of the fruit tree**: on Ongoing's root, the level's places become `[README, tree, rocket, empty]` while a README is available and stay `[tree, rocket, empty]` otherwise. This **replaces the plan's earlier preferred variant A** (the existing empty place). Consequences, all shown in the Sandbox:

- **No README: nothing changes.** The place is not in the level, so no space is reserved and the world, its indices and its opening are exactly today's (`FR-003`, `BR-4`).
- **With a README:** every entry's index moves by one, and `OPENING_PLACE = 2` is kept as it is, so the opening view centres the **rocket** (today: the empty place); the scroll, the tree and the rocket are then all in view and the rocket and sign stay where they were relative to each other. The constant need not change and no consumer-visible index is part of any contract (the places are `@ground/…` ids; entries are found by id, never by number).
- **A README that appears or disappears while the page is open** changes the level's entries at the next presence check. The level's content change is handled by the existing "follow the disk" rule for an open level (the user stays in their level, the entry they look at keeps its place by id); the plan treats the scroll's place like any entry that is added or removed before the one in view. Implement verifies this with the world's existing live-change tests, and any gap is registered, not worked around (see the risk table).
- Variant A is dropped from the plan, not kept as an alternative.

### 1.4 Opening and read-only (FR-005, FR-006, FR-008)

The README opens through the ordinary document open of the path `README.md`; the server classifies it as a linked project file (read-only, Preview and Source). No server code changes, hence no new refusal class and no new read-only reason. The pinned window, held-text question, unpin and links behave as today.

### 1.5 Presentation boundary (FR-013)

The scroll receives only a boolean-shaped part and a callback from its consumer. The presentation package keeps its guards (`test/guards.test.ts`, `test/isolation.test.ts`, `test/world/boundary.test.ts`); the new file imports nothing outside the package's allowed modules. The Landing consumer is unaffected: it does not supply the part, so no scroll appears there. No presentation release is produced by this Story (PM-2 is not triggered by development work; Plan notes that the package change will be carried by the next release the Product Owner orders).

## 2. Database & Persistence Changes

None. No stored state, no setting, no cache, no file written. The availability lives in page memory only and is lost on reload.

## 3. API & Backend Changes

**None.** No new message, no server or Core change, no new limit and no new route. The scroll uses `doc-links` and `doc-open` exactly as they are. The only server-visible effect is one more `doc-links` request with one fixed target at connection and on focus or visibility, which goes through the same gate, bounds and capability check as every other. Authorization is unchanged: a page without the terminal capability is refused and closed, so it gets no scroll and cannot open the README.

## 4. User Interface Changes

- A scroll on Ongoing's root, on its own place before the fruit tree, shown iff `readme` availability is `available` (FR-002, FR-003, BR-1, BR-4); with no README the level has no such place.
- Pointer, keyboard (a real `<button>`, reachable in tab order like the tree's), tooltip and name "Project README", still under reduced motion, light and dark drawings (FR-009 to FR-011). **The scroll lights while it is pointed at or focused**, as the tree and the rocket do (approved in the Sandbox: it was the only object that did not). The world's entries list for the keyboard holds no row for the tree or rocket (their places are bare places); the README's place is a bare place likewise and the scroll's button is the way to it.
- State handling: `unknown` (before the first answer) and `unavailable` draw nothing. A failed or refused check leaves the previous known state in place until the next occasion is answered, except `doc-refused` for a lost capability, which clears it (the page cannot read anything then). Activation of a scroll whose README has since vanished opens the existing fixed refusal sentence; the next focus/visibility check removes the scroll (AC-007).
- Recovery: none needed beyond the existing document window.

## 5. Cross-Cutting Requirements

- **Affected data and classification:** the existence class and text of the project root `README.md` (user-owned, read-only to Studio); no project-defined classification applies beyond the existing document rules (`none` new). No personal data is added or sent.
- **Constitutional invariants:** Local-first (no remote), Version-control independence (no Git), Filesystem truth (availability is read from disk, never fabricated; unknown is drawn as nothing and not as "no README"), Project isolation and Knowledge integrity (read-only; containment unchanged), Shared Core (no logic duplicated; Core's `probeExact` is reused), Presentation deliverables (FR-013, section 1.5). Sandbox isolation: the prototype lives only under `apps/sandbox/`, and production code does not depend on it.
- **Registries:** none affected; no Issue or Known Behavior decision applies. `Q-022` (search kite over objects in small windows) informs the Sandbox's small-window check only.
- **Methodology integration:** no change to methodology resources.
- **Product obligation PM-1 (Public Documentation currency):** pages `studio/visual-world` and `studio/knowledge` are affected (the world's objects and the linked-file entry), `reference/glossary` and `studio` are to be checked by the impact mapping. Actions: Implement updates the pages' statements for the scroll and runs the Documentation validator at the slice gate; digests refresh only by `tools/presentation verify-page` after checking (explicit-verification rule); Reconcile, after updating Fundamental, re-runs `tools/presentation impact`. No availability term or restriction changes. PM-2: not applicable (no release is produced by this Story).
- **Fundamental to be updated at Reconcile (approved):** `visual-world.md` (the object, its place, "nothing else of the project"), `studio.md` (the README's entry point; what Studio learns; the one extra `doc-links` request), the two technical documents (the controller's availability and the world part), `testing/test-infrastructure.md` if the tests add a group.

## 6. Test Scenarios

**Classification (Test Pyramid Gate):** *User-Facing Feature*, very small: one new object and its activation. Required layers: typecheck, unit, component (static markup), integration/guard. **Budget: 3 deterministic scenarios** (the minimum of 3 to 6), none needing a browser or simulator; the scenarios run at the component, controller and service layers that the project already uses for Studio's page. No persona or real-world tests.

Existing execution evidence: `apps/studio` page tests (`test/page/world-layout.test.tsx`, `test/documents-links.test.ts`, `test/documents-protected.test.ts`) and the presentation world tests pass in the last recorded runs; they are in Ring 1 for this scope and run unchanged.

### SC-001: A project README appears as a scroll and opens read-only [Happy Path]
- **Target surface:** Studio page model and world layout over a real documents service; the presentation world.
- **Precondition:** a project root holding a regular UTF-8 `README.md`; the page connected with the capability; Ongoing's root in view.
- **Steps:** (1) the controller runs the README check; (2) the world is rendered with the resulting part; (3) the scroll's button is activated by click, and separately by keyboard (Enter and Space on the focused button); (4) the opened session is read.
- **Oracle:** the check sent exactly one `doc-links` request whose target list is `["README.md"]`; the scroll is present on a place before the tree's, with the accessible name and `title` "Project README" in both themes, and is lit while the button is hovered or focused (and not otherwise); activation opens the path `README.md` in the pinned window as a **read-only linked project file** with Preview and Source and no save; the file on disk is byte-identical afterward. (FR-001, FR-005, FR-006, FR-009 to FR-011, AC-001, AC-004, AC-005, AC-009, AC-010)

### SC-002: No README, or an unavailable one, draws nothing and moves nothing [Edge Case]
- **Target surface:** the same page model and world layout.
- **Precondition:** four projects: (a) no `README.md`; (b) `README.md` is a symbolic link (also one to a file inside the project); (c) over 2 MiB, or containing NUL, or a directory named `README.md`; (d) only `readme.md` or `Readme.md`; plus one project that **loses** its README between two checks (focus/visibility check after the first).
- **Steps:** run the check and render the world for each; for the last, run the check again.
- **Oracle:** in (a) to (d) no scroll element and no place for it exists (the level's places are exactly the tree's, the rocket's and the empty one), and **the positions and sizes of the tree, the rocket, the sign and the entries equal those rendered with no part supplied at all**, with the opening view unchanged; **with a README** the level's places are, in order, README, tree, rocket, empty, `OPENING_PLACE` is still 2, and the tree, the rocket and the sign keep their order and their distances from one another; in the last project the scroll disappears at the second check and activating it before that shows the existing fixed refusal sentence without reading anything else. (FR-003, FR-004, BR-1, BR-4, AC-002, AC-003, AC-007)

### SC-003: The scroll widens no access [Guard]
- **Target surface:** the page's outgoing messages, the documents service, the presentation package guards.
- **Precondition:** a project with `README.md`, a protected file `.env`, a file `AGENTS.md` at the root, and a README link inside a Knowledge document.
- **Steps:** (1) record every message the page sends through a full lifecycle (connect, focus, visibility, activate the scroll); (2) run the existing containment, protected-name and capability suites; (3) run the presentation guard and isolation suites on the new object.
- **Oracle:** the only paths ever sent on behalf of the scroll are the constant `README.md`; no new message type exists; a connection without the capability gets no scroll and is refused as before; every existing refusal class still applies to `README.md` (a README replaced by a link, by `.env`-named content, or made too large between the check and the open is refused with its existing sentence); no write, route or process results; the presentation package has no server, filesystem, network, storage, shell, terminal or agent access. (FR-007, FR-013, BR-3, AC-006, AC-012, AC-013)

### Verification map (every requirement)

| Requirement | Verified by |
|---|---|
| FR-001, FR-011 | static markup of the scroll in both themes; contrast scan of its words (component test, SC-001) |
| FR-002 | world layout test with the part: the scroll's place is before the tree's and the others keep their order; Sandbox approval (AC-011, recorded) |
| FR-003, BR-4 | SC-002 |
| FR-004 | SC-002 (loses README), controller unit test of availability transitions and the lost-capability clearing |
| FR-005, FR-006, FR-008 | SC-001; existing link tests unchanged |
| FR-007, BR-3 | SC-003 and the existing documents suites run unchanged |
| FR-009, FR-010 | SC-001 (name, title, button, keyboard); component test for still drawing under the reduced-motion preference |
| FR-012, AC-011 | Sandbox gate with the Product Owner's recorded approval (manual, recorded in `tests/status/TEST-STATUS-by-hand.md` only as actually performed) |
| FR-013, AC-012 | SC-003 guard suites |
| BR-1, BR-2 | SC-002 and the service's existing probe tests |
| AC-013, PM-1 | SC-003 plus the Documentation validator at the slice gate |

Every new test file is added to the existing runners (Studio and presentation `vitest`), and discovery is checked by running them by name, as `TEST_METHODOLOGY.md` requires.

## 7. Delivery boundary (for `/rdd-tasks`)

**One implementation slice**, vertical and demoable: *the scroll from the drawing to the open README* (object, part, controller availability and refresh, world wiring, tests SC-001 to SC-003, PM-1 page updates). It follows the approved Sandbox (`04-two-cities`, route `#/04-two-cities`, with `05-architecture-gallery/readmeScroll.tsx`), which supplies the visual reference. The slice is small enough that splitting it would only create a half-visible object. Its gate: the affected tests, the presentation guards, the Documentation validator, and the Product Owner's visual acceptance in the real Studio on the final drawing. Production code must not depend on `apps/sandbox`.

## 8. Potential Risks & Mitigations

| Risk | Mitigation |
|---|---|
| The scroll's place shifts the level's indices by one while a README exists (selection memory, the journey, the quick jump, the opening) | Entries are found by id, `OPENING_PLACE` is unchanged, and no number is a contract; the Sandbox showed the opening, the way back and the journey; Implement runs the world's navigation and live-change tests with a README toggled on and off while scrolled and registers any gap as an Issue |
| A README appearing or disappearing while the user is looking at Ongoing's root moves the view | The place is added or removed like any entry before the one in view: the entry in view keeps its place by id (existing rule); verified as in the row above |
| A stale scroll between checks | Accepted by the Product Owner (OQ-2): no watcher; activation tells the truth with the existing sentence |
| `doc-links` check at every focus adds load | One request, one target, same gate; it is skipped while the page is hidden (existing `recheck` rule) and while a check is in flight |
| A `README.md` that changes between probe and open (symlink swap) | The open uses the same no-link, exact-name, identity-checked read; it fails with the existing sentence |
| A text prefix check passes but the whole file is not UTF-8 | Accepted edge case (no extra validation): the open performs the full validation and shows the existing *not text* sentence; the scroll hides at the next check |
| Landing or another consumer changes | Part is optional; consumers that do not supply it are unchanged (guarded by the existing world interface tests) |
| `Q-022`-like overlap of the search kite in small windows | Checked in the Sandbox's small-window view; any finding is registered, not fixed here |

**Sandbox: required and done** (`02b-sandbox-notes.md`): the Product Owner approved appearance, placement (before the fruit tree) and interaction on 2026-12-18. After this plan is approved, Sandbox is recorded Completed without a new prototype unless the Product Owner asks.

## 9. Decisions recorded

**Refinement after the Sandbox (2026-12-18, approved):** placement variant B approved in the Sandbox (a place of its own before the fruit tree, existing only with a README) replaces variant A; the drawing is a document-family board on the place's `Placed` geometry; the scroll lights on hover and focus; `OPENING_PLACE` stays 2; no `FR-*`, `AC-*` or `SC-*` changes. **Outside this plan and this Story:** the Sandbox case also holds a faster terminal opening (400 ms) and the "Ink in water" terminal close (550 ms, one ease-in-out curve); they change existing terminal behavior, are not part of the specification, and are not planned here; making them real needs the Product Owner's separate decision.

Earlier decisions:

Approved on 2026-12-18: the `probeExact` and document-opening approach; the specification wording corrections (NFR, AC-013, BR-1); one implementation slice; the three scenarios; variant A as the preferred placement candidate, subject to the Product Owner's visual approval in the Sandbox; the optional presentation part, with Landing and other consumers unchanged. The Sandbox remains mandatory and no production implementation begins before the Product Owner's explicit visual approval.

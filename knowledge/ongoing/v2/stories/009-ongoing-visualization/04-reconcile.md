# 009-ongoing-visualization: Reconciliation

Reconciled 2026-12-11 by `/rdd-reconcile` (default mode, no `--propose`), after the Product Owner approved Implement. **Local verified implementation only: this is not a release or a release-readiness statement.** Nothing is committed, pushed or published. The audit below is of the approved Specification ([01-spec.md](./01-spec.md), revision 3), Plan ([02-plan.md](./02-plan.md), revision 2) and Tasks ([03-tasks.md](./03-tasks.md)) against the code in the working tree, the execution evidence ([03-implementation-log.md](./03-implementation-log.md), [implementation-report.md](./implementation-report.md), [04-implementation-amendments.md](./04-implementation-amendments.md)) and the Product Owner's by-hand results (`tests/status/TEST-STATUS-by-hand.md`).

## 1. Entry gate

Specify, Plan and Tasks `Completed`; Sandbox `Skipped` (Product Owner, 2026-12-11); Implement `Completed` (the Product Owner approved the six scenarios and four amendments on 2026-12-11); all six parent slices `[x]` in `03-tasks.md` with their automated gates recorded; no implementation iteration open. **Independent Show-Runner review:** none applies: `knowledge/fundamental/show-runners/` does not exist, every slice's `Show-Runners` line says `None` with that rationale, and no review was impersonated. **Product Methodology:** `PRODUCT_METHODOLOGY.md` holds only its heading, so no obligation applies (rechecked against the approved artifacts and the amendments). No `Known Behavior` decision applies.

## 2. Audit outcomes

Outcomes: **Implemented** (delivered as specified and verified), **Changed** (delivered differently with the Product Owner's documented approval), **Partial**, **Deferred / Dropped**. Evidence names: VC-nn are the plan's automated checks (section 7.1), SC-nnn the by-hand scenarios (all six **reported passed by the Product Owner on 2026-12-11**, the browser and the steps not stated). The final full `npm test` after the amendments: **4,249 executed, 4,247 passed, 2 failed (both `Q-017`), 7 skipped or todo**; the Story's earlier full run: 4,209 executed, the same two failures.

### Functional requirements and their acceptance criteria

| FR (AC) | What | Evidence | Outcome |
|---|---|---|---|
| FR-001 (AC-001) | Two cities, one planet, the approved journey, never on screen together | VC-07, VC-08 (`travelTo`, `start`, `reset`), SC-001 | **Changed** (approved): the journey is the approved one, and its gesture guard now reads a touchpad's inertia (amendment AM-2: a new swipe inside the tail, 120 ms ignored after crossing, then the swipe goes on scrolling) |
| FR-002 (AC-002) | Opens at Ongoing's root; Fundamental when only it can be drawn; the open country when neither | VC-07, `ongoing.test.ts`, `world-layout.test.tsx`, SC-001, SC-006 | **Implemented**; the opening-city decision lives in `CityWorld.tsx` (the hook's `start` option is unit-tested) and is exercised by SC-006(b) only, not by a component test |
| FR-003 (AC-003) | A city that cannot be drawn is not drawn, not invented; the journey still reaches its place | VC-06, VC-07, SC-006 | **Implemented** |
| FR-004 (AC-004) | The Ongoing root: sign, versions, the rest; generic for what is not in the table | VC-06 (generic equal to Fundamental's), SC-001 | **Implemented** |
| FR-005 (AC-005) | No phantoms: an object stands if and only if its entry is observed | VC-06, VC-07, VC-11, SC-003 | **Implemented** |
| FR-006 (AC-006) | Complete navigation, hierarchy preserved (every folder and Markdown document reachable) | VC-06, VC-07, SC-001 | **Implemented** |
| FR-007 (AC-007) | The recognition table, by position and exact name only | VC-06 (row by row, near misses), VC-11 | **Implemented** |
| FR-008 (AC-008) | Only the approved, existing objects (no new object, hose or action) | VC-08, VC-09, VC-11 | **Implemented** (the checklist station's rows are the one authorized change, D-8) |
| FR-009 (AC-009) | Folder objects are folders; the order of a level (hub first) | VC-06, SC-001 | **Implemented** |
| FR-010 (AC-010) | The rocket for a recorded `In Development` version | VC-06, SC-001, SC-003 | **Implemented** |
| FR-011 (AC-011) | The satellite for `Released`; an ordinary billboard when the status cannot be read (no neutral rocket) | VC-06, SC-003, SC-004 | **Implemented** |
| FR-012 (AC-012) | A construction site shows the five recorded stages; tarp when any row is not a value | VC-06, SC-002, SC-004 | **Implemented** |
| FR-013 (AC-013) | The console, the certificate and the checklist station (up to 15 rows, the 15th aggregating, no rows when unreadable) | VC-06, VC-08, SC-002, SC-004 | **Implemented**; the 15-row station was looked at by the Product Owner (SC-002) |
| FR-014 (AC-014, AC-015) | The notice board and the warning beacon from the registries; never zero | VC-02, VC-06, SC-002, SC-003, SC-004, SC-006 | **Implemented** |
| FR-015 (AC-014) | States come from the records only; nothing inferred | VC-02, VC-06, SC-002 to SC-004, SC-006 | **Implemented** |
| FR-016 (AC-016) | State in words, never by drawing alone | VC-06, SC-002 | **Implemented** |
| FR-017 (AC-017) | Live: Ongoing objects and states follow the disk | VC-03, `ongoing.test.ts`, SC-003 | **Implemented**; a change to what stands at the level in view is also shown as an animation (AM-1) |
| FR-018 (AC-018) | One rule of adoption and continuity for both cities | `ongoing.test.ts` ("adopts a newer world only at rest"), `city.test.ts` (unchanged and passing), SC-003 | **Implemented**; adoption now also waits for a live change to end (AM-1) |
| FR-019 (AC-019) | The server reads the records only through Core's reader | VC-02, VC-03, VC-11 (exactly one module uses the reader) | **Implemented** |
| FR-020 (AC-020) | Records under the methodology version the project declares, and no other | VC-01, VC-02, VC-03 (`2.2.0`, `2.1.0`, none), SC-006 | **Implemented** |
| FR-021 (AC-021) | The record layer is optional; a failed reading turns objects neutral and keeps no earlier value | VC-02, VC-05, `ongoing.test.ts`, SC-004, SC-005 | **Implemented** |
| FR-022 (AC-022) | The Knowledge window is removed | VC-10, VC-11, `page-build.test.ts`, SC-006 | **Implemented** |
| FR-023 (AC-023) | The observation mechanism is unchanged | the observation suites, unchanged and passing in the full run | **Implemented** |
| FR-024 (AC-024) | The essential status survives, in words | VC-10, SC-005 | **Implemented** |
| FR-025 (AC-025) | Everything else of Studio is unchanged | VC-10, VC-12, SC-001 | **Changed** (approved): the terminal permission notice no longer stands on the page (amendment AM-4; its wording stays in `rdd studio --help`, the package statement and the `studio-terminal` disclosure); `EMPTY_WORKSPACE_TEXT` was reworded because it named the removed window |
| FR-026 (AC-026) | Every way to operate (keyboard, the journey control, focus) | VC-07, VC-08, SC-001, SC-005 | **Implemented** |
| FR-027 (AC-027) | The words of the Ongoing world (the caption) | VC-06, SC-001, SC-006 | **Implemented** |
| FR-028 (AC-036) | Core's reader exposes each parent slice's state, additively | VC-01 (`records-documents`, `records-project`), VC-14 | **Implemented** |
| FR-029 (AC-037) | Controlled development-time integration with the unfrozen `2.2.0` | `ongoing-fixture.mjs`, VC-02, VC-03, VC-13, VC-14, SC-001 to SC-006 (all on its projects) | **Implemented**: nothing frozen, released or changed in the methodology package; no real project was used |

### Business rules, non-functional requirements and the remaining acceptance criteria

| Item | Evidence | Outcome |
|---|---|---|
| BR-1 to BR-4 (records are the authority; no inference; recorded, not verified; no information is not zero) | VC-06, VC-02, the wording of every state | **Implemented** |
| BR-5, BR-12, BR-13 (the approved design only; no actions or release behavior; sources) (AC-028) | VC-11 guards (no `hose`, `gauge`, `ghost-building`, `launchpad`), SC-006; the roadmap was not modified | **Implemented** |
| BR-6 to BR-8 (hierarchy is the folders'; identity is the path; Fundamental's rules carry over) | VC-06, VC-07, `ongoing.test.ts` | **Implemented** |
| BR-9, BR-10 (optional and version-isolated; project invariants) | VC-02, VC-03, VC-11 | **Implemented** |
| BR-11 (no obligation, no Known Behavior, no Show-Runner profile) | rechecked above | **Applies as stated** |
| NFR-1 (reuse; one implementation) (AC-029) | VC-11, the page inventory, inspection: one navigation, continuity, list and document opening serve both cities | **Implemented** |
| NFR-2 (proportionate verification) (AC-030) | deterministic DOM-free checks; no browser driver or DOM library added; the full run only on the Product Owner's explicit authorization (twice, 2026-12-11) | **Implemented** |
| NFR-3 (no freeze, bounded work) (AC-031) | VC-02, VC-04: a 200-Story reading 74 to 99 ms, its message 32,178 bytes, a hub edit reaching a connected page in about 0.3 s (one machine, not a guarantee) | **Implemented** |
| NFR-4 (security and privacy) (AC-032) | VC-02, VC-03, VC-11: no new route, port, origin or permission; nothing of `Name`, annotation, text, methodology version, absolute path or error message on the wire | **Implemented** |
| NFR-5 (accessibility and motion) (AC-033) | VC-08, VC-09, SC-005 (reduced motion in one step; the smoke and the lamp still), markup-level only, no assistive technology | **Implemented** within the verification limits of `Q-007`, `RB-002` |
| NFR-6, NFR-7 (size and build; truthfulness under failure) (AC-034) | VC-12, VC-07 (a throwing object), the page-build test; **page size at the close: `studio.js` 1,437,555 bytes and `studio.css` 16,073 bytes** (before this Story, from Fundamental: 1,424,234 and 18,346; one script, one stylesheet, no inline style) | **Implemented** |
| NFR-8 (platform) (AC-035) | stated here: macOS; the browser not stated for the by-hand scenarios; no other browser, no assistive technology; `Q-007`, `RB-002` and `Q-013` are cited, not registered | **Implemented** as a verification statement |
| AC-036, AC-037 | see FR-028, FR-029 | **Implemented** |

### Scenarios

| ID | Subject | Outcome |
|---|---|---|
| SC-001 | Two cities and the journey | **Implemented** (reported passed by the Product Owner, 2026-12-11) |
| SC-002 | Recorded states, truthfully (including the 15-row station's legibility by eye) | **Implemented** (reported passed) |
| SC-003 | Live changes with the user in place | **Implemented** (reported passed) |
| SC-004 | A record that cannot be read | **Implemented** (reported passed) |
| SC-005 | Interrupted view and recovery, reduced motion | **Implemented** (reported passed) |
| SC-006 | No record contract, no Ongoing, no window | **Implemented** (reported passed) |

Each is recorded in `tests/status/TEST-STATUS-by-hand.md` as "reported by the Product Owner": no browser, no per-step detail was stated, so none is claimed beyond that.

## 3. Product Owner-approved implementation amendments (the changes outside the approved scope)

Full scope, implementation and evidence: [04-implementation-amendments.md](./04-implementation-amendments.md). Approved by the Product Owner on 2026-12-11 as amendments within this Story; none revised an approved artifact.

| ID | Amendment | Touches | Disposition |
|---|---|---|---|
| AM-1 | Live changes: an entry that appears, goes or moves is shown (the building rises or sinks, the neighbours make or close the gap), shared by Studio and the Sandbox | FR-017, FR-018 (extends them); the foundation's `world/live/`, `Placed.grow`, `Scene`; the Sandbox's default page and buttons | Accepted; recorded in Fundamental |
| AM-2 | The scroll between the two cities reads a touchpad's inertia (`approved.feel`) | FR-001 (the journey's guard) | Accepted; recorded in Fundamental |
| AM-3 | The far side of the planet comes round whole (`WorldSkin.cover`) | the planetary turn's drawing (FR-001's baseline); a visual defect found by the Product Owner | Accepted; recorded in Fundamental |
| AM-4 | The terminal permission notice no longer stands on the page | FR-025; **reverses Story `v2/004`'s FR-020 and decision D-5 as to the page** | Accepted; recorded in Fundamental; the wording is kept in `rdd studio --help`, the package statement and the `studio-terminal` disclosure |

## 4. Deviations and limits of the audit

- **VC-07's location:** the plan put the continuity, opening-city and late-facts checks in an extended `city.test.ts`; they were delivered in `ongoing.test.ts` (the world's mapping, adoption at rest, the vanished place's sentence) and `additions.test.tsx` (the hook's `start`, `reset`, `travelTo`), and `city.test.ts` is unchanged and passes. The opening-city **decision** in `CityWorld.tsx` has no component test (the repository has no DOM library); SC-006(b) exercised it by hand.
- **`contract/PLATFORMS.md`** was edited minimally because the existing `*-statement` tests require the real statement to carry the new `studio-records` disclosure and the narrowed `studio-observation` sentence in their canonical form; its fingerprint and a release candidate's evidence are a release matter, and no candidate was built. Confirmed here, as the implementation report asked.
- **`apps/studio/test/clients.ts`** passes `records: { disabled: true }` to every instance unless a suite sets its own, so the suites that count the channel's messages keep testing what they test.
- **`rdd validate`** cannot run on this repository itself (it is not an initialized RDD project). Its self-validation was run once, after the records were written, on a **scratch copy** of `knowledge/ongoing/v2` under a disposable manifest declaring the unfrozen `2.2.0` (copied from the synthetic project of this Story): **0 errors**, one warning about the copied `DEVELOPMENT_METHODOLOGY.md` and three "not verified" notes (no structural layout rules for `2.2.0`; the Toolkit bundles `2.1.0`), so the contracted records were checked for their form only, as `rdd validate` says. The stage cells and the Version Control Hub row written at this reconciliation are in the contracted form.
- **Not verified by anyone:** a real touchpad driven by the agent; any browser other than the Product Owner's (not stated) and the agent's in-app browser; assistive technology; a real project (ClutchBook included); the methodology `2.2.0` set as anything but unfrozen development code. The real-project development workflow is a separate, unregistered Story ([future-development-methodology-channel.md](./future-development-methodology-channel.md)).
- **No complete passing run of the repository is claimed:** the two failures of the final full run are `Q-017`.

## 5. Fundamental knowledge updated

Verified current state promoted from this Story (never proposals, the Sandbox's temporary detail or unresolved findings); historical evidence stays here.

- [`product/visual-world.md`](../../../../fundamental/product/visual-world.md): the two cities on one planet; **the Ongoing city** (the recognition table, the bound states as recorded and never verified, the words, the station's rows, live, optional by construction, no actions); the Knowledge window removed and the status chip and activity note; the terminal placeholder's caption without the notice; **live changes, the touchpad's feel, the far side of the planet**; the approved values (`approved.feel`); the departures; the Limits (records exist only as the unfrozen `2.2.0` development contract; an unreadable version is an ordinary billboard, which settles the open point of Story `v2/008`; the arrangement is settled; the verification limits); the page size.
- [`technical/visual-world.md`](../../../../fundamental/technical/visual-world.md): the foundation's size (61 files, 208 exported names), the new `live/` module and the additions to `layout/`, `look/`, `objects/`, `scene/` and `defaults.ts`; the Ongoing city's modules (`facts.ts`, `ongoing.ts`, the two-city `city.ts`, `CityWorld.tsx`, `status.tsx`), adoption and the user's place, the hook `useLiveChanges`, `NavigationFeel`, `WorldSkin.cover`; the Sandbox's default page, buttons and panel; the guards and suites.
- [`product/studio.md`](../../../../fundamental/product/studio.md): a new section on the records of the project; the observation's presentation without the Knowledge window; the terminal notice (the page no longer shows it, the reversal of Story `v2/004`'s FR-020 and D-5 as to the page); the served data.
- [`technical/studio.md`](../../../../fundamental/technical/studio.md): the server module `records.ts`, the `records` message, the page's new modules, the records guard and suites.
- [`technical/distribution.md`](../../../../fundamental/technical/distribution.md) and [`product/distribution.md`](../../../../fundamental/product/distribution.md): the contract's 192 entries and 17 disclosures since Stories `v2/006` and `v2/009` (no candidate built from this state; the candidate texts keep their own counts).
- [`testing/test-infrastructure.md`](../../../../fundamental/testing/test-infrastructure.md): this Story's suites, measurement and fixture, and the verification state.
- [`README.md`](../../../../fundamental/README.md): the index lines and the reconciliation record.
- **No change:** `technical/project-observation.md`, `technical/workspace-architecture.md`, `technical/build-and-tooling.md` and `technical/project-validation.md` (the observation, the workspaces' direction, the page's one script and stylesheet, and `rdd validate`'s output are unchanged); Core's record reader (Story `v2/006`) still has no home in Fundamental because Story `v2/006` is paused before its reconciliation: this Story's pointer to it is in `technical/studio.md` (the `records.ts` row) and Story `v2/006`'s hub holds the pointer to this Story's one additive change.

## 6. Trackers

- **No Issue or Release Blocker was registered, resolved, deferred, converted to Known Behavior or withdrawn by this Story** (no defect against an approved requirement; the horizon blink was a visual defect of the shared foundation found and fixed within the amendments).
- **Open Issues cited, unchanged:** `Q-007` (real-browser verification, designated `RB-002`), `Q-013` (hostile terminal output), `Q-017` (the `tools/methodology` guard failing on the Sandbox's `cities.ts`: **both failures of this Story's two full runs**, which is why no complete passing run is claimed). The by-hand scenarios add partial real-browser evidence (an unstated browser) and settle none of them.
- **Remaining Release Blockers of v2, all unchanged and open:** `RB-001` (the process-group termination race and the second deferred defect), `RB-002` (Studio's release verification, covering `Q-007` and `Q-013`). Closing this Story is not issue closure or release approval.

## 7. Closure

Every `FR`, `AC`, `BR`, `NFR` and `SC` above is Implemented, or Changed with the Product Owner's approval; none is Partial, Deferred or Dropped; no unresolved gate remains. The hub's `6. Reconcile` is marked `Completed` and the Version Control Hub's row for this Story `Completed`.

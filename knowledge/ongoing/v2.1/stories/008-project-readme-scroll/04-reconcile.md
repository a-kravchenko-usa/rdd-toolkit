# 008-project-readme-scroll — Reconciliation (2026-12-19)

Audit of the implemented Story against `01-spec.md` (approved 2026-12-18 with OQ-1 to OQ-3 and the NFR, AC-013 and BR-1 corrections), `02-plan.md` (refined after the Sandbox and approved 2026-12-18), `03-tasks.md` (approved; one parent slice, checked) and the evidence in [03-implementation-log.md](./03-implementation-log.md). Entry gate: Specify, Plan, Sandbox, Tasks and Implement `Completed`; no iteration open; the slice's verification passed and the Product Owner accepted it visually on 2026-12-19 ([`TEST-STATUS-by-hand.md`](../../../../../tests/status/TEST-STATUS-by-hand.md), RS-1 to RS-3). No Show-Runner review applies (`show-runners/` does not exist).

## Requirement audit

Evidence key: **T** the recorded automated runs of 2026-12-18/19 in `tests/status/TEST-STATUS.md` (2723 and 809 passing after one fixed attempt, then 1755 with the added `documents-readme` suite); **R** the Product Owner's visual acceptance in the real Studio (RS-1, RS-2); **S** the approved Sandbox (`02b-sandbox-notes.md`).

| ID | Outcome | Evidence and notes |
|---|---|---|
| FR-001 scroll object | Implemented | T `foundation/readmeScroll.test.tsx`; R; S |
| FR-002 near the tree and rocket, on Ongoing's root, scrolls with the level | **Changed** (Product Owner-approved in the Sandbox, plan 1.3): a place of its own **before the fruit tree**, not the empty place of the original plan; the level scrolls and turns with it | T `world/ongoing.test.ts` (places, the user kept where they were), `readme-scroll.test.tsx`; R; S |
| FR-003 shown only with a README; nothing reserved otherwise | Implemented | T `groundPlacesOf(false)` equals today's places, the layout without the part is byte-identical to the layout with `readme: undefined`; the place is absent from the level |
| FR-004 truthful presence | Implemented (the refusal sentence on activating a vanished README rests on the existing open refusals, not a new test) | T controller transitions (answer, other answers, refusal, capability loss) |
| FR-005 opens in the existing document window | Implemented | T `readme-scroll.test.tsx` (the ordinary open of `README.md`); R (pinned window, Preview and Source) |
| FR-006 read-only | Implemented | R ("Linked project file (read-only)"); the open is the existing linked-project-file path, untouched |
| FR-007 access limited to this file | Implemented | T `documents-readme.test.ts` (real folders), the existing containment, protected and capability suites unchanged and passing, the one fixed path in every message |
| FR-008 links in the README as in any linked file | Implemented (nothing changed; the existing link tests pass) | T existing suites |
| FR-009 tooltip and name "Project README" | Implemented | T `readme-scroll.test.tsx`; R |
| FR-010 pointer, keyboard, focus, assistive technology, reduced motion | Implemented, **keyboard use not exercised by hand**: the control is a native button with focus and lit states (T); the drawing is still | T; RS-3 not performed |
| FR-011 both themes | Implemented | T `readmeScroll.test.tsx` (both themes, the text-surface guard for the name); R in the theme of the Product Owner's check only |
| FR-012 Sandbox approval | Implemented | S, recorded 2026-12-18 |
| FR-013 no machine capability in the object | Implemented | T presentation guards and isolation suites pass; the object receives a callback and nothing else |
| BR-1 to BR-4 | Implemented (BR-1's prefix caveat is as specified) | T `documents-readme.test.ts` |
| AC-001 to AC-006, AC-008 to AC-010, AC-012 | Implemented | as the matching FR rows |
| AC-007 | Implemented, same limit as FR-004 | T |
| AC-011 | Implemented | S |
| AC-013 | Implemented | no message, route or Core operation was added; Studio writes nothing for it; the check sends no listing to the page |
| SC-001, SC-002, SC-003 | Implemented as planned at the component, controller and service layers, with one **limit**: SC-002's four project variants are exercised by `documents-readme.test.ts` over real folders (and the page tests over the answers), not as one scenario across all layers | T |

**Deviations:** placement variant B (Product Owner, Sandbox 2026-12-18) and the document-family drawing; the plan was refined and approved for both. Nothing is dropped or deferred.

## Outside the Story's requirements (authorized by the Product Owner in the implementation invocation of 2026-12-18)

The terminal's growth in 400 ms and its **ink-in-water close** (550 ms, one ease-in-out curve) replace the 800 ms growth and the puff of circles in Studio. They are not in the specification, plan or tasks and are not audited as Story requirements; they are verified by the presentation guards, `readme-scroll.test.tsx` (the wrapper and the stylesheet), the Product Owner's acceptance (RS-2) and my own observation of the real animation's frames. Because the Product Owner authorized them in words and approved the look, Fundamental was corrected to describe them (below). The approved `800 ms` of the shared defaults and `CloudPuff` are unchanged for other consumers.

## Verification, review and obligations

- Typecheck and lint (all workspaces): passed. Recorded runs: first attempt 6 failures (classified and fixed in the implementation log), second attempt and the `apps/cli` dependents all passing; the final recorded run (studio and public-documentation, with the added suite) 1755 of 1755.
- Not performed by hand (RS-3): the scroll's disappearance when the README is removed, keyboard use, both themes, small windows, reduced motion. Real-browser verification stays incomplete as recorded in `Q-007`; the browser the Product Owner used was not recorded.
- **Documentation** (PM-1): `studio/visual-world`, `studio/knowledge` (new section `#readme`) and `studio/terminals` were updated and the Documentation validator passes (116 tests). **Their digests were not refreshed**: each page also has changed sources from before this Story (Issue `Q-036`), so `verify-page` would claim a check of statements I cannot make for those sources. The impact check still lists the same 24 pages as before the Story, so the Story added no page to the drift but did not settle it; the obligation is carried by `Q-036`.
- **Record contracts:** `rdd validate` is not available in this repository (it is not an initialized RDD project), so the agent self-validation step could not be run; the records were checked by eye against the contracts. Earlier statements in this Story that `rdd validate` passed were wrong and are corrected in the implementation log.
- Product obligation PM-2: not applicable (no presentation release is produced).

## Fundamental updated

- `knowledge/fundamental/product/visual-world.md`: the README scroll (a new bullet, its place and behavior), the places before the sign, "nothing else of the project" (now one object), the terminal close and growth (ink in water 550 ms, 400 ms), the stale statement about the server's words under the placeholder (already removed from the page by the Direct Fix of 2026-12-18), the timing list.
- `knowledge/fundamental/product/studio.md`: the document workspace's reads and the Project README scroll paragraph (what it adds, what the check sends, what it does not).
- `knowledge/fundamental/technical/visual-world.md` and `technical/studio.md`: the world's `readme` handler and place, the availability in `DocumentWindows`, the controller-made message, `InkClosing` and the leaving-session mechanism.
- `knowledge/fundamental/testing/test-infrastructure.md`: the new suites and the assertion changes.
- No-change: methodology, constitution and Show-Runner knowledge.

## Findings

- New Issue `Q-040` (the scroll under the identity chip in a project whose Ongoing root has no version): registered Open.
- `Q-036` gains a pointer for the three pages this Story edited. `Q-007` (real-browser verification incomplete) cited, not duplicated. `Q-022` is kin to `Q-040`; no decision of either affects the Story.
- No Known Behavior decision applies. **Remaining release blockers of v3:** `RB-003`, `RB-004`, `RB-005` (unchanged, not associated with this Story).

## Local verification versus release

Everything above was verified on the development checkout (macOS, Node 24.22.2, uncommitted working tree, base commit `16292b7cb95a`); nothing was installed from a built candidate, and no release-environment verification was made. Closing this Story does not make the version ready to release.

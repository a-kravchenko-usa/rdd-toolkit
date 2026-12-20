# 008-project-readme-scroll — Tasks (Vertical Slices)

One parent slice, as the Product Owner asked: the feature is one small object whose parts (drawing, place, availability, activation) are worthless alone, so splitting it would leave a half-visible object. The visual reference is the approved Sandbox (`02b-sandbox-notes.md`: case `04-two-cities`, route `#/04-two-cities`, and `05-architecture-gallery/readmeScroll.tsx`); production code must not depend on `apps/sandbox`.

## Slice List
- [x] **1. The Project README scroll, from the drawing to the open README**
  - **Scope:** the scroll on Ongoing's root, on a place of its own before the fruit tree, shown only while the root `README.md` is available, opening it read-only in the existing document window, exactly as the approved Sandbox shows it and `02-plan.md` sections 1.2 to 1.5 and 4 plan it. In `packages/presentation`: the document-family drawing `foundation/objects/readmeScroll.tsx` ported from the Sandbox (exported from `foundation/index.ts`), the place `README_PLACE` and the city configuration's `places` (`world/ongoing.ts`, `world/city.ts`), the optional `readme` part, the place's draw, its button and its lit state (`world/CityWorld.tsx`, `world/World.tsx`). In `apps/studio`: the README availability and its check through the existing `doc-links` request, and the open, in `page/documents/controller.ts`; the check on the occasions that exist (`page/App.tsx`); the part handed to the world (`page/WorldLayout.tsx`). No server, protocol or Core change (plan section 3). The Sandbox's terminal opening and close animations are **not** in this slice.
  - **Dependencies:** None
  - **Requirements:** FR-001 to FR-013; AC-001 to AC-013 (AC-011, the Sandbox approval, is already recorded in `02b-sandbox-notes.md`)
  - **Data & Classifications:** the existence class and text of the project root `README.md` (user-owned, read-only to Studio; no new classification, plan section 5); nothing stored, cached, sent or written
  - **Cross-Cutting:** PM-1 Public Documentation currency (pages `studio/visual-world` and `studio/knowledge` updated, `reference/glossary` and `studio` checked, the Documentation validator run at the gate, digests refreshed only by `tools/presentation verify-page` after checking; Reconcile re-runs the impact check); presentation boundary FR-013 (no machine capability in the object); version-control independence, local-first and project isolation hold unchanged; Landing and other consumers unchanged (the part is optional); Fundamental updates are Reconcile's (plan section 5); PM-2 N/A (no presentation release is produced)
  - [x] **1.1 The drawing and the place** *(the document-family `readmeScroll` in the foundation with its theme and lit states; `README_PLACE` and `places` in the city configuration, present only when the part is supplied; the level's places `[README, tree, rocket, empty]` with `OPENING_PLACE` 2 unchanged)*
  - [x] **1.2 The world part** *(the optional `readme` part, the place's draw, the button along the place with its name, title, hover, focus and lit state, scenery kept clear)*
  - [x] **1.3 Availability and opening in Studio** *(the controller's `unknown`/`available`/`unavailable`, `checkReadme()` through `doc-links` for the constant `README.md`, `openReadme()`, the check at capability and in `recheck`, the part in `WorldLayout`)*
  - [x] **1.4 Tests and Documentation** *(SC-001 to SC-003 and the component and controller tests of the verification map in plan section 6; the PM-1 page updates)*
  - **Verify (after full parent slice):** typecheck of the affected packages (`presentation`, `studio`); unit and component tests of the drawing (both themes, lit, still under reduced motion), of the city configuration's places and of the controller's availability transitions (including the lost-capability clearing); the world's navigation and live-change tests with a README toggled on and off while scrolled (plan risks); the existing documents suites (`documents-links`, `documents-protected`, `documents-paths`, the capability and channel suites), the presentation guards (`guards`, `isolation`, `world/boundary`) and the world interface tests run unchanged; the Documentation validator; discovery of every new test file checked by running it by name. Unlocks **SC-001, SC-002, SC-003**. No E2E or simulator scenario (plan section 6). Test executions are recorded through `tests/status/TEST-STATUS.md`. After these pass, the Product Owner's visual acceptance in the real Studio of the final drawing (recorded in `tests/status/TEST-STATUS-by-hand.md` only as actually performed)
  - **Show-Runners (after tests pass):** None: `knowledge/fundamental/show-runners/` does not exist in this project, so no profile applies; no Show-Runner review is requested by the Product Owner for this Story

## Coverage

| Requirement | Slice | Verified by |
|---|---|---|
| FR-001, FR-002, FR-011 | 1 (1.1, 1.2) | SC-001, drawing and world-layout component tests, the Sandbox approval |
| FR-003, BR-4, AC-002, AC-003 | 1 (1.1, 1.3) | SC-002 |
| FR-004, AC-007 | 1 (1.3) | SC-002, controller tests |
| FR-005, FR-006, FR-008, AC-004, AC-005, AC-008 | 1 (1.3) | SC-001; the existing link and document tests unchanged |
| FR-007, BR-3, AC-006 | 1 (1.3) | SC-003 and the existing documents suites |
| FR-009, FR-010, AC-009, AC-010 | 1 (1.2) | SC-001 and component tests (name, title, keyboard, lit, reduced motion) |
| FR-012, AC-011 | 1 | Sandbox approval already recorded; visual acceptance in the real Studio at the gate |
| FR-013, AC-012 | 1 (1.1, 1.2) | SC-003 guard suites |
| AC-013, PM-1 | 1 (1.4) | SC-003 and the Documentation validator |
| SC-001, SC-002, SC-003 | 1 | as above |

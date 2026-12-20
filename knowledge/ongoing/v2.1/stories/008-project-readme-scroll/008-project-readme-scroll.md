# 008-project-readme-scroll

- **Name:** Project README Scroll
- **Version:** v2.1

## Relevant tags

- `+product/visual-world.md`
- `+product/studio.md`
- `+technical/visual-world.md`
- `+technical/studio.md`
- `+product/public-documentation.md`
- `+testing/test-infrastructure.md`

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-18, OQ-1 to OQ-3 as recommended) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (refined after the Sandbox and approved by the Product Owner on 2026-12-18) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Completed (prototype approved by the Product Owner on 2026-12-18 in case `04-two-cities`, route `#/04-two-cities`, with `05-architecture-gallery/readmeScroll.tsx`; aligned with the refined plan approved the same day) | [02b-sandbox-notes.md](./02b-sandbox-notes.md) |
| 4. Tasks | Completed (breakdown approved by the Product Owner on 2026-12-18: one parent slice, four sub-slice checkpoints) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (1 of 1 parent slices complete; accepted visually by the Product Owner on 2026-12-19; ready for `/rdd-reconcile`) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (reconciled on 2026-12-19; Fundamental updated, `Q-040` registered, Documentation digests left to `Q-036`) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- The existing document mechanism already reads a read-only **linked project file** outside `knowledge/` (for example `AGENTS.md`) under the full containment and protected-name rules. The Story adds one dedicated entry point to `README.md` at the project root and grants no other access ([01-spec.md](./01-spec.md) FR-005 to FR-007).
- `visual-world.md` states that Studio "draws the two knowledge cities and nothing else of the project"; the scroll extends that statement. Approval of the specification is the Product Owner's decision to amend it at reconcile ([01-spec.md](./01-spec.md) section 11).
- Public Documentation (PM-1) impact: `studio/visual-world`, `studio/knowledge`, and possibly `reference/glossary` ([01-spec.md](./01-spec.md) section 8).
- Open questions OQ-1 to OQ-3 await the Product Owner ([01-spec.md](./01-spec.md) section 12).
- **Product Owner decisions, 2026-12-18:** specification approved. OQ-1: hide the scroll when the root `README.md` is not available for reading. OQ-2: reuse the existing connection and focus/visibility refresh mechanisms; no new watcher or timer. OQ-3: the scroll belongs exclusively on Ongoing's root, near the fruit tree and the rocket. The Fundamental amendments proposed for Reconcile and the Public Documentation impact assessment are approved.
- **Direction for Plan:** resolve the tension between checking that the README is eligible text (UTF-8, no NUL) and the rule that the presence check reads no content, reusing existing validation mechanisms and introducing no new infrastructure. Keep the Story deliberately small and prefer a single implementation slice if technically reasonable. The Sandbox remains mandatory, with the Product Owner's explicit approval of appearance, placement and interaction before implementation.
- **Plan decisions approved by the Product Owner (2026-12-18):** no server, protocol or Core change: the page asks the existing `doc-links` check about the constant `README.md` and opens it with the ordinary `doc-open` as a read-only linked project file. The eligibility-versus-no-content tension is resolved by the existing bounded-prefix probe of the link check, which classifies inside the server and sends nothing to the page; the NFR sentence, AC-013 (directory listing: nothing sent or shown to the page; the exact-name verification reads root names inside the server) and BR-1 (prefix validation does not guarantee full-file text validity; no extra validation) of `01-spec.md` were reworded explicitly with that approval (plan section 1.1). The scroll stands in Ongoing's existing empty ground place (variant A, no space reserved); a fourth place (variant B) is shown in the Sandbox only as an alternative. One implementation slice; three scenarios SC-001 to SC-003; PM-1 pages `studio/visual-world`, `studio/knowledge`; Sandbox mandatory.
- **Also approved:** variant A as the preferred placement candidate, subject to the Product Owner's visual approval in the Sandbox; the presentation part stays optional and Landing and other consumers are unchanged. The Sandbox remains mandatory; no production implementation before the Product Owner's explicit visual approval.
- **Sandbox case:** the Product Owner chose the document-family scroll (`05-architecture-gallery/readmeScroll.tsx`, catalog row) and it now stands in the two-cities case (`04-two-cities`, route `#/04-two-cities`) in the empty place beside the tree and the rocket, with a README switch in the controls. The Product Owner also chose the "Ink in water" terminal-close dissolve, in the same case, outside this Story's requirements (see `02b-sandbox-notes.md`). Awaiting the Product Owner's review and approval of appearance, placement and interaction.
- **Sandbox outcome (2026-12-18):** the Product Owner approved the prototype (document-family scroll, placed before the fruit tree, lit on hover, opens the README read-only). It differs from the approved plan (placement variant B, document-family drawing), so the refinement gate applies: Sandbox is recorded as Awaiting Approval, `01-spec.md` is unchanged, and the Product Owner is asked to invoke `/rdd-plan` to refine `02-plan.md` (sections 1.2, 1.3, 4, SC-002's oracle). Plan will then be Awaiting Approval again.
- **Plan refined after the Sandbox (2026-12-18), awaiting approval:** placement variant B (a place of its own before the fruit tree, existing only with a README) replaces variant A; the scroll is a document-family board drawn on the place's geometry and lights on hover and focus; `OPENING_PLACE` stays 2; `01-spec.md` and all `FR-*`, `AC-*` and `SC-*` identifiers are unchanged. The terminal opening and close animations in the Sandbox case are outside the plan. After approval, Sandbox is recorded Completed (no new prototype unless asked).
- **Approvals (2026-12-18):** the Product Owner approved the plan as refined after the Sandbox; the Sandbox prototype is aligned with it and recorded Completed. `/rdd-tasks` may proceed.
- **Tasks (2026-12-18), approved by the Product Owner:** one parent slice with four sub-slice checkpoints (drawing and place, world part, availability and opening in Studio, tests and Documentation); no Show-Runner profile applies (`show-runners/` does not exist); the Sandbox's terminal animations are not in the slice.
- **Implement (2026-12-18/19):** slice 1 coded and verified (recorded runs: 2723 and 809 tests, all passing after one fixed attempt); awaiting the Product Owner's visual acceptance. The terminal animations were implemented at the Product Owner's explicit request outside the Story's requirements; Fundamental still describes the old terminal behavior. Correction: earlier `rdd validate` claims were invalid (details in the implementation log).
- **Implement accepted (2026-12-19):** the Product Owner accepted the implementation after looking at it in the real Studio (scroll, terminal opening and close). Fundamental updates, the Documentation pages' `verify-page` and the terminal statements are Reconcile's.
- **Reconciled (2026-12-19):** Fundamental updated (product, technical and testing); `Q-040` registered; the three edited Documentation pages carried by `Q-036`; `rdd validate` was not available, so the records were checked by eye ([04-reconcile.md](./04-reconcile.md)).

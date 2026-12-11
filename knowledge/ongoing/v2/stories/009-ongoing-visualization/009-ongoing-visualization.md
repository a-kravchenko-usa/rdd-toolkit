# 009-ongoing-visualization

- **Name:** Ongoing Visualization
- **Version:** v2

## Relevant tags

- `+product/visual-world.md` (what Studio's world shows today: the Fundamental city only, the provisional Knowledge window and the arrangement this Story settles)
- `+technical/visual-world.md` (the shared foundation, `useNavigation` and its two-city track, the city modules, the guards)
- `+product/studio.md` (the observation's facts, status words and activity, the Knowledge window's content, the document window)
- `+technical/studio.md` (the page, the channel, the server's observation modules)
- `+technical/project-observation.md` (the input the world is drawn from; unchanged)
- `+technical/workspace-architecture.md` (the Sandbox depends on nothing and nothing depends on it; where Core readers live)
- `+testing/test-infrastructure.md` (guards, suites and the proportionate verification)
- `+technical/build-and-tooling.md` (the page's one stylesheet and its size under the unchanged policy)

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Awaiting Approval (revision 1 written 2026-12-11) | [01-spec.md](./01-spec.md) |
| 2. Plan | Not Started | |
| 3. Sandbox | Not Started | |
| 4. Tasks | Not Started | |
| 5. Implement | Not Started | |
| 6. Reconcile | Not Started | |

## Key Decisions / Open Questions

- **2026-12-11: registered by `/rdd-specify`** (new Story in v2, the only version `In Development`; the next number after Story 008). Corresponds to roadmap Story 016 (a roadmap identifier only); the invocation is that roadmap prompt plus two Product Owner requirements: remove the provisional Knowledge window once both cities provide complete visual navigation (preserving the observation mechanism and the essential status information), and maximize reuse of the Fundamental visualization and the shared foundation. Knowledge Search is a separate future Story and out of scope.
- **2026-12-11: `/rdd-specify` wrote [01-spec.md](./01-spec.md) revision 1 (awaiting Product Owner approval).** 28 FR, 35 AC (every FR covered), 10 BR, 8 NFR, 18 edge cases. Raw discovery notes: [research-notes.md](./research-notes.md). No Product Methodology obligation applies (`PRODUCT_METHODOLOGY.md` holds none); no `Known Behavior` decision applies; no Show-Runner profile is configured; no Issue or Release Blocker is registered (`Q-007`, `RB-002`, `Q-013` and `Q-017` are only cited).
- **Scope as specified:** Ongoing becomes the second city on the same planet, with the approved journey. A version recorded `In Development` is a **factory**; entering it shows the **rocket** (its hub) and **one transparent hose per Story folder**, each hose with one segment per mandatory stage, filled only where that stage is recorded `Completed`, read from the Story hub's `Stages` table through Core's record reader (Story `v2/006`), never from which files exist. Unknown state is shown as unknown, in words, never as empty or zero. A hose enters the Story and shows its documents. Everything else in Ongoing is the generic city of Story `v2/008` by the same implementation. The Knowledge window is removed once both cities reach every document; the observation mechanism and the essential status words (including "current") are preserved.
- **Dependency to note:** record contracts exist only for methodology `2.2.0`, which Story `v2/006` has paused before freezing. On every project today the factory, rocket and hoses are not recognized and the Ongoing city is generic with a sentence saying why; the feature reaches real projects once `2.2.0` is frozen and adopted. Verification uses a synthetic project with a `2.2.0` manifest.
- **For the Product Owner (spec section 12):** open questions **OQ-1** (a factory per in-development version, recommended, or one factory for all of Ongoing), **OQ-2** (a hose enters the Story, recommended, or opens its hub), **OQ-3** (Studio opens in Ongoing, recommended, or Fundamental), **OQ-4** (only completed stages fill, recommended, or also partial looks), **OQ-5** (accept that files directly in `knowledge/` outside the two cities are no longer visible, recommended) and specification decisions **SD-1 to SD-8** to confirm. The hose and the factory floor's composition are new visual design to be accepted by the Product Owner (Sandbox or an equivalent acceptance, at Plan).

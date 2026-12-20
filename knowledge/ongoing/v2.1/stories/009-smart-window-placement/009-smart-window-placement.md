# 009-smart-window-placement

- **Name:** Smart Window Placement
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
| 1. Specify | Completed (approved by the Product Owner on 2026-12-19, OQ-1 to OQ-4 as recommended, two corrections applied) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (approved by the Product Owner on 2026-12-19, with clarifications P-7 to P-10) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Completed (prototype approved by the Product Owner on 2026-12-19; aligned with the approved plan) | [02b-sandbox-notes.md](./02b-sandbox-notes.md) |
| 4. Tasks | Completed (breakdown approved by the Product Owner on 2026-12-19: one parent slice, four sequential checkpoints) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (1 of 1 parent slices complete; accepted by the Product Owner on 2026-12-19; ready for `/rdd-reconcile`) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (reconciled on 2026-12-19; Fundamental updated, `Q-041` registered, Documentation digests left to `Q-036`) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **Terms.** The Product Owner's "minimized" terminal is Studio's **wrapped** cloud (a small cloud of 340 by 116 px); "expanded" is the whole cloud. The specification uses the Product Owner's words and says where they map ([01-spec.md](./01-spec.md) section 1).
- **Smallest extension found.** Today a new terminal cloud starts at a fixed place under the terminal placeholder (a step lower and to the right per existing terminal), and a wrapped cloud stays at the top-right corner of its whole cloud. Both are decided by pure functions of the presentation package; the pages already hold the window rectangles. The Story adds an opportunistic choice in front of those two places and keeps them as the fallback ([01-spec.md](./01-spec.md) sections 1 and 11).
- **Product Owner decisions, 2026-12-19:** specification approved. OQ-1 option C (the stack starts higher when the placeholder caption is absent; only the newly opened terminal may take a smaller height, within the existing minimum; existing windows are never resized; final dimensions approved in the Sandbox). OQ-2 an 8 px gap, subject to Sandbox review. OQ-3 option A (restore the previous expanded rectangle unless the minimized cloud was moved by hand). OQ-4 option A (same algorithm for terminals found on reconnect, in list order).
- **Corrections applied at approval:** AC-002 no longer says the terminal intersects the document (a successful smart placement intersects no occupied window); BR-1 and FR-006 now allow a smaller initial size for the newly opened terminal only.
- **Standing constraints:** extremely lightweight, deterministic, opportunistic; the exact existing placement is the fallback; no settings, persistent layout storage, continuous layout calculation, complex packing or new infrastructure.
- Public Documentation (PM-1) impact: `studio/terminals`, `studio/visual-world`; `studio/knowledge` and `reference/glossary` are checked and expected unchanged ([01-spec.md](./01-spec.md) section 8). No Issue is registered and no Known Behavior decision applies.
- **Next (after Specify):** `/rdd-plan`, done below. The Sandbox is mandatory, and no production implementation starts before the Product Owner's explicit approval of the behavior there.
- **Validation note:** `rdd validate` could not run: the repository root has no `.rdd/` project manifest, so the CLI reports it is not an initialized RDD project. Nothing was initialized or reconfigured; the records were checked by eye.
- **Plan (2026-12-19), approved:** a pure choice (`placeExpanded`, `placeMinimized`) beside `cloudPlace` in the presentation package; three optional props on the cloud frame (`startAt`, `placeWrapped`, `onWrappedChange`); a small ledger and a layout effect in Studio's page; other windows' bounds read from the page's own frames at the operation. No server, protocol, Core, CLI, persistence or dependency change; the fallback is today's placement exactly. Four scenarios SC-001 to SC-004 (two Happy Path, one Edge Case, one Guard), unit, component and Chromium/WebKit browser layers; PM-1 pages `studio/terminals`, `studio/visual-world`; one implementation slice expected. The Sandbox is mandatory and specified in plan section 8 (case `v3/009-smart-window-placement`, tunables: gap and the single-pass rule).
- **Plan approval and clarifications (2026-12-19):** P-1 to P-6 approved, including the exact existing fallback with its index-based position changes. P-7: the central stack is extended first, no neighboring column before the space directly below the stack, and `undefined` (today's placement) when it cannot be extended. P-8: bounds that cannot be reliably determined mean the fallback. P-9: scenarios respect the viewport's geometry and the 240 px minimum and verify the exact fallback where a stack cannot fit. P-10: lightweight, deterministic, event-driven; one implementation slice; `Q-036` and `Q-037` outside the Story; no test or guard weakened. The Sandbox must be interactive (open, minimize, restore, drag, resize, fallback, across the specified viewports); when it is completed its local development server is started and the exact URL is given. **No production implementation before the Product Owner's explicit Sandbox approval.** Next: `/rdd-sandbox`.
- **Sandbox (2026-12-19), awaiting the Product Owner's review:** case `apps/sandbox/src/experiments/v2.1/009-smart-window-placement/`, route `#/v2.1/009-smart-window-placement` (development server: http://127.0.0.1:5173/#/v2.1/009-smart-window-placement). Interactive: open (placeholder and command form), minimize, restore, drag, resize and the fallback at 800 × 600, 1280 × 800, 1440 × 900, 1920 × 1080 and any size; scenarios A to E. No requirement or plan change found yet. No production code changed.
- **Sandbox approved (2026-12-19):** the Product Owner approved the prototype's behavior as shown; no requirement or plan change; Sandbox is Completed. Next: `/rdd-tasks`. No production code has been written.
- **Tasks (2026-12-19), awaiting approval:** one parent slice (as approved with the plan, P-10) with four sub-slice checkpoints: the pure choice and bounds reader; the frame's three props; the Studio ledger and wiring; browser scenarios and Documentation. Covers every `FR-*`, `AC-*` and `SC-001` to `SC-004`. The algorithm is ported fresh from the approved Sandbox; no Show-Runner profile applies (`show-runners/` does not exist); `Q-036` and `Q-037` stay outside.
- **Tasks approved (2026-12-19):** the Product Owner approved `03-tasks.md` as written (one implementation slice, four sequential checkpoints, the approved Sandbox behavior and all scope and verification boundaries preserved). Standing instructions for Implement: after the implementation is complete and automated verification has passed, start Studio from the updated local implementation and give the exact URL for the Product Owner's manual acceptance; **manual acceptance is recorded only after the Product Owner has actually performed and confirmed it**; **no commit and no reconcile without the Product Owner's approval**. Next: `/rdd-implement`.
- **Implement paused (2026-12-19), awaiting direction:** checkpoints 1.1 to 1.3 are coded and their unit and component tests pass; checkpoint 1.4's browser test `SC-002` failed twice for the same test-authoring reason (the 2-strike circuit breaker stops it). Details and the proposed fix are in `03-implementation-log.md`.
- **Implement (2026-12-19):** the Product Owner resumed implementation after the two-strike stop; checkpoints 1.1 to 1.4 coded; the planned parent-slice verification passed (details and the failed attempts in the log); the real Studio was checked by the agent (smart placement works, it does not always fall back); the parent slice stays unchecked until the Product Owner's manual acceptance, which is **not recorded** until performed and confirmed. No commit and no reconcile without approval.
- **Implement accepted (2026-12-19):** the Product Owner accepted the implementation ("I accept the implementation") after trying the Studio started from the updated local code; recorded in `tests/status/TEST-STATUS-by-hand.md` as stated. Fundamental updates, the Documentation impact re-check and the `verify-page` digests (`Q-036`) are Reconcile's. No commit and no reconcile without the Product Owner's approval.
- **Reconciled (2026-12-19):** Fundamental updated (product and technical visual-world, technical studio, testing, README); `Q-041` registered; the two edited Documentation pages carried by `Q-036`; `rdd validate` was not available, so the records were checked by eye ([04-reconcile.md](./04-reconcile.md)). Nothing committed.

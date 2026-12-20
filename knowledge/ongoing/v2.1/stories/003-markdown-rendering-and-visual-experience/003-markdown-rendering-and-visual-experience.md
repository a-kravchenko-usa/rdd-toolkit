# 003-markdown-rendering-and-visual-experience

- **Name:** Markdown Rendering & Visual Experience
- **Version:** v2.1

## Relevant tags

- `+product/studio.md`
- `+product/visual-world.md`
- `+technical/studio.md`
- `+technical/visual-world.md`

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner 2026-12-16; Revision 3 records the approved visual direction on the Product Owner's instruction: BR-007, AC-023) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (Revision 1 approved by the Product Owner 2026-12-16; Revision 2 is the post-Sandbox update directed with the Sandbox approval) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Completed (approved by the Product Owner 2026-12-16: Notion preset with the Hairline nesting guide) | [02b-sandbox-notes.md](./02b-sandbox-notes.md) |
| 4. Tasks | Completed (approved without changes by the Product Owner 2026-12-16) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (7 of 7 parent slices complete; accepted by the Product Owner 2026-12-16; ready for Reconcile) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (authorized by the Product Owner 2026-12-16; all requirements implemented, one new non-blocking Issue Q-032) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **2026-12-16: implementation authorized by the Product Owner** for all slices, continuing without pause unless a Product Owner decision is needed. All 7 slices are complete and the Product Owner accepted the new Preview on 2026-12-16. One deviation from the Plan's wording, with no effect on appearance: the approved stylesheet ships in a file of its own ([D-1](./03-implementation-log.md#16-decisions-taken)). Evidence: [03-implementation-log.md](./03-implementation-log.md).
- **2026-12-16: Tasks approved without changes by the Product Owner** ([03-tasks.md](./03-tasks.md)). The Story is awaiting implementation authorization. Implementation, including Slice 1, is not authorized: [v3/002](../002-openai-codex-integration/002-openai-codex-integration.md) must first be completed and reconciled, and even then implementation waits for the Product Owner's explicit authorization.
- **2026-12-16: task breakdown written, awaiting the Product Owner's approval** ([03-tasks.md](./03-tasks.md)). Seven parent slices. Slice 1 is a readiness gate that blocks all implementation until v3/002 is completed and reconciled and this Story has been reviewed against the result. No open decision. Implement is not started.
- **2026-12-16: visual direction approved by the Product Owner and Sandbox completed.** Notion preset with the Hairline nesting guide, all other settings unchanged ([configuration and frozen artifacts](./02b-sandbox-notes.md#approved-configuration)). On the Product Owner's instruction, Plan Revision 2 adds the production visual requirements ([section 4.6](./02-plan.md#46-approved-visual-requirements)) and Specification Revision 3 adds BR-007 and AC-023. Next stage: Tasks, not started, waiting for the Product Owner's instruction.
- **2026-12-16: Sandbox iteration 1 ready, awaiting the Product Owner** ([notes](./02b-sandbox-notes.md)). Case: [sandbox/index.html](./sandbox/index.html), opened by double-click. Verified in Safari 27.2 from disk; no local server is needed. No visual direction is approved yet.
- **2026-12-16: Plan approved by the Product Owner**, with Sandbox construction authorized. Added for the Sandbox: named visual variants that can be saved and restored, export and import of the complete configuration, and reset to any original preset. Safari is an early checkpoint. The Product Owner will experiment personally before approving a direction; Tasks and Implement are not authorized.
- **2026-12-16: technical plan written, awaiting the Product Owner's approval** ([02-plan.md](./02-plan.md)). Sandbox: a self-contained laboratory in `sandbox/` comparing the unmodified production Preview with an adjustable candidate. Production: five structural changes to Studio's own renderer plus the Preview styles, no new dependency. One by-hand E2E scenario (SC-001). The laboratory has not been built.
- **2026-12-16: specification and research approved by the Product Owner**, with the FR-001 clarification (the one-marker rule is for unordered task items; ordered task items keep number and checkbox) and an instruction to proceed with Plan and stop at its gate.
- **Sandbox requirements given with the approval:** an interactive visual laboratory with independently adjustable parameters, starting from a predefined direction; Sandbox-only controls; copies of real Tasks, Specification and Plan documents plus synthetic fixtures; faithful to production, including narrow windows, light and dark ([plan section 3](./02-plan.md#3-sandbox-architecture)).
- Specification: 16 FR, 22 AC ([01-spec.md](./01-spec.md); evidence in [01-research-markdown-rendering.md](./01-research-markdown-rendering.md)).
- Research: the reported problems come from Studio's own render model and Preview styling; no library replacement or new dependency is indicated.
- **Product Owner boundaries given with the request (2026-12-16):** Specify, Plan, Sandbox and Tasks may run in parallel with [v3/002](../002-openai-codex-integration/002-openai-codex-integration.md). No production changes, no changes to v3/002, Fundamental or distributed methodology resources. Sandbox artifacts live inside this Story's directory.
- **Before Implement:** review this Story against Fundamental and the codebase as they stand after v3/002 is complete ([spec section 11](./01-spec.md#11-dependencies)).
- **Deferred to Sandbox:** OQ-S1 to OQ-S7. **Deferred to Plan:** OQ-P1 to OQ-P4 ([spec section 12](./01-spec.md#12-open-questions)).
- **Issues:** [Q-007](../../ISSUES.md) is related and unchanged. No new Issue was registered.

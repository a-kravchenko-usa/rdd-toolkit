# 005-markdown-preview-images

- **Name:** Project Images in Markdown Preview
- **Version:** v3.0

## Relevant tags

- `+product/studio.md`
- `+technical/studio.md`
- `+product/visual-world.md`
- `+technical/visual-world.md`
- `+technical/workspace-architecture.md`
- `+product/public-documentation.md`
- `+technical/public-documentation.md`
- `+testing/test-infrastructure.md`

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-21, with D-1 and D-2; corrections PC-1 and PC-2 approved on 2026-12-21) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (approved by the Product Owner on 2026-12-21) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped (Product Owner, 2026-12-21) | |
| 4. Tasks | Completed (approved by the Product Owner on 2026-12-21) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (4 of 4 parent slices complete; Full Tests waived by the Product Owner) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (2026-12-21) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **Scope (Product Owner's request, 2026-12-21):** Preview only; project files only; no general HTML rendering; no remote images. It supersedes "images are never loaded" of Story `v2/005` for project images.
- **Access:** image bytes have the protection of document content; the session cookie alone is not enough.
- **Shared Preview:** consumers that supply no images keep today's behavior (Story [002](../002-shared-presentation-package-and-appearance-export/002-shared-presentation-package-and-appearance-export.md) is affected through its contract).
- **Specification approved by the Product Owner on 2026-12-21** ([decisions](./01-spec.md#12-product-owner-decisions)):
  - D-1: an image file may be at most 10 MiB.
  - D-2: the README's screenshot caption is rewritten in Markdown; HTML support is not expanded.
  - Scope, security boundaries and shared Preview compatibility are preserved.
- **Product obligation:** PM-1 applies.
- **Plan approved by the Product Owner on 2026-12-21** ([02-plan.md](./02-plan.md)), with its resource limits, the one CSS rule and the content security policy change:
  - Images travel one at a time on the authenticated channel; there is no HTTP route. The only policy change is `img-src 'self'` to `img-src 'self' blob:`.
  - The shared contract `components` stays at major 1: images appear only for a consumer that supplies their bytes.
  - PC-1: the README caption's wrapper is a `<div>` (FR-014).
  - PC-2: image damage is detected by structural checks (for PNG, chunk checksums too), without decoders and without claiming to detect every corruption.
  - Sandbox: "explicitly Skipped by the Product Owner".
- **PM-1 at Reconcile:** the Documentation pages and their source digests are brought up to date after the Fundamental updates ([plan, section 6](./02-plan.md#6-cross-cutting-requirements)).
- **Tasks** ([03-tasks.md](./03-tasks.md), 2026-12-21): four parent slices; the compatibility baseline of FR-013 is recorded before the shared Preview changes; every server bound lands with the first slice. No Show-Runner profiles are configured.
- **Tasks approved by the Product Owner on 2026-12-21:** the complete breakdown, "including all four slices, their execution order, verification scopes, and the final automatic Full Tests run", with both deviations from the plan's suggested order. To be preserved: the existing README and documentation assets, the approved security boundaries and the planned source digest actualization during Reconcile. Implementation is not to start automatically.

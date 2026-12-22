# 005-markdown-preview-images — Tasks (Vertical Slices)

Input: [01-spec.md](./01-spec.md) and [02-plan.md](./02-plan.md), both approved on 2026-12-21. Sandbox was skipped. The slices follow the plan's [section 8](./02-plan.md#8-delivery-boundaries-and-risks). `UT-*`, `IT-*`, `GT-1`, `DOC-1` and `SC-*` are defined in its [section 7](./02-plan.md#7-verification).

New test files, named so that the filters below find them:

| File | Holds |
|---|---|
| `packages/presentation/test/preview/images-compat.test.ts` | UT-2 |
| `packages/presentation/test/preview/preview-image.test.tsx` | UT-3 |
| `packages/presentation/test/preview/html-images.test.ts` | UT-1 |
| `apps/studio/test/documents-images.test.ts` | UT-4 |
| `apps/studio/test/documents-images-channel.test.ts` | IT-1, IT-2, IT-3 |
| `apps/studio/test/page/documents-images.test.ts` | UT-5 |
| `apps/studio/test/page/documents-images-lane.test.ts` | UT-6 |
| `tests/browser/test/preview-images.test.ts` | SC-001 to SC-005 |

## Slice List
- [x] **1. Markdown images in Preview, end to end**
  - **Scope:** An author adds a project image as a Markdown image and sees it in Preview, or reads why it cannot be shown. Plan sections [3](./02-plan.md#3-server-appsstudiosrcserver), [4](./02-plan.md#4-shared-preview-packagespresentationsrcpreview) and [5](./02-plan.md#5-studios-page-appsstudiosrcpage), without the HTML subset, theme variants, per-document bounds and interruption handling.
  - **Dependencies:** None
  - **Requirements:** FR-001, FR-003, FR-004, FR-005, FR-010, FR-011, FR-012, FR-013; BR-001, BR-005, BR-006, BR-007, BR-008; NFR-001 to NFR-006; AC-002 (Markdown images), AC-003 (released and linked documents), AC-004, AC-005, AC-006, AC-010, AC-011, AC-012, AC-015, AC-016 (server bounds), AC-017, AC-018, AC-019, AC-020, AC-021
  - **Data & Classifications:** Image files of the user's project, read only; nothing stored. No classification is defined ([plan, section 6](./02-plan.md#6-cross-cutting-requirements)).
  - **Cross-Cutting:** Access protection, project isolation, the one `img-src` change, the guard changes of plan section 6 and the contract text in `CONTRACTS.md`. PM-1 pages are slice 4.
  - [x] **1.1 Compatibility baseline, before any package change:** record the present model and markup for Markdown images, HTML images, comments and wrappers (UT-2).
  - [x] **1.2 Server:** shared types, `shared/image-format.ts`, `documents/images.ts`, the read through `DocumentService`, every server bound of plan section 3.3, frame kind 5 and the refusal, and the policy text.
  - [x] **1.3 Shared Preview:** the optional image fields and `imageView`, `PreviewImage.tsx`, the `base.css` rule, guards and `CONTRACTS.md`.
  - [x] **1.4 Studio's page:** `render.ts`, the image store with addresses and reason words, the request lane, protocol and controller.
  - [x] **1.5 Browser scenario:** SC-003.
  - **Verify (after full parent slice):**
    - `npm run typecheck` and `npm run lint`
    - `npm test -- --workspace packages/presentation -- test/preview test/guards test/contract-document test/entries`
    - `npm test -- --workspace apps/studio -- documents-images documents-service documents-channel documents-bounds attachments-format attachments-connection test/server.test page-bundle-csp test/boundary page/connection.test page/documents-controller page/documents-windows page/documents-layer page/documents-render page/documents-link-anchors page/preview-styles`
    - `npm test -- --workspace tests/browser -- preview-images bc-09 preview-table-width`
    - Checks: UT-2 to UT-6, IT-1 to IT-3, GT-1, SC-003. Estimate: about 6 minutes.
  - **Show-Runners (after tests pass):** None. The project configures no Show-Runner profiles.

- [x] **2. HTML images, hidden markup, sizes and theme variants**
  - **Scope:** The root `README.md` shows its three images and no layout markup. The HTML subset of plan [section 4.1](./02-plan.md#41-render-model) (`html-images.ts`), requested sizes, `<picture>` variants that follow Studio's theme, and the README caption of FR-014. Only the caption changes in `README.md`; the Product Owner's uncommitted work in it and in `docs/assets/` is preserved. SC-001 reads both.
  - **Dependencies:** 1
  - **Requirements:** FR-002, FR-006, FR-007, FR-008, FR-009, FR-013, FR-014; BR-002, BR-003, BR-004; NFR-002, NFR-005; AC-001, AC-002 (`<img>`), AC-003 (root README), AC-007, AC-008, AC-009, AC-014, AC-019, AC-023
  - **Data & Classifications:** As slice 1; no new data.
  - **Cross-Cutting:** No document text becomes an image address or a page attribute. `CONTRACTS.md` lists any new name. Heading anchors follow the same model (plan risk R-5).
  - **Verify (after full parent slice):**
    - `npm run typecheck` and `npm run lint`
    - `npm test -- --workspace packages/presentation -- test/preview test/guards test/contract-document test/entries`
    - `npm test -- --workspace apps/studio -- documents-images page/documents-controller page/documents-layer page/documents-render page/documents-link-anchors page/documents-performance test/boundary`
    - `npm test -- --workspace tests/browser -- preview-images`
    - Checks: UT-1, UT-2, UT-3 and UT-5 (sizes and variants), SC-001, SC-002, and SC-003 again. Estimate: about 5 minutes.
  - **Show-Runners (after tests pass):** None. The project configures no Show-Runner profiles.

- [x] **3. Bounds, interruption and the hostile document**
  - **Scope:** A document with very many or very large images, a lost connection or hostile content leaves Studio usable and harmless. The per-document bounds, "Not available now" and the request after reconnection ([plan, section 5](./02-plan.md#5-studios-page-appsstudiosrcpage)), and the measurement of plan risks R-2 and R-3. Lowering a bound is allowed and recorded; raising one needs approval.
  - **Dependencies:** 1, 2
  - **Requirements:** FR-010, FR-011; NFR-002, NFR-004, NFR-005; AC-010, AC-013, AC-014, AC-016, AC-017
  - **Data & Classifications:** As slice 1; no new data.
  - **Cross-Cutting:** Saving and terminals stay usable while images load. The only allowed policy report is WebKit's for an SVG (plan risk R-4).
  - **Verify (after full parent slice):**
    - `npm run typecheck` and `npm run lint`
    - `npm test -- --workspace apps/studio -- documents-images page/documents-controller test/boundary`
    - `npm test -- --workspace tests/browser -- preview-images`
    - Also the files of slices 1 and 2 above that cover any other code this slice changes.
    - Checks: UT-5 (bounds, retry, disconnection), UT-6, IT-3, SC-004, SC-005, and SC-001 to SC-003 again. Estimate: about 5 minutes.
  - **Show-Runners (after tests pass):** None. The project configures no Show-Runner profiles.

- [x] **4. Public Documentation (PM-1)**
  - **Scope:** `studio/knowledge` and `studio` describe the shipped behavior as development-state behavior; check `reference/troubleshooting` and any other page the impact check or the statements point to. No availability term changes without the Product Owner's decision. Source digests are refreshed at Reconcile, not here ([plan, section 6](./02-plan.md#6-cross-cutting-requirements)).
  - **Dependencies:** 1, 2, 3
  - **Requirements:** AC-022
  - **Data & Classifications:** None
  - **Cross-Cutting:** [PM-1](../../../../../PRODUCT_METHODOLOGY.md#pm-1-public-documentation-currency). The claim about engines goes no further than plan section 7.4.
  - **Verify (after full parent slice):**
    - `npm test -- --workspace public-documentation -- real-content test/validate`
    - `npm run build`, then `node tools/presentation/dist/cli.js impact`. Drift is expected (exit status 1); it lists the pages to check.
    - Checks: DOC-1. Estimate: about 2 minutes.
  - **Show-Runners (after tests pass):** None. The project configures no Show-Runner profiles.

## After All Slices
- **Full Tests:** `npm test -- --ordinary`, once. Estimate: 12 to 15 minutes (the last recorded ordinary run, in Story `v2.4/004`, took 735 s).

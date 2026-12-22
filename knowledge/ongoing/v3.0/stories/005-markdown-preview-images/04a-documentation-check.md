# 005-markdown-preview-images — Public Documentation check at Reconcile (PM-1)

Record of the check made on 2026-12-21, after the Fundamental updates of this reconciliation. `verify-page <page> --record <this file>#<anchor>` cites the sections below.

## Method

- **Pages.** The 20 pages that declare a source this Story changed: `knowledge/fundamental/product/studio.md`, `knowledge/fundamental/product/distribution.md`, `apps/studio/src/page/documents/DocumentWorkspace.tsx`, `apps/studio/src/server/headers.ts` and `tools/distribution/contract/PLATFORMS.md`.
- **What was compared.** Every page's current text was searched for each changed fact: images and HTML in Preview, what Studio reads and loads, the content security policy, the document messages, the package's entry count and the copyright holder. Each statement found was compared with the current sources and, for `studio/knowledge`, with the code.
- **What was not repeated.** The complete reading of all 40 pages, made earlier the same day (`knowledge/ongoing/v3.0/documentation-check-2026-12-21.md`), is reused for every statement that does not rest on a changed fact.
- **A change of another piece of work.** `product/distribution.md` also carries the launch preparation's statement of the copyright holder; no page states one. The launch wording of the pages has its own record (`knowledge/ongoing/v3.0/documentation-check-2026-12-21-launch.md`) and its limits stand.
- **Limits.** A reading check. Studio was not opened, no agent was run and no package was built.

No page needed a further correction at Reconcile.

## getting-started

Changed sources: `product/distribution.md`. No statement of the page rests on what changed.

Verdict: accurate.

## getting-started/installation

Changed sources: `product/distribution.md`, `product/studio.md`, `PLATFORMS.md`. The page states no entry count and nothing about document images. No statement of the page rests on what changed.

Verdict: accurate.

## getting-started/new-project

Changed sources: `product/distribution.md`. No statement of the page rests on what changed.

Verdict: accurate.

## concepts/governing-documents

Changed sources: `product/studio.md`. No statement of the page rests on what changed.

Verdict: accurate.

## concepts/roles

Changed sources: `product/studio.md`. No statement of the page rests on what changed.

Verdict: accurate.

## story-lifecycle

Changed sources: `product/studio.md`. No statement of the page rests on what changed.

Verdict: accurate.

## guides/ai-agents

Changed sources: `product/studio.md`. Its section on images is about dropping one on a terminal, which is unchanged. No statement of the page rests on what changed.

Verdict: accurate.

## guides/parallel-work

Changed sources: `product/studio.md`. No statement of the page rests on what changed.

Verdict: accurate.

## guides/updating

Changed sources: `product/distribution.md`, `product/studio.md`. No statement of the page rests on what changed.

Verdict: accurate.

## studio

Changed sources: `product/studio.md`, `product/distribution.md`, `PLATFORMS.md`, `DocumentWorkspace.tsx`. Corrected in slice 4: what Studio reads now names the image files a document names in Preview, and the list of what Studio does not do says that images from the web are not loaded. Both agree with the code and the sources.

Verdict: accurate.

## studio/visual-world

Changed sources: `product/studio.md`. No statement of the page rests on what changed.

Verdict: accurate.

## studio/knowledge

Changed sources: `product/studio.md`, `DocumentWorkspace.tsx`. Corrected in slice 4. Its sections *Images in Preview* and *Links in Preview* were compared with `page/documents/images.ts` (the reason words, 100 files, 64 MiB), `server/documents/limits.ts` (10 MiB, 64 million pixels), `PreviewImage.tsx` (Loading, the marker) and the package's contract. The engine claim stays at test builds of Chromium and WebKit.

Verdict: accurate.

## studio/terminals

Changed sources: `product/studio.md`, `product/distribution.md`, `DocumentWorkspace.tsx`. Its section on images is about dropping one on a terminal, which is unchanged. No statement of the page rests on what changed.

Verdict: accurate.

## reference/cli

Changed sources: `product/studio.md`. What `rdd studio` writes is unchanged: Preview's images write nothing. No statement of the page rests on what changed.

Verdict: accurate.

## reference/skills

Changed sources: `product/studio.md`. No statement of the page rests on what changed.

Verdict: accurate.

## reference/agent-integrations

Changed sources: `product/studio.md`. No statement of the page rests on what changed.

Verdict: accurate.

## reference/project-structure

Changed sources: `product/distribution.md`, `product/studio.md`. No statement of the page rests on what changed.

Verdict: accurate.

## reference/records

Changed sources: `product/studio.md`. No statement of the page rests on what changed.

Verdict: accurate.

## reference/platforms

Changed sources: `product/distribution.md`, `product/studio.md`, `PLATFORMS.md`. Images in Preview are part of RDD Studio, which stays **Available with limitations**; no availability term changes. No statement of the page rests on what changed.

Verdict: accurate.

## reference/troubleshooting

Changed sources: `headers.ts`, `product/studio.md`. The page describes no policy text and no image in a document; its image section is about terminals. No statement of the page rests on what changed.

Verdict: accurate.

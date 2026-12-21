# 004-linux-studio-support — Documentation check at Reconcile (Product Methodology PM-1)

Record of the PM-1 obligation at Reconcile, made **after** Fundamental was updated (see [04-reconcile.md](./04-reconcile.md#3-fundamental-knowledge)). The check at slice 8 is [03a-documentation-check.md](./03a-documentation-check.md).

## Impact check

`node tools/presentation/dist/cli.js impact` after the Fundamental update (2026-12-20, working tree on `8963d08` with this Story's uncommitted changes) lists **27 pages**: `introduction`, `introduction/why-rdd`, `getting-started`, `getting-started/installation`, `getting-started/new-project`, `getting-started/existing-project`, `concepts/governing-documents`, `concepts/roles`, `concepts/versions`, `story-lifecycle`, `guides/ai-agents`, `guides/testing`, `guides/parallel-work`, `guides/versions`, `guides/updating`, `studio`, `studio/visual-world`, `studio/knowledge`, `studio/terminals`, `reference/cli`, `reference/skills`, `reference/agent-integrations`, `reference/project-structure`, `reference/records`, `reference/platforms`, `reference/troubleshooting`, `reference/glossary`. Twenty of them were already listed at Specify and at slice 8 because of other Stories' Fundamental changes (`product/cli.md`, `product/distribution.md`, `product/project-initialization.md` and others); the others are added by this Story's edits of `product/studio.md`, `product/cli.md`, `product/distribution.md`, `product/agent-integrations.md`, `product/public-documentation.md` and by `tools/distribution/contract/PLATFORMS.md` and `apps/cli/src/commands/studio.ts`.

## What was checked, and against what

The facts this Story changes are: Linux support declared **Beta** (Product Owner, 2026-12-20) and its verified environments by tier (V1 and V2 containers, V3 not performed, V4 one desktop VM); what Studio needs on Linux and its residuals (L-1 to L-6); the Linux terminal component (node-pty `1.2.0-beta.19`); the image drop that failed on the Linux desktop (`Q-052`); the Linux port rule in the help; the Linux start check of agents; the Node.js versions Studio was verified with on Linux. Every one of the 27 pages was searched for statements about these facts (operating systems, macOS, Linux, Apple silicon, Windows, processors, `xdg-open`, `flock`, `ps`, node-pty, Node.js versions of Studio, image drops, the verified package's platform scope), and each statement found was read against Fundamental ([product/studio.md, Linux (Beta)](../../../../fundamental/product/studio.md#linux-beta-story-v22004), [product/distribution.md](../../../../fundamental/product/distribution.md#verified-platforms-and-node-versions)), the by-hand record (`tests/status/TEST-STATUS-by-hand.md`, SC-002) and the implementation log of this Story.

| Page | Result |
|---|---|
| `reference/platforms` | **Corrected.** The Summary row of RDD Studio, the operating-system section (Beta declared and defined as a platform statement, not a sixth availability term; the Linux row; the V4 desktop run and its failed image drop; no V3), Node.js, the RDD Studio section (operating system, terminals, Node.js, the one Firefox use) and the In-development row of image drops (the Linux failure). The verified package's Studio still refuses to start on Linux, and the page now says so instead of "Starts" |
| `studio` | **Corrected.** The status line and the Platforms bullet: Beta in the development state, the verified package refuses on Linux, the desktop run and the failed image drop |
| `studio/terminals` | **Corrected.** The status line (Beta, the one desktop); the image section's "What was checked" (the Linux failure, cause unknown) |
| `reference/cli` | **Corrected.** The status line of `rdd studio`. The port and `xdg-open` sentence written at slice 8 is still accurate |
| `reference/troubleshooting` | **Corrected.** The two status lines. The entries for the platform refusal, a missing `flock` and the terminals message (slice 8) are still accurate against the code's messages |
| `getting-started/installation` | **Corrected.** The Node.js and operating-system requirements |
| `getting-started` | **Corrected.** "macOS on Apple silicon is the primary platform" kept, with Linux Beta added |
| The other 20 pages | **No statement about the changed facts** (no platform, processor, Linux, node-pty, image-drop-on-Linux or Studio Node.js statement; `introduction` only links to the Platforms page for Studio's status). Nothing to correct for this Story. Their other drift comes from other Stories and is not assessed here (specification §11) |

No availability term or its definition and no publication restriction was changed: "Beta" is stated as a platform declaration on the Platforms page, by the Product Owner's decision; RDD Studio stays **Available with limitations** for the verified package; installation stays **Not available**; migration stays **Experimental** while `RB-005` is open.

## Validator

The Documentation validator (`npm test -- --workspace public-documentation`) passed after the corrections: **116 of 116**, recorded at `8963d087c791 / dirty:e89d258909dc` (2026-12-20).

## Source digests: not refreshed

`verify-page` was **not run** for any page. It refuses while a declared source of the page has uncommitted changes, and this Story's sources (Fundamental, `PLATFORMS.md`, the `rdd studio` help) are uncommitted, with no commit authorized at this Reconcile. A refresh also requires every statement of a page to be checked against **all** its current sources, including the other Stories' drift, which this check did not cover. The pages therefore stay listed by the impact check until they are verified and refreshed page by page: Issue `Q-054`.

## Post-Reconcile correction (2026-12-20)

The image-drop fact above changed after this check: SC-002 step 4b is **not verified** (the attempt was on a terminal that does not take a drop), not failed, and `Q-052` is closed as invalid ([04-reconcile.md §7](./04-reconcile.md#7-post-reconcile-correction-2026-12-20)). `reference/platforms`, `studio` and `studio/terminals` were corrected accordingly; no other page states it. After the Product Owner's clarification of step 4a (`reference/platforms` and `studio` restated it), the Documentation validator was run: **116 of 116 passed**, recorded at `8963d087c791 / dirty:05a1db0355ed`.

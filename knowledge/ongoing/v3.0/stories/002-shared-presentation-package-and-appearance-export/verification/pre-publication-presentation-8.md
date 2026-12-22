# Pre-publication verification for `presentation-8` (2026-12-17)

Story `v3/005`, delivery chain step 3 (FR-060, PM-2). Read-only checks made immediately before production, on the committed state that `presentation-8` will be tagged at. Inherits the procedure of Story `v3/004` ([approval-request-presentation-5.md §4](../../../../v2.1/stories/004-public-documentation-ownership-and-presentation-release/approval-request-presentation-5.md#4-pre-publication-source-verification-inherited-from-landing-story-v1004-fr-036)).

## Pre-publication verification

| Item | Value | How established |
|---|---|---|
| Latest remote revision | `82b84f6b21fb238d4ffbc794dde23f2cd36f9ba6` (`refs/heads/main`); the remote lists **no tags** (no `presentation-*` tag is on it) | `git ls-remote origin 'refs/heads/*' 'refs/tags/*'`, read-only |
| Local `HEAD` | 8 commits ahead of the remote, none pushed | `git rev-list --count 82b84f6..HEAD` |
| Is the described revision on the remote? | **No**: it exists only in this local repository | not an ancestor of the remote's `main` |
| Declared sources (71) that differ between the remote revision and local `HEAD` | 15 files: `apps/studio/src/{page/WorldLayout.tsx, page/documents/DocumentWorkspace.tsx, page/documents/editor-config.ts, page/search/KiteSearch.tsx, page/search/SearchForm.tsx, page/workingTree/words.ts, server/run.ts}`, `packages/agents/src/claude-code.ts`, `packages/presentation/src/{commands/PaperComposer.tsx, commands/StoryBoard.tsx, commands/composer.ts, commands/guided.ts, foundation/chrome/cloud/Cloud.tsx}`, `knowledge/fundamental/product/{studio.md, visual-world.md}` | `git diff --name-only` over the declared sources |
| Were they reviewed? | **Yes**, all 15, in this Story's Reconcile [currency check](../04-reconcile.md#documentation-currency-check): behavior-preserving extractions to the package, plus the two approved changes (the way back's contrast, the move and resize key), whose statements the pages already carry |
| Declared sources that differ from their verified digests | none (`impact`: no drift) | `node tools/presentation/dist/cli.js impact` |
| Documentation validator | 116 of 116 passed, including the availability guard (GT-D1) | `npm test -- --workspace public-documentation` |
| Releases root | consistent | `node tools/presentation/dist/cli.js check` |

## Four states kept apart

Unchanged from `presentation-5`. **Verified released functionality:** none. **Verified development-package functionality:** the verified package. **Local committed development-state functionality:** what this Story adds (the shared presentation package, the move and resize key, the corrected way-back contrast) is committed locally and not on the remote. **Remotely available source:** `82b84f6`. The Documentation's pages state product state in words and link to no repository.

## Editorial status

Unchanged from `presentation-5`: the imported content was accepted on a selective review only, with no comprehensive editorial review, and **VoiceOver was not verified**. Documentation `1.3.0` differs from `1.2.0` by the way-back contrast sentence, the move and resize key on `studio/terminals`, and one sentence of `studio/visual-world` about browser checks, each accepted at this Story's Reconcile without a separate editorial review. The 21 visual placeholders remain placeholders.

## Restrictions and blockers

`RB-003`, `RB-004` and `RB-005` stay Open and unchanged; Installation stays "Not available" and Bring an existing project stays "Experimental", enforced by the guard that passed. The presentation artifact `1.0.0` is the unchanged artifact of `presentation-6` and `presentation-7`, byte for byte. Its delivered functionality and what it does not provide (the optional carousel control, ambient pause, hidden suspension, narrow-container layout, accessibility audit) are in the package's `CONTRACTS.md` and the handover. **This decision authorizes showing the named artifacts on the public website only. It is not npm publication, repository publication or product release authorization.**

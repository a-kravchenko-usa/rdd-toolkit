# Pre-existing public Documentation drift (separate from this Story)

Recorded on 2026-12-17 at the Product Owner's direction, as evidence for Issue [`Q-036`](../../../v2.1/ISSUES.md). **This Story neither caused it nor resolves it.**

`node tools/presentation/dist/cli.js impact` at commit `e60ed4c` reports 24 pages whose declared sources changed since the pages were last verified (`936e728`). All of it comes from four sources, last changed by commit `57412b5` (terminal rename, Change Effort removal, contrast fix):

| Source | Pages that declare it |
|---|---|
| `knowledge/fundamental/product/studio.md` | 18 |
| `knowledge/fundamental/product/agent-integrations.md` | 17 |
| `knowledge/fundamental/product/visual-world.md` | 7 |
| `apps/studio/src/page/WorldLayout.tsx` | 1 |

That commit updated the text of `studio/terminals`. Whether the statements of the other pages are still accurate has not been checked. Drift means "changed since verified", not "wrong".

Pages: `introduction`, `introduction/why-rdd`, `getting-started`, `getting-started/installation`, `getting-started/new-project`, `getting-started/existing-project`, `concepts/governing-documents`, `concepts/roles`, `story-lifecycle`, `guides/ai-agents`, `guides/parallel-work`, `guides/updating`, `studio`, `studio/visual-world`, `studio/knowledge`, `studio/terminals`, `reference/cli`, `reference/skills`, `reference/agent-integrations`, `reference/project-structure`, `reference/records`, `reference/platforms`, `reference/troubleshooting`, `reference/glossary`.

**Consequence for this Story.** Its Fundamental changes touch three of the same sources, so at Reconcile the two causes will be mixed. [The Plan](./02-plan.md#5-cross-cutting-requirements) keeps them apart.

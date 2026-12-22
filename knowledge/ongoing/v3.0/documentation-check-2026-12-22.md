# Public Documentation check, 2026-12-22: after the rename of the RDD version (PM-1)

Record of the check of the 21 pages the impact check flagged after `v2.4` was renamed to `v3.0`, made at the Product Owner's request. It is standalone documentation maintenance, not a Story. `verify-page <page> --record <this file>#<anchor>` cites the sections below.

## Method

- **What changed.** Two declared sources, each only in link paths into the renamed version folder: `knowledge/fundamental/methodology/distributed-methodology.md` (one line) and `knowledge/fundamental/product/studio.md` (two lines). No sentence, fact or term changed.
- **Comparison, page by page.** Every declared source of each page was compared with the digest recorded when the page was last verified. A source that differs was compared with its committed bytes, which match that digest, after replacing `ongoing/v2.4/` with `ongoing/v3.0/`. All 21 pages passed: no other difference exists.
- **Page text.** The pages were searched for this repository's RDD version names and record paths. None occurs; the version paths in the text are `v1` examples.
- **Validator.** `npm test -- --workspace public-documentation` on the working tree over commit `c333083`: 10 test files and 122 tests passed.
- **Reviewer and limits.** One agent, not independent reviewers. The substantive page checks of the earlier records were reused and not repeated: the pages were not re-read in full against their sources. Every limit and unverified point of those records still stands. In particular, the limits of the [launch-state check](./documentation-check-2026-12-21-launch.md#limits) apply: its installation statements are not true until the package is published.

## introduction

Checked against: all 6 declared sources. 5 equal their verified digests; `distributed-methodology.md` differs only in link paths. Previous check: [record](./documentation-check-2026-12-21.md#introduction).

Result: no statement of the page is affected; the page was not edited. The limits of the [launch-state check](./documentation-check-2026-12-21-launch.md#limits) apply.

Verdict: unchanged since the previous check, under its limits

## getting-started

Checked against: all 7 declared sources. 6 equal their verified digests; `distributed-methodology.md` differs only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#getting-started).

Result: no statement of the page is affected; the page was not edited. The limits of the [launch-state check](./documentation-check-2026-12-21-launch.md#limits) apply.

Verdict: unchanged since the previous check, under its limits

## getting-started/installation

Checked against: all 8 declared sources. 7 equal their verified digests; `studio.md` differs only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#getting-startedinstallation).

Result: no statement of the page is affected; the page was not edited. The limits of the [launch-state check](./documentation-check-2026-12-21-launch.md#limits) apply.

Verdict: unchanged since the previous check, under its limits

## getting-started/existing-project

Checked against: all 6 declared sources. 5 equal their verified digests; `distributed-methodology.md` differs only in link paths. Previous check: [record](./documentation-check-2026-12-21.md#getting-startedexisting-project).

Result: no statement of the page is affected; the page was not edited.

Verdict: unchanged since the previous check, under its limits

## concepts/governing-documents

Checked against: all 12 declared sources. 10 equal their verified digests; `distributed-methodology.md` and `studio.md` differ only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#conceptsgoverning-documents).

Result: no statement of the page is affected; the page was not edited.

Verdict: unchanged since the previous check, under its limits

## concepts/roles

Checked against: all 15 declared sources. 14 equal their verified digests; `studio.md` differs only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#conceptsroles).

Result: no statement of the page is affected; the page was not edited.

Verdict: unchanged since the previous check, under its limits

## story-lifecycle

Checked against: all 9 declared sources. 8 equal their verified digests; `studio.md` differs only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#story-lifecycle).

Result: no statement of the page is affected; the page was not edited.

Verdict: unchanged since the previous check, under its limits

## guides/ai-agents

Checked against: all 14 declared sources. 13 equal their verified digests; `studio.md` differs only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#guidesai-agents).

Result: no statement of the page is affected; the page was not edited.

Verdict: unchanged since the previous check, under its limits

## guides/parallel-work

Checked against: all 14 declared sources. 13 equal their verified digests; `studio.md` differs only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#guidesparallel-work).

Result: no statement of the page is affected; the page was not edited.

Verdict: unchanged since the previous check, under its limits

## guides/updating

Checked against: all 5 declared sources. 4 equal their verified digests; `studio.md` differs only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#guidesupdating).

Result: no statement of the page is affected; the page was not edited. The limits of the [launch-state check](./documentation-check-2026-12-21-launch.md#limits) apply.

Verdict: unchanged since the previous check, under its limits

## studio

Checked against: all 19 declared sources. 18 equal their verified digests; `studio.md` differs only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#studio).

Result: no statement of the page is affected; the page was not edited. The limits of the [launch-state check](./documentation-check-2026-12-21-launch.md#limits) apply.

Verdict: unchanged since the previous check, under its limits

## studio/visual-world

Checked against: all 3 declared sources. 2 equal their verified digests; `studio.md` differs only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#studiovisual-world).

Result: no statement of the page is affected; the page was not edited.

Verdict: unchanged since the previous check, under its limits

## studio/knowledge

Checked against: all 15 declared sources. 14 equal their verified digests; `studio.md` differs only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#studioknowledge).

Result: no statement of the page is affected; the page was not edited.

Verdict: unchanged since the previous check, under its limits

## studio/terminals

Checked against: all 18 declared sources. 17 equal their verified digests; `studio.md` differs only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#studioterminals).

Result: no statement of the page is affected; the page was not edited. The limits of the [launch-state check](./documentation-check-2026-12-21-launch.md#limits) apply.

Verdict: unchanged since the previous check, under its limits

## reference/cli

Checked against: all 18 declared sources. 17 equal their verified digests; `studio.md` differs only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#referencecli).

Result: no statement of the page is affected; the page was not edited.

Verdict: unchanged since the previous check, under its limits

## reference/skills

Checked against: all 21 declared sources. 19 equal their verified digests; `distributed-methodology.md` and `studio.md` differ only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#referenceskills).

Result: no statement of the page is affected; the page was not edited.

Verdict: unchanged since the previous check, under its limits

## reference/agent-integrations

Checked against: all 8 declared sources. 7 equal their verified digests; `studio.md` differs only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#referenceagent-integrations).

Result: no statement of the page is affected; the page was not edited.

Verdict: unchanged since the previous check, under its limits

## reference/project-structure

Checked against: all 18 declared sources. 16 equal their verified digests; `distributed-methodology.md` and `studio.md` differ only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#referenceproject-structure).

Result: no statement of the page is affected; the page was not edited. The limits of the [launch-state check](./documentation-check-2026-12-21-launch.md#limits) apply.

Verdict: unchanged since the previous check, under its limits

## reference/records

Checked against: all 7 declared sources. 6 equal their verified digests; `studio.md` differs only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#referencerecords).

Result: no statement of the page is affected; the page was not edited.

Verdict: unchanged since the previous check, under its limits

## reference/platforms

Checked against: all 11 declared sources. 9 equal their verified digests; `distributed-methodology.md` and `studio.md` differ only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#referenceplatforms).

Result: no statement of the page is affected; the page was not edited. The limits of the [launch-state check](./documentation-check-2026-12-21-launch.md#limits) apply.

Verdict: unchanged since the previous check, under its limits

## reference/troubleshooting

Checked against: all 33 declared sources. 32 equal their verified digests; `studio.md` differs only in link paths. Previous check: [record](./stories/005-markdown-preview-images/04a-documentation-check.md#referencetroubleshooting).

Result: no statement of the page is affected; the page was not edited.

Verdict: unchanged since the previous check, under its limits

## Source digests

Not refreshed yet. `verify-page` refuses a page while a declared source has uncommitted changes, and every page above declares at least one of the two edited files. Run it, one page at a time, after those files are committed.

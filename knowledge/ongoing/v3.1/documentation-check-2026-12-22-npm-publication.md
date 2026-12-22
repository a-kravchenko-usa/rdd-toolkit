# Public Documentation check, 2026-12-22: Toolkit 3.0.0 published on npm (PM-1)

Record of the check of the pages affected when Fundamental Knowledge was corrected after `rdd-toolkit` `3.0.0` was published on npm on 2026-12-22. It is an authorized direct change (Product Owner, 2026-12-22), not a Story. `verify-page <page> --record <this file>#<anchor>` cites the sections below.

## Method

- **What changed in the declared sources.** Only statements that the Toolkit was not published, and what was checked on the published file: `product/distribution.md`, `product/cli.md` (one paragraph), `product/studio.md` (one sentence of the Linux declaration) and `methodology/distributed-methodology.md` (one sentence). No behavior, availability term, restriction, platform or version fact changed.
- **Page text.** All pages were searched for statements about publication, npm, the package, released or development builds, and what was tested or verified. One statement was out of date, in `guides/versions`, and was corrected.
- **Reviewer and limits.** One agent, not an independent reviewer. The pages were not read again in full; every limit of the [earlier record](../v3.0/documentation-check-2026-12-22-toolkit-version.md#method) still stands.

## introduction

Checked against: all 6 declared sources. 4 equal their verified digests; `distributed-methodology.md`, `cli.md` differ only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## getting-started

Checked against: all 7 declared sources. 5 equal their verified digests; `distributed-methodology.md`, `distribution.md` differ only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## getting-started/installation

Checked against: all 8 declared sources. 5 equal their verified digests; `cli.md`, `distribution.md`, `studio.md` differ only as listed above.

Result: the page says that the Toolkit is published on the npm registry as `rdd-toolkit` and shows `npm install --global rdd-toolkit`. Both were ahead of the facts and are now true. The page was not edited.

Verdict: accurate, under the limits above

## getting-started/new-project

Checked against: all 9 declared sources. 7 equal their verified digests; `cli.md`, `distribution.md` differ only as listed above.

Result: the page's account of `rdd init` was read against the run of the published package, which registered `v1` in a new folder; it stays accurate. The page was not edited.

Verdict: accurate, under the limits above

## getting-started/existing-project

Checked against: all 6 declared sources. 5 equal their verified digests; `distributed-methodology.md` differs only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## concepts/governing-documents

Checked against: all 12 declared sources. 9 equal their verified digests; `distributed-methodology.md`, `cli.md`, `studio.md` differ only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## concepts/roles

Checked against: all 15 declared sources. 14 equal their verified digests; `studio.md` differs only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## story-lifecycle

Checked against: all 9 declared sources. 8 equal their verified digests; `studio.md` differs only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## guides/ai-agents

Checked against: all 14 declared sources. 13 equal their verified digests; `studio.md` differs only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## guides/parallel-work

Checked against: all 14 declared sources. 12 equal their verified digests; `cli.md`, `studio.md` differ only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## guides/updating

Checked against: all 5 declared sources. 3 equal their verified digests; `distribution.md`, `studio.md` differ only as listed above.

Result: the statements about the methodology's tests stay accurate; `3.0.0` being published changes none of them. The page was not edited.

Verdict: accurate, under the limits above

## studio

Checked against: all 19 declared sources. 16 equal their verified digests; `cli.md`, `distribution.md`, `studio.md` differ only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## studio/visual-world

Checked against: all 3 declared sources. 2 equal their verified digests; `studio.md` differs only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## studio/knowledge

Checked against: all 15 declared sources. 14 equal their verified digests; `studio.md` differs only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## studio/terminals

Checked against: all 18 declared sources. 16 equal their verified digests; `distribution.md`, `studio.md` differ only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## reference/cli

Checked against: all 18 declared sources. 16 equal their verified digests; `cli.md`, `studio.md` differ only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## reference/skills

Checked against: all 21 declared sources. 19 equal their verified digests; `distributed-methodology.md`, `studio.md` differ only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## reference/agent-integrations

Checked against: all 8 declared sources. 7 equal their verified digests; `studio.md` differs only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## reference/project-structure

Checked against: all 18 declared sources. 14 equal their verified digests; `distributed-methodology.md`, `cli.md`, `distribution.md`, `studio.md` differ only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## reference/records

Checked against: all 7 declared sources. 6 equal their verified digests; `studio.md` differs only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## reference/platforms

Checked against: all 11 declared sources. 7 equal their verified digests; `distributed-methodology.md`, `cli.md`, `distribution.md`, `studio.md` differ only as listed above.

Result: installing from a public registry is **Available**, which is now a fact. "The test results on this page come from builds and packages tested during its development", the Linux tiers and the verification scope stay accurate: the check of the published package adds no platform and no version. The page was not edited.

Verdict: accurate, under the limits above

## reference/troubleshooting

Checked against: all 33 declared sources. 31 equal their verified digests; `cli.md`, `studio.md` differ only as listed above.

Result: no statement of the page is affected; the page was not edited.

Verdict: accurate, under the limits above

## guides/versions

Checked against: all 6 declared sources, which equal their verified digests, and the run of the published package recorded in `product/distribution.md`.

Result: "verified with development builds of the Toolkit only" was out of date, because the published package registered `v1` in a new folder on macOS. The sentence was corrected; nothing else on the page is affected.

Verdict: corrected and accurate, under the limits above

# 010-rename-in-development-version — Public Documentation verification at Reconcile (PM-1)
Record of the page-by-page verification required by PM-1, replacing the earlier keyword-based check (which is **not** relied on). It covers **all 40 pages whose declared sources changed**: the 16 that drift only because of this Story and the 24 that also carry the older drift of Issue `Q-036`. Pre-existing drift does not exempt a page from this Story's obligation.

**Method.** The 40 pages were divided among eight independent reviewers (fresh contexts, read-only, not the author of the changes). For each page the reviewer read the **complete page**, read in full the diff of every declared source that changed since the page's last verified revision (for a page last verified at the original import, since the commit before this Story), opened the source itself wherever a diff was not enough, and judged every dependent statement. Each reported what it read, each problem with the source evidence and each unverifiable item. The reviewers' findings files are kept outside the repository (scratch directory of the session). The agent then checked each proposed correction against its source before applying it. The Documentation describes the methodology it examined (2.2.0, 13 commands); where a page presented a development-only function as available, or a statement was false against a declared source, it was corrected with a development-state note in the voice the other pages use. A page that states the examined state's numbers (13 commands, 17 resources, 43 files) and says so was **not** altered.

**Development and released functionality** stay distinct: no page now presents methodology 2.3.0, `/rdd-rename-version` or the Rename Version pencil as part of an installable product; the notes say that no released Toolkit installs 2.3.0.

**Findings not corrected, on purpose.** (1) Optional development-state notes offered by reviewers on pages that state the examined 2.2.0 numbers (`getting-started/installation`, `getting-started/new-project`, `getting-started/existing-project`, `concepts/governing-documents`, `reference/cli`, `reference/skills`, `guides/updating`): the pages say they describe the examined state, so the statements are true. (2) A Codex sentence on `studio/terminals` that may be stale against an ambiguous Fundamental text. (3) Story v3/006's context reporting: judged only where a page said something false about the arguments Studio passes; the two notes (`studio/terminals`, `reference/agent-integrations`) say it is development-state behavior of an unfinished, suspended Story, not a completed or released feature, and the indicator itself is not documented because that Story is not reconciled.

**Blocked from refresh, then refreshed.** `verify-page` refuses a page while a declared source has uncommitted changes. Eight pages declare `knowledge/fundamental/product/visual-world.md` (uncommitted changes of Story v3/009) or `apps/studio/src/page/WorldLayout.tsx` (Story v3/009): `studio`, `studio/visual-world`, `studio/knowledge`, `studio/terminals`, `reference/project-structure`, `reference/platforms`, `reference/troubleshooting`, `reference/glossary`. They were verified and corrected like the others, but their digests cannot be refreshed until Story v3/009's work is committed; nothing of that Story was committed, reverted or changed to satisfy the tool. The other 32 pages are refreshed individually, citing this record.

## introduction

Verified 2026-12-19 by reviewer group A, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## introduction/why-rdd

Verified 2026-12-19 by reviewer group A, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## introduction/principles

Verified 2026-12-19 by reviewer group A, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## getting-started

Verified 2026-12-19 by reviewer group A, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## getting-started/installation

Verified 2026-12-19 by reviewer group A, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## getting-started/new-project

Verified 2026-12-19 by reviewer group B, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## getting-started/first-story

Verified 2026-12-19 by reviewer group B, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## getting-started/existing-project

Verified 2026-12-19 by reviewer group B, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## concepts/knowledge

Verified 2026-12-19 by reviewer group B, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## concepts/governing-documents

Verified 2026-12-19 by reviewer group B, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## concepts/roles

Verified 2026-12-19 by reviewer group C, complete page and every changed-source diff read. Verdict: NEEDS CORRECTION: corrected. Corrected: the rename row of the "Decisions reserved" table now says it is the development state (methodology 2.3.0, not in 2.2.0).

## concepts/versions

Verified 2026-12-19 by reviewer group C, complete page and every changed-source diff read. Verdict: NEEDS CORRECTION: corrected. Corrected: "Stories keep ... everything recorded in them" now states the exception that each Story hub's `Version` field names the new version (rule R5).

## concepts/issues-and-blockers

Verified 2026-12-19 by reviewer group C, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## story-lifecycle

Verified 2026-12-19 by reviewer group C, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## story-lifecycle/specify

Verified 2026-12-19 by reviewer group C, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## story-lifecycle/plan

Verified 2026-12-19 by reviewer group D, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## story-lifecycle/sandbox

Verified 2026-12-19 by reviewer group D, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## story-lifecycle/tasks

Verified 2026-12-19 by reviewer group D, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## story-lifecycle/implement

Verified 2026-12-19 by reviewer group D, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## story-lifecycle/reconcile

Verified 2026-12-19 by reviewer group D, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## guides/ai-agents

Verified 2026-12-19 by reviewer group E, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## guides/review-and-approve

Verified 2026-12-19 by reviewer group E, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## guides/fix-a-bug

Verified 2026-12-19 by reviewer group E, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## guides/testing

Verified 2026-12-19 by reviewer group E, complete page and every changed-source diff read. Verdict: NEEDS CORRECTION: corrected. Corrected earlier in this Reconcile: the sentence that version commands do not run tests or regenerate the status files now includes `/rdd-rename-version` in the development state (re-checked by the reviewer against the Skill).

## guides/parallel-work

Verified 2026-12-19 by reviewer group E, complete page and every changed-source diff read. Verdict: NEEDS CORRECTION: corrected. Corrected twice: the rename sentence now carries the development-state qualification; the Orchestrator-coordination bullet now includes renaming, in the development state.

## guides/versions

Verified 2026-12-19 by reviewer group F, complete page and every changed-source diff read. Verdict: NEEDS CORRECTION: corrected. Corrected: recovery of an interrupted rename now says to name both the old and the new name, as the Skill requires.

## guides/product-methodology

Verified 2026-12-19 by reviewer group F, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## guides/updating

Verified 2026-12-19 by reviewer group F, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## studio

Verified 2026-12-19 by reviewer group F, complete page and every changed-source diff read. Verdict: NEEDS CORRECTION: corrected. Corrected (four statements, older drift from other Stories, judged against the Fundamental studio document): terminals can be named; the root `README.md` is read through the Project README scroll; the agent is also run for the rename of an ended session; a command can be typed into a running conversation. Digest refreshed after Story v3/009 was committed (`dbe3982`).

## studio/visual-world

Verified 2026-12-19 by reviewer group F, complete page and every changed-source diff read. Verdict: NEEDS CORRECTION: corrected. Corrected: the sentence that counted two objects leading to a version now says a third control stands beside one of them (the pencil). Digest refreshed after Story v3/009 was committed (`dbe3982`).

## studio/knowledge

Verified 2026-12-19 by reviewer group G, complete page and every changed-source diff read. Verdict: NEEDS CORRECTION: corrected. Corrected (older inaccuracy): the copy button's framing lines are `========== BEGIN FILE: <path> ==========` and the matching END line, as the code writes them. Digest refreshed after Story v3/009 was committed (`dbe3982`).

## studio/terminals

Verified 2026-12-19 by reviewer group G, complete page and every changed-source diff read. Verdict: NEEDS CORRECTION: corrected. Corrected (five statements; four from other Stories' decisions of 2026-12-17 to 19, one from Story v3/006): the unchecked effort Change control clause removed; the "Started Claude Code with ..." message removed; a running conversation can be chosen and Send types into it; commands run in a terminal, a new one unless typed into a running session; Studio may also pass the session-only `--settings` value (development-state note; Story v3/006 is suspended and its behavior is not yet in the product Fundamental documents). Digest refreshed after Story v3/009 was committed (`dbe3982`).

## reference/cli

Verified 2026-12-19 by reviewer group G, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## reference/skills

Verified 2026-12-19 by reviewer group G, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources.

## reference/agent-integrations

Verified 2026-12-19 by reviewer group G, complete page and every changed-source diff read. Verdict: NEEDS CORRECTION: corrected. Corrected: the `--settings` argument is no longer excluded (development-state note, Story v3/006, same caveat as `studio/terminals`).

## reference/project-structure

Verified 2026-12-19 by reviewer group H, complete page and every changed-source diff read. Verdict: ACCURATE. No statement depends on anything the diffs change, or every dependent statement matches the current sources. Digest refreshed after Story v3/009 was committed (`dbe3982`).

## reference/records

Verified 2026-12-19 by reviewer group H, complete page and every changed-source diff read. Verdict: NEEDS CORRECTION: corrected. Corrected: the `Formerly` paragraph now says it is the development state (methodology 2.3.0, same record formats as 2.2.0).

## reference/platforms

Verified 2026-12-19 by reviewer group H, complete page and every changed-source diff read. Verdict: NEEDS CORRECTION: corrected. Corrected: the Codex row's command count and continuation statement; the methodology-version sentence now says the development state bundles 2.3.0. A row for methodology 2.3.0 and the rename command was added to the "In development" table at the Product Owner's approval (2026-12-19), distinguishing it from released availability. Digest refreshed after Story v3/009 was committed (`dbe3982`).

## reference/troubleshooting

Verified 2026-12-19 by reviewer group H, complete page and every changed-source diff read. Verdict: NEEDS CORRECTION: corrected. Corrected: the terminal-start refusals are no longer shown on the page (only the "Terminals are unavailable here" line is), so the section's lead-in and the table's first column say they are the server's reasons. Digest refreshed after Story v3/009 was committed (`dbe3982`).

## reference/glossary

Verified 2026-12-19 by reviewer group H, complete page and every changed-source diff read. Verdict: NEEDS CORRECTION: corrected. Corrected: a definition of the Rename Version pencil was added (the page defines the neighbouring controls). Digest refreshed after Story v3/009 was committed (`dbe3982`).

## Outcome (2026-12-19)

The eight blocked pages were refreshed individually after Story v3/009's work was committed as `dbe3982`; the impact check reports no drift for all 40 pages and the Documentation validator passes (116 of 116). `Q-036` and `Q-046` are resolved.

# Re-verification after the rename of `v3` to `v2.1` (2026-12-19)

The rename of this repository's development version (`/rdd-rename-version`, applied by the Product Owner) repaired three link destinations in the Fundamental document `knowledge/fundamental/product/agent-integrations.md`: they point at Story 002's implementation log and its two acceptance reports and read `ongoing/v2.1/stories/002-openai-codex-integration/…` instead of `ongoing/v3/…`. It is the **only** declared source that changed, and it changed in these three link destinations alone (read in full with a word-level diff, against the revision at which the pages were verified). The 17 pages that declare it are listed below. For each, the page was searched for any statement that depends on those destinations (a citation of Story 002's records, of the Story folders or of a version folder's name) and the matches were read: none cites them. The matches are only generic mentions of the folder `knowledge/ongoing/` and the prose example label "Story `v3/002`" on `reference/skills`, which name no path. A statement of each page that depends on the unchanged parts of the source was verified in the earlier check of this record and is not affected by a link repair. Each page's digest was refreshed individually after the sources were committed (`3855d5b`); the refresh also points the page's verification record at this file's new location.

## rename check introduction

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check introductionwhy-rdd

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check getting-started

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check getting-startedinstallation

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check getting-startednew-project

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check getting-startedexisting-project

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check conceptsroles

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check guidesai-agents

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check studio

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check studioterminals

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check referencecli

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check referenceskills

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check referenceagent-integrations

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check referenceproject-structure

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check referenceplatforms

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check referencetroubleshooting

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.

## rename check referenceglossary

Checked 2026-12-19. Verdict: ACCURATE. The page makes no statement that depends on the three repaired link destinations.


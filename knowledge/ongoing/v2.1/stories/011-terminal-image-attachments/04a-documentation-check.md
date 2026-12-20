# 011-terminal-image-attachments — Public Documentation verification at Reconcile (PM-1)

Record of the page-by-page verification that PM-1 requires for the 24 pages whose declared sources changed (`node tools/presentation/dist/cli.js impact`, 2026-12-20, after Fundamental was updated). It follows the method of Story 010's record: no keyword-based check is relied on.

**Method.** Four independent reviewers (fresh contexts, read-only, not the author of the changes; groups A to D of six pages each) each read the **complete page**, read in full the diff (`git diff 3855d5be8ad3da5b0803b5fdfff8c5658e6d5380`, the revision of the pages' last verification) of every declared source of that page that changed, opened the implementation where a diff was not enough, and judged every dependent statement and every statement newly contradicted or newly incomplete. Group A held the four pages the Story edited (`studio/terminals`, `studio`, `reference/troubleshooting`, `guides/ai-agents`) plus `reference/platforms` and `getting-started/installation`. The agent applied the corrections the reviewers proposed, after checking each against the sources (the proposals concerning one unverifiable inference were not taken: see `reference/agent-integrations`), and re-ran the Documentation validator, which passes (116 of 116, recorded). **The corrected pages were not re-reviewed by an independent reviewer**: their new wording follows the reviewers' proposals and the sources. Reviewers examined no page outside their own six and ran no test or browser.

**Not done here.** `verify-page` refreshes a page's digests only when none of its declared sources has uncommitted changes. Every declared source that changed is uncommitted (Fundamental, `PLATFORMS.md`, the Story's own changes), and committing is the Product Owner's call; the digests are therefore **not refreshed** by this Reconcile (Issue `Q-051`). The pages' verification is nevertheless complete and recorded here; `verify-page <page> --record <this file>#<anchor>` is the single remaining command per page once the sources are committed.

**Check of the corrected statements against their current sources (2026-12-20, after the commit `2171945`, without repeating the review).** Each new or changed statement was read against the source it rests on: the ring text "Drop to attach", the `droppable` rule (running, listed `images`, not wrapped) and the notice's own "Dismiss" cross in `TerminalWindow.tsx`; the refusing cursor (`dropEffect = "none"`) and the page-wide guard in `attach/drop.ts`; the bracketed-paste condition and the `no-paste` refusal in `server/attachments/delivery.ts`; the path rule `^/[A-Za-z0-9._/-]+$` that makes `tree.ts` open no tree for another character (`limits.ts`, `tree.ts`); the twelve sentences in `attach/protocol.ts`; the ordering observation (two checks reversed, the deleted last placeholder leaving the second-pasted image in the check that deleted one, pauses of 250 and 1000 ms in runs #5, #6 and #9, Codex in one run) in `02b-sandbox-notes.md`; the by-hand scope (the probe-page drag checks of 2026-12-19, the real-Studio test of 2026-12-20 with the browser not stated) in `01a-research.md` B-3 and `tests/status/TEST-STATUS-by-hand.md`; the 237 entries and the statement sentences in `tools/distribution/contract`. All agree. The corrected pages were not re-reviewed by an independent reviewer.

## introduction

Verified 2026-12-20 by reviewer group B, complete page and every changed-source diff read. Verdict: **ACCURATE**. No dependent statement: the page says only that the CLI checks for and starts the agent and starts Studio.

## introduction/why-rdd

Verified 2026-12-20 by reviewer group B, complete page and every changed-source diff read. Verdict: **ACCURATE**. The one dependent statement (Claude Code is the supported integration, Codex In development) is unchanged: the diff adds a declaration for both agents and records Codex's checks as development-state observations.

## getting-started

Verified 2026-12-20 by reviewer group B, complete page and every changed-source diff read. Verdict: **ACCURATE**. Claude Code supported, Codex in development, not publicly installable: all unchanged. The page gives no entry count.

## getting-started/installation

Verified 2026-12-20 by reviewer group A, complete page and every changed-source diff read. Verdict: **ACCURATE**. The sources changed (237 entries, the disclosure and statement sentences) touch nothing the page says; it states no entry count and no typing or paste behavior; 'no script, no dependencies, no network apart from Studio on loopback' remain true (no HTTP route added).

## getting-started/new-project

Verified 2026-12-20 by reviewer group B, complete page and every changed-source diff read. Verdict: **ACCURATE**. The 43-file, methodology 2.2.0 and 13-command statements describe the examined `rdd init` output, not the package inventory; the permission statements concern `rdd agent` in the user's own terminal, and the new feature is Studio only and never answers an agent's prompt.

## getting-started/existing-project

Verified 2026-12-20 by reviewer group B, complete page and every changed-source diff read. Verdict: **ACCURATE**. Its agent statements concern `rdd adopt` and the Claude Code integration; unchanged.

## concepts/governing-documents

Verified 2026-12-20 by reviewer group B, complete page and every changed-source diff read. Verdict: **ACCURATE**. The one Studio statement (Discard Changes can restore or delete governing files) is untouched; image copies are outside the project. (Its record pointer in `sources.json` still names the pre-rename `knowledge/ongoing/v3/` path; the refresh re-points it.)

## concepts/roles

Verified 2026-12-20 by reviewer group C, complete page and every changed-source diff read. Verdict: **ACCURATE**. Nothing about Studio, terminals or storage.

## story-lifecycle

Verified 2026-12-20 by reviewer group C, complete page and every changed-source diff read. Verdict: **ACCURATE**. No Studio or terminal content.

## guides/parallel-work

Verified 2026-12-20 by reviewer group C, complete page and every changed-source diff read. Verdict: **ACCURATE**. 'The Toolkit creates no branches, worktrees or commits' still holds: the copies are neither Git operations nor in the project.

## guides/updating

Verified 2026-12-20 by reviewer group C, complete page and every changed-source diff read. Verdict: **ACCURATE**. The page states no entry count; 'installing or upgrading changes no file in the project' holds; the copies are never methodology files.

## guides/ai-agents

Verified 2026-12-20 by reviewer group A, complete page and every changed-source diff read. Verdict: **ACCURATE**. The new section matches the sources and makes no by-hand claim. One optional alignment taken: Codex is marked In development where it is mentioned.

## studio

Verified 2026-12-20 by reviewer group A, complete page and every changed-source diff read. Verdict: **CORRECTED**. Corrected: the 'no command has been sent from Studio to a real agent' sentence is now scoped to the verified package and points to the development-state image check; 'load images' now reads 'show images in documents'; the clause on the private copies adds that Studio never learns the original's path and never changes the original.

## studio/visual-world

Verified 2026-12-20 by reviewer group C, complete page and every changed-source diff read. Verdict: **ACCURATE**. The diffs change nothing about cloud placement or the page's objects; the ring and notice are described on `studio/terminals` (an optional pointer was not added).

## studio/knowledge

Verified 2026-12-20 by reviewer group C, complete page and every changed-source diff read. Verdict: **ACCURATE**. Studio's own use of `.rdd/` and Knowledge Search are untouched. Optional wording ('Studio does not create, rename, move or delete files', line 91, scoped to document editing) not changed; it is not an inaccuracy.

## studio/terminals

Verified 2026-12-20 by reviewer group A, complete page and every changed-source diff read. Verdict: **CORRECTED**. Corrected: the verification sentence at the top no longer says images were checked only outside Studio; the 2026-12-19 drag checks are named as made on a probe page, not in Studio, versions not recorded; the images section starts with the term In development; the notice's own small cross is named (not the terminal's close key); the pasting condition (only when the program has asked for bracketed paste) and the wrapped-cloud exclusion are stated; what the ring and the refusing cursor do elsewhere is stated exactly; the order observation says a placeholder deleted afterwards left the other image in one of the two checks; the statement about what Studio reads of a terminal names the bracketed-paste mode.

## reference/cli

Verified 2026-12-20 by reviewer group D, complete page and every changed-source diff read. Verdict: **CORRECTED**. Corrected: the `rdd studio` row of 'Changes files?' now also names, in the development state, the private copies of dropped images in the system's temporary folder outside the project.

## reference/skills

Verified 2026-12-20 by reviewer group D, complete page and every changed-source diff read. Verdict: **ACCURATE**. The only dependent statements (Studio can send the agent commands; 13 commands) are unaffected.

## reference/agent-integrations

Verified 2026-12-20 by reviewer group D, complete page and every changed-source diff read. Verdict: **CORRECTED**. A sentence was added to 'Starting an agent': in the development state Studio can also paste an image's location at the prompt of an agent it started, never presses Enter and passes no argument for it. The reviewer's other proposal (rewriting 'no command has been sent from Studio to a real agent') was **not** taken: the sentence belongs to the verified package, and the record of the Product Owner's check does not say which command, if any, was sent.

## reference/project-structure

Verified 2026-12-20 by reviewer group D, complete page and every changed-source diff read. Verdict: **ACCURATE**. The page describes files inside the project; the copies are outside it and nothing is written into the project.

## reference/records

Verified 2026-12-20 by reviewer group D, complete page and every changed-source diff read. Verdict: **ACCURATE**. Its only Studio dependency (Studio shows the states records hold) is unaffected.

## reference/platforms

Verified 2026-12-20 by reviewer group A, complete page and every changed-source diff read. Verdict: **CORRECTED**. Corrected: 'no command has been sent from Studio to a real agent' scoped to the verified package; a row for dropping an image on an agent's terminal added to the summary and to the In development table, with what was and was not checked.

## reference/troubleshooting

Verified 2026-12-20 by reviewer group A, complete page and every changed-source diff read. Verdict: **CORRECTED**. Every sentence, limit and cause of the new section was checked against the implementation; corrected: the notice is dismissed by its small cross, not the terminal's close key; 'Studio could not store the image' now names the temporary-directory path with characters other than letters, digits, dot, underscore, slash and hyphen, with the `TMPDIR` remedy.

## reference/glossary

Verified 2026-12-20 by reviewer group D, complete page and every changed-source diff read. Verdict: **ACCURATE**. No definition says what Studio sends to a terminal; 'terminal cloud' and 'agent integration' remain valid summaries (an optional mention of the ring was not added).

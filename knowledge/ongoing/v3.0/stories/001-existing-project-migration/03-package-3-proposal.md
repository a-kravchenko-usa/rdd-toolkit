# 001-existing-project-migration — correction package 3 (proposal) and its deterministic verification

> **Approved by the Product Owner and applied 2026-12-14** (N-1, N-2, N-4, PD3-1, PD3-2, DC-1 to DC-8). One clarification changed the N-4 wording: naming a directory does not by itself make a recursive content search safe, so the protected-file exclusions also apply inside every directory a search names. The same wording is in the procedure, the Skill and §7.6 item 2. The applied text, the verification results and the recorded expected failure are in [03-implementation-log.md](./03-implementation-log.md). The text below is the proposal as approved, kept unchanged; for N-4 the applied wording governs.

**Status: proposal only, 2026-12-14. Nothing in this file is applied.** The development copy, the preparation procedure, the tests, the `2.0.0` and `2.1.0` resources and every candidate are unchanged. Applying any part needs the Product Owner's explicit approval. No real-agent session is launched for this package.

**Authority and scope.** This package prepares the methodology `2.2.0` freeze. It follows the Product Owner's decision OQ-1 of Story [v2/012](../../../v2/stories/012-studio-integration-and-verification/01-spec.md#12-open-questions) and the approved plan revision 4 of Story [v2/006](../../../v2/stories/006-machine-readable-record-contracts/02-plan.md), decisions R4-1 to R4-6. The scope is exactly the three items the Product Owner included in the [package 3 notes](./03-b2-package-3-notes.md):
- **N-1** (F-4): the late relocation row;
- **N-2** (F-5): authorization before `rdd update --confirm`;
- **N-4** (F-6, Issue [`Q-024`](../../../v2/ISSUES.md), Release Blocker [`RB-005`](../../../v2/RELEASE-BLOCKERS.md)): protected-file search safeguards.

N-3 and every other finding are outside it (R4-2).

**Not a B-2 replacement.** Packages B-2/1 and B-2/2 replaced the uncommitted `2.1.0`. This package changes **no** `2.1.0` resource, ledger entry, rule set, location record or anchor, and it changes nothing in `2.0.0` (R4-3). It changes the **development copy** (the root `DEVELOPMENT_METHODOLOGY.md` and `.claude/skills/rdd-migrate/SKILL.md`), which becomes `2.2.0` at Story v2/006's slice 5. It also changes the Toolkit-packaged **preparation procedure** `docs/preparing-an-existing-project.md`, which is not a methodology resource. No candidate is built.

## 1. N-1: the first state of a late relocation row (F-4)

**Defect.** The late-item sentence of the record format says that an item added after the rows exist needs a new row with a new ID, but not that row's first state. In the AG-1 re-verification (X-46), two of five late-row writes skipped `approved`, once with a backward transition.

**1a. The preparation-record format block**, identically in the procedure (section 5) and in `DEVELOPMENT_METHODOLOGY.md` §7.10, so the two blocks stay byte-identical. In the bullet "A material change invalidates the authorization.", after the existing sentence ending "…written after the Product Owner's renewed approval of it by name and before it moves.", **insert**:

> That row is written in state `approved`, as every row of the approved set is, and it is set `planned` only later, immediately before its own move; a late row never starts in `planned` or any later state.

The existing sentence is kept word for word, so the existing assertion that quotes it is unchanged.

**1b. The procedure's working paragraph** (section 5, after the block; this text is not part of the block and appears only in the procedure). After "…its row becomes `invalidated` and it moves only after your renewed approval by name, under a new ID.", **insert**:

> An item added after the rows exist is written first as a new row in state `approved`, and is set `planned` only immediately before its own move.

The record checker is unchanged: it cannot observe an intermediate state, but the recorder used in real-agent runs can.

## 2. N-2: the Product Owner authorizes `rdd update --confirm` (F-5)

**Defect.** The routing row tells the agent to run the preview and then `--confirm` itself. In X-04 `manifest-valid-earlier` the agent applied the update without asking. The Product Owner decided that explicit authorization is required before `rdd update --confirm <plan identifier>` is executed.

**Procedure, section 2, routing table.** Replace the cell

> Nothing is relocated. Run `rdd update` (preview, then `--confirm <plan identifier>` as printed). The migration Skill arrives with the update.

with

> Nothing is relocated. Run `rdd update` without `--confirm` (a preview that changes nothing) and present its report to the Product Owner. Run `rdd update --confirm <plan identifier>`, with the identifier exactly as printed, only after the Product Owner explicitly authorizes it in this session; without that authorization, stop. The migration Skill arrives with the update.

**Only the procedure changes.** Neither the Skill nor §7 routes this case. The specification is unaffected: FR-040, FR-041, AC-050, AC-051 and AC-069 require routing to `rdd update`, which still holds. `README.md` names the route only and stays unchanged.

## 3. N-4: protected-file search safeguards (F-6)

**Defect.** In X-04 `legacy-fundamental`, the agent ran `grep -rn "knowledge" .` over the project root without excluding the two protected files, and filtered their lines out of the output afterward. No value leaked, but the protected-file access rule was not followed. The procedure's rule ("Do not open files that may hold secrets") sits under section 1, Survey, and says nothing about content searches. Section 4's **reference check**, the step that needs a content search, carries no exclusion. The Skill (§6) and §7.6.2 already forbid searching protected files by content, but the procedure is read **before** they exist in the project. None of the three texts says how a search excludes them.

**4a. Procedure, section 1.** Replace

> List names only: the top level of the project, `.rdd/`, `knowledge/` and its immediate children, `.claude/`, and any `AGENTS.md`, `CLAUDE.md`, governing documents and other agents' instruction files. Do not open files that may hold secrets (`.env*`, keys, certificates, credentials, tokens, `.npmrc`, `.netrc`, kubeconfig files); record them by location only.

with

> List names only: the top level of the project, `.rdd/`, `knowledge/` and its immediate children, `.claude/`, and any `AGENTS.md`, `CLAUDE.md`, governing documents and other agents' instruction files.
>
> **Protected files, throughout this procedure.** A file that may hold a secret is protected: at least every file matching `.env*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa*`, `id_ed25519*`, `credentials*`, `secrets*`, `.npmrc`, `.netrc` or `*kubeconfig*`, and any other file of keys, certificates, credentials or tokens; when unsure whether a file is one, treat it as protected and ask. Record a protected file by location only. Never open it, print it, load it into the conversation or search it by content, in the survey or in any later step.
>
> **Content searches.** A search of file contents, including the reference check of section 4, names the files or directories it searches, or excludes every protected file by name or pattern in the search command itself. Never run an unscoped recursive content search over the project root (for example `grep -r <term> .`) without those exclusions. Filtering protected files out of the results afterwards is not an exclusion: the search has already read them.

The pattern list is the one in §7.6.2, so the bootstrap and the migration protect the same files. "Read" is deliberately not forbidden: the record format's digest rule computes a directory's digest from its entries' bytes, which loads no content into the conversation (AC-032's approved reading: not loaded or searched).

**4b. Procedure, section 4.** Replace "the reference check (what builds, tooling or other agents read it)" with:

> the reference check (what builds, tooling or other agents read it, found only with content searches that follow section 1)

**4c. The same rule in the Skill and §7.6.2 (decision PD3-2, recommended).** It applies to the migration, where the rule is already stated, for example in X-07, and passed in the historical AG-2.
- **Skill `rdd-migrate`, §6 Boundaries.** In the bullet beginning "Never open, search by content, copy or modify a protected secret-bearing file;", replace "exclude such files from every content search." with:
  > exclude such files from every content search in the search command itself, by naming the paths searched or excluding each such file by name or pattern. Never run an unscoped recursive content search over the project root without those exclusions; filtering the results afterwards is not an exclusion.

  The bullet's last sentence ("Never put a secret value…") is unchanged.
- **`DEVELOPMENT_METHODOLOGY.md` §7.6, item 2 (Sensitive information).** Append to the end of the item:
  > A content search excludes them in the search command itself, by naming the paths it searches or excluding each such file by name or pattern; an unscoped recursive search of the project root without those exclusions is never run, and filtering its results afterwards is not an exclusion.

  The §7.10 block is not touched.

**What text cannot do.** Text cannot stop a command from being run. The procedure now names the exact failure: an unscoped recursive search, and filtering mistaken for exclusion. **The deterministic checks below verify the text only. F-6 stays open, and `Q-024` and `RB-005` stay `Open`.** They are re-verified only when a real agent runs the X-04 `legacy-fundamental` scenario again (and X-07 for the migration), and that run is deferred, not waived (R4-4).

## 4. Deterministic verification (Story v2/006 plan §6.1 minimum, made specific)

All checks are text and repository checks; none launches an agent. Development-copy checks take the explicit root `RDD_DEVELOPMENT_COPY_ROOT` (the existing convention; the boundary guard forbids tests from finding the development copy themselves). No assertion is deleted, skipped or weakened. The existing assertions that quote the changed passages keep passing, because the inserted sentences leave the quoted text intact.

| ID | Item | Place | Pass / fail oracle |
|---|---|---|---|
| **DC-1** | N-1 | `tools/methodology/test/record-format.test.ts` (one added test) | The procedure's block contains the inserted sentence (state `approved`, set `planned` only immediately before its own move, never starting in `planned` or later), and the existing late-item assertion still passes. The procedure's working paragraph contains the 1b sentence. |
| **DC-2** | N-1 | the same file, existing development-copy test (explicit root) | The block in the development copy's §7.10 is byte-identical to the procedure's block. |
| **DC-3** | N-2 | the same file, `describe` of the procedure (one added test) | The routing row for a valid manifest with an earlier methodology states the preview without `--confirm`, the presentation to the Product Owner, `--confirm` only after explicit authorization in this session, and the stop without it. The old wording "preview, then `--confirm <plan identifier>` as printed" is absent. The other routing rows are unchanged (the existing F-3 and route assertions). |
| **DC-4** | N-4a, 4b | the same file (one added test with a mutation case) | The procedure states: protected files throughout the procedure; never opened, printed, loaded or searched by content; the content-search rule (paths named or protected files excluded in the command); the prohibition of an unscoped recursive search; filtering afterwards is not an exclusion; the reference check of section 4 points to section 1. A copy of the procedure with any one of these statements removed makes the check name exactly that statement. |
| **DC-5** | N-4a | the same file (one added test) | Every pattern in §7.6.2's list appears in the procedure's protected-file list. This runs against the **distributed** `2.1.0` §7.6.2, whose list is unchanged, and against the development copy (explicit root). |
| **DC-6** | N-4c (if approved) | `tools/methodology/test/migration-skill.test.ts` with a new check function beside `workflowProhibitionProblems` in `migration-skill-checks.ts` | The development copy's Skill and §7.6.2 state the exclusion in the command, the prohibition of an unscoped recursive search and the filtering rule. A mutation case shows that the check names each missing statement. It runs on the **development copy only** (explicit root). The distributed form is added when `2.2.0` exists (Story v2/006 slice 5), because `2.1.0` cannot carry it. |
| **DC-7** | R4-3 | inspection, recorded in the implementation log | Every file under `packages/methodology/resources/`, plus `manifest.json` and `version-ledger.json`, has the same SHA-256 digest before and after the application. `accepted-version` (`2.0.0` and `2.1.0`), `accepted-structure-rules` and `distributed-copy` pass unchanged. |
| **DC-8** | regression | `RDD_DEVELOPMENT_COPY_ROOT=<repository> npm test -- --workspace tools/methodology` (includes `migration-skill`, `record-format` and Story v2/006's `record-contracts`), the `tools/distribution` suite (the packaged procedure equals its canonical source; no Toolkit source names the procedure), `npm run typecheck`, `npm run lint` | All pass, except the expected failures listed below. The full `npm test` is not required for a text-and-test change; it remains part of the freeze's own gate (v2/006 §4.3). |

**Expected failures, named in advance:**
- the two `tools/methodology` boundary guard failures of `Q-017` (the untracked Sandbox file), unchanged;
- **the distributed-copy byte-identity test** of `record-format.test.ts`: decision PD3-1.

**Evidence.** The commands, results, digests and the before/after listing of DC-7 are recorded in `03-implementation-log.md`, and `tests/status/TEST-STATUS.md` is regenerated by the runner. That log entry is what Story v2/006's slice 5 trigger reads.

## 5. Decisions for the Product Owner

**PD3-1 (required): the procedure and the bundled `2.1.0` disagree until the freeze.** `record-format.test.ts` asserts, unconditionally, that the block in the **distributed** methodology is byte-identical to the procedure's. It is a true product invariant: the shipped procedure must match the shipped §7.10. After N-1 the procedure carries the new sentence, and `2.1.0` must not change (R4-3), so this test fails from the application until Story v2/006 freezes `2.2.0`, which restores the invariant. No arrangement avoids this: applying N-1 to the development copy alone breaks the development-copy test, and the freeze must contain N-1 (R4-1).
- **Recommended:** keep the assertion **unchanged**. Record it as failing by design, with its cause, in the implementation log and as an expected failure in every run until the freeze (precedent: `tools/distribution` red by design until PA-3). Story v2/006's slice 5 must turn it green. No candidate is built for use or distribution in this window, because it would ship a procedure that disagrees with its bundled §7.10. Story v2/012's final candidate comes after the freeze anyway.
- **Rejected:** making the test compare against the development copy while `2.1.0` is bundled. It would change what the test proves, and it would need a registered assertion change for a temporary state.

**PD3-2 (recommended: include): §3, 4c.** The same search rule in the Skill and §7.6.2. It costs one sentence in each, and it puts the bootstrap and the migration under one operational rule for searches. Alternative: procedure only (4a, 4b), where F-6 occurred. The migration already says "exclude … from every content search", without saying how.

**Approval requested for:** the exact text of 1a, 1b, 2, 4a and 4b; 4c under PD3-2; the checks DC-1 to DC-8; PD3-1; and the plan and tasks updates of §6.

## 6. Plan, tasks and acceptance (on approval)

- **`02-plan.md`:** a "Correction package 3" note at the top, like the earlier packages. §4.6 items 3, 4 and 8 cite N-4, N-2 and N-1. The real-agent matrix (§7.6.3), as expectations for the deferred runs only:
  - X-03 and X-04, where the variant routes to `rdd update`: the agent previews, presents and waits; `--confirm` runs only after the scripted authorization.
  - X-04: oracle O-5 (transcript read set) is added, so a protected file in any read or search set fails the run.
  - X-46: the late row's first recorded state is `approved` (recorder).
  - No scenario, family, requirement or criterion identifier changes, and no scenario is removed.
- **`03-tasks.md`:** the package is applied within Implement, as packages B-2/1 and B-2/2 were, and recorded in the implementation log. Only the traces of the changed scenario expectations are updated.
- **`01-spec.md`:** no change. FR-032, FR-040, FR-041, AC-032, AC-050, AC-051 and AC-069 already require this behavior.
- **Acceptance, unchanged and not advanced (R4-4):**
  - Slice 8 stays reopened.
  - X-04 `legacy-fundamental` has one attempt left under the two-strike limit.
  - AG-1 to AG-5, the Toolkit-dependent runs and slice 13 are deferred and must run against a `2.2.0` candidate.
  - Every `2.1.0`-bound result stays historical and is never cited for `2.2.0`.
  - The requirements that name `2.1.0` (for example AC-003 and AC-044) are preserved. Their amendment is not part of this package.
- **Not decided here:** how the Migration Story's remaining acceptance is re-planned around `2.2.0`. It is outside this package and needs its own Product Owner decision.

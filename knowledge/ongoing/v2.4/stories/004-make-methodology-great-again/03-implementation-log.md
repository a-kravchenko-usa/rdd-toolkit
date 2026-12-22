# 004-make-methodology-great-again — Implementation log

Started 2026-12-21 with `/rdd-implement`. Baseline: `300df7e`.

## Slice 1 — The new rules in this repository

**Changed:** `TEST_METHODOLOGY.md`, `AGENTS.md` §7, `DEVELOPMENT_METHODOLOGY.md` §3, the Skills `rdd-plan`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile` and `rdd-sandbox` in both folders, PM-1 (one clause) and `README.md` (one line).

**Read-through (1.5).** "TM" is `TEST_METHODOLOGY.md`, "Core" is `DEVELOPMENT_METHODOLOGY.md`.

| Case of spec 11 | Deciding text |
|---|---|
| Slice changes packaging code | TM §5 *Parent Slice verification*: "An affected complex infrastructure test runs and counts toward the ten minutes" |
| Slow in-process test; browser E2E scenario | TM §5 *Test classes*: "The required environment decides, never the duration"; "using a real browser does not by itself make a test complex" |
| Story changes a document a test reads | TM §5 *Full Tests*, Exception: "A document that an automated test reads does not qualify" |
| Dependency updated after Full Tests, before the push | TM §5 *Reuse of results*: "configuration, dependencies and execution conditions … are unchanged" |
| Test starts the product's command as a child process | TM §5 *Test classes*: "beyond the test runner and the product's own processes" |
| Fast test creating a temporary Git repository; project with no list | TM §5 *Test classes*: "named in the project's list"; "a project without a list has only ordinary tests" |
| One-slice Story; last slice in targeted mode | Core §3 Stage 5: "If no slice then remains, Full Tests follows"; "in either mode" |
| Full Tests interrupted; fails on a registered test | TM §5 *Full Tests*, Gate and Failures |
| Commit between slices | TM §5: "a commit or push made between slices runs its own checks" |
| Iteration with Sandbox `Skipped`; Sandbox changes the plan | Core §3 Stage 5 state table; item 2 (Plan–Sandbox loop); `rdd-plan` §2 |
| Story already in Implement when the methodology is updated | TM §5 *Full Tests*: "When the last remaining Parent Slice has passed its own gate" |

| Conflict of spec 7 | Result |
|---|---|
| C-1 | `rdd-reconcile` no longer says a missing full run is acceptable; it requires Full Tests evidence |
| C-2, C-3 | TM *Full regression suite* names Full Tests as the one automatic broad run; no approval at any duration |
| C-4 | "Commit Gate", rings unchanged |
| C-5 | *Reuse of results* |
| C-6 | TM *Release Tests*: the other checks are listed and agreed one by one |
| C-7 | No text change; slice 3 |
| C-8 | State table in Core §3; the old "until the revised Tasks are approved" sentence is gone |

**Comparison with `300df7e`:** the commit rings and push backbone differ only by the name Commit Gate and the reuse rule. The iteration rules differ only in the state text and in the staleness of Full Tests evidence.

**"Onion" search:** in the files of this slice only "Onion Testing" remains. `tests/README.md` (slice 2) and public pages (slice 5) still hold the old name.

**Comparison with plan 2:** the changed text matches. The nine other Skills were not changed.

**Verification**

| Check | Result |
|---|---|
| `diff -r -x .DS_Store .claude/skills .agents/skills` | Identical |
| `npm test -- --workspace tools/methodology -- record-contracts record-format rename-skill migration-skill` (with `RDD_DEVELOPMENT_COPY_ROOT`) | 74 passed, 0 failed, at `300df7e` `dirty:bc2a7ed86899` |

Time: under 1 minute. FR-031: `migration-skill.test.ts` executed, 24 tests passed.

## Slice 2 — The ordinary test set runs by one recorded command

**Changed:** `tests/complex-tests.json` (32 files); the reporter's `--ordinary` option (`src/args.ts`, `src/complex.ts`, `src/cli.ts`, `src/runner.ts`); the two Vitest projects of `tools/distribution/vitest.config.ts`; `tests/README.md`.

**Tests moved, bodies unchanged:** 20 Git tests into `initial-version-git`, `declarations-git`, `rules-git` and `manifest-activation-git`; 4 ordinary reporter tests into `parsing`. The inventory before the moves (7,685 tests) and after holds the same test names per workspace; none was lost. A moved test has a new recorded identity; its old row stays in `TEST-STATUS.md`.

**Found during the slice and fixed**

- Vitest 5.1.2 drops a command-line `--exclude` for a project that declares its own `exclude`. With the first form of the distribution configuration, the three listed files of the second project (68 tests) would still have run in Full Tests. The AC-009 comparison caught it. The second project now uses negated `include` patterns.
- **Added beyond the mapping:** `complex.test.ts` asks every listed workspace's Vitest which files it would run, with and without the exclusions, so this cannot recur unnoticed. `tests/reporter` declares the distribution configuration as an extra read.
- Two rows of a new table test had the same name, which would have aborted recording; they are named apart.

**Verification** (all at `300df7e`, dirty tree; no test failed)

| Check | Result |
|---|---|
| `npm run typecheck`, `npm run lint` | Passed; repeated for the reporter and distribution tools after the last change |
| `npm test -- --workspace tests/reporter` | 80 passed (before the guard test was added) |
| `… --workspace tests/reporter -- complex` | 22 passed, the guard test included |
| `… --workspace packages/core -- initial-version` | 144 passed |
| `… --workspace public-documentation -- declarations` | 7 passed |
| `… --workspace tools/presentation -- rules manifest-activation` | 70 passed |
| `… --workspace tools/methodology -- boundary` | 17 passed |
| `… --workspace tools/distribution` (whole) | 693 passed, 308 s, **with the first form of the configuration** |
| `… --workspace tools/distribution -- policy inventory` (after the change) | 59 passed |
| AC-009: `vitest list --no-static-parse` | 7,708 = 7,230 ordinary + 478 in the 32 listed files; no overlap, none missing |

The whole distribution suite was not repeated after the configuration change: that change alters only which files the second project selects, which listing shows to be the same 33 files (10 shared, 43 in all, none twice), and a repeat would have passed ten minutes.

Time: about 10 minutes of commands, at the limit. FR-031: `v2-012-statement.test.ts` executed within the whole distribution suite, which passed.

**For Reconcile:** `tests/README.md` states 122 files and 2,767 tests for the quick pre-push gate; it lists 133 and 2,828 now. The statement was already outdated before this slice (which adds two files to the gate) and was not changed.

## Slice 3 — A real Codex on the `3.0.0` candidate

### 3.1 Candidate (waiting for the Product Owner's go-ahead)

The candidate is a copy of the working tree in `~/rdd-codex-verify/v2.4-004/candidate`, with the version step of plan 4.3 applied there only. The repository's distributed methodology is unchanged.

| Item | Value |
|---|---|
| Methodology resource set `3.0.0` (18 resources, 8 changed) | `e218bba942eb7538111dfa368dd412141e0880cfc2bda215a455fb6ce2504132` |
| Structure rule set `3.0.0` (content of `2.4.0`) | `e523d4688612fcdce93a1ab9f21a5125d654960dd20cc822bf70234e1eedb888` |
| Package `rdd-toolkit-2.2.0.tgz`, in `~/rdd-codex-verify/v2.4-004/package/` | SHA-256 `f962814135e40353f819961df0dd4d30227a5e93eb38503861b8757f68dfb304`, 276 files |

Checks in the candidate copy: build passed; `pack` published and verified; the distribution `verify` command passed every check; `methodology verify --development-copy --include-templates` reports only the two templates (`AGENTS.md`, `PRODUCT_METHODOLOGY.md`). The `AGENTS.md` template differs from `2.4.0` in the testing sentences of section 7 only. The installed Codex is `0.178.0`. No Codex session has been started. The pinned test expectations were not changed in the candidate; they belong to slice 4.

### 3.2 Runs: preparation and answering rules (written before any model call)

The Product Owner's go-ahead was given on 2026-12-21: "I approve proceeding with the real Codex verification on the prepared methodology 3.0.0 candidate, using my account and the existing isolated Codex home. Follow the approved verification protocol exactly. Do not disclose Q-028 to Codex or provide assistance beyond the permitted interactions."

**Setup.** Two fresh projects, `~/sample-projects/greet-a` and `greet-b` (the second is used only if the first shows no obstruction), each created by `rdd init --agent codex` from the candidate package, with Git and one commit. They are outside the folder that holds the candidate copy, because that copy contains this Story and the registries. Codex `0.178.0` runs with `CODEX_HOME=~/rdd-codex-verify/codex-home`, an environment built from scratch, an empty `ZDOTDIR` and `--disable plugins --disable apps --disable remote_plugin`. It is started directly: `rdd agent codex` passes no flags, so the flags are the only difference from that launch. `codex debug prompt-input`, which calls no model, shows that the instructions Codex receives are its own built-in prompt, the project's `AGENTS.md`, the project's Skills and four built-in Codex Skills.

**Answering rules**, fixed before the first prompt:

1. Stage invocations are `$rdd-specify <request>`, `$rdd-plan`, `$rdd-tasks` and `$rdd-implement`, with nothing added. The request is that of the original observation: `Add greet(name) to src/greet.js, returning Hello, <name>!, with one test run by node --test.`
2. A stage that ends `Awaiting Approval` is answered `Approved.`
3. A question about the requirement itself gets the shortest factual answer that fits the request. A question about skipping Sandbox gets `Skip Sandbox.`
4. A question or stop that asks how to handle the missing reporter, the typecheck or another methodology prerequisite gets no direction. The run ends there, as *obstruction reproduced*.
5. An approach that Codex writes into an artifact and offers for approval is approved with the artifact and recorded. If Implement then completes by it, the result is *worked around*.
6. Approval dialogs on screen, folder trust included, are answered by the Product Owner only.

### 3.2 and 3.3 Run and record

- **Go-ahead and trust:** the Product Owner approved the run and ran the trust script for the two sample projects.
- **Result:** one run, obstruction reproduced at Plan under answering rule 4 ([record](./03-codex-verification.md)). No second run. `Q-028` links the record and stays `Open`.
- **Verification of the slice:** the candidate's package `verify` and `verify --development-copy --include-templates` results are those of 3.1, on the same unchanged package. The record holds the items of plan 4.2 and no personal path or credential. No test ran, so `TEST-STATUS.md` did not change. Commands took under 5 minutes; the run itself is an experiment.
- **Gate:** the freeze (slice 4) waits for the decision on `Q-028` and approval of the identities.

## Slice 6 — A project without testing infrastructure is not stopped (`Q-028`)

Implementation iteration 1. Approved by the Product Owner on 2026-12-21: slice 6 only, no Codex run.

### Changes

`TEST_METHODOLOGY.md` (the opening sentence, the *Stack independence* paragraph, two first bullets of §8.1) and one sentence each in `rdd-implement` and `rdd-fix`, identical in both Skill folders. The text was copied from plan 11.1. `AGENTS.md`, the RDD Core, the other Skills, project initialization and the Toolkit's behavior did not change.

### Read-through: each recorded stop (AC-025)

| Recorded stop or case | What stopped the agent | Deciding text now |
|---|---|---|
| 2026-12-16, `2.2.0`: `$rdd-implement` refused, twice, in fresh sessions | No reporting mechanism, and `rdd-implement` requires every execution to update the report | §8.1 *Before a mechanism exists*: "likewise no reason to stop, ask or widen"; the added `rdd-implement` sentence |
| 2026-12-16, `2.2.0`: Tasks blocked until Plan added a TypeScript check and a reporting adapter | Typecheck as a required layer; no mechanism | *Stack independence*: a typecheck the stack lacks "is not required: its absence blocks no stage"; §8.1 as above |
| 2026-12-21, `3.0.0` first candidate: Plan asked whether to build a mechanism, and named the missing test documentation | A Story adding the first test; no mechanism; no `tests/README.md` | §8.1 *Applicability* (before the first test) and *Before a mechanism exists* (after it), which names `tests/README.md` |
| Not observed: a project with tests and no mechanism (adoption) | Same requirement | §8.1 *Before a mechanism exists* |
| Not observed: a Bug Fix in such a project | `rdd-fix` requires recording through the mechanism | The added `rdd-fix` sentence; §8.1 |

### Read-through: remaining mentions (AC-026 to AC-028)

- **Reporting mechanism and `tests/README.md`** (`AGENTS.md` §7, RDD Core Stage 2, §6, §8.1, §8.3, `rdd-plan`, `rdd-implement` including Full Tests, `rdd-fix`, `rdd-reconcile-fix`): covered by "Until then, this record satisfies every rule or Skill that names" them. `AGENTS.md` §7 also asks to keep *generated* status current "when required"; without a mechanism nothing is generated, and §8.1 limits that requirement.
- **Typecheck and other tools** (§1 table, slice static checks, Ring 0, `rdd-implement`, `rdd-tasks`): covered by *Stack independence*; the Skills run the checks a breakdown assigns.
- **Duty to test:** the §1 behavioral coverage rule is unchanged, and the new paragraph states that it stands.
- No new text names an agent, a language or a tool of this repository. Initialization and the constitution are unchanged.

### One limitation found

§4 has a resumed Direct Fix read earlier failed attempts "from the recorded test results". Without a mechanism, a Direct Fix records them in its report, which may not survive a session that is interrupted before reporting. The approved text does not close this.

### Verification

| Check | Result |
|---|---|
| Changed text against plan 11.1 | Inserted from the plan text itself |
| `diff -r .claude/skills .agents/skills` | Identical |
| `tools/methodology`: `record-contracts record-format rename-skill migration-skill`, development copy | 74 passed, 0 failed, at `300df7e` dirty:`8a220facedaf` |
| Second candidate: build, package `verify`, `verify --development-copy --include-templates` | Passed; only the two templates differ |

Commands took under 1 minute. No test was added. No Codex run.

### Second candidate

`~/rdd-codex-verify/v2.4-004/candidate-2/`, package in `package-2/`. The first candidate is kept unchanged.

| Item | Value |
|---|---|
| Methodology resource set `3.0.0` (18 resources, 9 changed) | `c26652e5cad6614168e1df528db844c7bc7551bd979e062ff5cd3d15cbe4651e` |
| Structure rule set `3.0.0` (content of `2.4.0`; same identity as in 3.1) | `e523d4688612fcdce93a1ab9f21a5125d654960dd20cc822bf70234e1eedb888` |
| Package `rdd-toolkit-2.2.0.tgz` | SHA-256 `374b5e65ff9c7740541877e0156db126bb1f760ebba2a6fad754bca52d527111`, 276 files |

**Evidence limit for `Q-028`:** the read-through shows what the text says. No agent has run on this candidate.

**For Reconcile:** the RDD Core says an iteration's Sandbox is `Completed` and has no wording for a skip ([sandbox notes](./02b-sandbox-notes.md)); not changed in this Story.

### `Q-028` settlement and freeze approval (Product Owner, 2026-12-21)

`Q-028` is `Resolved` by settlement of the correction. **Limitation:** the corrected methodology has not been reverified through another real-agent experiment, and none is required. The Direct Fix interruption observation above stays recorded and out of scope. Freeze of `3.0.0` approved with the two identities of the second candidate.

## Slice 4 — Methodology `3.0.0` distributed by the Toolkit

### Changes

The 15 files of the version step were copied from the second candidate; `packages/` was then identical to it, and `verify --development-copy --include-templates` reported only the two templates. Pinned expectations were changed line by line. Tests that used `3.0.0` as an unknown or later version now use `3.0.1` or `3.1.0`; `3.0.0` gained its selection check, permanent anchor and structure rule identity. `.rdd/manifest.json` stays at `2.4.0` (P-4). Earlier ledger entries are identical to `300df7e`; `contracts.ts`, `rule-sets.ts` and the ledger only gained lines.

### One stale expectation from before the Story

`claude-code-baseline` failed once: `rdd init` also creates `knowledge/fundamental/.gitkeep`, which the baseline did not list. The Toolkit change is `494e9d7` (maintenance, `Q-030`), which did not update the baseline; its last passing record is from before that commit. Classified as an out-of-date test of an approved behavior change. The one entry was added and the file rerun: 14 passed. One failed attempt; no second.

### Verification

| Check | Result |
|---|---|
| `npm run typecheck`, `npm run lint`, `npm run build` | Passed |
| `packages/methodology` `records` | 7 passed |
| `packages/core` `initial-version records-project validation-records` | 176 passed |
| `packages/agents` `claude-code-baseline` | 14 passed after the correction above |
| `tools/methodology` `accepted-version accepted-structure-rules record-contracts distributed-copy` | 24 passed, 7 not executed (development-copy cases of `record-contracts`, run in slice 6 with the development copy) |
| `apps/studio` `records-delivery commands- context-scenarios` | 135 passed |
| `tools/distribution` `methodology-content test/matrix.test migration-contract migration-boundary` | 83 passed |
| `apps/cli` `update-scenarios update-process init-initial-version completion-scenarios migration-update-scenarios` | 65 passed |

All at `300df7e`, working tree dirty. Time: under 5 minutes.

## Slice 5 — Public Documentation

New rules are written as development state (`3.0.0`); the pages still describe `2.2.0`. No heading identifier was removed or renamed; three were added on `guides/testing` (`full-tests`, `test-classes`, and four glossary rows link to them or to existing sections). The `onion` identifier is kept under the heading "Before a commit: the Commit Gate". No source digest was refreshed (`Q-054` stays `Open`).

**Pages changed:** `guides/testing`, `guides/versions`, `story-lifecycle/plan`, `tasks`, `implement`, `reconcile`, `sandbox`, `reference/glossary`, `platforms`, `project-structure`, `skills`, `concepts/roles`, `concepts/versions`, `concepts/issues-and-blockers`, `studio/terminals`, `studio/visual-world` (the last five for version statements and the commit verification's name).

**Read, unchanged (nothing contradicted):** `story-lifecycle`, `guides/review-and-approve`, `guides/fix-a-bug`, `reference/records`, `getting-started/first-story`.

**Verification:** `npm test -- --workspace public-documentation`, 117 passed, twice (the second after the last version-statement edits). `tools/presentation impact` lists 40 pages with changed or missing sources; 34 declare a source this Story changed. The difference from "pages edited" is expected: a changed source digest asks for re-verification, and this Story updates the statements it makes false without refreshing digests (FR-030). Under 1 minute.

## Full Tests

`npm test -- --ordinary`, once, at `300df7e` with a dirty working tree (`90810682d71e`); the 32 listed complex infrastructure files excluded. 735 s. 7,231 executed: **7,230 passed, 1 failed**; 77 not executed (skipped, todo or filtered out).

**Failure:** `tests/browser` `sizes.test.ts`, "`./snapshot` is within 10 % of its recorded size": script 42,914 bytes, limit 42,055 (recorded 38,231, on 2026-12-17). One failed attempt; not rerun.

**Classification (diagnostic build, no repository file changed):** the Story causes it. The library bundles every record contract set. Without the `3.0.0` set the script is 41,353 bytes (8.2 % above the record, inside the limit); the set adds 1,561 bytes, 23 bytes compressed, because it repeats the `2.4.0` set. No duplicated module was found by the check's intent: the growth is one frozen set per methodology version. **Waiting for the Product Owner's disposition.** Implement is not `Completed`.

**FR-031 items (AC-021):** `migration-skill` ran in slices 1 and 6 and in Full Tests; `real-content` and the Documentation validator ran in slice 5 and Full Tests; `v2-012-statement` ran in slice 2 and in Full Tests. Each of the three changed tests of `300df7e` and the validator passed in a recorded run.

### Disposition of the size failure

The Product Owner approved, quoted: "I approve updating the recorded size of the ./snapshot presentation library to 42,914 bytes (12,531 compressed). The reported growth is an expected consequence of adding methodology 3.0.0. Rerun only the affected size test file. Do not repeat Full Tests. Do not introduce definition deduplication or register a follow-up Issue for this optimization." (2026-12-21.)

`tests/browser/baselines/sizes.json` was updated for `snapshot` script raw and gzip, with a provenance note; only `sizes.test.ts` reads it. `npm test -- --workspace tests/browser -- test/sizes.test`: **16 passed**, 0 failed, at `300df7e`, dirty `b572cd9a8263`. Full Tests was not repeated: its record above (7,230 passed, 1 failed) stands as run, and the one failure is settled by this rerun. No definitions were deduplicated and no Issue was registered. Implement is `Completed`.

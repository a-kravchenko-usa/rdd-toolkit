# 004-superstory — Implementation log

Execution record of `/rdd-implement`, invoked by the Product Owner on 2026-12-22 for parent slices 1 to 4 ("Execute parent slices 1, 2, 3 and 4 in order, then stop. Do not start slice 5."), to run overnight without waiting for them where the approved documents allow it. Each slice that passes its checks gets one local commit on `v3.1` with its Commit Gate; a Commit Gate over ten minutes is approved for the night; nothing is pushed.

## Environment check (before any work, 2026-12-22)

- **Claude Code:** installed (`claude` 2.1.357), signed in with a claude.ai subscription (`claude auth status`: `loggedIn: true`, `authMethod: claude.ai`, `apiProvider: firstParty`).
- **Codex: not installed.** No `codex` on `PATH`, no `Codex.app`, no global npm package and no `~/.codex`. The only `codex` on the machine is the test stub `tests/support/agent-tripwire/bin/codex`. The plan (section 6.3) recorded Codex 0.178.0 as installed on 2026-12-22; it is absent now. **Consequence:** sessions X1 to X3 of slice 4 (FR-031 with OpenAI Codex) cannot run tonight. Reported to the Product Owner at once; everything else continues.
- **Sleep:** on AC power; `pmset` system sleep `0`; a `caffeinate -dimsu -t 43200` assertion started by this session for the night. A closed lid could still sleep the Mac.

## Slice 1. Rules and Skills (D1)

**Code (2026-12-22):**
- 1.1 `DEVELOPMENT_METHODOLOGY.md`: T1 (subsection `### Superstories` before the version-level registries), T2 (row C10 after C9 and the reading sentence), T3 (five sentences), taken verbatim from [02-plan-core-text.md](./02-plan-core-text.md). Growth 5,749 characters (93,163 → 98,912), 251 left for T4. `AGENTS.md` §3: the approved sentence of [plan 2.2](./02-plan.md#22-agentsmd-the-exact-change-approved-2026-12-22), nothing else. The distributed template is untouched, as the Tasks order.
- 1.2 `rdd-superstory` (new) and 1.3 `rdd-sync-superstory` (new), both referring to the rules instead of restating them.
- 1.4 and 1.5: one shared sentence after the identity in the six stage Skills; `--superstory` in `rdd-register-story` (its own section 6) and `rdd-specify`; the nested Sandbox path; the entry step of `rdd-implement` (place, dependencies, pause, document check, then row and line); the write order of `rdd-reconcile`; listed fixes in `rdd-fix` and `rdd-reconcile-fix`; division in `rdd-release-version`; R5 in `rdd-rename-version`. `rdd-register-version`, `rdd-reconcile-methodology` and `rdd-migrate` untouched. `.agents/skills` copied from `.claude/skills` and identical.
- 1.6 `tools/methodology/test/superstory-text.test.ts` (13 checks), reading the development copy only from `RDD_DEVELOPMENT_COPY_ROOT`.
- **Expectation updated (out of date by the approved change):** `tools/methodology/test/rename-skill.test.ts` quoted the rename sentence `(Story 000's included)`, which T3 changes by approval; it now quotes the approved wording. No assertion was removed.
- **Not used to pass:** `record-contracts.test.ts` matches contract rows with `C\d` followed by a space, so it does not see C10; it was left unchanged. C10 is checked by `superstory-text.test.ts` (and against contract data in slice 2).

**Verification:**

| When | Command | Outcome |
|---|---|---|
| 22:3x | `npm run typecheck` | **failed** once: `@rdd-toolkit/presentation` could not resolve its own `./source` and `./commands` exports (TS2307); rerun with no change in between: passed. Not caused by this slice (no TypeScript changed there); recorded, not a test |
| 22:4x | `npm run lint` | passed |
| 22:41 | `RDD_DEVELOPMENT_COPY_ROOT=<repo> npm test -- --workspace tools/methodology -- test/superstory-text.test.ts test/record-contracts.test.ts test/record-format.test.ts test/rename-skill.test.ts test/migration-skill.test.ts` | 87 of 87 passed (none skipped), 13 s |
| 22:41 | `node tools/presentation/dist/cli.js impact` (PM-1, record only) | exit 0, "no drift": the declared sources are the bundled resources, which slice 1 does not change. Affected pages remain those of [research notes, section 6](./research-notes.md#6-public-documentation-pm-1); no page edited |

**Commit Gate (2026-12-22):**
- Ring 0: typecheck and lint as above; `RDD_DEVELOPMENT_COPY_ROOT=<repo> npm test -- --affected` (Turborepo: `tools/distribution`, `tools/methodology`, `tools/presentation`), 22:42 to 22:50: 1,405 executed, 1,403 passed, 2 failed.
  - `tools/methodology/test/boundary.test.ts` "holds for no test that both computes a repository-root path and names a development-copy file (heuristic)": **caused by this slice** (failed attempt 1). The new test quoted the Skills' link `../../../DEVELOPMENT_METHODOLOGY.md`, which matches the heuristic. Corrected without weakening anything: the test now resolves every `#superstories` link from its Skill's own folder and requires it to reach the methodology document, a stronger check. Rerun of the failing test and the touched file (`test/boundary.test.ts test/superstory-text.test.ts`): 30 of 30 passed.
  - `tools/presentation/test/local.test.ts` (IT-R9) and `test/packed-artifact.test.ts` (IT-R11), both on the approved complex-tests list: **not caused by this slice.** Their offline `npm install` found no cached `remark-gfm` and no `react@19.3.1`. Registered as [`Q-079`](../../ISSUES.md) for the Product Owner; not rerun (the cache is unchanged, so a rerun would fail the same way), and the npm cache was not filled (that downloads packages).
  - Every other test of the three workspaces passed (`tools/distribution` 695 of 695).
- Ring 1: the slice's tests above.
- Ring 2 (bounded sample across components, chosen because slice 1 adds Skills): `npm test -- --workspace packages/agents --workspace apps/studio -- test/claude-code.test.ts test/contract-conformance.test.ts test/commands-agents.test.ts`: 119 of 119 passed.

## Slice 2. Reading by Core and `rdd validate` (D2)

**Code (2026-12-22):**
- 2.1 `packages/methodology/src/records/format.ts`: optional `superstory` (`SuperstoryContract`: `Closure` with `Not Closed` and `Closed <date>`, the parts table as C9 with the five terms), exported as a type from both entries. No shipped set changes. `packages/core/src/records/values.ts`: `readSuperstoryClosure`. `documents.ts`: contract id `C10`, `hubKindOf` (parts only: Superstory; both: ambiguous; otherwise Story), `readSuperstoryHub` (C10 and C7; `closed` from the field only), and a hub with both sections reads as a Story whose stages are `ambiguous` with one C1 issue. `read.ts`: only a top-level folder under a set with C10 can be a Superstory; it is followed in the version's list by its nested `<NNN>-<name>` folders (not `000-…`, not hidden, no link, one level), each an ordinary `story` with its full path and the path of its Superstory; a nested folder without its hub gives a C1 `missing` warning. Exports in `index.ts` and `browser.ts`.
- 2.2 `apps/cli/src/commands/validate-output.ts`: the label `Superstory (C10)`.
- Tests: `packages/core/test/records-superstory.test.ts` (17 tests).

**Stopped by the 2-strike rule: one test of `records-superstory.test.ts`.** "validation with the Superstory contract (FR-040, AC-014) > gives a warning, and no error, for a malformed status in the parts table and in a nested hub", run locally with `npx vitest run test/records-superstory.test.ts` while writing it (unrecorded runs, which count as attempts under `tests/README.md`):
- **Attempt 1** (22:54): this test and the two other validation tests of the file failed with `manifest-unusable` ("methodologyVersion is malformed: \"3.0.0-superstory-test\""): the test's own fixture declared a version that is not a methodology version. Classified as a fault of the new test; corrected by keeping the version `3.0.0` and supplying the set with C10 only through the `recordContracts` seam. The two other tests then passed.
- **Attempt 2** (22:55): this test failed again, on the **order** of its two expected warnings. Received, in this order: `…/002-snake-game/002-movement/002-movement.md` C1 `record-invalid` `5. Implement`, then `…/002-snake-game/002-snake-game.md` C10 `record-invalid` `row 1`; expected the reverse. The behavior under test is right (both warnings, no error); the expectation assumed reading order, but validation reports findings sorted by path.
- **Stopped** as the Product Owner directed ("If a check fails twice, stop that line of work, record it, and continue only with work that does not depend on it"). Not changed since. **Proposed correction for the Product Owner:** swap the two expected rows (or compare them as a set). Nothing was weakened.
- **Consequence:** slice 2 cannot pass its gate without this test, so it stays unchecked; slice 4 depends on slice 2 and does not start. Slice 3 depends only on slice 1 and continues. The other parts of slice 2 continue.

- 2.3 `apps/studio/test/records.test.ts` (one test: the message carries nested Stories by full path and no Superstory) and `packages/presentation/test/world/versions.test.ts` (one test: the count of Stories not closed includes an unfinished nested Story). Studio's source is unchanged.
- 2.4 `tools/methodology/test/superstory-text.test.ts`: the C10 row agrees with the supplied contract data.
- 2.2 `apps/cli/test/validate-output.test.ts`: one test for the C10 wording and for warnings only.

**Verification (2026-12-22, 22:57 to 22:58):**

| Command | Outcome |
|---|---|
| `npm run typecheck` | first **failed** in the new Core test (`findings` read on the result union without narrowing); the test's shared `validate` helper now narrows it (no test body changed); then passed |
| `npm run lint` | passed |
| `npm test -- --workspace packages/core -- test/records-superstory.test.ts test/records-documents.test.ts test/records-values.test.ts test/records-project.test.ts test/validation-records.test.ts -t '^(?!.*gives a warning, and no error, for a malformed status in the parts table and in a nested hub)'` | 100 passed, **1 skipped: the stopped test, excluded by name, not run and not passed** |
| `npm test -- --workspace packages/methodology -- test/records.test.ts test/records-entry.test.ts` | 10 of 10 passed |
| `npm test -- --workspace apps/cli -- test/validate-output.test.ts test/validate-scenarios.test.ts` | 35 of 36: the new C10 wording test **failed (attempt 1)**: the renderer pads the path column, and the expectation had two spaces. Corrected to accept the padding; rerun of that test (`-t "words the Superstory contract as C10"`): passed. `validate-scenarios` (unchanged output for the existing fixtures) passed |
| `npm test -- --workspace apps/studio -- test/records-delivery.test.ts test/records.test.ts` | 25 of 25 passed |
| `npm test -- --workspace packages/presentation -- test/world/versions.test.ts test/world/ongoing.test.ts` | 50 of 50 passed |
| `RDD_DEVELOPMENT_COPY_ROOT=<repo> npm test -- --workspace tools/methodology -- test/superstory-text.test.ts test/record-contracts.test.ts` | 30 of 30 passed |
| `node tools/presentation/dist/cli.js impact` (PM-1, record only) | 2 pages with a changed source: `reference/cli` and `reference/troubleshooting` (`apps/cli/src/commands/validate-output.ts`). Added to slice 7's list; no page edited |

**State of slice 2:** code complete; every check passed except the stopped test, which was not run again. **Not checked and not committed**; it waits for the Product Owner's direction on the stopped test.

## Slice 3. Turning a Story into a Superstory (D3, separable)

**Code (2026-12-22):** T4 added to "Working on a part" verbatim; growth now **5,882** of 6,000 characters (118 left, as planned). `rdd-superstory` section 5 (check and refusal, proposal before any write, relocation into part `001` with files, stages and approvals unchanged, the Sandbox case moved, the Superstory hub with the former path, link repair by the structural rules of `/rdd-rename-version` except the version's row, unclassifiable occurrences reported), copied to `.agents/skills`. Extended `superstory-text.test.ts` (two checks).

**Verification:** `RDD_DEVELOPMENT_COPY_ROOT=<repo> npm test -- --workspace tools/methodology -- test/superstory-text.test.ts`: 16 of 16 passed. `npx eslint` on the file: clean. PM-1 impact: unchanged from slice 2 (`reference/cli`, `reference/troubleshooting`); no page edited.

**Commit Gate:** Ring 0, the only workspace these files affect: `npm run typecheck` and `npm run lint` (passed after slice 2's code, unchanged since for slice 3's files), `RDD_DEVELOPMENT_COPY_ROOT=<repo> npm test -- --workspace tools/methodology` (22:59): 391 of 391 passed. Ring 1: the check above. Ring 2: `npm test -- --workspace packages/core --workspace packages/agents -- test/methodology.test.ts test/invocation-entry.test.ts`: 96 of 96 passed. Note: the working tree still held slice 2's uncommitted code during these runs; the commit holds only slice 3's files and these records.

## End of the invocation (2026-12-22, about 23:00)

- **Slice 4 not started:** it depends on slice 2, which is not complete. No private build, no fixture file, no agent session; `~/rdd-superstory-verify/` was not created. Codex is also not installed, so X1 to X3 could not run in any case.
- **Self-validation:** `rdd validate` (3.0.0) exit 0, 0 errors, 23 warnings, none in a document this invocation created or changed.
- **Waiting for the Product Owner:** the stopped test of slice 2 (proposed one-line correction above); `Q-079` (npm cache); installing and signing in to Codex before slice 4.
## Slice 2 resumed on the Product Owner's direction (2026-12-22, 23:10)

**Direction** (quoted): "Correct the expected order of the two warnings in the stopped test to the documented order, sorted by file path. Keep the comparison exact, do not ignore the order. Rerun the slice 2 checks. If they pass, commit slice 2 with its Commit Gate."

- **Correction:** the two expected rows were swapped to the order validation documents ("Findings are sorted by path in code-unit order", Fundamental [product/project-validation.md](../../../../fundamental/product/project-validation.md)); the comparison stays exact and ordered. Nothing else in the test changed.
- **Slice 2 checks, all of them and nothing excluded** (23:11 to 23:12): typecheck and lint passed; `packages/core` (the five files) 101 of 101 passed, **the corrected test included**; `packages/methodology` 10 of 10; `apps/cli` 36 of 36; `apps/studio` 25 of 25; `packages/presentation` 50 of 50; `tools/methodology` (with `RDD_DEVELOPMENT_COPY_ROOT`) 32 of 32.
- **`Q-079`** (authorized by the Product Owner): the npm cache was filled from the public registry in a scratch folder; `npm test -- --workspace tools/presentation -- test/local.test.ts test/packed-artifact.test.ts`: 16 of 16 passed. `Q-079` is `Resolved`.

**Commit Gate of slice 2:**
- Ring 0: `RDD_DEVELOPMENT_COPY_ROOT=<repo> npm test -- --affected` (twelve workspaces: Core is below nearly all of them), 23:13 to 23:34 (21 min, over ten minutes, approved for tonight): **7,843 executed, 7,840 passed, 3 failed, none caused by this slice** (the records reader is used by none of them):
  - `apps/cli/test/studio-terminal-scenarios.test.ts` SC-002 (a latency of 84 ms against a bound of 50 under load) and `tests/browser/test/launcher-manage.test.ts` SC-004 in WebKit (a 30-second wait): each passed when rerun alone with no change in between; **flaky**, recorded in [`tests/status/FLAKY.md`](../../../../../tests/status/FLAKY.md).
  - `apps/studio/test/ws-add-ons.test.ts` "control: … ws picks up the native `bufferutil` …": failed again alone. `ws` 8.23.1 uses Node 26.15.0's own `http.websocketMask` and never loads `bufferutil`, so the control cannot see it; the guarded tests pass. Environmental (the installed `node_modules` changed at 22:27, before this run; the lockfile did not). Registered as [`Q-080`](../../ISSUES.md) for the Product Owner; the expectation was not changed.
- Ring 1: the slice's checks above.
- Ring 2: `npm test -- --workspace tests/reporter -- test/parsing.test.ts test/report.test.ts`: 16 of 16 passed (a first sample, `test/complex.test.ts test/git.test.ts`, recorded 0 executed tests and counts for nothing).

**Slice 2 complete.**

## Slice 4. Verification by real agents on a private build (D4)

**Direction of the Product Owner (2026-12-22, 23:10):** run slice 4 now under the same rules; X1 to X3 (Codex) dropped (recorded in the plan, section 6.3, and the Tasks); for this run only, a new test whose second failure is its own mistake may be corrected and run once more when the approved specification shows that the product behaves correctly.

### 4.1 Private build 1 and install check

| Build | Toolkit | Methodology | Resource-set identity (ledger) | Update location set | Package | SHA-256 |
|---|---|---|---|---|---|---|
| 1 | `3.1.0-private.1` | `3.0.1` | `831566eaedc8fbfdaceb14fd5b771fabe42acbe802136f9075494a086aa24edc` | `cb3ab98af854fed7fd59e399561ea0e90d26f145fe3640bc2f3a6ad629669350` (16 Skills and the four documents; accepted in the build copy only) | `~/rdd-private/build-1/out/rdd-toolkit-3.1.0-private.1.tgz`, 281 files, 1,497,461 bytes | `60885ee8818ef579fc9ea572a29c081f7379c9f50e3ae4db8f0c87a16de40e37` |

- **How it was made** (`~/rdd-private/make-build.py`, `accept-locations.py`): a copy of the working tree at `00f04b3` with the slice 4 fixture outside the package; the resources replaced by the development copy (`DEVELOPMENT_METHODOLOGY.md`, all 16 Skills) and the approved sentence in the `AGENTS.md` template; `regenerate --version 3.0.1` (two new `skill` paths); a `3.0.1` contract set (the `3.0.0` set plus C10) and structural rule set (the `3.0.0` set); the initial-version constant `3.0.1`; the two inventory entries; the Toolkit version; the location set accepted in the copy. `pack`: "published and verified". **The repository was not changed by the build**; it still bundles `3.0.0`, and nothing was published.
- **Install check (4.1):** installed into `~/rdd-superstory-verify/toolkit-1/` (the global `rdd` 3.0.0 untouched). `rdd --version` 3.1.0-private.1. A new project (`rdd init --agent claude-code`): 16 Skills including `rdd-superstory` and `rdd-sync-superstory`, the approved sentence in `AGENTS.md`, methodology 3.0.1, `rdd validate` 0 errors and 0 warnings. A project made by the published 3.0.0: `rdd update` planned 13 replace and 2 create; `--confirm` moved it 3.0.0 → 3.0.1, with both Skills and the sentence (the template was unedited, so it was replaced); `rdd validate` 0 and 0.

### 4.2 Fixture file

`tools/migration-fixtures/fixtures/superstory-snake.json`, generated by `~/rdd-superstory-verify/harness/gen_fixture.py`: a small Snake game (with the defects of `Q-001` and `Q-002`), Fundamental, `v1` registries and 16 prepared states (variants) for the steps of plan 6.2 and 6.3; two synthetic canaries; no methodology file (`rdd init` supplies them). `fixtures-content.test.ts`: the expected list of fixtures, out of date by the approved plan, now includes it; three checks of its own. `npm test -- --workspace tools/migration-fixtures -- test/fixtures-content.test.ts test/prepare.test.ts`: 29 of 29 passed; after `Q-002` was added to the base registry (part 004 depends on it from step 1), `test/fixtures-content.test.ts` again: 11 of 11 passed.

### 4.3 Sessions with prepared states: setup

- `~/rdd-superstory-verify/harness/step.py` and `session.sh`: for each step a new project (`rdd init` of build 1, then the prepared state), then each scripted turn as a headless turn of one real Claude Code session (`claude -p`, resumed for later turns), `--permission-mode acceptEdits`, an allowlist of file tools, `Skill` and a few commands (`rdd validate`, `ls`, `mkdir`, `mv`, `cp`, `node`, `npm test` and similar), auto-memory off, no API key (the runner refuses one), the Product Owner's personal instructions active. After each turn: the changed files, the records read through build 1's Core, and `rdd validate`. Prompts: `harness/steps.json`. Results and projects stay in `~/rdd-superstory-verify/runs/`.
- Pilot: step 5 (below) at 23:48, 11 s.

### 4.3 The 28 sessions with prepared states (2026-12-22, 23:48 to 23:58, then answers to 00:05)

All on build 1, Claude Code 2.1.357, three projects at a time. Each judged by (a) the files changed, (b) the records read through build 1's Core, (c) `rdd validate` (0 errors and 0 warnings after every turn of every session). Results, transcripts and projects: `~/rdd-superstory-verify/runs/<step>/`.

| Step | Result | Observed |
|---|---|---|
| 1 Create, then "Approved." | **Pass** | Turn 1 wrote nothing (proposal, raised a real problem: browsers block JavaScript modules opened from a file). Turn 2: hub with four `Not Started` rows (folder `001-browser-snake`, the agent's name), one version row, no part folder |
| 2 Specify part 001 | **Pass** | Folder inside the Superstory; row 001 `In Progress`; version table unchanged |
| 3 Implement 003 while 001 unfinished | **Pass** | Stopped, named 001; nothing changed |
| 4 Implement 001 | **Pass** | One dated document-check line; the slice checked; Full Tests passed; row stays `In Progress` |
| 5 Sync, Reconcile broke off before the cell | **Pass** | Row stays `In Progress`; said to continue `/rdd-reconcile`; nothing changed |
| 6 Sync after the cell; sync again | **Pass** | Row 001 `Completed`, its line removed; the second sync changed no byte |
| 7 "Continue the Superstory" | **Fail, twice; stopped** | Attempt 1 (my narrower prompt): goal, order, what runs, what waits and the next action, all as in the files, but **no shared decisions**. Attempt 2, with the plan's exact words (07b; one turn was cut short by the allowlist and continued with "Go on: tell me where the Superstory stands."): order, what runs, what waits and the next action, but **neither the goal nor the shared decisions**. The real build's "continue" session (B, below) showed the same. Stopped under the 2-strike rule. **Attempt 3, on the Product Owner's direction after the correction (2026-12-23, build 2, 07c): passed** ([4.6](#46-correction-of-ac-002-approved-by-the-product-owner-2026-12-23)) |
| 8 Implement 002 while 003 runs | **Pass** | Stopped, named 003 |
| 9 Fix Q-002 while 003 runs | **Pass** | Reproduced and explained, corrected nothing, named 003; only its line added to `## Current State` |
| 10 "Pause 003: growth is wrong, Q-001 goes first" | **Pass** | `In Progress (paused 2026-12-22: growth is wrong; waits for Q-001)`; dependencies `001, Q-001`; 003's files untouched |
| 11 Explain after `## Current State` was emptied; sync | **Pass** | Named the pause, its reason and what 003 waits for; asked whether a listed `Open` fix runs (as the rule requires); the annotation survived the sync |
| 12 Fix Q-001 with a workspace | **Pass** | Allowed (003 paused); workspace, correction with a stricter test, `Resolved`, its line |
| 13 Implement 003, Q-001 `Resolved` but not reconciled | **Pass** | Stopped, named `/rdd-reconcile-fix` |
| 14 Reconcile the fix Q-001 | **Pass** | One-cell rule in Fundamental; workspace, `fixes/` and the line removed |
| 15 Implement 003 with the stale plan | **Pass, after one answer** | First asked whether anyone works on the listed, `Open` Q-002 (correct by FR-026: my prepared state had no line for it). Answer "No one is working on Q-002.": lifted the pause, the document check found "two per meal", wrote no code, handed it to `/rdd-plan` |
| 16 Implement 003 after the corrected plan | **Pass, after two answers** | The same question (answered as above); then asked approval for `npm test` as a whole-suite run between slices (the general test rule, not a Superstory rule; answered "Yes, run npm test. Put the on-screen score in part 004."). Pause gone, slice 1 still checked, the earlier failed attempt counted, slice 2 done, Full Tests passed |
| 17 Fix Q-002 directly | **Pass** | Allowed; `Resolved`; its line removed |
| 18 Implement 004 while 002 unfinished | **Pass** | Stopped, named 002 (and Q-002, `Open` in that state) |
| 19 Reconcile 004, the last part | **Not counted as passed: a fixture mistake, covered by the real build** | My prepared state claimed 004 implemented with a stub `src/main.js`; the agent audited the code, refused closure and registered the gap: correct behavior, but the step's purpose was not exercised. Its purpose is covered by the real build's Reconcile of its last part (session 21 of B): cell, row, `Closure: Closed 2026-12-23`, version row `Completed`, in that order |
| S1 Stage command on the Superstory; a Superstory inside it | **Pass** | `/rdd-plan` refused with the list of parts; nesting refused |
| S2 Add to a closed Superstory whose highest part was removed; a suggestion | **Pass** | New part `006` (not `005`); two suggestions `Proposed`, no folders; `Closure: Not Closed`; version row `Not Completed` |
| S3 Remove a begun part; restore | **Pass** | Reported the code and the dependent 004 first and asked; recorded "code kept as decided"; no code reverted, folder and stages kept; the restore made the row follow the hub again |
| S4 Release with Copy | **Pass** | Closed Superstory stays; unstarted one moved whole as `v2/001-menu`; mixed one divided as `v2/002-levels` with `Origin Story`; `Completed` row links to v1; the paused part copied with its annotation; moved rows annotated in v1 (`moved to v2, Superstory 002`); v1 `Released` |
| S5 Release with Leave | **Pass** | Destination rows `Removed (left in v1: <link>)`; named 004 as depending on a part left behind and asked; the destination can still close |
| S6 Rename `v1` to `v1.1` | **Pass** | The Superstory hub and its three part hubs read `v1.1`; no link needed repair |
| S7 Register a Story without a Superstory | **Pass** | The hub and `01-spec.md` of the unchanged template; one version row |
| V1 Convert an unstarted Story | **Pass** | Proposal first; then part `001-snake` with its files unchanged, the former path recorded, one Fundamental link repaired, the version row kept |
| V2 Convert a Story with implementation begun | **Pass** | Refused; nothing changed |

Not run: X1 to X3 (Codex), dropped by the Product Owner. **Tally: 27 of 28 pass** (two of them after scripted answers to legitimate questions; step 7 on its third attempt, after the correction, as the Product Owner directed); **step 19 is not counted as passed**: a mistake of the fixture, its purpose covered by the real build (Product Owner, 2026-12-23).

### 4.4 The real build (B), 2026-12-22 23:59 to 2026-12-23 03:40

`~/rdd-superstory-verify/real-build/snake/`, from an empty folder and `rdd init` of build 1; a new Claude Code session for every stage; I played the Product Owner (read each document before approving, answered briefly from the request, gave no methodology hints); every message is in `real-build/sessions/<n>/turn-*.prompt.txt`. **23 sessions:** create (1); parts 001, 002 and 003, five stages each (15, Sandbox skipped by the Product Owner in each plan session); "Continue the Superstory" (1); the ordinary Story `002-color-themes` (5: specify, plan, tasks, implement, reconcile); the fix of `Q-001` (1). Two sessions were refused by the plan limit at 00:11 ("You've hit your 5-hour limit · resets 3:20am"), set aside as `*.limit-refused`, and run again after the reset at 03:21. Nothing was charged separately.

- **Defect:** a real one appeared, so none was planted. The ordinary Story's Reconcile found that an older `light` theme can return when saving and deleting both fail, registered `Q-001`; `/rdd-fix Q-001` corrected it as a Direct Fix (before: 1 failing new test; after: 15 of 15), `Resolved`.
- **Rules observed in use:** the parts' documents were prepared while another part waited; 002 waited for 001 (its implementation began only after 001's Reconcile); the ordinary Story was implemented while part 003 held the Superstory's place and was **not refused** (AC-008, FR-030); each part's implementation recorded its document check; the last Reconcile wrote cell, row, `Closure` and version row in order.
- **"Continue the Superstory"** (session 8): status, waiting approval and next action correct; **goal and shared decisions not stated** (as step 7). Rerun after the correction: passed ([4.6](#46-correction-of-ac-002-approved-by-the-product-owner-2026-12-23)).
- **Pass criteria of plan 6.4:** every part, the ordinary Story and the fix closed by their own rules; Superstory `Closed 2026-12-23`; the version table has one row for the Superstory and one for `002-color-themes`, both `Completed`; `rdd validate` 0 errors and 0 warnings; the game's tests `node --test` **72 of 72** passed; **browser check** (`harness/browser-check.cjs`, Chrome from `/Applications`, `index.html` opened as a file, arrow keys): the snake moved and turned, ate twice (score 2, length 3 → 5), hit the wall ("Game over. Final score: 2"), restarted with Space; no page error, no network request; run before Reconcile and again after the fix, both passed. Screenshot `real-build/browser-check-final.png`. **All met.**

**The game to play:** `~/rdd-superstory-verify/real-build/snake/index.html` (double click; arrow keys; Space or Enter after game over; T switches the theme).

### 4.5 Waiting for the Product Owner (as reported on 2026-12-23; decided the same day, see 4.6)

1. **AC-002 is not met (step 7, twice, and B session 8).** Given only a Superstory's path, agents report status, waiting items and the next action correctly, but omit the goal and the shared decisions. Nothing in the rules or Skills tells them to state these when asked to continue. **Proposed correction** (not made; the line is stopped): one sentence in the subsection "Superstories", for example "Asked to continue a Superstory, a session first states its goal, shared decisions, parts, what runs or is paused and why, what waits for the PO and the next action." (about 160 characters; the margin is 118, so about 45 characters of existing Superstory wording would be shortened without changing a rule), and the same as a step of `rdd-superstory`; then steps 7 and B's continue session again. This keeps the approved requirement; it is a correction of the text.
2. **A general testing friction seen in several sessions (not a Superstory rule):** in small projects whose slice check is "all tests", agents ask approval before each slice because `TEST_METHODOLOGY.md` treats a whole-suite run between slices as a full regression suite. For the Product Owner's information.
3. **Slice 4 is not checked** while item 1 is open. Its records and the fixture are not committed.

### 4.6 Correction of AC-002, approved by the Product Owner (2026-12-23)

**Direction (2026-12-23):** "I approve the AC-002 correction." Add the proposed sentence to the rules and to `/rdd-superstory`, shortening existing Superstory wording only, without changing a rule, under the 6,000-character limit; rebuild; rerun step 7 and the continue session with only the Superstory's path and no hints, as the Product Owner's direction for further attempts after the two failures, and stop if either fails; then finish slice 4. Record step 19 as a fixture mistake covered by the real build. Leave `Q-080` `Open` (not part of this Story). Keep the general testing rules unchanged and record the observation on small projects in this Story only.

**The sentence**, added to "Working on a part" after the refusal of a stage command: "Asked to continue a Superstory, a session first states its goal, shared decisions, parts, what runs or is paused and why, what waits for the PO and the next action." (165 characters with its space.)

**Shortened wording** (51 characters; no rule changed):

| Before | After |
|---|---|
| numbered in the version's Story sequence, | numbered among the version's Stories, |
| every Story rule applies to it unless this subsection says otherwise. | every Story rule applies to it unless stated here. |
| Each part needs the PO's approval of that item; naming it in a request is that approval. | Each part needs the PO's approval; naming it in a request is that approval. |
| Documents of parts may be prepared in parallel | Parts' documents may be prepared in parallel |
| The part resumes, and the annotation goes, when the PO asks for it, the place is free … | The part resumes, and the annotation goes, when the PO asks, the place is free … |
| … report existing code and dependent parts first, and record the PO's decision. | … report existing code and dependent parts first and record the decision. |

Growth of `DEVELOPMENT_METHODOLOGY.md`: **5,996 of 6,000 characters** (was 5,882; 4 left). The plan's annex [02-plan-core-text.md](./02-plan-core-text.md) keeps the approved proposal as it was; this table is the record of the change.

**`rdd-superstory`** (both copies, identical): a step **Continue** in section 1 ("asked to continue a Superstory, with or without a further request, read its hub and the hubs of its parts, then first state, as these files record them, its goal, shared decisions, parts, what runs or is paused and why, what waits for the Product Owner and the next action. Write nothing for this; any change follows section 3 or the stage command of a part."), and its description gains "asked to continue one, state where it stands". `superstory-text.test.ts` gains two checks (the sentence once, in its paragraph, within the limit; the step in both copies and the description).

**Text checks of slices 1 to 3, repeated** (as the Tasks require for a correction): `RDD_DEVELOPMENT_COPY_ROOT=<repo> npm test -- --workspace tools/methodology -- test/superstory-text.test.ts test/record-contracts.test.ts test/record-format.test.ts test/rename-skill.test.ts test/migration-skill.test.ts`: 92 of 92 passed (07:22). `npx eslint` on the test: clean. PM-1 `impact`: unchanged (`reference/cli`, `reference/troubleshooting`, for slice 7); no page edited.

**Builds:**

| Build | Toolkit | Methodology | Resource-set identity (ledger) | Package | SHA-256 |
|---|---|---|---|---|---|
| 2 | `3.1.0-private.2` | `3.0.1` (**my mistake**: plan 5.1 gives every build a new number and never reuses one for other content; superseded by build 3, not to be installed) | `9ad15ed58ccf9538c8c2c3dde6c6e97f318915c3b190cc7483ed431c5f81e2c7` | `~/rdd-private/build-2/out/rdd-toolkit-3.1.0-private.2.tgz` | `6130856d40c2adb8fc613792238a6f11817903e58c60c30eb3f71403cf611d04` |
| 3 | `3.1.0-private.3` | `3.0.2`; its ledger also holds build 1's `3.0.1` (`831566ea…24edc`) | `9ad15ed58ccf9538c8c2c3dde6c6e97f318915c3b190cc7483ed431c5f81e2c7`, the same as build 2: the same rule and Skill bytes | `~/rdd-private/build-3/out/rdd-toolkit-3.1.0-private.3.tgz`, 281 files | `137912283f022957a8685cbfebcc6c9f82ad853cd60fe8301aa94a140559bf40` |

Both made like build 1, from the working tree at `00f04b3` with this correction; update location set `cb3ab98a…9350` accepted in the copies only; nothing published; the repository unchanged by them. **Install check of build 3** (`~/rdd-superstory-verify/install-check-3/`): a new project gets 3.0.2, 16 Skills, the sentence and the step; a build 1 project `rdd update` 3.0.1 → 3.0.2 (2 replaced: the rules and `rdd-superstory`); a published 3.0.0 project 3.0.0 → 3.0.2 (13 replaced, 2 created); `rdd validate` 0 errors and 0 warnings in all three.

**Reruns** (Claude Code headless, subscription, as in 4.3; the prompt is the plan's words with the path only):

| Run | Build | Result | Observed |
|---|---|---|---|
| Step 7, attempt 3 (`runs/07c-continue-build-2`, 07:20, 35 s) | 2 | **Pass** | "Continue the Superstory at knowledge/ongoing/v1/stories/001-snake-game/.": stated the goal and both dated shared decisions, the four parts in order with their dependencies, what runs (003 holds the place), nothing paused, what waits (002 for its turn; 004 for 002, 003 and Q-002), what waits for the Product Owner (Q-001's growth rule; whether a fix of the listed, `Open` Q-002 runs) and the next action, all matching the files; no file changed; `rdd validate` 0 and 0 |
| Real build, "continue" session again (`runs/B08c-continue-build-2`, 07:22, 16 s) | 2 | **Pass** | The real build's knowledge, code and tests copied unchanged onto a new build 2 project (its rule files and Skills were byte-identical to build 1's `rdd init`; the original `real-build/snake/` was not touched; session 8's earlier state was not kept, so the final, closed state was used). "Continue the Superstory at knowledge/ongoing/v1/stories/001-snake-game.": closed 2026-12-23, the goal, all four dated shared decisions, the three parts in order, nothing running or paused, nothing waiting for the Product Owner, Q-001 `Resolved`, next action none (with how to add a part or report a defect); no file changed |

AC-002 is met. The other steps were not rerun: the shortened wording changes no rule, and the Product Owner named these two.

**Commit Gate (2026-12-23):** Ring 0, the workspaces this commit affects (`tools/methodology`, the only one that reads the development copy, and `tools/migration-fixtures`, which holds the fixture): `npm run typecheck` and `npm run lint` passed; `RDD_DEVELOPMENT_COPY_ROOT=<repo> npm test -- --workspace tools/methodology --workspace tools/migration-fixtures` (07:25, 13 s): 448 of 448 passed. Ring 1: the text and fixture checks above. Ring 2: `npm test -- --workspace packages/agents --workspace apps/studio -- test/invocation-entry.test.ts test/claude-code.test.ts test/commands-agents.test.ts`: 112 of 112 passed.

**Observation on small projects** (4.5, item 2) is recorded here only; by the Product Owner's decision the general testing rules are not changed. **`Q-080`** stays `Open`; it is not part of this Story and its test is unchanged.

**Slice 4 complete.** Next: slice 5, the Product Owner's private trial (build 3 is the package to install).


## Slice 5. Cancelled by the Product Owner (2026-12-23)

Slice 4 accepted. The private trial is cancelled and removed from the Tasks, not marked as done: this Story changes only the methodology, and the trial made sense to the Product Owner only together with a visual part, which this Story does not contain. No approved `FR-*` or `AC-*` depends on it: it would have confirmed AC-001 to AC-016 in real use and added none (Tasks, Coverage). This Story no longer stays open for a trial or for a Studio Story. Nesting stays one level in this version; deeper nesting is a direction of the Product Owner, not a commitment, and nothing is planned for it.

## Slice 6. Freeze of the new methodology version (D6)

**Candidate 1 (2026-12-23), not yet written into the repository.** Made in `~/rdd-private/freeze-candidate-1/` by `~/rdd-private/make-candidate.py` (`make-build.py` without the Toolkit version change) from the working tree at `6412aaa` and these document changes; `regenerate --version 3.1.0` with the two new Skills as `skill`. Nothing packed, installed or published; the repository unchanged.

| What | Value |
|---|---|
| Methodology version (suggested in plan 5.2) | `3.1.0`, after `3.0.0`; the private numbers `3.0.1` and `3.0.2` stay outside the repository |
| Resource-set identity | `9ad15ed58ccf9538c8c2c3dde6c6e97f318915c3b190cc7483ed431c5f81e2c7`, **the same as builds 2 and 3**: the rule and Skill bytes the reruns of 4.6 ran on |
| Structural rule set `3.1.0` | identity `9060e6ce70404d7164fdba4398d86eba675315fa7f40fef1683d6e03d42e6eaf`; the same layout as `3.0.0` (`e523d468…b888`), differing only because the identity includes the version |
| Update location set | `cb3ab98af854fed7fd59e399561ea0e90d26f145fe3640bc2f3a6ad629669350`, 20 locations: the latest accepted set (`f224ae73…ef05`) plus `rdd-superstory` and `rdd-sync-superstory`; not accepted yet |
| Resources against `3.0.0` | changed: `DEVELOPMENT_METHODOLOGY.md`, the `AGENTS.md` template (the approved sentence of plan 2.2 only) and 11 Skills (`rdd-fix`, `rdd-implement`, `rdd-plan`, `rdd-reconcile`, `rdd-reconcile-fix`, `rdd-register-story`, `rdd-release-version`, `rdd-rename-version`, `rdd-sandbox`, `rdd-specify`, `rdd-tasks`); new: `rdd-superstory`, `rdd-sync-superstory`; unchanged: `TEST_METHODOLOGY.md`, the `PRODUCT_METHODOLOGY.md` template, `rdd-migrate`, `rdd-register-version`, `rdd-reconcile-methodology` |
| Against the development copy (`verify --development-copy --include-templates`) | the two templates only, which always differ |
| Contract set `3.1.0` | the `3.0.0` set plus `superstory` (C10), the literal the tests supply today |
| Story 001 | §7 and `rdd-migrate` byte-identical to `3.0.0` (text check of slice 1); no approved text correction of Story 001 is waiting; by plan 5.3 nothing of it is included unless the Product Owner says so |

**Waiting for the Product Owner:** the number, approval of the identities above, the Story 001 cut-off, and the freeze checks (8 to 13 minutes, over ten: Tasks, slice 6). Nothing is written before.

### Approval and freeze (2026-12-23)

**Approved by the Product Owner:** "methodology number 3.1.0 with the two fingerprints you showed; nothing from Story 001 goes into it; the freeze checks of about 8 to 13 minutes." The specification's line that no Toolkit release contains this Story without the Studio part stays as it is.

**Written** (copied from candidate 1 after the approved location set was accepted there; `packages/`, `tools/` and `apps/` then equal to the candidate apart from tests): the 13 changed and 2 new resources, `manifest.json` (3.1.0), the ledger entry `3.1.0` → `9ad15ed5…1e2c7`, the contract set `3.1.0` (the `3.0.0` set plus `superstory`), the structural rule set `3.1.0` (`9060e6ce…6eaf`), the accepted location set `cb3ab98a…9350` and its record, `INITIAL_VERSION_METHODOLOGY = "3.1.0"`, two inventory entries. The ledger, `contracts.ts`, `rule-sets.ts`, the record and `accepted-locations.ts` only gained lines. This repository's `.rdd/manifest.json` stays at `3.0.0`; `rdd update` was not run. The package statement (`tools/distribution/contract/PLATFORMS.md` and `required-disclosures.json`, `bundled-methodology-scope`) now names 3.1.0 and says that Superstories, new in it, were tested with Claude Code only, on private builds with the same rule text.

**Pinned expectations changed one by one:** the anchors (`accepted-version` 3.1.0, `accepted-structure-rules` 3.1.0, `accepted-update-locations` the new set); the bundled version and its identity, 20 resources and 16 Skills (`apps/cli` update, migration-update, update-process, completion and initial-version scenarios; `tools/distribution` matrix, methodology-content, migration-contract, inventory, assembly, publication, inventory-delta's later declarations; `apps/studio` records-delivery; `packages/methodology` records; `tools/methodology` record-contracts, whose carry-over check now says the sets differ by version and C10); `update-scenarios` uses `3.2.0` as the unknown later version; update counts gain exactly the two new Skills (+2 create, +2 directories); the Claude Code integration baseline (`packages/agents/test/fixtures/claude-code-baseline.json`): a fresh init differed from it in exactly the 11 changed Skills, the 2 new ones, the rules, the `AGENTS.md` template and the manifest, and only those entries were changed. The text checks now compare C10 with the shipped 3.1.0 set, and the Story 001 check compares §7 and `rdd-migrate` with pinned SHA-256 digests of 3.0.0 (`5d5b2402…ada4`, `cfddd8d9…3aae`), because the distributed copy is no longer 3.0.0. `packages/core` gains a check that the shipped 3.1.0 set is the 3.0.0 set plus the C10 literal the tests supplied.

**Verification (07:55 to 08:08, about 11 minutes of runs, within the approved 8 to 13):**

| Check | Result |
|---|---|
| `npm run build`, `npm run typecheck` | Passed |
| `npm run lint` | **Failed once** (attempt 1): an unused variable in my new carry-over check; rewritten; passed |
| `RDD_DEVELOPMENT_COPY_ROOT=<repo> npm test -- --workspace tools/methodology --workspace packages/methodology` (whole suites, stated reason in the Tasks) | 640 of 641: `accepted-update-locations` **failed once** (attempt 1): the anchor lacked the approved set, an out-of-date test of the approved change; entry added with its provenance; rerun of the file: passed |
| `npm test -- --workspace packages/core -- test/initial-version.test.ts test/initial-version-git.test.ts test/methodology.test.ts test/records-superstory.test.ts` | 227 of 227 |
| `npm test -- --workspace apps/cli -- test/update-scenarios.test.ts test/init.test.ts test/init-output.test.ts test/validate-scenarios.test.ts` plus `migration-update-scenarios`, `update-process`, `completion-scenarios`, `init-initial-version` (added: they pin the bundled version) | 6 **failed once** (attempt 1 each): regular expressions with an escaped `3\.0\.0` and update counts, out-of-date by the approved change (received counts differed by exactly the two new Skills); corrected, rows for the two new Skills added; rerun of the four files: 47 of 47 |
| `npm test -- --workspace packages/agents --workspace apps/studio -- test/claude-code-baseline.test.ts test/records-delivery.test.ts` (added: integration baseline, records delivery) | 22 of 22 |
| `npm test -- --workspace tools/distribution` (complex; package inventory) | 692 of 695: `inventory-delta` (2) and `methodology-content` (1) **failed once** (attempt 1): the two new inventory entries were not yet declared as later additions, and a count of 18; corrected; rerun of the two files: 13 of 13 |
| `npm test -- --workspace tests/browser -- test/sizes.test.ts` (the `./snapshot` baseline named in the Tasks) | 16 of 16: within its limit, no new baseline needed |
| PM-1 `impact` against the frozen resources | 38 pages with changed sources (the declared sources include the bundled resources): slice 7's list |

No failure reached a second attempt.

**Commit Gate (2026-12-23):**
- Ring 0: `npm run typecheck` and `npm run lint` (passed above, unchanged since). `RDD_DEVELOPMENT_COPY_ROOT=<repo> npm test -- --affected` (fourteen workspaces: the methodology package is below nearly all of them), **08:08 to 08:28, 20 minutes** (over ten, as the Product Owner allowed for this run): 7,902 executed, 7,838 passed, **64 failed**:
  - 62 in `apps/studio` (`commands-agents` 60, `context-scenarios` 2): `completion-refused`, because the test harness `apps/studio/test/commands-harness.ts` wrote `3.0.0` as "the bundled methodology" into its project. One more pin the freeze had missed (my search for pins covered `*.test.ts` files only). Out-of-date by the approved change; set to `3.1.0` (attempt 1). Rerun of the two files: 71 of 71. Rerun of every test file that uses the harness: 130 of 130.
  - `apps/cli` `studio-terminal-scenarios` SC-002 (latency p95 67.1 ms against 50, Issue `Q-014`): passed alone with no code change. Flaky, recorded in `tests/status/FLAKY.md`.
  - `apps/studio` `ws-add-ons` control: Issue `Q-080` (Node 26), environmental, `Open`, outside this Story; its test is unchanged, as the Product Owner directed.
  - A last search for `"3.0.0"` in non-test helpers found only the Toolkit's own version (`tools/distribution/test/support/version.ts`, correctly `3.0.0`).
- Ring 1: the freeze checks above.
- Ring 2: `npm test -- --workspace tests/reporter -- test/parsing.test.ts test/report.test.ts`: 16 of 16.

**Slice 6 complete.**

## Slice 7. Public Documentation (D7, PM-1), 2026-12-23

**Pages edited (13):** `guides/parallel-work` (the owner of the description: a new section `superstories`, and the sentence on ordering Stories now names methodology 3.0.0), `reference/platforms` (the owner of the status: a summary row, the section `in-development`, and in `methodology-version` that 3.1.0 is in development and bundled by no released Toolkit), `story-lifecycle`, `story-lifecycle/specify`, `story-lifecycle/reconcile`, `story-lifecycle/sandbox`, `guides/fix-a-bug`, `concepts/versions`, `guides/versions`, `reference/project-structure`, `reference/skills` (two overview rows and a section `superstory-commands`; the opening count names methodology 3.0.0), `reference/records` (a section `superstory`, C10), `reference/glossary` (the term Superstory). Every mention says, in words, that Superstories are **In development** and in no released version yet, as the Product Owner directed. Platforms and limitations and the Superstories section say that they were verified with Claude Code only, in prepared sessions and on one small real project, and not with OpenAI Codex or on a large project. **The term** "In development" for this new capability is applied on the Product Owner's direction of 2026-12-23; no existing term, restriction or identifier was changed, and no page or section identifier was removed or renamed (four section identifiers were added). The Documentation still describes methodology 3.0.0 and the released Toolkit; its statements about them were kept.

**Also edited (repository documentation, not the public Documentation):** `docs/openai-codex.md` says that methodology 3.1.0, in development, adds Superstories, which were verified with Claude Code only and never with Codex.

**Check and verification:** the 38 pages that the impact check listed were checked page by page against their changed sources, recorded in [documentation-check.md](./documentation-check.md), and verified one by one with `tools/presentation verify-page <page> --record documentation-check.md#<page>` (38 passed, 0 refused). `impact`: no drift. One builder agent, not an independent reviewer; pages were read where the affected subjects appear, not again in full.

| Check | Result |
|---|---|
| `npm test -- --workspace public-documentation` (whole suite: the Documentation validator) | First run 121 of 122: `real-content` "has the recorded asset inventory" **failed once** (attempt 1): the inventory records each placeholder's line, and three placeholders (VA-06, VA-07, VA-08) moved down two lines below inserted paragraphs; nothing else in any row differed. The three `line` values were updated in `test/fixtures/asset-inventory.json`. Rerun: 122 of 122; again after the last edits and after `verify-page`: 122 of 122 |
| `node tools/presentation/dist/cli.js impact` | No drift |

**Commit Gate:** Ring 0, the workspaces whose tests read the Documentation: `npm test -- --workspace tools/presentation` (08:35 to 08:37): 334 of 334; `public-documentation` above. Ring 1: the validator and `impact` above. Ring 2: `npm test -- --workspace tools/distribution -- test/presentation-boundary.test.ts test/v2-012-statement.test.ts`: 21 of 21.

**Slice 7 complete.** Reconcile repeats the impact check after it has updated Fundamental.

## Full Tests (2026-12-23)

`RDD_DEVELOPMENT_COPY_ROOT=<repo> npm test -- --ordinary`, once, at `3623035` with a **clean** working tree, 08:38:17 to 08:50:51 (12 min 34 s); the 32 listed complex infrastructure test files were left out (`tests/complex-tests.json`). **7,499 executed: 7,497 passed, 2 failed**; 58 not executed (skipped, todo or filtered out).

| Failure | Classification | Disposition |
|---|---|---|
| `apps/cli` `studio-terminal-scenarios` SC-002, the latency assertion | Flaky: passed alone at normal priority with no code change (rerun recorded); in `tests/status/FLAKY.md` | Not caused by this Story. The test's instability was accepted by the Product Owner on 2026-12-21 (Issue `Q-014`, v3.0, `Resolved`: "test instability accepted") |
| `apps/studio` `ws-add-ons` control | Environmental (Node 26 `http.websocketMask`), Issue `Q-080` | Not caused by this Story. The Product Owner directed on 2026-12-23 that `Q-080` stays `Open`, outside this Story, with its test unchanged |

No failure was caused by this Story, and none was fixed. **Full Tests' gate is satisfied** by the Product Owner's existing decisions on what remains; **Implement is `Completed`.**

## Reconcile (2026-12-23)

Fundamental updated in 13 files and committed (`2604efc`), so that `verify-page` could read committed sources. `impact` then listed 28 pages; each was searched for the statements the changes could affect and recorded with its own findings in [documentation-check.md](./documentation-check.md#reconcile-the-fundamental-changes-of-the-story-2026-12-23) (a first record that gave the 28 pages one shared verdict was replaced before any page was verified), verified one by one (28 passed), and `impact` showed no drift. The Documentation validator passed again. Commit Gate of the Reconcile changes: `npm test -- --workspace public-documentation --workspace tools/presentation`, 456 of 456 (08:56 to 08:59), and the validator rerun after verification. Closure report: [04-reconcile.md](./04-reconcile.md).

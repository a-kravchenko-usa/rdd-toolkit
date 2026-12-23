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


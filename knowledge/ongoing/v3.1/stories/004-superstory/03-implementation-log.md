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


# 004-report-a-defect-in-a-version — Implementation Log

Nothing is committed or pushed. All runs are recorded in [TEST-STATUS.md](../../../../../tests/status/TEST-STATUS.md).

## Slice 1: "Report a defect" stands in its version and names it (completed, 2026-12-25)

**Built** as planned: the target of `/rdd-fix`, `carriedVersion`, placement, the `fixes` button, the one sentence, the letter, the refusals, the terminal's header, `CONTRACTS.md` and the two public pages. `entryAction` became `entryActions(facts)`, reached through the city's configuration as `beside`.

**Verification**, base `bae4413` with uncommitted changes, about 2.5 minutes in total:

| Check | Outcome |
|---|---|
| `typecheck`, `lint` | passed |
| `packages/core` `targets` | 9 of 9 |
| `packages/agents` `rename-version-command invocation-entry` | 39 of 39 |
| `packages/presentation`, six files | first run 181 of 183; after the correction `world/ongoing` 62 of 62 |
| `apps/studio`, commands and `porthole` (15 files) | 278 of 278 |
| `public-documentation` `validate real-content` | first run 80 of 81; after the correction `real-content` 21 of 21 |
| `tests/browser` `version-actions world-contrast bc-01`, Chromium and WebKit | 31 of 31: SC-001, SC-003, SC-004; the layout baseline is unchanged |

**Three failures of the first run**, all out-of-date expectations (`TEST_METHODOLOGY.md` §6, class 2), one attempt each:

- `ongoing.test.ts`, twice: the action listed at the root, and a comparison of levels that sets aside actions placed by the recorded status, now two of them.
- `real-content.test.ts`: the asset inventory records the line of each placeholder, and `studio/terminals.md` became two lines longer.

**Show-Runners:** none configured. **PM-1:** both pages updated and validated; digests not refreshed, as directed. **Issues:** none registered.

## Slice 2: New Story names its version (completed, 2026-12-25)

**Built** as planned: `carriedVersion` also answers for `/rdd-specify` and `/rdd-superstory` at a `stories/` folder, which gives the letter its opening text and both refusals; the rest of `CONTRACTS.md` and of `studio/terminals`. The asset inventory is as it was before the Story again.

**A real bug found and corrected (attempt 1 of 2):** a letter that just opened began with "Describe the Story first", because only an empty text was exempt from that sentence. Slice 1's defect letter had the same fault, which no test showed. Now a text that holds only the carried path is treated like an empty one: the sentence comes when Send is pressed (`commands/carried.ts`, internal to the package). The existing test covers both letters now.

**Verification**, base `bae4413` with uncommitted changes, about 3 minutes in total:

| Check | Outcome |
|---|---|
| `typecheck`, `lint` | passed, again after the correction |
| `packages/core` `targets` | 9 of 9 |
| `packages/presentation` `commands/commands commands/superstory-letter contract-document` | 68 of 68 |
| `public-documentation` `validate real-content` | 81 of 81 |
| `apps/studio` `commands-dispatch commands-agents commands-initial-version page/commands` | first run 245 of 246 (the bug above) |
| `tests/browser` `version-actions superstory-start`, Chromium and WebKit | 10 of 10: SC-001 to SC-004 |
| **After the correction:** `apps/studio` `page/commands` | 148 of 148 |
| `packages/presentation` `commands/ contract-document entries guards` | 141 of 141. `commands/`, `entries` and `guards` were added, because the correction adds a module and changes a rule of every letter |
| `tests/browser` `version-actions superstory-start` | 10 of 10 |

**Show-Runners:** none configured. **PM-1:** `studio/terminals` updated and validated. **Issues:** none registered.

## Full Tests (2026-12-25)

- **Command:** `npm test -- --ordinary`. Duration 1,547 s (about 26 minutes).
- **Tested state:** `bae4413cc673` with uncommitted changes (`dirty:50154e703a4c`); nothing in the working tree was changed during the run. The 32 listed complex infrastructure test files were excluded.
- **Outcome:** 8,017 executed, 8,008 passed, 9 failed; 122 not executed (skipped, todo or filtered out).
- **Eight failures, out-of-date test input (attempt 1 of 2):** `apps/cli/test/studio-attachment-scenarios.test.ts` starts its agent terminal with a `/rdd-fix` that named no version, which the server now refuses as specified. The helper names `v1` now; no assertion changed. Rerun: 8 of 8.
- **One failure, flaky:** `tools/distribution/test/evidence.test.ts`, "records a gate with and without an artifact digest…", a 5 s timeout. Alone: passed. Entered in [FLAKY.md](../../../../../tests/status/FLAKY.md); the test is unchanged.
- **One more file with the same old input,** found by a wider search: `tools/distribution/test/installed-codex.test.ts`. It is a listed complex infrastructure test, so Full Tests leaves it out, but this Story affects it. Corrected in the same way and run: 7 of 7, from the installed package.
- **Selection miss:** the search in Plan and Slice 1 covered Studio and the packages, and not `apps/cli` and `tools`. Typecheck and lint of the two corrected files passed.
- After these corrections only the failing tests and the affected file ran again, not the whole set (`TEST_METHODOLOGY.md` §5). No product code changed after the run.

Implement is complete.

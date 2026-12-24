# 006-toolkit-changelog — Implementation log

Implement started on 2026-12-23 at `22a308c`. The working tree also held the uncommitted files of Stories 007 and 008 and Sandbox changes; they belong to other work and were not touched.

**Product Owner's direction with the invocation (2026-12-23):** Stories 005 and 001 are closed, so this Story may start; work through all four slices without waiting, then run Full Tests; no commit and no Reconcile. Two more changelog entries are approved:

- under New: "Step-by-step instructions for bringing an existing project into RDD with `/rdd-migrate`."
- under Fixed: "Studio: Escape now closes the actions board even when it is pressed at the moment the board appears."

The entries for Superstories and Story 005 stay as approved. Every entry is checked against what was delivered; the Product Owner is asked only if one is not true.

## Before slice 1: the plan against the code as Story 005 left it

Since the plan's `c428dc5`, `tools/`, `presentation-releases/`, `PRODUCT_METHODOLOGY.md` and `CHANGELOG.md` are unchanged except two files of the distribution contract and one of its tests (wording of the published statement). The packing, release and identity code is as the plan describes it. `public-documentation/sources.json` declares no file this Story changes. **Nothing goes back to the plan.**

## Slice 1: the changelog and the check

- **1.1** `tools/distribution/src/changelog.ts`, tests `test/changelog.test.ts` (UT-1).
- **1.2** `CHANGELOG.md` in the new form; guard `tools/presentation/test/changelog.test.ts` (GT-1); `CHANGELOG.md` added to the extra reads of `tools/presentation` and to the table of `tests/README.md`. The entries of [specification, section 13](./01-spec.md#13-approved-entries-for-v31) are word for word.
- **A choice within the plan:** the message "still has text under Unreleased" does not repeat a group heading that has entries below it, because the entries' own message covers it. An empty group heading is listed, as the specification's edge case requires.
- **GT-1** allows the closing sentence after the last group, which the approved `3.0.0` section has (plan 5.1).

### 1.3 Every entry checked against what was delivered (2026-12-23)

| Entry | Evidence | Result |
|---|---|---|
| Superstories, the two commands, `rdd update` | [Story 004 Reconcile](../004-superstory/04-reconcile.md): methodology 3.1.0, Skills `rdd-superstory` and `rdd-sync-superstory`, in no released Toolkit | True |
| `rdd validate` checks Superstory records | The same record: the label `Superstory (C10)` | True |
| Buildings with a flag, "PAUSED" banner | [Story 005 Reconcile](../005-superstory-in-studio/04-reconcile.md): FR-003 to FR-008, FR-033; `pausedBanner.tsx` | True |
| Both commands and a next Story from Studio | The same record: FR-021 to FR-028; `superstoryGuide.ts`, `composer.ts` | True |
| Instructions for `/rdd-migrate` | [Story 001 Reconcile](../001-existing-project-migration/04-reconcile.md); `public-documentation/content/getting-started/migration.md` | True |
| Fixed: Escape | The fault was in the released `3.0.0` (`StoryBoard.tsx` at `d91f3aa` attached its key listener after painting); the fix is `b9b2092` | True, and a fix of something published (BR-2) |

No question for the Product Owner.

### Verification of slice 1

| Check | Result |
|---|---|
| `npm run typecheck`, `npm run lint` | Passed |
| `npm test -- --workspace tools/distribution -- test/changelog.test.ts test/boundary.test.ts` | 48 of 48 passed, 2026-12-23 17:59, `22a308c` dirty |
| `npm test -- --workspace tools/presentation -- test/changelog.test.ts` | 12 of 12 passed, same state |
| Entries read against specification section 13 | Equal |

Show-Runners: none (no profile configured; no user interface). No product obligation is due at this slice.

## Slice 2: test build and publication build

**Code written (2.1 to 2.4):** `src/package-json.ts` (`BuildKind`), `identity.ts` (`buildKindOf`, `kind-mismatch`, `private: true` accepted), `assemble.ts`, `pack.ts` (`kind`, the changelog check before staging, the section as last output), `verify.ts`, `run.ts` (`pack --publication`, the kind in both commands, `consistency` refuses `test-build`, help texts), `index.ts`; `tests/README.md` (commands and the order before publication).

**Tests written or changed:** UT-2 (`identity.test.ts`), UT-3 (`verify.test.ts`), IT-1 (`pack.test.ts`), IT-2 (`publication.test.ts`, on a view of the repository with its own changelog and the prebuilt files), IT-3 (`assembly.test.ts`), IT-4 (`types.d.ts`, `global-setup.ts`, `installed.test.ts`, `safeguard.test.ts`, `scenarios.test.ts`: the shared fixture records its kind, a test build by default; SC-006 makes its copies as publication builds). Expectations changed as the plan names them: `private: true` is accepted, the shared package has the mark, and the static safeguard check passes for it.

### Verification so far

| Check | Result |
|---|---|
| `npm run typecheck`, `npm run lint` | First typecheck failed on one type error in the new test of `verify.test.ts` (possibly undefined); fixed; both passed |
| `npm test -- --workspace tools/distribution --` `identity verify assembly pack publication fixtures installed safeguard scenarios boundary changelog` | 219 of 220 passed, 1 failed, 2026-12-23 18:02, `22a308c` dirty, about 34 s |
| `npm test -- --workspace tools/distribution -- test/verify.test.ts` | 9 of 10 passed, the same test failed again |
| MV-1 (`pack`, then `safeguard-probe` on the file) | Not run |

### Stopped: the same test failed twice

Test: `verify.test.ts`, "consistency refuses a test build before it looks at any evidence, and goes on with a publication build". Trace, both times: `AssertionError: expected '' to contain 'consistency: '`, at its last assertion (the publication build's part).

- **Classification:** a fault of the new test, not of the product. The assertions that a test build is refused passed, and the publication build was not refused.
- **Attempt 1:** the test named an evidence folder that did not exist. The test now creates an empty folder. It failed the same way.
- **Root cause, from reading the code (not run):** `loadEvidence` (`src/evidence.ts`) reads `artifact.json` from the evidence folder. Without it the command ends as an operational error, on stderr, with nothing on stdout.
- **Proposed fix, not applied:** the test writes `artifact.json` with the file's SHA-256 into that folder; then only `test/verify.test.ts` is rerun.

No further attempt without the Product Owner's direction. Slice 3, slice 4 and Full Tests were not started.

### Product Owner's direction after the stop (2026-12-23)

"Yes. Fix the test, rerun only that file, and carry on through slices 2 to 4 and Full Tests." For the rest of this Story, "when a failure is clearly a mistake in a test you have just written and not in the product, you may correct it and rerun it up to two more times without asking me. Record it. For a failure in the product the normal limit stays." The changelog text stands, with no entry about the former Experimental status.

**Attempt 3, under this direction:** the test writes `artifact.json` with the file's SHA-256 into its evidence folder.

| Check | Result |
|---|---|
| Attempt 3: `npm test -- --workspace tools/distribution -- test/verify.test.ts` | 10 of 10 passed, 2026-12-23, `22a308c` dirty. With the run of 18:02 this covers all the slice's named tests; only the test file changed since |
| MV-1: `pack` into a scratch folder outside the repository, then `safeguard-probe` on that file | Test build published, sha256 `c354d032…a5c940`; safeguard passed (static check, inspection, probe inside an effective network block) |
| Also: the real `pack --publication` on the repository as it is | Refused with exit 1, naming the 7 entries under "Unreleased"; the output folder stayed empty |

Show-Runners: none. **Slice 2 is complete.**

## Slice 3: the changelog in presentation releases

**Code (3.1 to 3.5):** `tools/distribution` exports `./changelog` and `./dist/page.js` with type declarations; the release tool depends on it at run time (lockfile: the one line moved). `produce.ts` checks the changelog of the source revision with its other checks, returns the section and refuses to carry an archive whose changelog is missing or different; `cli.ts` prints the section last; `build.ts` adds the file to the Documentation archive and binds it to the source revision; `safety.ts` allows it; `presentation-releases/MANIFEST.md` section 4 describes it. The fixture repository has a finished changelog for every version the tests release.

**Tests:** UT-4 (`cli.test.ts`), UT-5 (`changelog.test.ts`), IT-5 and IT-6 (`produce.test.ts`), IT-7 and IT-8 (`local.test.ts`). IT-6 makes an archive without a changelog by taking the file out of a fixture release.

### Verification

| Check | Result |
|---|---|
| `npm run typecheck`, `npm run lint` | Passed |
| `npm test -- --workspace tools/presentation --` the ten named files | 6 files passed, 4 failed, 2026-12-23, `22a308c` dirty: `guards` (1 test), `presentation-build` (its setup, 57 tests skipped), `presentation-version` (its setup, 6 skipped), `presentation-release` (7 of 10) |
| Attempt 2 of `guards`, under the Product Owner's direction for faults of new tests: `guards` and `changelog` | 59 of 59 passed |
| `npm test -- --workspace tools/distribution -- test/boundary.test.ts test/inventory.test.ts test/presentation-boundary.test.ts` | 54 of 54 passed |
| After the change of `MANIFEST.md`: `manifest-activation` and `guards` | 66 of 66 passed |

**Failure 1, a fault of the new test:** `changelog.test.ts` spelled a local path, which the guard forbids in this workspace's sources. The test now builds the path from its parts.

**Failure 2, not caused by this Story and not fixed:** the three release files fail with `closure: ./commands reaches package/dist/world/superstory.js, which is outside what it may import`. The import came with Story 005; this Story changes neither `packages/presentation` nor the rule. Registered as `Q-083`. **It awaits the Product Owner's disposition.** One attempt has been made on these tests, in the repository.

- **Diagnostic, not evidence for the gate:** in a disposable copy of the repository with the rule relaxed for that entry, `presentation-build`, `presentation-version` and `presentation-release` passed, 94 of 94. The copy was removed. Nothing else hides behind the refusal, this Story's changes included.

### MV-2: the website's check

`precheck` of the landing repository's `apps/landing/scripts/toolkit.ts`, which only reads, was called on local artifacts in a scratch folder. `adopt` was not run. That repository's `git status` was equal before and after.

- A local artifact from this repository can hold the Documentation only (`Q-083`). `precheck` refuses it: it requires the presentation package too.
- A local artifact with both packages, made in the disposable copy with the rule relaxed: **accepted**.
- In both, `package/CHANGELOG.md` equals the repository's `CHANGELOG.md` byte for byte.

**Slice 3 is not marked complete:** three of its named test files cannot pass until `Q-083` has a disposition.

## Slice 4: the rule PM-3

PM-3 was added to `PRODUCT_METHODOLOGY.md` with `/rdd-reconcile-methodology`, word for word from section 14 of the specification. PM-1 and PM-2 are byte for byte unchanged; the governing documents and the distributed methodology have no difference. No other change of the methodology was needed.

The slice depends on slices 2 and 3. Slice 3's own behavior is implemented and its tests of it pass; what keeps it open is `Q-083`. PM-3 was added under the Product Owner's direction to carry on through slices 2 to 4.

| Check | Result |
|---|---|
| MV-3: PM-3, the changelog's entries (AC-002: Stories 001, 004 and 005, and the fix) and `MANIFEST.md` read against the approved texts | No difference found |
| `tools/presentation` `check` of the committed releases (AC-015) | Consistent |
| `node apps/cli/bin/rdd.js validate` | No errors; no warning about this Story's records |
| `node tools/presentation/dist/cli.js impact` | No drift |

Show-Runners: none. **Slice 4 is complete.** PM-3 is active from here on.

## Full Tests

Started while slice 3 awaits the disposition of `Q-083`, under the Product Owner's direction to run them. The files blocked by `Q-083` are listed complex tests, which Full Tests leaves out.

| Field | Value |
|---|---|
| Command | `npm test -- --ordinary` |
| Outcome | 7,721 of 7,722 passed, 1 failed; 97 not executed (skipped, todo or filtered) |
| Duration | 12 min 56 s, 2026-12-23, 18:13 to 18:26 |
| Tested state | `22a308c`, dirty: this Story's changes and the uncommitted work of Stories 007 and 008 and the Sandbox |
| Excluded | Complex infrastructure tests |

**The one failure was not caused by this Story:** `apps/studio/test/ws-add-ons.test.ts`, the control of the optional add-ons of `ws`, registered as `Q-080` (Node.js 26.15.0 on this machine). This Story changes nothing in `apps/studio`. Not fixed, not rerun. **It awaits the Product Owner's disposition for this Story.**

## Where Implement stands

Not `Completed`. Two decisions of the Product Owner are open: `Q-083` (it keeps slice 3 unchecked) and the `Q-080` failure in Full Tests. After a correction of `Q-083`, the blocked release files and the tests of what the correction touches are run; Full Tests is not repeated.

**Also not run:** complex infrastructure tests outside the slices' named files (among them the other installed-package files of `tools/distribution`, `packed-artifact.test.ts` and the browser check `bc-12`); a successful `pack --publication` typed on the command line (its success is covered by `publication.test.ts` with prebuilt files and by the real assembly of both kinds); a release with `produce` in this repository.

## Direct Fix of Q-083

Product Owner, 2026-12-23: fix `Q-083` now, as a Direct Fix, keeping the release rule; add a fast ordinary check; run the 94 blocked tests in the real tree, build a local release with both packages and let the website's check read it; run only the other tests the fix touches, not Full Tests; `Q-080` is outside this Story and does not block it.

**Expected behavior:** `tools/presentation` produces a presentation artifact, and each entry of the package imports only what the release rule allows it (the rule in `presentation-checks.ts`; `presentation-releases/MANIFEST.md`). Studio looks and behaves as before.

**Correction:** the questions of a Superstory's records that both `./world` and `./commands` ask moved, text unchanged, from `world/superstory.ts` to `foundation/superstoryRecords.ts`, with their record types; only the parameter type of the records was narrowed to what they read. `world/superstory.ts` passes them on, so no other caller changed. The two command modules import them from the foundation. The release rule is unchanged.

**New ordinary check:** `tools/presentation/test/presentation-closure.test.ts` asks the release's own rule of the built package, for every entry, and shows that a breach is refused. Before the correction it failed with the release's message.

**Assertion changes**, inventories of the foundation: exported names 236 to 249, built modules 90 to 91, the file list gains `superstoryRecords.ts`. The first run of the package's tests failed on exactly these three.

| Check, at `22a308c`, dirty | Result |
|---|---|
| `npm run typecheck`, `npm run lint` | Passed (three slips of the move, shown by the first build and lint, corrected) |
| `presentation-closure.test.ts` before the correction, after it | 1 of 2 failed, 2 of 2 passed |
| `packages/presentation`, all its tests | First run 815 of 818; after the assertion changes 1,209 of 1,209 |
| The blocked files `presentation-build`, `presentation-release`, `presentation-version` | 94 of 94 passed |
| `packed-artifact.test.ts` | 12 of 12 passed |
| `apps/studio`: commands, facts, records, boundary, world layout and related files | 381 of 381 passed |
| `tests/browser`: the five Superstory files | 10 of 10 passed |
| `tools/presentation`: `guards`, `manifest-activation`, `presentation-closure` | 68 of 68 passed |
| `check` of the committed releases | Consistent |

**MV-2, in the real tree:** `produce-local --presentation new` made a release with both packages in a scratch folder. The website's `precheck` **accepted** it; the website repository's `git status` was equal before and after; `package/CHANGELOG.md` of the Documentation archive equals the repository's byte for byte.

**Knowledge:** the sentence of `knowledge/fundamental/technical/visual-world.md` that placed the counting rule in `world/superstory.ts` is corrected. No `CHANGELOG.md` entry (PM-3): the defect only stopped the building of the website's package, and nothing published had it.

### Documentation check for Q-083

PM-1: the impact check names `studio`, `studio/knowledge` and `studio/terminals`, each for `packages/presentation/src/commands/StoryBoard.tsx` only. That file's whole difference is the module `isPaused` is imported from. Nothing a page states can have changed, so the pages' statements stand as last verified.

`verify-page` refused to record the three pages: their changed source is uncommitted, and uncommitted work is not evidence. **Still to do after the commit:** `verify-page` for `studio`, `studio/knowledge` and `studio/terminals`, citing this section. Until then `impact` lists them. The public Documentation's tests passed, 120 of 120.

## Implement closed

- Slice 3's named files have all passed: the three release files after the Direct Fix, the others before it. **Slice 3 is complete.**
- Full Tests ran before the Direct Fix. Its one failure, `Q-080`, is **dispositioned** by the Product Owner, 2026-12-23: outside this Story, does not block it. By the same direction Full Tests is not repeated after the fix; the next Story runs it. The tests the fix touches are listed above.
- **Implement is `Completed`.** Nothing is committed and Reconcile has not started.

## Commit Gate (at Reconcile, 2026-12-23, 18:50 to 19:01, about 8.5 minutes)

At `22a308c`, dirty, after Reconcile had updated Fundamental. The Product Owner allowed the commits, asked for passing results to be reused where nothing relevant changed, and excluded another Full Tests.

| Ring | What | Result |
|---|---|---|
| 0 | `npm run typecheck`, `npm run lint` | Passed |
| 0 | `tools/distribution`, its 13 listed complex files, six of which had not run since packages became test builds | 255 of 255 passed |
| 0 | `tools/presentation`, `packages/presentation`, `apps/sandbox`, `public-documentation`, whole | 356, 1,209, 107 and 120 passed |
| 0, 1 | `apps/studio`, its page tests | 854 of 856; the two others passed alone, see below |
| 1 | `tests/browser`: `sizes`, `bc-12` | 18 of 20, see below; then `bc-12` 4 of 4 |
| 2 | `apps/cli` `studio-document-scenarios`, `studio-working-tree-scenarios`; `tools/methodology`; `tests/reporter` | 15, 351 and 81 passed; 39 of `tools/methodology` skipped, as they need the development copy named |

**Reused** from Full Tests (18:13 to 18:26) and the runs after the `Q-083` fix: `packages/core`, `packages/agents`, `packages/schemas`, `packages/methodology`, `tools/migration-fixtures`, the ordinary files of `tools/distribution`, the rest of `apps/cli`, Studio's server tests, and the other browser files. The code they test has not changed, except that for those browser files Studio's page contains the module moved by `Q-083`; the page tests, the sizes and the five Superstory browser files ran after that move.

| Failure | Class | Outcome |
|---|---|---|
| `tests/browser` `bc-12`, both engines: 249 names of `./foundation`, expected 227 | Out-of-date test: nine names of Story 005 and thirteen moved by `Q-083`, the same count as in `entries.test.ts`. It is a listed complex test, so neither Full Tests showed it | Expectation and its reason updated; 4 of 4 passed |
| `apps/studio` `documents-links` (a 5 s limit) and `documents-performance` (a latency bound) | Flaky under load: five runs stood side by side | Passed alone, 12 of 12; [registered](../../../../../tests/status/FLAKY.md) |

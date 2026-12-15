# 012-studio-integration-and-verification — Tasks (Vertical Slices)

Revision 1, 2026-12-15. **Approved by the Product Owner on 2026-12-15**: all 14 parent slices, their coverage, dependencies, verification gates and approval checkpoints, with the clarifications of [Product Owner approval](#product-owner-approval-2026-12-15) below, which are part of this revision.

**Inputs:**
- [01-spec.md](./01-spec.md), approved 2026-12-14: FR-001 to FR-018, AC-001 to AC-018, BR-1 to BR-8, NFR-1 to NFR-3.
- [02-plan.md](./02-plan.md), revision 1 approved 2026-12-15 ("plan §x"): SC-001 to SC-006, VC-01 to VC-15, PD-1 to PD-3 and the ten clarifications of its §9.
- Sandbox: `Skipped` (Product Owner, 2026-12-15). There are no Sandbox decisions to carry.

This Story adds no feature. Its slices deliver **verification tooling, tests, the shipped statement, stability corrections and evidence**. Product code (`apps/studio`, `apps/cli`, `packages/*`) changes only for a defect classified as a product defect, restoring approved behavior (BR-4, plan §2.1).

## Conventions

- **Tests run only through `npm test`**, which records them in `tests/status/TEST-STATUS.md`. A new or moved test is confirmed to appear there. Direct `vitest` runs are for diagnosis only and count toward the circuit breaker.
- **"Gate (workspaces)"** means these commands, each run on its own with its own observed exit status: `npm run build`, `npm run typecheck`, `npm run lint`, then `npm test -- --workspace <each listed workspace>`, plus any workspace `npm test -- --affected` reports beyond them. A run expected to exceed ten minutes is put to the Product Owner first (`AGENTS.md` §7).
- **The full `npm test`** (about 8 minutes) runs only inside slice 12's gate sequence (plan §5.2: one request, estimated at 20 to 30 minutes), and on the Product Owner's explicit authorization anywhere else.
- **Circuit breaker:** two failed attempts per failing test, then stop and report. Persisted in `03-implementation-log.md`; restarting does not reset it (`TEST_METHODOLOGY.md` §4).
- **Verification runs after the whole parent slice.** Sub-slices are code checkpoints. The tests that prove a behavior are written in the sub-slice that creates it.
- **Entry condition.** Sub-slice 1.1 first records the current commit and working-tree state and the read-only **orphaned-process inventory**; the **expensive baseline run** of the Studio, CLI, Core and distribution suites follows in sub-slice 1.2, after the separately authorized cleanup, and is recorded in `03-implementation-log.md`. Failures already present are classified there under FR-011. Uncommitted work (Stories `v2/001` and `v2/006`, these Story records) is preserved; **the agent runs no Git operation** (PD-2) and publishes nothing.
- **Assertion change register.** Every changed bound, assertion or test expectation is recorded in `03-implementation-log.md` with its old value, new value and the approved reason. None is weakened without the Product Owner's decision (FR-011, BR-4, `TEST_METHODOLOGY.md` §6).
- **Every new installed check** (slices 4 to 9) also runs under `npm test` through `tools/distribution/test/installed-studio.test.ts` against the staged candidate and has a negative test that makes it fail (VC-04). Each new module that spawns processes or opens sockets is admitted by name in `tools/distribution/test/boundary.test.ts`. Existing checks (the 48 installed checks) are unchanged and must keep passing (VC-03).
- **Synthetic projects only**, a stand-in agent, no network, never Clutchbook (NFR-3).
- **No duplicate verification runs (approval clarification 3).** When one recorded `npm test` execution satisfies several verification requirements (several slices' gates, a baseline and a gate, a VC check and a scenario), it is run once and cited for each, by its `TEST-STATUS.md` record. Nothing is skipped: each required coverage item and each piece of evidence is still shown to be satisfied by that execution. Candidate-bound evidence is never shared across digests, and a rerun after a failure, a correction or a changed byte is still required.
- **Candidate binding (BR-1).** Evidence from the rehearsal (slice 11) is never cited for the final candidate. Any changed byte after slice 12's pack is a new candidate and every candidate-bound gate again.
- **Stop points for the Product Owner** (nothing is applied before the answer):
  - a change to an existing bound, assertion or expectation, or a classification that implies one (FR-011);
  - a correction that needs new behavior or an architectural decision (BR-4); an inventory or policy change;
  - the **cleanup of existing orphaned processes**, after the inventory (plan §9.5; separate authorization; uncertain ones never stopped);
  - **P-2** downloads and the matrix; **P-3** real-agent runs and budget; **P-4** the by-hand session (BR-6);
  - the **statement text** before the fingerprint of the final candidate (plan §5.2);
  - the **Product Owner's Git commit** before the final candidate is packed (PD-2);
  - any run estimated over ten minutes;
  - a failure at slice 12 or 13 that forces a new candidate.
- **Obligations that do not apply to any slice:** `PRODUCT_METHODOLOGY.md` holds only its heading, so no Product Methodology obligation applies; `knowledge/fundamental/show-runners/` does not exist, so no Show-Runner applies; the project defines no data classification scheme (each "Data" line states the data touched).
- **Issues:** none registered by this breakdown; no `Known Behavior` decision applies (every Issue in the v2 registry is `Open` or `Resolved`). Evidence is appended to `Q-003`, `Q-007`, `Q-008`, `Q-011`, `Q-012`, `Q-013`, `Q-014`, `Q-018` by the slice that produces it; status changes, `RB-003` and `RB-004` settlement are the Product Owner's. `RB-005` and `Q-024` stay outside this Story's corrections and are reported under public distribution.
- **No manual checkpoint exists before slice 13.** The one by-hand scenario, SC-006, is run by the Product Owner on the final candidate and recorded in `tests/status/TEST-STATUS-by-hand.md` through `record-browser --items`. The agent drives no browser and claims no item it was not told passed.

### Order

Slices are numbered in execution order; a later slice never needs an earlier slice's number to change. Slices 2 and 3 do not depend on each other; slices 6 and 8 do not depend on each other. Plan §5.1's order (stability, hostile output, installed checks, statement, rehearsal, final candidate, report) is kept.

## Progress and acceptance

- **A parent slice is checked `[x]` only when fully verified:** its code, its automated verification and, for slices 13 and 14, the Product Owner's recorded by-hand result and evidence. A checked sub-slice means only that its code is written.
- **`03-implementation-log.md` holds one table**, updated as each thing happens: slice, code, automated verification, evidence recorded (`pending` or `recorded`). A slice can be implemented and passing while its evidence is pending, and is reported that way.
- **The hub's Implement cell** reports both, for example `In Progress (3 of 14 parent slices complete; slice 4 implemented, evidence pending; next action: …)`.
- **A failed verification** leaves the slice unchecked, is corrected within it under the circuit breaker, and the verification of every later slice the correction touches is run again.

## Slice List

- [x] **1. Stability baseline: the process leak (`Q-018`)**
  - **Scope:**
    - **Order (approval clarification 1):** the read-only cleanup inventory and the Product Owner's separate authorization come **before** any expensive baseline run, so that the baseline is not taken under the orphans' load. Active, unrelated and uncertain processes are preserved and listed as left.
    - Entry state (commit and tree state), then the baseline run of the suites once the cleanup decision is carried out, with existing failures classified.
    - Find which tests of `apps/cli` (`test-cli.mjs … studio-seams`) and `apps/studio` leave `rdd studio --no-open` running, from process tables before and after a run of each, every leftover mapped to its project directory and test file; classify the cause as test cleanup or Studio's ending (plan §2.4 step 1, §2.1 candidate).
    - Correct the cause (test helper cleanup, or `apps/studio/src/server/run.ts` or the terminal registry's ending if it is a product defect restoring "stopping Studio ends its terminals").
    - Add the teardown check to the suites (fails, never kills) that no process remains on `rdd-studio-project-*` (VC-08).
    - **Cleanup inventory** of the existing orphans: PID, full command, project path, owner, parent, start time, and whether the test run that started it has completed (plan §2.4). Presented to the Product Owner; **no process is stopped before the inventory is presented and the Product Owner separately authorizes the cleanup**. Then only the authorized ones are stopped, by PID; active, unrelated and uncertain ones are never stopped and are listed as left.
    - Evidence appended to `Q-018` (including the 98 orphans of 2026-12-15 and the fixture CLI's share).
    - **Scope amendment 1 (Product Owner, 2026-12-15, explicit authorization):** the recording runner (`tests/reporter/src/runner.ts`) is corrected so that a workspace whose `vitest` exits non-zero never counts as successful (Issue `Q-025`, found by this slice's verification); with its regression tests and the updated exit-code contract in `tests/README.md`. This is the only change authorized outside the original scope; no other runner improvement.
  - **Dependencies:** None.
  - **Requirements:** FR-011, FR-004 (clean stop of an instance); AC-011 (the `Q-018` entry), AC-009 (no surviving process, as a precondition).
  - **Data & Classifications:** process listings with temporary project paths and the user name: local, unsanitized, kept in the implementation log only as sanitized placeholders (plan §4.2).
  - **Cross-Cutting:** no test, bound or assertion is weakened; no process is stopped without inventory and authorization; processes of uncertain ownership are never stopped; `Q-018` has priority over the timing work (plan §9.5).
  - [x] **1.1 Orphan inventory and the Product Owner's cleanup decision (before any baseline run)**
  - [x] **1.2 Entry baseline on the cleaned machine and the leak's mapping**
  - [x] **1.3 Correction and the teardown check**
  - **Verify (after full parent slice):** VC-08 and the `Q-018` entry of VC-11: Gate (`apps/cli`, `apps/studio`), then a full run of `apps/cli` and of `apps/studio` leaving **zero** processes on `rdd-studio-project-*`, shown by process tables before and after. No SC-* is unlocked: the slice is an integrity and cleanup obligation of the installed checks' preconditions.
  - **Show-Runners (after tests pass):** None: no profile is configured and the slice has no user-facing change.

- [x] **2. Stability baseline: the timing failures classified (`Q-011`, `Q-012`, `Q-014`, `FLAKY.md`)**
  - **Scope:**
    - On the clean baseline of slice 1 (no orphan of these suites left after the authorized cleanup and a run of the corrected suites), reproduce and classify each timing failure from its own evidence: `Q-011` (terminal memory probe), `Q-012` (`observation-watch` renaming), `Q-014` (SC-002 echo p95; hypothesis only: the helper's 10 ms polling quantizes the measurement), and the `tests/status/FLAKY.md` tests that failed the most recent full gates. Orphan load is a hypothesis to test, never a presumed cause (plan §2.4 step 2, §9.6).
    - Correct each product defect (with a test that fails without the correction) and each test defect (corrected test whose assertion is **not weaker**). An environment limit is recorded with its evidence. A classification that implies changing a bound or assertion is a Product Owner stop point.
    - Evidence appended to each Issue; `FLAKY.md` entries only through actual failure and rerun evidence.
  - **Dependencies:** 1.
  - **Requirements:** FR-011, NFR-2 (the existing recorded bounds stay); AC-011.
  - **Data & Classifications:** test timings and process listings on this machine (local, no personal data).
  - **Cross-Cutting:** BR-4 (a correction restores approved behavior); no new bound introduced (NFR-2); status of an Issue stays `Open` unless the Product Owner decides.
  - [x] **2.1 Reproduction and classification of each defect (log and Issue evidence)**
  - [x] **2.2 Corrections of the product and test defects, each with its regression check**
  - **Verify (after full parent slice):** VC-11 for `Q-011`, `Q-012`, `Q-014` and each flaky test (one classification and outcome each, with evidence); Gate (`apps/studio`, `apps/cli`, `packages/core`) with the affected tests rerun through `npm test`; teardown check of slice 1 still green. No SC-* is unlocked.
  - **Show-Runners (after tests pass):** None: no profile is configured and no user-facing change is made.

- [x] **3. Hostile terminal output, executed (`Q-013`, `RB-004`; plan §2.3)**
  - **Scope:**
    - `apps/studio/test/fixtures/terminal/hostile-output.mjs` (test data, never shipped): every labeled case of plan §2.3 (OSC 52 write and read, titles including 1 MiB, OSC 8 links to `javascript:`, `data:`, `file:`, a malformed URL and an `https:` control, cursor and erase sequences far outside the screen, imitations of Studio's notice and identity, bell, DCS, APC, an unterminated OSC). The same bytes serve the automated test and the by-hand item BH-10.
    - `apps/studio/test/terminal-hostile-output.test.ts`: a real instance, the existing terminal harness and a raw client; a real shell runs the fixture; the server's emulator, the cursor, the serialized screen, the channel's frames, responsiveness within the existing bound, project and home unchanged, and detach and re-attach.
    - Extended `openLink` cases (`src/page/terminal/links.ts`): every declared URI goes through it, only `http` and `https` open with `noopener noreferrer`. Existing source guards stay unchanged and passing.
    - Product corrections only for a defect found here, classified and restoring approved behavior.
    - Evidence appended to `Q-013`.
  - **Dependencies:** 1 (clean stop and no orphan processes while the terminal tests run).
  - **Requirements:** FR-012; AC-012 (emulator by test; by hand in slice 13); BR-1 (a product correction means a new candidate, which this slice precedes).
  - **Data & Classifications:** hostile byte sequences in the fixture: test data, synthetic. No clipboard, title or personal data is read or written outside the test's own temporary project and home.
  - **Cross-Cutting:** terminal output is untrusted data and never reaches another channel (Fundamental `studio.md`, `Q-013`); the fixture stays under `test/fixtures` and is checked against the package exclusions; no new dependency; no assertion weakened; a hostile case that reveals new behavior needed stops for the Product Owner.
  - [x] **3.1 The hostile-output fixture**
  - [x] **3.2 The server-side test (emulator, screen, frames, responsiveness)**
  - [x] **3.3 The page-side `openLink` cases and the existing guards**
  - **Verify (after full parent slice):** VC-07; SC-005 step 4 (hostile output, detach and re-attach). Gate (`apps/studio`, `apps/cli`, `tools/distribution`, the last for the exclusion of the fixture from the package). The test is confirmed in `TEST-STATUS.md`.
  - **Show-Runners (after tests pass):** None: no profile is configured; the user-facing browser check of this behavior is SC-006 BH-10 in slice 13.

- [x] **4. Installed security and launch, and the readiness figure (plan §2.2)**
  - **Scope:**
    - Extend `checkInstalledStudio` (`tools/distribution/src/studio-run.ts`, inside the block): refusal of a request and an upgrade with another `Origin`; no session, a forged session, a session of a stopped instance; the single-use launch address used a second time; an upgrade without the cookie, with no protocol switch; document open of `../outside.md`, an absolute path and a link outside the project, with nothing sent; **two projects at once** (different ports, each serving only its own identity, both stopping cleanly).
    - **Readiness pass:** five launches, each timed from the process spawn to the first accepted TCP connection and to the start report; every figure, the median and the maximum written to `runs/studio.json`. Recorded, not asserted (PD-1).
    - The shared synthetic-project builder is **not** introduced here (slice 5).
    - Evidence appended to `Q-008`.
  - **Dependencies:** 1.
  - **Requirements:** FR-004, FR-005, FR-013; AC-003, AC-013 (the mechanism; the candidate's own figure is taken in slice 12); NFR-2 (no new bound).
  - **Data & Classifications:** launch tickets and session cookies of synthetic instances (single-use, local, never written to evidence); timing figures.
  - **Cross-Cutting:** local-first and project isolation (refusals); blocked passes keep their positive control, and a run without an effective block claims no isolation; the guard `boundary.test.ts` admits any new socket-opening module by name; no new timing assertion.
  - [x] **4.1 Refusal checks and two simultaneous projects**
  - [x] **4.2 The five-launch readiness measurement and the run record**
  - **Verify (after full parent slice):** VC-04 for this pass (all checks pass on the staged candidate, and a negative test makes each refusal check fail when the refusal is removed), VC-03 (the existing 48 checks still pass), VC-09 (mechanism: five figures, median and maximum in the record); SC-005 steps 1 and 2 and the second instance's own identity; SC-001 step 1. Gate (`tools/distribution`).
  - **Show-Runners (after tests pass):** None: no profile is configured and no user-facing change is made.

- [x] **5. Installed records and the synthetic project (plan §2.2 Records)**
  - **Scope:**
    - `tools/distribution/src/records-run.ts` (new): the project initialized by the installed `rdd init --agent claude-code` (declaring `2.2.0`), then two versions (one `In Development`, one `Released`), three Stories at different stages, a `03-tasks.md` with checked and unchecked parent slices, and both registries. The expected values are written **by the check itself**, never parsed by product code. **This builder is the shared synthetic project for slices 6 to 9.**
    - Checks: the delivered records equal those values; an external edit of a Story stage and a registry row is delivered without restart and equals the new values; an unknown term, an unreadable hub (mode 000) and a 1 MiB + 1 byte registry are each delivered as unknown, never as a value or zero.
    - Wiring into `verifyStudioRun` and `installed-studio.test.ts`; admission in `boundary.test.ts`.
    - Never simulates `2.2.0` by editing a manifest (spec §10).
  - **Dependencies:** 4.
  - **Requirements:** FR-007; AC-005; BR-8 (no evidence bound to `2.1.0` is cited for `2.2.0`).
  - **Data & Classifications:** synthetic project records; a hub with mode 000 is created and removed by the check.
  - **Cross-Cutting:** filesystem truth: missing, unreadable or oversized records are unknown, never invented (Fundamental `studio.md`; record-contract rules); no product logic added; the methodology's record contract is read as written, not duplicated in the tool.
  - [x] **5.1 The synthetic-project builder and expected values**
  - [x] **5.2 Delivered records, external change and unknown records**
  - **Verify (after full parent slice):** VC-04 for this pass (a deliberately wrong expected value fails); VC-03; SC-001 steps 2 and 3, SC-005 step 3 (corrupt stage term, unreadable hub, oversized registry). With slices 3 and 4 this completes **SC-005**. Gate (`tools/distribution`).
  - **Show-Runners (after tests pass):** None: no profile is configured and no user-facing change is made.

- [x] **6. Installed commands and the stand-in agent (plan §2.2 Commands)**
  - **Scope:**
    - `tools/distribution/src/commands-run.ts` (new), **outside** the network block (a command starts the agent in a pseudo-terminal, which needs `/bin/ps`), with its own home and project (the slice 5 builder). A stand-in executable named `claude` first on the instance's search path answers its version query and writes its argument vector, working directory and prompt to a file outside the project.
    - An accepted command (a Plan for a Story ready for it) reaches it with the exact arguments and prompt in the canonical project root. A hostile prompt (quotes, `$(…)`, backticks, newlines, ANSI) arrives whole and runs nothing. Each refusal (unknown Story, released version, a command whose Skill is not installed, a text refused by its rules, missing capability) starts nothing. **Studio refuses no command on a Story's stage** (decision UD-1 of Story `v2/010`; no workflow rule in code): a Story that is not ready for a command is dispatched as asked, and the pass asserts that, with no stage-based refusal introduced (Tasks correction accepted by the Product Owner, 2026-12-15). The delivered world changes only when the stand-in writes a file, and then equals it.
    - The pass states that it ran outside the block and makes no isolation claim.
  - **Dependencies:** 5.
  - **Requirements:** FR-008, FR-006 (the existing checks keep passing); AC-006, AC-004 (on this digest, with slice 12).
  - **Data & Classifications:** the stand-in's run record (synthetic prompt and arguments), in a temporary directory outside the project, removed by the check.
  - **Cross-Cutting:** agent independence (no real agent, no credential, no model call); methodology authority (the refusals checked are the existing ones; no workflow rule is added to code); `boundary.test.ts` admits the module; stand-in diverges from the real agent only where VC-13 checks it.
  - [x] **6.1 The stand-in agent and the accepted command**
  - [x] **6.2 Hostile prompt and every refusal**
  - **Verify (after full parent slice):** VC-04 for this pass (a stand-in that records a different prompt fails; a refusal that starts the agent fails); VC-03; SC-001 steps 4 and 5, which with slices 4 and 5 completes **SC-001**. Gate (`tools/distribution`).
  - **Show-Runners (after tests pass):** None: no profile is configured and no user-facing change is made.

- [x] **7. Installed release and archive (plan §2.2 Release and archive)**
  - **Scope:**
    - `tools/distribution/src/archive-run.ts` (new). On the synthetic project of slice 5 with a document open in a client: the version hub's `Status` changed on disk to `Released` and the release delivered; New Story and Release requested for that version and **refused with the stand-in agent's run record empty** (the stand-in of slice 6); a save with the loaded version and a recreate of a document beneath it answered read-only, with the file's bytes unchanged.
    - Inside the block if the capability claim works there (decided by a positive control), otherwise outside and stated.
  - **Dependencies:** 5, 6 (the stand-in agent).
  - **Requirements:** FR-009; AC-007.
  - **Data & Classifications:** a synthetic document and the stand-in's record; nothing else is written.
  - **Cross-Cutting:** knowledge integrity (the file's bytes provably unchanged); records read only as the disk says (a release exists only if the files record it); the refusals checked are the existing ones, and no workflow decision is added to code.
  - [x] **7.1 Delivered release and the refusals**
  - [x] **7.2 Read-only save and recreate**
  - **Verify (after full parent slice):** VC-04 for this pass (a writable save fails the check); VC-03; **SC-002**. Gate (`tools/distribution`).
  - **Show-Runners (after tests pass):** None: no profile is configured and no user-facing change is made.

- [x] **8. Installed Knowledge Search and Working Tree Review, with and without Git (plan §2.2 Search and Working Tree)**
  - **Scope:**
    - `tools/distribution/src/tree-run.ts` (new). Two copies of the synthetic project. **Copy A:** the check builds a Git repository with one commit, then modifies one document and adds one file; Knowledge Search by name and by content (a term only inside `.env` is never matched; a protected name never matched); the tree lists exactly the two files, the difference equals the edit, a confirmed discard changes exactly the files shown. **Copy B:** no repository, a search path with no `git`: the same search, the tree says Git is unavailable, and open, save and records behave exactly as in A.
    - A positive control decides inside or outside the block (Git is `/usr/bin/git`, a shim that runs `xcrun`); outside means no isolation claim, stated.
    - The tooling uses Git only to build the fixture repository; no Git operation on this repository.
  - **Dependencies:** 5.
  - **Requirements:** FR-010; AC-008; NFR-1 (version-control independence: Git only for Working Tree Review, and everything else identical without it).
  - **Data & Classifications:** a throwaway fixture repository and `.env` with a synthetic value; removed by the check.
  - **Cross-Cutting:** version-control independence and knowledge integrity are what the oracle proves (nothing but the named files changes); `boundary.test.ts` admits the module; the Git shim's behavior is recorded, not assumed (plan risks).
  - [x] **8.1 Search, protected names, and Copy A's tree, difference and discard**
  - [x] **8.2 Copy B without Git**
  - **Verify (after full parent slice):** VC-04 for this pass (a discard of an extra file fails); VC-03; **SC-003**. Gate (`tools/distribution`).
  - **Show-Runners (after tests pass):** None: no profile is configured and no user-facing change is made.

- [x] **9. One continuous installed session ends clean (plan §2.2 Continuous session)**
  - **Scope:**
    - `tools/distribution/src/session-run.ts` (new), outside the block. One project and **one instance** run a condensed sequence of the earlier passes: refused foreign origin, records, external change, a command to the stand-in, a terminal running `sleep 300`, a document save, a release, an archive refusal, search, the tree. Then SIGTERM, with process table, lock, `.rdd-save-*.tmp` and temporary-directory listings taken before and after.
    - Second run: the instance killed with SIGKILL, a new instance on the same project that starts and serves it, with whatever the kill left (for example a detached `sleep`) **recorded first, with its identity (PID, command, parent, project path) and never reported as clean**. Then, and only then, the check performs a **controlled cleanup of exactly the processes it owns** (those it started, identified by the recorded identities), so the scenario itself leaves no orphaned process behind (approval clarification 2). A survivor not owned by the check is never stopped and is reported.
    - Wired into `verifyStudioRun`; the existing 48 checks and the slice 4 to 8 passes unchanged.
  - **Dependencies:** 3 (the terminals' behavior under the same instance), 4, 5, 6, 7, 8.
  - **Requirements:** AC-009, FR-004, FR-006, FR-011 (nothing left behind); NFR-1.
  - **Data & Classifications:** process tables with the machine's processes: only those whose parent chain began at the instance or that name the synthetic project path are recorded; the rest is not stored.
  - **Cross-Cutting:** the run is sequential inside `verifyStudio`, never parallel with other suites (plan §7); no check claims what it did not examine; a detached survivor after a forced kill is a finding, not a pass.
  - [x] **9.1 The condensed sequence and the SIGTERM ending**
  - [x] **9.2 The SIGKILL variant and the recovery check**
  - **Verify (after full parent slice):** VC-04 for this pass (a deliberately left process fails the check; without a block, blocked passes claim nothing); VC-03; **SC-004** (including that, after the SIGKILL variant's recorded survivors and controlled cleanup, no process owned by the test remains, shown by a process table); the whole `verify-studio` run on the staged candidate, with the run's `result` `passed` only if every check passed. Gate (`tools/distribution`, `apps/studio`).
  - **Show-Runners (after tests pass):** None: no profile is configured and no user-facing change is made.

- [x] **10. The statement, the by-hand record tooling and the checklist (plan §2.2 Contract, §3)**
  - **Scope:**
    - `record-browser --items <file>`: a required JSON checklist, each item `passed`, `failed` or `not-checked`; an overall `passed` refused unless every item passed; an unknown item value refused; the record bound to the digest.
    - `tools/distribution/contract/required-disclosures.json` and `PLATFORMS.md` draft: `studio-terminal` (hostile output under "Guaranteed and tested" only for what the executed checks cover; names `RB-004` instead of the withdrawn `RB-002`), `studio-documents` and `studio-browsers` (name the browsers actually checked; no `RB-002`), `known-limitations` (the limitations of spec §11), `bundled-methodology-scope` (`2.2.0`, the unfinished migration acceptance and F-6 / `Q-024` / `RB-005`), `studio-records` (now effective for a normally initialized project). No new claim type and no new dependency.
    - `consistency` refuses a `studio-browsers` claim for a browser with a failed or missing item record.
    - `by-hand-checklist.md` in the Story folder from BH-01 to BH-11 (plan §3), with the exact commands and the hostile fixture's use.
    - The sentences are drafted claiming no more than the evidence of slices 3 to 9 supports; the **final wording is approved by the Product Owner in slice 12 before the fingerprint**.
  - **Dependencies:** 3, 4, 5, 6, 7, 8, 9 (the statement must name only what the checks cover).
  - **Requirements:** FR-014 (record and checklist), FR-016; AC-014 (the record format), AC-016 (the statement part).
  - **Data & Classifications:** the by-hand records hold browser name and version, OS version and architecture, no personal data; the statement names no personal path (FR-002).
  - **Cross-Cutting:** shipped claims never exceed the evidence (plan §9.8); a claim without evidence for the digest is refused by `consistency`; the disclosures' canonical sentences each appear once; the by-hand records are bound to the digest; BR-5 (no Release Blocker is withdrawn or settled by wording).
  - [x] **10.1 `record-browser --items` and its refusals**
  - [x] **10.2 Disclosures, `PLATFORMS.md` draft and consistency refusals**
  - [x] **10.3 `by-hand-checklist.md`**
  - **Verify (after full parent slice):** VC-05, VC-06; Gate (`tools/distribution`, `apps/studio` for the statement's text if it is read there). No SC-* is unlocked; SC-006's oracle is defined here and run in slice 13.
  - **Show-Runners (after tests pass):** None: no profile is configured and no user-facing change is made.

- [x] **11. Rehearsal candidate (plan §5.1 step 5)**
  - **Scope:**
    - A rehearsal candidate packed once, all automated gates run once on it, and, **only with the Product Owner's explicit P-2 authorization**, the Node.js 20.19.0 and 22.12.0 matrix and the Linux CLI run (acquisition by `dist/acquire.js`, checksum-verified, removed afterwards). Without authorization the runs are recorded not run.
    - What the claims can say is written down: each claim of the draft statement as supported, unsupported or not run. Product defects found are classified under FR-011 and corrected before slice 12 (a correction means the rehearsal is not the final candidate in any case).
    - **No evidential status:** nothing is written to the repository evidence bundle, and no result is cited for the final candidate (BR-1, BR-2).
  - **Dependencies:** 10.
  - **Requirements:** FR-001, FR-003, FR-017 (first run), FR-011 (defects found); AC-017 (rehearsal view); BR-1, BR-2, BR-6.
  - **Data & Classifications:** raw candidate evidence (home paths, user name) stays outside the repository; downloaded Node.js distributions and Linux image are third-party binaries, acquired only by `acquire.js` and removed.
  - **Cross-Cutting:** local-first except the authorized acquisition; runs over ten minutes go to the Product Owner first; each gate records its own observed exit status; a failure is recorded as failed, never retried silently.
  - [x] **11.1 Pack and the automated gates, once**
  - [x] **11.2 Matrix (authorized) or its recorded reason, and the rehearsal's conclusions**
  - **Verify (after full parent slice):** VC-01 and VC-02 on the rehearsal, VC-03, VC-04 (every new installed pass), VC-09 (the rehearsal's readiness figures, informational only) and, if authorized, VC-12 for the rehearsal; recorded in the implementation log as rehearsal results.
  - **Show-Runners (after tests pass):** None: no profile is configured and no user-facing change is made.

- [ ] **12. Final candidate and its automated gates (plan §5.1 step 6, §5.3)**
  - **Scope:**
    - **Entry stops:** the Product Owner approves the statement text (plan §5.2); the Product Owner confirms the Git commit of PD-2 (the agent performs none); the Product Owner authorizes the gate sequence (estimated 20 to 30 minutes) and, again, the P-2 downloads.
    - The existing finalization procedure (`tests/README.md`): `gate statement-fingerprint`, `build`, `pack` (the direct command), then `lint`, `typecheck`, `npm-test` (full `npm test` with `RDD_DEVELOPMENT_COPY_ROOT=<repository>`, `RDD_DISTRIBUTION_TARBALL` and `RDD_DISTRIBUTION_SHA256`), `multi-node` (24.22.2 and, if authorized, 20.19.0 and 22.12.0), `linux` (full, partial or `record-not-run` with its reason), `studio` (every pass of slices 4 to 9, with this digest's readiness figures), `safeguard`; each with `--artifact-sha256` and its own observed exit status. Any failure or changed byte means a new candidate and every gate again.
    - A failing test of the full `npm test` is recorded with its classification and the Product Owner's decision (AC-010), never retried silently; the digest, gate records and figures are kept raw outside the repository until slice 14.
  - **Dependencies:** 11 (and the Product Owner's commit of PD-2; `2.2.0` frozen and bundled, which Story `v2/006` has done).
  - **Requirements:** FR-001, FR-002, FR-003, FR-004 to FR-013 (candidate-bound), FR-011, FR-016, FR-017; AC-001, AC-002, AC-003, AC-004, AC-005 to AC-009, AC-010, AC-011, AC-013 (the candidate's figure), AC-017; BR-1, BR-2, BR-3.
  - **Data & Classifications:** raw gate output with home paths and the user name: local, unsanitized, outside the repository until slice 14; the digest and the figures are the evidence.
  - **Cross-Cutting:** claims never exceed evidence; a contradiction between the frozen statement and the evidence follows the replacement rules (a corrected statement, a new candidate and every gate again, plan §9.8); the Product Owner's Release Blocker authority (BR-5) is untouched.
  - [ ] **12.1 Entry approvals and the frozen statement**
  - [ ] **12.2 Build, pack and the candidate-bound gates**
  - [ ] **12.3 Matrix and Linux runs, or their recorded reasons**
  - **Verify (after full parent slice):** VC-01, VC-02, VC-03, VC-04 (all passes on the final digest), VC-09 (final figures), VC-10 (the full `npm test` passes completely or each failure is recorded with the Product Owner's decision), VC-12 (each matrix run has a record for the digest or a recorded reason). Unlocks the automated halves of **SC-001 to SC-005** on the final digest.
  - **Show-Runners (after tests pass):** None: no profile is configured and no user-facing change is made.

- [ ] **13. The Product Owner's browser journey and the real-agent checks on the final digest (SC-006, VC-13)**
  - **Scope:**
    - **Stops for P-4 and P-3 before anything runs:** the by-hand session and the real-agent budget are the Product Owner's to authorize (BR-6).
    - The agent prepares the installation of the final candidate, a new synthetic project initialized from the installed tarball, the hostile fixture on disk, and the checklist; the **Product Owner walks BH-01 to BH-11 in Chrome**, and in Safari where practical; each browser is recorded with `record-browser --items` (browser, version, OS version, architecture; every item `passed`, `failed` or `not-checked`). Every other browser is unverified. The agent drives no browser.
    - Real-agent smoke checks with the installed Claude Code on a synthetic project under the home directory: a command from Studio in a new session, a continued conversation, a release letter, the effort **Change** control, and project instructions loaded (`Q-003`; repeated under a temporary directory if authorized). One sanitized record each (agent version and result) in `tests/status/TEST-STATUS-by-hand.md`, or "not run". No transcript is committed.
    - A failed item or check is a finding: classified and corrected under FR-011 or recorded, never shown as passed; a product correction forces a new candidate (back to slice 12) and a new by-hand journey on its digest.
    - Evidence appended to `Q-003`, `Q-007` and `Q-013`.
  - **Dependencies:** 12.
  - **Requirements:** FR-012 (by hand), FR-014, FR-015; AC-012 (BH-10 in the browsers), AC-014, AC-015; BR-1, BR-3, BR-6.
  - **Data & Classifications:** real-agent transcripts and outputs: sensitive (account and machine details), kept outside the repository; only sanitized records (agent version, check, result, placeholders for home and user) are written (plan §4.2). Synthetic projects only.
  - **Cross-Cutting:** agent independence (the existing login, no credential handled by the Toolkit); no Show-Runner applies; the by-hand result is the Product Owner's, recorded faithfully; the statement's browser claims are accepted by `consistency` only with a fully passed record.
  - [ ] **13.1 Preparation of the by-hand session and the real-agent checks**
  - [ ] **13.2 Recording of the Chrome and Safari results and the real-agent results**
  - **Verify (after full parent slice):** **SC-006**; VC-13; VC-05 for each submitted record. No automated gate is rerun unless a correction changed a byte (then slice 12 repeats).
  - **Show-Runners (after tests pass):** None: no profile is configured. The by-hand journey is the Product Owner's own verification, not a Show-Runner review.

- [ ] **14. Consistency gate, evidence bundle and readiness report (plan §5.1 step 7)**
  - **Scope:**
    - `gate consistency` for the final digest (every claim of `PLATFORMS.md` supported by this digest's evidence; the limitations of spec §11 listed), then `save-bundle` into `evidence/<sha256>/` (sanitized). The raw copy stays outside the repository until Reconcile.
    - `readiness-report.md` in the Story folder: **local-experiment readiness and public-distribution readiness stated separately**, each with its open blockers (`RB-003`, `RB-004`, `RB-005` and their Issues), unmet criteria, and unverified or not-run items (BR-3), each claim pointing to evidence for this digest. The report declares no public release readiness and publishes nothing.
    - Appended evidence on every Issue named in the Conventions, and the classification and outcome of each FR-011 defect collected (VC-11).
  - **Dependencies:** 12, 13.
  - **Requirements:** FR-016, FR-018, FR-011 (records complete); AC-011, AC-016, AC-018; BR-1, BR-3, BR-5.
  - **Data & Classifications:** the sanitized bundle (JSON and text, three declared substitutions, 5 MiB limit) is the only tracked evidence; no transcript, tarball or binary.
  - **Cross-Cutting:** readiness is the Product Owner's decision; the report never marks a Release Blocker settled or withdrawn (BR-5); every unmet or not-run item is stated, never rounded up (BR-3).
  - [ ] **14.1 Consistency gate and the sanitized bundle**
  - [ ] **14.2 The readiness report and the registry evidence**
  - **Verify (after full parent slice):** VC-14, VC-15 (review of `readiness-report.md` by the Product Owner), VC-11 complete; no test is rerun. Unlocks AC-016 and AC-018.
  - **Show-Runners (after tests pass):** None: no profile is configured and no user-facing change is made.

## Coverage

### Requirements

| Requirement | Slices |
|---|---|
| FR-001, FR-002 | 11, 12 |
| FR-003 | 11, 12 |
| FR-004 | 1, 4, 9, 12 |
| FR-005 | 4, 12 |
| FR-006 | 6, 9, 12 (the existing 48 checks, VC-03, rerun from slice 4 on) |
| FR-007 | 5, 12 |
| FR-008 | 6, 12 |
| FR-009 | 7, 12 |
| FR-010 | 8, 12 |
| FR-011 | 1, 2, 3, 9, 11, 12, 14 |
| FR-012 | 3, 13 |
| FR-013 | 4, 12 |
| FR-014 | 10, 13 |
| FR-015 | 13 |
| FR-016 | 10, 12, 14 |
| FR-017 | 11, 12 |
| FR-018 | 14 |
| NFR-1 | 8, 9, 12 (existing suites in VC-10; integrity oracles of SC-001 to SC-004) |
| NFR-2 | 2, 4 (no new bound; figure recorded), 12 |
| NFR-3 | 3 to 9 (stand-in agent, synthetic projects, no network) |

### Acceptance criteria

| AC | Slices |
|---|---|
| AC-001 | 11, 12 |
| AC-002 | 11, 12 |
| AC-003 | 4, 12 |
| AC-004 | 12 (on the final digest; each of slices 4 to 9 reruns the existing checks) |
| AC-005 | 5, 12 |
| AC-006 | 6, 12 |
| AC-007 | 7, 12 |
| AC-008 | 8, 12 |
| AC-009 | 1, 9, 12 |
| AC-010 | 12 |
| AC-011 | 1, 2, 14 |
| AC-012 | 3, 13 |
| AC-013 | 4, 12 |
| AC-014 | 10, 13 |
| AC-015 | 13 |
| AC-016 | 10, 14 |
| AC-017 | 11, 12 |
| AC-018 | 14 |

### Scenarios and verification checks

| Item | Delivered by | Unlocked (all steps) at |
|---|---|---|
| SC-001 | steps 1: slice 4; 2 and 3: slice 5; 4 and 5: slice 6 | slice 6 |
| SC-002 | slice 7 | slice 7 |
| SC-003 | slice 8 | slice 8 |
| SC-004 | slice 9 | slice 9 |
| SC-005 | steps 1 and 2: slice 4; 3: slice 5; 4: slice 3 | slice 5 |
| SC-006 | slice 13 (the Product Owner's browser) | slice 13 |
| VC-01, VC-02 | 11 (rehearsal), 12 (final) | 12 |
| VC-03 | each of 4 to 9, 11, 12 | 12 |
| VC-04 | one negative test per pass: 4, 5, 6, 7, 8, 9 | 9 |
| VC-05, VC-06 | 10 | 10 |
| VC-07 | 3 | 3 |
| VC-08 | 1 | 1 |
| VC-09 | 4 (mechanism), 12 (final) | 12 |
| VC-10 | 12 | 12 |
| VC-11 | 1, 2, 14 | 14 |
| VC-12 | 11 (rehearsal), 12 (final) | 12 |
| VC-13 | 13 | 13 |
| VC-14, VC-15 | 14 | 14 |

Every `FR-*`, `AC-*`, `SC-*` and `VC-*` has at least one delivering and one verifying slice above. The by-hand and real-agent items (SC-006, VC-13) run only on the final candidate (plan §9.3), the matrix on the rehearsal and the final candidate only with authorization, and the expensive gates once per candidate (plan §9.7).

## Product Owner approval, 2026-12-15

The Product Owner approved all 14 parent slices and their coverage, dependencies, verification gates and approval checkpoints, with these clarifications, applied above:

1. **Slice 1:** the orphaned-process inventory and the separately authorized cleanup come before the expensive baseline test runs. Active, unrelated and uncertain processes are preserved.
2. **Slice 9:** the SIGKILL recovery scenario must not itself leave orphaned test processes. The observed survivors are recorded before the controlled cleanup of processes owned by that test.
3. **Conventions:** a single recorded execution that satisfies several verification requirements is not duplicated; all required coverage and evidence are preserved.
4. **Unchanged:** strict candidate-bound evidence, the two-strike circuit breaker and every Product Owner authorization checkpoint.
5. **Scope:** no functional or visual expansion of Studio.

**Scope amendment 1, 2026-12-15 (slice 1):** the Product Owner explicitly authorized correcting Issue `Q-025` in the existing recording runner, with focused regression tests and the updated exit-code contract, and nothing else of the runner. `Q-018` and `Q-025` stay `Open` pending the Product Owner's review.

Stage boundary: approval does not start Implement. No test, process termination, download, real agent, commit, push or publication was performed at Tasks.

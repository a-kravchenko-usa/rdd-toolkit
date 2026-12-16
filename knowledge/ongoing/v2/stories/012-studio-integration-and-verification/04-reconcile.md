# 012-studio-integration-and-verification: reconciliation and closure report

Reconciled 2026-12-15, after the Product Owner accepted the completed Implementation and the final readiness report. Version `v2` is `In Development`. **This closes the Story. It does not establish release readiness, and it does not establish public distribution readiness.**

## 1. Outcome and the decisions that govern it

- **The final candidate** `rdd-toolkit-0.0.0.tgz`, SHA-256 **`9f44ccfdf7838771dfb90cb551aa624caa3321a574ea0fb5ad5b198de9e48b26`** (926,560 bytes, 205 entries, commit `c881aafbe88fdceed4579505f5e88b43ba13e9f6`, clean tree; statement fingerprint `29d23e67c1fbdefe7f6b0320500dae3f9e841bf7b78229a3d0239bcc1d4e6523`) is **accepted by the Product Owner for internal experimentation and the internal v2 release**. The file is kept outside the repository (`~/rdd-toolkit-evidence/012-final/artifact/rdd-toolkit-0.0.0.tgz`); the sanitized evidence bound to it is [`evidence/9f44ccfd…8b26/`](./evidence/9f44ccfdf7838771dfb90cb551aa624caa3321a574ea0fb5ad5b198de9e48b26/) (52 files); the raw copy stays outside the repository.
- **Outstanding manual and real-agent verification requirements are accepted by Product Owner override** (2026-12-15) as non-blocking for the Story's completion and for internal release eligibility, the Product Owner knowingly accepting the remaining risks. **The override is an acceptance, not a verification:** the execution records say what was and was not run, and no check is shown as passed that was not executed ([§3](#3-verification-evidence-limits-and-unexecuted-checks)).
- **Public distribution readiness is not established** ([readiness-report.md](./readiness-report.md), section 2). **Unresolved Issues and Release Blockers remain unchanged** ([§5](#5-version-registries)); this reconciliation changed the status of none.
- The Story added **no product feature**; **no product defect was found**. Product code was not changed by this Story; its changes are verification tooling, tests, the statement and records.

## 2. Requirement audit

Outcomes: **Implemented** (delivered and verified on its approved oracle), **Partial** (part delivered; the rest dispositioned), **Deferred** (dispositioned by the Product Owner). Evidence: the gate records of the final digest (bundle `records/01…12`, `runs/`), the [implementation log](./03-implementation-log.md), [readiness-report.md](./readiness-report.md) and `tests/status/`.

### Functional requirements

| ID | Outcome | Evidence (slice) |
|---|---|---|
| FR-001 | Implemented | one candidate packed and `verify` passed for its digest (12) |
| FR-002 | Implemented | inventory both ways, exclusions (the hostile fixture and Sandbox are out), policies, bounded scan, statement names no personal path (12) |
| FR-003 | Implemented | offline installation in both modes under a path with spaces and non-ASCII characters, the whole command matrix equal to the repository build, inside the full `npm test` (12) |
| FR-004, FR-005 | Implemented | security and launch pass: 10 checks, including two projects at once and every refusal, with negative tests that remove each refusal (4) |
| FR-006 | Implemented | the earlier 48 installed checks pass inside the 108 of the final `studio` gate (12) |
| FR-007 | Implemented | records pass on a project initialized by the installed `rdd init`; external edit without a restart; unknown for an unknown term, an unreadable hub and a 1 MiB + 1 byte registry (5) |
| FR-008 | Implemented **with a stand-in agent** | commands pass: exact arguments, prompt and working directory; hostile prompt whole and harmless; every refusal starts nothing (6). A Tasks correction (UD-1) records that Studio refuses no command on a Story's stage; no stage-based refusal exists or was added |
| FR-009 | Implemented | archive pass: release delivered; New Story and Release refused with the agent not started; save and recreate read-only, file unchanged (7) |
| FR-010 | Implemented | tree pass: fixture repository (exact listing, difference, confirmed discard of exactly the files shown, a protected file untouched) and a copy without Git (8) |
| FR-011 | Implemented | every defect classified with evidence; **no product defect** ([readiness report §4](./readiness-report.md#4-defects-classifications-and-outcomes-fr-011-vc-11)); `Q-018` leak corrected (test cleanup), `Q-025` found and corrected, timing Issues classified and left Open; no bound weakened (1, 2) |
| **FR-012** | **Partial** | **by test: implemented** (22 cases against a real shell, a real instance and the server's emulator, and the page's link opener; 3). **In a browser: not run** (BH-10 not checked: the fixture was run in the app's Terminal panel, not in a terminal of the Studio page); the browser half is **Deferred by the Product Owner's override** (13) |
| FR-013 | Implemented | five launches, median 94 ms (maximum 103 ms), recorded in `runs/studio.json`; informational, not asserted (4, 12) |
| **FR-014** | **Partial** | a Chrome record bound to the digest exists with a result per item: **Chrome 158.0.8127.108, 7 of 11 items passed as reported by the Product Owner, 4 not checked**; Safari **not checked**; every other browser unverified. The passing oracle (every item) is **not met**; Deferred by override (13) |
| **FR-015** | **Deferred** | the five real-agent smoke checks were **not run**; stated as not run (13); Deferred by override |
| FR-016 | Implemented | the statement (the `studio` sentence, the claims, five disclosures) is consistent with evidence; `consistency` passed (10, 12, 14) |
| FR-017 | Implemented | macOS Node.js 20.19.0, 22.12.0, 24.22.2 and Linux (full, 45 of 45 each, aarch64) with records for the digest (11, 12) |
| FR-018 | Implemented | [readiness-report.md](./readiness-report.md), two levels separately (14) |

### Acceptance criteria

| ID | Outcome | Note |
|---|---|---|
| AC-001, AC-002, AC-003, AC-004 | Implemented | as FR-001 to FR-006 |
| AC-005, AC-006, AC-007, AC-008 | Implemented | as FR-007 to FR-010 (AC-006 with a stand-in) |
| AC-009 | Implemented | one continuous session ends clean on SIGTERM; after SIGKILL a survivor was **recorded first** with its identity and then stopped by the check that owns it (0 of 5 owned processes alive after) |
| AC-010 | Implemented | the full `npm test` on the final digest: **4,789 of 4,789**, none failed (VC-10) |
| AC-011 | Implemented | each FR-011 defect has a classification and outcome |
| **AC-012** | **Partial** | by test yes; by hand in Chrome / Safari **not run**; Deferred by override |
| AC-013 | Implemented | a figure is recorded (median 94 ms) |
| **AC-014** | **Partial** | a Chrome record bound to the digest gives a result for **every** item (7 passed, 4 not checked); Safari stated as not checked; every other browser stated as unverified. The criterion's "pass or fail for every item" is met in form; **no item is shown passed that was not reported passed** |
| AC-015 | Implemented in its alternative form | the criterion allows "stated as not run": each of the five checks is stated **not run**; the checks themselves are Deferred (FR-015) |
| AC-016 | Implemented | consistency gate passed twice on the final digest; the limitations of spec §11 are listed in the disclosures |
| AC-017 | Implemented | each matrix run has a record for the digest |
| AC-018 | Implemented | the report claims **no public release readiness** |

### Scenarios

SC-001 to SC-005 were executed against their approved oracles on the **final digest** (the automated halves; SC-005 step 4 by the hostile-output tests): **Implemented**. **SC-006** (the Product Owner's browser journey): **Partial**: the by-hand record exists, the passing oracle (every item passed) is **not met**; **Deferred by override**. VC-01 to VC-14 hold as recorded; VC-13 (real agent) is **not run**; VC-15 (the report) is for the Product Owner's review, which the Product Owner has given.

### Business rules and non-functional requirements

BR-1 held (a rehearsal candidate preceded the final one; no rehearsal result is cited for it). BR-2 held. **BR-3 held:** every unexecuted check is stated as not run. BR-4: no product correction was needed. BR-5: no Release Blocker designated, withdrawn or settled by the agent. BR-6: P-2 (downloads and matrix) and P-3/P-4 were authorized at the stages that ran them; the real-agent runs and the remaining by-hand items were then not run. BR-7, BR-8 held. NFR-1 (every existing guarantee stays true) held (the full suite passes); NFR-2: no new bound, the readiness figure recorded and not asserted; NFR-3: synthetic projects, a stand-in agent, offline, never Clutchbook.

### Approved changes and deviations (all recorded in the log)

Scope amendment 1 (the recording runner's exit status, `Q-025`); the assertion changes P-A and P-B and the others of the register (entries 1 to 11; entries 7 to 9 were approved **retrospectively**, an **authorization deviation** disclosed and recorded: prior approval of any change to an existing assertion remains required); the Tasks correction on Story stage (UD-1); the Product Owner's decision to proceed without the four by-hand items and the real-agent checks; circuit-breaker stops on slices 3, 4 and 9, each cleared by the Product Owner's direction (on slice 4 a third attempt of three other tests was made after a second failure caused by my own edit slip, disclosed). **Disclosed discrepancies:** the hostile fixture has **22 cases**, not the 28 first reported (a miscount of mine; every test iterates the fixture's own list, so all 22 ran); Studio was once started without `--no-open` and opened the default browser itself; BH-10 was run in the wrong terminal and is recorded not checked.

## 3. Verification, evidence, limits and unexecuted checks

- **Executed on the final digest (local verification, not a release environment):** statement fingerprint, build, pack, `verify`, lint, typecheck, the full `npm test` (4,789 of 4,789), `multi-node` (3 of 3), `linux` (3 of 3 full), `studio` (108 of 108, E4 for the blocked passes), `safeguard`, `consistency` (twice). Gate records 01 to 12 with independently observed exit statuses are in the bundle.
- **Product obligations and reviews:** `PRODUCT_METHODOLOGY.md` holds only its heading, so no Product Methodology obligation applies; `knowledge/fundamental/show-runners/` does not exist, so no independent Show-Runner review applies; the project defines no data classification scheme; the real-agent and by-hand records hold no transcript and no personal path.
- **Unexecuted, never counted as passed:** BH-02, BH-05, BH-06 and BH-10 (Chrome); Safari; the five real-agent checks and the `Q-003` repeat under a temporary directory; the signatures of the downloaded Node.js distributions and container images (checksums and image digests only); Studio on Linux and on any Node.js version other than 24.22.2; Windows. **Hostile output was never run in a browser.**
- **Limits of what was checked:** the stand-in agent stands for the real one only in what Studio sends it; the Linux runs are the command-line matrix only, one architecture, one distribution, one container runtime; the rehearsal candidate has no evidential status.

## 4. Fundamental knowledge updated (verified current state only)

| File | Change |
|---|---|
| [`product/distribution.md`](../../../../fundamental/product/distribution.md) | new section for the final candidate (digest, verified items, the new passes, readiness figure, partial by-hand record, real agent not run, the override and what it does not establish, what the statement says); the platforms table now holds the final candidate's macOS and Linux matrix; "no candidate built" statement corrected; limits (signatures, no real-agent run, partial browser verification); the Story added to the record list |
| [`technical/distribution.md`](../../../../fundamental/technical/distribution.md) | the eleven passes and 108 checks, the seven new passes (modules, inside or outside the block, shared synthetic project, negative tests, the process-listing caveat); `record-browser --items` and the consistency refusal; the new canonical Studio sentence; the state of the final candidate |
| [`product/studio.md`](../../../../fundamental/product/studio.md) | hostile output now **executed by test (22 cases), never in a browser**, `Q-013` now linked to `RB-004` (`RB-002` withdrawn); the partial Chrome record; the installed-product verification paragraph; the readiness time measured (informational); "terminals, guaranteed and tested" worded accordingly |
| [`technical/studio.md`](../../../../fundamental/technical/studio.md) | the hostile-output suites and the installed passes |
| [`testing/test-infrastructure.md`](../../../../fundamental/testing/test-infrastructure.md) | the latest full run on a packaged candidate (4,789); the process-hygiene teardown and its cause (`Q-018`), the runner's exit-status rule (`Q-025`), the hostile-output fixture and tests, the negative-test convention, the `ps` caveat, the flaky-test additions; the by-hand and real-agent items under *Not established* |
| [`README.md`](../../../../fundamental/README.md) | the index line for the distribution document and the verification summary |

Not promoted: the rehearsal's results, the by-hand items not run, the rejected statement wording, the proposed (deferred) automatic registration of `v1` by `rdd init`, and any browser or real-agent result. No change to `AGENTS.md`, the knowledge architecture or Show-Runner principles.

## 5. Version registries

**No status changed by this reconciliation.** Evidence pointers were appended during Implement; stable IDs are preserved.

| ID | Status now | Evidence of this Story |
|---|---|---|
| `Q-003` | Open | real-agent instruction-loading check **not run** |
| `Q-007` | Open | Chrome 158.0.8127.108, 7 of 11 by-hand items passed, 4 not checked; Safari not checked |
| `Q-008` | Open | readiness measured on the final candidate (median 94 ms), informational; the Product Owner decides whether it closes |
| `Q-011`, `Q-012`, `Q-014` | Open (deferred) | classified as contention-sensitive, **not reproduced alone, cause not established**; none recurred in the final full run; bounds untouched |
| `Q-013` | Open (mandatory pre-release obligation) | hostile output verified **by test only**; **not in a browser**; accepted for the internal v2 release by override |
| `Q-018` | Open | leak classified a test defect and corrected; one unexplained `ignore-hup.mjs` survivor remains |
| `Q-023` | Open | the installed records pass delivers the records of a project the installed `rdd init` initialized; settlement is the Product Owner's |
| `Q-024` | Open | outside this Story's scope (public distribution) |
| `Q-025` | **Resolved** (2026-12-15, by the Product Owner, before this reconciliation) | the recording runner's exit status |
| `RB-003` (`Q-023`), `RB-004` (`Q-013`), `RB-005` (`Q-024`) | **Open, as designated** | pointers to the readiness report; `RB-001` Resolved and `RB-002` Withdrawn as before |

**Remaining Release Blockers for version `v2`:** `RB-003`, `RB-004`, `RB-005`. Whether to settle or withdraw any of them for the internal v2 release is the Product Owner's decision (BR-5); finding F-6 behind `RB-005` cannot be waived by an acceptance for public distribution. **No Issue was resolved by the Story's closure** (a closed Story never implies a resolved Issue), and no new Issue was registered.

## 6. Hubs, tags and links

The Story hub's `Relevant tags` already name every canonical Fundamental source the Story changed (`product/distribution.md`, `technical/distribution.md`, `product/studio.md`, `technical/studio.md`, `testing/test-infrastructure.md` and the others it consulted); all resolve. The `6. Reconcile` cell is `Completed` and links this report; the Version Control Hub entry for this Story is `Completed`; the version stays `In Development`. Historical evidence stays in this Story's folder.

## 7. Next

Nothing is committed, pushed or published by this reconciliation. The Product Owner's stated direction (not a claim of this report): release v2 internally, use the installed Toolkit and Studio to build the landing page, begin v3 with the OpenAI Codex and Google Gemini integrations, and turn real-world findings into v3 Stories. **Closure of the Story is not release approval, and the items of [§3](#3-verification-evidence-limits-and-unexecuted-checks) stay unexecuted until someone runs them.**

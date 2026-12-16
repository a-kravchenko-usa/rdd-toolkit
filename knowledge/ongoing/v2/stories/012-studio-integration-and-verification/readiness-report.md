# 012-studio-integration-and-verification: readiness report

Story v2/012, slice 14 (FR-018, AC-018; VC-15). Final candidate **`rdd-toolkit-0.0.0.tgz`, SHA-256 `9f44ccfdf7838771dfb90cb551aa624caa3321a574ea0fb5ad5b198de9e48b26`**, 926,560 bytes, 205 entries, built from commit `c881aafbe88fdceed4579505f5e88b43ba13e9f6` on a clean tree; location `~/rdd-toolkit-evidence/012-final/artifact/rdd-toolkit-0.0.0.tgz` (outside the repository). Sanitized evidence bound to this digest: [`evidence/9f44ccfd…8b26/`](./evidence/9f44ccfdf7838771dfb90cb551aa624caa3321a574ea0fb5ad5b198de9e48b26/) (52 files; raw, unsanitized copy outside the repository until Reconcile). **Every claim below points to evidence for this digest; the rehearsal candidate (`864aa6d2…`) is cited nowhere.**

The two readiness levels are decided and reported separately (spec §3). **This Story declares no public release readiness and publishes nothing.**

## 0. The Product Owner's acceptance override (2026-12-15)

The Product Owner **explicitly accepted, by override, every outstanding manual and real-agent verification requirement** for the **internal v2 release**: they are accepted and non-blocking for Story completion and internal release eligibility, no further manual testing is required, and the Product Owner knowingly accepts the remaining verification risks. This is **not** a public distribution release. The factual execution records are preserved as they are (7 of 11 Chrome items passed as reported, 4 not checked, 5 real-agent checks not run): the override is an acceptance, not a verification, and **no result below was rewritten to "passed"**. The override changes no status of any Issue or Release Blocker: only the Product Owner designates, withdraws or settles them (BR-5), and none of them was changed by this report.

## 1. Local-experiment readiness (the Product Owner, a new project, the locally installed tarball, macOS on Apple silicon, Node.js 24, Chrome)

**Verdict of the evidence: every automated criterion for this level is met on this digest; the by-hand and real-agent criteria are not met by evidence and are accepted by the Product Owner's override.** Eligibility for the internal v2 release therefore rests on the override for those items, not on verification.

| Criterion | Evidence for this digest | Status |
|---|---|---|
| AC-001, AC-002 (FR-001 to FR-003): one candidate, verified; installs offline in both modes and runs the whole command matrix | `verify` (digest, strict reader, safety, inventory 205 entries both ways, exclusions, policies, scan, identity, bundled methodology 2.2.0, closure, statement fingerprint); the full `npm test` includes the installed-package matrix | **Met** |
| AC-003 (FR-004, FR-005): launch and security | `studio` run, security pass: another origin, no, forged and stopped-instance sessions, a reused launch address, an upgrade without the cookie, documents outside the project, two projects at once, both stopping cleanly (10 checks, inside the loopback block) | **Met** (automated) |
| AC-004 (FR-006): the earlier Studio checks | the 48 earlier installed checks inside the 108 of the `studio` run | **Met** |
| AC-005 (FR-007): records | records pass on a project initialized by the installed `rdd init` (delivered values, external edit without restart, unknown term, unreadable hub and oversized registry as unknown) | **Met** (automated) |
| AC-006 (FR-008): commands | commands pass **with a stand-in agent**: exact arguments, prompt and working directory; hostile prompt whole and harmless; every refusal starts nothing | **Met with a stand-in; no real agent** |
| AC-007 (FR-009): release and archive | archive pass: release delivered, New Story and Release refused with the agent not started, save and recreate read-only with the file unchanged | **Met** (automated) |
| AC-008 (FR-010): search and Working Tree with and without Git | tree pass (fixture repository built by the check; copy without Git) | **Met** (automated) |
| AC-009: one continuous session ends clean, a killed one is recoverable | session pass: SIGTERM leaves no process, lock, save temporary or temporary entry; SIGKILL left **one survivor** (a `nohup` program), recorded with its identity first and stopped by the check, 0 of 5 owned processes alive afterwards | **Met; the survivor is a recorded finding, disclosed in the statement** |
| AC-010 (FR-011): the full suite | the full `npm test` on this digest: **4789 of 4789 passed, 0 failed**, commit `c881aafbe88f`, tree `clean` at the run's start (gate 06) | **Met** |
| AC-011 (FR-011): stability classified | see section 4 | **Met** (classified; timing Issues stay Open) |
| AC-012 (FR-012, FR-014): hostile output | **by test: met** (22 cases, a real shell and a real instance, the server's emulator, the page's link opener); **by hand in a browser: not run** (BH-10 not checked; the fixture was run in the app's Terminal panel, not in a terminal of the Studio page) | **Partly met; browser half accepted by override** |
| AC-013 (FR-013): the readiness figure | five launches, first accepted connection 92, 94, 94, 103, 101 ms (median 94, maximum 103), start report median 96 ms (maximum 104) against the reference figure of about 3 s; **informational, not asserted, not in the statement** | **Recorded** |
| AC-014 (FR-014): the by-hand record | Chrome 158.0.8127.108, macOS 27.2.1, arm64: **BH-01, 03, 04, 07, 08, 09, 11 passed; BH-02, 05, 06, 10 not checked**; overall `failed` in the tool's record (it refuses `passed` otherwise); Safari: **not checked**; every other browser: unverified | **Record exists; passing oracle (every item) not met; accepted by override** |
| AC-015 (FR-015): real-agent checks | all five **not run** (stated as such); the `Q-003` repeat under a temporary directory not run | **Not met; accepted by override** |
| AC-016 (FR-016): the statement | `consistency` passed (gates 11 and 12, the second after the browser record was added): every tagged claim is supported by evidence for this digest; the limitations of spec §11 are listed; **no browser is claimed** | **Met** |
| AC-017 (FR-017): the matrix | macOS Node.js 20.19.0, 22.12.0 and 24.22.2 passed; Linux **full** (45 of 45 cases, 0 failed, 0 excluded) for the same three versions, aarch64 Debian 12, command-line matrix only | **Met** |
| AC-018: this report | the two levels below, separately | **Met** |
| Entry needs: `2.2.0` bundled; `Q-023` and `Q-013` verified resolved | `2.2.0` bundled: `verify`. `Q-023`: the installed package delivers records for a project that its `rdd init` initialized (records pass); its status and `RB-003` are the Product Owner's. `Q-013`: **not verified in a browser**; accepted by override | **Partly; accepted by override** |

Does not wait for (spec §3): Safari, migration acceptance.

## 2. Public-distribution readiness

**Not ready, and not claimed.** Meeting section 1 says nothing about this level. Open blockers, unmet criteria and unverified or not-run items:

**Open Release Blockers and their Issues (all `Open`, none changed):**
- **`RB-003`** (Issue `Q-023`): the Product Owner decides its settlement; this Story's evidence is the records pass.
- **`RB-004`** (Issue `Q-013`): hostile output verified **by test only**, never in a browser; the by-hand check was not run.
- **`RB-005`** (Issue `Q-024`): the migration procedure's real-agent acceptance is unfinished, including the open finding **F-6** (a failed security verification), **which a Product Owner acceptance cannot waive for public distribution** (spec §3).

**Unmet criteria:** every Release Blocker settled by the Product Owner; the migration procedure's acceptance complete; the roadmap's release steps 11 to 14 not done (nothing was committed beyond the Product Owner's own commit `c881aafbe88f`, pushed or published).

**Unverified or not run (BR-3), none rounded up:**
- No browser has verified anything: Chrome 158.0.8127.108 passed 7 of 11 by-hand items and 4 were not checked; Safari not checked; every other browser unverified (`Q-007` stays Open).
- Real-agent checks: not run (command in a new session, continued conversation, release letter, effort Change, instruction loading `Q-003`).
- BH-02 (second launch), BH-05 (VoiceOver), BH-06 (stop notice), BH-10 (hostile output in a browser): not checked.
- The Linux run: command-line matrix only, one architecture (aarch64), one distribution (Debian 12), one container runtime (Docker Desktop); **Studio not run on Linux**; no Windows.
- Downloads: the checksums of Node.js 20.19.0 and 22.12.0 matched the official list; **their signatures and the images' signatures were not verified** (the image digests identify the images and are not an authenticity check).
- Studio only under Node.js 24.22.2; terminals only on Apple silicon.
- The timing Issues `Q-011`, `Q-012`, `Q-014` did not recur in the final full run, but their causes are **not established** and they stay Open (spec §2, section 4).
- Detached programs can survive a forced kill of Studio (disclosed).

## 3. What the Product Owner decides next (not decided here)

Whether to settle, withdraw or keep each Release Blocker for the internal v2 release; whether to run the by-hand and real-agent items later (the experiment install and project are kept in `~/rdd-experiment/`, outside the repository); and, much later, public distribution. The Product Owner's stated direction after this Story: complete Story v2/012, release v2 internally, use the installed Toolkit and Studio to build the real landing page, begin v3 (OpenAI Codex and Google Gemini integrations), and turn practical findings into v3 Stories. Real-world use is the next validation phase; **it is not a substitute for the items listed in section 2**.

## 4. Defects, classifications and outcomes (FR-011, VC-11)

**No product defect was found by this Story's checks or by the final candidate's gates.** Every defect found was in tests or test tooling:

| Item | Classification | Outcome |
|---|---|---|
| `Q-018`: 98 orphaned `rdd studio` processes (six tests of `studio-document-scenarios.test.ts` never ended their instance) | **test defect** | corrected in the helper; teardown check added to both suites; accepted by the Product Owner; the unexplained `ignore-hup.mjs` survivor stays Open |
| `Q-025`: `npm test` exited 0 although `vitest` exited non-zero | recording-tool defect | corrected (scope amendment 1), accepted; `Q-025` Resolved |
| Studio timing failures (Ctrl-Z race, the 101 in a port number) | **test defects** | corrected under approved P-A and P-B |
| `Q-011`, `Q-012`, `Q-014`, and the contention-sensitive tests of `FLAKY.md` | environment limit under contention, **cause not established**; not reproduced alone | recorded; bounds untouched; Issues stay Open; no recurrence in the final full run |
| Slice 3 channel test (acknowledgement; observation not settled) | test defect | corrected with approval |
| Defects of new checks in slices 4, 7, 8, 9 (read-only files, a baseline taken too late, a `PATH` without `sandbox-exec`, a path `ps` cannot print, a document check that could not leak) | test-tooling defects | corrected; each pass has negative tests |

## 5. Deviations and corrections to be aware of

- **Authorization deviation:** three existing statement-test expectations were changed before prior approval (register entries 7 to 9); approved retrospectively; prior approval of any change to an existing assertion remains required.
- **Slice 4 and slice 9 attempts:** negative tests failed twice (the breaker), the Product Owner directed the corrections; on slice 4 a third attempt of three other tests was made after a second failure caused by my own edit slip (disclosed).
- **Miscounts and slips corrected:** the hostile fixture has 22 cases, not 28; Studio was started once without `--no-open` and opened the default browser by itself.
- **The by-hand item BH-10** was run in the wrong terminal and is recorded as not checked.

## 6. Evidence index

Gates (records 01 to 12 in the bundle): statement fingerprint `29d23e67…6523`; build; pack; lint; typecheck; `npm-test` 4789 of 4789; `multi-node` 3 of 3; `linux` 3 of 3 full; `studio` 108 of 108; `safeguard`; `consistency` twice. Runs: `node-*.json`, `linux-*.json`, `studio.json`, `browser-chrome.json`. Records outside the bundle: [the log](./03-implementation-log.md), [the by-hand file](../../../../../tests/status/TEST-STATUS-by-hand.md), [the statement proposal](./statement-proposal.md), [the checklist](./by-hand-checklist.md).

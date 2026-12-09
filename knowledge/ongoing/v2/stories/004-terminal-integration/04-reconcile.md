# 004-terminal-integration — Reconciliation

**State: Reconcile `Completed`; the Story is `Reconciled / Closed` for internal development only (2026-12-08).** This is local verification of a development candidate: it is **not** release readiness, Release Blockers `RB-001` and `RB-002` stay open, the full `npm test` of the candidate failed twice and was deferred (not passed), no browser verified the terminal area, and the verification of FR-019 / AC-021 is Partial under the Product Owner's decision of §7 (Issue `Q-013`, a mandatory pre-release obligation linked to `RB-002`).

Sources audited: `01-spec.md` (revision 2), `02-plan.md` (revision 2), `03-tasks.md`, `03-implementation-log.md`, `pa-1-proposal.md`, the implementation (`apps/studio/src/server/terminal/`, `src/page/terminal/`, `src/shared/`, `apps/cli`, `tools/distribution`), the recorded results in `tests/status/TEST-STATUS.md` (the latest rows of this Story's tests: every terminal test last recorded `passed`, except as stated in §5) and the candidate's evidence bundle. Entry gate: Specification, Plan and Tasks approved by the Product Owner; Sandbox `Skipped` (PC-6); Implement `Completed` with all nine parent slices checked (9.5, the optional by-hand browser check, was not requested and stays unchecked); no iteration open; no Show-Runner profile exists, so no independent review applies; `PRODUCT_METHODOLOGY.md` holds no obligation. The version `v2` is `In Development`.

## 1. Outcome in one paragraph

Studio now offers local terminal tabs: the user's own login shell in the project root, any program or agent, no layer between the user and the program, sessions that belong to the instance and survive a page reload, a terminal capability that is never a cookie (closing the cross-port cookie exposure of Story 002 for terminals), and an ending of every session on every ending of Studio, with the limits stated. **25 of 27 functional requirements are Implemented; FR-012 is Partial (Issue `Q-009`) and FR-019 is Partial in its verification (Issue `Q-013`), both accepted by the Product Owner.** The development candidate `3b224b7f…21d3` passed every gate except the full `npm test`, which failed twice on two different timing tests that the Product Owner deferred (Issues `Q-011`, `Q-012`): **no complete passing run is claimed, the candidate is not release-ready, and no browser verified the terminal area.**

## 2. Reality audit

Outcome vocabulary: **Implemented**, **Changed** (delivered differently with documented Product Owner approval), **Partial**, **Deferred / Dropped**. "Evidence" names the tests of `apps/studio/test/` (`terminal-*`, `page/*`, `boundary`), `apps/cli/test/studio-terminal-scenarios.test.ts` (SC-001 to SC-006, 15 tests, last recorded `passed`), and `tools/distribution` as stated.

### 2.1 Functional requirements

| ID | Outcome | Evidence |
|---|---|---|
| FR-001 | Implemented | `terminal-lifecycle` (nothing after start, after `auth`, after a second connection), `page/terminals` (empty state), SC-001 |
| FR-002 | Implemented | `terminal-shell` (resolution order, failure classes, no path in messages), `terminal-session` (login and interactive zsh and bash, canonical root through a link and a relative `--cwd`, first size, root removed means no spawn) |
| FR-003 | Implemented | `terminal-shell` (exact added variables, the locale rule over every combination), `terminal-session` (sentinel and the scan of every value, a multi-byte round trip without a UTF-8 locale) |
| FR-004 | Implemented | `boundary` (no agents import, no program name, no allow-list), SC-001 (the prompt agent and a program unknown to the Toolkit) |
| FR-005 | Implemented | `terminal-protocol`, `page/terminal-protocol` (code-point chunking, the 4 MiB paste bound), `terminal-session` (control characters, split characters, bracketed paste), SC-002 (checksummed paste) |
| FR-006 | Implemented | `terminal-boundary` (safe boundary at every offset), `terminal-restore`, `terminal-stream`, SC-002 (10 MiB checksum; macOS's `CR CR LF` under load is normalized by the oracle, §6 D-9). Limit: the reference emulator is the same library, so this proves faithful transport, not xterm.js's own emulation (PD-14) |
| FR-007 | Implemented | `terminal-protocol` (limits, integers, 50 ms rule), `page/terminals` and `page/terminal-send-paths` (100 ms coalescing), `terminal-session`, SC-002 (burst of 101 sizes, at most 25 applications). Limit: that a zoom or a hidden tab becoming visible triggers a refit is xterm.js's and the browser's behavior (PD-14), not asserted |
| FR-008 | Implemented | `terminal-flow` (every bound at, one below and one above; hysteresis), `terminal-lifecycle` (event-loop delay under 50 ms while 40 MiB flowed), SC-002 (Ctrl-C stopped the flood in about 50 ms). Limit: SC-002 verified a lossless stream with lagging effectively off (§6 D-5) |
| FR-009 | Implemented | `terminal-session` (exit code and signal name, ended state, no restart), `page/terminal-render` |
| FR-010 | Implemented | `terminal-lifecycle` (labels never reused, the limit, a race of eight creations), `page/terminals` |
| FR-011 | Implemented | `terminal-ending` (idleness rule, failed listing asks, the re-check), `terminal-lifecycle`, SC-003 |
| FR-012 | **Partial** | `terminal-restore`, `terminal-pages`, `terminal-stream`, SC-004. The reattached screen equals the live screen only within the serializer's contract; the not-restored list is in `product/studio.md` and asserted by a test. **Missing portion:** scroll region, mouse encoding, cursor visibility and style, character sets, tab stops, the saved cursor, combining characters, underline style and color, OSC 8 hyperlinks, the window title. **Disposition:** accepted for this Story by the Product Owner (plan revision 2 approval, 2026-12-08), not scheduled for a version; Issue `Q-009` |
| FR-013 | Implemented | `terminal-pages`, `terminal-channel`, SC-004 |
| FR-014 | Implemented | `terminal-lifecycle`, SC-005 (SIGINT, SIGTERM, SIGHUP, a second signal, an injected failure) |
| FR-015 | Implemented | SC-005 (after SIGKILL the shell observed the hang-up, a program that ignored it survived and a later launch sent it no signal and recorded nothing) |
| FR-016 | Implemented | `terminal-ending`, SC-003. The ordering changed during Implement (hang up the jobs, then the shell); disclosed and accepted (§6 D-2) |
| FR-017 | Implemented | `terminal-protocol`, `terminal-channel` (the gate first and unchanged, no new route), SC-006 |
| FR-018 | Implemented | `terminal-capability`, `terminal-channel` (cookie-only replay claims nothing, single-use ticket, expiry, reload, second window, restored channel, refused after restart and by another instance), `page/capability-store`, `page/terminal-send-paths`, `server` (the `303`), SC-004, SC-006 |
| FR-019 | **Partial** (verification only; Product Owner decision, §7; Issue `Q-013`) | Verified by guards and unit tests only: no clipboard addon, `registerOscHandler` or OSC 52 in the page sources, no title or bell handler, the link handler (`http` and `https` only, `noopener noreferrer`; `javascript:`, `data:`, `file:` and malformed refused), the notice and identity outside the terminal's element. **Not done:** hostile escape sequences were never executed against an emulator or a rendered page (the plan's mapping lists "hostile output fed to the headless reference changes nothing outside its buffer"). What xterm.js does in a browser is the library's behavior (PD-14). **Disposition:** accepted as Partial by the Product Owner on 2026-12-08, the additional test not to be implemented in this Story; mandatory pre-release security verification obligation linked to `RB-002` |
| FR-020 | Implemented | `page/terminal-render` (notice in the empty state and with terminals, no dismiss control), the `studio.test.ts` help golden, `terminal-statement` (the disclosure opens with the exact `TERMINAL_NOTICE`), one run of `rdd studio --help` |
| FR-021 | Implemented | `boundary` (page and server guards), `page/terminal-send-paths` (only the user's actions and the emulator's replies send) |
| FR-022 | Implemented | `boundary` (no logging or writes in `terminal/`), SC-005 (sentinel secrets absent from output, project, home and reports; the shell's own history is the shell's business, §6 D-8) |
| FR-023 | Implemented | `terminal-unavailable` (each reason class), `terminal-lifecycle`, SC-006 |
| FR-024 | Implemented | the help golden (only the description changed, §6 D-6), the CLI `boundary`, SC-005 (project tree byte-identical, `rdd validate` unchanged, with `.git`, no `git` process) |
| FR-025 | Implemented; **Changed** for its verification environment | the distribution suites (570 of 570), `tools/distribution` installed run, `terminal-statement`; the installed terminal checks ran outside the network block (§6 D-3) |
| FR-026 | Implemented | `page/terminal-render`, `page/terminals`, `page/palette` (layout provisional) |
| FR-027 | Implemented | `product/studio.md` and the `studio-terminal` disclosure (`terminal-statement`) |

### 2.2 Non-functional requirements

| ID | Outcome | Evidence and limits |
|---|---|---|
| NFR-1 | Implemented | guards forbid every network API in `terminal/`; the blocked foundation suites; the installed blocked pass (25 checks) covers the foundation and the observation, **not** the terminals (D-3) |
| NFR-2 | Implemented (statically) | `page-bundle-csp` (headers byte-equal, no construct that `style-src 'self'` or `script-src 'self'` blocks, the transform's match counts). That every supported browser applies `style-src` to constructed stylesheets (R-1) is **unverified** |
| NFR-3 | Implemented | `terminal-flow`, `terminal-protocol`, `terminal-channel`; memory 9.1 MiB for one session at 500 by 200 (an estimate, not a guarantee; ceiling 32 MiB) |
| NFR-4 | Implemented | `terminal-performance` and SC-002, one recorded run each (readiness about 25 ms; echo p95 about 21.6 ms in process, 32 to 33 ms during a flood; grace 1,041 ms; shutdown with sessions about 2 s against 7 s) |
| NFR-5 | Implemented | macOS arm64, Node.js 24.22.2 only, stated exactly; Node.js 20 and 22 and Linux not run |
| NFR-6 | Implemented at markup and logic level | `page/terminal-render`, `page/terminals`, `page/palette`; real-browser accessibility, zoom and VoiceOver unverified (PD-14) |
| NFR-7, NFR-9, NFR-10 | Implemented | the harness guards, the lifecycle tests, the boundary guards |
| NFR-8 | Implemented | `third-party`, `inventory`, `policy`, `assembly`; licenses verified against the upstream tag (F-1) |

### 2.3 Acceptance criteria

Implemented unless stated. Evidence is the verification map of plan §7.4, matched to the tests above.

| AC | Outcome | Note |
|---|---|---|
| AC-001 to AC-006 | Implemented | as the FR rows: FR-001 to FR-005 |
| AC-007 | Implemented | with the PD-14 limit on the shared parser |
| AC-008 | Implemented | with the refit limit of FR-007 |
| AC-009 | Implemented | with the SC-002 limit (D-5) |
| AC-010 to AC-012 | Implemented | |
| AC-013 | **Partial** | the restoration contract (FR-012, `Q-009`, Product Owner decision) |
| AC-014 to AC-020 | Implemented | |
| AC-021 | **Partial** (verification only) | see FR-019 and §7; Issue `Q-013` |
| AC-022, AC-023 | Implemented | |
| AC-024, AC-025 | Implemented | |
| AC-026 | Implemented; **Changed** wording | the help gained the notice and one truthful rewording ("Apart from the terminals you open…"), not only the notice (finding F-4, approved at PA-1, D-6) |
| AC-027 | **Changed** | the installed run's terminal checks ran outside the network block (F-3, approved at PA-1, D-3); the 25 foundation and observation checks ran inside it with the positive control |
| AC-028 | Implemented at markup and logic level | the optional by-hand check was not requested |
| AC-029 | Implemented | |
| AC-030 | Implemented (statically) | R-1 unverified in a browser |
| AC-031 to AC-034 | Implemented | |

### 2.4 Scenarios

| SC | Outcome | Evidence |
|---|---|---|
| SC-001 | Implemented | `studio-terminal-scenarios` SC-001 (starts nothing until asked, a login shell, a fixture agent's prompt answered, independent tabs) |
| SC-002 | Implemented, **Changed** in one respect | faithful input, output and resize under load; the 10 MiB flood ran with the lagging threshold far above its length (D-5), so no process-level flood test with lagging enabled exists (Product Owner decision at PA-1: none to be added) |
| SC-003 | Implemented | confirmation, hang-up, forced kill after about a second, stopped jobs, a detached survivor, an unreliable listing asks |
| SC-004 | Implemented | drop and return, two pages, the most recent active page, a long absence, dropped history reported only when it was |
| SC-005 | Implemented | SIGINT, SIGTERM, SIGHUP, a second signal, an injected failure, SIGKILL, `rdd validate` unchanged, no secret anywhere |
| SC-006 | Implemented | the cookie-only replay, ticket of another instance, hostile messages, a flood, the gate refusals, 16 sessions with four creations for the last slot, capability refused after a restart, ticket expiry, an unavailable facility |

SC-001 to SC-006 all ran outside the loopback-only block (D-3).

## 3. Registries

Issues of `v2`, with the dispositions recorded in `ISSUES.md` and `RELEASE-BLOCKERS.md` (no row was renumbered, deleted or downgraded):

| ID | Status | What changed at this Reconcile |
|---|---|---|
| `Q-009` | Open (deferred out of this Story by the Product Owner) | confirmed by the restoration tests and reported as FR-012 / AC-013 **Partial**; unchanged |
| `Q-010` | Open (deferred to later stabilization by the Product Owner, 2026-12-08) | registered during Implement; unchanged |
| `Q-011` | Open (deferred to pre-release stabilization by the Product Owner) | registered: the terminal memory check's probe timed out once in a full run (cause **not established**) |
| `Q-012` | Open (deferred to pre-release stabilization by the Product Owner) | registered: a Story `v2/003` notification timing test, second occurrence (it was already in `tests/status/FLAKY.md`) |
| `Q-013` | Open; **mandatory pre-release obligation linked to `RB-002`** (accepted as Partial by the Product Owner) | registered at this Reconcile by the Product Owner's decision (§7): FR-019 / AC-021 verification partial; also records that the candidate's "Guaranteed and tested" wording overstates the evidence and must be corrected in the next candidate |
| `Q-007` | Open | pointer added: the terminal area was not checked in any browser either, and R-1 is unverified |
| `Q-003`, `Q-006`, `Q-008` | unchanged | not touched (Q-008, readiness time, is not in this Story's scope) |
| `RB-001` | Open | **unchanged and not settled**: it did not recur in this Story's runs; the two `npm-test` failures are not `RB-001` |
| `RB-002` | Open | pointers added (same as `Q-007`, plus the candidate's failed `npm-test` and the missing Node.js 20, 22 and Linux runs; and the link to `Q-013` as a mandatory pre-release security verification obligation, Product Owner 2026-12-08); unchanged otherwise |

No Release Blocker was designated or withdrawn (only the Product Owner may). Remaining Release Blockers of the version: `RB-001`, `RB-002` (the latter now also carries the `Q-013` obligation).

## 4. Fundamental knowledge synchronized

Updated (verified reality only; speculation, plan alternatives and history stay in Ongoing):

- `product/studio.md`: terminals (what a tab is, starting, tabs, input and output, ended sessions, closing and the two-stage ending, reload and several pages, the restoration contract and its limits, the capability, message discipline and bounds, hostile output by construction with its verification limit, the disclosure notice, the page's area, measured and estimated figures), the launch redirect's fragment, the 64 KiB message size, "only the capability is stored in the browser", the terminal guarantees and non-guarantees (R-12 closed for terminals, still open for the observation), lifecycle with terminals, the verification state stated first and the limitations.
- `technical/studio.md`: dependencies, the 14 terminal modules, the page's terminal modules and the xterm.js transform, the guards, seams and suites.
- `product/cli.md`: the help disclosure and the widened process-execution boundary.
- `product/agent-integrations.md`: Studio starts no agent; the user answers directly.
- `product/distribution.md`, `technical/distribution.md`: the native component and the xterm.js packages, the policies, the 172-entry inventory, the installed terminal checks (outside the block), the vendored closure, the state of the candidate `3b224b7f…21d3` (digest recomputed from the kept file and equal to the recorded one).
- `technical/workspace-architecture.md`, `technical/build-and-tooling.md`: Studio's dependencies, the asserted xterm.js rewrite, the worker cap, the verified-behavior paragraph.
- `testing/test-infrastructure.md`: the terminal fixtures, seams, reference emulator, harness guards, the flaky entries.
- `README.md`: the index and the verification state.
- Also `tests/README.md` (the terminal checks, F-3, F-6, the SC-002 limitation) and `tests/status/FLAKY.md` (two rows: the memory probe and the second watch occurrence).

## 5. Verification, limitations and unresolved items

- **Recorded runs:** `tools/distribution` 570 of 570; `apps/cli` terminal scenarios 15 of 15; full `npm test` ×2 on the candidate: 3,398 executed, 3,397 passed each (failures: the memory probe's timeout, then `packages/core` `observation-watch.test.ts`). The latest row of the memory check is `passed`, the latest row of the watch test is `failed`. **No complete passing run of the repository is claimed.**
- **Independent review:** none applies (no Show-Runner profile exists).
- **Installed run:** 35 of 35 checks (25 blocked, E4; 10 terminal checks unblocked, no isolation claim), a negative test for the terminal checks, consistency passed on the second run (the first stopped for a missing artifact record, a procedural omission).
- **Not verified:** any browser (the terminal area, xterm.js's rendering, keys, focus, zoom, VoiceOver, appearance, R-1); Node.js 20 and 22; Linux; a hostile-output execution (§7); lagging at process level in a flood (separately verified in `terminal-pages` and SC-004).
- **Statement wording that overstates the evidence (recorded at the Product Owner's direction):** the shipped disclosure `studio-terminal` of the candidate `3b224b7f…21d3` says "Guaranteed and tested" for a list that includes "what a program prints cannot run script in the page, navigate it, open a window or read or write the clipboard"; that is supported by construction and guards, **not by executed hostile output**, so the wording overstates the available evidence. **Its correction in the next candidate is required** (the current candidate is not rebuilt for it, and it stays a development candidate). Recorded in `Q-013`.
- **Local verification, not release readiness:** the candidate is a development candidate, not release evidence.

## 6. Deviations from the approved artifacts (all disclosed in the implementation log; approved at PA-1 unless noted)

| # | Deviation | Disposition |
|---|---|---|
| D-1 | The xterm family's contract entries were applied at PA-1, not in slice 1 | approved |
| D-2 | The ending hangs up the jobs before the shell (two stages) | approved |
| D-3 | Terminal scenarios and the installed terminal checks ran outside the loopback-only block (`/bin/ps` cannot run inside `sandbox-exec`) | approved (F-3, with blocked and unblocked evidence kept distinct) |
| D-4 | Resize shares the input rate class | approved |
| D-5 | SC-002 sets the lagging threshold high; no lagging-on flood test | approved (Product Owner: do not add one) |
| D-6 | The help sentence reworded ("Apart from the terminals you open…") | approved (F-4) |
| D-7 | A lone surrogate is refused; a late message for a session another page closed is answered | approved |
| D-8 | Test homes link `.zsh_history` to `/dev/null` | approved |
| D-9 | The flood oracles normalize `CR CR LF`; the memory check runs in its own process | approved |
| D-10 | Contract refinements: `licenseSource` (F-1), call-only `importScripts` (F-2), the helper's executable bit in test code (F-6) | approved |
| D-11 | The `studio` claim sentence and the Studio isolation claim were reworded to separate blocked from unblocked checks (slice 9) | made under F-3's condition; **approved by the Product Owner at Reconcile (2026-12-08)** |

## 7. Product Owner decision on hostile output

Decided on 2026-12-08 at this Reconcile.

**FR-019 / AC-021 (hostile terminal output): the verification is partial.** The plan listed an automated check that hostile output (clipboard and title requests, hyperlink declarations with `javascript:`, `data:` and `file:`, mimicking sequences) fed to the reference emulator changes nothing outside its buffer. It was not implemented, and the implementation log did not disclose its absence. The protections exist and are guarded (FR-019 row), but no test executes a hostile sequence.

**Decision (Option A, with conditions):** FR-019 and AC-021 are accepted as **Partial** (verification only); **Issue `Q-013` is registered and explicitly linked to `RB-002` as a mandatory pre-release security verification obligation**; the additional headless test is **not** implemented in this Story; **deviation D-11 is approved**; the existing candidate's "Guaranteed and tested" wording **overstates the available evidence**, which is recorded here and in `Q-013`, and its correction is **required in the next candidate** (the current candidate is not rebuilt for this); all existing Issues, Release Blockers and verification limitations are preserved; the Story is closed **for internal development only**; only the required consistency check is performed; no further implementation, full test run, browser check, commit, push or publish.

## 8. Closure state

Closed for internal development (2026-12-08): `6. Reconcile` `Completed`, the Story `Reconciled / Closed`, its entry in `v2.md` `Completed`. The only check performed was the required consistency check: the relative links of the touched Fundamental, tracker, hub and report files resolve; the Story hub, this report, `ISSUES.md`, `RELEASE-BLOCKERS.md` and the implementation log agree on every Issue (`Q-009` to `Q-013`), on `RB-001` and `RB-002` (open, unchanged apart from pointers), on FR-012 and FR-019 / AC-013 and AC-021 as Partial, on the deviations and on the failed, deferred `npm-test` gate. Nothing was committed, pushed or published. Closure is not issue closure or release approval.

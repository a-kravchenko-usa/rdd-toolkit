# 003-terminal-activity-colors — Reconcile

Closure audit of Story v3.1.1/003, Terminal Activity Colors, on 2026-12-25. The Product Owner looked at the result, accepted it and directed the closure the same day. Evidence: [03-implementation-log.md](./03-implementation-log.md), `tests/status/TEST-STATUS.md`, `tests/status/TEST-STATUS-by-hand.md`.

## What was built

Every terminal in Studio shows by a soft ring and a word whether something works in it, waits for the user or has finished. The code is in commit `963c1fa`.

## Requirement audit

| Requirement | Outcome | Evidence |
|---|---|---|
| FR-001, FR-002, FR-004, FR-005, FR-007 to FR-011, FR-015, FR-019 | Implemented | `terminal-activity-state`, `-reports`, `-real`; browser SC-001, SC-002 |
| FR-003 (hooks, subagents, background commands) | Implemented | Real `git push` and Claude Code 2.1.358 with a stand-in for its model (by hand record) |
| FR-006 (programs that take the keyboard) | Implemented; **changed in a detail**, approved: "taken" counts only when two answers in a row say it of the same command | Log, Slice 3; `terminal-activity-state` |
| FR-012, FR-016 to FR-018 | Implemented | `tests/browser` `terminal-activity`; `page/terminal-activity-announce`; `porthole-contrast` |
| FR-013, FR-014, FR-021 | Implemented | `page/terminal-activity-seen`; browser SC-004, SC-005 |
| FR-020 | Implemented | `terminal-activity-state`, `-foreground`; SC-004, SC-006 |
| FR-022 | Implemented; **changed**, approved: only the screen moves, the keys and words stay | [Sandbox notes](./02b-sandbox-notes.md#changed-by-the-product-owner-during-implement-2026-12-25); browser test |
| BR-1 to BR-3 | Implemented | State tests; `boundary.test.ts` |
| NFR-1 to NFR-7, NFR-9 | Implemented | Echo p95 0.6 ms with 16 working terminals; `boundary.test.ts`; contract tests; product obligations below |
| NFR-8 | Implemented as stated | Real shells in a Linux arm64 container; real programs on Linux are stated as not verified |

| Criteria | Outcome |
|---|---|
| AC-001 to AC-006, AC-008 to AC-025, AC-027 | Implemented (the tests that [plan section 8.2](./02-plan.md#82-coverage) maps, all passed) |
| AC-007 | Implemented, checked with a stand-in for the model as decided in P-3 |
| AC-026 | Implemented: W-1 to W-6 and the sentence of D-7 are in Fundamental, pages and changelog updated, validator passed |
| SC-001, SC-002, SC-004, SC-005 | Passed in Chromium and WebKit |
| SC-003, SC-006 | Passed with real shells (`terminal-activity-real`) |

Other approved or directed deviations: the message is named `terminal-activity` and carries `there`; Studio answers a program's question as the output arrives, before a page sees it (log, Slices 1, 4 and 5). Nothing was deferred or dropped.

## Verification

- **Full Tests:** 7,997 of 7,998 passed. The one failure, an image-drop test in `tests/browser`, then passed three times alone. **The Product Owner accepted it on 2026-12-25;** it stays recorded in [FLAKY.md](../../../../../tests/status/FLAKY.md).
- **Found and corrected at Reconcile:** `assembly.test.ts` and `publication.test.ts` of `tools/distribution` still expected 284 package files and 208 modules. This Story's four server modules make them 288 and 212, as `inventory.test.ts` already said. Slice 1 missed the two files, and Full Tests leaves them out as complex infrastructure tests. Only these expected numbers and one test title changed. First run: 103 of 104 passed, one number had been overlooked; then all 39 of `assembly.test.ts` passed. Typecheck and lint of `tools/distribution` pass. The record keeps the old title as failed, because the renamed test is a new entry.
- **Not run:** the other complex infrastructure tests, among them those of the installed package. They belong to Release Tests.
- **Show-Runners:** none; no profile is configured.
- **Not verified:** Claude Code with its real model, real programs on Linux, `ssh`, `tmux`, a real screen reader.

## Product obligations

- **PM-1:** the four affected pages were updated in Slice 6 and agree with Fundamental. After the Fundamental changes `impact` names 24 pages. Their check and their digests are left for the one check before the release, by the Product Owner's direction. The Documentation validator passed (120 of 120).
- **PM-2:** no presentation release was produced.
- **PM-3:** the three drafted lines are in the changelog, under New, Changed and Fixed.

## Fundamental knowledge updated

| File | Why |
|---|---|
| `product/studio.md` | W-1 to W-4 and W-6; what the states show, limits and verification; the header, the minimized terminal, the messages, the disclosure's new sentence |
| `product/agent-integrations.md` | W-5; the fixed answer; what was checked with Claude Code |
| `product/visual-world.md` | The ring, the word, the minimized screen |
| `product/cli.md` | The notice's new sentence |
| `technical/studio.md`, `technical/visual-world.md` | The modules, messages, guards and suites; the frame's `activity` |
| `product/distribution.md`, `technical/distribution.md` | 288 files, 212 modules |
| `testing/test-infrastructure.md` | The new suites; the latest Full Tests |

## Trackers

- **Issues:** `Q-091` (two pages and typing, older code) stays `Open`. Nothing else changed.
- **Release Blockers:** none is recorded in v3.1.1.
- **Open Issues of v3.1.1:** `Q-010`, `Q-027`, `Q-039`, `Q-078`, `Q-091`.

Closing this Story says nothing about release readiness. Nothing was pushed.

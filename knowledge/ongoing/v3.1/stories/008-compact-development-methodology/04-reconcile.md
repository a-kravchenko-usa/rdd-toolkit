# 008-compact-development-methodology — Reconcile

Closure audit of Story v3.1/008, Compact Development Methodology, on 2026-12-23. The Product Owner accepted the result and directed the closure. Evidence: [03-implementation-log.md](./03-implementation-log.md), [reverse check](./03a-reverse-check.md), [final reading](./03b-final-reading.md), `tests/status/TEST-STATUS.md`.

## What was built

`DEVELOPMENT_METHODOLOGY.md` is 41% shorter: 58,355 characters instead of 99,162. It still describes every command; the detailed steps are only in the commands, and the migration rules are in `/rdd-migrate`. An agent is told to read a command before doing its work, also when nobody names the command. Three rules were added on the Product Owner's authorization. All of it is in methodology `3.1.0`, which is not published yet.

## Requirement audit

| Requirement | Outcome | Evidence |
|---|---|---|
| FR-001 to FR-003 (the compact core) | Implemented | `core-text` (each of the 16 commands is described); inventory script; reverse check |
| FR-004 to FR-006 (request without a command, project without commands) | Implemented | `core-text`; sessions S1 to S4 and S6 |
| FR-007 to FR-010 (migration) | Implemented | V3 and its pinned digest; `migration-skill`, `record-format`; session S5; slice 9 |
| FR-011 to FR-016 (no rule lost) | Implemented | 1,005 rules, script run again at Reconcile: none missing; 77 differences and the later findings decided by the Product Owner; `references` |
| FR-017 to FR-019 (delivery) | Implemented | Identity `acc879d7…6688` approved before the freeze; the set of file locations unchanged; practice updates; both Skill folders identical (compared again at Reconcile) |
| FR-020 (changelog, Documentation) | Implemented | `CHANGELOG.md`; [documentation-check.md](./documentation-check.md) and [the one at Reconcile](./documentation-check-reconcile.md) |
| FR-021, FR-022 (sessions) | Implemented, with one accepted deviation | Log, slice 7: in S6 the agent named only the `rdd init` form for Claude Code, not both; accepted by the Product Owner |
| FR-023 (*Computer load*) | Implemented | `core-text` (V12) |
| FR-024 (*Separate sessions*) | Implemented | `core-text` (V13) |
| FR-025 (shared working copy) | Changed, with the Product Owner's exact texts | `core-text` (V14); the sentence on who writes the Superstory hub was replaced twice before the freeze (answers before slice 8, finding 92) |
| BR-1 to BR-6 | Implemented | BR-4: `Q-085` was reported, not solved |
| NFR-1 (size) | Implemented | Below 60,000; the table below |
| NFR-2 to NFR-5 | Implemented | S4 and S5 across a shortened context; `rdd validate` before and after; no agent folder in the text; synthetic data only |

| Criteria | Outcome |
|---|---|
| AC-001, AC-002, AC-008, AC-009 | Implemented (inventory, reverse check, final reading) |
| AC-003, AC-012, AC-017 to AC-019 | Implemented (`core-text`, comparisons V12 to V14) |
| AC-004, AC-014 | Implemented, with the accepted deviation in S6 |
| AC-005 to AC-007, AC-010 | Implemented (`superstory-text`, `migration-skill`, `record-format`, `references`, S5) |
| AC-011, AC-016 | Implemented (slice 9) |
| AC-013 | Implemented (the approved entry; the page checks) |
| AC-015 | Implemented (the table below) |

No `SC-*` was planned. Nothing was deferred or dropped.

## Size of the core

| Section | Before | After |
|---|---:|---:|
| Title and introduction | 737 | 1,566 |
| 1. Knowledge structure, hubs, Story structure | 4,406 | 4,261 |
| 1. Superstories | 5,057 | 5,896 |
| 1. Registries, Known Behavior, withdrawal | 4,551 | 4,574 |
| 1. Record contracts | 10,707 | 11,130 |
| 2. Tags and Show-Runners | 1,920 | 1,964 |
| 3. Introduction, Product Methodology | 3,937 | 3,476 |
| 3. Stages 0 to 6 | 12,084 | 8,780 |
| 4. Bug Fix Lifecycle | 7,231 | 4,282 |
| 5. Concurrent development | 2,755 | 3,369 |
| 6. Register, release, rename, boundaries | 8,733 | 3,078 |
| 6. Problem inheritance | 3,872 | 3,217 |
| 7. Migration | 33,172 | 2,762 |
| **Total** | **99,162** | **58,355** |

The estimate was 53,000. The rest are the added rules, the sentences of the decided differences, the pointers added after the sessions and the two migration rules that the Product Owner put back into section 7.

## Verification

- **Reused, as the Product Owner directed.** Full Tests at `e968d73`, clean: 7,845 of 7,847 passed. The two failures are `Q-080` and `Q-086`, which this Story did not cause and the Product Owner left open. `references.test.ts`, which could not be loaded there, was corrected and passed (42 tests). No product code has changed since. The agent sessions were not repeated.
- **Run at Reconcile:** see [Checks before the commit](#checks-before-the-commit).
- **Corrected in the records:** the log counted 10 sessions; the 11 runs are 6 planned, 3 repeats and 2 comparisons on the old text.
- **Show-Runners:** none; no profile is configured. The reverse check and the final reading were made by an independent agent.
- **Not verified:** a real Codex; a session on the frozen bytes (the sessions ran shortly before the last small changes); the offer of separate sessions and the shared working copy with an agent; Linux; complex infrastructure tests other than `matrix.test.ts` and those of the reporter.

## Checks before the commit

| Command | Outcome |
|---|---|
| `turbo run typecheck lint` for `tools/methodology` (the corrected test) and `public-documentation` | passed |
| `npm test -- --workspace public-documentation` (its pages declare changed sources) | 120 passed |
| The inventory script; `verify --development-copy --include-templates`; `diff -r` of the Skill folders | No rule missing; only the two informational templates differ; identical |
| `rdd validate` | 0 errors; no warning about a record; the 26 warnings are the expected ones of this repository's older manifest |

The rest of the Commit Gate is covered by the reused results: since `e968d73` one test file changed, and its result is recorded.

## Product obligations

- **PM-1:** after the Fundamental changes `impact` named 22 pages. Each was checked ([record](./documentation-check-reconcile.md)); none needed a change. All 22 were then verified page by page against the committed sources (`e10cfc0`); `impact` shows no drift, and the Documentation's tests passed again (120 of 120).
- **PM-2:** no presentation release was produced.
- **PM-3:** the approved entry under Changed and two lines under New are in place and still true. No further entry is needed.

## Fundamental knowledge updated

| File | Why |
|---|---|
| `methodology/distributed-methodology.md` | The new identity, the compact core, the three added rules, the place of the migration rules, new checks, evidence and limits |
| `methodology/installed-methodology.md` | Where the detailed steps are; the present warnings of `rdd validate` here. Also three outdated statements: PM-3 was missing, and the acceptance of `rdd-migrate` was called unfinished |
| `product/methodology-updates.md` | The update from `3.0.0` to the present `3.1.0`; an own version of a command; projects without commands |
| `product/agent-integrations.md` | No path under `.claude/` in the rules any more; which sessions ran on which text |
| `technical/build-and-tooling.md` | The build's limit on processor cores; where the test configurations take theirs from |
| `testing/test-infrastructure.md` | The latest Full Tests, the computer load, the new and moved checks |
| `README.md` | The state of `3.1.0` |

`product/project-initialization.md`, `product/project-adoption.md`, `product/public-documentation.md`, `technical/methodology-updates.md` and `technical/project-initialization.md` need no change: no Toolkit behavior changed.

## Trackers

- **Resolved:** `Q-077`, confirmed by the Product Owner.
- **Open, from this Story:** `Q-085` (release and rename change Story 000 without the migration lock) and `Q-086` (managing a launcher in WebKit). `Q-080` also stays open.
- **`Q-076`** stays open; only its link now leads to the new place of the rule.
- **Release Blockers:** none is open in v3.1.
- **Open Issues of v3.1:** `Q-010`, `Q-016`, `Q-018`, `Q-022`, `Q-027`, `Q-039`, `Q-040`, `Q-047`, `Q-070`, `Q-076`, `Q-078`, `Q-080`, `Q-081`, `Q-082`, `Q-084`, `Q-085`, `Q-086`.

## What remains

- Methodology `3.1.0` is not published. This repository's manifest still records `3.0.0`, as the Product Owner directed earlier.
- Sessions that were started before the change keep the old rules; new ones load the new text.
- Nothing was pushed, published or released.

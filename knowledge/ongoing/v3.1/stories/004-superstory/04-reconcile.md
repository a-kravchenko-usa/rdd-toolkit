# 004-superstory — Reconcile

Closure audit of Story v3.1/004, Superstory, on 2026-12-23, at `eff8e8d` and the Reconcile changes. Evidence: [03-implementation-log.md](./03-implementation-log.md), [03-tasks.md](./03-tasks.md), [documentation-check.md](./documentation-check.md), `tests/status/TEST-STATUS.md`, `tests/status/TEST-STATUS-by-hand.md`.

## What was built

Methodology **3.1.0** with **Superstories**, frozen in the repository's bundle (slice 6) and in **no released Toolkit**:

- the rules in `DEVELOPMENT_METHODOLOGY.md` (subsection "Superstories", contract row C10, five pointer sentences) and one sentence in `AGENTS.md` and its template;
- two new Skills, `rdd-superstory` and `rdd-sync-superstory`, and Superstory additions to eleven Skills, each beginning with its condition;
- Core's reading of Superstory hubs and their nested Stories, the `rdd validate` label `Superstory (C10)`, the shipped contract set `3.1.0`;
- the public Documentation's statements that Superstories are **In development**.

Studio's display and commands for Superstories are not part of this Story. The specification keeps its line that no Toolkit release contains this Story without them (Product Owner, 2026-12-23).

## Requirement audit

| Requirement | Outcome | Evidence |
|---|---|---|
| FR-001 to FR-005 (structure, identity, numbering, one level, Sandbox case) | Implemented | Slice 1 text checks; agent steps 1, 2, S1, S2 and the real build |
| FR-006 to FR-011 (the hub, statuses, authority, dependencies, current state, reading the hub first) | Implemented | Slice 1 text checks; steps 7, 10, 11 and the real build; AC-002 after the correction below |
| FR-012 to FR-017 (telling a hub apart, closure, the version's row, no settlement) | Implemented | Slice 2 Core tests (`records-superstory`, 17 tests), slice 6 shipped set; steps 6, 19 (via the real build), S2 |
| FR-018 to FR-024 (the commands) | Implemented | Slice 1 text checks; steps 1, 2, 5, 6, 11, S1, S2, S3 and the real build |
| FR-025 to FR-029 (order of work, pause, document check, dependencies) | Implemented | Steps 3, 4, 8 to 18 and the real build |
| FR-030 (other Stories and unlisted fixes unaffected) | Implemented | The real build implemented the ordinary Story while a part held the place, not refused |
| FR-031 (one chat, any supported agent, no agent-specific feature) | **Partial (verification)** | Implemented in text, which relies on no feature of one agent (text checks). Verified with **Claude Code only**: the three Codex sessions X1 to X3 were dropped by the Product Owner on 2026-12-22 and are not counted as passed |
| FR-032, FR-033 (removal) | Implemented | Step S3 |
| FR-034 to FR-036 (release: stays, moves whole, divided; Copy and Leave) | Implemented | Steps S4 and S5 |
| FR-037 (rename) | Implemented | Step S6 |
| FR-038 to FR-040 (contract, reading, warnings only) | Implemented | Slices 2 and 6: Core and CLI tests; the shipped `3.1.0` set equals the tested data |
| FR-041 (Studio's records message) | Implemented | `apps/studio/test/records.test.ts`, `packages/presentation/test/world/versions.test.ts` |
| FR-042 (turning a Story into a Superstory) | Implemented | Slice 3 text checks; steps V1, V2 |
| BR-1 to BR-4 | Implemented | Text checks; Core reads and enforces nothing; S1 to S5 |
| NFR-1 (unchanged for projects without a Superstory) | Implemented | Step S7; text checks of the conditions; existing CLI scenarios unchanged; Full Tests |
| NFR-2 (growth at most 6,000 characters) | Implemented | 5,996 characters, checked by `superstory-text.test.ts`; existing Superstory wording shortened for the correction without changing a rule (log 4.6) |
| NFR-3 to NFR-5 | Implemented | No sidecar, lock, cache or configuration; project Markdown only |

| Acceptance | Outcome | Evidence |
|---|---|---|
| AC-001, AC-003 to AC-016 | Met | As mapped in the Tasks' coverage table; steps of 4.3, the real build of 4.4, the tests of slices 2, 3 and 6 |
| AC-002 | Met after a correction | Failed twice (the goal and shared decisions were not stated); the Product Owner approved a correction of the text on 2026-12-23 and directed one more attempt; step 7 and the real build's continue session then passed on builds with the frozen rule text |
| AC-017 | Met | Size 5,996 of 6,000; no new kind of file; PM-1 below |

**Not counted as passed:** prepared step 19 (a mistake of its prepared state; its purpose was covered by the real build's last Reconcile) and X1 to X3 (dropped). **Slice 5, the Product Owner's private trial, was cancelled** by the Product Owner on 2026-12-23 and removed from the Tasks: this Story changes only the methodology, and the trial made sense to the Product Owner only together with a visual part, which this Story does not contain. No requirement or criterion depended on it.

## How Superstories were verified, and what was not verified

**Verified with prepared sessions and one small real project, with Claude Code only.** 28 sessions with prepared states (27 passed; step 19 not counted), a real Snake game built from an empty folder in 23 sessions (three parts, an ordinary Story beside them, a real defect fixed; the game's 72 tests and a browser check passed), and two reruns after the correction. Claude Code 2.1.357, headless, on macOS, in disposable synthetic projects outside the repository. Most sessions ran on private build 1, whose rule text preceded the correction; only the two reruns ran on builds with the frozen text.

**Not verified:** with OpenAI Codex; by the Product Owner; on a large or live project. One run per step is a small sample, and compliance rests on written instructions that an agent can fail to follow.

## Verification

- **Slices:** the Onion Testing and Commit Gates of each slice, with failed attempts and their classification, are in the log. No check reached a second failed attempt after the Product Owner's directions, apart from AC-002 before its correction and the stopped slice 2 test, both decided by the Product Owner.
- **Full Tests:** `npm test -- --ordinary` at `3623035`, clean, 12 min 34 s, complex infrastructure tests excluded: 7,497 of 7,499 passed. The two failures were not caused by this Story: the flaky terminal latency test (Issue `Q-014`, its instability accepted by the Product Owner on 2026-12-21) and the environmental `Q-080`, which the Product Owner directed to stay `Open` outside this Story.
- **Show-Runners:** none; no profile is configured and no slice changed a user interface.

## Product obligations

- **PM-1, Public Documentation currency: confirmed.** Slice 7 edited 13 pages, checked the 38 pages whose sources changed and verified them page by page; after Reconcile updated Fundamental, `impact` listed 28 pages, which were checked against the Fundamental changes and verified page by page ([documentation-check.md](./documentation-check.md)); the Documentation validator passed; `impact` shows no drift. Every page that mentions Superstories says that they are In development and in no released version; Platforms and limitations and the Superstories section say that they were verified with Claude Code only, not with OpenAI Codex or on a large project. The term "In development" for this capability was applied on the Product Owner's direction of 2026-12-23; no existing term, restriction or identifier was changed.
- **PM-2:** not applicable; no presentation release was produced.

## Fundamental knowledge updated

| File | Why |
|---|---|
| `methodology/distributed-methodology.md` | Methodology 3.1.0: resources, identities, what it changes, rule sets, location sets, contract sets, its acceptance with its limits |
| `methodology/installed-methodology.md` | The development copy equals 3.1.0; the two new Skills; the repository's manifest stays at 3.0.0 (no `rdd update`, by the Product Owner's direction), with the 23 expected warnings |
| `product/project-validation.md`, `technical/project-validation.md` | Reading Superstory hubs and nested Stories under C10; the label; the versions with contract sets |
| `product/studio.md` | The records message carries nested Stories and no Superstory; no Superstory display |
| `product/methodology-updates.md` | The update ends at 3.1.0 in the development state; counts; the update from 3.0.0 |
| `product/project-initialization.md`, `technical/project-initialization.md` | The initial-version form pinned to 3.1.0, unchanged; 16 Skills |
| `product/distribution.md` | 281 entries and methodology 3.1.0 in the development-state package |
| `product/agent-integrations.md` | No Codex session ran with Superstories |
| `product/public-documentation.md` | The working content differs from `v3.0.0` by the Superstory statements |
| `testing/test-infrastructure.md` | The new suites, the fixture, the freeze's pins and the real-agent harness |
| `README.md` | 3.1.0 is in the development state only, and its verification limits |

## Trackers

- **Issues:** no status changed at closure. `Q-079` was resolved during the Story (slice 2). `Q-080` stays `Open` (environmental, outside this Story). `Q-077` stays `Open`: this Story adds 5,996 characters to the always-loaded methodology, within its approved limit. `Q-014` (v3.0, `Resolved`) is cited for the flaky test.
- **Release Blockers:** none is open in v3.1.
- **Open Issues of v3.1:** `Q-009`, `Q-010`, `Q-016`, `Q-018`, `Q-021`, `Q-022`, `Q-027`, `Q-029`, `Q-032`, `Q-039`, `Q-040`, `Q-041`, `Q-047`, `Q-048`, `Q-070`, `Q-071`, `Q-076`, `Q-077`, `Q-078`, `Q-080`.

## Limitations and what remains

- All verification is local, in the development state; nothing was published, released or installed beyond private builds outside the repository.
- No Toolkit release may contain this Story without Studio's display and commands for Superstories, a separate Story that is not registered.
- This repository's own project stays on methodology 3.0.0 until the Product Owner orders `rdd update`.
- Deeper nesting is a direction of the Product Owner, not a commitment; nothing is planned for it.
- The Snake project, the verification folders and the private builds are kept outside the repository until the Product Owner decides.

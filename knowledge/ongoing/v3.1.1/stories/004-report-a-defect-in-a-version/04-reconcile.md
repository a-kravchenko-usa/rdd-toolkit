# 004-report-a-defect-in-a-version — Reconcile

Closure audit of Story v3.1.1/004, Report a Defect in a Version, on 2026-12-25. Evidence: [03-implementation-log.md](./03-implementation-log.md) and [TEST-STATUS.md](../../../../../tests/status/TEST-STATUS.md).

## What was built

"Report a defect" stands inside each version recorded `In Development` and no longer at Ongoing's root. Its letter, and that of New Story, open with the version's path, so the command names the version. The code is in the working tree on `bae4413`, not committed.

## Requirement audit

| Requirement | Criteria | Outcome | Slice | Evidence |
|---|---|---|---|---|
| FR-001 to FR-003; BR-1, BR-2, NFR-1 | AC-001 to AC-003 | Implemented | 1 | `world/actions`, `world/ongoing`, `page/commands/layout`; SC-001, SC-003 |
| FR-004 | AC-004 | Implemented | 1 | `world/actions`; SC-003 |
| FR-005; NFR-2 | AC-005 | Implemented | 1 | `targets`, `commands/superstory-letter`, `commands-dispatch`, `commands-agents`; SC-001 |
| FR-006; NFR-2 | AC-006 | Implemented | 2 | The same files; SC-002 |
| FR-007 | AC-007 | Implemented | 1, 2 | `page/commands/composer`, `composer-render`, `commands-dispatch`; SC-004 |
| FR-008 | AC-008 | Implemented | 1 | `commands-dispatch`; SC-004 |
| FR-009 | AC-009 | Implemented | 1, 2 | `contract-document`; `CONTRACTS.md` |
| FR-010 | AC-010 | Implemented | 1, 2, Reconcile | Both pages, Fundamental (below), a search of both for the old statements, the Documentation validator |

SC-001 to SC-004 passed in Chromium and WebKit. Details D-1 to D-7 are built as approved. Nothing was changed against the specification, deferred or dropped.

## Verification

- **Full Tests:** 8,008 of 8,017 passed. Eight failures were outdated input in one test file; corrected, all eight pass. One was a time limit in a test this Story does not touch; it passed alone and is in [FLAKY.md](../../../../../tests/status/FLAKY.md). No product code changed after that run.
- **At Reconcile**, after changes to texts only: `contract-document` 13 of 13, the Documentation's `validate` and `real-content` 81 of 81, and the changelog tests of `tools/presentation` and `tools/distribution` passed.
- **Not run:** the listed complex infrastructure tests, except `installed-codex` (7 of 7), which this Story affects. They belong to Release Tests.
- **Show-Runners:** none; no profile is configured. **Sandbox:** skipped by the Product Owner's decision.
- **Not verified:** that a real agent takes the path as the explicitly named version. The Skills were read, and their text accepts it.

## Two texts corrected at Reconcile

- **`CONTRACTS.md`:** the passage on Report a defect stood between two sentences on Rename Version, so the compact form with one field seemed to belong to `rdd-fix`. The order is corrected; no statement changed.
- **`studio/terminals`, the prerequisites:** they named New Story and recording a release as the actions that need a version `In Development`. Report a defect is added.

## Product obligations

- **PM-1:** `studio/terminals` and `studio/visual-world` describe the new behavior and agree with Fundamental. All pages were searched for the three controls; no other page needs a change. After the Fundamental changes the impact check names the same 24 pages as before. Their full check and their digests wait for the one check before the release, by the Product Owner's direction.
- **PM-2:** no presentation release was produced. Landing receives the changed request only with a later one.
- **PM-3:** one entry in the changelog, under Changed.

## Fundamental knowledge updated

| File | Why |
|---|---|
| `product/studio.md` | A defect report and a New Story name their version; the letter, the dispatch check, the choice "Superstory" |
| `product/visual-world.md` | Where Report a defect stands, and the sentence where it is absent |
| `technical/studio.md` | `carriedVersion`, the target of `rdd-fix`, the status check, the empty description |
| `technical/visual-world.md` | How the action is placed and what it requests |
| `testing/test-infrastructure.md` | The latest Full Tests, the suites, and the two test files outside Studio that send a command |

## Trackers

- **Issues:** none registered, resolved or changed by this Story.
- **Release Blockers:** none is recorded in v3.1.1.

Closing this Story says nothing about release readiness. Nothing was committed or pushed.

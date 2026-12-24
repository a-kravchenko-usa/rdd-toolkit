# 006-toolkit-changelog — Reconcile

Closure audit of Story v3.1/006, Changelog of the Toolkit, on 2026-12-23. The Product Owner accepted Implement and directed the closure the same day. Evidence: [03-implementation-log.md](./03-implementation-log.md), [03-tasks.md](./03-tasks.md), [documentation-check.md](./documentation-check.md), `tests/status/TEST-STATUS.md`.

## What was built

`CHANGELOG.md` has its new form and the entries of v3.1. PM-3 keeps it current. An ordinary package is a test build that npm refuses to publish; a publication build and a non-local presentation release stop without a finished section and print it at the end. The changelog travels to the website in the Documentation's archive. The defect `Q-083`, found on the way, is fixed.

## Requirement audit

| Requirement | Outcome | Evidence |
|---|---|---|
| FR-001 to FR-004 (the changelog and its entries) | Implemented | GT-1; slice 1, every entry checked against what was delivered. Two more entries were approved with the invocation of Implement |
| FR-005 (PM-3) | Implemented | MV-3: word for word |
| FR-006 to FR-009 (test build, publication build) | Implemented | UT-2, UT-3, IT-1 to IT-4, MV-1 |
| FR-010 to FR-012 (the check and its messages) | Implemented | UT-1, IT-2, IT-5 |
| FR-013, FR-014 (the printed section; test builds and local artifacts not stopped) | Implemented | UT-4, IT-1, IT-2, IT-5, IT-7 |
| FR-015 to FR-018 (the way to the website) | Implemented | UT-5, IT-5 to IT-8, GT-2, MV-2 |
| BR-1 to BR-4, NFR-1 to NFR-4 | Implemented | Reading of the text; UT-1, UT-5, the boundary and guard tests |

| Criteria | Outcome |
|---|---|
| AC-001 to AC-003 | Implemented (GT-1, MV-3) |
| AC-004 to AC-008 | Implemented (IT-1, IT-3, IT-4, UT-2, UT-3, MV-1) |
| AC-009 to AC-014 | Implemented (UT-1, UT-4, IT-2, IT-5 to IT-8) |
| AC-015, AC-016 | Implemented (GT-2, MV-3; MV-2 in the real tree, after `Q-083`) |

No `SC-*`: development tooling without a user interface. Nothing was changed, deferred or dropped.

## Verification

- **Slices, the Direct Fix and the Commit Gate:** in the log, with every failed attempt and its class.
- **Full Tests** (18:13, before the fix of `Q-083`): 7,721 of 7,722 passed. The one failure is `Q-080`, which the Product Owner placed outside this Story. By the same direction Full Tests is not repeated; the next Story runs it.
- **Show-Runners:** none; no profile is configured.
- **Not verified:** a successful `pack --publication` typed on the command line, and a real non-local release with a changelog. Both need a finished section, which is written before a publication; tests cover them with a changelog of their own.

## Product obligations

- **PM-1:** after the Fundamental changes `impact` named nine pages. Each was checked and none needed an edit ([record](./documentation-check.md)). All nine were then verified page by page against the committed sources (`96809e5`); `impact` shows no drift, and the Documentation's tests passed (120 of 120).
- **PM-2:** no presentation release was produced.
- **PM-3:** this Story needs no entry of its own, and neither does the fix of `Q-083`: a user of the Toolkit cannot notice either.

## Fundamental knowledge updated

| File | Why |
|---|---|
| `product/distribution.md` | The two kinds of build, the changelog, what its check does not judge |
| `technical/distribution.md` | The kind of a build, the check, packing, identity, `consistency`, the refusal probe. Corrected: 281 entries and methodology `3.1.0` with 20 resources, where 279 and `3.0.0` still stood |
| `product/public-documentation.md`, `technical/public-documentation.md` | The changelog in releases, carrying forward, the pre-checks, the new tests |
| `technical/visual-world.md` | Where the shared questions of a Superstory's records are (`Q-083`); the foundation's counts |
| `testing/test-infrastructure.md` | The latest Full Tests; the declared extra read |

## Trackers

- **Issues:** `Q-083` is `Resolved` (registered and fixed here). `Q-080` stays `Open`.
- **Release Blockers:** none is open in v3.1.
- **Open Issues of v3.1:** `Q-010`, `Q-016`, `Q-018`, `Q-022`, `Q-027`, `Q-039`, `Q-040`, `Q-047`, `Q-070`, `Q-076`, `Q-077`, `Q-078`, `Q-080`, `Q-081`, `Q-082`.

## What remains

- Before a version is published, the text under "Unreleased" gets its version and date and the Product Owner approves it (PM-3).
- The website receives the changelog with the next presentation release; showing it is the landing project's work.
- Nothing was pushed, published or released.

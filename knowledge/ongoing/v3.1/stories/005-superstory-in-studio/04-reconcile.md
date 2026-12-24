# 005-superstory-in-studio — Reconcile

Closure audit of Story v3.1/005, Superstory in Studio, on 2026-12-23. Evidence: [03-implementation-log.md](./03-implementation-log.md), [03-tasks.md](./03-tasks.md), [02b-sandbox-notes.md](./02b-sandbox-notes.md), [documentation-check.md](./documentation-check.md), `tests/status/TEST-STATUS.md`. **The Product Owner looked at the Superstory in Studio on the Snake project and accepted it as it is** (2026-12-23).

## What was built

Studio recognizes a Superstory from the project's records, draws it with its flag, its parts list and its paused parts, treats nested Stories as ordinary ones, says calmly when the parts table is out of date, and starts `/rdd-superstory`, `/rdd-sync-superstory` and a new part. The release letter names an unclosed Superstory first. All of it is in the development state and in **no released Toolkit**.

## Requirement audit

| Requirement | Outcome | Evidence |
|---|---|---|
| FR-001, FR-002 (recognition) | Implemented | UT-1, UT-5; slice 1 |
| FR-003 to FR-006 (building, flag, count, closure) | Implemented | UT-3, UT-7; Sandbox approval; comparison with the Sandbox. The flag's print keeps the day's cream at night, by the Product Owner's decision |
| FR-007, FR-008, FR-033 (inside, nested Stories, the paused sign) | Implemented | UT-5 to UT-8; SC-001, SC-003 |
| FR-009 to FR-012 (the hub object) | Implemented | UT-3, UT-6, UT-7 |
| FR-013 to FR-016 (a table out of date) | Implemented | UT-3, UT-4; SC-003 |
| FR-017 to FR-020 (no usable hub) | Implemented | UT-1, UT-5, UT-6; SC-004 |
| FR-021 to FR-028 (commands, letters, checks, names) | Implemented | UT-8, UT-9, UT-11, IT-1; SC-001, SC-002, SC-005 |
| FR-029 (refresh) | Implemented | IT-2 |
| FR-030 (release letter) | Implemented | UT-10 |
| FR-031 (words) | Implemented | UT-6 |
| FR-032 (Sandbox) | Changed | The building was drawn from the Product Owner's description instead of chosen among variants in all states; approved in the Sandbox |
| BR-1 to BR-4 | Implemented | Studio reads and says; UT-1, UT-2 (no annotation is sent) |
| NFR-1, NFR-2 (unchanged projects) | Implemented | GT-2; UT-1. The accepted exception is the choice in the New Story letter |
| NFR-3 to NFR-6 | Implemented | `world-contrast` in both engines, guards, UT-2, UT-8, plan section 2 |

| Acceptance | Outcome | Evidence |
|---|---|---|
| AC-001, AC-003 to AC-018, AC-020 | Met | As mapped in [plan, 7.3](./02-plan.md#73-coverage) |
| AC-002 | Met, changed as FR-032 | [Sandbox notes](./02b-sandbox-notes.md) |
| AC-019 | Met | PM-1 below |

| Scenario | Outcome |
|---|---|
| SC-001 to SC-004 | Implemented; passed in Chromium and WebKit |
| SC-005 | Implemented; failed twice in Chromium at one step, a lost Escape. The cause was proven by a test of its own and fixed, for the Story board too; it then passed in both engines |

Decisions made within the approved scope during slice 3 are in the [log](./03-implementation-log.md#slice-3-the-hub-object-the-quiet-hint-and-the-two-commands).

## Verification

- **Slices and Commit Gate:** in the log, with every failed attempt and its class.
- **Full Tests** at `3a4dd53`, clean, complex infrastructure tests excluded: 7,720 of 7,722 passed. The two failures: `Q-080`, which the Product Owner leaves open without blocking this Story, and SC-005, fixed afterwards. The tests that the fix touches were run again; the whole set was not, by the Product Owner's direction.
- **Reused for this commit:** those results and the runs after the fix. Since those runs only documents have changed. The checks of the public Documentation ran again.
- **Show-Runners:** none; no profile is configured.
- **Not verified:** a real agent started from the new controls, Safari and Chrome themselves, assistive technology, how the movements look.

## Product obligations

- **PM-1: confirmed.** Slice 6 edited seven pages and verified four. After the Fundamental changes `impact` named 19 pages; each was checked and none needed an edit ([record](./documentation-check.md#reconcile-the-fundamental-changes-of-the-story)). All 19 were then verified page by page against the committed sources (`b9b2092`); `impact` shows no drift, and the Documentation's four checks passed (89 tests).
- **PM-2:** no presentation release was produced.

## Fundamental knowledge updated

| File | Why |
|---|---|
| `product/studio.md` | The records message and its reading; twelve commands; the section on Superstories; methodology `3.1.0` among the versions with a contract set |
| `product/visual-world.md` | How a Superstory, its hub, a paused part and a folder without a usable hub look |
| `technical/studio.md`, `technical/visual-world.md` | Targets, checks before a start, modules, identity by path and parent, the boards' shared frame, 42 snapshot rules |
| `technical/build-and-tooling.md`, `testing/test-infrastructure.md` | The new entry sizes; the new suites; what cannot run side by side |
| `product/public-documentation.md`, `README.md` | The pages now describe Studio's part; the verification state |

## Trackers

- **Issues:** no status changed. `Q-081` (the status chip can cover the first path chip) was registered by this Story and stays `Open`. `Q-080` stays `Open`.
- **Release Blockers:** none is open in v3.1.
- **Open Issues of v3.1:** `Q-010`, `Q-016`, `Q-018`, `Q-022`, `Q-027`, `Q-039`, `Q-040`, `Q-047`, `Q-070`, `Q-076`, `Q-077`, `Q-078`, `Q-080`, `Q-081`.

## What remains

- This Story and [004-superstory](../004-superstory/004-superstory.md) ship in the same Toolkit release. Nothing was pushed, published or released.
- The website receives the additions with a later presentation release.

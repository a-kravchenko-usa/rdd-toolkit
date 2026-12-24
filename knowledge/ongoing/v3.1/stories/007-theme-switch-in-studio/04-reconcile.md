# 007-theme-switch-in-studio — Reconcile

Closure audit of Story v3.1/007, Theme switch in Studio, on 2026-12-23. The Product Owner accepted the theme switch, including the wrapped status chips at 800 x 600, and directed the closure. Evidence: [03-implementation-log.md](./03-implementation-log.md), [03-tasks.md](./03-tasks.md), `tests/status/TEST-STATUS.md`.

## What was built

A pill at the top right lets the user choose Light, Dark or Auto. The choice is kept in one small file for the user, applies to every project, and open pages follow it. The first picture already has the right theme. The former theme setting in a project's `.rdd/local.json` is gone.

## Requirement audit

| Requirement | Outcome | Evidence |
|---|---|---|
| FR-001 to FR-005 (the three choices) | Implemented | `theme-light`, `theme-change`; SC-001, SC-002; `theme-editor-dark` for the Source editor |
| FR-006 to FR-012 (the pill) | Implemented | `theme-pill`; SC-005; the comparison with the Sandbox; the Product Owner's acceptance |
| FR-013 to FR-015 (the change) | Implemented | `theme-change`; SC-002 |
| FR-016 to FR-021 (remembering) | Implemented | `theme-file`, `theme-channel`, `theme-guards`, `theme-controller`, `studio-theme-scenarios`; SC-001, SC-003, SC-004, SC-006 |
| FR-022, FR-023 (what is removed) | Implemented | `documents-settings`, `studio-theme-scenarios`, `studio-settings-commands`, `theme-contrast`; SC-006 |
| FR-024 (constitution) | Implemented | The approved text is in `AGENTS.md` §6, word for word, before the code that writes the file |
| FR-025 (texts) | Implemented | Slice 5; the PM-1 checks below |
| BR-1 to BR-3, NFR-1 to NFR-6 | Implemented | As above; `packages/presentation` is unchanged; the Linux run of slices 4 and 5 |

| Criteria | Outcome |
|---|---|
| AC-001 to AC-003 | Implemented (`theme-light`, SC-001) |
| AC-004 | Implemented (SC-001; `theme-editor-dark`, after a fault found and fixed) |
| AC-005 to AC-008 | Implemented (`theme-pill`, SC-005, the Product Owner) |
| AC-009, AC-010 | Implemented (`theme-change`, SC-002) |
| AC-011 to AC-015 | Implemented (SC-001, SC-003, SC-004, SC-006, `theme-file`, `theme-channel`, `studio-theme-scenarios`) |
| AC-016, AC-017 | Implemented (`studio-theme-scenarios`, `studio-settings-commands`; `AGENTS.md`) |
| AC-018 | Implemented (the Documentation's tests; the searches of slice 5 and of this Reconcile) |
| AC-019 to AC-022 | Implemented (`theme-channel`; `theme-contrast`, `theme-change`; the presentation suites; the Linux container) |

| Scenario | Outcome |
|---|---|
| SC-001 to SC-006 | Passed in Chromium and WebKit |

Nothing was deferred or dropped. One oracle was made more exact with the Product Owner's agreement: in SC-005 the objects of the sky must stay usable under the folded pill; they need not be free of any overlap.

## Verification

- **Reused.** No code or test has changed since the last recorded runs (21:04), so their results stand. Full Tests: 7,802 of 7,811 passed; of the nine failures, eight were corrected or passed alone, and one is `Q-080`, which the Product Owner placed outside this Story. By the Product Owner's direction Full Tests is not repeated.
- **Run at Reconcile:** see [Checks before the commit](#checks-before-the-commit).
- **Attempts.** SC-005 failed nine times and SC-001 four times before they passed, almost all by mistakes in the tests; the limit was exceeded once, and the Product Owner allowed the later runs. Details are in the log.
- **Show-Runners:** none; no profile is configured.
- **Not verified:** Safari and Chrome beyond the Product Owner's own trial (browser not stated), a screen reader, a slow computer, and complex infrastructure tests other than those named in the log.

## Checks before the commit

| Command (at most four workers) | Outcome |
|---|---|
| `turbo run typecheck lint --concurrency=4`, `turbo run build --concurrency=4` | passed |
| `public-documentation`, all tests | 120 passed |
| `tools/distribution` and `tools/presentation`, `changelog.test.ts` (the changelog changed) | 39 passed |

Both test runs went through the reporter. The rest of the Commit Gate is covered by the reused results: `packages/core` and the CLI from Full Tests; the Studio page and theme suites, the methodology boundary and the browser scenarios from the runs after its fixes.

## Product obligations

- **PM-1:** after the Fundamental changes `impact` named 22 pages. Each was checked ([record](./documentation-check-reconcile.md)); one sentence of `reference/platforms` was corrected. All 22 were then verified page by page against the committed sources (`d1a9183`); `impact` shows no drift, and the Documentation's tests passed again (120 of 120).
- **PM-2:** no presentation release was produced.
- **PM-3:** one entry under New, in the Product Owner's words, and one under Fixed. The unreadable cursor, selection and find panel were in the published `3.0.0`: at its release commit (`d91f3aa`) the page turned dark at night, the editor had the same light defaults, and no style corrected them. This was read from the code; `3.0.0` was not run.

## Fundamental knowledge updated

| File | Why |
|---|---|
| `product/studio.md` | New section on the theme setting: the file, how it is read and written, its guards and limits, as the constitution's exception requires. The project setting removed |
| `product/visual-world.md` | New section on the pill and the light; "no controls for the time" corrected |
| `product/cli.md` | What `rdd studio` writes |
| `product/distribution.md`, `technical/distribution.md` | 284 files, 208 runtime modules, the installed theme check |
| `technical/studio.md` | New section on the file, service, messages, first picture and page; the old setting removed from the modules, protocol and guards |
| `technical/visual-world.md`, `technical/build-and-tooling.md`, `technical/project-initialization.md`, `technical/workspace-architecture.md` | The wiring of the light, the first-paint script, Core's removed constant |
| `testing/test-infrastructure.md` | The latest Full Tests, the Story's suites, the isolation from the developer's own setting |
| `README.md` | One index line |

## Trackers

- **Issues:** `Q-084` (registered here) and `Q-080` stay `Open`. None was resolved.
- **Release Blockers:** none is open in v3.1.
- **Open Issues of v3.1:** `Q-010`, `Q-016`, `Q-018`, `Q-022`, `Q-027`, `Q-039`, `Q-040`, `Q-047`, `Q-070`, `Q-076`, `Q-077`, `Q-078`, `Q-080`, `Q-081`, `Q-082`, `Q-084`.

## What remains

- `Q-084`: the presentation release records no digest of `first-paint.js`.
- A leftover comment about the old theme setting stands above `limits` in `apps/studio/src/server/documents/index.ts`. It has no effect and goes with the next change of that file.
- Nothing was pushed, published or released.

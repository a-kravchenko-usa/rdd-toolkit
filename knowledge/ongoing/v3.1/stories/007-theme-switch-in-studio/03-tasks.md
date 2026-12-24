# 007-theme-switch-in-studio — Tasks (Vertical Slices)

Specification: [01-spec.md](./01-spec.md). Plan: [02-plan.md](./02-plan.md). Approved drawings: [02b-sandbox-notes.md](./02b-sandbox-notes.md), case `apps/sandbox/src/experiments/04-two-cities/`, route `#/04-two-cities`.

**Approved by the Product Owner on 2026-12-23**, with the time allowance for slice 4 below.

**Before slice 1:** Story [005](../005-superstory-in-studio/005-superstory-in-studio.md) is closed (Product Owner, 2026-12-23). The places the plan marks "after 005" are read again, and what no longer holds goes back to `/rdd-plan`.

**Common to every slice**

- **Data and classifications:** one preference word per user (`light`, `dark`, `auto`). No project data, credential or personal content; no project-defined classification applies.
- **Cross-cutting:** [plan, section 6](./02-plan.md#6-data-and-cross-cutting-obligations). No change in `packages/presentation`. No entry is added to the list of complex tests.
- **The approved look (rule of the Product Owner, 2026-12-23):** the pill, its icons and the change of light are carried over from the Sandbox code (`04-two-cities/theme/`), not redrawn or improved, and compared with the Sandbox before the slice is completed. If something cannot be carried over unchanged, stop and show the Product Owner both. Production never imports the Sandbox.
- **PM-1:** due in slice 5. Slices 1 to 4 run `node tools/presentation/dist/cli.js impact` for the record only; drift is expected there. **PM-2:** no work.
- **Show-Runners:** none in any slice. The surface is user-facing, but no profile is configured (`knowledge/fundamental/show-runners/` does not exist).
- **Checks:** first `npm run typecheck` and `npm run lint`, then the named files. "(new)" is created in that slice. A file the slice does not change and that no longer exists under that name is replaced by its successor, and this is recorded. Browser scenarios run in Chromium and WebKit.

## Slice List

- [x] **1. The first picture is right, and tests are kept away from the developer's setting**
  - **Scope:** The approved text goes into `AGENTS.md` §6 as the very first step ([specification, section 13](./01-spec.md#13-approved-text-for-the-constitution)). `launcher/locations.ts` gets the function for the settings folder; every start of Studio in a test gets a folder of its own, and a guard scans the test harnesses for a start without one. `assets/first-paint.js`, built from `environmentAt`, and the literal `data-theme-choice="auto"` ([plan, section 5](./02-plan.md#5-the-first-picture)); `system` and `prefers-color-scheme` leave the page's styles and code. The new asset enters the package inventory. **To see:** Studio opens in the clock's theme from the first picture, whatever the operating system says.
  - **Dependencies:** None (see "Before slice 1").
  - **Requirements:** FR-018 (Auto), FR-023, FR-024; NFR-2; AC-013 (Auto), AC-017.
  - **Data & Classifications:** As above; nothing is stored yet.
  - **Cross-Cutting:** The security policy is unchanged: a file of Studio's own, no inline code. Nothing writes the settings file in this slice.
  - [x] **1.1 The text in the constitution**
  - [x] **1.2 A settings folder of its own for every test start, and its guard**
  - [x] **1.3 The first-paint script, and `system` removed from the page**
  - **Verify (after full parent slice):** `npm test -- --workspace apps/studio -- test/settings-isolation.test.ts test/page/first-paint.test.ts test/page-build.test.ts test/page-bundle-csp.test.ts test/boundary.test.ts test/documents-settings.test.ts test/page/theme.test.tsx test/page/appearance.test.ts test/page/preview-styles.test.ts test/launcher-record.test.ts` (`settings-isolation` and `page/first-paint` new); `npm test -- --workspace tools/distribution -- inventory assembly` (`assembly` is complex and affected); `npm test -- --workspace tests/browser -- test/theme-first-picture.test.ts` (new; the Auto half of SC-006). The guard reads the harnesses, so the other tests that start Studio run in Full Tests, not here. **Estimate: 6 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured.

- [x] **2. The pill and the light, in one page**
  - **Scope:** `page/theme/`: `light.ts`, `useLight.ts`, `root.ts`, `ThemePill.tsx`, `words.ts` and the page's choice; the wiring of [plan, 2.3](./02-plan.md#23-wiring-after-005); only the city redrawn per frame. The pill's form, place, layers, folding and keyboard ([plan, section 3](./02-plan.md#3-the-pill)), and from the [notes](./02b-sandbox-notes.md#chosen-while-drawing-open-to-change): the icon and fixed width of the button, the filled mark with check, focus on the current choice on opening, the room Studio's pills keep free and their lower line at 640 px and less. The sentence of FR-020 with its 8 seconds. **To see:** all three choices work with the movement; nothing is remembered yet, so the sentence follows every choice. This state is not released.
  - **Dependencies:** 1.
  - **Requirements:** FR-001 to FR-015; BR-2, BR-3; NFR-3, NFR-4, NFR-5; AC-001 to AC-010, AC-020, AC-021.
  - **Data & Classifications:** As above; the choice lives in the page only.
  - **Cross-Cutting:** The Story board uses the final light. Smoothness on a large project (plan risk R-1) is checked here, on a synthetic large project, and the figures are recorded. AC-021: the slice records that `packages/presentation` has no change of this Story.
  - [x] **2.1 The light and its movement** (T-1, T-2)
  - [x] **2.2 The pill, its place and keyboard** (T-4, T-5)
  - [x] **2.3 Wiring, smoothness and the comparison with the Sandbox**
  - **Verify (after full parent slice):** `npm test -- --workspace apps/studio -- test/page/theme test/page/world-layout.test.tsx test/page/attach-render.test.tsx test/page/launcher.test.tsx test/page/appearance.test.ts` (`theme-light`, `theme-change`, `theme-pill`, `theme-contrast` new); `npm test -- --workspace tests/browser -- test/theme-change.test.ts test/theme-pill-place.test.ts test/studio-chips.test.ts test/world-contrast.test.ts` (**SC-002**, **SC-005**; the last two because the chips and the light change). Comparison with the Sandbox, folded and open, both themes, 1440, 900 and 480 px, recorded in the execution record; the Product Owner is shown it for AC-005. **Estimate: 7 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured.

- [ ] **3. The choice is remembered, and open pages follow**
  - **Scope:** `server/theme/`: `file.ts` and `service.ts`, the three messages, the page's side and the first picture's remembered word ([plan, section 4](./02-plan.md#4-the-memory-server) without 4.5). The new server modules enter the package inventory. **To see:** Dark chosen once opens every project dark, open pages follow, and a choice that cannot be remembered says so.
  - **Dependencies:** 2.
  - **Requirements:** FR-016 to FR-021; BR-1; NFR-1, NFR-2; AC-004, AC-011 to AC-015, AC-019.
  - **Data & Classifications:** `theme.json` as in [plan, 4.1](./02-plan.md#41-the-file), outside every project.
  - **Cross-Cutting:** Only `file.ts` touches the file, held by a guard. `theme-set` only after the terminal capability is proved. A link or an unrecognized file is never followed, changed or removed.
  - [x] **3.1 The file** (T-6, T-8)
  - [x] **3.2 Service and messages** (T-7)
  - [x] **3.3 The page's side and the remembered first picture** (T-3)
  - **Verify (after full parent slice):** `npm test -- --workspace apps/studio -- test/theme test/page/theme test/settings-isolation.test.ts test/boundary.test.ts test/page-build.test.ts test/documents-bounds.test.ts` (`theme-file`, `theme-channel`, `theme-guards`, `page/theme-controller` new); `npm test -- --workspace tools/distribution -- inventory assembly`; `npm test -- --workspace tests/browser -- test/theme-dark-everywhere.test.ts test/theme-pages-follow.test.ts test/theme-not-remembered.test.ts test/theme-first-picture.test.ts` (**SC-001**, **SC-003**, **SC-004**, **SC-006**). **Estimate: 7 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured.

- [x] **4. The old setting is gone, proven with the real command, on Linux and installed**
  - **Scope:** [plan, 4.5](./02-plan.md#45-what-is-removed): the settings messages, `server/documents/settings.ts`, `system` in `shared/theme.ts` and Core's `LOCAL_SETTINGS_PATH`; the inventory follows; the installed check `documents-theme-remembered` is replaced by one of the new file. The process test T-9. **To see:** a project with `dark` in `.rdd/local.json` ignores it and keeps the file unchanged.
  - **Dependencies:** 3.
  - **Requirements:** FR-022; NFR-6; AC-011, AC-016, AC-022.
  - **Data & Classifications:** An existing `.rdd/local.json` is neither read, written nor deleted.
  - **Cross-Cutting:** `rdd init`, `adopt`, `validate` and `update` behave as before with and without the file. Tests of the old behavior are changed or removed only where the specification changes it ([plan, 7.2](./02-plan.md#72-tests-by-layer)).
  - [x] **4.1 Removal in Studio and Core**
  - [x] **4.2 The real command** (T-9)
  - [x] **4.3 The installed check and the Linux run**
  - **Verify (after full parent slice):** `npm test -- --workspace packages/core -- file-create-if-absent initialization documents`; `npm test -- --workspace apps/studio -- documents theme boundary` ; `npm test -- --workspace apps/cli -- studio-theme-scenarios studio-document-scenarios documents-integrity studio-settings-commands` (`studio-theme-scenarios` new); `npm test -- --workspace tools/distribution -- installed-studio inventory assembly documents-statement` (complex and affected); `npm run test:linux -- --variant linux-arm64 --workspace apps/studio --workspace apps/cli -- theme-file theme-channel studio-theme-scenarios` (complex; needs Docker; check the recorded counts). **Estimate: 9 minutes**, the least certain one: no recorded duration for the installed check or a filtered Linux run. The Product Owner approved on 2026-12-23: if it takes longer than ten minutes, it may continue up to 25 minutes in total without asking; above that, stop and ask.
  - **Show-Runners (after tests pass):** None: no profile configured.

- [x] **5. The texts say what is true**
  - **Scope:** The help of `rdd studio`, the disclosure `studio-documents`, `PLATFORMS.md`, and the public Documentation: `studio`, `studio/visual-world`, `reference/platforms`, checked `reference/cli` and `reference/project-structure`, and every page the impact check names, each verified with `verify-page` with its record.
  - **Dependencies:** 4.
  - **Requirements:** FR-025; AC-018.
  - **Data & Classifications:** None.
  - **Cross-Cutting:** **PM-1:** impact check, page updates, validator. The section identifier `appearance` stays. Availability terms and publication restrictions are unchanged. Fundamental is left to Reconcile.
  - [x] **5.1 Product texts**
  - [x] **5.2 Public pages and their verification**
  - **Verify (after full parent slice):** `npm test -- --workspace public-documentation`; `npm test -- --workspace apps/cli -- help studio-output`; `npm test -- --workspace tools/distribution -- documents-statement studio-statement policy`; `node tools/presentation/dist/cli.js impact` with no page left due; a search of public pages, disclosures and `PLATFORMS.md` for "no theme" statements and `.rdd/local.json`. No `SC-*`: the slice changes only texts. **Estimate: 4 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured.

## Coverage

| Requirements | Criteria | Slice | Scenarios |
|---|---|---|---|
| FR-024 | AC-017 | 1 | |
| FR-023, FR-018 (Auto) | AC-013 (Auto) | 1 | SC-006, Auto half |
| FR-001 to FR-015 | AC-001 to AC-010, AC-020, AC-021 | 2 (AC-004 completed in 3) | SC-002, SC-005 |
| FR-016 to FR-021 | AC-004, AC-011 to AC-015, AC-019 | 3 | SC-001, SC-003, SC-004, SC-006 |
| FR-022 | AC-016, AC-022, AC-011 (real command) | 4 | |
| FR-025 | AC-018 | 5 | |

**Order:** 1 → 2 → 3 → 4 → 5, then Full Tests. No slice contains a full regression suite or is estimated above ten minutes. The plan's third step (the memory) is divided into slices 3 and 4, so the Linux run stands in slice 4, where the memory is finished. The package inventory changes with the slice that adds or removes a file, not with the texts, because the distribution tests fail otherwise.

## After All Slices
- **Full Tests:** `npm test -- --ordinary`, estimated 14 to 16 minutes (12 min 34 s on 2026-12-23, plus the files of Stories 005 and 007). No approval needed. The documentation-only exception does not apply.

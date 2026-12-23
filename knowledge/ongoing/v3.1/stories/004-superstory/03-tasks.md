# 004-superstory — Tasks (Vertical Slices)

Specification: [01-spec.md](./01-spec.md). Plan: [02-plan.md](./02-plan.md), rule text [02-plan-core-text.md](./02-plan-core-text.md). Sandbox: skipped. The slices follow the order of work the Product Owner set ([plan, section 4](./02-plan.md#4-order-of-work)): D1 to D4 are slices 1 to 4, D5 is slice 5, D6 is slice 6, D7 is slice 7.

**Common to every slice.** Classification: engine and domain work without a user interface, **no `SC-*`** ([plan, section 1](./02-plan.md#1-summary)). **Data & classifications:** project-owned Markdown and contract data only; no personal or sensitive data; no project-defined classification applies ([plan, section 3](./02-plan.md#3-code)). **Show-Runners:** none in any slice: no profile is configured (`knowledge/fundamental/show-runners/` does not exist), and no slice changes a user interface. **PM-2:** not applicable (no presentation release). **PM-1:** due at the slices that change a declared source of a public page; its page updates are slice 7, and slices 1, 2, 3 and 6 run the impact check only to keep the affected-page list current (no page is edited before slice 7, as the plan orders). Onion Testing commands follow [`tests/README.md`](../../../../../tests/README.md#onion-testing-parent-slice); each `npm test` run below is recorded.

## Slice List

- [x] **1. Rules and Skills in the development copy (D1)**
  - **Scope:** The rule text T1 to T3 in `DEVELOPMENT_METHODOLOGY.md` ([core text](./02-plan-core-text.md)); the approved sentence in this repository's `AGENTS.md` ([plan, 2.2](./02-plan.md#22-agentsmd-the-exact-change-approved-2026-12-22)); the two new Skills and the eleven edits of [plan, 2.3](./02-plan.md#23-skills), in `.claude/skills` and `.agents/skills` identically; a new text-check file. The distributed `AGENTS.md` template (`packages/methodology/resources/AGENTS.md.resource`) is **not** changed here: it is a bundled resource, changed in each private build (slice 4) and at the freeze (slice 6). Conversion (T4) is excluded.
  - **Dependencies:** None.
  - **Requirements:** FR-001 to FR-011, FR-013 to FR-037 (as rules and Skill steps), NFR-2, NFR-3, NFR-4; textual part of AC-001, AC-002, AC-004 to AC-013, AC-017.
  - **Data & Classifications:** None.
  - **Cross-Cutting:** NFR-1 (every Skill addition begins with its condition); NFR-2 limit of 6,000 characters, margin 118; Story 001's §7 and `rdd-migrate` byte-unchanged ([plan, 5.3](./02-plan.md#53-story-001)); `rdd-register-version`, `rdd-reconcile-methodology`, `rdd-migrate` untouched. PM-1: run `tools/presentation impact` and record the affected pages; no page edit.
  - [x] **1.1 `DEVELOPMENT_METHODOLOGY.md` T1 and T3, and `AGENTS.md` §3** (T2, the contract row, is written here as text; its agreement with contract data is checked in slice 2)
  - [x] **1.2 `rdd-superstory` (new):** create, change, add, remove, restore, pause; proposal before any write; hub template; nesting refused
  - [x] **1.3 `rdd-sync-superstory` (new):** per-row status from the linked hub, `Closure`, version row, finished lines, report; idempotent; preserves pause, removal and move annotations
  - [x] **1.4 Stage Skills:** the shared sentence in `rdd-specify`, `rdd-plan`, `rdd-sandbox`, `rdd-tasks`, `rdd-implement`, `rdd-reconcile`; `--superstory` in `rdd-register-story` and `rdd-specify`; nested Sandbox path; `rdd-implement` entry step (place, dependencies, document check, one recorded line); `rdd-reconcile` write order
  - [x] **1.5 `rdd-fix`, `rdd-reconcile-fix`, `rdd-release-version`, `rdd-rename-version`**
  - [x] **1.6 Text checks** in a new `tools/methodology/test/superstory-text.test.ts`: shared sentence in every stage Skill; both new Skills refer to the rules instead of repeating them; `AGENTS.md` sentence equals the approved one; size limit; `.claude/skills` equals `.agents/skills`; §7 and `rdd-migrate` unchanged against `3.0.0`
  - **Verify (after full parent slice):** `npm run typecheck`; `npm run lint`; `npm test -- --workspace tools/methodology -- test/superstory-text.test.ts test/record-contracts.test.ts test/record-format.test.ts test/rename-skill.test.ts test/migration-skill.test.ts` (the files that read the development `DEVELOPMENT_METHODOLOGY.md` or the edited Skills); `node tools/presentation/dist/cli.js impact` (PM-1, record only: drift, exit 1, is expected here and is not a failure). No `SC-*` (no E2E). **Estimate: 3 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

- [x] **2. Reading by Core and `rdd validate` (D2)**
  - **Scope:** [Plan, section 3](./02-plan.md#3-code): optional `superstory` in the contract-set type (`packages/methodology/src/records/format.ts`); `readSuperstoryHub`, closure reader and `C10` (`packages/core/src/records/documents.ts`, `values.ts`); Superstory recognition and one level of nested Stories, never in a Story, never deeper, never `000-…` (`read.ts`); exports (`index.ts`, `browser.ts`); label `Superstory (C10)` (`apps/cli/src/commands/validate-output.ts`). The shipped data gains no new set; tests supply it through the existing seams. Records message and Studio unchanged in source.
  - **Dependencies:** 1 (the C10 row the tests compare with).
  - **Requirements:** FR-012, FR-013, FR-014 (reading), FR-038, FR-039, FR-040, FR-041; AC-003, AC-004 (reading), AC-014, AC-015; NFR-1, NFR-4.
  - **Data & Classifications:** Contract data (format type only, no new shipped set). None classified.
  - **Cross-Cutting:** Invariants of [plan, section 3](./02-plan.md#3-code): methodology authority, filesystem truth, shared Core, independent versioning. PM-1: impact check, record only.
  - [x] **2.1 Contract-set type and Core readers**, with tests in a new `packages/core/test/records-superstory.test.ts`: four hub kinds; closure forms; each status with and without annotation; nested folders only in a Superstory, one level, not `000-…`; unreadable and missing nested hubs; earlier contract sets unchanged; validation warnings only
  - [x] **2.2 `rdd validate` label** and CLI tests: C10 wording; warning and exit 0 for a malformed status in the table or a nested hub; unchanged output for existing record fixtures
  - [x] **2.3 Studio and presentation tests:** the records message holds nested Stories and no Superstory; the count of Stories not closed includes a nested one
  - [x] **2.4 Text check:** the C10 row in `DEVELOPMENT_METHODOLOGY.md` agrees with the contract set the tests supply (added to `superstory-text.test.ts`)
  - **Verify (after full parent slice):** `npm run typecheck`; `npm run lint`; `npm test -- --workspace packages/core -- test/records-superstory.test.ts test/records-documents.test.ts test/records-values.test.ts test/records-project.test.ts test/validation-records.test.ts`; `npm test -- --workspace packages/methodology -- test/records.test.ts test/records-entry.test.ts`; `npm test -- --workspace apps/cli -- test/validate-output.test.ts test/validate-scenarios.test.ts`; `npm test -- --workspace apps/studio -- test/records-delivery.test.ts test/records.test.ts`; `npm test -- --workspace packages/presentation -- test/world/versions.test.ts test/world/ongoing.test.ts`; `npm test -- --workspace tools/methodology -- test/superstory-text.test.ts test/record-contracts.test.ts`. No `SC-*`. **Estimate: 6 minutes** (the CLI files start processes).
  - **Show-Runners (after tests pass):** None: no profile configured; Studio's source and display are unchanged.

- [x] **3. Turning a Story into a Superstory (D3, separable)**
  - **Scope:** T4 in `DEVELOPMENT_METHODOLOGY.md` and one conversion section of `rdd-superstory` (both Skill copies). The Product Owner may drop this slice if it endangers v3.1; dropping it removes the section, the sentence and sessions V1 and V2 of slice 4 ([plan, section 4](./02-plan.md#4-order-of-work)).
  - **Dependencies:** 1.
  - **Requirements:** FR-042; textual part of AC-016; NFR-2 (T4 fits the margin).
  - **Data & Classifications:** None.
  - **Cross-Cutting:** Link repair by the rules of `/rdd-rename-version`; Q-047 unchanged. PM-1: impact check, record only.
  - **Verify (after full parent slice):** `npm test -- --workspace tools/methodology -- test/superstory-text.test.ts` (extended: T4 present, conversion section present in both copies, size limit). No `SC-*`. **Estimate: 1 minute.**
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

- [ ] **4. Verification by real agents on a private build (D4)**
  - **Scope:** [Plan, sections 5.1 and 6](./02-plan.md#6-how-the-skills-are-verified). A private build in `~/rdd-private/` (rising numbers, recorded with numbers, resource identity and package checksum in `03-implementation-log.md`), carrying the rules, Skills and the approved `AGENTS.md` template sentence; first, the install check that the two new Skills arrive. One new fixture file in `tools/migration-fixtures`. The 28 sessions with prepared states (6.2 steps 1 to 19, 6.3 S1 to S7, V1, V2; X1 to X3 dropped by the Product Owner on 2026-12-22) and the real build of about 23 sessions (6.4) in `~/rdd-superstory-verify/`. Nothing is deleted there without the Product Owner. Nothing is published.
  - **Dependencies:** 1, 2, 3 (without 3, V1 and V2 are dropped).
  - **Requirements:** Behavior of FR-001 to FR-037, FR-042 by agents; AC-001, AC-002, AC-004 to AC-013, AC-016; FR-031 with Claude Code only (X1 to X3, Codex, dropped by the Product Owner on 2026-12-22: not run and not counted as passed; Reconcile and the public Documentation say that Superstories were not verified with Codex); NFR-1 (S7). Coverage table: [plan, 7.2](./02-plan.md#72-coverage).
  - **Data & Classifications:** Synthetic disposable projects only; transcripts stay outside the repository. None classified.
  - **Cross-Cutting:** Subscription limits only; a plan limit pauses, a separate charge stops everything and asks ([plan, 6.1](./02-plan.md#61-setup)). Two failed attempts of a step stop that line of work; S4 or S5 failing twice stops and asks ([plan, section 4](./02-plan.md#the-most-expensive-requirement)). A correction of a rule or Skill takes the next build number and repeats the text checks of slices 1 to 3 and the dependent steps. Verified by reading only: the five cases at the end of 6.3.
  - [ ] **4.1 Private build and install check** (the two new Skills present; `rdd update` from `3.0.0` to the build's number)
  - [ ] **4.2 Fixture file** for the prepared states of 6.2 and 6.3
  - [ ] **4.3 The 28 sessions** (6.2, 6.3 without X1 to X3), judged as in 6.1
  - [ ] **4.4 The real build** (6.4), including the browser check of the game
  - [ ] **4.5 Report** to the Product Owner: results per step and build, the file to open to play the game
  - **Verify (after full parent slice):** `npm test -- --workspace tools/migration-fixtures -- test/fixtures-content.test.ts test/prepare.test.ts` for the new fixture file; the sessions of 4.3 and 4.4, each judged by (a) permitted files, (b) hub rows, `Closure` and version row read through Core, (c) `rdd validate` without new warnings. No `SC-*`. **Estimate: 1.5 to 4.5 hours** (25 to 85 minutes for 4.3, 1 to 3 hours for 4.4); **approved by the Product Owner on 2026-12-22** ([plan, 7.3](./02-plan.md#73-runs-likely-to-exceed-ten-minutes)).
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

- [ ] **5. Private trial by the Product Owner (D5, repeats)**
  - **Scope:** A private build with this Story and the Studio Story, tried by the Product Owner on their own project; corrections in rounds ([plan, section 4](./02-plan.md#4-order-of-work)). A correction that keeps the approved requirements is made here without a new breakdown; one that changes a requirement goes to the Product Owner first; one to Studio belongs to the Studio Story. Each build takes the next number and is recorded.
  - **Dependencies:** 4, and the Studio Story (not part of this Story; registered only when the Product Owner asks).
  - **Requirements:** Confirmation of AC-001 to AC-016 in real use; NFR-1.
  - **Data & Classifications:** The Product Owner's project stays theirs; nothing of it is copied into this repository.
  - **Cross-Cutting:** `AGENTS.md` of the Product Owner's project changed by hand once ([plan, 5.1](./02-plan.md#51-how-to-install-successive-private-builds)). Implement stays `In Progress` through the trial.
  - **Verify (after each round):** the text checks of slices 1 to 3 (`npm test -- --workspace tools/methodology -- test/superstory-text.test.ts`) and the tests of any changed code by file, as in slice 2; the agent steps of slice 4 that depend on the changed text. The slice is checked only when the Product Owner accepts the trial. No `SC-*`. **Estimate:** under 2 minutes per round for the deterministic checks; repeated agent steps depend on the correction and **are asked each time**.
  - **Show-Runners (after tests pass):** None: no profile configured; Studio's review, if any, belongs to the Studio Story.

- [ ] **6. Freeze of the new methodology version (D6)**
  - **Scope:** [Plan, 5.2](./02-plan.md#52-the-freeze): the candidate's resource identity, structural rule identity and location set shown first; after approval of the number and identities, the resources (including the `AGENTS.md` template sentence), manifest, ledger, rule set, contract set (`superstory` in the shipped data), accepted locations and record, initial-version constant, package inventory (two entries) and integration baseline. Each pinned test expectation changed individually; `apps/cli/test/update-scenarios.test.ts` gets another unknown later number. The Story 001 cut-off question is asked once before the final candidate. This repository's `.rdd/manifest.json` stays at `3.0.0`.
  - **Dependencies:** 5.
  - **Requirements:** FR-038 (shipped); AC-014, AC-017 (no new file kind); NFR-1, NFR-2, NFR-4.
  - **Data & Classifications:** Methodology resources and contract data. None classified.
  - **Cross-Cutting:** Independent versioning; Story 001 unchanged ([plan, 5.3](./02-plan.md#53-story-001)); the `./snapshot` size baseline of `packages/presentation` (ask for a new baseline if exceeded). PM-1: impact check against the frozen resources, record only.
  - **Verify (after full parent slice):** `npm run typecheck`; `npm run lint`; `npm test -- --workspace tools/methodology --workspace packages/methodology` (whole suites, stated reason: the ledger, rule, contract and location gates and the pinned resource checks span the workspace); `npm test -- --workspace packages/core -- test/initial-version.test.ts test/initial-version-git.test.ts test/methodology.test.ts test/records-superstory.test.ts`; `npm test -- --workspace apps/cli -- test/update-scenarios.test.ts test/init.test.ts test/init-output.test.ts test/validate-scenarios.test.ts`; `npm test -- --workspace tools/distribution` for the package inventory (complex; affected). No `SC-*`. **Estimate: 8 to 13 minutes, over ten: presented separately below and asked again at the freeze.**
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

- [ ] **7. Public Documentation (D7, PM-1)**
  - **Scope:** The twelve pages whose statements change and the check of the other affected pages of the 32 ([research notes, section 6](./research-notes.md#6-public-documentation-pm-1)), page by page with `tools/presentation verify-page`; the statement that Superstories exist in the development state and in no published Toolkit. Identifiers of published pages and sections are not removed or renamed.
  - **Dependencies:** 6.
  - **Requirements:** PM-1 part of AC-017.
  - **Data & Classifications:** None.
  - **Cross-Cutting:** PM-1 in full; the Product Owner's decision for any availability term or identifier change. `verify-page` refuses while a declared source has uncommitted changes, so the slice needs the sources committed first; a commit is made only when the Product Owner orders it, with its Commit Gate. Reconcile repeats the impact check after it has updated Fundamental (not part of this slice).
  - **Verify (after full parent slice):** `npm test -- --workspace public-documentation` (whole suite, stated reason: it is the Documentation validator); `node tools/presentation/dist/cli.js impact` shows no drift. No `SC-*`. **Estimate: 2 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured.

## Coverage

| Requirements | Acceptance | Slices |
|---|---|---|
| FR-001 to FR-005 | AC-001 | 1 (text), 4 (1, 2, S1, S2, B) |
| FR-006 to FR-011, FR-031 | AC-002 | 1, 4 (7, 11, B; FR-031 with Claude Code only, X1 to X3 dropped) |
| FR-012, FR-038, FR-039 | AC-003 | 2; 6 (shipped set) |
| FR-013 to FR-017 | AC-004 | 1, 2 (reading), 4 (6, 19, S2, B) |
| FR-018 to FR-020 | AC-005 | 1, 4 (1, S2, B) |
| FR-021, FR-024 | AC-006 | 1, 4 (5, 6, 11, 19) |
| FR-022, FR-023 | AC-007 | 1, 4 (2, S1) |
| FR-025, FR-026, FR-030 | AC-008 | 1, 4 (8, 9, 12, 13, 17, B) |
| FR-027 | AC-009 | 1, 4 (10, 11, 16) |
| FR-028, FR-029 | AC-010 | 1, 4 (3, 4, 13, 15, 16, 18) |
| FR-032, FR-033 | AC-011 | 1, 4 (S3) |
| FR-034 to FR-036 | AC-012 | 1, 4 (S4, S5) |
| FR-037 | AC-013 | 1, 4 (S6) |
| FR-040 | AC-014 | 2, 6 |
| FR-041 | AC-015 | 2 |
| FR-042 | AC-016 | 3, 4 (V1, V2) |
| NFR-1 to NFR-5 | AC-014, AC-017 | 1, 2, 4 (S7), 6 |
| PM-1 | AC-017 | 7 (impact recorded at 1, 2, 3, 6) |

Every `FR-*` and `AC-*` is covered. The plan has no `SC-*`. Slice 5 confirms all criteria in real use and adds none.

## Runs over ten minutes (presented separately)

| Run | Slice | Estimate | Approval |
|---|---|---|---|
| Real-agent sessions (28 plus about 23) | 4 | 1.5 to 4.5 hours | Given 2026-12-22 |
| Repeated agent steps after a correction | 5 | Depends on the correction | Asked each time |
| Freeze checks | 6 | 8 to 13 minutes | Asked at the freeze |

No full regression suite runs at any slice.

## After All Slices

- **Full Tests:** `npm test -- --ordinary`, estimated 12 to 15 minutes (735 s on 2026-12-21). No approval needed.

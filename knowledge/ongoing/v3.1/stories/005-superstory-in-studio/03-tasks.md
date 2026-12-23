# 005-superstory-in-studio — Tasks (Vertical Slices)

Specification: [01-spec.md](./01-spec.md). Plan: [02-plan.md](./02-plan.md). Approved drawings: [02b-sandbox-notes.md](./02b-sandbox-notes.md), case `apps/sandbox/src/experiments/v3.1/005-superstory-in-studio/`.

**Approved by the Product Owner on 2026-12-23**, with the rule on everything visible below.

**Before slice 1:** the [methodology correction](./methodology-correction-paused.md), change 18 included, is applied and its agent checks have passed. It is separate work and no slice of this Story ([specification, section 11](./01-spec.md#11-dependencies)).

**Common to every slice**

- **Data and classifications:** project-relative paths, part numbers, names, statuses and dates of the project's own records. No personal data; no project-defined classification applies ([plan, section 6](./02-plan.md#6-cross-cutting-requirements)).
- **Cross-cutting:** the obligations of plan, section 6. A slice that changes a published member or handler changes `packages/presentation/CONTRACTS.md` with it. Every new object, word and control meets the existing rules for keyboard, focus, contrast and reduced motion in its own slice.
- **Everything visible (rule of the Product Owner, 2026-12-23):** the drawings approved in the Sandbox are carried over from the Sandbox code, not redrawn or improved, and are compared with the Sandbox before a slice is completed. If something cannot be carried over unchanged, stop and show the Product Owner both. The comparison is recorded in the execution record of the slice. Production never imports the Sandbox.
- **PM-1:** due in slice 6. Slices 1 to 5 run `node tools/presentation/dist/cli.js impact` for the record only; drift (exit 1) is expected there. **PM-2:** no work.
- **Entry sizes:** `tests/browser/test/sizes.test.ts` will probably exceed its limits from slice 1 on. As approved ([plan, section 10](./02-plan.md#10-decisions-of-the-product-owner), point 2), new sizes are recorded in slice 6, after the Product Owner has seen them. It is no check of slices 1 to 5.
- **Show-Runners:** none in any slice. The surface is user-facing, but no profile is configured (`knowledge/fundamental/show-runners/` does not exist).
- **Checks:** first `npm run typecheck` and `npm run lint`, then the named files. "(new)" is created in that slice. Browser scenarios run in Chromium and WebKit.

## Slice List

- [x] **1. A Superstory is seen from outside**
  - **Scope:** The records message carries Superstories and the reason for an unusable hub ([plan, 3.1 and 3.2](./02-plan.md#31-the-records-message-packagescoresrcsnapshotmessagets)); the pure module `world/superstory.ts` with count, flag and states in words (3.3); recognition by the parent (2 and 4.1); the building with its flag and the neutral building ([notes](./02b-sandbox-notes.md#the-building-and-its-flag-product-owner-2026-12-23)); the entries' list and captions (4.3). **To see:** Studio shows a Superstory with its flag, one can enter it, and a folder without a usable hub is neutral with the right advice.
  - **Dependencies:** None (see "Before slice 1").
  - **Requirements:** FR-001 to FR-007, FR-017 to FR-020, FR-031, FR-032; NFR-1, NFR-2, NFR-4, NFR-5, NFR-6; AC-001, AC-002, AC-003, AC-004, AC-008, AC-015, AC-016, AC-017, AC-018. AC-002 is fulfilled by the approved Sandbox; the slice ports what was approved.
  - **Data & Classifications:** As above; the message gains the members of plan, 3.1, and nothing else.
  - **Cross-Cutting:** Projects without a Superstory, and projects on methodology `3.0.0`, stay byte for byte the same (GT-2). `rdd validate` is unchanged.
  - [x] **1.1 Message and snapshot rules** (UT-1, UT-2)
  - [x] **1.2 Derived facts and recognition** (UT-3 without differences, UT-5)
  - [x] **1.3 The building with its flag, and the neutral building** (UT-7)
  - [x] **1.4 Words in the entries' list and captions** (UT-6)
  - **Verify (after full parent slice):** `npm test -- --workspace packages/core -- test/records-superstory.test.ts test/snapshot-derive.test.ts test/validation-records.test.ts test/browser-entry.test.ts`; `npm test -- --workspace packages/presentation -- test/snapshot/snapshot.test.ts test/world/superstory.test.ts test/world/ongoing.test.ts test/world/city.test.ts test/world/world.test.tsx test/foundation/superstory.test.tsx test/foundation/objects.test.ts test/contract-document.test.ts test/guards.test.ts` (`world/superstory` and `foundation/superstory` new); `npm test -- --workspace apps/studio -- test/records.test.ts test/records-delivery.test.ts test/snapshot-derivation.test.ts test/page/facts.test.ts test/page/snapshot-drawing.test.tsx`; `npm test -- --workspace tests/browser -- test/world-contrast.test.ts` (extended). No `SC-*` yet: SC-001 and SC-004 need the working nested Story of slice 2. **Estimate: 7 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured.

- [x] **2. Work on a nested Story**
  - **Scope:** Targets with the full nested path, and the checks before a start for a nested and for an ordinary Story ([plan, 5.1 and 5.2](./02-plan.md#51-command-contract)); the name "Story 004/001" (5.3); refresh at any depth of numbered folders (5.4); the existing board, letter and documents for nested Stories; the "paused" banner and its words ([notes](./02b-sandbox-notes.md#the-other-objects-product-owner-2026-12-23), point 3). **To see:** a nested Story is planned, implemented and followed live like any other, and a paused one says so.
  - **Dependencies:** 1.
  - **Requirements:** FR-008, FR-026 (Stories), FR-027, FR-028 (nested Stories), FR-029, FR-031, FR-033; NFR-3, NFR-5; AC-005, AC-012 (nested Stories), AC-013, AC-015, AC-018, AC-020.
  - **Data & Classifications:** As above; the terminal's record holds the target path as today.
  - **Cross-Cutting:** Path shapes are checked before use and folders are examined without following links (plan, section 6, Security). A nested document of a released version stays read-only.
  - [x] **2.1 Targets, checks and names** (UT-11, IT-1)
  - [x] **2.2 Refresh** (IT-2)
  - [x] **2.3 The "paused" banner and words** (UT-6 to UT-8)
  - **Verify (after full parent slice):** `npm test -- --workspace packages/core -- test/targets.test.ts` (new); `npm test -- --workspace packages/agents -- test/invocation-entry.test.ts test/contract-conformance.test.ts`; `npm test -- --workspace packages/presentation -- test/world/superstory.test.ts test/world/ongoing.test.ts test/world/target.test.ts test/foundation/superstory.test.tsx test/commands/commands.test.tsx`; `npm test -- --workspace apps/studio -- test/commands-dispatch.test.ts test/records.test.ts test/documents-paths.test.ts test/page/commands/board.test.tsx test/page/commands/guided.test.ts test/page/terminal-render.test.tsx`; `npm test -- --workspace tests/browser -- test/superstory-nested.test.ts test/superstory-hub-lost.test.ts` (both new): **SC-001, SC-004**. **Estimate: 7 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured.

- [x] **3. The hub object, the quiet hint and the two commands**
  - **Scope:** The hub object ([notes](./02b-sandbox-notes.md#the-other-objects-product-owner-2026-12-23), point 1); differences and the two-minute delay ([plan, 3.3 and 3.4](./02-plan.md#34-the-delay-before-out-of-date-is-shown)); the board with two rows and the handler `superstoryBoard` (4.4; notes, point 4); the command ids `rdd-superstory` and `rdd-sync-superstory` with their letters and checks (5.1, 5.2); the name "Superstory 004" (5.3). **To see:** the hub object lists all parts, says calmly when the table is out of date, and starts the two commands.
  - **Dependencies:** 1, 2.
  - **Requirements:** FR-009 to FR-016, FR-021, FR-022, FR-026 (Superstories), FR-028 (Superstories), FR-031; NFR-3, NFR-6; AC-006, AC-007, AC-009, AC-012, AC-015, AC-016 (a consumer without commands).
  - **Data & Classifications:** As above; the delay is kept in the page's memory only.
  - **Cross-Cutting:** Methodology authority: nothing runs without Send. The count of commands changes from ten to twelve in the two test files that name it ([plan, 7.1](./02-plan.md#71-below-the-browser)).
  - [x] **3.1 The hub object, with few, many and unreadable parts** (UT-7)
  - [x] **3.2 Differences and the delay** (UT-3, UT-4)
  - [x] **3.3 Command ids, checks and the board** (UT-8, UT-11, IT-1)
  - **Verify (after full parent slice):** `npm test -- --workspace packages/agents -- test/invocation-entry.test.ts test/contract-conformance.test.ts test/rename-version-command.test.ts test/claude-code.test.ts test/codex.test.ts`; `npm test -- --workspace packages/presentation -- test/world/superstory.test.ts test/world/superstory-hint.test.ts test/world/world.test.tsx test/foundation/superstory.test.tsx test/commands/superstory-board.test.tsx test/commands/commands.test.tsx test/contract-document.test.ts` (`superstory-hint` and `superstory-board` new); `npm test -- --workspace apps/studio -- test/commands-availability.test.ts test/commands-dispatch.test.ts test/page/commands/board.test.tsx test/page/commands/layout.test.tsx test/page/terminal-render.test.tsx`; `npm test -- --workspace tests/browser -- test/superstory-out-of-date.test.ts test/world-contrast.test.ts` (the first new): **SC-003**. **Estimate: 8 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured.

- [x] **4. Start a part, and start a new Superstory**
  - **Scope:** One New Story action inside a Superstory in development, and its letter with the approved parts without a folder and "Another Story"; the choice "Story" or "Superstory" in a version's New Story letter ([plan, 4.5](./02-plan.md#45-the-letter); [notes](./02b-sandbox-notes.md#the-other-objects-product-owner-2026-12-23), point 4); the checks for both (5.2); the name "New Story in Superstory 004" (5.3). **To see:** the next approved part, or a new Superstory, is started without typing a path.
  - **Dependencies:** 1, 2, 3 (the command ids).
  - **Requirements:** FR-023, FR-024, FR-025, FR-026, FR-028; NFR-1 (the accepted exception), NFR-2, NFR-3; AC-009 (released version), AC-010, AC-011, AC-012, AC-015.
  - **Data & Classifications:** As above; the user's text goes only to the chosen agent, as today.
  - **Cross-Cutting:** Without the installed command the letter stays exactly as it is.
  - [x] **4.1 New Story inside a Superstory** (UT-3, UT-9, IT-1)
  - [x] **4.2 The choice in a version's letter** (UT-9, IT-1)
  - **Verify (after full parent slice):** `npm test -- --workspace packages/presentation -- test/commands/superstory-letter.test.tsx test/commands/commands.test.tsx test/world/superstory.test.ts test/world/actions.test.ts test/world/ongoing.test.ts test/contract-document.test.ts` (`superstory-letter` new); `npm test -- --workspace apps/studio -- test/commands-dispatch.test.ts test/page/commands/composer.test.ts test/page/commands/composer-render.test.tsx test/page/commands/agents.test.tsx`; `npm test -- --workspace tests/browser -- test/superstory-start.test.ts test/superstory-refused.test.ts` (both new): **SC-002, SC-005**. **Estimate: 7 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured.

- [x] **5. The release letter names an unclosed Superstory**
  - **Scope:** `releaseFacts` and `releaseRecorded` ([plan, 4.6](./02-plan.md#46-the-release-letter)). **To see:** the letter begins with "1 Superstory not closed (2 of 4 parts finished); 0 other Stories not completed", and otherwise says exactly what it says today.
  - **Dependencies:** 1.
  - **Requirements:** FR-005 (the same count), FR-030; AC-004 (release letter), AC-014.
  - **Data & Classifications:** None new.
  - **Cross-Cutting:** It only informs and never blocks Send.
  - **Verify (after full parent slice):** `npm test -- --workspace packages/presentation -- test/world/versions.test.ts test/world/superstory.test.ts test/contract-document.test.ts`; `npm test -- --workspace apps/studio -- test/page/commands/release.test.tsx`. No `SC-*`: the plan verifies this statement below the browser (UT-10). **Estimate: 3 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured.

- [ ] **6. Public Documentation and recorded sizes**
  - **Scope:** The affected public pages ([plan, section 6, PM-1](./02-plan.md#6-cross-cutting-requirements)) and every page that `impact` names, each checked against its sources and verified page by page; Superstories stay "In development". The new sizes in `tests/browser/baselines/sizes.json`. **To see:** the pages describe what Studio now shows, and the Product Owner sees the new sizes before they are recorded.
  - **Dependencies:** 1 to 5.
  - **Requirements:** AC-019; the approved decision on sizes (plan, section 10, point 2).
  - **Data & Classifications:** None.
  - **Cross-Cutting:** **PM-1** is fulfilled here and confirmed again at Reconcile, after Fundamental has changed.
  - [ ] **6.1 The pages, their checks and their verification records**
  - [x] **6.2 Measure the sizes, show that the growth is this Story's own code, and wait for the Product Owner before recording them**
  - **Verify (after full parent slice):** `npm test -- --workspace public-documentation -- test/validate.test.ts test/real-content.test.ts test/declarations.test.ts test/inventory.test.ts`; `node tools/presentation/dist/cli.js impact` (no drift, exit 0); `npm test -- --workspace tests/browser -- test/sizes.test.ts`. No `SC-*`: no behavior changes. **Estimate: 4 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured.

## Coverage

| Scenario | Slice |
|---|---|
| SC-001 See a Superstory and work on a nested Story | 2 |
| SC-002 Start an approved part, and a new Superstory | 4 |
| SC-003 A paused part and a table that is out of date | 3 |
| SC-004 The hub disappears and comes back | 2 |
| SC-005 Commands that must not start | 4 |

Below the browser: UT-1, UT-2, UT-5 in slice 1; UT-3 in 1, 3 and 4; UT-4 in 3; UT-6 and UT-7 in 1 to 3; UT-8 in 2 and 3; UT-9 in 4; UT-10 in 5; UT-11 in 2 to 4; IT-1 in 2 to 4; IT-2 in 2; GT-1 and GT-2 in 1, their affected files again in 3 to 5; DOC-1 in 6.

## After All Slices

- **Full Tests:** `npm test -- --ordinary`, estimated 13 to 15 minutes (12 min 34 s on 2026-12-23, plus the new files). No approval needed.

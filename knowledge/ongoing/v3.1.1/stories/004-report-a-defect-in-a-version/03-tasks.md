# 004-report-a-defect-in-a-version — Tasks (Vertical Slices)

**Approved by the Product Owner on 2026-12-25.**

Sources: [specification](./01-spec.md), [plan](./02-plan.md). Sandbox is skipped. No Story 002 slice is implemented at the same time.

After each run, check the recorded test count: a filter that matches nothing passes.

## Slice List

- [x] **1. "Report a defect" stands in its version and names it**
  - **Scope:** plan sections 3.1 to 3.5 for `/rdd-fix`: its target in `command-contract.ts`; `carriedVersion` in `targets.ts`; placement, the `fixes` button and the sentence in `world/ongoing.ts` and `world/city.ts`; the opening text and the empty description in `commands/composer.ts`; the refusal in `server/commands.ts`; the terminal's header in `TerminalCloud.tsx`. Texts: `CONTRACTS.md`, and in `studio/terminals` and `studio/visual-world` what concerns "Report a defect". New browser file `tests/browser/test/version-actions.test.ts`.
  - **Dependencies:** None
  - **Requirements:** FR-001, FR-002, FR-003, FR-004, FR-005, FR-007 (defect), FR-008, FR-009 (defect), FR-010 (defect); BR-1, BR-2, NFR-1, NFR-2; AC-001, AC-002, AC-003, AC-004, AC-005, AC-007 (defect), AC-008, AC-009 (defect), AC-010 (defect)
  - **Data & Classifications:** None
  - **Cross-Cutting:** PM-1: the two pages, with the Documentation validator; digests are not refreshed. PM-2 not applicable. PM-3 and Fundamental at Reconcile. Existing tests change only where they state the old placement, the empty letter or a defect report without a target.
  - [x] **1.1 The target, the carried path and the server's refusals, with their tests**
  - [x] **1.2 Placement, the `fixes` button and the sentence, with their tests**
  - [x] **1.3 The letter and the terminal's header, with their tests**
  - [x] **1.4 Contract, public pages and the browser scenarios**
  - **Verify (after full parent slice):** VC-1 to VC-10 as far as they concern `/rdd-fix`. `npm run typecheck` and `npm run lint`; `npm test -- --workspace packages/core -- targets`; `npm test -- --workspace packages/agents -- rename-version-command invocation-entry`; `npm test -- --workspace packages/presentation -- world/actions world/ongoing world/world.test commands/commands commands/superstory-letter contract-document`; `npm test -- --workspace apps/studio -- commands-dispatch commands-agents commands-continue commands-availability page/commands page/porthole`; `npm test -- --workspace public-documentation -- validate real-content`; `npm test -- --workspace tests/browser -- version-actions world-contrast bc-01`. Unlocks SC-001, SC-003, SC-004. Estimate: 6 minutes.
  - **Show-Runners (after tests pass):** None: the project configures no profile.

- [x] **2. New Story names its version**
  - **Scope:** plan sections 3.1, 3.3, 3.4 and 3.5 for the letter at a version's `stories/` level: `carriedVersion` for `/rdd-specify` and `/rdd-superstory`, the opening text, the empty description in the letter and on the server, the choice "Story" or "Superstory". Texts: `CONTRACTS.md`, and in `studio/terminals` what concerns New Story. SC-002 joins `version-actions.test.ts`.
  - **Dependencies:** 1
  - **Requirements:** FR-006, FR-007 (New Story), FR-009 (New Story), FR-010 (New Story); NFR-2; AC-006, AC-007 (New Story), AC-009 (New Story), AC-010 (New Story)
  - **Data & Classifications:** None
  - **Cross-Cutting:** PM-1: `studio/terminals`, with the validator. PM-2 not applicable. PM-3 and Fundamental at Reconcile. New Story inside a Superstory must send exactly what it sends today.
  - **Verify (after full parent slice):** VC-3 to VC-6, VC-8 and VC-9 as far as they concern New Story. `npm run typecheck` and `npm run lint`; `npm test -- --workspace packages/core -- targets`; `npm test -- --workspace packages/presentation -- commands/commands commands/superstory-letter contract-document`; `npm test -- --workspace apps/studio -- commands-dispatch commands-agents commands-initial-version page/commands`; `npm test -- --workspace public-documentation -- validate real-content`; `npm test -- --workspace tests/browser -- version-actions superstory-start`. Unlocks SC-002. Estimate: 4 minutes.
  - **Show-Runners (after tests pass):** None: the project configures no profile.

## After All Slices

- **Full Tests:** `npm test -- --ordinary`, about 22 minutes (measured on 2026-12-25). Not a slice check, and it needs no approval.
- **Reconcile:** Fundamental (the rest of FR-010 and AC-010), the repeated impact check (PM-1) and the changelog entry (PM-3).
- **Not covered by any slice, as the plan says:** a real agent taking the path as the named version.

## Coverage

| | Slice 1 | Slice 2 |
|---|---|---|
| FR | 001 to 005, 007 to 010 | 006, 007, 009, 010 |
| AC | 001 to 005, 007 to 010 | 006, 007, 009, 010 |
| SC | 001, 003, 004 | 002 |
| PM-1 | both pages | `studio/terminals` |

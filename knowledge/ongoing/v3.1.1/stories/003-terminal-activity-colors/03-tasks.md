# 003-terminal-activity-colors — Tasks (Vertical Slices)

Sources: [specification](./01-spec.md), [plan](./02-plan.md), [Sandbox decisions](./02b-sandbox-notes.md#approved-appearance). No Story 002 slice is implemented at the same time.

New test files are named `terminal-activity*`, so that one filter selects them: `apps/studio/test/terminal-activity-{state,foreground,real,reports}.test.ts`, `apps/studio/test/page/terminal-activity-seen.test.ts`, `tests/browser/test/terminal-activity.test.ts`. After each run, check the recorded test count: a filter that matches nothing passes.

## Slice List

- [x] **1. An ordinary command shows "Working" and "Done"**
  - **Scope:** plan sections 3.1, 3.2, 3.4, 3.5 (the `activity` message), 4 and 5 (words, no dot): `server/terminal/activity/{foreground,state,watcher}.ts`, the message to the page and its state map, `TerminalActivity` in the presentation package, the ring, colors, pill and pulse, the minimized word and the minimized header, `headingOf`; `boundary.test.ts`, tests that expect "Running" and the dot, `inventory.json`, `CONTRACTS.md`.
  - **Dependencies:** None
  - **Requirements:** FR-001, FR-003 (a hook), FR-004, FR-005, FR-006, FR-007, FR-011, FR-012, FR-016, FR-020, FR-022; AC-001, AC-002, AC-003, AC-004, AC-005, AC-010, AC-011, AC-018, AC-025, AC-027
  - **Data & Classifications:** the state of a terminal, in memory. No classification (plan section 7).
  - **Cross-Cutting:** no names of programs, no storage or log, the two literal paths (AC-022); distribution inventory; NFR-7. PM-1: `Cloud.tsx` and Studio files are sources of public pages, updated in Slice 6.
  - [x] **1.1 Observation and state in the server, with their unit tests**
  - [x] **1.2 The message and the page's state**
  - [x] **1.3 Ring, pill, pulse, minimized word and header in the presentation package**
  - [x] **1.4 Studio's header words; real-shell and browser tests**
  - **Verify (after full parent slice):** `npm run typecheck` and `npm run lint` for `apps/studio`, `packages/presentation`, `tests/browser`; `npm test -- --workspace apps/studio -- terminal-activity boundary.test terminal-channel terminal-protocol page/terminals page/terminal-render page/attach-render page/porthole slim-cloud`; `npm test -- --workspace packages/presentation -- test/windows contract-document entries guards`; `npm test -- --workspace tests/browser -- terminal-activity windows-interface terminal-rename smart-placement`; `npm test -- --workspace tools/distribution -- inventory`. No scenario is complete yet: SC-001 and SC-003 need Slice 3. Estimate: 6 minutes.
  - **Show-Runners (after tests pass):** None: the project configures no profile.

- [x] **2. A program's own report: "Your turn", "Done, with error"**
  - **Scope:** plan section 3.3 and the report rules of 3.2 and 3.4: `server/terminal/activity/reports.ts`, the two emulator handlers and the fixed answer in `session.ts`, precedence, records, end of a report, the waiting and failed states in the message and the header; `inventory.json`.
  - **Dependencies:** 1
  - **Requirements:** FR-001, FR-002, FR-003 (subagents, background commands), FR-008, FR-009, FR-010, FR-019 (reported error); AC-006, AC-008, AC-009, AC-017 (reported error), AC-020, AC-021, AC-022
  - **Data & Classifications:** record ids and states, in memory; a report's text is checked and thrown away.
  - **Cross-Cutting:** NFR-3 (untrusted input), NFR-4, NFR-5; the guard against program and agent names; P-1's documented gap.
  - [x] **2.1 Reading reports, with unit tests**
  - [x] **2.2 The handlers and the answer**
  - [x] **2.3 Precedence, waiting and failed, up to the header**
  - **Verify (after full parent slice):** `npm run typecheck` and `npm run lint` for `apps/studio`, `tests/browser`; `npm test -- --workspace apps/studio -- terminal-activity terminal-channel terminal-session terminal-hostile-output automatic-responses terminal-restore page/terminals page/terminal-render`; `npm test -- --workspace tests/browser -- terminal-activity`; `npm test -- --workspace tools/distribution -- inventory`. Unlocks SC-002, SC-006. Estimate: 5 minutes.
  - **Show-Runners (after tests pass):** None: the project configures no profile.

- [x] **3. Green ends when seen; all pages agree**
  - **Scope:** plan sections 3.4 (numbered "finished"), 3.5 (`activity-seen`) and 5: `terminal/seen.ts`, the new message, state after a connection, the lost connection.
  - **Dependencies:** 1, 2
  - **Requirements:** FR-013, FR-014, FR-015, FR-020 (lost connection), FR-021; AC-012, AC-013, AC-014, AC-018, AC-019
  - **Data & Classifications:** the number of a "finished", in memory.
  - **Cross-Cutting:** the message is authenticated, of exact shape and reaches no program; BR-2.
  - **Verify (after full parent slice):** `npm run typecheck` and `npm run lint` for `apps/studio`, `tests/browser`; `npm test -- --workspace apps/studio -- terminal-activity terminal-channel terminal-protocol terminal-pages page/terminal-connection page/terminals`; `npm test -- --workspace tests/browser -- terminal-activity`. Unlocks SC-001, SC-003, SC-004, SC-005. Estimate: 5 minutes.
  - **Show-Runners (after tests pass):** None: the project configures no profile.

- [x] **4. Exits, screen readers and the smallest size**
  - **Scope:** plan sections 3.4 (process end) and 5 (assistive technology), and section 4's narrow header: "Exited · …" that stays green until seen, the description and the one-time announcements, the word at 380 px.
  - **Dependencies:** 1, 2, 3
  - **Requirements:** FR-016, FR-017, FR-018, FR-019 (exit); AC-001 (both themes, open and minimized), AC-015, AC-016, AC-017 (exit), AC-024
  - **Data & Classifications:** None.
  - **Cross-Cutting:** NFR-6 (contrast, unchanged columns and rows); P-4 (same words for assistive technology).
  - **Verify (after full parent slice):** `npm run typecheck` and `npm run lint` for `apps/studio`, `packages/presentation`, `tests/browser`; `npm test -- --workspace apps/studio -- terminal-activity page/terminal-render page/porthole terminal-ending terminal-lifecycle slim-cloud`; `npm test -- --workspace packages/presentation -- test/windows`; `npm test -- --workspace tests/browser -- terminal-activity terminal-rename terminal-close-question`. No new scenario. Estimate: 5 minutes.
  - **Show-Runners (after tests pass):** None: the project configures no profile.

- [x] **5. Load, Linux and real programs**
  - **Scope:** plan sections 8.2 and 9: the extended performance test with 16 working terminals (the interval may grow to 1.5 s if the echo limit fails), the real-shell tests in the Linux container, the two real programs.
  - **Dependencies:** 1, 2, 3, 4
  - **Requirements:** FR-003; AC-002, AC-007, AC-023
  - **Data & Classifications:** None. The throwaway repository and the fake model's config folder are temporary and removed.
  - **Cross-Cutting:** NFR-2, NFR-8. No push to a real remote; none of the Product Owner's Claude allowance (P-3).
  - **Verify (after full parent slice):** `npm test -- --workspace apps/studio -- terminal-performance`; `npm run test:linux -- --variant linux-arm64 --workspace apps/studio -- terminal-activity` (needs Docker); by the agent, once, recorded as manual evidence: `git push` to a throwaway local repository with this repository's real check, in Studio, and the installed Claude Code against a local fake model with its own config folder. Estimate: 15 minutes, **to be approved** (see below).
  - **Show-Runners (after tests pass):** None: the project configures no profile.

- [x] **6. The statement, the public pages and the changelog**
  - **Scope:** plan section 6: the sentence of D-7 everywhere it stands; `studio/terminals` (also `VA-18`'s text and the asset inventory), `studio`, `reference/agent-integrations`, `guides/ai-agents`; the changelog lines.
  - **Dependencies:** 5 (the pages state what was verified)
  - **Requirements:** AC-026 (Fundamental follows at Reconcile)
  - **Data & Classifications:** None.
  - **Cross-Cutting:** PM-1 (pages and the Documentation validator; page digests once, before the release); PM-3 (lines drafted here, recorded at Reconcile); NFR-9.
  - **Verify (after full parent slice):** `npm run typecheck` and `npm run lint` for `apps/studio`; `npm test -- --workspace apps/cli -- studio.test`; `npm test -- --workspace apps/studio -- page/terminal-render page/world-layout`; `npm test -- --workspace tools/distribution -- terminal-statement studio-statement`; `npm test -- --workspace public-documentation` (the whole suite, because it is the Documentation validator). Estimate: 4 minutes.
  - **Show-Runners (after tests pass):** None: the project configures no profile.

## After All Slices

- **Full Tests:** `npm test -- --ordinary`, estimated at about 20 minutes. For this Story the Product Owner is asked before it runs.
- **Commits:** only the tests of the changed files and behavior (plan section 8.3). No push.

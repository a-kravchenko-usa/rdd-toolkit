# 007-agent-session-management — Reconciliation

Closure report of 2026-12-18. Evidence: [03-implementation-log.md](./03-implementation-log.md) (execution), [02d-sandbox-notes.md](./02d-sandbox-notes.md), the code and tests named below.

## 1. Entry gate

Specification, Plan and Tasks approved; Sandbox `Completed`; Implement `Completed` (2 of 2 parent slices, Slice 1 accepted visually and Slice 2 accepted on targeted checks by the Product Owner on 2026-12-18); no iteration open; no Show-Runner profile exists, so no independent review applied (R-7 of the Tasks). The Product Owner's authorizations and decisions are recorded in the hub and the log.

## 2. Requirement audit

| ID | Outcome | Evidence |
|---|---|---|
| FR-001, FR-002, AC-001 | Implemented | `Cloud` and `PlaceholderCloud` (`glyph`, `buttonLabel`), `archivePlace`, `WorldLayout.tsx`; presentation windows tests (plus unchanged byte for byte, archive in the plus's stroke group, placement); SC-001 in both engines; Product Owner's visual acceptance |
| FR-003, FR-004, FR-005, AC-002 | Implemented | `page/sessions/SessionsWindow.tsx` over the page's commands model, the letter's own order, words and dots; Codex sentence; window tests, SC-001 (rows compared with the letter's) |
| FR-006, AC-003 | Implemented | `sessionRename` declaration, `runAgentCommand`, `CommandService.nameSession`, `InlineName`; `commands-rename.test.ts`, SC-002, **RA-1 (real Claude Code, one disposable session)** |
| FR-007, AC-004 | Implemented | no pencil for running, reserved or no-rename agents; no deferred control or word anywhere (`sessions-guards.test.ts`, window tests) |
| FR-008, AC-005 | Implemented | confirmed name shown in the window and the dispatch letter; refusal classes, not-known on a lost channel; controller, window and letter tests, SC-002 |
| FR-009, FR-010, AC-006 | Implemented | the server re-checks everything; one rename at a time; no session signalled or ended, no model request (RA-1, service tests, guards); names in memory only and never logged (guards) |
| AC-007 (PM-1) | Implemented, with the limitation of section 4 | pages updated, impact check rerun, Documentation validator 116 of 116 |
| SC-001 | Implemented | `tests/browser/test/agent-session-management.test.ts`, chromium and webkit |
| SC-002 | Implemented | the same file, both engines, with the visibility assertion added after the Product Owner's finding |
| SC-003 | Implemented, in the form of the real-instance integration test | `apps/studio/test/commands-rename.test.ts` (a raw channel client on a real instance with the fixture agent: refusals, failures, time limit, one at a time), the protocol tests and the guards; not a browser scenario |

**Approved differences from the plan** (each decided by the Product Owner and recorded in the hub or the log): no `App.tsx` change (the window reads the model `WorldLayout` already receives); the Sandbox was the existing composition case `04-two-cities`, not a version-scoped case; the cloud stands left, not right, by default; Claude's `/rename` is run through `runAgentCommand`, a generalization of the version query's bounded runner, instead of a second spawn; the wire message is `session-name` (not `rename`) so that the unchanged server guards keep their meaning; the name field is the shared `InlineName`, which the terminal's name now also uses (this resolved the `./windows` size guard without a new baseline); the two Agents-package guards were amended narrowly (the native `/rename` and `"-p"`, once each, in one file); the BC-01 baselines gained the archive cloud's button, the only difference. Limits G-1 to G-4 of the specification (Codex has no rows or rename, names given elsewhere are not read back, the existing indicators, no rename while running) stand and are in Fundamental.

## 3. Verification: what is and is not established

- **Fixture-based (deterministic):** the whole Studio flow and every refusal, on a real instance and in both browser engines.
- **Real agent:** one authorized check of the rename alone, on one disposable Claude Code 2.1.352 session, through the adapter, detection and the runner; five names stored exactly, no model request. **Not exercised:** a real conversation started from Studio and then renamed; other Claude Code versions; any Codex behavior.
- **Last recorded full gate** (`npm test -- --affected`, 2026-12-18, 4,419 executed, **4,414 passed, 5 failed**): the failures are the pre-existing `Q-037` (2) and `Q-038` (3); `tools/distribution` ran no test (an error at load: five built modules of suspended Story `v3/006` are not in the distribution inventory). **The full gate and the distribution verification are not recorded as passing.**
- **After that gate (targeted only, not recorded as a gate):** the fix of the hidden name field, with the browser set for layout, sizes, terminal naming and keyboard input (39 of 39) and the Studio page, boundary and session guard suites (752 of 752), lint clean. The Product Owner chose not to repeat the gate.
- **Repository validation:** `rdd validate` is not available here (the repository is not an initialized RDD project), so the stage records were checked by hand against the record contracts.
- Flaky tests seen and recorded in `tests/status/FLAKY.md`: `rules.test.ts` (once), the Codex "names a mention" test (twice), two terminal timing tests (once). All passed on rerun without a change; the Codex test is held as suspected flaky.

## 4. Product obligations

- **PM-1 (Public Documentation currency):** Fundamental was updated first; `tools/presentation impact` was then run again: 24 pages, **the same 24 as before** (Issue `Q-036`: sources changed by earlier Stories since the pages were last verified; this Story adds its own changed sources to some of them). The pages whose text this Story's behavior changes were updated and re-read: `studio/terminals` (the cloud, the window, the rename, the limits) and `reference/glossary` (a new term); the other affected pages (`studio`, `studio/knowledge`, `studio/visual-world`, `reference/agent-integrations`, `reference/troubleshooting`) were re-read against the new Fundamental and need no change. The Documentation validator passes (116 of 116, the asset inventory's line numbers updated). **No page's recorded source digests were refreshed**: `verify-page` would also accept the drift of other Stories' sources, which this Story cannot certify; the digests stay stale under `Q-036`. PM-2: not applicable.
- Constitution: the Studio server and page guards, local-first, agent independence (no model request, no credential), project isolation (Studio never reads or writes an agent's folders), no persistence, no new dependency or service were upheld; no constitutional exception was needed.

## 5. Fundamental updated

| File | Change |
|---|---|
| `product/studio.md` | New section "Session Management": the cloud, the window, the rename, the refusals, the limits and the verification state; a Limitations bullet |
| `product/visual-world.md` | The archive cloud |
| `product/agent-integrations.md` | The `sessionRename` declaration in the table, a "Session rename" section (what was verified against a real agent and what only with the fixture), and the not-verified items |
| `technical/studio.md` | `commands.ts` (`nameSession`), `commands-protocol.ts` (`session-name` and its refusals), `conversations.ts` (name and rename marks), and the page's Session Management modules |
| `technical/workspace-architecture.md` | The Agents package's runner and declaration; the additive presentation surface and its size margin |
| `technical/visual-world.md` | The archive cloud's glyph and placement |
| `testing/test-infrastructure.md` | The Story's suites, the fixture agent's rename modes, the amended guards and baselines |

Not promoted: the research on Codex and the SDK (it is in Issue `Q-039` and the Story's research notes), the Sandbox's details, the debugging of the hidden field beyond the one durable rule (a row borrowing the letter's class must restore its field), and the execution history.

## 6. Trackers

- **New:** `Q-039` (the deferred functions: archive, restore and delete of sessions and Codex session listing and renaming; not a defect).
- **Unchanged, open:** `Q-036`, `Q-037`, `Q-038` and the earlier Issues. No Issue was resolved or closed by this Story's closure. Release Blockers: none registered by this Story; the version's own `RELEASE-BLOCKERS.md` is unchanged.
- **Outside this Story, noted:** Story `v3/006`'s Slice 7 owes the distribution inventory entries behind the `tools/distribution` load error; the stale limitation in `product/studio.md` ("no renaming of terminals") predates this Story and was not touched.

Local verification only: nothing was committed, pushed, published or released, and no release readiness is claimed.

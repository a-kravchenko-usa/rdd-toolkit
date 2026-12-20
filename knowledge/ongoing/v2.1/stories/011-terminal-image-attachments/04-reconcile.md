# 011-terminal-image-attachments — Reconciliation (2026-12-20)

Audit of the implemented Story against [01-spec.md](./01-spec.md) (approved 2026-12-19, amended at the Plan approval and at the Sandbox close), [02-plan.md](./02-plan.md), [03-tasks.md](./03-tasks.md), [02b-sandbox-notes.md](./02b-sandbox-notes.md) and the execution record [03-implementation-log.md](./03-implementation-log.md). **Status: Reconcile `Completed` (2026-12-20).** The audit, the registries, Fundamental and the verification of the 24 public Documentation pages are done. The one pending PM-1 action, the digest refresh (`Q-051`), was enabled by the Product Owner's authorization to commit (commits `2171945` and `20c9623`) and done page by page; `Q-051` is resolved.

Evidence key: **T** automated tests recorded in `tests/status/TEST-STATUS.md`; **G** guard tests; **B** browser scenarios (Chromium and WebKit, synthetic `File`); **P** process-level scenarios (`apps/cli`); **H** by hand (`tests/status/TEST-STATUS-by-hand.md`); **R** research and Sandbox receipts on real agents (`01a-research.md`, `02b-sandbox-notes.md`). Local verification on macOS only; nothing here is a release or deployment readiness statement.

## Entry gate

Specify, Plan, Sandbox, Tasks `Completed`; Implement `Completed` with six of six parent slices checked, no iteration open; no Show-Runner profile exists in this repository (every slice assigned `None`, so no independent profile review applies); the Product Owner accepted the implementation on 2026-12-20 on the real Studio test and accepted the documented deviations and the verification exception below.

## Requirement audit

| Item | Outcome | Evidence and notes |
|---|---|---|
| FR-001, FR-021 (eligibility declared by the adapter) | Implemented | T `packages/agents` declaration and exact set, registry list `images`, page `droppable`; G no agent name in terminal code; B SC-003 |
| FR-002 (thumbnail and Finder file, one gesture) | Implemented; by-hand repeat through Studio **Partial** | T B SC-001 with a synthetic `File` (the same browser API as a drop); H on 2026-12-19 the Product Owner's four drag checks on a probe page, Safari and Chrome (R); H on 2026-12-20 a drop in the real Studio (browser and kind of drop not stated). `Q-050` |
| FR-003 (file by file, continue after refusal) | Implemented | T `attach-transfer`, `attach-controller`; P SC-002 |
| FR-004 (PNG, JPEG, GIF, WebP by first bytes) | Implemented | T `attachments-format`, `attachments-store` (stored bytes equal sent bytes) |
| FR-005 (limits) | Implemented | T each limit at, one below and one above, racing reservations; plus the in-flight bound of 4 transfers (40 MiB) of the plan |
| FR-006 (cue; no browser navigation) | Implemented | T `attach-drop`, `attach-render`; B SC-001, SC-003 |
| FR-007 (plain failure notice by cause) | **Changed** (approved) | Ten approved sentences plus two classes the server has and the Sandbox did not list (`busy`, `invalid`); phrases of grouped notices reworded to read after "N is/are". T `attach-protocol`, `attach-notice`; P SC-005; B SC-005 |
| FR-008 (no resize, no list or footer) | Implemented | G page guards; B SC-001 (`cols`, `rows`, resizes unchanged) |
| FR-009, FR-010, FR-011, FR-012, FR-013 | Implemented | T `attachments-delivery` over a real PTY (exact bytes `ESC[200~`, path, `ESC[201~`, nothing else; `no-paste`; an ending between the write of the file and the paste), differential test of input bytes; G no output reading, no timer, no `\r` |
| FR-014 (dialog limitation, documented) | Implemented | Stated in Fundamental, the public page and the Sandbox report (AC-014) |
| FR-015, FR-020 (private tree, generated names) | Implemented | T `attachments-tree`; G temporary directory referenced only in `tree.ts` and `reporting/socket.ts`, writes only in `tree.ts` |
| FR-016, FR-017 (kept until confirmed end, then removed) | Implemented | T `attachments-store`; P SC-002 |
| FR-018 (stop; unconfirmed end keeps its files) | Implemented | T store and instance tests with a scripted unconfirmed end; P SC-002, SC-004 (decision C-2) |
| FR-019 (recovery of abandoned trees) | Implemented (macOS) | T `attachments-ownership` with a real child killed by SIGKILL; P SC-004 |
| FR-022 (authenticated channel only; no new route) | Implemented | T `attachments-channel` raw clients, cookie-only refusal |
| FR-023 (disclosure extended identically) | Implemented | T `terminal-statement` (notice, help text, statement and contract equal); the stale "types nothing" sentence corrected (P-3) |
| NFR-1 to NFR-5 | Implemented | VC-17 echo p95 21.1 ms against 50; VC-16 four in-flight transfers peak 40.0 MiB, back to baseline; forced storage failure leaves no file; accessible notice (`role="status"`, text and icon) |
| AC-001, AC-003 to AC-013, AC-015 to AC-024 | Implemented | as the rows above; test files per criterion in the implementation log |
| AC-002 | **Partial** | Tests and the probe-page by-hand checks hold; the real-Studio repeat in two browsers with a thumbnail was not demonstrated; no test asserts that the original's modification time is unchanged (the original is never opened by Studio and no path of it reaches the server, by construction). Accepted by the Product Owner on 2026-12-20; `Q-050` |
| AC-014 | Implemented | Fundamental (`product/studio.md`), public page `studio/terminals`, Sandbox report |
| AC-024 | Implemented | The approved exception applied to `AGENTS.md` §6 as the first act of Implement; guard |
| AC-025 | Implemented; real-agent repeat **Partial** | Sandbox decisions approved 2026-12-19; real-agent receipt R (Claude Code 2.1.353, Codex 0.178.0; ordering limitation D-9 accepted); through Studio, by hand, two images on Claude Code only (2026-12-20). `Q-050` |
| AC-026 (PM-1) | Implemented | Pages edited; all 24 affected pages verified in full ([04a](./04a-documentation-check.md)) and, after the sources were committed, refreshed one by one with `verify-page` at `20c9623` citing their anchors; `impact` reports no drift; Documentation validator recorded green (`Q-051` resolved) |
| SC-001, SC-003 | Implemented | B Chromium and WebKit |
| SC-002, SC-004 | Implemented | P |
| SC-005 | Implemented | P (server side) and B (visible side) |
| SC-006 | **Partial** | First part (probe with both real agents, one and two images, receipts) done in the Sandbox with the ordering limitation accepted (D-9); second part through Studio demonstrated by the Product Owner for two images on Claude Code only; browser, thumbnail, Codex and a second browser not stated and not claimed. `Q-050` |

## Deviations from the approved plan, all accepted by the Product Owner (2026-12-20, provided the security guarantees, limits and coverage hold, which this audit found them to)

1. Frame-rate guard 1,024 burst and 2,048 a second per connection instead of 64 and 64 (the original closed the connection of a page that dropped two large images in a row); it guards only against an absurd flood, each frame being bounded by the declared size and the memory bound.
2. Two refusal classes beyond the Sandbox's list (`busy`, `invalid`) and grouped-notice phrases reworded.
3. The ring and the notice cover the window as a whole, not only the screen; none on a wrapped cloud.
4. One preallocated buffer per transfer (the chunk list doubled memory); VC-16's process-level resident-memory figure asserted only grossly, the deterministic check kept in process.
5. `AGENTS.md` exception text exactly as approved in P-1.

## Verification exceptions and pre-existing failures

- **Accepted verification exception:** `tools/presentation` `rules.test.ts` UT-R7 fails with `ENOTEMPTY`; not a passing test; `Q-049`.
- The full `npm test` of 2026-12-20 found two regressions caused by this Story, fixed without weakening any assertion (`studio-process` AC-014 now expects exactly the one per-user attachments folder while an instance runs and an empty temporary directory after it stops; the `no-real-agents` guard needed the tripwire directory on a scenario's `PATH`) and rerun and recorded green. Pre-existing and not caused by this Story: 11 `tests/browser` failures (`Q-044`) and 2 `tools/methodology` boundary failures (`Q-043`).
- Verification limits: browsers other than Safari and Chrome, Linux and Windows, Codex through Studio, and the model's own limits on image size were not verified (stated in Fundamental and on the public pages).

## Registries (`ISSUES.md`, `RELEASE-BLOCKERS.md`)

- Registered here: `Q-049` (the accepted `ENOTEMPTY` exception) and `Q-050` (by-hand coverage gaps through the real Studio), both Open, non-blocking and accepted by the Product Owner; `Q-051` (the digest refresh), **Resolved**. `Q-043` and `Q-044` cited, unchanged. No Known Behavior assigned or withdrawn, no deferral recorded (only the Product Owner may).
- `RELEASE-BLOCKERS.md`: no entry for this Story; none added. Remaining blockers of the version are unchanged by this Story.
- Observation not registered (outside this Story): `product/studio.md` and `public-documentation` still mention an effort **Change** control that was removed on 2026-12-17 (`product/studio.md`, *Terminals* and *Limitations*); the sentence this Story edited was extended and not otherwise corrected.

## Fundamental knowledge updated

| File | Change |
|---|---|
| `product/studio.md` | New *Image attachments* paragraphs (behavior, limits, failure notice, storage and recovery, limitations, what was verified); the "only data that reaches a session" sentence gains the second user-gesture exception; the disclosure wording gains the images sentence; lifecycle bullet for the owned resource; limitations bullets corrected; the path-character rule |
| `technical/studio.md` | Server modules (`attachments/*`, `shared/attachments.ts`), the terminal modules' routing and declaration copy, the page's attach modules, the guards, the suites and the AC-014 change |
| `product/agent-integrations.md` | The `imageAttachment` declaration row; a section with the observed facts (agent versions) and what was not verified |
| `product/visual-world.md`, `technical/visual-world.md` | The ring and notice; the `wrapped` option of the terminal body |
| `product/distribution.md` | 237 entries; the disclosure and statement sentences; the corrected typing sentence |
| `testing/test-infrastructure.md` | The Story's suites and fixtures, the by-hand record, the two regressions only a full run found, the accepted exception |
| `technical/workspace-architecture.md` | **No change:** no workspace, dependency or public entry changed; the guards are in `technical/studio.md` |

`AGENTS.md` §6 was changed at Implement (the approved exception); not touched here. `Relevant tags` of the hub gain `+product/distribution.md`.

## Public Documentation (PM-1) {#public-documentation-pm-1}

Impact check after Fundamental: 24 pages ([04a-documentation-check.md](./04a-documentation-check.md)). All 24 verified in full by four independent reviewers; seven corrected (`studio/terminals`, `studio`, `reference/platforms`, `reference/troubleshooting`, `reference/cli`, `reference/agent-integrations`, and `guides/ai-agents` aligned); Documentation validator 116 of 116 recorded after the corrections. **Digests:** refused while sources were uncommitted; after the Product Owner's authorization the sources were committed and `verify-page` was run for each of the 24 pages with its anchor in the 04a record (verified at `20c9623`). The corrected statements were first read against their current sources (recorded at the top of 04a), without repeating the review; the corrected pages were not re-reviewed independently.

## Remaining work and release blockers

- None for this Story. Open and accepted, non-blocking: `Q-049`, `Q-050`; pre-existing and unrelated: `Q-043`, `Q-044`. No release blocker concerns this Story.
- Nothing is pushed or published; no release is implied and no candidate package was built from this state.

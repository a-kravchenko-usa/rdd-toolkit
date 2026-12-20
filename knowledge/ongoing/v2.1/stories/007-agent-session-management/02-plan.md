# 007-agent-session-management — Technical Plan

Specification: [01-spec.md](./01-spec.md) (reduced scope, approved 2026-12-18, G-1 to G-4 accepted). Rename route verified earlier ([02b](./02b-revised-options.md)); no new research was done. The first, rejected plan is kept as [02c-first-plan-superseded.md](./02c-first-plan-superseded.md). **Status: approved by the Product Owner on 2026-12-18; section 2, item 2 refined and approved the same day (cloud on the left by default)**, with the Sandbox required (section 7) and the real-agent rename check authorized (section 5).

## 0. Summary

Two delivery slices, no new service, store, dependency, discovery or timer:

- **Slice A, the entry point and the window.** The archive cloud (the existing placeholder cloud with a cabinet instead of the plus) and a floating window that lists the conversations the dispatch form already receives, with its indicators and words.
- **Slice B, rename.** One optional, pure declaration in the Claude adapter (`/rename` in print mode), one new server method beside `dispatch`, one new message pair on the channel the dispatch already uses, the name shown in the window and the dispatch letter.

Surface classification (Test Pyramid): user-facing feature. Sandbox: **required by the Product Owner** (section 7).

## 1. What is reused and what changes (inspected code)

| Need | Existing code reused | Change |
|---|---|---|
| The session list | `ConversationBook` and the `commands` message that `CommandService` already publishes on every book change (`conversations` array of `ConversationItem`); the page already holds it in the commands model | **None to discovery.** The window reads the model the page already has |
| Indicators and words | `paper-row-dot` states (green running or reserved, amber ended forcibly, grey ended) and `conversationWords` in `packages/presentation/src/commands` | Reused as they are; no new state, color or semantics |
| Cloud | `PlaceholderCloud` and `Cloud` (`packages/presentation/.../Cloud.tsx`, `windows/frames.tsx`); `placeholderPlace` | A `glyph` prop, default `"plus"` (output byte-identical), a second value `"archive"` that draws the cabinet in the same `<g>` and stroke; a placement rule for a second placeholder |
| Window | `FloatingWindow`, `useWindowStack`, `WindowRegion`, the pattern of the Working Tree Review window in `WorldLayout.tsx` | One more window id (`"sessions"`), one open flag and one rect in `WorldLayout` |
| Rename plumbing | `commands-protocol.ts` (exact-key validation, request ids), `terminal/connection.ts` (`dispatch` case), `CommandService.dispatch`/`detectAgent`, `terminalNameOf` and `NAME_MAX` (the rule for naming a terminal), the page's `CommandController` request/result handling and `encodeClient` | A `rename` message and `rename-result`, a `rename` method on `CommandService`, a `rename` method on the page controller |
| The agent command | `AgentInvocation` (pure declarations: `sessionIdentity`, `commandPrompt`...), `detectAgent` | One optional member `sessionRename` and a bounded one-shot runner next to `detectAgent`'s spawn in `packages/agents/src/process.ts` |

Not touched: Core, the CLI, terminals, documents, the airship and the other world objects, Story `v3/006`'s artifacts (its committed Slices 1 to 3 changed `commands.ts`, `contract.ts` and the channel; this Story edits neighbouring lines of the same files, so slices are applied one writer at a time and the 006 suites are part of the affected run).

## 2. Slice A: archive cloud and Session Management window

1. **Glyph.** `Cloud` and `PlaceholderCloud` take `glyph?: "plus" | "archive"`. Default draws exactly today's two lines; `"archive"` draws a small archive cabinet (a body, two drawers, two handles) with the same stroke, width, opacity rule and fill-fade as the plus. Tests: the default output equals the current output byte for byte; contrast of the cabinet against the sky in both themes (at least 3 to 1, as for the plus).
2. **Placement.** `archivePlace(view)` in `arrangement.ts`: the same size as the terminal placeholder, to its **left** with a fixed gap by default, to its right when the left side does not fit (Sandbox decision of 2026-12-18: the right side is where the release satellite and its chip stand), clamped like the placeholder; it never overlaps the terminal placeholder or the first terminal cloud (`cloudsTop` is below both). Tests at wide, medium and narrow views.
3. **World wiring (`WorldLayout.tsx`).** A second `PlaceholderCloud` (`glyph="archive"`, label "Agent sessions", `onOpen` toggles the window), a `"sessions"` entry in `useWindowStack`, local `useState` for open and rect, and a `FloatingWindow` (label "Session Management") with focus returned to the cloud on close, like the review window. `App.tsx` passes the commands model and the rename action (Slice B) as one optional `sessions` prop.
4. **Window content (`page/sessions/SessionsWindow.tsx`, about 90 lines).** Rows from `commands.conversations` (status `available`), in the dispatch form's order with its *Suggested* mark: **name** (`item.name ?? item.label`, with the command the dispatch form shows), **agent** (display name from `commands.agents`), **state** (the same dot and `conversationWords`). A short sentence for each case in words: Studio unavailable or no integration; no sessions yet; an agent that has no sessions Studio keeps (an offered agent whose adapter declares no continuation, today Codex: "Studio keeps no sessions for Codex"). No archive, restore, delete or disabled placeholder control anywhere.
5. **Shared styles.** The row dot and text classes are exported from the presentation commands module (they live in `paper.css`) rather than copied.

Slice A verification: Ring 0 for `presentation`, `studio` and dependents (typecheck, lint, unit and component tests); component tests of the window; the world's existing regression tests; SC-001; PM-1 impact check and page updates; Documentation validator.

## 3. Slice B: rename, synchronization and verification

1. **Adapter declaration (`packages/agents`).** `AgentInvocation.sessionRename?: { arguments(identity: string, name: string): readonly string[]; confirmed(output: string, name: string): boolean }`, pure, in the browser-safe invocation module. Claude Code: `["-p", "/rename <name>", "--resume", <identity>]` and `confirmed` = the output contains `Session renamed to: <name>`. Codex declares none (G-1), so it offers nothing.
2. **Runner (`packages/agents/src/process.ts`).** `runAgentCommand(executable, arguments, { cwd, signal, timeLimitMs, outputLimit })`: `spawn` without a shell, standard input closed (verified: an open one costs a 3 s wait), standard output kept up to 4 KiB and standard error discarded, killed at the time limit (15 s) or on disposal, resolves `{ exit, output }` or `timeout` or `spawn-error`. It only ever kills its own child, never a session's process.
3. **Book (`conversations.ts`).** `name?` on an entry; `beginRename(id, agent)` (synchronous, like `reserve`: the conversation exists, is of that agent, **has ended** and is neither reserved nor being renamed; otherwise a refusal reason), `renamed(id, name)` and `endRename(id)`; `reserve` also refuses while a rename runs. `ConversationItem` gains `name?` (the page sees an opaque `id` only, as today).
4. **Service (`commands.ts`, about 55 lines).** `rename(message, respond)`: wait for the first reading, find the adapter, require `sessionRename`, `beginRename`, `detectAgent` as the dispatch does, run the command with the project root as its directory and the stored identity, accept only exit 0 plus `confirmed`, then `renamed` and the existing `#republish` (so every page and the dispatch letter see the name). Always `endRename`. Refusal classes (words on the page): `conversation-unknown`, `conversation-running`, `conversation-reserved`, `rename-unsupported`, `name`, `agent-not-found`, `agent-not-usable`, `shutting-down`, `failed`, `timeout`; a lost connection is "not known" on the page, never resent. No name is logged; nothing is persisted.
5. **Protocol and channel.** `commands-protocol.ts`: `rename` `{request, agent, conversation, name}` validated by exact keys, the `terminalNameOf` rule (imported, not copied) and the existing request pattern; `rename-result` `{request, outcome: "renamed" | "refused", reason?}`. `terminal/connection.ts`: a `rename` case beside `dispatch`, same capability, not awaited. No HTTP route.
6. **Page.** `page/commands/protocol.ts` parses `name` and `rename-result`; `CommandController.rename(conversation, name)` with a request id and a model `renaming` and sentence, like dispatch; the window shows a pencil on a row only where the state is `ended-normally` or `ended-forcibly` **and** the row's agent declares a native rename (a new boolean `canRename` on the offered agent, derived from the adapter), with the inline field of the terminal-naming convention (Enter or tick saves, Escape or cross discards, leaving keeps nothing). The dispatch letter shows `item.name ?? item.label` (`PaperComposer.tsx`, one expression).
7. **Fixture agent.** `test/fixtures/agent` gains a rename mode that prints `Session renamed to: <name>` (and variants that exit non-zero, print something else, hang, or are missing).

Slice B verification: below (SC-002, SC-003, unit, integration, guards, the real-agent check).

## 4. Cross-cutting, data and obligations

- **Data:** conversation names and identities; memory only, in the book; not logged, not persisted. **Classifications:** none defined beyond the constitution. **Registries:** none touched.
- **Constitution:** local-first and no cloud (unchanged); version control independence (no Git); filesystem truth (a name is shown only after the agent's own confirmation); agent independence (no credential read, installed agent only, no model request); project isolation (Studio never reads or writes the agent's folders: **the agent's command does the writing, so no constitutional exception is needed**); no polling or background service (the helper process lives for one rename).
- **Process-execution guard:** the existing guard (spawn only in named places) is extended by exactly one named place, `runAgentCommand` in `process.ts`, with its own assertions (no shell, no environment option other than inheritance, bounded). `commands.ts` stays the one Studio module importing the Agents package.
- **Distribution integrity:** no new package or file kind. **Third-party notices:** unchanged.
- **PM-1 Public Documentation currency (applies):** run `tools/presentation impact` after the Fundamental changes are drafted in Reconcile and at the Slice A gate; update the pages that declare `studio.md`, `visual-world.md` and `agent-integrations.md` (about 20 pages declare at least one; the change is small, so the impact check names the few that really change), verify page by page, run the Documentation validator at both parent-slice gates, run the check again in Reconcile. PM-2 does not apply.
- **Show-Runners:** none configured for this scope; stated, not skipped.

## 5. Test scenarios (three; budget 3 to 6)

### SC-001: Open the window and read the sessions [Happy Path]
- **Surface:** the archive cloud and the window on a real Studio instance with the fixture agent.
- **Precondition:** an initialized project with a Claude-kind fixture integration and a Codex-kind one without continuation; the fixture agent has started three conversations (one still running, one ended by itself, one ended forcibly); the dispatch letter lists them.
- **Steps:** find the cloud beside the terminal placeholder; open it by keyboard; read the rows; open the dispatch letter; close the window; open it again.
- **Oracle:** the cloud has an accessible name and the cabinet; the window lists exactly the letter's conversations of this project with name, agent and the same dots and words; the Codex agent shows its "no sessions kept" sentence; no archive, restore or delete control or word exists; the terminal placeholder still shows its plus; the airship and the terminals work as before; focus returns to the cloud.

### SC-002: Rename and see it everywhere [Happy Path]
- **Precondition:** as SC-001.
- **Steps:** on the ended-by-itself row press the pencil, type a new name, press Enter; open the dispatch letter; then rename the forcibly ended one and press Escape midway.
- **Oracle:** the fixture agent's own record holds the new name (read from its file); the window and the letter show it without reload; the row of the running conversation has no pencil; Escape changed nothing; the helper process has ended and the running terminal was not signalled.

### SC-003: Refusals and failures [Guard]
- **Precondition:** a raw channel client holding the capability, the fixture agent in each variant.
- **Steps:** send `rename` for an unknown conversation, another agent's, the running one, a reserved one (during a continuation), the Codex-kind agent, an invalid name, a second rename while one runs; then run a rename against the variants that exit non-zero, print something else, hang and are missing.
- **Oracle:** each is refused with its class and nothing changes (the book's name and the fixture's record); the hanging one ends at the time limit and its child is gone; a name never appears in any log, error or file.

Lower layers (not E2E): protocol validation both sides (exact keys, name rule at 1, 60 and 61 characters, control and separator characters, lone surrogates); `confirmed` for the Claude output; book transitions (`beginRename`, `endRename`, interaction with `reserve`); runner (exit, output limit, timeout, abort, spawn error, stdin closed); component tests (window states and texts, inline field keys, glyph, placement at three widths); guards (no `console` or log of names, spawn only where named, no new timer, `commands.ts` sole importer of Agents, terminal sources import no agent, no archive/delete words in the window).

**Real-agent check (authorized by the Product Owner on 2026-12-18; one disposable Claude session in a scratch folder, two very short model turns at most: the session's creation):** RA-1 the packed or built Studio renames an ended disposable session; the name appears in `claude agents`/`--resume` picker order of titles and in the session's own record; no model request is made by the rename itself (cost counter unchanged); a name with a quote, a leading dash and non-Latin letters is stored exactly; the user's own hooks, if any, run as in any `claude -p` and are reported. Two failed attempts stop the slice.

### Traceability

| Requirement | Verified by |
|---|---|
| FR-001, FR-002, AC-001 | SC-001; glyph byte-identity and contrast tests; placement tests; world regression tests |
| FR-003, FR-004, FR-005, AC-002 | SC-001; window component tests; the existing conversation and letter tests unchanged |
| FR-006, AC-003 | SC-002; protocol, book, runner and `confirmed` tests; RA-1 |
| FR-007, AC-004 | SC-001, SC-002; component test that no control exists for running rows, unsupported agents or deferred functions |
| FR-008, AC-005 | SC-002, SC-003 (not-known and failure classes at controller level) |
| FR-009, FR-010, AC-006 | SC-003; guards; runner tests; RA-1 |
| AC-007 | PM-1 impact check, page updates, Documentation validator at both gates |

## 6. Delivery boundaries (for `/rdd-tasks`)

Two parent slices, in order, one writer at a time in this working tree:

1. **Slice A** (section 2): glyph, placement, wiring, window, SC-001, PM-1 first pass. Demoable: the cloud opens a read-only window of the known sessions.
2. **Slice B** (section 3): declaration, runner, book, service, protocol, page rename, fixture, SC-002, SC-003, guards, the authorized real check, PM-1 completion. Demoable: rename works and appears in the dispatch letter.

Dependencies: B needs A's window for its pencil. If Story `v3/005` Slices 17 to 20 or Story `v3/006` Slice 4 are resumed, they are sequenced first or after, never interleaved.

## 7. Risks, mitigations, Sandbox

| Risk | Mitigation |
|---|---|
| The agent's `/rename` output or behavior changes in another Claude Code version | The result is accepted only on exit 0 plus the adapter's `confirmed` check; anything else is "failed" and nothing changes; RA-1 on the installed version |
| `claude -p --resume` runs the user's own hooks and plugins and starts a normal agent process | Stated in the check; the process is short, has no stdin and ends; no model request (verified) |
| The shared presentation package edit (glyph) | Default output proven byte-identical; the presentation and Documentation suites run in the affected selection |
| Name displayed is Studio's memory of what the agent confirmed (G-2) | Accepted limitation; documented in Fundamental and the pages |
| Hostile or odd names | One name rule shared with terminal naming; the name travels as one argument, no shell; it is passed after the slash command word, so it cannot become another command |
| Same files edited by suspended Story `v3/006` | One writer at a time; its suites are in the affected run; no 006 artifact is touched |

**Sandbox: required (Product Owner decision, 2026-12-18; it replaces my recommendation to skip).** The Product Owner reviews and approves the feature visually before `/rdd-tasks` and implementation, and invokes `/rdd-sandbox` separately. The case, in the project's Sandbox root, reuses Studio's existing visual language and components and must show:

- the archive cloud icon and its placement in the Visual World, beside the terminal placeholder;
- the Session Management window with session names, agent names and the existing status indicators (green, amber, grey);
- inline renaming, including save (Enter or tick) and cancel (Escape or cross);
- a scrollable list of at least 30 sample sessions;
- light and dark themes;
- **no** archive, restore or delete control or word.

Sandbox decisions that change the plan return to `/rdd-plan` within this Story; production code is not touched by the Sandbox.

## 8. Effort estimate, reassessed from the code

**What actually changes:** about 330 lines of production code in 14 existing files plus 2 new small files (`SessionsWindow.tsx`, the cabinet glyph), and about 500 lines of tests, most of them cloning existing fixtures and harnesses. Nothing is new in architecture.

| Part | Production lines | Test lines | Human-equivalent | Expected agent execution |
|---|---|---|---|---|
| Slice A: glyph, placement, wiring, window | about 130 | about 200 | 1.0 to 1.25 day | 1 to 1.5 hours |
| Slice B: declaration, runner, book, service, protocol, controller, pencil, fixture | about 200 | about 300 | 1.25 to 1.5 days | 1.5 to 2.5 hours |
| PM-1 pages and validator, both slices | docs only | | 0.5 day | 0.5 hour |
| Real-agent rename check (RA-1) | | | 0.25 day | 15 minutes plus your authorization |
| Reconcile (Fundamental, trackers, PM-1 re-check) | docs only | | 0.5 day | 45 minutes |
| **Total** | | | **about 3.5 days (3 to 4.5)** of a human engineer's work | **about 4 to 6 hours of agent work** |

Agent time excludes test-gate runs (Ring 0 for `presentation`, `studio` and dependents, twice, plus the final `--affected`; I will ask before any onion that would exceed ten minutes) and your review turnarounds: plan approval, tasks approval, the two parent-slice checkpoints, your visual acceptance, the RA-1 authorization and Reconcile. Those, not the coding, set the elapsed time: realistically **one to two working days** if reviews are prompt. These are estimates, not commitments; the main uncertainty is the shared presentation package's tests and the first run of the real rename.

## 9. Decisions (recorded 2026-12-18)

1. **Plan approved**, including the two-slice structure.
2. **Sandbox is not skipped**: required before `/rdd-tasks` (section 7). The Product Owner will invoke it.
3. **RA-1 authorized by the Product Owner:** one real-agent rename verification on one disposable Claude Code session, during Slice B (section 5); its limits are unchanged (two failed attempts stop the slice, nothing of the Product Owner's own sessions is touched).

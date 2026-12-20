# 007-agent-session-management — Technical Plan

Specification: [01-spec.md](./01-spec.md) (approved, D-1 to D-5 decided as A). Evidence: [01a-research.md](./01a-research.md), [02a-feasibility-evidence.md](./02a-feasibility-evidence.md). **Status: superseded.** The Product Owner did not approve this plan on 2026-12-18 (SDK size and effort disproportionate); see [02b-revised-options.md](./02b-revised-options.md). Kept as the record of the first proposal.

## 0. Feasibility result and two items for the Product Owner

**No blocker.** Both agents support what the primary objective needs through supported mechanisms, verified on disposable sessions ([evidence](./02a-feasibility-evidence.md)): Claude Code through the Agent SDK's session functions, Codex through its App Server (one-shot). Active-session protection: Codex refuses natively (busy and idle); for Claude, Studio adds its own check from the agent's live-process files.

| Decision | Content | Plan assumption until decided |
|---|---|---|
| **D-2 revisited (correction of my research)** | The SDK **has** `archiveSession` and `unarchiveSession` (verified). The statement "Claude Code has no archive operation" in the research was wrong for the SDK route. D-2 Option A (Claude archive unavailable) was decided on that statement. | Plan includes Claude archive and restore (Slice 4). If you keep D-2 A, only the archive and restore calls and their tests are removed; nothing else changes. |
| **D-6 SDK distribution** (new; the dependency is not approved) | The package is 5.3 MB but `npm install` also brings a 321 MB platform binary and about 40 MB of peers (about 390 MB in a scratch install) that session functions never use, under a proprietary licence ("All rights reserved"; MIT elsewhere in the Toolkit). **A:** an `optionalDependency` of the Toolkit, loaded lazily; if it is absent or its version does not match the agent, the Claude operations show "unavailable" with the reason, nothing else breaks (recommended, if the licence permits redistribution and the size is accepted). **B:** hard dependency. **C:** no dependency: no Claude session operations (the primary objective is then not met). | Everything is built behind one port, so the choice only decides Slice 4's packaging. **Slice 4 does not start until you decide D-6**; Slices 1 to 3 do not import the SDK. |

## 1. Architecture and domain changes

**Surface:** user-facing feature (new world object, window, server operations): the Test Pyramid's "User-Facing Feature" row.

### 1.1 Agents package (`packages/agents/src`)

- New optional adapter member `sessions?: AgentSessions` in `contract.ts` (additive; an adapter without it manages nothing). Node-only, in the main entry, never in the browser-safe `./invocation` entry. Contract, all keyed by the canonical project root:
  - `available(): Promise<{ ok: true; operations: Set<"list"|"rename"|"archive"|"restore"|"delete"> } | { ok: false; reason }>` (agent present, version supported, SDK present).
  - `list(root, view: "regular"|"archived"): Promise<SessionRecord[]>` with `{ id, name, updated, archived, state: "running"|"inactive"|"unknown" }`.
  - `rename`, `archive`, `restore`, `remove(root, id, …)` each resolving `done` or a refusal class (`in-use`, `unknown-state`, `not-found`, `unsupported`, `failed`).
  - Pure result types and refusal classes (the vocabulary is shared with Studio; no agent name appears there).
- **Codex** (`codex-sessions.ts`): one `codex app-server` child per call batch over standard input and output (JSON-RPC: initialize, requests, end), ended in a `finally`, with a timeout. Calls: `thread/list` (`cwd` = canonical root, `archived` as needed, `sourceKinds` every non-sub-agent kind), `thread/name/set`, `thread/archive`, `thread/unarchive`, `thread/delete`. The agent's own `active writer` refusal becomes `in-use`; Codex rows have `state: "unknown"` in the list (not readable beforehand, evidence F-3) and the window says "checked when you act". No model request; no daemon.
- **Claude Code** (`claude-sessions.ts`): `ClaudeSessionStore` port (list, rename, archive, restore, delete by id and `dir`) implemented by `claude-sdk-store.ts` (the only file that imports the SDK, by lazy `import()`, `includeWorktrees: false`, `dir` = canonical root) and by a fixture store in tests. **`claude-liveness.ts`** (pure plus one directory read): reads `<config dir>/sessions/*.json`, a session is `running` when an entry names its id and the pid is alive (`process.kill(pid, 0)`), `inactive` when none does, and **every** session is `unknown` if the folder cannot be read or any entry cannot be parsed (fail closed, D-4 A). Archive, delete and rename are refused for `running` and `unknown` (restore concerns only archived sessions, which a live process would have unarchived); rename is refused too because a live process also writes its transcript. The check is repeated immediately before the call.
- The SDK version is compared with the agent's reported version; a mismatch makes the operations unavailable (never guessed).
- Guard: only `claude-sdk-store.ts` imports the SDK; no module under these files writes a transcript, a title or a mark itself.

### 1.2 Studio server (`apps/studio/src/server`)

- `sessions.ts` (`SessionService`) and `sessions-protocol.ts`, modelled on `commands.ts` and `commands-protocol.ts`: the agents offered are those the project records with an adapter that declares `sessions`; every request is validated strictly (exact keys, agent, view, opaque session id, name by the existing terminal-name rule `NAME_MAX` 60) and **re-checked from the agent's own facts** (FR-014): the id must be in the agent's current listing for this root, then liveness, then the operation; one operation per session at a time (a second is refused); nothing from the page is trusted. Names and identities are held in memory only for the life of a request; the page sees an opaque id per listing.
- New messages on the **capability-proved channel**, as dispatch already is (no new route): `sessions-list` (view) → `sessions` (items, per-agent availability with reasons, truncation flag at a named bound, e.g. 500 per agent), `sessions-op` (agent, id, operation, name?) → `sessions-result` (done, or a refusal class in words, or "not known" on loss).
- **D-1 Option A, the selector.** `CommandService` takes its continuation list from the same service (regular, non-archived Claude sessions of the root) instead of listing only the in-memory book. The book is reduced to what the dispatch needs: the synchronous one-continuation **reservation** (keyed by the session id) and nothing else; its 64-entry list, "ended by itself" and "ended forcibly" are dropped, replaced by `running` (from the live files) and `inactive`. The *Suggested* mark moves to the most recently modified inactive session. After every successful operation the service tells the page that the list changed, as the book does today. This is a visible change of the Story `v2/010` behavior, recorded for Reconcile; Codex stays without continuation.
- Process execution: one new place (`packages/agents` Codex module) beside the existing exceptions; the boundary guard is updated explicitly. Studio's `commands.ts` stays the one Studio module importing the Agents package, and `sessions.ts` joins it by the same rule (guard updated, terminal sources still import no agent).

### 1.3 Page (`apps/studio/src/page`, `packages/presentation`)

- **Archive cloud:** the existing placeholder cloud with a drawn archive cabinet instead of the plus. Implemented as an optional `glyph` of the shared cloud (`foundation/chrome/cloud/Cloud.tsx`, `windows/frames.tsx`), default `plus`, so every existing output stays byte-identical (a test asserts it); the cabinet uses the same stroke and colors, contrast tests extended. This touches the shared presentation package: it is sequenced after any slice of Story `v3/005`, one writer at a time (as Story `v3/006`'s rule R-4). Placement and the cabinet's drawing are settled in the Sandbox (recommended, section 7).
- **Window:** `sessions/SessionsWindow.tsx` with `controller.ts` and `protocol.ts` in `page/sessions/` (pure model, strict message validation, like `page/commands/`), in the existing floating window frame; rows: name (pencil rename with the terminal naming conventions: Enter or tick saves, Escape or cross discards), agent, state, buttons Archive or Restore and Delete (a confirmation naming the session and saying it cannot be undone); a two-position control for regular or archived; a caption for unavailable operations in words. Opening sends one `sessions-list`; each result triggers one fresh list; no timer.
- The dispatch letter's continuation rows show the new list and states; no other world object changes (airship and every other control untouched, asserted by the existing world tests).

### 1.4 Not changed

Story `v3/006` and its artifacts; Core; the CLI; terminals; documents; the airship; Codex continuation; worktrees; any persistent state or service; Git.

## 2. Persistence, API, data

- **No persistence:** nothing is written by Studio (no file, no browser storage). The agents' own stores are the only state. **Affected data:** session names and identities (conversation-derived, memory only, never logged: a guard asserts no logging in `sessions*`). **Classifications:** none defined by the project beyond the constitution's; privacy handled as FR-015.
- **API:** the new channel messages above only; no HTTP route.
- **Registries touched:** none. A follow-up Issue is registered only if verification finds a defect.

## 3. Cross-cutting and product obligations

| Obligation | How satisfied |
|---|---|
| Local-first, filesystem truth, knowledge integrity | Only the user's own agent stores are read or changed, through the agents' operations; a refused or unknown state changes nothing; no fabricated state. |
| Version control independence | No Git use (the SDK's worktree discovery is switched off). |
| Agent independence | No credential read or managed; no model request; installed agents only. |
| Project isolation | Listing and operations are bound to the canonical root, re-checked by the server. |
| Distribution integrity | Subject to D-6; the existing package contents are unchanged otherwise. Third-party notice updated if the SDK ships. |
| No persistent services | Codex's server child lives for one batch; Claude calls are file operations. |
| **PM-1 Public Documentation currency** | Specify named the sources `studio.md`, `visual-world.md`, `agent-integrations.md`. Plan: run `tools/presentation impact` after the Fundamental changes are drafted, update the affected pages (those declaring these sources), verify them page by page, run the Documentation validator at each parent-slice gate (Slice 3 and Slice 5), re-run the impact check in Reconcile. |
| PM-2 | Not applicable: no presentation release is produced. |
| Show-Runners | None configured for this scope (no `show-runners` folder content applies); stated, not skipped. |

## 4. Test strategy and scenarios

Layers: typecheck; unit (liveness, protocol validation, refusal mapping, name rule, list merging); integration (service over fixture agents for both kinds: a fake `codex app-server` that speaks JSON-RPC and a fixture store plus fixture live-files for Claude, in the existing `test/fixtures/agent` style); guards (SDK importer, no logging, no timers or polling, process execution places, no agent name in terminal sources, no transcript writing); component tests of the window and cloud; contrast and byte-identical placeholder tests. **No test finds a real agent.**

Four deterministic end-to-end scenarios (budget 3 to 6) on a real Studio instance with fixture agents:

### SC-001: Organize sessions [Happy Path]
- **Surface:** the archive cloud, the window, the dispatch letter.
- **Precondition:** a project with fixture sessions of both agents (two named, one unnamed, one archived), another project's session and a nested-folder session, none running.
- **Steps:** open the cloud; read the list; rename one inline and save; archive one; switch to the archived view; restore it; open the dispatch letter.
- **Oracle:** only this project's sessions are listed with agent and state; the renamed name is read back from the fixture agent's own record; archive and restore move it between views and in and out of the letter's continuation list; the airship and the terminal placeholder are unchanged.

### SC-002: Permanent deletion [Happy Path]
- **Precondition:** as SC-001, an inactive session and an archived inactive session.
- **Steps:** press Delete; cancel; press Delete again and confirm, for each.
- **Oracle:** nothing changes on cancel; after confirmation the fixture agent's record is gone and the list and letter refresh; the confirmation named the session and said it cannot be undone.

### SC-003: A session in use is protected [Edge Case]
- **Precondition:** one Claude fixture session named by a live fixture process file (a process that stays alive), one whose file is stale (dead pid), an unparseable file in a second run, a fake Codex that refuses with its active-writer error.
- **Steps:** try Archive, Delete and Rename on each; end the live fixture process only by the test harness afterwards.
- **Oracle:** live, unknown and Codex-refused sessions are refused with the reason in words and nothing changes; the stale one is allowed; the live process was neither signalled nor ended by Studio; the unparseable file makes all Claude sessions "unknown".

### SC-004: Forged and unsupported requests [Guard]
- **Precondition:** a raw channel client holding the capability; fixture agent declaring no archive; an agent version that does not match.
- **Steps:** send a request with a session of another project, an unknown id, a name that breaks the name rule, an operation the agent does not support, and a second request while one runs.
- **Oracle:** each is refused with its class; no fixture record changes; the control shows "unavailable" with its reason for the unsupported operation, and no Studio-held substitute exists.

Real-agent verification (outside the suites, disposable sessions only, **needs your explicit authorization**, requested for Slice 5): RA-1 Claude list, rename, archive, restore, delete through the packed Studio, on three throw-away sessions in a scratch folder; RA-2 refusal on a live Claude session started outside Studio; RA-3 Codex list, rename, archive, restore, delete and the active-writer refusal on two throw-away sessions; RA-4 the SDK against a changed Claude Code version if one is available. About five very short model turns in total; two failed attempts stop the slice.

### Traceability

| Requirement | Verified by |
|---|---|
| FR-001, FR-002, AC-001 | SC-001; component and contrast tests; placeholder byte-identity test; world regression tests |
| FR-003, FR-004, AC-002 | SC-001; liveness, listing and root-matching unit and integration tests (parent, nested, sibling, symlink alias, other project) |
| FR-005, AC-003 | SC-001; rename unit, protocol and name-rule tests; RA-1, RA-3 |
| FR-006, FR-007, FR-013, AC-004 | SC-001; selector integration test; RA-1, RA-3 |
| FR-008, AC-005 | SC-002; RA-1, RA-3 (storage released) |
| FR-009, FR-010, AC-006 | SC-003; liveness unit tests; no-signal guard; RA-2, RA-3 |
| FR-011, AC-007 | SC-004; availability unit tests per operation and version |
| FR-012, AC-008 | SC-001, SC-002; result-class tests, including the not-known outcome |
| FR-014, FR-015, AC-009 | SC-004; guards: no logging, no persistence |
| AC-010 | Guards: no polling or timer, helper process ended, no model call in the service; real-agent check that no turn is started |
| AC-011 and PM-1 | Impact check, page updates, Documentation validator at the gates |

## 5. Delivery boundaries (decomposed in `/rdd-tasks`)

Order and dependencies only; five parent slices:

1. **Agents sessions:** contract, Codex driver, Claude liveness and port, fixtures, unit and guard tests. No SDK.
2. **Studio server:** service, protocol, channel wiring, selector source change (D-1 A), integration and guard tests; SC-003 and SC-004 at service level.
3. **Page:** glyph, archive cloud, window, controller, selector refresh; SC-001, SC-002; PM-1 impact check and page updates; Documentation validator.
4. **Claude SDK store (after D-6):** the one SDK file, version matching, packaging and notice, distribution tests.
5. **Real-agent verification and closing checks:** RA-1 to RA-4 (authorized), Fundamental drafts' reconciliation inputs, the full affected suites, the Documentation validator.

Slice 3 needs a Sandbox decision first; Slice 4 needs D-6; Slice 5 needs the authorization.

## 6. Effort estimate (realistic, including verification)

Working days of focused agent work with Product Owner reviews; estimates, not commitments.

| Slice | Build | Verification | Total |
|---|---|---|---|
| 1 Agents sessions | 1.0 | 0.5 | 1.5 |
| 2 Studio server and selector | 1.5 | 0.75 | 2.25 |
| 3 Page, cloud, window, docs | 1.75 | 1.0 | 2.75 |
| Sandbox (cloud icon, placement, window) | 0.5 | | 0.5 |
| 4 Claude SDK store and packaging | 0.5 | 0.5 | 1.0 (plus the D-6 licence check on your side) |
| 5 Real-agent checks and closing | | 1.0 | 1.0 |
| Reconcile (after approval of the work) | | | 0.75 |
| **Total** | | | **about 9.75 days; range 8 to 12** |

Biggest uncertainties: the page work (shared presentation package and the dispatch letter change), the selector re-sourcing, and anything the real agents show that fixtures did not.

## 7. Risks and mitigations; Sandbox

| Risk | Mitigation |
|---|---|
| The live-process files are undocumented and may change in another Claude version | Read-only, fail closed on any doubt; version gate; real check RA-2; a later agent version that breaks them makes operations unavailable, never unsafe |
| A session starts between the check and the call | Check again immediately before; the residual window is milliseconds and recorded as accepted |
| SDK licence, size, version drift | D-6; one importing file; version comparison; absence is a visible "unavailable" |
| D-1 A changes the continuation list people know | Stated in section 1.2 for approval; tested; the reservation rule is unchanged |
| Shared presentation package edit collides with Story `v3/005` work or the Landing consumer | Optional prop with a default that keeps output identical, tested; one writer at a time |
| Large numbers of sessions | Bounded listing with a visible "incomplete" notice |
| Codex state unknown beforehand | Honest "checked when you act" and the agent's own refusal, tested with a fake and a real agent |

**Sandbox: recommended** (small): the cabinet icon, where the cloud stands beside the terminal placeholder in both themes and the narrow layout, and the window's rows and confirmation. It changes no requirement. If you prefer to skip it, say so and Slice 3 uses the plan as written.

## 8. Open decisions for approval

1. Approve the plan, including the **D-1 A consequences** (section 1.2).
2. **D-2 revisited:** offer Claude archive and restore (recommended) or keep them unavailable.
3. **D-6:** A (optional dependency, recommended if the licence allows), B, or C. Required before Slice 4.
4. Sandbox: do it (recommended) or skip.
5. Authorization of the real-agent checks of Slice 5 on disposable sessions (can be given later, before Slice 5).

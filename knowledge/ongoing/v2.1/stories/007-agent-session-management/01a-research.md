# 007-agent-session-management — Research notes

Time-boxed discovery of 2026-12-18 (about 15 minutes), run against Claude Code 2.1.352 and Codex CLI 0.178.0. Only two disposable sessions were created, each in a scratch directory outside the project (one Claude session, one Codex session); the Codex one was archived, restored and deleted by the probe, and the Claude one's transcript folder was removed afterwards. No session of the Product Owner was listed with a mutating call, renamed, archived or deleted. Each result is **verified** (observed on the installed agent), **documented** (stated in the vendor's documentation for the SDK, not observed here) or **not established**.

## 1. What already exists in Studio (reuse assessment)

| Finding | Source | Consequence |
|---|---|---|
| Studio has **no discovery of agent-native sessions**. The only list is the *conversation book*: conversations this Studio instance started, in memory, at most 64, gone when Studio stops. | `apps/studio/src/server/conversations.ts`; [studio.md](../../../../fundamental/product/studio.md#commands-from-the-world-story-v2010) | "Existing session discovery" is the book only. Sessions made natively, or by an earlier Studio instance, are invisible today. Discovery is new work. |
| Claude Code continuation exists (`--session-id`, `--resume <uuid>` in the adapter's `sessionIdentity`). | `packages/agents/src/claude-code-invocation.ts` | Reusable for restored Claude sessions. |
| **Codex declares no continuation**: Studio cannot continue a Codex conversation (`continuationHint` points to `codex resume`). | [agent-integrations.md](../../../../fundamental/product/agent-integrations.md) | The command dispatch selector never lists Codex sessions. Managing Codex sessions in the new window is possible; "continuation" for Codex is outside this Story unless the Product Owner decides otherwise (D-1). |
| The adapter contract has optional declarations only; Studio's `commands.ts` is the one Studio module that imports the Agents package. | `packages/agents/src/contract.ts`; technical/studio.md | Session operations fit as a new optional adapter declaration plus a sibling server module. |
| The cloud with the plus ("Open terminal") and Studio's window behaviour are existing visual components. | [visual-world.md](../../../../fundamental/product/visual-world.md) | The archive cloud and window reuse them. |

## 2. OpenAI Codex 0.178.0

Native, no model request, **verified** on a disposable session:

| Need | Mechanism | Result |
|---|---|---|
| Discover, scoped to a project | App Server `thread/list` with `cwd` (exact match) and `archived` (true or false) | Verified. The cwd must be the canonical path (Codex stores `/private/tmp/…`). By default only interactive sources are listed; a session from `codex exec` appeared only when `sourceKinds` included `exec`. |
| Identity | `thread` `id` (UUID), also accepted by `codex resume` | Verified. |
| Rename | `thread/name/set` | Call accepted (verified). The rename's visibility in the list's name field was not separately read; Plan verifies it. |
| Archive, restore | `thread/archive`, `thread/unarchive`; archived ones come from `thread/list` with `archived: true` | Verified: left the regular list, appeared in the archived list, restored. Native CLI equivalents also exist: `codex archive`, `codex unarchive`, `codex delete` (by id or name). |
| Permanent delete | `thread/delete`, or `codex delete` | Verified: the thread vanished from both lists and no file with its id remained under `~/.codex`. |
| Mechanism cost | `codex app-server` started on demand over standard input and output, ended after the calls | Verified: no model request, no daemon needed. |
| **Active-session protection** | `thread.status` exists (`notLoaded` in the probe), but it describes threads loaded **in that app-server process** | **Not established.** A session open in another process (a terminal's Codex) is not visible to a probing process, and Studio cannot tie a Studio terminal to a Codex thread (no identity is declared). Archive and delete through the agent's own commands did not refuse here only because nothing held the session; refusal behaviour for a live one was not tested. |

## 3. Claude Code 2.1.352

| Need | Mechanism | Result |
|---|---|---|
| Native CLI | No `list`, `rename`, `archive` or `delete` subcommand for sessions. `claude purge [path]` deletes **a whole project's data**; `claude rm <id>` removes only a *background session* entry and keeps the conversation. | Verified (`--help`). `purge` must never be used for a single session. |
| Supported programmatic route | The TypeScript Agent SDK's standalone functions `listSessions({dir, limit, includeWorktrees})`, `getSessionInfo`, `renameSession(id, title, {dir})`, `tagSession`, `forkSession` | **Documented**, not installed here. The documentation states no model call or process spawn for them (not stated). Package `@anthropic-ai/claude-agent-sdk` is at 0.3.352, matching the agent version. It is **not a dependency of the repository**, so using it is a new dependency. |
| Delete and archive in the SDK | The reference says its `/core` entry exports "functions that rename, tag, archive, and delete sessions" but the pages read do not name them or their semantics | **Not established.** |
| Storage and project scope | Transcripts at `~/.claude/projects/<encoded-cwd>/<uuid>.jsonl`; a rename is a `custom-title` entry appended to the transcript (seen in real transcripts) | Verified on disk. `listSessions` includes git worktrees of the same repository by default. |
| Native archive | Claude Code has **no archive concept** | Verified (CLI) and not stated by the SDK documentation. |
| **Active-session protection** | The running agent writes `~/.claude/sessions/<pid>.json` with `sessionId`, `cwd`, `status` (`busy` or `idle`), `procStart`, `kind`. Not documented as an interface. The SDK documents only that a resume of a session held by a *background* session is refused. | Observed (internal, undocumented). Whether an operation on a foreground session's file is refused is **not established**. |

## 4. What is not available through a supported mechanism (as of this research)

1. Claude Code **archive and restore**: no native operation.
2. Claude Code **rename, delete and list** other than through the Agent SDK, which is a new dependency, with delete unverified.
3. **Active-session detection** for sessions that run outside Studio, for either agent, other than Claude's undocumented session registry.
4. Tying a Codex session to a Studio terminal.

These are the subject of the decisions in the specification (D-1 to D-5). No Studio-only substitute was designed.

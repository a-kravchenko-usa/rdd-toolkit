# 007-agent-session-management — Feasibility evidence

Focused verification of 2026-12-18 requested by the Product Owner before planning. Agents: Claude Code 2.1.352, Codex CLI 0.178.0. SDK: `@anthropic-ai/claude-agent-sdk` 0.3.352, installed **only in a scratch directory outside the repository** (nothing was added to the project). Every session used was disposable, created in a folder under the session scratchpad; the Product Owner's sessions were not modified. All disposable sessions and their storage were removed afterwards (checked by id and by folder). One probe call was refused by the permission classifier because it chose a Codex session by file time, which could have been a real one; every later call selected the thread by its working folder only.

## Verdict

**No blocker for permanent deletion of inactive Claude sessions.** It is implementable safely through a supported mechanism, provided Studio adds its own in-use check (the SDK does not refuse a live session). The one open item is **distribution of the SDK** (licence, size): a Product Owner decision, D-6 in the plan.

## F-1 Claude: SDK list, rename, delete (verified)

| Check | Result |
|---|---|
| Entry points | The root entry exports `listSessions`, `getSessionInfo`, `renameSession`, `tagSession`, `archiveSession`, `unarchiveSession`, `deleteSession`. The lighter `/core` entry has the mutations but **not** `listSessions`. |
| Project scope | `listSessions({ dir, includeWorktrees: false })` returned only the sessions whose working directory is exactly `dir`: a **parent** folder returned none. With `includeWorktrees` left at its default the SDK adds git worktrees, so the option must be set to `false` (D-5). |
| Rename | `renameSession` appended a `custom-title` entry to the transcript; the next listing showed the new name as `summary` and `customTitle`. |
| Archive, restore | `archiveSession`, `unarchiveSession`: the listing then reports `archived: true`, then `false`; the transcript is not changed except by the later title; the mark is kept in a file beside it. **This contradicts the research note that Claude Code has no archive operation** (section "Consequence for D-2" in the plan). A prompt sent in an archived session later unarchives it (documented). |
| Delete | `deleteSession` removed `<id>.jsonl` and the `<id>/` folder; the listing no longer showed it; a search of `~/.claude` for the id found nothing else. Deleting an archived session and the session of a process killed earlier also worked. |
| Cost | Each call took 0 to 4 ms. No agent process was started and no model request was made (the calls are file operations; no child process appeared). |
| **Live session** | With a Claude process holding a session open, `renameSession` and `archiveSession` were **not refused**: the process went on running. The SDK offers no protection. |

## F-2 Claude: identifying active sessions (verified, undocumented source)

Each running Claude Code process writes `~/.claude/sessions/<pid>.json` (under `CLAUDE_CONFIG_DIR` when set) with `pid`, `sessionId`, `cwd`, `status` (`busy` or `idle`), `procStart`, `kind`, `entrypoint`. Observed:

| Case | Result |
|---|---|
| Interactive sessions started in the desktop app and in a terminal | Entry present; `status` follows the turn. |
| A `claude -p` process held open on a disposable session, started outside any Studio | Entry present, `idle`, `sessionId` equal to the one passed to `--session-id`. |
| The same session resumed by `--resume` | Entry carries the **same** `sessionId`. |
| Process ended by SIGTERM | Entry removed. |
| Process ended by SIGKILL | **Stale entry remains**; the process is gone (`kill -0` fails). Liveness is therefore "the entry exists **and** the pid is alive". |
| `procStart` | A UTC-style string, which differs from the local `ps -o lstart` text; it is not needed if only pid liveness is used, at the price of a false "running" when the pid is reused (safe direction). |

The file is **not a documented interface**. The plan therefore treats it as read-only evidence of *in use*, never as proof of *not in use* when it cannot be read: any unreadable registry or unparseable entry makes every Claude session "unknown", and archive and delete are refused for unknown (D-4, Option A).

## F-3 Codex: active-session protection (verified, native)

| Check | Result |
|---|---|
| `codex exec` busy in a command (separate process), then `thread/archive` and `thread/delete` from a different `codex app-server` | Both **refused natively**: `thread … already has an active writer`; the session continued. |
| An **idle** interactive Codex session (answered, waiting at the prompt, held by a pty) | `thread/archive` and `thread/delete` from another process **refused** the same way. |
| The same session after the process ended | Delete refused until the process had fully exited (about 20 s), then succeeded: the refusal follows the real open writer, with no stale lock. |
| Rename on a live session | `thread/name/set` succeeded (the agent allows it). |
| Listing | A separate server reports `status: notLoaded` for such a thread, so **the running state cannot be read from the list**: it is known only from the agent's refusal at the time of an operation. The default `thread/list` hides `exec` sessions; sessions started from a terminal carry a source such as `cli` or `vscode`, so the list must name every non-sub-agent source kind. |

## F-4 SDK dependency: size, distribution, compatibility

| Item | Measured |
|---|---|
| The package | 5.3 MB (`sdk.mjs` 1.4 MB). **Version 0.3.352 matches Claude Code 2.1.352**; Node `>=18.14` (the Toolkit supports `^20.19 || >=22.12`). |
| What `npm install` brings | Its **optional platform binary** `…-darwin-arm64`, **321 MB**, plus peer dependencies installed automatically by npm: `@anthropic-ai/sdk` 32 MB, `@modelcontextprotocol/sdk`, `zod ^4`. A scratch install is **390 MB**. The session functions need none of them: `sdk.mjs` imports only Node built-ins. |
| Licence | `LICENSE.md`: "© Anthropic PBC. All rights reserved. Use is subject to the Legal Agreements…". **Not MIT.** `THIRD-PARTY-NOTICES.md` and the constitution's *open-source accessibility* rule describe MIT components only. |
| Compatibility | Functions are tied to Claude Code's transcript and mark files; the SDK moves with the agent's version. Studio would pin one SDK version, so a much newer or older Claude Code is not guaranteed to match: unsupported combinations must be detected and shown as unavailable (version compared with the agent's reported version). Not proven beyond 2.1.352. |
| Alternatives | Writing the transcript entries and the archive mark ourselves is exactly the unsupported route the direction forbids. `claude purge` deletes a whole project and is never used. |

## Not verified

- Behavior with Claude Code versions other than 2.1.352 and Codex versions other than 0.178.0.
- A symbolic-link alias of the project root against either agent's stored path (to be covered at fixture level and in the real-agent check).
- Whether native Claude Code's own `/resume` picker hides an archived session.
- The time between the registry check and the operation (a session started in that instant), a small residual window accepted and recorded.

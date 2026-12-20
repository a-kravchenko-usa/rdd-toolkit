# 006-agent-context-usage-indicator — Research notes

Evidence behind [01-spec.md](./01-spec.md). Gathered on 2026-12-17 on macOS 27.2, with **Claude Code 2.1.352** and **OpenAI Codex 0.178.0**. No other version was examined.

Each statement is marked **[Doc]** (vendor documentation), **[Observed]** (measured with the real program) or **[Assumed]**.

## Method

The real `claude` and `codex` executables ran in pseudo-terminals against a fake model server on `127.0.0.1` that answered with chosen token counts. Configuration and home folders were throwaway and the keys were dummies. No AI request was made, and no user setting, account or project file was read or changed by these runs.

**Limit of this method:** the token counts were invented by the mock, so it proves *what is reported, when, and for which session*, not that a vendor's own count is right. A check against a real model is left to Implement.

Separately, the presence (never the values) of `statusLine`, `hooks`, `disableAllHooks`, `notify` and `status_line` was checked in this computer's own agent settings: none is set.

## 1. Studio today

| Fact | Source |
|---|---|
| A terminal started by a command already records its agent (`SessionItem.agent`); a shell records none, even if the user types `claude` in it | `apps/studio/src/server/terminal/registry.ts`, `server/commands.ts` |
| The terminal list is pushed to pages only when something changes | `registry.ts` (`#changed`) |
| Optional adapter members are the pattern for agent differences | `packages/agents/src/invocation.ts`, `contract.ts` |
| The terminal header is the presentation package's `TerminalCloudFrame`, with optional parts; existing tooltips are the browser's own (`title`) | `packages/presentation/src/windows/TerminalCloudFrame.tsx` |
| Guards: terminal code names no agent and does not import the Agents package; output is untrusted and no title or OSC handler exists | `product/agent-integrations.md`, `product/studio.md` |
| Adapter arguments are documented as never carrying configuration. The one approved exception is Codex's session-scoped effort override | `invocation.ts` (`fixedArguments`), `product/agent-integrations.md` |
| No environment variable is set for an agent, no endpoint accepts a request body, and every request needs the page's session | `product/studio.md` |
| Codex is always started with `--no-daemon`, so that its task ends with its terminal (v3/002, D15) | `codex-invocation.ts` |

## 2. Claude Code

### Where a measurement can come from

| Mechanism | Tokens | Window | Verdict |
|---|---|---|---|
| **Status line command**: receives JSON with `context_window` | Yes | Yes | **Documented and sufficient** [Doc, Observed] |
| Hooks (`Stop`, `Interrupt`, …) | No. The `Stop` input held only the window size, which is undocumented [Observed] | Partly | Good turn signals, not a measurement |
| Transcript file | Yes | No | Rejected: the format is documented as internal and changing between versions [Doc] |
| Terminal output | – | – | Excluded by the request |

The status line command runs locally and uses no API tokens [Doc].

### What was observed

| Event | Result |
|---|---|
| Session start, nothing answered yet | `used_percentage` is `null`, tokens are 0: no measurement |
| A completed turn | `UserPromptSubmit`, then `Stop`, then the status report **about 0.3 s after `Stop`** (documented 300 ms debounce) |
| Interrupted with Esc | `Interrupt` fires and `Stop` does not; no new report followed |
| Manual `/compact` | The report is **empty** (zeros, `null`) until the next answer; the next turn reported the reduced value |
| Automatic compaction inside a turn | A zero report mid-turn, then a real one after `Stop` |
| `/clear` | The same terminal continues under a **new session id**, with an empty report |
| `--resume` | A report at launch, before any turn: 20,000 tokens as 2%. The first completed turn used the normal base (30,000 tokens as 8%) |
| Silent command (prints nothing) | No text appears in Claude's interface, and the report still arrives |

The status line also updates on each assistant message within a turn [Doc], so a turn-end signal is needed to honor "update only at the end of a turn".

### Two different percentages

Since 2.1.336, `used_percentage` is relative to the **auto-compact window**, not the model's window [Doc]. Current models with a 1M window compact near 400K tokens by default [Doc].

| Tokens | Model window | Share of the model window | Claude's `used_percentage` [Observed] |
|---|---|---|---|
| 50,000 | 1,000,000 | 5% | 13% |
| 120,000 | 1,000,000 | 12% | 30% |
| 380,000 | 1,000,000 | 38% | 95% |
| 380,000, after Claude raised its auto-compact window to 793K | 1,000,000 | 38% | 48% |

### Attaching it without touching the user's settings

- `--settings <json>` applies to one session and writes no file [Doc].
- Hooks passed this way are **added** to the user's: the user's own `Stop` hook still ran [Doc, Observed].
- A status line passed this way **replaces** the user's own for that session: the user's command never ran [Observed]. There is one status line only.
- Nothing runs until the user accepts Claude's folder trust dialog, or when `disableAllHooks` is set; managed settings win over `--settings` [Doc].

## 3. OpenAI Codex

| Mechanism | Tokens | Window | Session match | Problem |
|---|---|---|---|---|
| **App server** (`thread/tokenUsage/updated`, `turn/completed`), with the terminal attached through `--remote unix://…` | Yes | Yes | Exact | Works [Observed], but Studio would run and end a Codex server for each terminal. **The server kept running after the terminal program was gone** [Observed], which reverses D15. Studio's connection would also be a full client of the session. `codex app-server` is labeled experimental in its own help |
| Hooks (`PostModelRequest`, `Stop`) passed with `-c` | Yes | **No** | Exact | Codex opens on a **blocking "Hooks need review" question**, and runs no hook until the user trusts it [Observed]. The bypass flag would also run the user's own untrusted hooks |
| Session file (rollout) | Yes | Yes | No supported way to find the right file | OpenAI documents the transcript format as not a stable interface [Doc] |
| `notify` | No | No | Thread id only | Replaces the user's own `notify`; also fired for Codex's internal side threads [Observed] |
| Terminal title or Codex's own status line | Text | Text | Exact | Terminal output, and replaces the user's setting |

**Conclusion.** Codex 0.178.0 has no mechanism that is at once documented, complete, unobtrusive and compatible with how the Toolkit starts it. The app server is the only sound candidate, and it is a change of how Codex is run, not a small addition.

Not examined: whether Skills, project instructions, approvals and sandboxing behave the same in a Codex started through the app server **[Assumed unknown]**.

## 4. Public Documentation impact (PM-1)

`node tools/presentation/dist/cli.js impact` was run on 2026-12-17. It exits 1: **drift already exists before this Story**, from sources changed after the pages were last verified (the list includes `product/studio.md`, `product/agent-integrations.md`, `product/visual-world.md` and `WorldLayout.tsx`). This Story did not cause it.

Pages whose statements this Story affects:

| Page | Why |
|---|---|
| `studio/terminals` | Describes the header, and "What Studio passes" to the agent |
| `reference/agent-integrations` | Lists what each integration supports |
| `guides/ai-agents` | Differences between agents, to be checked |

Every other page that declares a changed source needs its digest re-verified at Reconcile.

## Sources

- Claude Code: [status line](https://code.claude.com/docs/en/statusline), [hooks](https://code.claude.com/docs/en/hooks), [settings](https://code.claude.com/docs/en/settings), [settings reference](https://code.claude.com/docs/en/settings-reference), [model configuration](https://code.claude.com/docs/en/model-config), [sessions](https://code.claude.com/docs/en/sessions)
- Codex: [hooks](https://developers.openai.com/codex/hooks), [app server](https://developers.openai.com/codex/app-server), [configuration reference](https://developers.openai.com/codex/config-reference), [advanced configuration](https://developers.openai.com/codex/config-advanced), and the protocol schema generated locally by `codex app-server generate-json-schema`

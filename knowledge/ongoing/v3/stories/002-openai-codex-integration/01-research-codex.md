# Research: OpenAI Codex CLI capabilities

Discovery notes for [01-spec.md](./01-spec.md), taken on 2026-12-15. They record what OpenAI's documentation says and does not say. They are input to the specification and to Plan, not verified behavior.

## Method and limits

- Read OpenAI's official documentation and the `openai/codex` README. `developers.openai.com/codex/*` now redirects to `learn.chatgpt.com/docs/*`.
- The pages were read through a summarizing fetch tool, and some were truncated. Exact flags, values and quotations must be re-read at Plan before a design depends on them.
- **Nothing here was verified by running Codex.** The locally installed CLI (`@openai/codex` 0.80.0, npm) was blocked by macOS when its version was queried on 2026-12-15, because its signing certificate is revoked (see the last section). No Codex session was started and no model was called.
- "Not documented" means the pages read are silent. It does not mean the capability is absent.

## Findings

| Topic | What the documentation says | Source |
|---|---|---|
| Executable and start | `codex` with no subcommand opens the interactive TUI; an optional `PROMPT` argument is the initial prompt | [CLI commands](https://learn.chatgpt.com/docs/developer-commands?surface=cli) |
| `--` before the prompt; `--version` output | Not documented | same |
| Subcommands (a prompt must never dispatch as one) | Include `agents`, `app`, `app-server`, `archive`, `completion`, `debug`, `delete`, `doctor`, `exec` (`e`), `execpolicy`, `features`, `fork`, `login`, `logout`, `mcp`, `plugin`, `queue`, `remote-control`, `resume`, `review`, `sandbox`, `unarchive`, `update` | same |
| Model | `--model` / `-m`, global, so it applies to the TUI and to `resume`. No stable aliases are documented; available ids depend on the signed-in account or workspace | [CLI commands](https://learn.chatgpt.com/docs/developer-commands?surface=cli), [config reference](https://learn.chatgpt.com/docs/config-file/config-reference) |
| Reasoning effort | **No dedicated flag is documented.** Set by config key `model_reasoning_effort`, by a generic `-c key=value` override that applies to a single run, or in session by `/model`. Levels named: `low`, `medium`, `high`, `xhigh`, `max`, `ultra`, depending on model and client | [config reference](https://learn.chatgpt.com/docs/config-file/config-reference), [advanced config](https://learn.chatgpt.com/docs/config-file/config-advanced) |
| Change in a running session | `/model [model] [--reasoning=<level>]`. Whether the choice is saved as the user's default is not documented | [CLI commands](https://learn.chatgpt.com/docs/developer-commands?surface=cli) |
| Resume | `codex resume [SESSION_ID]` (UUID or name), `--last` (most recent in the current directory), `--all`; without arguments, a picker. A prompt argument on interactive `codex resume` is not documented (`codex exec resume` documents one) | same |
| Identity of a new session | **No way for the caller to assign the id of a new interactive session is documented.** Documented ways to learn it: command hooks receive `session_id` on stdin; the `notify` program (user config only) receives `thread-id` after a turn completes. No environment variable, exit message or session-file contract is documented | [hooks](https://learn.chatgpt.com/docs/hooks), [advanced config](https://learn.chatgpt.com/docs/config-file/config-advanced) |
| Project skills | Discovered at `.agents/skills/<name>/SKILL.md`, scanned from the working directory up to the repository root. User skills at `$HOME/.agents/skills`, admin at `/etc/codex/skills`. Frontmatter requires `name` and `description`. Symlinked skill folders are followed | [skills](https://learn.chatgpt.com/docs/build-skills) |
| Skill invocation | Explicit: a `$` mention, or `/skills`. Implicit invocation is on by default. **Whether a `$name` mention in the initial prompt argument is honored is not documented** | same |
| Same-name skills | Not merged; both can appear in the selector. Precedence between scopes is not documented | same |
| Project instructions | `AGENTS.md` is read natively, from the project root down to the working directory; `AGENTS.override.md` in a directory is taken instead of that directory's `AGENTS.md`. Documented default cap `project_doc_max_bytes` of 32 KiB (the config reference states no default). `@file` imports are not documented | [AGENTS.md guide](https://learn.chatgpt.com/docs/agent-configuration/agents-md) |
| Trust and defaults | Codex may start read-only until the user trusts the directory. Version-controlled folders default to workspace write with on-request approvals; folders without version control default to read-only. Inside workspace write, `.git`, `.agents` and `.codex` are read-only | [approvals and security](https://learn.chatgpt.com/docs/agent-approvals-security) |
| Project config | `.codex/config.toml` and `.codex/hooks.json` load only in trusted projects | [advanced config](https://learn.chatgpt.com/docs/config-file/config-advanced), [hooks](https://learn.chatgpt.com/docs/hooks) |

## Differences from Claude Code that shape the specification

1. **Skill location and syntax.** `.agents/skills/` and `$rdd-plan`, against `.claude/skills/` and `/rdd-plan`.
2. **No pointer file is needed.** Codex reads `AGENTS.md` itself, and no import syntax exists for the three other governing documents.
3. **No caller-assigned session id.** Studio's continuation for Claude Code is built on `--session-id <uuid>`; the same design cannot be assumed for Codex.
4. **No effort flag.** Effort at start needs a generic configuration override, a class of argument the Toolkit currently never passes.
5. **No stable model aliases.** A declared model list can go stale.
6. **No separate effort command.** `/model` covers model and effort, and its persistence is undocumented.

## To establish at Plan, with a working Codex

Each needs a real Codex run, which needs the Product Owner's authorization (model-calling runs separately):

- that `codex -- "$rdd-specify <text>"`, or another argument form, runs the installed project Skill from the initial prompt argument;
- how a prompt that equals a subcommand name, or begins with `-`, is kept from being parsed as one;
- the `--version` output and exit status that detection relies on;
- that `-c model_reasoning_effort=<level>` applies to the run and leaves `~/.codex/config.toml` unchanged;
- whether `/model` saves the choice as the user's default;
- whether any documented mechanism gives Studio the exact id of a session it started, without writing Codex configuration or reading Codex's private files.

## Observation: a revoked Codex build on macOS

On 2026-12-15, `codex --version` against `@openai/codex` 0.80.0 was stopped by macOS before it ran (`amfid`: `Trust evaluate failure: [leaf Revocation6]`, `Broken signature with Team ID fatal`). macOS showed "Malware Blocked and Moved to Trash" and moved the native binary out of the npm package, leaving the `codex` launcher on the search path.

OpenAI announced revocations of the certificates that signed earlier macOS builds: [Axios incident](https://openai.com/index/axios-developer-tool-compromise/) and [TanStack incident](https://openai.com/index/our-response-to-the-tanstack-npm-supply-chain-attack/). The same dialog is reported for other npm versions in [openai/codex#34737](https://github.com/openai/codex/issues/34737).

Consequence for this Story: **availability detection runs the agent's executable, so on such a machine the detection itself raises a system malware alert.** Detection must therefore happen only on an explicit user action and never on a timer.

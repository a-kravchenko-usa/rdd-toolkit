# Research: delivering a command into an existing Claude Code session (FR-017)

- **Story:** `knowledge/ongoing/v2/stories/010-visual-command-integration/`
- **Date:** 2026-12-12, during `/rdd-plan`, on the Product Owner's instruction to investigate FR-017 first.
- **Method:** documentation and local inspection only.
  - **Documentation:** Claude Code's official documentation, read through a web-fetch agent:
    - [channels](https://code.claude.com/docs/en/channels) and [channels reference](https://code.claude.com/docs/en/channels-reference);
    - [hooks](https://code.claude.com/docs/en/hooks);
    - [CLI reference](https://code.claude.com/docs/en/cli-reference);
    - [model configuration](https://code.claude.com/docs/en/model-config);
    - [sessions](https://code.claude.com/docs/en/sessions);
    - [agent view](https://code.claude.com/docs/en/agent-view) (part of it read only as a summary, marked below);
    - [interactive mode](https://code.claude.com/docs/en/interactive-mode).
  - **Local inspection:** the installed `claude` executable on this machine (`claude --version`: **2.1.96**, `claude --help`, and a search of the executable's strings).
  - **Not done:** no model was called and no Claude Code session was started.
- **Version gap, stated first.** The documentation describes Claude Code versions far newer than the one installed here: it names features that need v2.1.257, v2.1.285 and later. Story `v1/004`'s compatibility record also observed 2.1.337 on the Product Owner's machine. A documented feature is therefore **not** evidence that the installed agent has it. Every mechanism below is judged on the documentation, and its version requirement is given where the documentation states one.

## 1. What FR-017 requires

The approved FR-017 requires each of the following, or a refusal:
- **(a)** delivery to the selected Studio-started session's **running** agent;
- **(b)** only when the agent is ready for a new user message, established by a facility of the agent's own, never from output and never assumed;
- **(c)** whole and unchanged, never as keystrokes, never merged with the user's unsent input;
- **(d)** visible as the user's message in that conversation;
- **(e)** at most once.

The command must also be the methodology command in the adapter's form, `/<command> <text>` (FR-003).

## 2. Findings

### 2.1 Interactive sessions have no documented input channel except the terminal

- Claude Code's documented input for an interactive session is its terminal. Prompts typed while it works are queued by its own input box (interactive mode).
- Streamed input (`--input-format stream-json`) exists **only with `--print`**, which is non-interactive. This holds both locally in 2.1.96 and in the CLI reference.
- No hook can add a new user message to an idle interactive session:
  - UserPromptSubmit can block a prompt or add context, but cannot replace it.
  - Stop's `decision: block` continues the current turn with a reason; it does not reach a session that already waits for input.
  - SessionStart's initial message applies to `-p`, the Agent SDK and other non-terminal surfaces.

### 2.2 Readiness signals exist, delivery does not

These documented signals exist:
- the Notification hook's `idle_prompt` (summary: about 60 s after the last response) and `permission_prompt` (after about 6 s);
- Stop (the turn finished);
- PermissionRequest (immediate);
- the `claude agents --json` listing, with each session's `status` (`busy`, `waiting`, `idle`) and `waitingFor` (`permission prompt`, `input needed`, `dialog open`, and others). The documentation calls this the supported way to read session state from outside.

Their limits:
- **No minimum version** is stated for `claude agents --json`. Locally, `claude agents` in 2.1.96 lists *configured subagents* and has no such option.
- **Configuration:** hooks are configured in settings files (user, project, local, managed, plugin, skill). That `--settings` can define hooks is not documented. Using hooks would therefore mean writing to the user's or project's agent settings (BR-7).
- **No signal for unsent input.** None tells whether the user has typed into the agent's input box without sending (FR-017 (c)).
- **No delivery.** A readiness signal alone delivers nothing. The only way left into a running interactive session is writing to its terminal, which FR-017 forbids.

### 2.3 Channels (research preview): delivery, but not as a user command

**How it works.** A *channel* is an MCP server that Claude Code starts over stdio. The server pushes `notifications/claude/channel` events into the running session ([channels reference](https://code.claude.com/docs/en/channels-reference)).

**What it does well:**
- **Busy agent:** events are queued while the agent is busy and processed in order on the next turn.
- **User's typing:** events do not touch the user's input box.
- **Permission prompts:** answering them needs a separate permission-relay capability, which Studio would not declare.

**Where it fails:**
- **(d) and FR-003:** an event reaches the model as a tagged `<channel source="…">` block, not as the user's message. The documentation does not say that a slash command or Skill is expanded from it. `/rdd-plan …` would be text the model may or may not act on, not a command invocation.
- **Status and access:**
  - It is a research preview.
  - It needs claude.ai or Console API-key authentication, and is not available on Bedrock, Google Cloud or Foundry.
  - Organizations must enable it.
  - During the preview, `--channels` accepts only allowlisted plugins. A custom server needs `--dangerously-load-development-channels`, which asks the user for confirmation at every interactive start.
- **Architecture:**
  - Studio would ship an MCP stdio server.
  - It would add an authenticated local bridge from Studio's server to each session's channel server.
  - The adapter would pass channel and MCP-configuration flags at every start.
- **Versions:** no minimum version is stated. The installed 2.1.96 contains the strings `--channels` and `notifications/claude/channel`, which suggests some support, unverified.

### 2.4 Background sessions (`claude --bg`, agent view, research preview): delivery, but never of a slash command

**How it works.**
- A background session is owned by a Claude Code supervisor process rather than by a terminal.
- A terminal views it with `claude attach <id>`, and detaching never stops it.
- `claude --resume <id> "<prompt>"` on a running background session sends the prompt as its **next turn**, then attaches.
- `claude agents --json` reports its state.

**Where it fails:**
- **The blocking limit:** the [sessions page](https://code.claude.com/docs/en/sessions) states that a prompt starting with `/` or `!` is **not sent**. A prompt is also not sent while the session waits on an answer to a question. A methodology command `/rdd-plan …` therefore **cannot be delivered this way at all**. Rewording it as non-slash text would invent a command contract (FR-003, BR-1).
- **Versions:** resuming a running background session needs v2.1.285 or later, and attaching by name v2.1.290 or later. The installed agent is 2.1.96.
- **Conflict with approved decisions:**
  - Sessions outlive their terminals and Studio itself, which contradicts the approved OQ-7 (the terminal ends when its agent exits) and Studio's ending of its sessions (Story `v2/004` FR-016).
  - A supervisor outside Studio's control would run the user's agents.

### 2.5 Resuming a conversation by its identity: documented, but only after the agent has ended

- `--session-id <uuid>` starts a conversation with an identity the caller chooses.
- `--resume <id>` with a prompt (`claude -r "<session>" "query"` in the CLI reference) starts an interactive agent on that conversation's history, with the prompt.
- Both are present in the installed 2.1.96 (`claude --help`) and in the current reference.
- **The warning:** the [sessions page](https://code.claude.com/docs/en/sessions) says that resuming one session in two processes at once makes both write to one transcript, and messages can then be lost. No lock or refusal is documented for ordinary sessions.
- **Safe use:** this mechanism is safe only when the conversation's previous process has ended.
- **What is not documented** is that a slash command in a resumed session's initial prompt is expanded as a command. That the initial prompt `/<name>` runs a Skill in a new session was established by Story `v1/004`'s compatibility record. Confirming it for `--resume` needs one real-agent check that calls a model, which requires the Product Owner's authorization.

### 2.6 Model and reasoning effort (FR-014)

- **`--model`:** documented both locally (2.1.96) and in the reference.
  - Accepts an alias (`sonnet`, `opus`; the reference also lists `haiku`, `fable`, `best`, `default`, `opusplan`, `sonnet[1m]`, `opus[1m]`) or a full model name.
  - Aliases resolve to the provider's latest model of that family.
- **`--effort`:**
  - Locally (2.1.96): `low`, `medium`, `high`, `max`.
  - Current reference: `low`, `medium`, `high`, `xhigh`, `max`, `ultracode` (`ultracode` needs v2.1.203 or later).
  - Available levels depend on the model, and an unsupported level runs as the nearest supported one below it. Models not listed do not support effort.
- **Neither is a forbidden category.** Neither flag changes permissions, approvals, checks, credentials, configuration or sandboxing.

## 3. Conclusion

**No documented, generally available mechanism delivers a methodology command into a running interactive Claude Code session while meeting FR-017 (a) to (e).**

| Mechanism | Why it falls short |
|---|---|
| Hooks | Give readiness without delivery. |
| Channels | Deliver a tagged event rather than the user's command, behind a research preview and a "dangerously" development flag. |
| Background sessions | Refuse every `/` prompt, need a far newer agent, and change who owns the agent's process. |
| Conversation resumption | The only documented, local, non-preview mechanism. It delivers the command exactly as a new session's initial prompt (FR-003, FR-015), and meets (b) to (e) by construction, but only **after the previous agent process has ended**. That changes (a) from "running agent" to "an ended Studio-started conversation". |

The alternatives, their limitations and estimated effort are in [02-plan.md](./02-plan.md), section 2.1 and plan decision PD-1.

## 4. Real-agent compatibility check RA-1 (2026-12-12)

The Product Owner authorized RA-1, and ran it in a disposable project on 2026-12-12. The check confirmed the resumption mechanism with the product's exact argument forms:
- On Claude Code **2.1.346**, `--session-id <uuid> -- "/<skill> <args>"` and, after `/exit`, `--resume <uuid> -- "/<skill> <args>"` both ran the project Skill as a command. The resumed one continued the same conversation and history.
- `--model` (`haiku`, `sonnet`) and `--effort high` (on Sonnet 5.5) took effect.

On 2.1.96 the first call hit an expired login. Claude Code auto-updated to 2.1.346 mid-check. Effort is not recorded for models that do not support it. Full results and limitations: [02-plan.md section 7.4](./02-plan.md).

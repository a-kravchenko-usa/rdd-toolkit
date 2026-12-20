# Research notes for Plan

Evidence behind [02-plan.md](./02-plan.md), gathered on 2026-12-15 without running Codex and without any model call. It extends the Specify-stage notes in [01-research-codex.md](./01-research-codex.md).

## How to read the confidence column

- **Source:** read in the Codex source code at the named release. Says what the code contains, not what a run does.
- **Docs:** stated in the vendor's official documentation.
- **Inferred:** follows from what was read, but the deciding code or behavior was not seen.
- **Not found:** looked for and not established.

All external pages were read through a summarizing fetch tool. Code identifiers below were reported from the files; anything a design depends on is re-checked by an experiment in [02-experiments.md](./02-experiments.md) or re-read at Implement.

## Codex CLI, release `rust-v0.178.0` (published 2026-12-15, current stable)

Root of the paths below: <https://github.com/openai/codex/tree/rust-v0.178.0/codex-rs>

| # | Finding | Where | Confidence |
|---|---|---|---|
| R1 | The interactive prompt is an optional positional `PROMPT` on the same parser that owns the subcommands | `cli/src/main.rs` (`MultitoolCli`), `tui/src/cli.rs` (`TuiCli.prompt`) | Source |
| R2 | That `--` forces `resume`, or a value beginning with `-`, to be read as the prompt. No test for either was found | clap semantics | Inferred |
| R3 | Some words (`cloud`, `cloud-tasks`, `apply`, `a`) are specially rejected when they would be parsed as a root prompt | `cli/src/config_override_args.rs` | Source |
| R4 | A `$name` token in plain text selects a Skill, **only if exactly one enabled Skill has that name**. With two Skills of one name, the plain mention selects neither. A link form `[$name](<path>)` matches by path regardless of the count | `skills/src/selection.rs` (`select_skills_from_mentions`: `if skill_count != 1 \|\| connector_count != 0 { continue; }`), `skills/src/mentions.rs` | Source |
| R5 | Every `$` token in the text is scanned, so `$rdd-implement` written in the user's own instructions would select that Skill too. Common environment variable names such as `$HOME` are ignored | `skills/src/mentions.rs` (`extract_tool_mentions`, `is_common_env_var`) | Source |
| R6 | The initial prompt argument becomes the initial user message and is queued until the session is configured | `tui/src/app/startup.rs` (`create_initial_user_message`, `set_queue_submissions_until_session_configured`) | Source |
| R7 | Whether the Skill list is loaded before that queued message is resolved | Startup Skill refresh appears not to be awaited | Not found |
| R8 | No flag, environment variable or config key to choose the id of a new interactive session was found, and none that writes the id to a caller-chosen place. This describes this release as read; it is not a proof that no mechanism can exist | `tui/src/cli.rs`; `resume_session_id` is `#[clap(skip)]` | Source |
| R9 | On exit the TUI prints `To continue this session, run:` and `codex resume <id>` when the session is resumable | `tui/src/app.rs` (`format_exit_messages`) | Source |
| R10 | `codex resume <id> [PROMPT]` accepts a prompt | `cli/src/main.rs`, test `resume_with_session_id_accepts_prompt_positional` | Source |
| R11 | `ReasoningEffort` wire values: `none`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max`, `ultra`, `persistent`. **An unknown non-empty value is not rejected at parse time**; it becomes `Custom(...)`. A level a model does not support produces an error naming the supported ones | `protocol/src/openai_models.rs`, `protocol/src/openai_models/catalog_selection.rs` | Source |
| R12 | A `-c` override is a session-flags config layer and is not written back | `tui/src/app/model_defaults.rs` (`ConfigLayerSource::SessionFlags`); the write side was not read | Inferred |
| R13 | In the `/model` picker, the `s` key applies the choice to the session only (no config write). Enter takes the default path, which leads to a function that writes `config.toml` | `tui/src/chatwidget/model_popups.rs`, `session_model_selection.rs`, `tui/src/app/model_defaults.rs`. The event-to-handler step for Enter was not read | Source for `s`; Inferred for Enter |
| R14 | `codex debug models` prints the raw model catalog as JSON; `--bundled` skips the refresh. It is a command under "Debugging tools" | `cli/src/main.rs` (`DebugSubcommand::Models`) | Source |
| R15 | `--model` / `-m` is a plain string option with no client-side value check | `utils/cli/src/shared_options.rs` | Source |
| R16 | `CODEX_HOME` selects the home directory for config, profiles and `auth.json`; the keyring entry is keyed by a hash of the `CODEX_HOME` path | `utils/home-dir/src/lib.rs`, `login/src/auth/storage.rs` | Source |
| R17 | Skills still load in a project that is not yet trusted | startup warning text in `tui/src/app/startup_prompts.rs` | Source |
| R18 | That `<cwd>/.agents/skills` is a Skill root when the folder is in no Git repository | loader implementation not located | Not found |
| R19 | Frontmatter length limits for `name` and `description` | loader implementation not located | Not found |

## Codex CLI, follow-up for the Plan review

Same release, read on 2026-12-15 after the Product Owner's Plan review.

| # | Finding | Where | Confidence |
|---|---|---|---|
| R20 | The path-qualified reference `[$name](path)` selects the Skill whose `SKILL.md` path equals `path`. The name is not compared, and if no Skill has that path nothing is selected (no fallback to the name). The path ends at the first `)`, there is no escaping or percent-decoding, and spaces are preserved. Resolution of a relative path was not established | `skills/src/mentions.rs` (`parse_linked_tool_mention`), `skills/src/selection.rs`, tests in `skills/src/selection_tests.rs` (incl. `collect_explicit_skill_mentions_skips_missing_path_with_no_fallback`) | Source |
| R21 | `[$name](path)` was not found in OpenAI's documentation as syntax a user or integrator may write | [Skills](https://learn.chatgpt.com/docs/build-skills), [App Server](https://learn.chatgpt.com/docs/app-server), `app-server/README.md` at the tag | Docs (absence in the pages read) |
| R22 | What is documented: mention a Skill with `$skill-name`. The App Server docs add a structured `skill` input item alongside the text, which the interactive CLI's prompt argument does not offer | same pages | Docs |
| R23 | A plain `$other-skill` elsewhere in the same text **is also selected**, including when the text begins with a path-qualified reference. The scanner does not skip backticks or fenced code. No escape, flag or config key that disables the scan was found | `skills/src/mentions.rs` (`extract_tool_mentions_with_sigil`), `skills/src/selection.rs` (`select_skills_from_mentions`) | Source |
| R24 | With no project root marker (default `.git`), the working directory itself is the only repository Skill root: `<cwd>/.agents/skills`. Parents are not searched. `$HOME/.agents/skills` is a user root independent of the value of `CODEX_HOME`, and `$CODEX_HOME/skills` is a deprecated user root that is still loaded | `ext/skills/src/host_roots.rs` (`repo_agents_skill_roots`, `roots_from_layer_stack`) | Source |
| R25 | The CLI prompt argument is delivered as plain text, without the mention bindings the composer attaches to typed input | `tui/src/app/startup.rs` (comment: "CLI prompt args are plain strings") | Source |
| R26 | With no project root marker, `<cwd>/AGENTS.md` is still loaded. **It is not loaded when the project is marked untrusted** | `core/src/agents_md.rs` (header comment; `load_project_instructions`: `if config.active_project.is_untrusted() …`) | Source; the no-marker rule also in [Docs](https://learn.chatgpt.com/docs/agent-configuration/agents-md) |

## Codex CLI, follow-up on untrusted projects

Same release, read on 2026-12-15 at the Product Owner's direction. Nothing was run.

| # | Finding | Where | Confidence |
|---|---|---|---|
| R27 | In a project that is untrusted, project `AGENTS.md` discovery returns before reading anything, **including the file in the working directory**. User-level instructions are not behind that check. Whether an unanswered trust prompt counts as untrusted was not established | `core/src/agents_md.rs` (`load_project_instructions`: `if config.active_project.is_untrusted() \|\| config.project_doc_max_bytes == 0 { return Ok(loaded); }`) | Source |
| R28 | The startup warning for such a project says that project-local config, hooks and exec policies are disabled "until the project is trusted, but skills still load". **It does not mention `AGENTS.md`**, and no other message about skipped instructions was found | `tui/src/app/startup_prompts.rs` (`project_config_warning`) | Source |
| R29 | **No documented command, flag or App Server method that tells an external launcher whether a folder is trusted was found.** Documented ways to see what was loaded are an opt-in TUI log and `codex debug prompt-input`, marked experimental. `codex doctor` does not list instruction files | [AGENTS.md guide](https://learn.chatgpt.com/docs/agent-configuration/agents-md), [CLI commands](https://learn.chatgpt.com/docs/developer-commands?surface=cli) | Docs (absence in the pages read) |
| R30 | `codex exec --trust` and `codex review --trust` persist trust, and `--dangerously-bypass-hook-trust` and `--dangerously-bypass-approvals-and-sandbox` bypass protections. The Toolkit must pass none of them | [CLI commands](https://learn.chatgpt.com/docs/developer-commands?surface=cli) | Docs |

## Claude Code, isolation of a test session

Official documentation at <https://code.claude.com/docs/en/>.

| # | Finding | Source page | Confidence |
|---|---|---|---|
| C1 | Auto memory is stored under `~/.claude/projects/<project>/memory/`, keyed by Git repository root, or by project root outside Git | [memory](https://code.claude.com/docs/en/memory) | Docs |
| C2 | `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` turns auto memory off for one launch | [env-vars](https://code.claude.com/docs/en/env-vars) | Docs |
| C3 | `CLAUDE_CONFIG_DIR=<dir>` relocates personal settings and session history. On macOS the Keychain entry is keyed to the directory, so a new directory needs its own login | [claude-directory](https://code.claude.com/docs/en/claude-directory), [authentication](https://code.claude.com/docs/en/authentication) | Docs |
| C4 | That a relocated config directory also leaves out `~/.claude/CLAUDE.md` and user Skills | [memory](https://code.claude.com/docs/en/memory), [debug-your-config](https://code.claude.com/docs/en/debug-your-config) | Inferred; checked in the session with `/memory` and `/context` |
| C5 | `--bare` and `--safe-mode` also switch off project Skills or project instructions, so neither can be used for an RDD run | [headless](https://code.claude.com/docs/en/headless), [debug-your-config](https://code.claude.com/docs/en/debug-your-config) | Docs |
| C6 | `CLAUDE.md` files load from the working directory and every ancestor; `claudeMdExcludes` excludes paths | [memory](https://code.claude.com/docs/en/memory) | Docs |

## Prices used for the cost estimate

From <https://developers.openai.com/api/docs/pricing> and <https://learn.chatgpt.com/docs/models>, read 2026-12-15. USD per 1M tokens: input / cached input / output.

| Model | Price | Note |
|---|---|---|
| `gpt-6.2-sol` | 2.00 / 0.10 / 10.00 | Recommended for everyday work |
| `gpt-6.1-terra` | 1.00 / 0.05 / 5.00 | Cheaper |
| `gpt-6-luna` | 0.10 / 0.01 / 0.50 | Cheapest |

With a ChatGPT plan login, Codex CLI usage draws on the plan's allowance instead of API billing ([Codex pricing](https://learn.chatgpt.com/docs/pricing)).

For Claude Code, the reference is this repository's own measurement in Story v3/001: [11 sessions for $11.76, and 9 sessions for about $7.5](../001-existing-project-migration/001-existing-project-migration.md), doing methodology work on small projects.

## Facts about this Mac

Checked by listing files only. No Codex executable was run.

- `~/.agents/skills` does not exist, and neither `~/.claude/skills` nor `~/.codex/skills` contains an `rdd-*` Skill, so no same-name collision (R4) exists here today.
- `~/CLAUDE.md` and `~/AGENTS.md` do not exist. `~/.claude/CLAUDE.md` exists, so an isolated Claude session must be checked for it (C4).
- The npm Codex's native binary is gone (moved to Trash by macOS). A second Codex binary is present inside the VS Code extension `openai.chatgpt` 26.51212.32238 and was running on 2026-12-15. Its CLI version was not queried.

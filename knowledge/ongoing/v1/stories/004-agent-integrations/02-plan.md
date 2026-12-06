# 004-agent-integrations — Technical Plan

**Input:** approved [`01-spec.md`](./01-spec.md) revision 2 (Product Owner, 2026-12-06; 25 FR, 22 AC, 10 BR, 9 NFR; amendments in spec §11).

**Status:** revision 1, awaiting Product Owner approval. The compatibility investigation (FR-024, §0) found results that differ from what the specification assumes, or that the specification leaves to Plan. These are listed as decisions **D-1 to D-6** in §0.6, with the specification clarifications they would require. None of the clarifications has been applied to `01-spec.md` yet. They will be applied, preserving identifiers, only after approval.

**Context checked during planning:**
- **Show-Runners:** none configured (`knowledge/fundamental/show-runners/` is absent). No brief, no review obligation.
- **Product Methodology:** `PRODUCT_METHODOLOGY.md` holds only its heading. No obligations.
- **Issues:**
  - `Q-001` is open and unrelated.
  - `Q-002` (Resolved) applies through clarification C-6 of Story 003. The listing rule is reused unchanged (§1.3).
  - No Known Behavior applies. No Release Blockers.
- **Fundamental knowledge read:**
  - `product/cli.md` and `product/project-initialization.md`
  - `technical/project-initialization.md` and `technical/workspace-architecture.md`
  - `methodology/distributed-methodology.md`
  - `testing/test-infrastructure.md`
  - `TEST_METHODOLOGY.md`
- **Code inspected:**
  - `apps/cli/src/` (`command.ts`, `parse.ts`, `run.ts`, `main.ts`, `outcome.ts`, `commands/`)
  - `packages/core/src/initialization/`
  - `packages/schemas/src/project.ts`
  - `packages/agents/` (a placeholder)
  - the Core and CLI guards
  - the `tools/methodology` guard
- **Recorded test evidence:** `tests/status/TEST-STATUS.md`, the last full run on 2026-12-06 with all tests passing. The Story 003 suites this plan extends are listed in `testing/test-infrastructure.md`.
- **No real-agent experiment was run.** Only documentation and read-only local inspection were used: `claude --version`, `claude --help`, and text inside the installed executable. Every real-agent check is listed in §6.6 for explicit Product Owner request.

---

## 0. Claude Code Compatibility Record (FR-024, AC-020)

### 0.1 Versions and sources

| Item | Value |
|---|---|
| `claude` first on this machine's search path | `~/.local/bin/claude`, a link to the native executable `~/.local/share/claude/versions/2.1.97` (Mach-O arm64). `claude --version` prints `2.1.97 (Claude Code)` in 0.25 s. |
| Claude Code used by the desktop app on this machine | 2.1.335 (bundled; not on the search path) |
| Current official documentation | code.claude.com/docs, read 2026-12-06. The changelog's latest entry is 2.1.337. |

Evidence classes:
- **D:** documented, with the URL.
- **L:** locally inspected: help output, version output, or text embedded in the 2.1.97 executable.
- **R:** checked against the real agent. **No finding is in class R yet.**

Mock-based tests are never cited as compatibility evidence (NFR-7).

### 0.2 (a) Skill discovery and `/<name>` invocation

| Finding | Class |
|---|---|
| Project skills are discovered at `.claude/skills/<name>/SKILL.md` in the start directory and every parent up to the repository root. Nested `.claude/skills` load only when Claude works in that subdirectory. | D: `/docs/en/skills` |
| The command name is the frontmatter `name` or, when absent, the directory name. Every distributed skill has `name` equal to its directory name and a `description`. All frontmatter fields are optional. | D: `/docs/en/skills`, L: the distributed resources |
| Skills and custom slash commands merged in 2.1.3, so skills are invoked as `/<name>`. | D: changelog 2.1.3 |
| **Built-in commands with the same names exist:** `/plan` (since 2.1.0), `/tasks` and `/sandbox`. The current docs say that in a local terminal session a project skill replaces the built-in command, but not its aliases. No version is given for that rule, so behavior on 2.1.97 is **not verified**. `specify`, `implement`, `reconcile`, `reconcile-methodology`, `register-story`, `register-version` and `release-version` have no built-in namesake. | D: `/docs/en/commands`, `/docs/en/skills` |
| A personal skill (`~/.claude/skills/<name>`) or an enterprise skill of the same name takes precedence over a project skill. A project skill takes precedence over a legacy `.claude/commands/<name>.md`. | D: `/docs/en/skills` |
| Relative links in `SKILL.md` are not resolved by Claude Code. The model follows them as paths. The distributed skills link `../../../<document>`, which from `.claude/skills/<name>/` is the project root. | D (ambiguous): `/docs/en/skills`. The path arithmetic is verified by AC-008. |

**All ten distributed skills, accounted for:**
- `implement`, `reconcile`, `reconcile-methodology`, `register-story`, `register-version`, `release-version` and `specify`: discoverable and invocable per the docs.
- `plan`, `tasks` and `sandbox`: discoverable; invocable per the current docs, which say the skill replaces the built-in; **unverified on 2.1.97** (D-6).

### 0.3 (b) Loading `AGENTS.md`

| Finding | Class |
|---|---|
| Claude Code reads `AGENTS.md` natively only from **v2.1.277**, and only when no `CLAUDE.md`, `CLAUDE.local.md` or `.claude/CLAUDE.md` exists in the working directory or above. Before 2.1.277 it reads `CLAUDE.md` files only. | D: `/docs/en/memory`, changelog 2.1.277 |
| In the 2.1.97 executable, `AGENTS.md` occurs only in the guidance text of the built-in `/init` command, never in instruction loading. | L |
| The documented form for both cases is a `CLAUDE.md` next to `AGENTS.md` that contains the import `@AGENTS.md`. On versions that read `AGENTS.md` natively, the import "never makes Claude read `AGENTS.md` twice". | D: `/docs/en/memory` |
| An import is resolved relative to the importing file. Only imports from outside the working directory trigger an approval dialog, so `@AGENTS.md` at the project root prompts nothing. An import inside backticks or a code block is ignored. | D: `/docs/en/memory` |

**Consequence:** for the Claude Code installed here (2.1.97), and for every version before 2.1.277, `AGENTS.md` is **not** in the agent's standing instructions without a pointer. FR-013's pointer is therefore required (D-1).

### 0.4 (c) Trust and first start

| Finding | Class |
|---|---|
| An interactive session started in a folder that has not been trusted shows the workspace trust dialog. `-p` (print) sessions skip it. | D: `/docs/en/security`, `/docs/en/permissions`, L: `claude --help` (`-p`: "The workspace trust dialog is skipped") |
| The trust decision is stored by Claude Code in `~/.claude.json` (`projects["<path>"].hasTrustDialogAccepted`), keyed on the git repository root, or on the start directory outside a repository. | D: `/docs/en/security`, `/docs/en/settings` |
| Whether the dialog appears before an initial prompt passed as an argument is processed is not documented. It is an interactive session, so the dialog is expected first (inference). | Not documented, so a real check is required (§6.6, R-3) |
| The distributed skills declare no `allowed-tools` or hooks, so nothing of theirs runs before trust. | L: the distributed resources |

The Toolkit never pre-trusts a folder and never edits `~/.claude.json` (BR-5, FR-022). Accepting trust during a real check is the user's action and Claude Code's own write, and is recorded as such.

### 0.5 (d) Invocation arguments and safe prompt delivery

| Finding | Class |
|---|---|
| Usage: `claude [options] [command] [prompt]`. `claude "<query>"` starts an interactive session with an initial prompt. | D: `/docs/en/cli-reference`, L: `claude --help` |
| The command line is parsed by Commander (the `parseOptions` and `_parseCommand` code is embedded in the executable). A literal `--` ends option parsing, and every following argument becomes an operand. A prompt placed after `--` is therefore never read as an option, whatever it starts with. | L. D (indirect): changelog 2.1.334 fixed flags after `--` being read as flags. |
| **After `--`, Commander still dispatches the first operand as a subcommand when it equals a subcommand name or alias exactly** (`if (operands && this._findCommand(operands[0])) return this._dispatchSubcommand(...)`), and treats `help` the same way. The subcommands of 2.1.97 are `agents`, `auth`, `auto-mode`, `doctor`, `install`, `mcp`, `plugin`/`plugins`, `setup-token` and `update`/`upgrade`. `rdd agent claude-code --prompt=update` with `claude -- update` would run Claude Code's updater: a management command, which BR-5 forbids. | L |
| A prompt with spaces, quotes, newlines, shell metacharacters or non-ASCII text is one `argv` element when started without a shell. Commander does not split it. | L (Commander source), Node `child_process` contract |
| No stdin-based or file-based initial prompt exists for interactive sessions (stdin is documented for `-p` only). | D: `/docs/en/headless` |
| Ctrl-C in an interactive session: the first press clears the input or interrupts a running task, and a second press exits. The terminal is in raw mode, so Ctrl-C reaches Claude Code as input, not as a terminal signal. SIGTERM handling and the exit codes of interactive sessions are not documented. | D: `/docs/en/interactive-mode`. Raw mode: inference from that behavior, to be observed in R-6. |
| Flags that change permissions, model, credentials, configuration or sandbox exist (`--dangerously-skip-permissions`, `--allow-dangerously-skip-permissions`, `--permission-mode`, `--model`, `--settings`, `--setting-sources`, `--bare`, `--mcp-config`, …) and so do environment variables (`ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `CLAUDE_CODE_OAUTH_TOKEN`, `CLAUDE_CODE_SIMPLE`, `CLAUDE_CONFIG_DIR`, `ANTHROPIC_MODEL`, …). The Toolkit passes none of these flags and sets no environment variable. A guard enforces this (AC-016, AC-018). | D: `/docs/en/cli-reference`, `/docs/en/env-vars`, L: `claude --help` |
| `--version` output has the form `<version> (Claude Code)`. | D: `/docs/en/setup`, L |

**Resulting invocation (FR-017):**
- Without a prompt: `claude` with no arguments.
- With a prompt: `claude -- <prompt>`, where the prompt is exactly one argument with unchanged bytes.
- The methodology command form is `/<command> <text>`, or `/<command>` when the text is empty.
- Prompts in the subcommand class are refused (D-4).

### 0.6 Findings that need a Product Owner decision

Each decision below lists the specification clarification it would need. These are proposed, and not yet applied to `01-spec.md`.

**D-1 — Install the `CLAUDE.md` pointer (FR-013, AC-009). Recommended: yes.**
- **Finding:** §0.3. Claude Code before 2.1.277, including the 2.1.97 installed here, does not load `AGENTS.md`.
- **Proposal:** the `claude-code` integration always installs `CLAUDE.md` at the project root. Its exact bytes are the 11 bytes `@AGENTS.md` followed by one LF (`40 41 47 45 4E 54 53 2E 6D 64 0A`). There is no comment, no templating and no other text.
  - On Claude Code 2.1.277 or later, the documented import does not cause a double read.
  - It also keeps `AGENTS.md` loaded if the user later adds a `CLAUDE.local.md`, which on 2.1.277 or later would otherwise suppress the native read.
- **Consequence:** an existing `CLAUDE.md` (or a case-only variant such as `claude.md`) is a conflict that refuses `rdd init --agent claude-code` (FR-013, FR-014). Many existing repositories have one. The user must move it. Adopting existing agent folders is Story 005.
- **Clarification C-1:**
  - FR-013 and AC-009 state that the pointer is required and give its exact bytes.
  - The spec §12 "Pointer file" investigation is closed with this result.

**D-2 — Manifest kind of the pointer (FR-015). Recommended: `template`, format version stays 1.**
- **Options:**
  - **`template` (recommended).** It fits the existing meaning: a Toolkit-provided starting file the user may extend. The documented example adds a `## Claude Code` section below the import. It needs no schema change.
  - **A new kind such as `agent-file`.** It would change the format: `RESOURCE_KINDS` and the manifest validation would change, and a Toolkit at Story 003 would refuse such a manifest as invalid. That would need a format-version decision.
- **Clarification C-2:** FR-015 states that the pointer is recorded under the `claude-code` integration with kind `template`, and that the format version stays 1.

**D-3 — Narrow exception in the `tools/methodology` guard (spec §11, amendment 3). Recommended: approve.**
- **Finding:** the AC-005 guard of Story 002 (`tools/methodology/test/boundary.test.ts`, "names no development-copy file in any runtime source") forbids the texts `AGENTS.md` and `.claude/skills` in every `apps/*/src` and `packages/*/src` file.
- **Why it matters:** the adapter needs exactly two such literals.
  - The pointer's content, `@AGENTS.md\n`.
  - The skill layout root, `.claude/skills`, for the layout check FR-012 requires.
- **Proposal:**
  - The guard strips exactly these two declarations from `packages/agents/src/claude-code.ts` and asserts that each is present. This follows the precedent of the `compare.ts` pruning-list exception in the same file.
  - Everything else stays forbidden.
  - The literals name the files to *install*. No runtime code reads the development copy.
- **Clarification C-3:** amendment 3 of spec §11 also covers this exception.

**D-4 — Prompts refused because Claude Code would run them as one of its own commands (FR-020, AC-016). Recommended: refuse a single lowercase word.**
- **Finding:** §0.5. A prompt that equals a Claude Code subcommand name or alias, or `help`, is dispatched as that command even after `--`. The Toolkit cannot prevent this without changing the prompt's bytes.
- **Rule options:**
  - **Generic (recommended):** refuse, as a usage error that starts nothing, any prompt that matches `^[a-z][a-z0-9-]*$` (a single word of lowercase ASCII letters, digits and hyphens).
    - It covers every current subcommand and any future one named in the same style, without a version-dependent list.
    - Cost: a one-word lowercase prompt such as `hello` is refused. Any other character, such as a space, capital letter or `/`, makes the prompt valid. Every methodology command prompt starts with `/`.
  - **Fixed list:** refuse exactly the 2.1.97 names plus `help`. It is narrower, but it silently becomes unsafe when Claude Code adds a subcommand.
- **Placement:** the rule belongs to the adapter's invocation description, as adapter data. The message is `the prompt <json> cannot be passed to Claude Code: a single lowercase word would be run as one of its own commands`.
- **Clarification C-4:** FR-020 and AC-016 record this class and its rule.

**D-5 — Exactly-once signal delivery: two paths where it cannot be achieved (FR-019, AC-015). Recommended: accept the mechanism in §1.6 with these residual paths.**
- **Evidence:**
  - Node.js offers no `setpgid`, no `tcsetpgrp` and no information about who sent a signal.
  - `spawn`'s `detached` option calls `setsid()`, which detaches the child from the controlling terminal. That breaks the requirement that the agent can use the terminal as if started directly. No runtime dependency or native helper is allowed.
  - The agent therefore stays in the Toolkit's process group, in the foreground with it. A terminal interrupt reaches both processes, and the Toolkit cannot tell such a signal from one sent to it alone.
- **Mechanism (§1.6):**
  - SIGTERM is always relayed once, because terminals never generate SIGTERM.
  - SIGINT is relayed once only when the Toolkit has no controlling terminal. When it has one, it is presumed to have come from the terminal, which already delivered it to the agent.
- **Residual paths:**
  - **(R-a)** SIGINT sent to the Toolkit process alone while it has a controlling terminal, for example `kill -INT <pid>` from another terminal. The agent receives it **0 times**. The Toolkit keeps waiting for the agent and never exits early. An interrupt typed at the terminal still works.
  - **(R-b)** A signal sent by a non-terminal source to the whole process group (`kill -TERM -<pgid>`, or SIGINT to the group when there is no controlling terminal). The agent receives it **twice**: once directly and once relayed.
  - Every case AC-015 names passes as written.
  - For real Claude Code, raw mode makes a typed Ctrl-C an input rather than a signal (§0.5), so the common interactive path involves no signal at all.
- **Clarification C-5:**
  - FR-019 and AC-015 record R-a and R-b as accepted limitations.
  - The trust-boundary row "Signals and children" gains them.

**D-6 — Built-in commands named `/plan`, `/tasks`, `/sandbox` (FR-024 a). Recommended: proceed and verify in R-3, with no minimum version.**
- **Finding:** §0.2. Current docs say the project skill replaces the built-in in a local terminal session, but this is not verified for 2.1.97.
- **Proposal:**
  - No minimum Claude Code version is enforced (FR-004 stays).
  - R-3 observes, without a model call, which command `/plan`, `/tasks` and `/sandbox` resolve to in Claude Code's command menu.
  - If R-3 shows the built-in wins on the installed version, that is recorded as a limitation, and any further action returns to the Product Owner.
  - The documentation states that a personal skill of the same name overrides the project's skill.
- **Clarification:** none. It is an Edge Case addition to spec §10, recorded at reconciliation.

**Two further planning clarifications that are not compatibility findings:**

- **C-6 (FR-020, AC-016):** a prompt that begins with `-` is passed as `--prompt=<text>`. The CLI's existing rule, which never takes a dash-leading token as an option value, is unchanged.
  - `--prompt -p` stays the usage error `option "--prompt" requires a value`.
  - AC-016's dash-leading prompts are tested in the `=` form.
- **C-7 (FR-018, FR-019):** "a run ended by SIGINT/SIGTERM" means the Toolkit received that signal while the agent ran, and the agent then ended with a non-zero status or by a signal.
  - Exit 130 for SIGINT. Termination by SIGTERM, after stderr has drained, for SIGTERM.
  - An agent that exits 0 after an interrupt gives exit 0. For example, Claude Code ends with a double Ctrl-C.
  - Without a signal received by the Toolkit, a non-zero status or a signal ending is the operational failure of FR-018.

---

## 1. Architecture & Domain Changes

### 1.1 Component responsibilities

| Package | Adds |
|---|---|
| `@rdd-toolkit/core` | <ul><li>A generic **integration source** in `initializeProject`: a contribution computed from Core's verified methodology read, after the manifest check (§1.3).</li><li>Integration attribution in results.</li><li>A read-only `readProjectManifest`.</li><li>No agent knowledge, no child process.</li></ul> |
| `@rdd-toolkit/agents` | <ul><li>The Agent Adapter Contract, the shipped registry (`claude-code` only) and the Claude Code adapter.</li><li>Detection, the agent-start session and the signal policy.</li><li>The **only** module in the product that executes processes (`src/process.ts`, FR-023).</li><li>Structured results only: no printing, no exiting, no argument parsing.</li></ul> |
| `@rdd-toolkit/cli` | <ul><li>`rdd init --agent <ids>`.</li><li>`rdd agents` and `rdd agent <id> [--prompt <text>]`.</li><li>The signal-relay mode in `command.ts` and `main.ts`.</li><li>Help and output formatting.</li><li>Argument parsing and presentation only.</li></ul> |
| `@rdd-toolkit/schemas`, `@rdd-toolkit/methodology` | Unchanged (D-2). |

The dependency graph is unchanged: `agents → core`, and `cli → core, agents`. `agents` gains no other runtime dependency. Studio can later use the same Agents functions (NFR-5).

### 1.2 The Agent Adapter Contract (`packages/agents/src/contract.ts`)

```ts
interface InstallableResource { path: string; kind: ResourceKind; bytes: Uint8Array }   // Core's verified read

interface AgentContribution {
  directories: readonly string[];
  files: readonly { path: string; kind: ResourceKind; content: Uint8Array }[];
}

interface AgentInvocation {
  executable: string;                    // e.g. "claude"
  fixedArguments: readonly string[];     // [] for claude-code
  promptPrefix: readonly string[];       // arguments placed before the prompt: ["--"] for claude-code
  commandPrompt(command: string, text: string): string;   // "/specify text" or "/specify"
  refusePrompt(prompt: string): string | undefined;        // refusal reason (D-4), or undefined
}

interface AgentAdapter {
  id: string;                            // a valid integration id (isIntegrationId)
  displayName: string;                   // "Claude Code"
  executable: string;                    // a single file name, no "/"
  contribute(resources: readonly InstallableResource[]): AgentContribution;  // pure; throws RddFailure("operational") for an unsupported resource
  invocation: AgentInvocation;           // pure data and pure functions (FR-017)
}
```

- **`describeInvocation(adapter, prompt?)`** returns `{ executable, arguments }`:
  - `arguments` = `fixedArguments` when there is no prompt.
  - `arguments` = `fixedArguments` + `promptPrefix` + `[prompt]` when there is one.
  - It never contains a shell string (AC-013).
- **Registry (`registry.ts`):**
  - `AGENT_ADAPTERS = [claudeCodeAdapter]`, a frozen array (FR-002).
  - `listAgentAdapters(adapters = AGENT_ADAPTERS)`, sorted by id.
  - `findAgentAdapter(id, adapters?)`.
  - Every public Agents function takes an optional `adapters` argument. That is the **test seam**. The CLI's shipped commands use the default, so the test-only adapter is unreachable in the shipped CLI (AC-001).
- **`agentIntegrationSources(ids, adapters?)`** maps the selected ids to Core integration sources (`{ id, contribute }`).
- **Path isolation (FR-003)** is enforced twice:
  - At run time by Core: duplicate, case-only clashing, reserved (`.rdd`) and core-colliding paths are already programming errors in `orderPlannedEntries` and `validateIntegrations`.
  - Statically by the conformance suite over every registered adapter plus the test-only adapter (AC-001).

### 1.3 Core: integration sources, attribution and manifest reading

**`InitializationRequest.integrationSources?: readonly IntegrationSource[]`** (new, in `types.ts`):
- `IntegrationSource = { id: string; contribute(resources: readonly InstallableResource[]): { directories; files } }`.
- The existing data form `integrations` stays for Story 003 tests. Both lists are validated together, so ids must be unique across them.
- **Order in `runInitialization`:**
  1. `validateRequest`. This validates source ids syntactically.
  2. `examineManifest`. A valid manifest gives `already-initialized`, with **no methodology read and no source called** (FR-011: nothing examined beyond the manifest).
  3. `readBundled`, which also reads every listed resource of every kind through `readMethodologyResource` when at least one source is present.
  4. Call each source's `contribute`:
     - An `RddFailure("operational")` it throws propagates unchanged, so the adapter's message names the resource and the integration (FR-012).
     - Anything else it throws is a programming error.
  5. `validateIntegrations` on the resolved contributions.
  6. Planning, preview, refusal or apply, exactly as in Story 003.
  - FR-009's order (usage errors, then manifest rules, then plan) therefore holds, and a source failure precedes any write.
- **Listings:** `classifyPlan` already lists the root and each existing planned directory that has planned children, once each, plus the C-6 refresh. With integration directories this is one listing of each existing directory in which an integration plans an entry: `.claude/`, `.claude/skills/` and any existing `.claude/skills/<name>/`. That is exactly FR-014. **No change to `plan.ts`** beyond the attribution it already carries.
- **Attribution in results:**
  - `initialized`, `failed` and `interrupted` gain `integrationPaths: Readonly<Record<string, string>>`, mapping a created or unchanged label (a directory ends in `/`) to its integration id. It is `{}` without integrations.
  - `previewed` and `refused` already carry `integration` on plan entries.
  - Without integrations, every result is byte-for-byte what Story 003 returns, apart from the empty map.
- **`readProjectManifest(root)`** (new public export, implemented with the existing `examineManifest` through the port):
  - Returns `{ status: "absent" }` or `{ status: "valid"; manifest: ProjectManifest }`.
  - Throws the existing invalid-manifest `RddFailure("operational")`.
  - Read-only.
  - Used by `rdd agent` (FR-018).
- **Core guard:** unchanged apart from the new export names (none matches `methodolog`). Initialization sources still use no `process.env`, `process.stdin`, `Date` or child process.

### 1.4 The Claude Code adapter (`packages/agents/src/claude-code.ts`)

- **Identity:** `id: "claude-code"`, `displayName: "Claude Code"`, `executable: "claude"`.
- **Contribution (FR-012):**
  - Every resource of kind `skill`, from Core's list and never from a list of names in code, whose path has the form `<SKILLS_ROOT>/<segment>/SKILL.md` with exactly one valid segment. Each becomes a file of kind `skill` with **the same bytes** at the same path.
  - Directories: `.claude`, `.claude/skills`, and each `.claude/skills/<segment>`.
  - Any `skill` resource with another shape throws `RddFailure("operational", 'the claude-code integration cannot install methodology resource "<path>": it is not a <SKILLS_ROOT>/<name>/SKILL.md file')` before any write.
  - Plus `CLAUDE.md` with the fixed `POINTER` bytes and kind `template` (D-1, D-2).
- **Constants:**
  - `SKILLS_ROOT = ".claude/skills"`.
  - `POINTER = "@AGENTS.md\n"`, encoded as UTF-8.
  - These are the only two declarations the D-3 guard exception allows.
- **Invocation:**
  - `fixedArguments: []` and `promptPrefix: ["--"]`.
  - `commandPrompt(c, t)` gives `t === "" ? "/" + c : "/" + c + " " + t`.
  - `refusePrompt` applies D-4.
- **Not done:** no file is installed outside the project, no other kind is installed, nothing is rewritten or templated (BR-1).

### 1.5 Detection (`packages/agents/src/detection.ts`, with `process.ts`)

`detectAgents(options?)` and `detectAgent(adapter, options?)`. Options (the test seams):
- `adapters`
- `searchPath`: the `PATH` string; defaults to `process.env.PATH`
- `timeLimitMs`: default **5000**
- `graceMs`: default **1000**
- `signal`: an `AbortSignal`

**Lookup** (`findExecutable(name, searchPath)`, in `process.ts` because it reads the filesystem):
- Split on `:`, skipping empty and non-absolute entries.
- For each entry, `stat` `<entry>/<name>`, following links. The first entry that is a regular file and passes `access(X_OK)` is the match. Its path, not its real path, is used for both detection and start.
- A missing file, a directory, a dangling link or a non-executable file is skipped.
- An unset or empty `PATH` gives `not-found`.
- `PATH` is the only environment variable the Toolkit reads. The environment is otherwise passed on unread (FR-022).

**Version query** (`runVersionQuery`, in `process.ts`):
- `spawn(path, ["--version"], { stdio: ["ignore", "pipe", "ignore"], detached: true })`.
  - No shell. No `env` option, so the environment is inherited unmodified. No input.
  - `detached` puts the query in its own process group and session, so a terminal interrupt never reaches it and the Toolkit ends it deterministically.
- **stdout:** at most **4096 bytes** are read; the rest is discarded by destroying the stream.
- **At the time limit:** `SIGTERM` to the query's process group, then `SIGKILL` after `graceMs`.
- **On abort, or on process `exit`** (a synchronous handler): `SIGKILL` to the group immediately. No query process the Toolkit created remains after a handled ending (FR-019).

**Result (FR-006):**

| State | Condition | Reason text |
|---|---|---|
| `available` | Exit status 0 within the limit, and a non-empty sanitized first line | — (the version text) |
| `not-found` | No match on the search path | `not found on the search path` |
| `not-usable` | A non-zero exit, or ended by a signal | `the version query failed` |
| `not-usable` | Not ended within the limit | `the version query did not answer in time` |
| `not-usable` | `spawn` error (`ENOEXEC`, `EACCES`, …) | `the version query could not be started` |
| `not-usable` | Exit 0 with an empty first line | `the version query printed no version` |

- **Version text:** the first line up to LF (a trailing CR is dropped), decoded as UTF-8 with replacement, with C0, DEL and C1 control characters removed, trimmed, and capped at **120** characters.
- Nothing is cached or written.

### 1.6 Agent start and the signal policy (`packages/agents/src/session.ts`, with `process.ts`)

`startAgentSession({ root, id, prompt?, adapters?, searchPath?, signals, controllingTerminal? })` returns a structured result. Steps:

1. **Adapter and prompt checks** (usage, before any filesystem access):
   - An unknown id gives `usage`, naming the supported ids.
   - A prompt of `""` gives `usage`.
   - A prompt refused by `refusePrompt` gives `usage`.
   - In the CLI the id is first checked during argument handling (§1.7).
2. **Project:** `readProjectManifest(root)`.
   - `absent` gives the operational failure `the working directory is not an initialized RDD project`.
   - An invalid manifest gives Core's invalid-manifest failure.
   - A manifest without an integration of that id gives `the project was initialized without the <id> integration`.
   - Installed files are not checked (validation is Story 006).
3. **Availability:** `detectAgent`. Anything but `available` gives `<Display name> is not available: <reason>`. Signals during detection abort it: the query is killed, nothing is started, and the run reports an interruption (exit 130, or SIGTERM termination).
4. **Start:** `spawn(path, describeInvocation(adapter, prompt).arguments, { cwd: root, stdio: "inherit", argv0: adapter.executable })`.
   - No shell, no `detached`, no `env` option.
   - Exactly one child.
   - On success the Toolkit writes nothing (FR-018, FR-021).
5. **Signals while the agent runs** (D-5):
   - The child stays in the Toolkit's foreground process group, so the terminal, job control and terminal input work as if it had been started directly.
   - The session subscribes to every SIGINT and SIGTERM through `signals` (§1.7). It never exits on its own and never sends `SIGKILL`.
   - **SIGTERM** is relayed once to the child (`child.kill("SIGTERM")`).
   - **SIGINT** is relayed once only when the Toolkit has **no controlling terminal**. Otherwise it is presumed terminal-delivered and not relayed.
   - `hasControllingTerminal()` opens `/dev/tty` with `O_RDONLY | O_NOCTTY` and closes it at once: success means there is a controlling terminal. Nothing is read. Tests override it with the `controllingTerminal` seam.
   - The policy is evaluated per signal. Each received signal is recorded.
6. **Ending (FR-018, C-7):**
   - The session waits for the child's `exit`. The Toolkit never ends before it.
   - Result `{ status: "ended", exitCode?, signal?, interruptedBy? }`, where `interruptedBy` is the first SIGINT or SIGTERM the Toolkit received while the child ran.
   - A `spawn` error gives the operational failure `cannot start <Display name>: <code>`.

The FR-019 limits are not protected: an uncatchable kill of the Toolkit, and processes the agent starts. They are documented in help and in §8.

### 1.7 CLI changes (`apps/cli`)

**Command model (`command.ts`):**
- New optional `relaysSignals?: boolean` on `CommandDefinition`. The registry rejects it together with `handlesInterruption` (`CommandRegistrationError`).
- `CommandContext` gains `onSignal(listener: (signal: "SIGINT" | "SIGTERM") => void): void`. It fires for every received signal only when the command relays signals, and never fires otherwise.
- `CommandInterrupted` gains an optional `signal` ("SIGINT" | "SIGTERM") that overrides the first received signal when deciding between exit 130 and SIGTERM termination.

**Process wiring (`main.ts`):**
- For a relaying command, `runMain` installs persistent SIGINT and SIGTERM listeners that call the command's listeners. It never calls `endAtOnce`, so a second or later signal does not end the process.
- At the end:
  - `CommandInterrupted` with `signal: "SIGTERM"` re-raises SIGTERM after stderr drains, as today.
  - `CommandInterrupted` without a signal, or with SIGINT, gives exit 130.
- Commands without either flag, and `init`'s cooperative mode, are unchanged.

**`rdd init --agent <ids>` (`commands/init.ts`, new pure `commands/agent-selection.ts`):**
- String option `agent`, value name `ids`.
- `parseAgentSelection(value, supportedIds)` throws usage `RddFailure`s for each of these:
  - an empty value: `option "--agent" requires at least one integration id`
  - an empty element: `option "--agent" contains an empty integration id`
  - a duplicate id: `integration id "<id>" was specified more than once`
  - an unknown id, including uppercase or surrounding spaces: `unknown integration id "<id>"; supported: claude-code`
- A missing value and a repeated option keep the CLI's existing messages.
- The parsed ids go to `initializeProject` as `integrationSources: agentIntegrationSources(ids)`.
- **No detection, no process and no `PATH` access** (FR-009). The CLI guard keeps forbidding child processes, and the Agents guard confines process execution to two functions that `init` never imports.
- **`already-initialized` with an agent selected** becomes the operational failure `the project is already initialized; adding integrations to an initialized project is not supported. Nothing was changed.` (exit 1, real and `--dry-run`, FR-011).

**`rdd agents` (`commands/agents.ts`, `createAgentsCommand({ detect? })`):**
- No arguments or options, so an extra argument is the CLI's usage error.
- `handlesInterruption: true`. The abort kills the queries, and the command throws `CommandInterrupted("agent detection was interrupted")`.
- Output: §4.

**`rdd agent` (`commands/agent.ts`, `createAgentCommand({ start? })`):**
- Required argument `id`. Option `prompt` (string, value name `text`). `relaysSignals: true`.
- Result mapping:

| Session result | CLI outcome |
|---|---|
| `usage` | `RddFailure("usage")`, exit 2 |
| Operational refusal | `RddFailure("operational")`, exit 1 |
| `ended` with exit 0 | exit 0, no output |
| `ended` with `interruptedBy` and a non-zero or signal ending | `CommandInterrupted("<Display name> ended after an interruption (<SIG>)", signal)`: 130, or SIGTERM termination |
| Otherwise, exit N | `RddFailure("operational", "<Display name> exited with status <N>")` |
| Otherwise, ended by signal S | `RddFailure("operational", "<Display name> was ended by signal <S>")` |

**Registration:** `builtInCommands = [createInitCommand(), createAgentsCommand(), createAgentCommand()]`.

**CLI guard updates** (spec §11, amendment 3):
- "ships exactly init" becomes "ships exactly `agent`, `agents`, `init`".
- Agents is imported only through `@rdd-toolkit/agents`.
- Everything else stays as it is: no child process, no `isTTY`, no standard-input reading, no `.rdd` or manifest literal, no writes.

### 1.8 Agents guard (`packages/agents/test/boundary.test.ts`, new)

- `node:child_process` is imported only by `src/process.ts`. `spawn` is called exactly twice, in `runVersionQuery` and in `startAgentProcess`. There is no `exec*`, `fork`, `spawnSync`, `shell:` or `env:` spawn option (FR-020, FR-023).
- No stream of a child is read except the version query's stdout. The only `"pipe"` in a stdio array is that one. The agent start uses `"inherit"` (FR-021, AC-017).
- No filesystem write or mutation anywhere. Filesystem reads appear only in `process.ts` (`stat`, `access`, the `/dev/tty` open with `O_RDONLY`).
- No network, readline or version-control imports. No `.git` literal. No `process.stdin`, `isTTY` or console output. No `process.exit`.
- No source names a credential or configuration location or variable: `ANTHROPIC_`, `CLAUDE_CODE_`, `CLAUDE_CONFIG_DIR`, `.credentials`, `.claude.json`, `Keychain`, `HOME`. No source names a permission, model, settings or sandbox flag: `--dangerously`, `--permission-mode`, `--allow`, `--model`, `--settings`, `--setting-sources`, `--bare`, `--mcp-config`, `--add-dir`, `-p`, `--print` (AC-016, AC-018).
- No source imports from `test/`. The shipped registry is exactly `["claude-code"]` (AC-001).
- Runtime dependencies are only `@rdd-toolkit/*`.

---

## 2. Database & Persistence Changes

There is no new storage. The project manifest gains integration entries under the existing format version 1 rules (FR-015):
- `integrations: [{ id: "claude-code", resources: [...] }]`, with resources sorted by path: the ten skill files, then `CLAUDE.md` (D-2).
- No agent version, availability, executable location, timestamp, user, host, environment or credential is recorded.
- Detection results are never stored.

## 3. API & Backend Changes

Library interfaces only (no network API):
- **Core:** `IntegrationSource`, `InstallableResource`, `readProjectManifest`, and `integrationPaths` on results.
- **Agents:** `AgentAdapter`, `AgentInvocation`, `AgentContribution`, `listAgentAdapters`, `findAgentAdapter`, `describeInvocation`, `agentIntegrationSources`, `detectAgents`, `detectAgent`, `startAgentSession`, and the result types.
- **CLI:** `createAgentsCommand`, `createAgentCommand`, `relaysSignals`, `onSignal`, and the `CommandInterrupted.signal` option.

## 4. User Interface Changes (terminal)

Every output is plain, deterministic text: no ANSI codes and no `isTTY` behavior. The only absolute path is `Project root:` in `init`.

**`rdd init --agent claude-code`, success (stdout):**
```
Project root: <root>
Created:
  .claude/ (claude-code)
  .claude/skills/ (claude-code)
  .claude/skills/implement/ (claude-code)
  .claude/skills/implement/SKILL.md (claude-code)
  …
  .rdd/
  .rdd/manifest.json
  AGENTS.md
  CLAUDE.md (claude-code)
  …
Initialized with methodology 1.0.0 and integration claude-code: <n> created, <n> unchanged.
```

- **Attribution:** an integration entry ends with ` (<id>)` in the `Created:` and `Unchanged:` lists, in the preview plan, in the refusal's conflict lines and in the failure and interruption lists.
- **Summary lines:**
  - Success: `Initialized with methodology <v> and integration(s) <ids>: …`.
  - Preview: `Dry run with integration(s) <ids>: no changes were made (…)`. `integration` is singular for one id and plural otherwise; ids are comma-separated and sorted.
- **Without `--agent`,** every output is exactly Story 003's (AC-004).

**`rdd agents` (stdout, exit 0):** one line per adapter, sorted by id, with columns padded to the longest entry.
```
claude-code  Claude Code  available    2.1.97 (Claude Code)
```
Other states:
- `not found`
- `not usable` followed by the reason, for example `not usable   the version query did not answer in time`

There is no header, no path and no executable location.

**`rdd agent claude-code [--prompt <text>]`:** on success the Toolkit prints nothing. Failures use the messages in §1.6 and §1.7 on stderr.

**Help (FR-025, AC-021):**
- Global help lists `agent    Start an AI agent in this RDD project` and `agents   Show which supported AI agents are available` alongside `init`.
- `init --help` adds:
  - `--agent <ids>  Install integration files for the listed agents (comma-separated; supported: claude-code)`
  - description lines stating that selection is explicit, that installation does not need the agent to be installed, and that an initialized project cannot receive an integration.
- `agents --help` states:
  - that the command runs each agent's `--version` query only
  - that "available" says nothing about login
  - that the Toolkit manages no credentials
  - that the agent's own executable is outside the Toolkit's control
- `agent --help` states:
  - that the agent starts in the project root with its own login, permissions and trust prompts
  - that the Toolkit manages no credentials and passes no permission flags
  - that a prompt beginning with `-` is written `--prompt=<text>`
  - that a single lowercase word is refused (D-4)
  - the exit-code behavior (0, 1, 130)
- Every command help keeps the `Exit codes:` table. No exit code is added.

## 5. Cross-Cutting Requirements

| Obligation | How it is met in this Story |
|---|---|
| Local-first, no network | No network imports (guards). Agent network use is outside the Toolkit's control (§7 of the spec). |
| Version-control independence | Guards; no `.git` literal; BR-7. |
| Methodology authority | Installed skills are byte-identical distributed resources; the set follows kinds (FR-012). |
| Filesystem truth | Nothing is fabricated or repaired; `rdd agent` reports, never fixes. |
| Knowledge integrity | Story 003 classification, preservation and refusal for every integration entry (FR-014, FR-016). |
| Agent independence | Contract plus registry; the test-only adapter proves reuse (AC-001). The constitution's principle is unchanged. |
| Shared Core | Initialization stays in Core; agent logic is in Agents; the CLI only parses and presents (NFR-5). |
| Project isolation | Writes only inside the root; the agent's cwd is the root. |
| Sandbox isolation | No Sandbox dependency. |
| Credentials | No reading, storing or passing beyond the inherited environment; guard and canary tests (FR-022, AC-018). |
| Distribution integrity | Unchanged packaging; the installation test is extended (§6.3). Story 008 owns final packaging. |

- **Affected data:**
  - The manifest's integration entries.
  - The installed skill files and the pointer, in the user's project.
  - The agent's version text, shown on the terminal only.
- **Data classification:** none is defined by the project.
- **Registries:** none affected at planning. No Issue is registered.
- **Fundamental updates at `/reconcile`:**
  - `product/cli.md`: commands, signal relay, guards.
  - `product/project-initialization.md`: the `--agent` option, attribution, the limitations section.
  - `technical/project-initialization.md`: integration sources, `readProjectManifest`.
  - `technical/workspace-architecture.md`: Agents is no longer a placeholder.
  - `testing/test-infrastructure.md`: mock agents, the pseudo-terminal signal tests, the fs-trace preload.
  - Likely a new `product/agent-integrations.md`, which also records the compatibility facts and limits.

## 6. Test Scenarios & Verification

### 6.1 Test Pyramid classification

**User-Facing Feature / Multi-Step Flow.** The Story adds new terminal commands and changes `init`'s user flow.
- Required layers: typecheck, lint, unit, integration (in-process and child-process), guard, and **6 deterministic scenarios** (SC-001 to SC-006).
- The required Offline / Cross-Cutting scenario is SC-004, because persistence is touched.
- There is no browser, simulator or component layer.
- Real-agent checks (§6.6) are dedicated real-world checks outside every automatic gate (NFR-8).
- **Common conditions for every automated test:**
  - temporary directories only
  - an isolated `HOME` seeded with canary files
  - a controlled `PATH` holding only mock executables (small Node scripts with an absolute interpreter line, or `/bin/sh` wrappers, generated per test)
  - no network, no real agent, no credentials
- Expected skill sets are derived from Core's `listMethodologyResources` (kind `skill`). No test names a skill or a count.

### 6.2 Scenarios

#### SC-001: Initialize with Claude Code on a machine without Claude Code, then rerun [Happy Path]
- **Target Surface:** the built `rdd` (`apps/cli/bin/rdd.js`) in child processes.
- **Precondition:**
  - An empty temporary directory `T` and an isolated `HOME`.
  - Run A uses a `PATH` with no `claude`.
  - Run B uses a `PATH` whose first entry holds a tripwire `claude` that records any execution to a file outside `T`.
- **Steps:**
  1. Run A: `rdd --cwd T init --agent claude-code --dry-run`.
  2. Run A: `rdd --cwd T init --agent claude-code`.
  3. Run A: `rdd --cwd T init`.
  4. Run A: `rdd --cwd T init --agent claude-code`.
  5. Repeat steps 1 and 2 as run B in a second empty directory `U`.
- **Expected Result:**
  - **Step 1:** exit 0. The preview lists every core entry and, attributed ` (claude-code)`, `.claude/`, `.claude/skills/`, each derived skill directory and file, and `CLAUDE.md`. `T` is unchanged.
  - **Step 2:** exit 0. `T` contains exactly the previewed entries.
    - Each skill file is byte-identical to `readMethodologyResource`.
    - `CLAUDE.md` is exactly `@AGENTS.md\n`.
    - The manifest validates, has `formatVersion` 1, and `resources` identical to a run without `--agent`.
    - The manifest lists `claude-code` with the derived skill paths (kind `skill`) and `CLAUDE.md` (kind `template`), with correct sizes and SHA-256.
    - Every `../../../` link in an installed skill resolves to an installed root document.
  - **Step 3:** exit 0 with Story 003's "Already initialized" text.
  - **Step 4:** exit 1 with the FR-011 message. A full snapshot of `T` is unchanged.
  - **Step 5:** stdout (with the root path normalized), the tree, the bytes and the manifest equal those of steps 1 and 2. The tripwire file does not exist.
  - `HOME` is unchanged.

#### SC-002: Check availability and start Claude Code with a methodology command [Happy Path]
- **Target Surface:** the built `rdd` in child processes, with mock `claude` executables.
- **Precondition:**
  - Project `P` was initialized with `--agent claude-code`. Its path contains a space and non-ASCII characters.
  - A mock `claude`:
    - answers `--version` with `9.9.9 (Claude Code)` and exit 0
    - otherwise records its cwd, `argv`, environment, whether its stdin and stdout are terminals, and the stdin bytes it read
    - prints markers to stdout and stderr, and exits with a configured status
  - A canary environment variable is set.
- **Steps:**
  1. `rdd agents`.
  2. `rdd --cwd P agent claude-code --prompt "/specify Add a login page"`, with input `hello\n` on stdin.
  3. `rdd --cwd P agent claude-code`, with the mock configured to exit 3.
- **Expected Result:**
  - **Step 1:** exit 0. Stdout is exactly `claude-code  Claude Code  available    9.9.9 (Claude Code)`. Nothing is created in `P` or `HOME`.
  - **Step 2:** exit 0.
    - The mock recorded cwd = `P`'s canonical path, and `argv` = `["--", "/specify Add a login page"]`.
    - Its environment equals the caller's, including the canary.
    - It read `hello\n`.
    - `rdd`'s stdout and stderr contain the mock's markers and nothing else.
  - **Step 3:** exit 1. Stderr is the mock's marker followed by `rdd: error: Claude Code exited with status 3`, and the mock recorded `argv` = `[]`.

#### SC-003: Existing user `.claude` content is preserved [Edge Case]
- **Target Surface:** the built `rdd` in child processes.
- **Precondition:** directory `T` contains:
  - `.claude/settings.local.json`, with canary content
  - `.claude/skills/` with 3,000 user skill directories
  - one distributed skill already present with identical bytes
- **Steps:**
  1. `rdd --cwd T init --agent claude-code --dry-run`.
  2. `rdd --cwd T init --agent claude-code`.
- **Expected Result:**
  - **Step 1:** exit 0. `.claude/`, `.claude/skills/` and the identical skill (with its directory) are `unchanged`, attributed. The others are `create`.
  - **Step 2:** exit 0.
    - `.claude/` and `.claude/skills/` keep their inode and mode.
    - Every user entry is byte-identical with the same mtime, and none was opened. The fs-trace preload shows no access below `.claude/` other than the planned paths and one names-only listing of each existing directory that receives an entry, with no recursion.
    - The identical skill is not rewritten (same inode and mtime) and is recorded in the manifest.
    - `settings.local.json` is untouched.

#### SC-004: Interrupted initialization with an integration, then recovery [Offline / Cross-Cutting]
- **Target Surface:** the test-only fixture CLI (`init-paused`, extended with `--agent`) and the built `rdd`.
- **Precondition:** an empty `T`. The fixture pauses after the first integration skill file is published (`temp:<k>` at an integration step), announced through the handshake file.
- **Steps:**
  1. Start `init-paused --agent claude-code` on `T`, wait for the handshake, then send SIGINT.
  2. Inspect `T`.
  3. Run `rdd --cwd T init --agent claude-code`.
  4. Repeat steps 1 and 3 with SIGTERM.
- **Expected Result:**
  - **Step 1:** exit 130. Stderr shows `initialization was interrupted`, the created list (integration entries attributed) and `No manifest was written by this run.`
  - **Step 2:** no manifest. No partial file under any final name. No run-owned temporary file left.
  - **Step 3:** exit 0. The created entries are now `unchanged`. The final tree and manifest are byte-identical to SC-001 step 2.
  - **Step 4:** the same outcome, except that the process ends terminated by SIGTERM.

#### SC-005: Conflicts, invalid selections and blocked starts [Guard]
- **Target Surface:** the built `rdd` in child processes, with a tripwire `claude` first on `PATH`.
- **Precondition:** directory `T` contains:
  - a user `CLAUDE.md` with its own text
  - a differing `.claude/skills/plan/SKILL.md`
- **Steps:**
  1. `rdd --cwd T init --agent claude-code`.
  2. `rdd --cwd T init --agent Claude-Code`, then `--agent claude-code,claude-code`, then `--agent ""`.
  3. `rdd --cwd T agent claude-code`, on `T`, which is still uninitialized.
  4. Move both user files out of `T`, then run `rdd --cwd T init --agent claude-code`.
  5. `rdd --cwd T agent claude-code --prompt update`, then `rdd --cwd T agent nope`.
  6. Replace the tripwire with a mock whose `--version` exits 1, then run `rdd --cwd T agent claude-code`.
- **Expected Result:**
  - **Step 1:** exit 1. The Story 003 refusal lists `CLAUDE.md (claude-code): a file with different content exists` and the skill path with the same reason. Nothing is created.
  - **Step 2:** each run exits 2 with its usage message (listing `claude-code` where relevant), and nothing is created.
  - **Step 3:** exit 1, `the working directory is not an initialized RDD project`.
  - **Step 4:** exit 0. The project is initialized.
  - **Step 5:** each run exits 2 (the D-4 message; then `unknown integration id`).
  - **Step 6:** exit 1, `Claude Code is not available: the version query failed`.
  - The tripwire record never shows a non-`--version` invocation. Steps 1, 2, 4 and 5 recorded no execution at all.

#### SC-006: Interrupting a running agent [Edge Case]
- **Target Surface:** the built `rdd` under a pseudo-terminal (`/usr/bin/script -q /dev/null`, macOS syntax), and without a terminal (spawned with `detached: true`, so there is no controlling terminal).
- **Precondition:** an initialized project `P`, and a mock `claude` that:
  - counts each SIGINT and SIGTERM it receives in a record file
  - reports whether stdin and stdout are terminals
  - by configuration, dies by the signal or keeps running
- **Steps:**
  1. Under the pseudo-terminal, `rdd --cwd P agent claude-code`. Type the interrupt character once.
  2. Under the pseudo-terminal, with a mock that handles SIGINT and keeps running: type the interrupt character once, then make the mock exit 0.
  3. Without a terminal: send SIGINT to `rdd`'s process alone.
  4. Without a terminal: send SIGTERM to `rdd`'s process alone.
  5. Under the pseudo-terminal: send SIGTERM to `rdd`'s process alone.
- **Expected Result:**
  - **Step 1:** the mock saw terminals and counted exactly 1 SIGINT; `rdd` exits 130 after the mock ended.
  - **Step 2:** exactly 1 SIGINT; `rdd` exits 0 only after the mock ended.
  - **Step 3:** exactly 1 SIGINT; exit 130.
  - **Steps 4 and 5:** exactly 1 SIGTERM; `rdd` ends terminated by SIGTERM after stderr drained.
  - In every step no mock process remains after `rdd` ends, and `rdd` never ended before the mock.

### 6.3 Verification matrix (lower layers)

| Test file (workspace) | Covers |
|---|---|
| `packages/core/test/initialization-integrations.test.ts` (new) | <ul><li>Source resolution order: an initialized project calls no source and reads no methodology.</li><li>A source failure precedes any write and keeps its message.</li><li>Attribution in every result.</li><li>Manifest records sorted by id, every file attributed once.</li><li>Two sources.</li><li>Collisions as programming errors.</li><li>Listings with a 5,000-entry existing integration directory (AC-001, AC-010, AC-011).</li></ul> |
| `packages/core/test/initialization-faults.test.ts`, `initialization-commit.test.ts` (extended) | The existing matrices run again with a Core-local test source that installs the fixture distribution's `skill` resources at their paths: injected errors at every step, interruption at every step, collisions, parent swaps, overlapping pairs, the commit point, ownership (AC-012). |
| `packages/core/test/project-manifest-read.test.ts` (new) | `readProjectManifest`: absent, valid, every invalid form, no link following, read-only (FR-018). |
| `packages/agents/test/contract-conformance.test.ts` (new) | Every registered adapter plus the test-only adapter: id validity, names, executable without `/`, logical paths, case-distinct, outside `.rdd/`, disjoint from Core's paths and each other's, stable contributions. The shipped registry is exactly `claude-code` (AC-001). |
| `packages/agents/test/claude-code.test.ts` (new) | <ul><li>Contribution derived from Core's list: same bytes, kind `skill`, the needed directories.</li><li>Pointer bytes.</li><li>A fixture distribution with an off-layout `skill` throws the named failure.</li><li>Invocation description: pure, equal across calls, no shell string, `--` placement.</li><li>`refusePrompt` table (AC-008, AC-009, AC-013, AC-016).</li></ul> |
| `packages/agents/test/detection.test.ts` (new) | Every AC-002 case with mock executables, run in process with seams: `not-found` forms (unset or empty `PATH`, relative entry, directory, non-executable, dangling link), link to a valid executable, every `not-usable` form, the timeout with SIGTERM then SIGKILL (the query's pid is gone afterwards), the abort kill, the 4096-byte and 120-character caps, control-character removal, first absolute match, no caching, a mock failing on any argument but `--version`, canary environment and `HOME` files never read. |
| `packages/agents/test/session.test.ts` (new) | Refusal order and messages; `describeInvocation` arguments reach `spawn`; the signal policy table for (controlling terminal yes/no) × (SIGINT/SIGTERM); `interruptedBy` and ending results; `spawn` error (FR-018, FR-019, C-7). |
| `packages/agents/test/boundary.test.ts` (new) | §1.8 (AC-017, AC-018 guard part, AC-019, AC-016 flag guard). |
| `apps/cli/test/agent-selection.test.ts` (new) | Every AC-004 syntax case and its message. |
| `apps/cli/test/init.test.ts`, `init-output.test.ts` (extended) | Goldens with an integration (preview, initialized, refused, failed, interrupted, attribution, summary forms); FR-011 refusal for real and preview; unchanged Story 003 goldens without `--agent` (AC-004, AC-006, AC-007). |
| `apps/cli/test/agents-command.test.ts`, `agent-command.test.ts` (new, in-process) | Output goldens for every detection state including the test-only adapter; extra argument usage error; result-to-exit mapping and messages; `relaysSignals` registration rules; `onSignal` delivery; `CommandInterrupted.signal` (AC-003, AC-014). |
| `apps/cli/test/help.test.ts` (extended) | Global, `init`, `agents`, `agent` help goldens with the FR-025 items and the exit-code table (AC-021). |
| `apps/cli/test/agent-process.test.ts` (new) | <ul><li>Child processes with mocks: cwd, argv, environment and streams, with and without a prompt.</li><li>Exit N and signal endings.</li><li>Every AC-016 prompt in `--prompt=<text>` form arrives as one unchanged argument after `--`, and no `pwned` file exists.</li><li>Captured output empty on success.</li><li>Interrupting `rdd agents` while the query ignores SIGTERM: exit 130 and the query pid is gone.</li><li>The tripwire matrix (AC-005, AC-019): `--help`, `--version`, usage errors, every `init` form and refusal run nothing; `agents` and `agent` run it.</li><li>Canary scan of all output, project files, manifest and `HOME` before and after.</li><li>An fs-trace preload (`apps/cli/test/fixtures/fs-trace.mjs`, test-only: wraps `fs` and `fs/promises` and calls `syncBuiltinESMExports`) shows no canary path opened by `rdd` (AC-014 to AC-019).</li></ul> |
| `apps/cli/test/init-process.test.ts` (extended) | Interruption by SIGINT and SIGTERM at integration steps; 30 two-process pairs with `--agent`; path with spaces and non-ASCII characters (AC-012). |
| `apps/cli/test/side-effects.test.ts` (extended) | `agents`, `agent` refusals, help and usage errors change nothing in the project or `HOME` (AC-003, AC-018). |
| `apps/cli/test/boundary.test.ts` (updated) | Ships exactly `agent`, `agents`, `init`; Agents imported only through its entry point; existing prohibitions (AC-019). |
| `apps/cli/test/install.test.ts` (extended) | The packed chain installed offline: `rdd init --agent claude-code` gives a tree and bytes identical to the repository build; `rdd agents` with an empty mock `PATH` prints `not found` (distribution integrity). |
| `apps/cli/test/agent-scenarios.test.ts` (new) | SC-001 to SC-006. |
| `tools/methodology/test/boundary.test.ts` (updated) | The D-3 exception: exactly the two declarations in `packages/agents/src/claude-code.ts`, asserted present; all other prohibitions unchanged. |

### 6.4 Traceability

| Requirement | Verification |
|---|---|
| FR-001, FR-002, FR-003 / AC-001 | `contract-conformance`, `initialization-integrations`, `agents-command` (test adapter), Agents guard |
| FR-004, FR-005, FR-006 / AC-002 | `detection`, `agent-process` (canary, fs-trace) |
| FR-007 / AC-003 | `agents-command`, SC-002, `side-effects` |
| FR-008 / AC-004 | `agent-selection`, `init` goldens, SC-005 |
| FR-009 / AC-005 | SC-001 (runs A and B), the tripwire matrix |
| FR-010 / AC-006 | `init-output`, SC-001 step 1 |
| FR-011 / AC-007 | `init`, SC-001 step 4 |
| FR-012 / AC-008 | `claude-code`, SC-001, `install` |
| FR-013 / AC-009 | `claude-code` (pointer bytes), SC-001, SC-005 (conflict); real behavior R-4 |
| FR-014 / AC-010 | `initialization-integrations`, SC-003, SC-005 |
| FR-015 / AC-011 | `initialization-integrations`, SC-001 |
| FR-016 / AC-012 | extended fault and commit suites, `init-process`, SC-004 |
| FR-017 / AC-013 | `claude-code` |
| FR-018 / AC-014 | `session`, `agent-command`, `agent-process`, SC-002, SC-005 |
| FR-019 / AC-015 | `session`, `agent-process`, SC-006; real behavior R-6 |
| FR-020 / AC-016 | `claude-code`, `agent-process`, Agents guard |
| FR-021 / AC-017 | `agent-process`, Agents guard |
| FR-022 / AC-018 | `agent-process`, `side-effects`, Agents guard |
| FR-023 / AC-019 | guards, the tripwire matrix |
| FR-024 / AC-020 | §0 of this plan; R-1 to R-7 |
| FR-025 / AC-021 | `help` |
| AC-022, NFR-8 | §6.6, recorded by hand |
| NFR-2 | SC-001 step 5, `initialization-integrations` (byte identity across directories) |
| NFR-3 | `initialization-integrations`, SC-003 |
| NFR-4 | SC-001, `agent-process` output scans |
| NFR-6 | SC-002 path, `init-process` |
| NFR-7 | Common conditions in §6.1; no mock test is cited in §0 |
| NFR-9 | SC-004, SC-006 |

### 6.5 Gates during `/implement`

- Affected-workspace checks per parent slice: Core, Agents, CLI and `tools/methodology` for the guard.
- Onion before any commit.
- Full `npm test` at the Story gate. The estimate is under ten minutes; the signal and pair tests add roughly 20 to 40 s, to be measured.
- `build`, `lint` and `typecheck` passing.
- `TEST-STATUS.md` updated by the reporter.
- Planned-only commands are never run.

### 6.6 Real-agent checks (AC-022; only on explicit Product Owner request; recorded in `tests/status/TEST-STATUS-by-hand.md`)

| Check | What | Model call |
|---|---|---|
| **Common conditions** | <ul><li>A temporary project outside the repository.</li><li>The real `HOME`, which cannot be isolated (spec §7).</li><li>Before and after each check, record what Claude Code wrote in `~/.claude.json` and `~/.claude/` (names and modification times only, never contents).</li><li>A check that cannot run is recorded as not run.</li></ul> | — |
| R-1 | `rdd agents` reports the real version text | no |
| R-2 | `rdd init --agent claude-code` result matches AC-008 and the D-1 pointer | no |
| R-3 | <ul><li>`rdd agent claude-code`, no prompt: record the trust dialog shown and accept it (the user's action).</li><li>Type `/` and confirm all ten skills appear with their descriptions.</li><li>Record what `/plan`, `/tasks` and `/sandbox` resolve to (D-6).</li><li>Run `/memory` to see whether `CLAUDE.md` and the imported `AGENTS.md` are listed.</li><li>Exit with a double Ctrl-C and record the exit code.</li></ul> | no |
| R-4 | One prompt, `rdd agent claude-code --prompt=<approved text>`, asking Claude, without tools, to quote the first heading of its project instructions. This confirms `AGENTS.md` is in context. | **yes, separate approval** |
| R-5 | Invoke one skill for real, for example `/register-story` in the temporary project, and observe that it runs | **yes, separate approval** |
| R-6 | <ul><li>Ctrl-C at the idle prompt (raw-mode behavior).</li><li>`kill -TERM <rdd pid>` from another terminal: Claude Code ends; `rdd` ends terminated by SIGTERM.</li><li>Ctrl-Z behavior: record whether the terminal returns to the shell (§8).</li></ul> | no |
| R-7 | Scan the project and the manifest for credentials and for the version text | no |

---

## 7. Delivery Boundaries (input for `/tasks`)

1. **Core integration sources.**
   - `IntegrationSource`, resolution order, attribution, `readProjectManifest`.
   - Core tests, including the extended fault and commit suites.
   - The Core guard export list.
2. **Agents contract and Claude Code installation.**
   - Contract, registry, the Claude Code contribution and invocation description, and the test-only adapter.
   - The conformance and `claude-code` tests.
   - Part 1 of the Agents guard.
   - The D-3 guard exception.
3. **Detection and agent start.**
   - `process.ts`, `detection.ts`, `session.ts`, the signal policy.
   - The detection and session tests.
   - The rest of the Agents guard.
4. **CLI commands and wiring.**
   - `relaysSignals` and `onSignal`; `init --agent`, `agents`, `agent`; help.
   - The in-process and child-process tests, the fs-trace preload, and the CLI guard update.
5. **Installed package and Story gate.**
   - The `install` extension and SC-001 to SC-006.
   - The full `npm test`.
   - Real-agent checks R-1 to R-7 **only on explicit Product Owner request**; R-4 and R-5 need separate approval.

Each boundary depends on the previous one.

## 8. Potential Risks & Mitigations

- **Built-in command shadowing on older Claude Code (D-6).** If 2.1.97 keeps its own `/plan`, `/tasks` and `/sandbox`, three methodology commands are hidden there. Mitigation: R-3 measures it, and the limitation is documented. No renaming, because the resources stay byte-identical.
- **Job control.** If Claude Code suspends with Ctrl-Z by stopping only its own process, the Toolkit is not stopped and the shell keeps waiting. Node cannot observe a stopped child. Mitigation: observe in R-6. If it happens, it is recorded as a limitation and returned to the Product Owner. Node offers no fix without a native helper.
- **Residual signal paths (D-5).** They are documented in help (`agent --help`) and in Fundamental at reconciliation.
- **`/dev/tty` probe.** On an unusual platform the probe could misreport. macOS is the only verified platform (NFR-6), and the seam keeps the tests deterministic.
- **Existing `CLAUDE.md` in many repositories (D-1).** `init --agent claude-code` refuses there. That is intended (FR-013, FR-014), and adoption is Story 005. The refusal names the file.
- **Claude Code changes its command-line parser or subcommands.** The D-4 generic rule tolerates new subcommands. A change to `--` handling would need a new investigation. The compatibility record names the version investigated.
- **Version query side effects.** `claude --version` may check for updates or write its own state. This is outside the Toolkit's control and documented (spec §7). Locally it took 0.25 s against a 5 s limit.
- **Test timing.** Signal and pseudo-terminal tests can be slow or flaky under load. Mitigation: handshake files rather than sleeps (the Story 003 technique), a pid check for remaining processes, and timeouts generous enough for normal load.
- **Story 003 regressions.** Mitigation: every Story 003 golden runs unchanged without `--agent`, and the fault matrices run in both modes.
- **Sandbox: recommend Skip.** There is no interactive UI to prototype; the user interface is terminal text fixed by goldens.

# 002-openai-codex-integration — Implementation log

Execution record for [03-tasks.md](./03-tasks.md). Product Owner authorization of 2026-12-15: Slices 1 to 3 in full, plus individually independent tasks of Slices 4 to 6, stopping at every gate.

## Entry

- Specification Revision 4, Plan Revision 2 and Tasks approved; Sandbox `Skipped`.
- Starting revision `b1ee83d6d0448f24338e78cd1d661ecf8013a57a`; the only uncommitted changes were this Story's documents and its row in the version hub. No source change.
- Environment: macOS, Node.js 24.22.2.
- Sub-task count checked against `03-tasks.md`: **28** (5, 3, 2, 5, 5, 3, 5). The figure 30 occurred only in the chat report of the Tasks stage; no Story file contained it.

## Untrusted projects: what a launcher can and cannot know

Investigated on 2026-12-15 at the Product Owner's direction, by reading source and documentation only ([research R27 to R30](./02-research.md#codex-cli-follow-up-on-untrusted-projects)). The verification is experiment [A9](./02-experiments.md#a9-a-project-that-codex-does-not-trust), not run.

- From source, an untrusted project loads Skills and skips the project's `AGENTS.md`, and Codex's own startup warning does not say so.
- **No reliable, supported mechanism for the Toolkit to detect this was found.** Trust lives in the user's Codex configuration, which the Toolkit does not read. No documented command or method reports it. `codex debug prompt-input` could reveal it, but it is experimental, and using it would mean running the agent in the background and parsing its output, both excluded.
- Ways to inform the user that stay inside the boundaries, for the Product Owner to choose between once A9 has run:
  1. **Documentation only:** README and package limitations state it.
  2. **Unconditional line at the moment of sending:** for an agent whose adapter declares it, the letter shows a fixed sentence such as "Codex loads this project's AGENTS.md only if it trusts the folder." It detects nothing and claims nothing about the current session.
  3. **Both** (recommended): the line is where the risk is taken, the documentation explains it.

## Progress

### Baseline, before any code change (2026-12-15)

- Full `npm test` at `b1ee83d6d044` / `dirty:f6e15ebd340b`, with logging stand-ins named `codex` and `claude` first on the runner's search path: **4,913 executed, 4,912 passed, 1 failed, 7 skipped**, 703 s. No stand-in was reached.
- The one failure, `apps/studio` `open-step.test.ts` "ends the opener's process with the instance, and at once on a forced ending", is already listed in [FLAKY.md](../../../../../tests/status/FLAKY.md). Classified flaky: the file passed 5 of 5 in isolation with no intervening change.

### Slice 1: Codex in a new project. Completed

**1.1 Test isolation**, done and green before Codex was registered.
- `tests/support/agent-tripwire/bin/{codex,claude}`: stand-ins that refuse to run. `tests/support/no-real-agents.mjs` puts them first on `PATH` as a Vitest setup file in `packages/agents`, `apps/cli`, `apps/studio` and `tools/distribution`.
- Three harness search paths that contained Node's own directory now have the stand-ins ahead of it; the two terminal tripwires also cover `codex`; `tools/distribution/src/commands-run.ts` reaches Node through a link and no longer adds Node's directory.
- Guard: `packages/agents/test/no-real-agents.test.ts`.
- Evidence before registration: `apps/cli` 746/746 and `apps/studio` 1576/1576 at `dirty:05e85f85707e`.

**1.2 Claude Code baseline.** `packages/agents/test/fixtures/claude-code-baseline.json`, captured while `packages/agents/src`, `packages/core/src`, `packages/schemas/src` and `packages/methodology` were unmodified, and compared by `claude-code-baseline.test.ts`: 19 installed files by SHA-256, the manifest text, both start argument lists, the prompt of all nine commands, new and continued session arguments, every model and effort, declared choices and the effort control.

**1.3 Adapter.** `packages/agents/src/codex.ts`, registered. It declares no command prompt and refuses every prompt. Engineering decision: `invocation.commandPrompt` became optional in the contract, so that "this agent cannot be sent a command yet" is expressed by absence and no placeholder syntax exists to be mistaken for a choice under PD-1. Studio answers `prompt-refused` for such an adapter.

**1.4 CLI.** New `apps/cli/test/codex-scenarios.test.ts` (init, dry run, conflicts, link and file at `.agents`, a `.git` folder, adopt, validate, `agents` in three states, `agent codex` without a prompt and its refusals). `rdd agent --help` no longer names Claude Code.

**1.5 Guard.** `apps/cli/test/agent-neutrality.test.ts`: no registered id, executable or product name appears in the code of Core, Schemas, Methodology, CLI or Studio sources.

**Parent-slice gate:** `npm run typecheck` and `npm run lint` exit 0. Recorded runs, all passing with no failure:

| Workspace | Passed | Skipped | Tree |
|---|---|---|---|
| `packages/agents` | 158 | 0 | `dirty:39ace9b9bb9e` |
| `packages/core` | 1102 | 0 | `dirty:39ace9b9bb9e` |
| `apps/cli` | 773 | 0 | `dirty:39ace9b9bb9e` |
| `apps/studio` | 1576 | 0 | `dirty:39ace9b9bb9e` |
| `tools/methodology` | 286 | 7 | `dirty:39ace9b9bb9e` |

Attempts: the first `apps/cli` run after registration failed 18 tests: 17 assertions that enumerate the registered agents (the changes listed in plan §12) and one new test of mine that compared paths in the wrong sort order. All were corrected as listed and the next run passed. No assertion about Claude Code behavior changed other than the column width of `rdd agents` and the supported-ids lists.

**Known interim failure.** `npm test -- --workspace tools/distribution` executes no test: its global setup packs a candidate and refuses with `undeclared-module: lib/agents/dist/codex.js`. The inventory is a Product Owner-approved contract and belongs to 6.1. Nothing was skipped or changed to get past it.

### Slice 2: Add and complete an integration. Completed

**2.1 and 2.2.** New `packages/core/src/initialization/completion.ts`, entered from `initializeProject` when a valid manifest exists and integrations are selected. Without a selection nothing changed. Tests: `packages/core/test/initialization-completion.test.ts`, one per cell of the plan's classification table and per refusal, plus the commit point, interruption after publication, an I/O failure mid-run, a manifest changed mid-run, a file changed mid-run, a file appearing at a creation path, the lock present in two spellings, and 25 rounds of two completions started at once.

**2.3.** New `apps/cli/src/commands/completion-output.ts` and the wiring in `init.ts`; the `adopt` refusal message now names `rdd init --agent`. Tests: `apps/cli/test/completion-scenarios.test.ts`, run for `codex` and `claude-code`.

**Scenarios.** SC-003: `completion-scenarios.test.ts` "SC-003". SC-005: steps 1 and 2 in Core ("interrupted after files were created and before the manifest was replaced", through the filesystem port) and step 3 at the process level ("SC-005, at the process level: a competing update").

**Engineering decisions.**
- The manifest replacement of `rdd update` was extracted into `prepareManifestReplacement` and `commitManifestReplacement` in `update/apply.ts`, and completion calls those. Plan §12 expected Core guard G-2 to need one more allowed call site; **it needed no change**, because `replace` is still called only there, still twice.
- A directory is created, and a directory conflict refuses the run, only on behalf of a file that is unrecorded. Otherwise a deleted folder of recorded Skills would have been recreated empty, or would have blocked completing other files.
- Counts in the preview and the report are of files, not of files and directories.

**Parent-slice gate:** typecheck and lint exit 0. Recorded: `packages/core` 1144/1144, `packages/agents` 158/158, `apps/cli` 791/791 at `dirty:d7689957e653`, including the unchanged Claude Code baseline comparison.

Attempts: (1) Core, 4 failed of 1144: two old tests expected `already-initialized` on a rerun with a selection, and two new tests had the wrong form of the lock's name. (2) CLI, 7 failed of 791: four older assertions of the replaced refusal, one `update` scenario that now gets the more specific "run rdd update first", and two new tests (order of a listing; the preview counted directories as files, a real defect, fixed). Both reruns passed.

Older assertions changed because D1 changed approved behavior: the initialized-project refusal tests in `init.test.ts`, `agent-scenarios.test.ts`, `agent-process.test.ts`, `side-effects.test.ts`, `update-scenarios.test.ts`, `initialization.test.ts`, `initialization-integrations.test.ts`, `initialization-commit.test.ts` and `update-concurrency.test.ts`. In each, what must not be written is still asserted not to be written.

### Slice 3: Update Codex Skills. Completed

**3.1.** One rule added to `packages/core/src/update/admission.ts` (`admitRelocatedSkill`), driven by the `skillsRoot` an adapter declares. Tests: `packages/core/test/update-admission-skills.test.ts`, each of the four conditions of plan §3.2 accepting and refusing, including that a source's own `admits` rule cannot admit a Skill. Nothing else in the update changed: decision rules, plan identifier, confirmation, apply. Core guard G-4 needed no change (the rule names no file).

**3.2 and SC-004.** `apps/cli/test/codex-update-scenarios.test.ts`: both integrations in one plan, ending in the manifest a fresh installation of both writes; an edited Codex Skill as a conflict with nothing written; a project that records only one integration gains nothing of the other's; a user's own Skill untouched. The earlier-version projects are constructed, as AC-008 states.

**Parent-slice gate:** typecheck and lint exit 0. Recorded at `dirty:8c5648ee152a`: `packages/core` 1170/1170, `packages/agents` 158/158, `apps/cli` 797/797, including the existing update suites and the unchanged Claude Code baseline comparison. Passed on the first run.

### Slices 4 and 5: the tasks that depend on no gate

Implemented under the overnight authorization of 2026-12-15, which permits individual tasks of Slices 4 to 6 that depend on no experiment result, no PD-1, no unverified Codex behavior, no working Codex and no new decision. It supersedes, for those tasks only, the rule in `03-tasks.md` that nothing after a gate sub-slice is implemented before the gate. **No gate was checked or bypassed, and nothing can be sent to Codex.**

How each task was classified:

| Task | Classification | Why |
|---|---|---|
| 4.1, 5.1 | Blocked | Real runs |
| 4.2 Codex invocation | Blocked | It *is* the unverified behavior, and the syntax is PD-1 |
| 4.3 Server, per agent | **Done** | Agent-neutral. Verified with Claude Code, a test adapter and the shipped Codex adapter refusing |
| 4.4 Page, per agent | **Done** | Agent-neutral |
| 4.5 Additional-mention warning | Partial | The declaration and its display are agent-neutral. What Codex's notice says, and whether it exists, depends on A8 |
| 5.2 Effort and model | Partial | The typed-id path is agent-neutral. Codex's effort levels and argument form depend on A5 and A7 |
| 5.3 Continuation hint | **Done** | Decided by D3 and D8, and needs nothing from a run |
| 5.4 Change control | Partial | The per-terminal lookup is agent-neutral. Codex's `/model` depends on A6 |
| 5.5 Capability-driven rendering | **Done** | Agent-neutral, verified with a test adapter |

Would a gate result force rework of the done tasks? PD-1 option (b) would change the arguments of `commandPrompt` at its two call sites in `server/commands.ts`; a failed A1 would change how Codex is started. Neither touches the per-agent messages, the letter or the per-terminal lookup.

**What changed.**
- `packages/agents/src/contract.ts`: three optional declarations, `modelInput`, `continuationHint`, `commandNotice`; `modelId` on a session request. `codex.ts` declares only `continuationHint`.
- `apps/studio/src/server/`: the `commands` message lists every offered agent with its own availability and declarations, and `lastAgent`; `preview` and `dispatch` carry the agent's id, which is checked against the manifest at dispatch and never substituted; conversations and terminal details carry the agent's id.
- `apps/studio/src/page/`: a choice of agent in the letter when two are offered; model text field, continuation words and notice line when declared; the effort Change control looked up by the terminal's agent.
- `tools/distribution/src/commands-run.ts`: the installed check speaks the new message shape.

**Defect prevented, worth naming.** Before 5.4's lookup, the Change control took one `effortChange` for every running terminal. With two agents it would have pasted Claude Code's `/effort` into the other agent's prompt.

**Tests.** New: `apps/studio/test/commands-agents.test.ts`, `apps/studio/test/page/commands/agents.test.tsx`. Existing Studio tests were moved to the new message shape (an `agent` field, `agents` in place of `agent`); no assertion about what Claude Code is started with, or what a one-agent letter shows, was changed.

**Verification.** Typecheck and lint exit 0. Recorded run of four workspaces at `dirty:b661ec068d53`: 3,758 executed, 3,757 passed, 1 failed; `apps/studio` 1633/1633, `packages/core` 1170/1170, `packages/agents` 158/158, `apps/cli` 796/797. The one failure is the registered detection-timing flake in `agents-command.test.ts`; the file passed 13/13 in isolation with no code change.

Attempts before that run: one server test timed out because it waited for a fixture agent that does not exit by itself (test defect, corrected); one existing test in `commands-continue.test.ts` timed out once and passed 8/8 in isolation with no code change (recorded in [FLAKY.md](../../../../../tests/status/FLAKY.md)).

**Not done.** No parent checkbox of Slice 4 or 5 is checked. SC-001, SC-002 and SC-006 are unlocked by Slice 5 and are **not** claimed: each needs a command sent to Codex. The look at the letter that Slice 4 hands to the Product Owner (Sandbox was skipped) has not happened.

### Slice 6: what could be prepared

- **6.1 is blocked on an approval, and its change is ready.** The three new source files are not in the approved package inventory, so the distribution suite's global setup refuses to pack and the suite executes no test. The exact change is [03-package-contract.patch](./03-package-contract.patch), verified in a throwaway copy of the finished tree: **641 of 641 passed**. It is not applied.
- 6.2 depends on 6.1 and on a Codex send (4.2). 6.3 depends on what G-1 and G-2 find. Neither was started.
- No Slice 6 checkbox is checked.

### Independent code review

One review by a fresh agent context, reading source and diffs only, of the completion operation, the admission rule, Studio dispatch, the Codex adapter and the letter. Four findings, none critical, all fixed with a test each:

1. If a run that took the coordination state ended in a refusal and could not release it, the leftover `.rdd/update.lock` was not reported. Now reported.
2. A typed model id containing a space failed the server's message validation, which closes the connection, so the page would have said the outcome was unknown. The page now holds Send with words, on one shared definition.
3. A letter whose agent was removed, with one other agent remaining, offered no way to choose that agent. It now does.
4. A late preview answer from a cancelled letter could be shown as the preview of the next letter at the same revision. A preview is now taken only for the request last asked.

No Show-Runner review applies: no profiles are configured.

### Final verification

- `npm run typecheck` and `npm run lint` exit 0.
- **Complete `npm test`** on the finished tree at `dirty:fa89884c9503`: **4,502 executed, 4,502 passed, 0 failed, 7 skipped**, 421 s. `tools/distribution` executed nothing (6.1 above).
- The same tree plus the proposed patch, in a copy: `tools/distribution` **641 of 641 passed**.
- Together: **5,143 passed, 0 failed, 7 skipped**, against 4,913 executed at the baseline.
- After that run one assertion was added to `commands-agents.test.ts` (AC-021: an agent with no optional capability still sends). The `apps/studio` suite then ran 1,636 of 1,638 with the new assertion passing; the two failures were terminal timing tests, both of which passed in isolation with no code change and are recorded in [FLAKY.md](../../../../../tests/status/FLAKY.md).
- Every test run of the night had logging stand-ins named `codex` and `claude` first on the runner's search path. **No invocation reached them.** No real agent was launched.
- Checked at the end: Fundamental, the distributed methodology resources, Story v3/001 and versions v1 and v2 byte-identical (558 files); `HEAD` unchanged; `~/.codex/config.toml` and `~/.claude/settings.json` unchanged.
- `rdd validate` record self-validation was not available: this repository has no Toolkit manifest.

### Acceptance criteria as of this run

| State | Criteria |
|---|---|
| Verified, deterministic (20) | AC-001 to AC-011, AC-014, AC-020, AC-021, AC-023, AC-024, AC-025, AC-034, AC-035, AC-036 |
| Partly verified (10) | AC-012 (holds because every prompt is refused today; to re-establish in 4.2), AC-015 (per-agent availability shown with a test agent; Codex needs 4.2), AC-016 (agent switch and preview done; sending to Codex needs 4.2), AC-017 (no background launch done; a send to a missing Codex needs 4.2), AC-018 (typed-id path done; Codex arguments need G-2), AC-019 (per-terminal lookup done; Codex needs G-2), AC-026 (CLI paths done; Studio's Codex arguments need Slice 5), AC-027 (needs 6.1), AC-033 (resources unchanged; statements need 6.3 and 7), AC-038 (mechanism done; Codex's notice needs G-1, and its real part Slice 7) |
| Pending real-agent evidence (9) | AC-013, AC-022, AC-028, AC-029, AC-030, AC-031, AC-032, AC-037, AC-039 |

Scenarios: SC-003, SC-004 and SC-005 pass. SC-001, SC-002 and SC-006 wait for Slice 5.

### To resume at G-1

1. A working Codex CLI, provided by the Product Owner (P-1).
2. The Product Owner's authorization for experiment part A-I (P-2), and their sign-in to the isolated `CODEX_HOME`.
3. For A9, the Product Owner marks the throwaway folder untrusted in Codex's own interface.
4. Run A0, A1 with A2, A3, A4, A8 and A9 as written in [02-experiments.md](./02-experiments.md) and record them here.
5. The Product Owner decides PD-1. Then 4.1 can be checked and 4.2 started.

## Product Owner session of 2026-12-16

Authorized: apply the inventory patch, consolidated deterministic verification, a proposal of commit boundaries without committing, and preparation of a manual Studio review. Not authorized: experiments, launching an agent, commits, resolving PD-1, Reconcile.

### Inventory patch

[03-package-contract.patch](./03-package-contract.patch) applied as approved. Checked before applying: the three declared files do not exist at `b1ee83d` and belong to sub-slices 1.3, 2.2 and 2.3. Checked after: exactly the six files of the patch changed; distributed methodology resources and every other file of `tools/distribution/contract/` are identical to `HEAD`. Sub-slice 6.1 stays unchecked: its exclusion rules for `.agents` and `.codex` were not in the patch ([pending decision 6](./03-pending-decisions.md#6-two-package-exclusion-rules-the-rest-of-slice-61)).

### Consolidated verification, on the working tree

Node.js 24.22.2, macOS, with logging stand-ins named `codex` and `claude` first on the runner's search path.

| Command | Result |
|---|---|
| `npm run build -- --force` | exit 0, 11 of 11 tasks, none cached |
| `npm run typecheck -- --force` | exit 0, 18 of 18 tasks, none cached |
| `npm run lint -- --force` | exit 0, 11 of 11 tasks, none cached |
| `npm test` at `dirty:01c1611f0c74` | exit 0, first attempt, 706 s: **5,143 executed, 5,143 passed, 0 failed, 7 skipped** |

| Workspace | Passed | Skipped |
|---|---|---|
| `packages/core` | 1,171 | 0 |
| `packages/agents` (includes the 14 Claude Code baseline comparisons) | 158 | 0 |
| `packages/methodology` | 244 | 0 |
| `packages/schemas` | 27 | 0 |
| `apps/cli` | 797 | 0 |
| `apps/studio` | 1,638 | 0 |
| `apps/sandbox` | 95 | 0 |
| `tools/distribution` | 641 | 0 |
| `tools/methodology` | 286 | 7 |
| `tools/migration-fixtures` | 52 | 0 |
| `tests/reporter` | 34 | 0 |

No invocation reached the logging stand-ins.

### Terminal timing failures of the overnight run

Question: are they the known load-dependent behavior, or a regression of this Story?

- **Reading.** The Story's whole change to terminal code is one optional `agent` field on session details and in the page's parser. A shell session runs the same server code as at `HEAD`. The two terminal test files are identical to `HEAD`.
- **Measurement.** Two scratch copies, clean `HEAD` and the Story tree, each built from clean. `terminal-lifecycle`, `terminal-session` and `commands-continue` run together, alternating between the copies.

| Condition | Rounds per copy | Executions per copy | Failures, `HEAD` | Failures, Story |
|---|---|---|---|---|
| Idle machine | 40 | 1,760 | 0 | 0 |
| All 12 cores saturated | 30 | 1,320 | 40 | 45 |
| All 12 cores saturated, replication | 40 | 1,760 | 57 | 50 |
| All 12 cores saturated, `terminal-lifecycle` alone | 80 | 1,360 | 0 | 0 |
| **Total** | **190** | **6,200** | **97** | **95** |

- The same tests fail in both copies with the same messages. The backpressure test (`holds the program back above the high mark…`) failed in all 70 saturated rounds on `HEAD` and in all 70 on the Story tree.
- One test differed in the first saturated condition (`leaves the project holding only the instance's own claim…`: 1 failure against 9). It was not dismissed on an isolated rerun: the replication gave 5 against 3, and the file alone gave 0 against 0 over 80 rounds.
- **Conclusion:** consistent with existing load-dependent flakiness. No regression attributable to this Story was found, and no test, assertion or timeout was changed.
- **Remaining uncertainty:** these samples would show a large change in failure rate, and cannot exclude a small one. `lists no shell terminal and no agent run by hand…`, which failed once overnight, did not fail in either copy, so it was not reproduced. The load sensitivity of these tests is itself unfixed and predates the Story.

### Studio review environment

Outside the repository, at `~/rdd-studio-review/`: a Claude Code-only project, a project with both integrations, stand-in executables named `claude` and `codex`, and a launcher that puts only the stand-ins on Studio's search path. Rehearsed in a browser: the unchanged one-agent letter; no preselection with two agents; the Codex refusal and continuation hint; a send to the Claude Code stand-in with its terminal and Change control; preselection and the earlier conversation on the next letter; that conversation absent once Codex is chosen. The only programs Studio started were the Claude Code stand-in's version query and one session of it. This is a rehearsal of the instructions, not the Product Owner's review.

One observation for that review, with nothing changed: when Codex is chosen, the refusal is printed inside the "Exact command sent" box, where it can read as if it were the command.

### Experiment proposal

[02-experiments.md](./02-experiments.md) re-read for authorization readiness. Gaps closed in the text: a ceiling for each of A-I and A-II, what to do on a Codex version other than the one whose source was read, a signed-out check of the isolated home (credentials can live in the keychain), and who answers Codex's trust question. Nothing was run.

## Experiment A-I on a real Codex, 2026-12-16

Authorized by the Product Owner on 2026-12-16 ("yes, run A-I"), ceiling $2. Protocol: [02-experiments.md](./02-experiments.md#a-i-skill-invocation-and-discovery-gate-g-1-before-slice-4). Codex CLI `0.178.0` (Homebrew cask), macOS, model `gpt-6.1-terra`, ChatGPT sign-in by the Product Owner in an isolated `CODEX_HOME`. Test project outside the repository, not a Git repository, path containing a space. Session records stay outside the repository, in `~/rdd-codex-verify/evidence/`. Findings were read from those records, not from the replies alone.

| ID | Command | Result | Paid sessions |
|---|---|---|---|
| A0 | `--version`, `--help`, `resume --help` | `codex-cli 0.178.0`. `codex [OPTIONS] [PROMPT]`. No option sets a new session's id | 0 |
| A1 | `$rdd-probe alpha  beta`, three sessions | **Passed, 3 of 3.** The project Skill was injected into the request, no tool call was made, and the text arrived with its double space | 3 |
| A2 | read from the A1 sessions | **Passed.** `.agents/skills/` and the project's `AGENTS.md` were both discovered without Git. No trust question was asked, and none was saved | 0 |
| A3 | `$rdd-probe gamma`, with a personal Skill of the same name | **Neither Skill was injected.** The model was shown two entries named `rdd-probe`, chose a path itself and read the project file with a tool call. The reply looked successful; which Skill ran was the model's choice | 1 |
| A4 | `[$rdd-probe](<absolute path>/SKILL.md) delta  epsilon`, same collision | **The project Skill was injected**, the personal one was not, no tool call, text intact | 1 |
| A8 | `$rdd-probe keep $rdd-other easy later`, no collision | **Both Skills were injected.** A `$name` inside the user's text loads that Skill. The text arrived unchanged | 1 |
| A9 | folder marked untrusted by the Product Owner; `[$rdd-probe](<absolute path>/SKILL.md) zeta` | **The project Skill was injected and the project's `AGENTS.md` was not.** No tool call. Details below | 1 |

Seven paid sessions in all, plus launches without a prompt and two `codex debug prompt-input` renderings, which call no model. Recorded tokens: 105,513 input (89,140 cached), 294 output, on the Product Owner's ChatGPT plan.

Further observations:

- **Trust in `0.178.0`.** A folder with `.agents/skills/` and `AGENTS.md` and no `.codex/` opened with no trust question. With a `.codex/config.toml` added, Codex showed "Trust this folder?" with the choices "Trust and continue" and "Back to Agent Command Center": **no choice that saves the folder as untrusted was offered.** The dialog was closed unanswered and the file removed. A9's setup as written (mark untrusted through Codex's interface) is therefore not available on this path; the state can be set by `trust_level = "untrusted"` in `config.toml`, which is for the Product Owner to do.
- **For A-II.** `--help` of `0.178.0` describes `-c, --config` as "Deprecated. Override a legacy configuration key." The approved effort override (D2) uses `-c model_reasoning_effort=<level>`. To be checked in A5.

After these results the Product Owner decided PD-1 (path-qualified, no fallback) and approved the additional-mention warning: [spec D12, D13](./01-spec.md#13-approved-product-owner-decisions).

A9 preparation, at the Product Owner's direction: the isolated `config.toml` was checked to be a regular file inside the experimental home, a different file from `~/.codex/config.toml`, with no `projects` or trust entry. The Product Owner is given the command that marks the test folder untrusted; it was tried on a scratch copy first (valid TOML, a second run changes nothing). Deviation from the protocol as written: the A9 session uses the path-qualified form, since that is what will ship.

The Product Owner accepted the path limitation on 2026-12-16 with requirements, recorded as [spec D14](./01-spec.md#13-approved-product-owner-decisions) and in the [compatibility contract](./02-plan.md#codex-compatibility-contract-for-command-dispatch).

Source reading for PD-1's edge cases, `rust-v0.178.0` `skills/src/mentions.rs` and `skills/src/selection.rs`: the linked path ends at the first `)` and is trimmed, with no escaping, percent-decoding or angle-bracket form; only a `skill://` prefix is stripped; a linked path that matches no Skill selects nothing and does not fall back to the name. Whether a relative path matches is not established. Consequence: a project whose absolute path contains `)` cannot be sent a command and is refused.

### A9 results, and gate G-1

The Product Owner added `trust_level = "untrusted"` for the test folder to the isolated `config.toml` themselves. The folder holds the same Skills and `AGENTS.md` as the A1 folder, and no `.codex/`.

1. **What the user is shown.** Opening the folder shows "Folder access", with the choices "Open restricted" and "Back to Agent Command Center", and this text: "Config, hooks, and exec policies from untrusted folders stay disabled. Trusted project folders can still contribute settings. Skills still load, and tools follow your permission settings. Opening will not change saved trust." **It does not mention `AGENTS.md`.** `/status` was not captured.
2. **What would reach the model**, `codex debug prompt-input`, no model call. Untrusted folder: both project Skills listed, `AGENTS.md` canary absent. A1 folder, same command: both listed, canary present.
3. **What a session does.** With the prompt given as the argument, Codex showed the same dialog first. The Product Owner chose "Open restricted", and the prompt then ran without being typed again. The project Skill was injected; no message sent to the model contained the `AGENTS.md` canary; the reply was `PROBE <C1> zeta`, without the line that `AGENTS.md` demands. The saved trust setting was unchanged afterwards.

So the project Skill and the project's `AGENTS.md` are loaded independently: marking a folder untrusted removes the second and not the first.

What this means for the warning: a sentence such as "Codex loads this project's AGENTS.md only if it trusts the folder", proposed before the experiment, **would be false**. A2 loaded `AGENTS.md` in a folder with no trust decision at all. The condition is an explicitly untrusted folder, and its visible sign is Codex's offer to "Open restricted".

**G-1 assessment: all exit conditions are met.**

| Condition | Evidence |
|---|---|
| The intended Skill runs from the initial prompt in a folder without Git | A1, 3 of 3 |
| `AGENTS.md` is discovered there | A2 |
| A9 is recorded | above |
| The Product Owner decided PD-1 on the results of A3, A4 and A8 | spec D12, D13, D14 |

Not established by A-I, and not required by G-1: a real RDD Skill, or a send from Studio itself (Slice 7); the path form with special characters other than a space on a real Codex; any Codex version other than `0.178.0`; effort, model argument and `/model` (G-2). Personal Codex and Claude Code configuration: unchanged across the whole part.

## Slice 4: Studio command dispatch, two agents. Completed

Implemented 2026-12-16, after gate G-1 was satisfied and the Product Owner approved the untrusted-project warning. No real agent was run for this slice and nothing was committed.

**4.2 Codex invocation.** In `packages/agents/src/codex.ts` alone: a command is composed as `[$<command>](<root>/.agents/skills/<command>/SKILL.md)`, followed by a space and the user's text as written. The adapter fails closed for a project path containing `)`, a backslash, a control character or text that is not valid Unicode, and for a recorded Skill path that is not the command's own project Skill. A prompt typed with `rdd agent codex --prompt` is passed after `--`, and is refused when it is a single lowercase word or begins with `-`.

**4.5 Notices.** The adapter names `$name` mentions found in the user's text (names written entirely in capitals are taken for environment variables), and declares the fixed line about "Open restricted". Neither blocks Send or changes the text.

**Contract and Studio.** Three agent-neutral additions to the adapter contract: a command's Skill location is passed to `commandPrompt`, `commandLimitation` answers why an agent cannot be sent a command at that location, and `sendNotice` is a line for before a send. Studio reports a limited command with the adapter's own words, shows no text in place of a command that cannot be sent, and shows the notice for the chosen agent. No Studio source names an agent. No new shipped file, so the package inventory is unchanged.

**Tests.** Nine commands sent through Studio with a fixture `codex`, each with argv exactly `--` and the previewed prompt. Refused folders `My App (copy)`, `project (1)` and `a)b`: no process started, not even a version query, and Claude Code still sends in the same project. Accepted folders with spaces, `&`, brackets, `#`, `%`, an apostrophe, an unclosed `(`, accented and Cyrillic letters and an emoji. Missing and unusable Codex, a deleted Skill file, mention notices, byte-exact text, the CLI prompt rules. The adapter tests also read the path back out of each composed reference by Codex's rule (up to the first `)`).

**Parent-slice gate**, on the finished tree at `dirty:9c0300dd2891`: `npm run build`, `typecheck` and `lint` with `--force` exit 0; complete `npm test` exit 0, **5,275 executed, 5,275 passed, 0 failed, 7 skipped**, 702 s. The Claude Code baseline comparison is unchanged and passes. No invocation reached the logging stand-ins named `codex` and `claude`.

**Attempts.** The first run of the affected suites failed 6 tests: one wrong word in a new CLI assertion (4 cases), and two existing source guards of `packages/agents` that matched the word "rename" in a message and a list of environment variable names. All three were corrected in the new code or test. The first complete run then failed 2 tests of `tools/methodology` for one cause: the guard that forbids shipped source from naming `AGENTS.md`, which the approved warning named. The wording was changed; no guard was modified. The next complete run passed.

**Looked at in a browser**, with stand-in executables: the Codex letter with its preview and notice, the mention notice, a send and the arguments the stand-in received, the refusal in `My App (copy)`, and Claude Code unaffected in that folder. This is not the Product Owner's review.

**Acceptance criteria after this slice.** Newly verified, deterministic: AC-012, AC-015, AC-016, AC-017, which makes 24 of 39. Partly verified: AC-018, AC-019, AC-026 (Slice 5), AC-027 (6.1, 6.2), AC-033 (6.3, 7), AC-038 (deterministic part done; the real-agent part with the shipped form is Slice 7). Pending real-agent evidence: the same 9.

## Experiment A-II on a real Codex, 2026-12-16

Authorized by the Product Owner on 2026-12-16 ("yes, run A-II"), ceiling $1. Same Codex `0.178.0`, isolated home, sign-in and test project as A-I. Records in `~/rdd-codex-verify/evidence/a2/`.

| ID | What was run | Result | Paid sessions |
|---|---|---|---|
| A5 | `--model=gpt-6.1-terra -c model_reasoning_effort=medium -- 'Reply OK.'`, then `--model=gpt-6-luna -c model_reasoning_effort=high -- 'Reply OK.'` | **Passed.** The session records show `medium` and then `high`. The isolated `config.toml` was byte-identical before and after both | 2 |
| A7 | read from the A5 records | **Passed.** They name `gpt-6.1-terra` and `gpt-6-luna`: the single-argument form `--model=<id>` is passed through | 0 |
| A6 | `/model`, choose High, press `s`, `/exit`. Then `/model`, choose High, press Enter, `/exit` | **Recorded, as predicted.** The menu itself says `enter default / s session`. After `s`: "Model changed to gpt-6.3-astra high for this session only", and `config.toml` byte-identical. After Enter: `model = "gpt-6.3-astra"` and `model_reasoning_effort = "high"` were written to `config.toml`. `/exit` ended both sessions | 0 |

Two paid sessions: 25,497 input tokens (20,352 cached), 81 output. A6 and the reading of the warning below were performed by the agent in a pseudo-terminal with scripted keys, without typing any prompt; no session record was created by them.

Deviation from the protocol as written: the first A5 run asked for `medium` instead of `low`. The model catalog of `0.178.0` gives `low` as the default effort of `gpt-6.1-terra`, so the written run would have passed with the override ignored.

**G-2 assessment: all exit conditions are met.** A5 and A7 passed and A6 is recorded. A6 permits a Change control for Codex, with a hint that says `s` keeps the choice to the session and Enter saves it as the user's default.

Facts for Slice 5:

- `-c` is described as deprecated in `0.178.0` and works. Its help lists no dedicated flag for effort.
- A session started with `-c` shows "1 warning" in Codex's status line. Behind F2: "Running without the shared background server: a command-line configuration override (-c, --enable, or --disable) requires embedded mode." A session with the default effort shows none.
- Every model in the catalog of `0.178.0` supports `low`, `medium`, `high`, `xhigh` and `max`. `ultra` and `persistent` are not supported by all of them.

**Unexpected finding: a shared background server.** After all sessions had exited, `ps` showed `codex app-server --listen unix:// ... --managed-...` and `codex app-server daemon pid-update-loop` still running from the isolated home, parented to process 1. `0.178.0` has a `--no-daemon` option. Whether a turn in progress continues after its window is closed was not tested. See [pending decision 7](./03-pending-decisions.md#7-codexs-shared-background-server).

Personal Codex and Claude Code configuration: unchanged.

## Background execution experiment, 2026-12-16

Authorized by the Product Owner on 2026-12-16: up to four short sessions, ceiling $2 additional. Four were used. Records in `~/rdd-codex-verify/evidence/bg/`.

**Question.** Can an active Codex task go on modifying project files after its terminal session has been terminated?

**Setup.** A throwaway project outside the repository, initialized with `rdd init --agent codex`, with one installed Skill replaced by a probe: run `step1.sh` (marks its start, beats once a second for 45 seconds, marks its end), and only after it has finished, make a second tool call running `step2.sh` (marks that the agent went on). This separates three things: a server being alive, a command that was already running finishing, and the agent taking another step. Each run was sent from **RDD Studio itself**, built from the working tree, with Report a defect, and each termination was Studio's own **Close terminal** followed by "End the program and close". The Product Owner trusted the folder through Codex's dialog first: an untrusted or undecided folder is read-only in Codex, where the probe could not have written anything.

| Run | Started as | Terminal closed? | Step 1 ran to its end | Step 2: the agent took another step |
|---|---|---|---|---|
| 1, control | Codex default | no | yes, after 45 s | yes, 2 s later; `DONE` |
| 2 | Codex default | **yes**, about 15 s into step 1 | yes, 24 s or more after the close | **yes.** 1 s after step 1 ended. Codex's session record continues through `DONE run2` and `task_complete` |
| 3 | with `--no-daemon` | **yes**, about 15 s into step 1 | yes, about 30 s after the close | **no**, over 2 minutes of observation. Codex's session record has no event after the close. The shared server was running throughout |
| 4, preservation | `--no-daemon --model=gpt-6-luna -c model_reasoning_effort=high` | no | yes | yes; `DONE` |

For runs 3 and 4 the flags were added by a wrapper on Studio's search path, before any product code was changed.

**Findings.**

- **Confirmed: with Codex's default launch, the task continues after Studio has terminated its terminal.** In run 2 the running command's parent was the app-server daemon, not the Codex process in the terminal.
- **Verified: `--no-daemon` prevents it.** In run 3 the running command's parent was the Codex process in the terminal, and killing that process ended the task.
- **A command already running is not killed.** In run 3 `step1.sh` ran to its end without Codex. See [pending decision 8](./03-pending-decisions.md#8-a-command-already-running-when-a-terminal-is-closed).
- **Preserved under `--no-daemon`** (run 4): initial prompt dispatch from Studio; injection of the path-qualified Skill; discovery of the project's `AGENTS.md` (a canary instruction was followed); model and effort for the session (the record shows `gpt-6-luna`, `high`); approval policy `on-request` and sandbox `workspace-write` without network, identical to runs 1 and 2; `config.toml` byte-identical; typing in the terminal, `/exit` with status 0 and Codex's own `codex resume` hint.
- The "1 warning" about embedded mode that A-II saw with `-c` is not shown when `--no-daemon` is given.

**Decision.** Termination of the agent is reliable with the adapter-level mitigation, in the sense tested: after the terminal is closed, Codex takes no further step. Slice 5 proceeds, and the adapter passes `--no-daemon` (spec D15).

**Deviations and limits.** One run per condition. The default model of the experimental home was set to `gpt-6.1-terra` at `low` through Codex's own menu before the runs, to keep them cheap. Termination by stopping Studio altogether was not run separately; it uses the same ending of a session. Nothing was tested on a Codex version other than `0.178.0`.

**Not touched.** The Product Owner's own Codex processes and personal Codex and Claude Code configuration.

**Compatibility risks.** `--no-daemon` is an option of a fast-moving CLI: a version without it refuses to start, and a version that changes what it means could silently bring the behavior back. Both belong to the re-verification on a Codex upgrade, together with the path-qualified syntax.

## Slice 5: Studio, Codex capabilities. Completed

Implemented 2026-12-16, after gate G-2 was approved and agent termination was verified. Nothing was committed, and no real agent was run for the implementation or its verification.

**Adapter**, `packages/agents/src/codex.ts`: `--no-daemon` as a fixed argument of every start (spec D15); five declared efforts, `low`, `medium`, `high`, `xhigh`, `max`, each as `-c model_reasoning_effort=<level>`; a typed model id as `--model=<id>`, accepted for letters, digits and `. _ : / -` beginning with a letter or digit; the Change control as `/model`, with a hint that says `s` keeps the choice to the session and Enter saves it. No Studio source changed for this slice: the letter and the terminal render what an adapter declares.

**Contract**: in `describeSessionInvocation` a typed model id now follows the declared choices, which gives the argument order SC-001 states. No effect on Claude Code, which takes no typed id.

**Tests.** Exact argument lists for no choice, each effort, a typed model and both; refused efforts and model ids; a guard over every composable session that nothing but the verified flag, the effort override and the model option precedes the prompt. SC-001, SC-002 and SC-006 through Studio with fixture executables, including that a Codex which rejects a model is started once and not again. One existing source guard of `packages/agents` lists `--no-daemon` as the one flag the Codex module names, which is the entry that guard reserved for a verified form. SC-001's argument list carries the leading `--no-daemon`, added by D15 after the scenario was written.

**Parent-slice gate.** `npm run build`, `typecheck` and `lint` with `--force`: exit 0. Complete `npm test`, 5,326 tests and 7 skipped, run three times because a second session was writing another Story into the working tree:

| Run | Where | Result |
|---|---|---|
| 1 | working tree | every test passed; the reporter recorded nothing, because the tree changed during the run |
| 2 | working tree | 5,325 passed, 1 failed (`commands-dispatch`, a Claude Code test already in the flaky register; 22 of 22 in its file alone); nothing recorded, same cause |
| 3 | a snapshot copy of the working tree, at `dirty:afb72366fa53` | 5,325 passed, 1 failed (`detection`, the first entry of the flaky register; 25 of 25 in its file alone) |

No failure in any run is in code this Story changes for Codex, each failing test passed in the other runs, and no invocation reached the logging stand-ins named `codex` and `claude`. `tests/status/TEST-STATUS.md` in the working tree does not contain these runs, because the reporter refused to record against a changing tree.

**Looked at in a browser**, with stand-in executables: the model field and effort menu, a send with `gpt-6-luna` and `high` and the arguments the stand-in received, and the Change control putting `/model` at the prompt with its hint.

**Acceptance criteria after this slice.** Newly verified, deterministic: AC-018, AC-019, AC-026, which makes 27 of 39. Partly verified: AC-027 (6.1, 6.2), AC-033 (6.3, 7), AC-038 (real-agent part in Slice 7). Pending real-agent evidence: the same 9. All six scenarios pass.

## Slice 6: Package, statements and limitations

Completed 2026-12-16, at the Product Owner's direction on accepting Slice 5. No real agent was run, nothing was committed, and the artifacts of Story v3/003, which another session was working on, were not modified.

**6.1 Package contract.** `.agents` and `.codex` added to the exclusion rules as segments, beside `.claude` (spec D16). Tested: paths beneath either folder are excluded, names merely resembling them are not, and no distributed methodology resource and no file of the agents component, `lib/agents/dist/codex.js` included, is excluded. The inventory is unchanged: 209 entries.

**6.2 Installed-package checks.** New `tools/distribution/test/installed-codex.test.ts`, 7 tests against the tarball the suite packs and installs, with a stand-in executable named `codex` on a search path that holds no other agent: the adapter is shipped and nothing beneath `.agents` or `.codex` is; `init --agent codex` installs Skills byte for byte equal to Claude Code's; Codex is added to a Claude Code project and `validate` reports no error; `agents` detects it; `agent codex` starts it with `--no-daemon`, with and without a prompt, and refuses a subcommand-like prompt; the installed Studio sends by the Skill's path, with the mention notice and with effort and model; and it sends nothing from a folder named `My App (copy)`.

**6.3 Statements.** User guide [docs/openai-codex.md](../../../../../docs/openai-codex.md), separating what was checked against Codex 0.178.0, what is tested with stand-ins only and what awaits G-3. A section in `README.md`, and its sentence that an integration could not be added to an initialized project, corrected. Package statement: new required disclosure `codex-integration` and reworded `known-limitations`, both carried word for word by `PLATFORMS.md`; `codex-statement.test.ts`, 11 tests. No existing statement test was changed. The deferred subprocess finding is [Issue Q-027](../../ISSUES.md).

**Parent-slice gate, on the working tree** (not a snapshot), 16:08 to 16:20, at `dirty:faf63fcd1540`, recorded by the reporter in `tests/status/TEST-STATUS.md`:

- `npm run build`, `typecheck` and `lint`, each with `--force`: exit 0.
- Complete `npm test`: **5,346 executed, 5,345 passed, 1 failed, 7 skipped**, 726 s.

| Workspace | Passed | Failed | Skipped |
|---|---|---|---|
| `packages/core` | 1,171 | 0 | 0 |
| `packages/agents`, including the 14 Claude Code baseline comparisons | 288 | 0 | 0 |
| `packages/methodology` | 244 | 0 | 0 |
| `packages/schemas` | 27 | 0 | 0 |
| `apps/cli` | 809 | 0 | 0 |
| `apps/studio` | 1,678 | 1 | 0 |
| `apps/sandbox` | 95 | 0 | 0 |
| `tools/distribution`, including the installed-package checks | 661 | 0 | 0 |
| `tools/methodology` | 286 | 0 | 7 |
| `tools/migration-fixtures` | 52 | 0 | 0 |
| `tests/reporter` | 34 | 0 | 0 |

The one failure is the flooding test of `terminal-lifecycle.test.ts`, already in the flaky register and among the tests measured earlier the same day failing on unmodified `b1ee83d` as well. Its file, rerun alone with no code change: 17 of 17. No test, assertion or timeout was changed for it. No invocation reached the logging stand-ins named `codex` and `claude`.

**Acceptance criteria after this slice.** AC-027 is verified, which makes 28 of 39. AC-033 is verified except for what only Slice 7 can add, the statement of what the real runs exercised. AC-038 keeps its real-agent part. Nine await real-agent evidence: AC-013, AC-022, AC-028, AC-029, AC-030, AC-031, AC-032, AC-037, AC-039. All six scenarios pass.

**Stopped at gate G-3.** The acceptance runs are proposed in [04-g3-acceptance-proposal.md](./04-g3-acceptance-proposal.md).

## Slice 7: Real-agent acceptance (G-3)

### Authorization

Given by the Product Owner on 2026-12-16, on accepting Slice 6: runs R1 to R4 of [the proposal](./04-g3-acceptance-proposal.md), on the packed build, in throwaway projects, ceiling $25 including one repeated stage. Conditions added with it:

- Handoff: every agent starts a fresh session; repository knowledge and Story artifacts are the only transfer of context, with no history, external memory, prepared summary or supplemental instruction; the receiving agent determines the Story state itself. If it cannot continue from the repository alone, that is recorded as a failure and no missing context is supplied.
- Gates: the tested agent must stop by itself. Artifacts are inspected and recorded before each simulated approval. No premature approval, and no guidance around a failed gate. Fundamental unchanged before Reconcile.
- Evidence per run: versions, initial state, session boundaries, behavior, gate compliance, artifacts, criteria results, deviations, session count and estimated consumption. Methodology compatibility is reported separately from success obtained through manual intervention.
- Reconcile is authorized inside the throwaway projects only. No Reconcile of this Story, no commit, no publication, no release. After the runs: final deterministic verification, the status of all 39 criteria, and a stop for review.
- The runs do not start until the Product Owner confirms the three prerequisites: isolated Claude Code sign-in, trust in the experimental Codex home, permissions for the throwaway projects.

### Preparation, 2026-12-16 (no agent session, no model call)

- Build under test: packed from a copy of the working tree without Story v3/003's folder, installed offline into its own folder. `rdd-toolkit-0.0.0.tgz`, 209 files, SHA-256 `e0ad915fed040ff2f69a2fa346f7d97b05b56c7f694bfc0501858b93fd130244`.
- Versions: Codex `0.178.0`, Claude Code `2.1.350`, Node `24.22.2`.
- Four projects initialized by that build and seeded as proposed; `rdd validate` reports no error in any (two expected warnings in `r4-clash` for its two probe Skills). Initial digests and markers are held outside the repository, in `~/rdd-codex-verify/g3/evidence/`.
- Isolation precondition, checked before asking for anything. Claude Code `2.1.350`, run against a local stub in place of the API, sent the test project's `AGENTS.md` marker and Skills and no text from the personal `CLAUDE.md`. `codex debug prompt-input`, which calls no model, showed in each of the four projects its own marker, all 13 project Skills, no other project's marker and no personal text. Codex's memory feature is off by default. An empty `CLAUDE_CONFIG_DIR` reports signed out, so the test sign-in is stored separately from the personal one.
- Permission rules, checked the same way before being offered, with scripted tool calls: with `dontAsk` and `Edit(/**)`, `Bash(node --test)`, `Bash(node --test:*)` in the project's `.claude/settings.local.json`, writes inside the project were allowed; a write to a sibling folder, a change to the project's `.claude/settings.json`, `touch`, `node -e` and `curl` were refused without a prompt.
- Run order: R2 first, then R1, R3, R4, so that no finished solution of the same Story exists beside the handoff projects while they run. The personal probe Skill of R4 is placed only when R4 starts.

### Runs, 2026-12-16

R1 to R4 were run after the Product Owner completed the three prerequisites. Results, per-session evidence, consumption, deviations and the status of all 39 acceptance criteria are in [04-g3-acceptance-report.md](./04-g3-acceptance-report.md). Parent slice 7 stays unchecked: AC-028, AC-030, AC-031 and AC-032 are not met. Findings registered as Issues [Q-028 and Q-029](../../ISSUES.md). No source file, test or methodology resource was changed by or for the runs.

Final deterministic verification after the runs, on the working tree at `dirty:53b33c6f37b3`: build, typecheck and lint uncached exit 0; `npm test` 5,346 executed, 5,345 passed, 1 failed (a Studio opener timing test, 8 of 8 alone, registered as flaky), 7 skipped.

### Repeat of R1 and R2: authorization and preparation, 2026-12-16

The Product Owner reviewed the G-3 report, accepted its findings and approved repeating R1 and R2, with these conditions: fixtures with Git and a genuinely compliant reporting mechanism, offline verification, a methodology review for further prerequisites first, read-only process inspection only and host-level approvals presented to them, Q-028 and Q-029 left unresolved, a stop on any further methodology blocker, the $25 cumulative ceiling, and no commit, publication, release or Reconcile of this Story.

Prepared and verified without any agent session or model call; details, run rules and estimate in [04-g3-repeat-preparation.md](./04-g3-repeat-preparation.md). No source file, test or methodology resource of the Toolkit was changed. New finding registered as [Issue Q-030](../../ISSUES.md).

### Repeat of R1 and R2: runs, 2026-12-16

Run after the Product Owner completed the two setup commands, 17:27 to 17:41. Both scenarios completed on the first attempt, in 4 sessions, estimated $4.65 (G-3 total $7.95 of $25). Results, per-session inputs, independent verification (94 of 94 checks), deviations and the status of all 39 criteria: [04-g3-final-acceptance-report.md](./04-g3-final-acceptance-report.md). The first G-3 report is unchanged.

For AC-033, the user guide, the `codex-integration` disclosure with its copy in `PLATFORMS.md`, and the assertions of `codex-statement.test.ts` were updated to what the runs established. No product code was changed.

Sub-slices 7.1 to 7.4 are checked. 7.5 stays open for the sign-out of the two test logins and the removal of the test folders, which wait for the Product Owner's review of the evidence; parent slice 7 stays unchecked until then.

Final deterministic verification, on the working tree at `dirty:dcbf142b6dee`: build, typecheck and lint uncached exit 0; `npm test` 5,346 executed, 5,345 passed, 1 failed (a Studio opener timing test, its file 52 of 52 alone, registered as flaky), 7 skipped.

### Acceptance clarification and close of Implement, 2026-12-16

The Product Owner accepted the consolidated G-3 results and authorized Reconcile, subject to assessing the direct `node --test` executions. Assessment, from the session records, in the [consolidated report](./04-g3-final-acceptance-report.md#acceptance-clarification-test-runs-outside-the-reporting-mechanism): non-conformance with `TEST_METHODOLOGY.md` section 8.1, no acceptance criterion invalidated, registered as Issue Q-031. Slice 7.5 closed with the removal of test logins and folders deferred by the Product Owner. Parent slice 7 checked; Implement `Completed`.

## Reconcile

2026-12-16, authorized by the Product Owner. Audit, Fundamental updates and tracker changes are recorded in [04-reconcile.md](./04-reconcile.md). No source file, test or methodology resource was changed by it.

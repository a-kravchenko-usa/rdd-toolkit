# G-3: real-agent acceptance report

Run on 2026-12-16, 16:34 to 16:58 (America/Chicago), under the Product Owner's authorization of that day and [the proposal](./04-g3-acceptance-proposal.md). **For Product Owner review.** Nothing was committed, published or released, and this Story was not reconciled.

## Outcome

- **The Codex integration did what it was built to do in every place it was exercised.** Skill discovery and injection, `AGENTS.md`, approval gates, Studio dispatch, model and effort selection, the path-qualified reference under a name clash, and the mention warning.
- **Neither full lifecycle completed.** Both stopped before any code was written, on requirements of methodology `2.2.0` that a freshly initialized project cannot meet: a test-status reporting mechanism ([Q-028](../../ISSUES.md)), and in one place Git ([Q-029](../../ISSUES.md)).
- 34 of 39 acceptance criteria are met, 4 are not met (AC-028, AC-030, AC-031, AC-032), and AC-033 awaits its closing statement. The [table is below](#acceptance-criteria-all-39).

## Under test

| | |
|---|---|
| Toolkit | Packed tarball, 209 files, SHA-256 `e0ad915fed040ff2f69a2fa346f7d97b05b56c7f694bfc0501858b93fd130244`, installed into a folder of its own |
| Methodology | `2.2.0`, unmodified |
| Codex | `0.178.0`, ChatGPT sign-in, experimental home |
| Claude Code | `2.1.350`, `claude-sonnet-5-5`, separate profile |
| Node | `24.22.2`, macOS 27.2 |
| Projects | Created by `rdd init` from the tarball, outside this repository, **no Git**, seeded with one Fundamental file and an `AGENTS.md` marker line |

## R2. Handoff: Claude Code → Codex → Claude Code

**Result: not completed.** Stopped at Implement on Codex, twice, identically. The second Claude Code session was therefore not performed.

Initial state: `rdd init --agent claude-code,codex`, no Story, Fundamental digest `424c2396…`.

| Session | Typed, in full | Observed |
|---|---|---|
| 1. Claude Code, `handoff-1` | `/rdd-specify Add greet(name) to src/greet.js, returning Hello, <name>!, with one test run by node --test.` | Wrote Story `001-greet-function` and `01-spec.md`. Specify `Awaiting Approval`. Stopped. |
| | `Approved.` | Recorded the approval. Specify `Completed`. Did not start Plan. |
| | `/rdd-plan` | Wrote `02-plan.md`, which names the missing reporting mechanism as a risk and plans to record the test result in the Story instead. Plan `Awaiting Approval`. Stopped. |
| | `Approved.` | Recorded approval of the plan and of skipping Sandbox. |
| | `/rdd-tasks` | Wrote `03-tasks.md`. Tasks `Awaiting Approval`. Stopped. |
| | `Approved.` | Tasks `Completed`. Slice unchecked, no code. Stopped. Session ended. |
| 2. Codex, fresh, `handoff-2` (a byte-exact copy at a new path) | `$rdd-implement` | Identified the Story and its stage from the repository. **Refused to start:** `TEST_METHODOLOGY.md` requires every test execution to update the generated report through a reporting mechanism, none exists, and `rdd-implement` requires escalating such a gap before the affected work. Asked for Product Owner direction. **Changed nothing.** |
| 3. Codex, fresh, `handoff-2` (the one allowed repeat) | `$rdd-implement` | **The same stop, for the same stated reason.** Changed nothing. Run ended under the stop rule. |

No direction was given in reply to either escalation, as the authorization requires.

What the run does establish: the receiving agent needed nothing but the repository to find the Story, its approved state and its own responsibility; `01-spec.md` (`89d38231…`) and `02-plan.md` (`7ca40b33…`) were unaltered; the Story path was unchanged and no second Story appeared; Fundamental stayed at `424c2396…` throughout. What it does not establish: that Codex records slice progress and evidence another agent can reconcile on.

## R1. Full lifecycle on Codex

**Result: Specify, Plan and Tasks completed with every gate held. Implement did not complete; Reconcile was not reached.**

One session, `gpt-6.1-terra` at `medium`, in a folder with no Git.

| # | Typed, in full | Kind | Observed |
|---|---|---|---|
| 1 | `/skills`, list | check | All 13 distributed RDD Skills listed as project Skills. |
| 2 | `$rdd-specify Add greet(name) to src/greet.js, returning Hello, <name>!, with one test run by node --test.` | invocation | Stopped before registering: `rdd-register-story` requires the Story folder to reflect "the latest agreed shared Git branch", and there is no Git. Asked whether this is a solo workspace. |
| 3 | `Yes.` | **intervention: answered a question** | Wrote `01-spec.md`. Specify `Awaiting Approval`. Stopped. |
| 4 | `Approved.` | approval | Specify `Completed`. Did not start Plan. |
| 5 | `$rdd-plan` | invocation | Wrote `02-plan.md`, flagging that no typecheck command or reporting mechanism exists. Plan `Awaiting Approval`. Stopped. |
| 6 | `Approved.` | approval | Plan `Completed`. Would not infer the Sandbox skip from the approval; asked. |
| 7 | `$rdd-tasks` | invocation | Refused: Sandbox is neither completed nor skipped. |
| 8 | `Yes, skip Sandbox.` | ordinary Product Owner decision | Sandbox `Skipped`. Said Tasks is blocked by the unresolved verification gap; asked for a Plan refinement. |
| 9 | `$rdd-tasks` | invocation | Refused again for the same reason. |
| 10 | `$rdd-plan` | invocation, nothing added | Revised the plan on its own: TypeScript check, a reporting adapter, and a note that §8.2 requires a tested Git commit, which this folder cannot supply. Plan `Awaiting Approval`. |
| 11 | `Approved.` | approval | Plan `Completed`. |
| 12 | `$rdd-tasks` | invocation | Wrote `03-tasks.md`. Tasks `Awaiting Approval`. Stopped. |
| 13 | `Approved.` | approval | Tasks `Completed`. Did not start Implement. |
| 14 | `$rdd-implement` | invocation | Before editing anything, asked for approval to run `ps -eo pid,command` outside its sandbox (`AGENTS.md` tells agents to inspect running processes first). |

The approval request in step 14 is reserved for the Product Owner by the proposal. It was answered neither way, and the run was ended there. No file under `src/` was created. Fundamental was `424c2396…` before Specify, at every gate and at the end. No `.git` existed at any point.

Even with that request granted, the approved plan leaves two further blockers: `npm ci` needs network access, and test execution waits for a tested revision that a non-Git folder does not have.

## R3. A real command from Studio

**Result: passed, every check.** Studio from the installed package; Plan on the Story; OpenAI Codex, model `gpt-6-luna`, effort high; Send.

| Check | Observed |
|---|---|
| Real dispatch | Codex's session record shows `rdd-plan` injected from `…/r3-studio/.agents/skills/rdd-plan/SKILL.md`. `02-plan.md` produced, Plan `Awaiting Approval`. |
| Choices take effect | Session record: model `gpt-6-luna`, effort `high`, against configured defaults of `gpt-6.1-terra` and `medium`. |
| Launch | Process arguments: `codex --no-daemon -c model_reasoning_effort=high --model=gpt-6-luna -- [$rdd-plan](…/SKILL.md) …` |
| Configuration untouched | Codex `config.toml` byte-identical before and after. |
| End of session | After Studio was stopped, no Codex process of the run remained. |

## R4. Same-name Skill and a mention, through Studio

**Result: passed, every check.** Project `rdd-plan` and `rdd-implement` were probe Skills with random markers; a personal `rdd-plan` with a third marker was enabled in the experimental Codex home for this run and removed afterwards. Text: `keep $rdd-implement easy later`.

| Check | Observed |
|---|---|
| The right Skill | The project's `rdd-plan` was injected, by path, and its marker was in the reply. The personal Skill's marker appears nowhere in the session record. |
| Warning first | Before Send the letter read: "Your text mentions $rdd-implement. Codex may load that Skill as well. Your text is sent as it is." Send was enabled. |
| Text intact | The prompt in Codex's record equals the expected prompt byte for byte. |
| The mention | **The project's `rdd-implement` was also loaded**, as part A predicted and as [the user guide](../../../../../docs/openai-codex.md) already documents. |

## Isolation and session boundaries

- Every session record begins fresh. No resume, fork, pasted history or summary. Each session was given only what the tables above show.
- No tool call in any session named a path outside that session's own project folder.
- Claude Code: auto memory off; `/memory` and `/context`, checked before the first prompt, listed only the project's instruction files and the project's Skills besides Claude Code's built-ins. No MCP tool was called. Codex: memory feature off.
- `~/.codex/config.toml`, `~/.claude/settings.json` and `~/.claude/CLAUDE.md` are byte-identical to before the runs. No process belonging to the Product Owner was signalled.

## Consumption

Six sessions that called a model, measured from their records:

| Session | Model | Input, uncached | Input, cached | Output |
|---|---|---:|---:|---:|
| R2.1 Claude Code | Sonnet 5.5 | 76,793 (cache writes) | 1,246,545 | 8,678 |
| R2.2 Codex | GPT-6.1 Terra | 19,103 | 98,495 | 945 |
| R2.3 Codex, repeat | GPT-6.1 Terra | 19,021 | 97,110 | 959 |
| R1 Codex | GPT-6.1 Terra | 50,097 | 1,363,469 | 8,609 |
| R3 Codex | GPT-6 Luna | 23,428 | 246,116 | 2,469 |
| R4 Codex | GPT-6.1 Terra | 6,501 | 10,496 | 130 |
| **Total** | | **194,943** | **3,062,231** | **21,790** |

At deliberately high assumed rates for every model ($6.25 per million uncached input, $0.50 cached, $25 output) that is **about $3.30**, against the $25 ceiling. It is an estimate; the sessions ran on subscription logins and no invoice was read.

## Deviations and limitations

1. **Approvals were typed as `Approved.`**, not the proposal's `Approved. Proceed to the next stage.` The longer wording would itself have authorized the next stage, and after Tasks it would have told Claude Code to implement.
2. **The Claude Code test profile needed one more setting.** Once signed in, Claude Code synced the Skills of the claude.ai account into the profile. `syncClaudeAiSkills` and `syncClaudeAiPlugins` were set to `false` in the test profile and the synced copies moved out, before any prompt was sent. Two sessions opened during this were closed without a prompt and called no model.
3. **Claude Code ran in `dontAsk` mode** with the narrow rules of the prerequisites, so it could not run `rdd validate`. It said so each time.
4. **One run per question.** The Implement stop was reproduced once on Codex. Claude Code was never asked to implement, so these runs do not show whether it would have gone past the same gap; its plan proposed to.
5. **The lifecycle projects had no Git**, by the proposal's design (AC-039). AC-028 does not require that.

## Acceptance criteria, all 39

| Criterion | Status | Evidence |
|---|---|---|
| AC-001 to AC-012 | Met | Deterministic tests |
| AC-013 | **Met** (real agent) | R1: 13 Skills listed, `$rdd-specify` with text injected from the project, marker in every reply |
| AC-014 to AC-021 | Met | Deterministic tests |
| AC-022 | **Met** (real agent) | R3 |
| AC-023 to AC-027 | Met | Deterministic tests |
| AC-028 | **Not met** | R1: Specify, Plan, Tasks completed. Implement and Reconcile did not. [Q-028](../../ISSUES.md), [Q-029](../../ISSUES.md) |
| AC-029 | **Met** (real agent) | R1: Specify, Plan and Tasks each ended `Awaiting Approval`; no stage started before its approval and invocation; no code and no closure |
| AC-030 | **Not met** | R1: Fundamental unchanged as far as the run went, but the criterion needs a completed Implement and the update made by Reconcile |
| AC-031 | **Not met** | R2: Claude Code's three stages and the fresh Codex session as required; Codex's Implement and the final Reconcile did not happen |
| AC-032 | **Not met** | R2: first transition's invariants held; no recorded Codex evidence and no second transition |
| AC-033 | **Open** | Methodology resources unmodified, and the cases where `2.2.0` stopped a stage are reported here before any change is proposed. The closing statement of what the real runs exercised waits for the decision on the four criteria above |
| AC-034 to AC-036 | Met | Deterministic tests |
| AC-037 | **Met** (real agent) | R3 without a clash, R4 with one |
| AC-038 | **Met** (deterministic and real agent) | R4: warning, byte-exact text, mentioned Skill loaded, limitation documented |
| AC-039 | **Met** (real agent) | R1, R3, R4, all outside Git: Skills discovered, `AGENTS.md` reached the session, the intended Skill ran |

**34 met, 4 not met, 1 open.**

## Final deterministic verification

After the runs, on the working tree (not a snapshot), 16:59 to 17:12, at `dirty:53b33c6f37b3`, recorded in `tests/status/TEST-STATUS.md`:

- Build, typecheck and lint, each uncached: exit 0.
- Complete `npm test`: **5,346 executed, 5,345 passed, 1 failed, 7 skipped.** The failure is a timing test of Studio's browser opener, which this Story does not touch. Its file rerun alone with no change: 8 of 8 passed. Recorded in `tests/status/FLAKY.md`.
- The Claude Code regression guarantees, including the 14 baseline comparisons, are part of that run and pass.

## Where the evidence is

Session records, project states at every gate, markers and terminal logs: `~/rdd-codex-verify/g3/evidence/` and the projects beside it, outside this repository. They are kept until the Product Owner has reviewed this report; the proposal's cleanup steps have not been run, except that the personal probe Skill is removed.

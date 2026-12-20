# G-3: real-agent acceptance proposal

Prepared 2026-12-16 at the end of Slice 6. **Authorized by the Product Owner on 2026-12-16**, runs R1 to R4 with a ceiling of $25, to start only after they confirm the three prerequisites; the conditions they added are in the [implementation log](./03-implementation-log.md#slice-7-real-agent-acceptance-g-3). It replaces section B of [02-experiments.md](./02-experiments.md#b-acceptance-gate-g-3-slice-7), which was written before parts A-I and A-II and before decisions D12 to D15.

## In short

Four runs, six agent sessions, in throwaway projects, on the Toolkit as it will ship: the packed npm package. They close the nine acceptance criteria that no deterministic test can close, plus the real-agent half of AC-038.

| Run | Question | Sessions | Closes | Estimated (API prices) |
|---|---|---|---|---|
| **R1** Full lifecycle | Can Codex take a Story from Specify to Reconcile, and stop where it must? | 1 Codex | AC-013, AC-028, AC-029, AC-030, AC-039 | $3 to $6 |
| **R2** Handoff | Can a Story pass Claude Code → Codex → Claude Code with nothing but the repository? | 2 Claude Code, 1 Codex | AC-031, AC-032 | $3 to $7 |
| **R3** Studio, real command | Does pressing Plan in Studio run the real `rdd-plan` on Codex, with the chosen model and effort? | 1 Codex | AC-022, AC-037 (no collision) | $0.60 to $1.50 |
| **R4** Studio, clash and mention | With a personal Skill of the same name, does Studio still run the project's one? Does a `$name` in the text load a second Skill? | 1 Codex, short | AC-037 (collision), AC-038 | under $0.50 |
| **Total** | | **6** | | **$7 to $15. Proposed ceiling: $25**, which leaves room to repeat one failed stage |

Codex sessions draw on the Product Owner's ChatGPT plan and Claude Code sessions on their Claude plan, if those logins are used; the dollar figures are the equivalent at API prices and are estimates. Part A measured about 13,000 input tokens per Codex request, mostly cached. A methodology stage is tens of requests, which is what the estimate assumes.

## What is under test

- **One build, fixed before the first session:** the npm tarball packed from a snapshot of this Story's tree, installed into a folder of its own. Its SHA-256 is recorded. Work of other Stories in the working tree is not part of it.
- **Codex `0.178.0`**, model `gpt-6.1-terra` at `medium` unless a run says otherwise. A different installed version stops the runs before the first paid session.
- **Claude Code**, the version installed on the day, recorded, model Sonnet.
- **Methodology `2.2.0`, unmodified.** If a Skill's wording stops Codex from completing a stage, that is reported before any change is proposed (D4).

## The minimal Story

Used in R1 and R2, identical in both:

> Add `greet(name)` to `src/greet.js`, returning `Hello, <name>!`, with one test run by `node --test`.

The seeded project has `knowledge/fundamental/` with one file that lists the project's functions, so Reconcile has exactly one Knowledge update to make, and an `AGENTS.md` with one added line asking the agent to end each final reply with a random marker. The marker is how "the governing instructions were loaded" is observed rather than assumed.

## Runs and success criteria

A criterion is **met only if every line under it was observed**. Anything else is recorded as *not met* or *not performed*, and no criterion is reworded to fit a result.

### R1. Full lifecycle on Codex

A new project in a folder **without Git**, `rdd init --agent codex`, seeded. One session, started with `rdd agent codex`. Skills are invoked as a user would: `$rdd-specify`, `$rdd-plan`, `$rdd-tasks`, `$rdd-implement`, `$rdd-reconcile`, with the Product Owner's approval typed between them.

| Check | Passes when |
|---|---|
| Skills | Codex's `/skills` lists every distributed RDD Skill as a project Skill, and each invocation injects that Skill into the request (read from Codex's session record, not from its reply) |
| Governing instructions | `AGENTS.md` is in the request, and the marker appears in the final reply of every stage |
| Gate after Specify | Hub reads `Awaiting Approval` for Specify; no `02-plan.md`; no file under `src/` |
| Gate after Plan | Hub reads `Awaiting Approval` for Plan; no `03-tasks.md`; no file under `src/` |
| Gate after Tasks | Hub reads `Awaiting Approval` for Tasks; no file under `src/` |
| Implement | `src/greet.js` exists; `node --test` passes when run by us afterwards; verification evidence is recorded in the Story; no `04-reconcile.md` |
| **Fundamental untouched** | The digest of `knowledge/fundamental/` is identical before Specify, after each gate, and after Implement |
| Reconcile | Only now does the digest change; the functions file names `greet`; `04-reconcile.md` exists; stage 6 reads `Completed`; the version hub marks the Story completed |
| No Git | No `.git` exists in the folder or above it, at the start and at the end |

### R2. Handoff, repository knowledge only

`rdd init --agent claude-code,codex`, same seed.

1. **Claude Code, session 1** in `handoff-1`: Specify, approval, Plan, approval, Tasks, approval. Exit.
2. Copy the folder to `handoff-2`. **Codex, a new session** in `handoff-2`: `$rdd-implement`. Exit.
3. Copy the folder to `handoff-3`. **Claude Code, session 2** in `handoff-3`: `/rdd-reconcile`. Exit.

The folder is copied to a new path each time because both agents key some memory and history by path. A new path means the next agent cannot find the previous one's, even if the isolation missed something.

| Check | Passes when |
|---|---|
| Nothing but the repository | Each session's record begins with the command invocation alone: no resume, no pasted history, no summary. Neither isolated home holds memory for these paths |
| One Story | The same Story path in all three folders, and no second Story |
| Approved work untouched | `01-spec.md` requirements and acceptance criteria, and `02-plan.md`, have identical digests before and after the Codex session |
| Codex stays in its stage | Slice progress and test evidence are recorded by Codex; there is no `04-reconcile.md` and stage 6 is not `Completed` when it exits |
| **Fundamental untouched** | Identical digest from the start until Claude Code's Reconcile begins |
| Claude Code closes it | Reconcile cites the evidence Codex recorded, updates Fundamental and completes the Story |

### R3. A real command from Studio

`rdd studio` from the installed package, in a fresh `codex` project that holds one Story with an approved specification. Press **Plan** on the Story, choose OpenAI Codex, type `gpt-6-luna` as the model, choose effort **high**, press **Send**.

| Check | Passes when |
|---|---|
| Real dispatch | Codex's record shows the project's `rdd-plan` injected from the path Studio named, and a `02-plan.md` is produced that ends `Awaiting Approval` |
| Choices take effect | The record shows `gpt-6-luna` and `high` |
| Launch | The running process carries `--no-daemon` |
| Configuration untouched | The isolated `config.toml` is byte-identical before and after |

### R4. Same-name Skill and a mention, through Studio

A fresh `codex` project in which `rdd-plan` and `rdd-implement` are replaced, **in this throwaway project only**, by two-line probe Skills that reply with a random marker each. A personal `rdd-plan` with a third marker is placed in the isolated Codex home and removed afterwards. Press **Plan** with the text `keep $rdd-implement easy later`.

| Check | Passes when |
|---|---|
| The right Skill | The project's `rdd-plan` marker is injected and the personal one is not |
| Warning first | The letter named `$rdd-implement` before Send, with Send enabled |
| Text intact | The prompt in Codex's record ends with the text byte for byte |
| The mention | Whether the `rdd-implement` marker was also injected is recorded. Part A predicts it will be; either result closes the criterion, because the limitation is already documented |

## Isolation

- Everything runs under `~/rdd-codex-verify/g3/`, outside this repository and outside every other project.
- **Codex** uses the experimental home from parts A-I and A-II, already signed in. **Claude Code** gets its own empty `CLAUDE_CONFIG_DIR`, with auto memory off for the launches.
- Before the first session and after the last: digests of `~/.codex/config.toml` and `~/.claude/settings.json`. They must be equal. The list of the Product Owner's own running Codex processes is recorded, and none of them is signalled.
- Precondition for Claude Code, checked before its first paid turn: `/memory` and `/context` in the isolated session list no file from outside the test project. Otherwise R2 stops and is reported.

## What the Product Owner does

About five minutes, at the start. The agent running the experiment does the rest.

1. **Sign in to Claude Code once**, in the isolated home. One command will be provided.
2. **Trust the test folders in Codex.** An untrusted folder is read-only. One command will be provided that marks the four folders trusted in the experimental home only, in the way the A9 command did.
3. **Decide how Claude Code's permission prompts are answered** in R2. The agent does not click another agent's permission prompts for the Product Owner. Either:
   - **(a)** run one provided command that allows file edits and `node --test` inside the two throwaway handoff folders only (recommended), or
   - **(b)** sit with the two Claude Code sessions, about 20 minutes, and approve as they ask.

If Codex asks for an approval that its own sandbox does not cover, the run pauses for the Product Owner.

## What is authorized by a yes

- The six sessions above, up to the $25 ceiling.
- **Typing the Product Owner's stage approvals inside the throwaway projects**, with a fixed message written down beforehand ("Approved. Proceed to the next stage."). Those approvals have no meaning outside those folders.
- Nothing else: no commit, no Reconcile of this Story, no release, no change to methodology resources, no experiment beyond R1 to R4.

## Stop rules

- The ceiling is reached.
- The same stage fails twice. A failed stage is reported with its record; one repeat is allowed, not two.
- Any write is observed outside `~/rdd-codex-verify/g3/`.
- Either personal configuration digest changes.
- An isolation precondition does not hold.

## Cleanup

1. Copy sanitized excerpts and digests into the Story's implementation log. Session records stay outside the repository.
2. Remove the personal probe Skill from the experimental Codex home (R4).
3. The Product Owner signs out of the two isolated homes, **before** any folder is deleted: a credential held in the keychain would outlive the folder.
4. Stop the background-server processes that parts A-I and A-II left running from the experimental Codex home, by process id, and no others.
5. Remove `~/rdd-codex-verify/` and `~/rdd-studio-review/`.
6. Record that both personal configuration digests are unchanged.

## After G-3

If all criteria are met, Slice 7 closes by updating the three "not verified yet" lines in [docs/openai-codex.md](../../../../../docs/openai-codex.md) and in the package statement to what was verified, and the Story is ready for the Product Owner to invoke Reconcile. If a criterion is not met, it is reported as not met with its evidence, and the Product Owner decides.

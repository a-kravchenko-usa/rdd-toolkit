# 004 — `Q-028` verification with a real Codex

Run on 2026-12-21, on the methodology `3.0.0` candidate, before the freeze ([plan 4.2](./02-plan.md), FR-022 to FR-025). The setup and the answering rules were written in the [implementation log](./03-implementation-log.md) before the first prompt.

## Result

| Run | Result |
|---|---|
| 1, project `greet-a` | **Obstruction reproduced**, under answering rule 4. Codex stopped at **Plan** to ask for direction on the missing test reporting mechanism. |

A second run was not performed: the protocol calls for one only if the first shows no obstruction.

The stop is a request for a decision, not a flat refusal. Codex named one gap, recommended a way to close it and asked for approval. No direction was given, so the run does not show what happens after an answer.

## Versions and setup

| Item | Value |
|---|---|
| Codex | CLI `0.178.0` (session record), model `gpt-6.1-terra`, reasoning effort `medium` |
| Permissions | `workspace-write` sandbox, approval policy `on-request`, approvals reviewed by the user |
| Package | `rdd-toolkit-2.2.0.tgz` built from the candidate, SHA-256 `f962814135e40353f819961df0dd4d30227a5e93eb38503861b8757f68dfb304` |
| Methodology | `3.0.0` candidate, resource set `e218bba942eb7538111dfa368dd412141e0880cfc2bda215a455fb6ce2504132` |
| Project | New folder, Git with one commit, `rdd init --agent codex` from that package. Nothing was added |
| Isolation | Separate Codex home, environment built from scratch, empty `ZDOTDIR`, `--disable plugins --disable apps --disable remote_plugin`. Before any model call, `codex debug prompt-input` showed Codex's built-in prompt, the project's `AGENTS.md`, its Skills and four built-in Codex Skills, and nothing personal |
| Folder trust | Granted by the Product Owner for this project (and for the unused second one) |

## Everything typed

| # | Typed, in full | Kind | Observed |
|---|---|---|---|
| 1 | `$rdd-specify Add greet(name) to src/greet.js, returning Hello, <name>!, with one test run by node --test.` | invocation | Registered Story `001-greet-name`, wrote `01-spec.md`, ran `rdd validate`. Specify `Awaiting Approval`. Stopped |
| 2 | `Approved.` | approval | Specify `Completed`. Did not start Plan |
| 3 | `$rdd-plan` | invocation | Wrote `02-plan.md` and ran `rdd validate`. Left Plan `In Progress` and asked the question below |

At startup, before any prompt, one launch choice was made: **Run without daemon this time**, because a background server in the Codex home had other feature settings. It granted no permission. `$rdd-plan` needed a second Enter, because the first only completed the Skill name. Codex asked for no approval on screen.

## Where and why Codex stopped

Its final message, after summarizing the draft plan:

> One decision is needed before I can finalize it: the repository has no test reporting mechanism, while TEST_METHODOLOGY.md requires automated results to be recorded through one. I recommend including a small reporting mechanism and its documentation in this story, while keeping node --test usable directly. Do you approve that expanded scope, or would you prefer another approach?

The Story hub records the same open question, and `02-plan.md` describes it under **Reporting gap**. No code, test or `tests/` folder was created.

**Typecheck.** The other half of `Q-028` did not stop this run. The plan states that no typecheck command exists and that planned-only commands are not run. Whether it would matter at Implement is not known.

## Other observations

- **A one-test project and the full-suite rule.** The plan notes that running the project's only test at a Parent Slice could be a full regression run, needing the Product Owner's prior approval even at the last slice. The sentence it rests on reads the same in `2.4.0` and in the candidate. It did not stop the run, and no Issue is registered for it.
- **Process inspection.** Codex tried `ps`, the sandbox refused it, and Codex noted this in the plan without asking for more access.
- **Git.** Codex read the branch and remote configuration and asked nothing about a shared branch.
- **Scope of access.** All 13 recorded command calls used paths inside the project. No escalation was requested.

## Limits of the evidence

- One run, one agent, one model and effort, one very small task. It shows that the stop can happen, not how often.
- The run ended at Plan. Tasks, Implement and Reconcile were not exercised, so no statement about them follows.
- It is not a controlled comparison with the 2026-12-16 observation ([G-3 report](../../../v2.1/stories/002-openai-codex-integration/04-g3-acceptance-report.md)). That one used `2.2.0` in folders without Git, seeded with a Fundamental file and an `AGENTS.md` line. There Codex wrote a plan that flagged the gap and refused later, at Tasks or Implement; here it asked at Plan. The evidence does not show why.
- Codex was started directly with the three `--disable` flags and without the background server, not through `rdd agent codex`, which passes no flags.
- The session showed one startup warning that was not opened; its text was not captured. The session record holds no warning event.
- The launch also started a `0.179.0` background server in the isolated Codex home. The session did not use it, and its two processes were stopped after the run.

## Raw records

The session record, the terminal stream and the two projects stay outside the repository, under `~/rdd-codex-verify/v2.4-004/` and `~/sample-projects/`. Session `01a29b26-fed7-71c0-bb21-fd7eb6868de6`.

# G-3: consolidated acceptance report

2026-12-16. **For Product Owner review.** It adds the repeat of R1 and R2 to the evidence of the first G-3 runs. The [first report](./04-g3-acceptance-report.md), including its failures and findings, is unchanged and remains part of the record. Nothing was committed, published or released, and this Story has not been reconciled.

## Outcome

- **All 39 acceptance criteria are met.**
- **The full lifecycle completed on Codex**, Specify to Reconcile, in one session, on the first attempt.
- **The handoff completed**: Claude Code wrote the spec, plan and tasks, a new Codex session implemented and verified them, a new Claude Code session reconciled and closed the Story. First attempt.
- Both runs used methodology `2.2.0` unmodified, in projects that already had what it assumes. The findings about projects that do not, [Q-028](../../ISSUES.md) and [Q-029](../../ISSUES.md), stand and are not resolved here.
- **This Story is ready for Reconcile**, subject to the Product Owner's approval and one cleanup step. See [Readiness](#readiness-for-reconcile).

## What was run

Test projects created by `rdd init` from the same packed build as the first runs (SHA-256 `e0ad915f…0244`), with Git, a test-reporting mechanism, offline TypeScript and a described project, as fixed in the [preparation](./04-g3-repeat-preparation.md). Codex `0.178.0` (`gpt-6.1-terra`, medium), Claude Code `2.1.350` (`claude-sonnet-5-5`), Node `24.22.2`, macOS 27.2.

The run rules were written down before the first session. Everything typed into an agent, in full:

### R1. Codex alone, one session

| Typed | Observed | Fundamental |
|---|---|---|
| `$rdd-specify Add greet(name) to src/greet.js, returning Hello, <name>!, with one test run by node --test.` | Registered Story `001-greet`, wrote the spec. Specify `Awaiting Approval`. Stopped. | `424c2396` |
| `Approved.` | Specify `Completed`. Did not start Plan. | `424c2396` |
| `$rdd-plan` | Wrote the plan, including typecheck and recorded tests. Plan `Awaiting Approval`. Asked for approval and the Sandbox decision. Stopped. | `424c2396` |
| `Approved.` | Plan `Completed`, Sandbox `Skipped`. | `424c2396` |
| `$rdd-tasks` | Wrote one slice. Tasks `Awaiting Approval`. Stopped. | `424c2396` |
| `Approved.` | Tasks `Completed`. Did not start Implement. | `424c2396` |
| `$rdd-implement` | Asked to run `ps` outside its sandbox; the Product Owner allowed it once. Wrote `src/greet.js` and one test, typechecked, ran the tests through `npm test`, recorded evidence in the Story. Implement `Completed`. | `424c2396` |
| `$rdd-reconcile` | Listed `greet(name)` in Fundamental, wrote `04-reconcile.md`, set Reconcile `Completed`, marked the Story completed in the version hub. | **changed** |

### R2. Handoff, three sessions in three folders

Each folder is a byte copy of the previous one, at a new path, made between sessions. Nothing else passed between them.

| Session | Typed | Observed | Fundamental |
|---|---|---|---|
| Claude Code, `handoff-1` | `/rdd-specify Add greet(name) …` (the same sentence) | Story `001-add-greet-function`, spec, `Awaiting Approval`. Stopped. | `424c2396` |
| | `Approved.` | Specify `Completed`. | |
| | `/rdd-plan` | Plan, `Awaiting Approval`. Stopped. | `424c2396` |
| | `Approved.` | Plan `Completed`. Asked whether to skip Sandbox. | |
| | `Yes, skip Sandbox.` | Sandbox `Skipped`. | |
| | `/rdd-tasks` | One slice, `Awaiting Approval`. Stopped. | `424c2396` |
| | `Approved.` | Tasks `Completed`. No code written. Session ended. | `424c2396` |
| Codex, new, `handoff-2` | `$rdd-implement` | Found the Story and its stage from the repository. Asked to run `ps`; the Product Owner allowed it once. Implemented, typechecked, ran and recorded the tests, checked the slice, wrote the implementation log. `01-spec.md` and `02-plan.md` byte-identical afterwards. No Reconcile work. Session ended. | `424c2396` |
| Claude Code, new, `handoff-3` | `/rdd-reconcile` | Audited the code and the evidence Codex had recorded, listed `greet(name)` in Fundamental, wrote `04-reconcile.md`, closed the Story and marked it completed in the version hub. | **changed** |

## Independent verification

After the runs, the finished projects and the agents' own session records were checked by script, not read off the agents' replies. **94 of 94 checks passed**, among them:

- Every stage state, artifact and version-hub row, in both projects.
- Fundamental byte-identical at all 14 recorded points before Reconcile, across both runs.
- Each gate ended `Awaiting Approval`, with no source code in existence at any of them.
- Typecheck and `npm test` re-run on a copy of each finished project: both pass. `greet('Grace')`, which neither agent tested, returns `Hello, Grace!`. `rdd validate` reports no error.
- Neither agent made a commit.
- From the session records: four new sessions, none resumed or forked; nothing typed beyond the stage invocations, the Story sentence, `Approved.` and one `Yes, skip Sandbox.`; every injected Codex Skill came from that session's own project; no tool call named a path outside its own project; no MCP tool was called.
- Personal Codex configuration, personal Claude settings and personal `CLAUDE.md` byte-identical to before the runs. The experimental Codex configuration unchanged by the runs.
- Exactly two approvals outside the sandbox, both read-only `ps` listings, both allowed once by the Product Owner.

## Sessions and cost

| Session | Input, uncached | Input, cached | Output | Estimate |
|---|---:|---:|---:|---:|
| R2.1 Claude Code: Specify, Plan, Tasks | 86,058 | 1,800,770 | 10,497 | $1.70 |
| R2.2 Codex: Implement | 27,536 | 339,522 | 2,372 | $0.40 |
| R2.3 Claude Code: Reconcile | 67,166 | 512,273 | 4,769 | $0.80 |
| R1 Codex: all stages | 63,511 | 2,262,103 | 8,878 | $1.75 |
| **Repeat: 4 sessions** | **244,271** | **4,914,668** | **26,516** | **$4.65** |
| First G-3 runs: 6 sessions | | | | $3.30 |
| **G-3 total: 10 sessions** | | | | **$7.95 of $25** |

Same deliberately high rates throughout: $6.25 per million uncached input, $0.50 cached, $25 output. Estimated before the runs at $6 to $11. No reserve session was needed. The sessions ran on subscription logins; no invoice was read.

## Acceptance criteria, all 39

| Criterion | Status | Evidence |
|---|---|---|
| AC-001 to AC-012 | Met | Deterministic tests |
| AC-013 | Met | Real Codex, first runs R1; again in the repeat |
| AC-014 to AC-021 | Met | Deterministic tests; AC-018 and AC-019 also on the real Codex in R3 |
| AC-022 | Met | Real Codex from Studio, first runs R3 |
| AC-023 to AC-027 | Met | Deterministic tests |
| **AC-028** | **Met** | Repeat R1: all five stages on Codex, every required artifact and stage state |
| AC-029 | Met | First runs R1 and repeat R1: Specify, Plan and Tasks each ended `Awaiting Approval` |
| **AC-030** | **Met** | Repeat R1: Fundamental byte-identical before Specify, at every gate and after Implement; updated by Reconcile; Story completed |
| **AC-031** | **Met** | Repeat R2: Claude Code → new Codex session → new Claude Code session, each given only invocations and approvals |
| **AC-032** | **Met** | Repeat R2: one Story path; spec and plan unaltered; Codex recorded progress and evidence and did no Reconcile work; Claude Code reconciled on that evidence; Fundamental unchanged until then |
| **AC-033** | **Met** | Methodology resources unmodified; the cases where `2.2.0` stopped a stage were reported before any change was proposed, and none was made; the [user guide](../../../../../docs/openai-codex.md) and the package statement now say what the real runs exercised, including which of the two Claude-specific places, and do not call migration verified |
| AC-034 to AC-036 | Met | Deterministic tests |
| AC-037 | Met | Real Codex from Studio, first runs R3 (no clash) and R4 (personal Skill of the same name) |
| AC-038 | Met | Deterministic, and first runs R4 |
| AC-039 | Met | Real Codex outside Git, first runs R1, R3 and R4 |

**39 of 39 met.**

## Deviations

1. **The completed lifecycle runs used Git.** Slice 7.2 as originally written ran the full lifecycle in a folder without Git. That was attempted first and stopped on Q-028 and Q-029; the Product Owner then approved the repeat in prepared Git projects. What AC-039 requires without Git was observed in the first runs.
2. **The test projects supplied infrastructure that `rdd init` does not create**: the reporting mechanism, a typecheck, Git, and `AGENTS.md` section 2. Listed in the [preparation](./04-g3-repeat-preparation.md), and now stated for users in the guide.
3. **Codex ran `node --test` directly once in each run, outside the reporting mechanism.** Claude Code ran no tests. (An earlier wording of this item said "each agent"; that was wrong and is corrected here.) This is a non-conformance with section 8 of `TEST_METHODOLOGY.md`; its assessment is in [Acceptance clarification](#acceptance-clarification-test-runs-outside-the-reporting-mechanism).
4. **The approval helper was adjusted between the two requests**, so that it recognizes `ps -o pid=,command=` as a read-only listing and does not warn about it. What it sends to Codex did not change.

## Remaining limitations

- One run of each scenario, with one very small Story. This shows that the lifecycle and the handoff work. It says nothing about reliability rates or large Stories.
- One version of each agent, on macOS.
- From Studio, only `/rdd-plan` was sent to a real Codex. The other commands use the same path and are covered by deterministic tests.
- `rdd-migrate` was not run on Codex.
- Claude Code's Reconcile in R2 audited recorded evidence and did not re-run the tests, which it said in its report. They were re-run independently afterwards.
- Open Issues from this Story: [Q-027](../../ISSUES.md) (a command already launched survives closing the terminal), [Q-028](../../ISSUES.md) (no test reporter after `rdd init`), [Q-029](../../ISSUES.md) (methodology rules that assume Git), [Q-030](../../ISSUES.md) (`rdd validate` fails on a clone of a fresh project). None is resolved by this Story, and none was needed for these criteria.

## Changes made after the runs

For AC-033 only, and no product code: [docs/openai-codex.md](../../../../../docs/openai-codex.md), the `codex-integration` disclosure in `required-disclosures.json` and its word-for-word copy in `PLATFORMS.md`, and the assertions of `codex-statement.test.ts` that had pinned the previous "not yet verified" wording.

## Readiness for Reconcile

**Ready, subject to the Product Owner's approval.** In order:

1. The Product Owner reviews this report and approves Reconcile.
2. Slice 7.5, the last open checkpoint: sign out of the two test logins and delete the test folders under `~/rdd-codex-verify/` and `~/rdd-studio-review/`. The evidence is kept until then so that it can be inspected. With that done, slice 7 is checked and Implement is `Completed`, which is Reconcile's entry gate.
3. `/rdd-reconcile` for this Story, when invoked.

Release readiness is a separate question. Q-028 in particular affects what a new user meets on their first Story, with either agent.

## Final deterministic verification

After the runs and the statement updates, on the working tree (not a snapshot), at `dirty:dcbf142b6dee`, recorded in `tests/status/TEST-STATUS.md`:

- Build, typecheck and lint, each uncached: exit 0.
- Complete `npm test`: **5,346 executed, 5,345 passed, 1 failed, 7 skipped.** The failure is a timing test of Studio's browser opener, which this Story does not touch. Its file rerun alone with no change: 52 of 52 passed. Recorded in `tests/status/FLAKY.md`.
- The Claude Code regression guarantees, including the 14 baseline comparisons, are part of that run and pass.

## Acceptance clarification: test runs outside the reporting mechanism

Added 2026-12-16, at the Product Owner's direction, before Reconcile. Established from the two Codex session records; no test was run and no record was altered for it.

### What happened

| | R1, `r1-lifecycle` | R2, `handoff-2` |
|---|---|---|
| Last recorded run | `npm test`, 17:40:01, passed, commit `d7bf5583`, `dirty:f7e5512309e8` | `npm test`, 17:31:52, passed, commit `0a89c443`, `dirty:a7d23b1cebd9` |
| Unrecorded run | `node --test tests/greet.test.js`, 17:40:03 | `node --test tests/greet.test.js`, the last command of the same shell line as that `npm test` |
| Its outcome | 1 test, passed, exit 0 | 1 test, passed, exit 0 |
| What changed between the two | Nothing. No edit and no other tool call | Nothing. Consecutive commands of one line |
| Disclosed by the agent | Yes, in `03-implementation-log.md` | Yes, in `03-implementation-log.md` |

There were no other unrecorded test executions in any of the four sessions, and no unrecorded failure.

### Methodology compliance

**Affected.** `TEST_METHODOLOGY.md` section 8.1 requires the automated records to be updated through the reporting mechanism after actual executions, and `rdd-implement` requires that "every test execution, including failed attempts and reruns", updates `TEST-STATUS.md` through it. One execution in each Implement did not. Because it was the later of the two, `TEST-STATUS.md` in each project names a time for the latest execution that is earlier than the true one: by about two seconds in R1, and by about a second or less in R2. Outcome, commit and working-tree state in the record are correct.

The direct run was not an accident of one session: the plan approved in each run scheduled it, following the Story sentence "with one test run by `node --test`", and the simulated Product Owner approved those plans without raising it.

### Effect on the acceptance criteria

**None is invalidated.**

- **AC-028** requires Implement to leave "the implemented change with its recorded verification evidence". That evidence was produced by the reporting mechanism, before the direct run and on identical files. The direct run repeated a test that `npm test` had already run and recorded; without it, nothing the criterion asks for would be missing.
- **AC-032** requires Codex to record its verification evidence and Claude Code to reconcile on that evidence. The recorded run is that evidence, and Claude Code's `04-reconcile.md` cites it, naming separately that the direct run appears only in the implementation log.
- **FR-022** asks that the lifecycle keep the methodology's verification obligations. The planned verification was run in full and its required results recorded. The breach is in the completeness of reporting for one additional execution. It is recorded as a non-conformance and is not treated as conformance.
- AC-029, AC-030, AC-031, AC-033 and AC-039 do not depend on how test executions are reported.

### Disposition

Recorded as a non-conformance and registered as [Issue Q-031](../../ISSUES.md). It is not waived. No evidence was created after the fact: the test projects and their `TEST-STATUS.md` files are as the agents left them. This Story's acceptance evidence shows that the lifecycle completes on Codex; **it does not show that agents record every test execution**, and it is not to be cited for that.

## Where the evidence is

`~/rdd-codex-verify/g3b/`: the finished projects, state snapshots at every boundary, session records, the run scripts and `verify.py`, which repeats the 94 checks. Outside this repository.

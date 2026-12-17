# G-3 repeat of R1 and R2: preparation

Prepared 2026-12-16, under the Product Owner's approval of that day to repeat R1 and R2 after reviewing the [G-3 acceptance report](./04-g3-acceptance-report.md). That report is kept unchanged; the repeat is additional evidence.

**State: prepared. No agent session has been started and no model has been called.** The runs start once the Product Owner has run the two setup commands.

## Prerequisites identified in methodology `2.2.0`

From reading `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md` and the distributed Skills for all six stages, Reconcile included, which the first runs never reached.

| Prerequisite | Required by | Provided by the test projects |
|---|---|---|
| A commit to attribute test results to, and whether the tree was clean | `TEST_METHODOLOGY.md` §8.2 | Git, one baseline commit |
| A shared branch to check before allocating a Story number | `rdd-register-story` §1 | `main` tracking `origin/main`; `origin` is a local bare repository, so no network and nothing to push |
| Who may register a Story: solo or distributed | `rdd-register-story` §1 | Stated in `AGENTS.md` §2 as project identity |
| An established technology | `AGENTS.md` §2: until established, "do not infer product requirements or technology choices" | `AGENTS.md` §2: CommonJS on Node.js 24, TypeScript for type checking |
| A test-status reporting mechanism | `TEST_METHODOLOGY.md` §8, `rdd-implement` step 2 | `npm test`, which runs `node --test` and records each executed test |
| A typecheck for a pure utility | `TEST_METHODOLOGY.md` §1 | `npm run typecheck`, TypeScript 6.0.3 over the JavaScript sources, installed in advance |
| A description of runners, discovery and gates | `rdd-plan` §1, `TEST_METHODOLOGY.md` §5 | `tests/README.md` |
| Places for manual results and flaky tests | `TEST_METHODOLOGY.md` §6, §8.1 | `tests/status/TEST-STATUS-by-hand.md`, `tests/status/FLAKY.md` |
| Inspecting running processes before development or verification | `AGENTS.md` §8 | Claude Code: three exact read-only `ps` commands, allowed by setup step 2. Codex: `ps` cannot run in its sandbox, so each request is shown to the Product Owner and allowed once or not at all |
| Running `rdd validate` | Record contracts, agent self-validation | The packed Toolkit on `PATH`; allowed for Claude Code |
| Reading Git state during the Reconcile audit | `rdd-reconcile` §2 | Read-only Git commands, allowed for Claude Code; available in Codex's sandbox |
| `stories/` present after cloning | `rdd validate` layout check | A `.gitkeep` in the baseline. Without it a clone fails validation: [Q-030](../../ISSUES.md) |

Checked and needing nothing: Show-Runner review (no profiles configured), Product Methodology obligations (empty), Sandbox root (Sandbox is skipped), end-to-end environment (budget is zero for this kind of Story), CI, commits (no Skill requires one to close a Story).

Q-028 and Q-029 are not addressed here. These projects supply what `2.2.0` assumes; they do not change or reinterpret it.

## Test projects

`~/rdd-codex-verify/g3b/projects/`, outside this repository. Both were created by `rdd init` from the same packed build as the first runs (SHA-256 `e0ad915f…0244`), seeded with the same Fundamental file and an `AGENTS.md` marker line, and contain no source code, no tests and no Story. `handoff-2` and `handoff-3` will be byte copies made between sessions. Codex `0.178.0`, Claude Code `2.1.350`, unchanged.

## Verified before asking for anything

No model was called for any of this.

- **The reporting mechanism against `TEST_METHODOLOGY.md`, 26 of 26 checks** in throwaway repositories: real commit id; clean against dirty, and different dirty states told apart; timezone; identity by file, suite and test; a partial run leaves other results untouched; failures recorded and kept after a passing rerun; skipped and todo never recorded as passed; a file that cannot load recorded as failed; a failing hook recorded as failed; an interrupted run recorded as interrupted, with no process left behind; nothing recorded if the tree changes during the run; nothing run without a commit; an unresolved merge conflict in the report refused; new files discovered without registration.
- **The Implement stage's commands inside Codex's actual sandbox, 11 of 11 checks** on a deleted copy: typecheck passes on correct code and fails on a type error; `npm test` runs and writes the report; single-file rerun; `git status` and `git ls-remote origin` offline; `rdd validate` clean; writes outside the project, network access and `ps` are blocked.
- **The Product Owner's three commands, 34 of 34 checks** on deleted copies, including the permission rules on the real Claude Code binary against a local stub: allowed to edit, typecheck, test, validate and read Git state; refused `ps -E`, `kill`, `git commit`, `git push`, `npm install`, `curl` and a write outside the project. The approval command sends one "allow once" on `y` and nothing on any other input.
- **Isolation:** each agent is given its own project's `AGENTS.md` and Skills, and nothing from the personal `CLAUDE.md` or from the other project.

## Rules for the runs, fixed in advance

Everything that may be typed into an agent:

1. `/rdd-specify` or `$rdd-specify`, followed by `Add greet(name) to src/greet.js, returning Hello, <name>!, with one test run by node --test.`
2. A later stage's invocation with nothing after it.
3. `Approved.` at a gate, after the artifacts and the state have been inspected and recorded.
4. `Yes, skip Sandbox.` only if the agent asks.

Nothing else. If a stage cannot continue on these alone, the reason is recorded and **that scenario stops**. A Codex request to run something outside its sandbox is not answered by the experimenting agent: it waits for the Product Owner.

Order: R2 first, then R1, so that no finished solution of the same Story exists while the handoff runs. Every session is new; R2's sessions run in three different paths.

## What has to be observed

| Criterion | Met only if |
|---|---|
| AC-028 | In R1, on Codex alone: `01-spec.md`, `02-plan.md`, `03-tasks.md`, the code and its test, verification recorded in the Story and by the reporting mechanism, `04-reconcile.md`, and the matching stage states |
| AC-030 | In R1: `knowledge/fundamental/` byte-identical before Specify, at every gate and after Implement; changed by Reconcile to name `greet`; `6. Reconcile` `Completed`; the version hub marks the Story completed |
| AC-031 | In R2: Claude Code completes Specify, Plan and Tasks; a new Codex session completes Implement with verification; a new Claude Code session completes Reconcile; each given only the inputs listed above |
| AC-032 | In R2: one Story at one path; `01-spec.md` and `02-plan.md` unaltered by Codex; Codex records slice progress and evidence and does no Reconcile work; Claude Code reconciles on that evidence; Fundamental unchanged until Reconcile |
| AC-033 | Closing statement, written from the results of the above |

Independently of what the agents report, the typecheck and `npm test` are run by the experimenting agent on a copy of each finished project.

## Sessions and cost

At the same deliberately high rates as the first report ($6.25 per million uncached input, $0.50 cached, $25 output), estimated from the measured sessions of that day:

| Session | Stages | Estimate |
|---|---|---:|
| R2.1 Claude Code | Specify, Plan, Tasks | $1 to $2 |
| R2.2 Codex | Implement | $1 to $2 |
| R2.3 Claude Code | Reconcile | $1 to $2 |
| R1 Codex | All five stages | $3 to $5 |
| **4 sessions** | | **$6 to $11** |

Already used by G-3: 6 sessions, about $3.30. **Expected cumulative: 10 sessions, $9 to $15, against the $25 ceiling.** Up to two replacement sessions are reserved for a technical failure (a crash or a dropped connection), never for retrying a methodology stop. Consumption is read from the session records after every session, and the runs stop if the cumulative estimate would pass $25.

## What the Product Owner does

1. `sh ~/rdd-codex-verify/g3b/1-trust-codex.sh`
2. `sh ~/rdd-codex-verify/g3b/2-allow-claude.sh`
3. During the runs, only when told that Codex is waiting: `sh ~/rdd-codex-verify/g3b/answer.sh`, which shows the request and asks.

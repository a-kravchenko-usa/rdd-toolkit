# 006-agent-context-usage-indicator — Planning evidence

Measured on 2026-12-17 for [02-plan.md](./02-plan.md), with the method of [01a-research.md](./01a-research.md#method): the real Claude Code 2.1.352 against a fake local model server, throwaway settings, no AI request.

## 1. Events carry what is needed to match them

| Fact | Evidence |
|---|---|
| The status report, `Stop`, `StopFailure` and `Interrupt` all carry `session_id` and the same `prompt_id` for one turn | Every turn of seven runs |
| A failed turn (HTTP 400 from the model) fires `StopFailure`, then a report | One run |
| The report follows the turn's end by 0.29 to 0.34 s | Every completed turn observed |
| The reports at launch, after `/clear` and after `/resume` carry no `prompt_id` | Three runs |
| A compaction's empty report carries the `prompt_id` of the turn or command that compacted | Two runs |
| `SessionStart` announces **every** session change about 0.3 s before that session's first report: `/clear` (new id) and `/resume` back to the earlier id | One run |
| At launch, `SessionStart` and the first report arrive within 20 ms, in either order | Three runs |
| Rapid turns, sent while the previous one was running or just after it: each had its own id, end and report | One run of four turns |

## 2. Delivery through a private local socket

Command: `cat <key file> - | nc -U -w 2 <socket>`, all output discarded, exit status always 0.

| Case | Result |
|---|---|
| Normal, small input | 7 ms median, 10 ms maximum, no output |
| Normal, 800 KB input | 8 ms median, no output |
| Studio's socket gone | 5 ms, exit 0, no output |
| Studio never answers | 2.0 s (bounded), exit 0, no output |
| Same three cases under the real Claude, turn events sent in the background (`async`) | All turns completed; no hook, status line or error text appeared |

With ordinary (not background) hooks Claude shows "running Stop hooks" and waits for them. The Plan therefore requires background hooks.

## 3. Where Claude reads a status line from

A project whose own settings held none was opened in two places. The only status line was in `.claude/settings.local.json` of a repository's main checkout.

| Opened folder | Claude ran that status line |
|---|---|
| A subfolder of that checkout | **Yes** |
| A linked Git worktree beside it | **Yes** |

Anthropic documents both. The first is found by looking in the parent folders. The second cannot be found without recognizing a Git worktree (decision P-1 in the Plan).

## 4. Matching rules tried against every order

A throwaway model of the rules in the Plan ran on artificial arrival orders, at three or four speeds each. This is design evidence, not a test of product code; VC-04 repeats it on the real implementation.

**First version, and what was wrong with it.** The rules first presented held for a change from session A to session B. They had not been tried on a **return** to A. Tried on it, at the Product Owner's request, they showed an old figure of A in 112 of 576 runs, because a delayed report of an old turn looked like a new one.

**Current version,** with the session clock:

| Orders | Runs | Wrong session or turn |
|---|---|---|
| Two turns in one session, every order | 15,120 | 0 |
| Change of session with two old turns, every order | 15,120 | 0 |
| Return to a session; an old turn end and its report late, the return's own first report on time | 8,192 | 0 |
| The same, with a third old message late and the return's own first report up to three places late | 24,576 | 98 showed an old figure of the same session briefly; none still did at the end |

Deliberately broken versions (no clock, no starting point, no self-correction, a report allowed to switch the session) were all detected.

In some of these artificial orders an update is skipped and the bar waits for the next turn. That is the intended direction.

**Assumption:** the session events themselves arrive in their true order.

### The session clock

`cost.total_duration_ms` is documented as the session's running time, which "accumulates across resumes". Observed on one Claude process:

| Moment | Session | Clock (ms) |
|---|---|---|
| Last report before `/clear` | A | 869 |
| First report after `/clear` | B | 308 |
| Last report in B | B | 6,425 |
| First report after `/resume` to A | A | 5,936 |
| Next turn in A | A | 9,597 |

It also continued when a conversation was resumed in a new process (5,418, then 17,899).

## 5. Not established here

- Anything with a real model: the correctness of Claude's counts, and behavior on a real account.
- Turn events while subagents or background work are running.
- Turn ids when a prompt is a Skill command such as `/rdd-plan`. An attempt with an unknown command started no turn and proves nothing.
- Other versions of Claude Code, and other platforms.

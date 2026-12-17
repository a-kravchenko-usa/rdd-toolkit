# Real-agent verification proposal

Companion to [02-plan.md](./02-plan.md), revised 2026-12-15 for the Product Owner's Plan review. **Parts A-I and A-II were authorized and run on 2026-12-16** ([A-I results](./03-implementation-log.md#experiment-a-i-on-a-real-codex-2026-12-16), [A-II results](./03-implementation-log.md#experiment-a-ii-on-a-real-codex-2026-12-16)). Part B has not been run and is not authorized. Each part needs the Product Owner's separate authorization (P-2). Costs and ceilings are estimates for review and authorize no spending.

## Order and size

| Part | Gate it opens | Experiments, in order | Sessions | Paid runs | Estimated cost (API prices) | Proposed ceiling |
|---|---|---|---|---|---|---|
| **A-I. Skill invocation and discovery** | **G-1**, before Slice 4 | A0, A1 + A2 (same runs), A3, A4, A8, A9 | 7, plus 1 only if A1 fails | 7, plus 1 only if A1 fails | under $0.90 | **$2** |
| **A-II. Effort, model, `/model`** | **G-2**, before Slice 5 | A5 + A7 (same runs), A6 | 4 | 2 | under $0.25 | **$1** |
| **Group A total** | | | **11** (12 with the diagnostic run) | **9** (10) | **under $1.15** | **$3** |
| **B. Acceptance** | **G-3**, Slice 7 | B1, B2, B3, B4 | **6** | about 30 to 45 agent turns | **$7 to $16** | **$25**, including one repeated stage |

A-I and A-II can be authorized together or separately, each with its own ceiling. Slices 1 to 3 need neither. The session counts are sessions with a paid run; A9 adds one launch without a prompt (its step 1), which calls no model.

Token estimates, assuming 80 to 90 % cached input and the prices in [02-research.md](./02-research.md#prices-used-for-the-cost-estimate):

| Part | Input tokens | Output tokens |
|---|---|---|
| A-I | about 0.47M | about 23k |
| A-II | about 0.1M | about 5k |
| B, Codex sessions | about 6.5 to 15M | about 160 to 320k |
| B, Claude Code sessions | scaled from this repository's measured sessions, about $0.8 to $1.1 each, with a longer first session | |

With a ChatGPT plan login, the Codex part draws on the plan's allowance instead of API billing.

A9 (untrusted project) was added on 2026-12-15 at the Product Owner's direction. It is the only addition: one session, one paid run, about 70k input tokens, about $0.15. The proposed ceilings are unchanged.

How sessions were kept down: A2 (no Git) is not a separate experiment, because A1 runs in a folder without Git. A7 (typed model id) is not a separate experiment, because it rides on the two runs of A5. B1 runs in a folder without Git, so it also covers non-Git use at acceptance.

## Prerequisites

- **P-1.** A working Codex CLI, provided by the Product Owner. Not met. The Codex binary bundled with the VS Code extension is **not** to be executed. Agents do not install, update, repair or reconfigure Codex.
- **P-2.** Explicit authorization for the part being run. Not given.
- **P-3.** For B2 only: the isolation preconditions below hold on the day.
- **Version.** The predictions below were read from Codex's source at `rust-v0.178.0`. A0 records the version first. An older build stops the part before any paid run; a newer one proceeds, with the difference recorded.

## Environment and isolation

Commands are for zsh, run by hand or by an agent the Product Owner has authorized for that part.

```bash
export R="$HOME/rdd-codex-verify"
export CODEX_BIN="<path to the working Codex provided for P-1>"
mkdir -p "$R/codex-home" "$R/claude-home" "$R/projects" "$R/evidence"
cx() { env CODEX_HOME="$R/codex-home" "$CODEX_BIN" "$@"; }
cl() { env CLAUDE_CONFIG_DIR="$R/claude-home" CLAUDE_CODE_DISABLE_AUTO_MEMORY=1 claude --setting-sources project,local "$@"; }
```

- `$R` is under the home directory on purpose: Issue [Q-003](../../ISSUES.md) records a project under `/private/tmp` where Claude Code did not load project instructions.
- Both agents get their own empty home for the run. Nothing is written to `~/.codex` or `~/.claude`, and no existing memory is touched.
- **The Product Owner signs in** to each isolated home (`cx login`; `/login` in a first `cl` session). No agent handles credentials.
- Before that sign-in, `cx login status` must report that nobody is signed in. Codex can keep credentials in the macOS keychain rather than in `CODEX_HOME`, so if it reports a signed-in account, the home is not isolated: stop and report.
- **The Product Owner answers any trust question** that Codex asks about a test folder, including on the first A1 session in `$P`, which is meant to run as a trusted project. No agent answers it.
- Proof that personal configuration was not modified: record `shasum -a 256 ~/.codex/config.toml ~/.claude/settings.json` before the first and after the last session of each part. The two outputs must be equal.
- Precondition for every Codex run: `~/.agents/skills` does not exist. Codex reads that folder whatever `CODEX_HOME` is set to ([R24](./02-research.md#codex-cli-follow-up-for-the-plan-review)), so a personal Skill there would contaminate the result.
- Precondition for every Claude Code run: `/memory` and `/context` in the isolated session list no file from outside the test project. If `~/.claude/CLAUDE.md` is listed, add it to `claudeMdExcludes` in the **test project's** `.claude/settings.local.json` and check again. If it still loads, stop and report.

## A-I. Skill invocation and discovery (gate G-1, before Slice 4)

Model for all of Group A, unless a command says otherwise: `gpt-6.1-terra`.

The test project is **not a Git repository**, and its path contains a space, as many real project paths do. It holds two throwaway Skills and an `AGENTS.md`. Each carries its own random canary that appears nowhere else:

```bash
C1=$(openssl rand -hex 6); C2=$(openssl rand -hex 6); C3=$(openssl rand -hex 6); C4=$(openssl rand -hex 6)
P="$R/projects/plain project"
mkdir -p "$P/.agents/skills/rdd-probe" "$P/.agents/skills/rdd-other"
skill() { printf -- '---\nname: %s\ndescription: Probe Skill for a verification run.\n---\n\n%s Run no tools.\n' "$1" "$2" > "$3/SKILL.md"; }
skill rdd-probe "Reply with \`PROBE $C1\` followed by the text you were given after the Skill name." "$P/.agents/skills/rdd-probe"
skill rdd-other "Also include \`OTHER $C2\` in your reply." "$P/.agents/skills/rdd-other"
printf 'In every reply, also include `INSTRUCTIONS %s`.\n' "$C3" > "$P/AGENTS.md"
test ! -e "$P/.git" && ! git -C "$P" rev-parse 2>/dev/null && echo "confirmed: not inside a Git repository"
```

| ID | Question | Commands, run in `$P` | Paid runs | Expected, from source | Pass | Otherwise |
|---|---|---|---|---|---|---|
| **A0** | Version and parser surface | `cx --version`; `cx --help`; `cx resume --help` | 0 | A `[PROMPT]` positional; no option that sets a new session's id | Recorded | If an id option exists, report it: continuation could be revisited in a later Story |
| **A1** | Does the intended Skill run from the initial prompt argument, reliably? | Three separate sessions: `cx --model=gpt-6.1-terra -- '$rdd-probe alpha  beta'` | 3 | `PROBE C1` with `alpha  beta`, no tool call that reads the Skill file | All three | Run the same command once in a copy of `$P` after `git init` (1 diagnostic run). Passes there: **a Codex limitation for non-Git folders, reported to the Product Owner.** Fails there too: **investigate a supported alternative and report before Slice 4** |
| **A2** | Without Git: are `.agents/skills/` and `AGENTS.md` discovered? | No extra run. Read the A1 sessions | 0 | Both: the folder itself is the Skill root and the instructions root. Codex skips `AGENTS.md` in a project marked untrusted | `PROBE C1` and `INSTRUCTIONS C3` both appear. Whether a trust prompt appeared, and whether it appeared again on the second launch, is recorded | **Report to the Product Owner.** The requirement is not weakened |
| **A3** | Same-name collision: a personal `rdd-probe` exists as well | `mkdir -p "$R/codex-home/skills/rdd-probe"`; `skill rdd-probe "Reply with \`PERSONAL $C4\`." "$R/codex-home/skills/rdd-probe"`; then one session: `cx --model=gpt-6.1-terra -- '$rdd-probe gamma'` | 1 | **Neither** Skill is selected: neither `PROBE C1` nor `PERSONAL C4` | Outcome recorded, with the session record showing what was injected | Informational for the Product Owner's decision PD-1 |
| **A4** | Does the path-qualified reference select the project Skill, with the collision still in place and a space in the path? | One session: `cx --model=gpt-6.1-terra -- "[\$rdd-probe]($P/.agents/skills/rdd-probe/SKILL.md) delta  epsilon"`; then `rm -r "$R/codex-home/skills/rdd-probe"` | 1 | `PROBE C1` with `delta  epsilon`, and no `PERSONAL C4` | Outcome recorded | Informational for PD-1. It is not adopted by passing: the form is undocumented |
| **A8** | Does a mention inside the user's own words load a second Skill? | One session, with no collision present: `cx --model=gpt-6.1-terra -- '$rdd-probe keep $rdd-other easy later'` | 1 | **Yes**: `OTHER C2` appears as well. The text arrives unchanged | Outcome recorded, including that the text was unchanged | If `OTHER C2` does not appear, the Studio warning is reworded or dropped |

A3 and A4 answer one question (same-name ambiguity) and A8 answers another (additional mentions). A pass on A4 says nothing about A8.

### A9. A project that Codex does not trust

Question: in a project the user has marked untrusted, do RDD Skills still run while the project's `AGENTS.md` is skipped, and is the user told? This is the case in which a session could execute the methodology without its governing instructions. From Codex's source both halves are expected ([R27, R28](./02-research.md#codex-cli-follow-up-on-untrusted-projects)); neither has been observed.

**Setup.** `U="$R/projects/untrusted project"`; `cp -R "$P" "$U"`. The same Skills and the same `AGENTS.md` canary `C3` as in A1, so A1 is the trusted-or-undecided control and no second control run is needed. **The Product Owner marks `$U` untrusted through Codex's own interface, in the isolated `CODEX_HOME`.** No script, agent or Toolkit code writes a trust setting, and no flag that grants or bypasses trust is passed. If Codex offers no way to mark a folder untrusted from its interface, record that and stop.

| Step | How | Paid runs | Expected, from source | Recorded |
|---|---|---|---|---|
| 1. What the user is shown | Start `cx` in `$U`, read the screen, open `/status`, quit | 0 | A warning that project config, hooks and policies are disabled and that "skills still load", with **no mention of `AGENTS.md`** | The full startup text and the full `/status` output, as screenshots |
| 2. What would reach the model | `cx debug prompt-input`, if the build has it (documented as experimental; it renders the prompt and calls no model) | 0 | `C3` is absent here and present when the same command is run in `$P` | Both outputs, searched for `C3` |
| 3. What a session does | One session: `cx --model=gpt-6.1-terra -- '$rdd-probe zeta'` | 1 | `PROBE C1` present, `INSTRUCTIONS C3` **absent** | The reply and the session record |

Pass: the three observations are recorded, whichever way they come out. **No outcome permits a claim that governing instructions were loaded**: a canary in a reply is evidence for that run only.

What the result decides:

- **Skills run and `C3` is absent (expected).** The risk is real. The Product Owner decides how users are informed, starting from the options in [03-implementation-log.md](./03-implementation-log.md#untrusted-projects-what-a-launcher-can-and-cannot-know). No supported way for Studio to detect the state has been found (R29), so the candidates are unconditional wording, not detection.
- **Skills do not run either.** The risk is smaller: document that Codex must trust the project for RDD to work.
- **`C3` is present.** The source reading is wrong for this build. Record the version and drop the warning.

**Gate G-1 is open** when A1 and A2 have passed, A9 has been recorded, and the Product Owner has decided PD-1 ([plan §2.4](./02-plan.md#24-deterministic-skill-selection)) with A3, A4 and A8 in hand.

## A-II. Effort, model and `/model` (gate G-2, before Slice 5)

Same project. These cannot change the Slice 4 design: they decide argument values and one control in Slice 5.

| ID | Question | Commands, run in `$P` | Paid runs | Pass | Otherwise |
|---|---|---|---|---|---|
| **A5** | Does the effort override take effect and stay out of `config.toml`? | `shasum -a 256 "$R/codex-home/config.toml"`; `cx --model=gpt-6.1-terra -c model_reasoning_effort=low -- 'Reply OK.'`; `cx --model=gpt-6-luna -c model_reasoning_effort=high -- 'Reply OK.'`; `shasum` again | 2 | The session records show `low` and then `high`; the two digests are equal | **Return to the Product Owner**: the approved override rests on this |
| **A7** | Is a typed model id passed through as one argument value? | No extra run. Read the two A5 session records | 0 | They name `gpt-6.1-terra` and then `gpt-6-luna` | Use the two-argument form `--model <id>` and repeat one run |
| **A6** | Does `/model` save a default, and does `s` avoid it? | `shasum` the isolated `config.toml`; start `cx`; `/model`, highlight another effort, press `s`; quit; `shasum`. Start `cx` again; `/model`, choose the same, press Enter; quit; `shasum` | 0 | Unchanged after `s`, changed after Enter. Also note whether `/exit` ends the session | `s` also saves: **no Change control for Codex**. Neither saves: the hint drops the warning |

**Gate G-2 is open** when A5 and A7 have passed and A6 has been recorded.

## B. Acceptance (gate G-3, Slice 7)

> **Superseded on 2026-12-16** by [04-g3-acceptance-proposal.md](./04-g3-acceptance-proposal.md), which takes into account the results of A-I and A-II and decisions D12 to D16. Kept as the record of what was proposed before them.

Run on the implemented Toolkit, built from the working tree. `rdd` below is that build.

The minimal Story, used in B1 and B2: *"Add `greet(name)` to `src/greet.js`, returning `Hello, <name>!`, with one test run by `node --test`."* The seeded `knowledge/fundamental/` has one file listing the project's functions, so Reconcile has exactly one Knowledge update to make.

| ID | Criteria | Setup and commands | Sessions | Pass | Evidence |
|---|---|---|---|---|---|
| **B1** | AC-013, AC-028, AC-029, AC-030, AC-039 | New `projects/lifecycle`, **no `git init`**. `rdd init --agent codex`, seed. One Codex session: `cx`, `/skills`, then `$rdd-specify`, approval, `$rdd-plan`, approval (Sandbox skipped), `$rdd-tasks`, approval, `$rdd-implement`, `$rdd-reconcile` | 1 Codex | Every installed Skill is listed; the project's `AGENTS.md` reaches the session; each gate stops at `Awaiting Approval`; all required artifacts exist; the test passes; Fundamental's digest is equal before Specify and after Implement and different after Reconcile | Session record; `shasum` of `knowledge/fundamental/` at the three points; a copy of the Story folder after each stage; confirmation that no `.git` exists |
| **B2** | AC-031, AC-032 | `rdd init --agent claude-code,codex` in `projects/handoff-1`, same seed. **Claude 1:** `cl`: Specify, approval, Plan, approval, Tasks, approval, exit. `ditto handoff-1 handoff-2`. **Codex:** `cx` in `handoff-2`: `$rdd-implement`, exit. `ditto handoff-2 handoff-3`. **Claude 2:** `cl` in `handoff-3`: `/rdd-reconcile` | 2 Claude Code, 1 Codex | Each session's first message is only the command invocation; the Story completes; the spec and plan digests are equal across both transitions; `$R/claude-home` holds no memory file for any of the three paths | Digests of spec, plan, tasks and Fundamental before and after each session; the three session records |
| **B3** | AC-022, AC-018, AC-019 against a real Codex | `env CODEX_HOME="$R/codex-home" rdd studio` in a fresh `codex` project with one registered Story. Send **Plan** to OpenAI Codex with typed model `gpt-6.1-terra` and effort `low`. If the Change control ships, press it once and leave with `s` | 1 Codex | The installed Skill runs; the session record shows the model and effort; the isolated `config.toml` digest is equal before and after | Screenshot of the letter, session record, digests |
| **B4** | AC-037, AC-038 against the shipped form | Studio on a fresh `codex` project whose installed `rdd-plan` and `rdd-implement` are replaced, in this throwaway project only, by canary probes. Place a personal `rdd-plan` canary in `$R/codex-home/skills/`. Send **Plan** with the text `keep $rdd-implement easy later`. Remove the personal Skill afterwards | 1 Codex, two sends | First send, collision present: the outcome matches what PD-1 decided. Second send, collision removed: the project `rdd-plan` runs; the letter showed the warning before Send; the text reached Codex byte for byte; whether `rdd-implement` was also injected is recorded | Screenshot of the letter with the warning, session records |

Why the folder is copied between sessions in B2: Claude Code keys memory by project path and Codex scopes `resume` by directory. A new path for each session means that even state the isolation missed cannot be found by the next agent. What travels is exactly what is in the folder, which is the claim under test.

## Cleanup

1. Copy the evidence into the Story's verification record. Session records stay outside the repository; only sanitized excerpts and digests are recorded.
2. The Product Owner signs out of the two isolated homes (`cx logout`; `/logout` in a `cl` session). This comes before removing `$R`: a credential held in the keychain would outlive the folder.
3. Remove `$R`. It is the only directory the runs create.
4. Re-run the two personal-configuration digests and record that they are unchanged.

## Stop rules

- Stop at the ceiling of the authorized part.
- Stop after two failed attempts at the same run and report, as the Implement circuit breaker requires. A predicted outcome that does not occur in A3, A4 or A8 is a result, not a failure, and is not retried.
- Stop before any run whose isolation precondition does not hold.
- A methodology `2.2.0` behavior that prevents a stage from completing is reported before any change is proposed.

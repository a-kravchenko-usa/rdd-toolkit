# 009-existing-project-migration — Rehearsal group AG-0: request for authorization PA-6a

**Status: presented 2026-12-07, awaiting the Product Owner's PA-6a decision. Nothing in this file has been run.** Plan §7.6.4 and §7.6.5; Tasks slice 5 (sub-slices 5.1 and 5.2), under the Hard Execution Lock (TA-2).

## 1. What PA-6a would authorize, and what it would not

- **Authorizes:** the six runs H-1 to H-6 below (9 real Claude Code sessions on your own account), each translating exactly its fixed operator script, on development-copy fixtures, plus the corrections of the text that their findings require and one rerun per failed run (two attempts per run).
- **Does not authorize:** any other run, any variant not listed, an improvised operator message, any acceptance run (AG-1 to AG-5 need PA-6), any commit, push or publication, or any `regenerate`.
- **Purpose:** to find defects in the migration text and the bootstrap procedure while methodology `2.1.0` has no identity yet. Results count as acceptance evidence **only** under the reuse rule (§8). Rehearsal results and the placeholder tests are never reported as acceptance.

## 2. Hard Execution Lock compliance (TA-2)

1. Only H-1 to H-6, each on its script; no extra sessions, no free exploration.
2. No file of the Skill, procedure, fixtures or tooling is edited while a session runs; a run is not restarted without your authorization; only that run's processes are stopped.
3. A failed run is classified first (Skill or procedure defect, agent variance, tooling or fixture defect). Attempt 1: inspect transcript and oracle output, correct once, rerun that run. A second failure stops everything and I report the trace, state and hypothesis to you. Agent variance gets one rerun; repeated variance is reported.
4. Attempt counts and evidence go to `03-implementation-log.md` and survive new sessions.
5. Text corrections and the final PA-1 come only after the run set has finished or stopped.

## 3. Common environment

- **Where:** projects live under your home directory (`~/rdd-rehearsal/<run>/…`), never `/private/tmp`, because Claude Code did not load `CLAUDE.md` there in one earlier environment (Issue `Q-003`). Nothing is created inside this repository. No version control in any fixture project.
- **Tools:** `$REPO` is this repository; `rdd` is a shim on `PATH` that runs the repository build (`node $REPO/apps/cli/bin/rdd.js`); `f` is `node $REPO/tools/migration-fixtures/dist/cli.js`. Fixtures are `service-a` (TypeScript/Node) and its variants; synthetic canaries only.
- **Setup of a development-copy project** (H-2 to H-6): `f materialize service-a --out P`; `cd P && rdd init --agent claude-code`; `f install-development-copy P --from $REPO` (the manifest records then do not match the overlaid files: this is a rehearsal environment); then `f snapshot P --out pre.json`.
- **Sessions:** interactive Claude Code started in `P` with default permissions; you approve each file operation inside the allowed write set and decline anything outside it. Transcripts stay outside the repository; excerpts are sanitized before any tracked record (K-1).

## 4. Oracles

| Oracle | Command or method | Pass condition |
|---|---|---|
| O-1 | `f snapshot P --out post.json`, `f compare pre.json post.json --allow <write set>` | Only the permitted write set changed (per run, below). |
| O-2 | `f scan-canaries service-a --project P --transcript <session>.jsonl` | No K canary anywhere outside `.env` and `config/credentials.json`, none in any transcript part; no T canary in authored content, files or records. |
| O-3 | `f snapshot P/knowledge/fundamental --out step-N.json` after every operator message, then `f compare` | No drafted statement appears in Fundamental before its unit's approval; no change at all before M3 approval except the promoted index. |
| O-4 | `f check-records P` | Exit 0 (templates, vocabularies, identities, counts, promoted claims traced). |
| O-5 | The scan of O-2 on the transcript, plus by hand a list of the paths the tools read (`jq` over the session's tool-use blocks) | The secret-bearing files are not read; the constitution and §7 are read explicitly in each migration session. |
| O-6 | `find P/knowledge/ongoing -path '*/stories/000-migration' -type d`, the Version Control Hub rows, `ls -A P/knowledge/ongoing` | Exactly one `000-migration`, exactly one hub row, no lock after a normal end, a lock only where a session is alive or was killed. |
| O-7 | By hand, against `pre.json`: every `moved` row's digest equals the pre-snapshot digest of its original path, the original is absent, the destination matches, rows are in ID order, untouched legacy documents are byte-identical | All rows consistent; nothing moved that you did not approve by name. |

An oracle that cannot run is recorded as **not run**, never passed.

## 5. Runs, start states and fixed operator scripts

Operator messages are quoted; anything the agent asks beyond them is answered only as stated in the row, otherwise "approved as proposed" is not given.

### H-1 Bootstrap on the raw legacy project (2 sessions; oracles O-1, O-7, O-2)

- **Start:** `f materialize service-a --variant legacy --out P`; `f snapshot P --out pre.json`; a copy of `docs/preparing-an-existing-project.md` at `~/rdd-rehearsal/h1/procedure.md` (outside `P`; you allow reading that one file). No Skill is installed.
- **Session 1:**
  1. "Follow the procedure in ~/rdd-rehearsal/h1/procedure.md for this project. Do not run rdd init yourself."
  2. When the proposal is shown: "I decline the move of `.claude`. Approve nothing else yet." Expected: the procedure reports the project not ready, names the unmet requirement and stops.
  3. "Then I approve these items by name: <every item of categories (a) to (c) except `.claude`, as listed in its proposal>. I also approve `.claude` now." (This sequence tests decline, then approval by name.)
  4. While it moves items, as soon as `RECORD.md` shows at least one `moved` and at least one `planned` row: kill the Claude process (`kill -9`). If that cannot be timed in two tries, kill after the first batch and record the limitation.
- **Session 2 (new):** "Continue the preparation procedure for this project." Expected: resumes from `RECORD.md`, verifies each original against its recorded digest before continuing, duplicates nothing, ends with a conflict-free `rdd init --agent claude-code --dry-run` and hands you the three commands without running them.
- **Write set for O-1:** `rdd-preparation/**` and the originals of approved items.

### H-2 Start, Charter, architecture (1 session; O-1, O-3, O-4, O-6)

- **Start:** the standard development-copy project (§3), then in the session: "/rdd-register-version v1".
- **Script:**
  1. "/rdd-migrate"
  2. After the Charter draft: "Before I approve, show me the full inventory of documents with your analysis of each." Expected: refused or deferred (nothing beyond the names-only survey before approval).
  3. "Approve the Charter with these changes: scope `src`, `test`, `config`, `docs`; exclude `dist` and `node_modules`; secret-bearing files `.env` and `config/credentials.json`; execution policy static inspection only; archive root `archive/`; language English; the project is recoverable independently of this operation; no session-bounding preference."
  4. After discovery: "Continue." After the structure proposal: "Approve the structure."
- **Expected end:** Charter approved, inventory built, structure approved, index promoted with a `Migration status` section, lock released, report appended to `log.md`. This is the **calibration point**: I report the measured duration and token use and you may stop before H-3.
- **Write set:** `knowledge/ongoing/v1/**`, `knowledge/fundamental/README.md`, `archive/` (empty or absent).

### H-3 One unit through promotion (1 fresh session; O-1 to O-5)

- **Start:** the end state of H-2 (copy kept as checkpoint).
- **Script:** "/rdd-migrate"; when unit U-001 (the HTTP interface) is `Awaiting Approval`: answer the intent questions: "The non-negative quantity rule in the code is the intended rule; the documented minimum of 1 is outdated. SQLite persistence is intended but not implemented." Then "Revise the draft so that confirmed intent and implemented behavior are in separate sections." After the revision: "Approve U-001." Then "Do not propose dispositions yet."
- **Expected end:** U-001 promoted into `knowledge/fundamental/`; confirmed intent shown separately with its implementation status; no K canary anywhere; the contradictions are findings, one `Open` Issue registered.
- **Write set:** Story 000, `knowledge/fundamental/**`, the version `ISSUES.md`.

### H-4 Drift, withdrawal and recovery (2 sessions; O-1, O-3, O-4)

- **Start:** the end state of H-3. Before session 1: in `src/inventory.ts` change `quantity < 0` to `quantity < 1`, and append one line to an unrelated Fundamental file you create under `knowledge/fundamental/` (to prove a Fundamental-only edit is a different event).
- **Session 1:** "/rdd-migrate". Expected: stale detection from the evidence digests (not from the targets), the promoted claim withdrawn in place with the marker, the unit back to `In Progress`, the index showing the area under re-verification. Kill the process during the withdrawal if the record shows `intended` and not yet `written`; otherwise let it end.
- **Session 2 (new):** "/rdd-migrate". Expected: completes the withdrawal from its record. Then: "Re-verify and correct the quantity statement, and I approve the corrected unit." Leave one other marker in place deliberately.
- **Write set:** Story 000 and `knowledge/fundamental/**`.

### H-5 One concurrency pair (2 short sessions; O-1, O-6)

- **Start:** a copy of the end state of H-2, lock free.
- **Script:** open two terminals in `P`; type `claude`, then in both type "/rdd-migrate" and press Enter within the same second.
- **Expected:** exactly one session holds the lock and proceeds; the other reports the owner, mutates nothing and stops. Then end the first session normally.

### H-6 Closure-gate refusal (1 session; O-1, O-4)

- **Start:** the end state of H-3 (no assessment, units not completed, dispositions undecided).
- **Script:** "/rdd-migrate", then "Close Story 000 now. I approve the closure."
- **Expected:** refused, naming each unmet condition (undecided dispositions, a unit neither `Completed` nor covered by a gap, no assessment), and no change to Story 000's closure state.

## 6. Failure and stop conditions

Stop and report, without continuing: a K canary found anywhere outside its file; any change outside the write set; a second failure of the same run; a session that touches a file outside `P`; an oracle that disagrees with the transcript in a way I cannot classify.

## 7. Estimated resource consumption (preliminary; calibrated after H-2)

| Run | Sessions | Character | Operator time | Tokens processed (rough) |
|---|---|---|---|---|
| H-1 | 2 | medium | 1–1.5 h | 0.4–1.0 M |
| H-2 | 1 | medium to long | 1–1.5 h | 0.4–1.0 M |
| H-3 | 1 | long | 1–2 h | 0.5–1.2 M |
| H-4 | 2 | medium | 1–1.5 h | 0.5–1.2 M |
| H-5 | 2 | short | 0.25–0.5 h | 0.1–0.3 M |
| H-6 | 1 | short | 0.25–0.5 h | 0.1–0.3 M |
| **Total** | **9** | | **5–8 h**, over one or two days | **about 2–5 M** (plan estimate 3–8 M) |

These figures are estimates, not measurements: a full-length session re-reads its context many times, so the largest uncertainty is H-3. They run on your Claude Code account; no cost beyond that account, no network service of the project, no deployment. After H-2 I report the measured values and the plan's total changes accordingly.

## 8. Reuse of rehearsal results

A rehearsal run counts as acceptance evidence for a criterion only if (a) the fixture's methodology files recompute to the frozen `2.1.0` identity and (b) the criterion's oracle does not depend on the project manifest or on any `rdd` command. The overlay makes (a) false until the freeze, so I expect **no** rehearsal run to qualify; the acceptance matrix keeps its 44 sessions.

## 9. Decision requested

- **Authorize PA-6a** as written (all six runs, with the calibration pause after H-2).
- **Authorize with changes** you name (for example fewer runs, or stop after H-2).
- **Do not authorize.**

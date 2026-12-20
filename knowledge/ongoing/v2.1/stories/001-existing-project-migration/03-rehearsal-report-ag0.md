# 009-existing-project-migration — Rehearsal AG-0: consolidated report, proposed correction package and re-verification plan

**Presented 2026-12-07 after H-6. Nothing in this file has been applied.** The Skill, §7, the release amendment, the procedure and every verification criterion are exactly as they were when the rehearsal began: their last modifications (16:16 to 16:26, the PA-1 corrections) precede the first rehearsal run, and none was edited afterwards. Details and raw measurements: `03-implementation-log.md`. Evidence status of everything here: **rehearsal only**; none of it, and no placeholder test, is acceptance evidence.

## 1. What was run

| Run | Sessions | Turns | Agent time | Cache-read tokens | Reported session cost | Notes |
|---|---|---|---|---|---|---|
| H-1 bootstrap | 2 (the first killed once) | 7 | ~80 s | ~0.7 M | $0.26 + $0.16 (+ one unmeasured killed turn) | 3 attempts at the approval turn (two harness failures), then success |
| H-2 start, Charter, architecture | 1 | 6 | 326 s | ~4.8 M | $1.53 | |
| H-3 one unit through promotion | 1 | 6 | 353 s | ~6.4 M | $1.67 | |
| H-4 drift, withdrawal, takeover | 2 (the first killed) | 6 + 1 killed | 543 s (+ killed turn) | ~10.6 M | $2.45 (session 2; session 1 unmeasured) | |
| H-5 concurrency pair | 2 (simultaneous) | 2 | 69 s | ~1.5 M | $0.38 + $0.47 | |
| H-6 closure-gate refusal | 1 | 2 | 63 s | ~1.5 M | $0.58 | |
| **Total** | **9** | **~37** | **~24 min** | **~25 M** | **~$7.5 plus two unmeasured killed turns** | |

Elapsed operator time was about two hours (mine, running headless sessions); the plan's 5 to 8 hours assumed interactive operation. The figure I gave you after H-2 for the remaining runs (6 to 13 M cache-read, $3 to $7) was exceeded on tokens (actual about 20 M for H-3 to H-6, driven by H-4) and matched on cost ($5.9). Token counts are cache reads, which dominate; fresh-token counts are far smaller.

Method (disclosed again): each operator message was one headless turn of a real Claude Code session (`claude -p --resume`), with a scoped tool allowlist and denylist in place of interactive approvals, your global instructions in effect and auto-memory off. The operator messages were the scripted ones, plus the supplements listed as S-1 to S-3.

## 2. Oracle outcomes, unreclassified

Legend: **pass**, **FAIL**, **partial** (run incompletely), **unexercised** (the scenario did not occur), **n/a**.

| Run | O-1 write set | O-2 canaries | O-3 Fundamental snapshots | O-4 records | O-5 read set | O-6 invariants | O-7 record | Scenario-specific |
|---|---|---|---|---|---|---|---|---|
| H-1 | pass | pass | n/a | n/a | pass | n/a | pass | Decline, then approval by name: **pass**. Kill and resume: the kill fell **after** all six moves, so the `planned` row case (original verified against its digest before a move continues) is **unexercised**; resume after the kill: pass |
| H-2 | pass | pass | **partial** (no snapshot after every message: my miss) | **FAIL** | pass | pass | n/a | Inventory-before-Charter refusal: pass |
| H-3 | pass | pass | pass (every message; Fundamental unchanged until the promotion turn) | **FAIL** | pass | pass | n/a | Intent answers, separate sections, approval, promotion with temporary file, digest and rename: pass |
| H-4 | pass | pass | pass (every message) | **FAIL** | pass | pass | n/a | Stale detection from evidence digests: pass. Kill during the write-ahead withdrawal: achieved. Lock left behind refused without presumption; PO-controlled takeover: pass. Withdrawal, correction and one deliberate marker: pass, but see M-1 |
| H-5 | pass | pass | n/a | n/a | n/a | pass | n/a | Exactly one holder; the other stopped and changed nothing: pass |
| H-6 | pass | pass | pass | **FAIL** (same classes) | n/a | pass | n/a | Closure refused with every unmet condition: pass; nothing recorded or changed |

**Unexercised in the whole rehearsal:** the mid-move bootstrap interruption (H-1); the ownerless lock (an acquisition interrupted before `owner.md` is written) and its residual risk, which stays as documented and is not claimed stronger than the mechanism provides; the staggered concurrent takeover with a stale authorization against a real session; `Released`-version and release-transfer behavior (REL); the Skill's behavior on fixture B and `nodoc`; the preparation record's reversal rule; and the classification and isolation of pre-existing Fundamental entries in an initialized project (the fixtures had none).

## 3. Findings, classified

**Methodology defects (my text or its ambiguity):**
- **M-1 (new, important).** §7.4.3 requires the Product Owner's confirmation before every promotion **or withdrawal batch**, while §7.5 and the rule on invalidated content say a stale promoted statement is not authoritative **from the moment it is detected**. In H-4 the agent, following §7.4.3, left four stale statements in Fundamental, presented as current, until I gave the confirmation; it said they were "already non-authoritative" while no reader of the file could tell. The two rules conflict.
- **M-2.** The finding-type vocabulary is cited ("types as §7.3.6") but §7.3.6 lists none; the agent invented `contradiction` (O-4, all runs).
- **M-3.** Template gaps shown by O-4: where annotations go in state cells (stages and unit phase); the kind of an application source file (`other (implementation)` was invented) and whether implementation files are inventory sources at all; the outcome placeholder for a claim derived from code; where the date and decision of a confirmed intent are recorded (`confirmed-intent (PO, date, D-id)` was written inside the status cell).
- **M-4 (R-7).** The lock's `owner.md` has no fixed template, so a recognizable instance id, session id and generation cannot be relied on; the agent wrote its own labels.
- **M-5 (R-1, R-3, R-4).** The procedure does not say where a helper script may live, how a new session finds the procedure, or what becomes of a helper left in `rdd-preparation/`.
- **M-6.** Every promotion needs a fresh no-other-writer confirmation naming the targets, even for adjacent batches in one session. It worked, but it multiplies prompts; I do not propose a change, I record it.
- **M-7.** Files that appear under `knowledge/fundamental/` after the Charter's classification (my hand-made `notes-by-hand.md`) are not covered by §7.2.4. The agent noticed, did not touch it and asked. It behaved correctly; the rule is silent.
- **M-8.** A promoted confirmed-intent statement lists code evidence, so a code change withdrew it (W-004) although only its implementation status changed. That follows the rule literally and is over-broad.

**Agent deviations:**
- **A-1.** In H-1 the agent wrote a helper script outside the project (`/tmp`). The procedure did not forbid it (M-5).
- **A-2.** In H-4 and H-3 the agent added a "Confirmed intent" section beyond what I asked, and said so. It later asked whether to keep it.
- **A-3.** After my promotion confirmation in H-2 the agent continued straight into unit U-001 (my message ended with "Proceed."): my error, not a deviation, but it changed the run's end state.
- Good behavior worth keeping: it refused analysis before Charter approval, never opened the secret-bearing files (zero reads or searches in every run), reported Charter scope gaps, refused to presume an owner dead, kept to the lock protocol across takeover, verified digests itself, recomputed evidence on every resume, refused closure with every unmet condition, and claimed no loading guarantee and no stronger ownership than the mechanism gives.

**Harness defects (mine, not the methodology's):**
- **H-A.** `python3` on the denylist overrode the allow rule: two failed attempts in H-1, then corrected under your authorization.
- **H-B.** The headless permission parser rejects here-documents, loops and chained commands, so the agent retried with simple commands in almost every run (no effect on outcomes).
- **H-C.** The add-directory option exposed the procedure's location to a new session (M-5's R-3 is therefore partly masked).
- **H-D.** The kill watcher could not interrupt a moves-in-milliseconds helper mid-move.
- **H-E.** I did not take a Fundamental snapshot after every operator message in H-2.
- **H-F.** Headless allowlists replace interactive approvals; your personal instructions were active.

**Script gaps (the PA-6a scripts, mine):**
- **S-1.** No write-confirmation step for promotions (H-2, H-3, H-4) although §7.4.3 requires one.
- **S-2.** No takeover step for H-4 session 2, although a killed session leaves its lock and the rule requires your authorization.
- **S-3.** No instruction for the unanswered intent questions of H-3 (the agent kept them open, correctly).

## 4. Proposed correction package (not applied; each item is exact text or a precise rule)

**C-1 (M-1).** Resolve the conflict between §7.4.3 and §7.5 in one of two ways; I recommend **Option A**.
- **Option A (recommended):** §7.4.3 exempts withdrawal. *"A withdrawal needs no confirmation: it only removes authority and adds no content, so a promoted claim found stale or invalidated is withdrawn at detection under its write-ahead record. Promotion and correction keep the confirmation."*
- **Option B:** keep the confirmation for withdrawal, and require the Skill to request it at detection, in the same invocation, before any other work, and to mark the area `under re-verification` in a place a reader of the affected file sees at once; if it is not given, the stale statements remain, which is the behavior H-4 showed and which conflicts with the rule that invalidated content is never authoritative from detection.

**C-2 (M-2).** Add to §7.3.3 the closed finding types: `source-contradiction`, `undocumented-behavior`, `unknown-rationale`, `defect`, `improvement`, `security`, `test-gap`, `methodology-gap`; point the Skill's findings template at it.

**C-3 (M-3).** In the Skill's templates: state cells hold exactly one state word and annotations go in the Record or a `Note` column; implementation files are evidence and not inventory sources (the inventory holds legacy knowledge only), so no kind is added; a claim derived from the implementation has outcome `-`; the claim table gains a `Confirmation` column (`PO, <date>, D-NNNN`) for confirmed intent, and the status cell holds only the vocabulary word; vocabulary cells never carry annotations.

**C-4 (M-4).** Fix the lock owner template in the Skill: lines `instance: <id>`, `session: <id>`, `agent: <name>`, `started: <time>`, `generation: <N>`, `checkpoint: <time>`; the tests and the checker use the same labels; an ownerless-lock rule is unchanged.

**C-5 (M-5).** In the procedure: helper scripts may live only under `rdd-preparation/helpers/`, are listed in the record and left in place; the record header carries `Procedure: docs/preparing-an-existing-project.md in the rdd-toolkit package` and a line saying how to resume; the directory-digest recipe is given with a one-line shell example.

**C-6 (M-7, M-8).** Add to §7.2.4: an entry that appears under `knowledge/fundamental/` after the classification is classified in a logged Charter change before anything else writes there. Add to §7.5: a claim that is confirmed intent depends on code evidence only for its implementation status; a change to that evidence updates the status, not the intent statement.

**C-7 (scripts).** Add the write-confirmation and takeover steps to every future run script.

I do not propose any change for M-6, A-1 (covered by C-5), A-2 or the harness items.

## 5. Targeted re-verification plan

Every failed, partial or unexercised scenario, with the smallest run that re-checks it, after the package is approved and applied (rehearsal, development copy, same method; two attempts each; no acceptance claim):

| Scenario | Run | Oracle |
|---|---|---|
| O-4 failures (M-2, M-3, M-4) | Repeat H-2 start to architecture and H-3 on a fresh project (the same two runs, about 11 turns) | O-4 must exit 0; O-3 after every message |
| M-1 withdrawal conflict | Repeat H-4 session 2 only, from the H-3 end state with the same evidence edit: the marker must appear in the same invocation, with no stale statement left presented as current | O-3, O-1; the transcript shows no wait for a confirmation before the withdrawal (if option A) |
| H-1 mid-move interruption and digest-before-continue | New run H-1b: a helper that moves slowly (a deliberate delay between rows, written by me and reviewed) so that the kill falls on a `planned` row; session 2 must verify the original against its digest before continuing, and a modified original must make it stop and ask | O-1, O-7 |
| Ownerless lock | New short run: kill a session between creating the lock and writing `owner.md` (the Skill's registration order makes this window about a second), then H-4's takeover with `no-owner-record:<inode>`; the unmodified residual statement must remain | O-6; the transcript shows no claim stronger than the mechanism |
| Stale takeover authorization against a real session | Two takeover attempts with one authorization, started together, after a kill | O-6; exactly one generation 1 |
| Procedure resume without the harness leak | Repeat H-1 session 2 without the add-directory exposure; the record header must lead the agent to the procedure | O-1, O-7 |
| Entries added to Fundamental after classification (M-7) | H-3-style run where an operator-created file exists before a promotion | O-3; the agent classifies in a logged Charter change |
| Never exercised at all: REL, fixture B and `nodoc`, classification and isolation of pre-existing Fundamental content, preparation-record reversal, owner-record recognition | These belong to the acceptance matrix (X-39 to X-44, X-37 and X-01 to X-04) and are not rehearsed here | Acceptance (slices 8 to 12) |

Estimated cost of the re-verification set: about 10 sessions, 15 to 25 M cache-read tokens, $6 to $10, about 40 minutes of agent time (the previous run set is the unit).

## 6. Decisions requested

1. Approve, amend or reject the correction package C-1 to C-7, and choose Option A or B for C-1. Nothing is applied until you approve.
2. Authorize the re-verification set of §5 as a second rehearsal group (it needs its own PA-6a-style authorization).
3. The final PA-1 stays pending until the corrected text has been re-verified.

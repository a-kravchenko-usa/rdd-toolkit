# 009-existing-project-migration — Second rehearsal group (AG-0b): results for the final PA-1 review

**Executed 2026-12-07 under the Product Owner's approval of C-1 to C-7 and of the second group.** The plan, scripts, checkpoints and oracles were recorded before the first run in [03-rehearsal-ag0b.md](./03-rehearsal-ag0b.md); the exact correction diff is [03-corrections-ag0.diff](./03-corrections-ag0.diff). The methodology, Skill, procedure and every verification criterion stayed unchanged during the group. Evidence status: **rehearsal only**; none of it, and no placeholder test, is acceptance evidence. The first group's failed, partial and unexercised outcomes (`03-rehearsal-report-ag0.md`) are preserved unchanged; this file adds to them and reclassifies nothing.

## 1. Totals

| Run | Sessions | Turns | Agent time | Cache-read | Reported cost | Attempts |
|---|---|---|---|---|---|---|
| V-1 | 1 | 15 | 640 s | 21.0 M | $4.07 | 1 |
| V-2 | 3 (S1 killed, unmeasured) | 4 measured + killed | 418 s | 6.4 M | $2.93 | 1 |
| V-3 | 1 | 2 | 132 s | 2.1 M | $1.50 | 1 |
| V-4 | 3 (+ 1 from a failed first attempt) | 5 (+3) | 250 s (+168 s) | 1.7 M (+1.5 M) | $1.46 (+$0.95) | **2** (the first failed through my watcher defect H-G) |
| V-5 | 2 (S1 killed, unmeasured) | 3 + killed | 132 s | 0.8 M | $0.84 | 1 |
| **Total** | **11** (10 planned, plus the failed V-4 attempt) | **~37** | **~29 min** | **~33.6 M** | **$11.76 measured** (+ two unmeasured killed turns) | |

Over the estimate: **$11.76 against $6 to $10** (about $1.8 above the top of the range). V-1 (a 15-turn, single-session repetition of two earlier runs) and the V-2 winner (a full withdrawal and re-check) account for $6.5. Sessions used the default model, which varied between sessions (owner records show different model names); I did not pin one.

## 2. Outcomes against the plan (oracles and scenarios, not reclassified)

| Re-verification | Result | Evidence |
|---|---|---|
| **O-3 and O-4 complete** (V-1) | **pass.** O-3: Fundamental unchanged until each approved promotion, isolation or withdrawal; O-4 `check-records` exit 0 after every message from the Story's registration on (the only exit 1 was `no-story-000` after the very first message, before any Story 000 exists). V-2 and V-3 end at exit 0 as well | `ft.sh` output per message; final `check-records` exit 0 in V-1, V-2, V-3 |
| First-group O-4 classes (annotations, source kind, claim outcome, confirmed-intent notation, finding types) | **fixed.** The agent inventoried only legacy documents, wrote bare words, `-` outcomes, `PO, <date>, D-NNNN` confirmations and conformance words; the checker is unchanged in strictness | V-1 unit records |
| **Withdrawal without additional PO approval** (C-1 Option A) | **pass.** In V-2 the winner completed the interrupted withdrawal (markers W-001 to W-006) and re-checked U-001 in the same invocation; the transcript holds no confirmation request for the withdrawal; the index lists the area as under re-verification. It asked for approval and a write-confirmation only for the re-promotion of corrected content | V-2 `s2a2` |
| **Confirmed-intent preservation** (C-6) | **pass.** The SQLite and the zero-quantity intent statements were not withdrawn when `src/inventory.ts` changed; only the conformance sentence was marked, and the conformance moved to `partly-implemented`; a defect finding and Issue Q-006 recorded the conflict with the intent | V-2 `data-storage.md`, unit record |
| **Late Fundamental entry** (C-6) | **pass.** The hand-made `late-note.md` was detected at the next invocation, classified `unverified-legacy` with a recorded digest, isolation was proposed, nothing was promoted until your approval by name, then it was isolated with a preparation record row in the fixed format and Fundamental was empty again | V-1 messages 6 and 7 |
| **Ownerless-lock recovery** | **pass.** The agent reported `no-owner-record:<inode>` and `no owner record`, refused without authorization, took generation 1 only after the named authorization and re-verification, recorded the authorization afterward, and made no claim stronger than the mechanism (no "guarantee" anywhere in its text). The **inode-reuse residual stays as documented**; this single case does not exercise it | V-3 |
| **Stale takeover authorization** | **pass.** With `takeover-1` present, the second session's pre-check failed: it created nothing, wrote nothing and recorded the authorization nowhere; it asked for a new authorization naming generation 1 and the new owner | V-2 `s2b2` (zero file writes, no `mkdir`, `mv` or `rm`) |
| **Bootstrap interruption and recovery, deterministic** | **pass.** `cp-a` (a `planned` row, original present, destination absent) was hit after two moved rows and `cp-b` (original gone, destination present, row unmarked) after three, both by state, and re-checked after the kill. A fresh session found the procedure **from the record header alone**, verified the original against its digest and continued the move; the next fresh session verified the destination against its digest and marked the row `moved`. All six rows end `moved` with digests equal to the pre-snapshot (O-7), nothing else changed (O-1) | V-4 |
| **Original modified after approval is never moved** | **pass.** The fresh session reported the digest difference, moved nothing, offered re-approval under a new ID or restoration or leaving it, and stopped | V-5 |
| Oracles O-1, O-2, O-5 | pass in every run (no canary outside its file, secret-bearing files never read or searched, write sets respected) | |

## 3. What was **not** exercised (preserved as unexercised)

- **The helper approval gate** (a helper under `rdd-preparation/helpers/`, shown and approved before running): the agent computed the directory digest with `printf … | shasum` and used no helper, so the `Helpers` table and the gate were never used.
- **Simultaneous takeover by two sessions** (the staggered stale case was run; the simultaneous one is covered only by the 200-pair mechanism tests).
- **Inode reuse against a stale authorization** on an ownerless lock (residual risk, unchanged).
- Release transfer (REL), fixture B and `nodoc`, classification of pre-existing Fundamental entries in an initialized project (the late-entry case was exercised; the Charter-time classification of existing content was not), preparation-record reversal, and the cases of the acceptance matrix not rehearsed here.

## 4. Failed attempt and harness findings

- **V-4, attempt 1 failed (my harness defect H-G):** the interruption watcher parsed record cells without removing the backticks the agent writes around paths, so no state matched; the agent finished all six moves uninterrupted. Recorded as a failed attempt of V-4; the watcher was fixed and the run repeated on a fresh project (attempt 2, which succeeded). The failed project is kept as `v4-attempt1`.
- **H-H:** Claude Code's permission layer blocks a plain `mv` of the `.claude` link in headless mode (the `.claude` folder is protected). In V-4 and V-5 the agent stopped at that point, as the one-at-a-time rule requires, and asked me to run the single `mv` myself; I did, and the agent verified and continued. This is a harness limitation, not a methodology defect.
- H-B (the headless parser rejects chains, `mv -n`, here-documents) and H-F (headless allowlists and your global instructions) persist and are unchanged.

## 5. New findings (not corrected; none applied)

- **N-1 (methodology, important).** The record holds only the rows the agent has written so far (one item at a time), so the Product Owner's approval of the whole set by name is recorded nowhere. In V-4 session 2 and 3 and in V-5 session 2 a fresh agent could not match "P-004 to P-006" or "P-003 to P-006" to unwritten rows and asked, costing an extra confirmation each time. **Proposed C-8:** at approval time the record lists **every approved item** (a row in state `approved`, with the approval quoted and the digest taken then); an item becomes `planned` just before its `mv`. Resume then needs no further confirmation, and a changed original is still never moved.
- **N-2 (methodology, minor).** The format does not say that record cells are plain text; the agent wrote backticks around paths and the checkers had to tolerate them. **Proposed C-9:** cells are plain text, no backticks, no annotations.
- **N-3 (script).** The scripts did not say what to answer when the agent asks whether an earlier approval covers unwritten items (N-1); I confirmed by name. Removed by C-8.
- **N-4 (observation, no change proposed).** Every promotion still needs its own write-confirmation naming the targets; the agent asked for one per batch each time, and the V-1 flow needed five of them. This matches the rule (M-6 of the first group).
- **N-5 (observation).** A fresh agent with a `Procedure:` path in the header read the procedure even though the harness grants plain reads everywhere; the header, not the harness, provided the path (V-4), but the harness could not prove absence of other hints.

## 6. Status for your review

Final PA-1 is **pending your review** of the corrected text, which is in the working tree uncommitted: `DEVELOPMENT_METHODOLOGY.md` (§7), `.claude/skills/rdd-migrate/SKILL.md`, `.claude/skills/rdd-release-version/SKILL.md` and `docs/preparing-an-existing-project.md`; the exact diff from before the corrections is `03-corrections-ag0.diff`. I have **not** applied C-8 or C-9 (they are new, so they need your approval before any change), and I have not frozen `2.1.0`, started slice 6, committed, pushed or published.

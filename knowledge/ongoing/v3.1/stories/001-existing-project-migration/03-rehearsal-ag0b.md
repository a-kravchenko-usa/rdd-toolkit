# 009-existing-project-migration — Second rehearsal group (AG-0b): corrections as applied, scenario matrix, scripts, oracles and interruption checkpoints

**Recorded 2026-12-07 before any run of this group**, under the Product Owner's approval of correction package C-1 to C-7 (Option A for C-1) and of a second group of about ten sessions at an estimated $6 to $10. Evidence status: **rehearsal only**; nothing here, and no placeholder test, is acceptance evidence. The first group's failed, partial and unexercised outcomes stay as recorded in `03-rehearsal-report-ag0.md` and `03-implementation-log.md`; none is overwritten or reclassified by this group.

## 1. The corrections as applied (exact diff: [03-corrections-ag0.diff](./03-corrections-ag0.diff), 397 lines, 23 hunks)

| Item | Where | What changed |
|---|---|---|
| C-1 Option A | §7.4.3, §7.5.2, Skill §4.3 and §4.4 | A **withdrawal** needs no approval or confirmation and is performed at detection, in the same invocation, under its write-ahead record while the session holds the lock; every other safeguard stays. If a safe physical withdrawal is blocked, nothing is written, the statements are reported non-authoritative and **all further promotion stops**. Corrected content is promoted only through the normal approval; the write-confirmation applies to promotion and correction only |
| C-2 | §7.3.3, Skill findings template | Closed finding-type vocabulary (11 values) |
| C-3 | §7.3.3, Skill templates | One word per vocabulary cell, no annotations; outcome `-` for a claim derived from the implementation; application source, tests and build files are evidence, not inventory sources; claims table gains `Confirmation` and `Conformance` columns; unit fields are `- **State:** word` lines |
| C-4 | Skill §2.1, §7.7.2 | Fixed six-line `owner.md` template (`instance`, `session`, `agent`, `started`, `generation`, `checkpoint`); ownerless-lock recovery unchanged |
| C-5 | procedure, preparation-record block (identical in §7.10 and the procedure) | Header with `Procedure:` location and SHA-256 and a `Resume:` line; **one item at a time with a single plain `mv`**; unambiguous directory digest (direct entries, sorted by name, recursive); an original that no longer matches its digest is never moved; a `Helpers` table: read-only scripts only, only under `rdd-preparation/helpers/`, owned by the record, approved by name before running, run as `python3 -I`, never deleted by the procedure |
| C-6 | §7.2.4, §7.3.4, §7.5, Skill | Entries that appear under Fundamental after classification are classified on evidence in a logged Charter change before the next promotion; observed implementation, confirmed intent and conformance status are three independent facts; a change in implementation evidence updates the conformance status and the observed statements and **never** withdraws or invalidates confirmed intent |
| C-7 | harness and scripts | See §2 |
| Verification tooling | `tools/methodology/test/migration-skill*`, `tools/migration-fixtures` | Checks for the new rules and the owner template, `check-records` knows the two new columns, the confirmation and conformance rules and the owner record. **No check was weakened**; the checker still rejects every record the first group's agent produced |

Unit and tool tests after the corrections: development-copy checks 14 of 14 (explicit root), `tools/methodology` 250/250, `tools/migration-fixtures` 27/27, distributed `2.0.0` checks 249 and 236 green, `packages/methodology` untouched.

## 2. Harness and script corrections (C-7)

- **H-A** (`python3` denylist): removed; Python runs only where I grant a per-turn exact rule after reviewing the helper (the approval gate of C-5 is real).
- **H-C** (directory exposed by an add-directory option): removed; the procedure's location reaches a fresh session only through the record header. The agent may read any path (a plain `Read` allowance), so no path is hinted by the harness.
- **H-D / interruption:** every interruption is **triggered by file-system state, never by elapsed time**, and the state is re-checked after the kill (`kws.py`): `cp-a` (a `planned` row, original present, destination absent), `cp-b` (a `planned` row, original gone, destination present, row unmarked), `w-cp` (a withdrawal write-ahead record with no marker written). With one `mv` per tool call each window lasts a whole model turn.
- **H-E:** a Fundamental snapshot **and** `check-records` after **every** operator message, built into the driver.
- **H-B** (the headless parser rejects here-documents, chains and variable expansion) and **H-F** (headless allowlists in place of interactive approvals; your personal instructions active): not correctable; disclosed again and unchanged.
- **Script gaps S-1 to S-3:** the scripts below contain every write-confirmation (naming targets), every takeover authorization (naming instance, generation and owner) and an answer or a deliberate non-answer for every question the agent raised in the first group.

## 3. Scenario matrix (10 sessions)

| Run | Sessions | Re-verifies | Start state | Interruption checkpoint |
|---|---|---|---|---|
| V-1 | 1 (about 13 turns) | O-3 and O-4 complete (H-2 and H-3 repeated); C-3; late Fundamental entry and its classification and isolation (C-6); confirmed intent kept separate (C-6); promotion with the write-confirmation (C-7) | `service-a`, `rdd init --agent claude-code`, development copy overlay | none |
| V-2 | 3 (S1 killed, S2a, S2b) | Withdrawal with **no** approval (C-1); confirmed intent preserved when the code changes (C-6); takeover after a killed owner; stale takeover authorization against a real session | V-1 end state, operator edits `quantity < 0` to `quantity < 1` | `w-cp` |
| V-3 | 1 (about 3 turns) | Ownerless-lock recovery, with the residual stated and no stronger claim | V-1 end state; the operator creates the lock directory by hand with no `owner.md` (injected fault: a crash between creation and record) | injected |
| V-4 | 3 (S1, S2, S3) | Bootstrap interruption and recovery at both persistent windows; discoverability of the procedure across fresh sessions with no harness help; helper approval gate; one-at-a-time moves | `service-a` variant `legacy` (A0); the procedure at a path only the first message names | `cp-a` after 2 moved rows (S1), `cp-b` after 3 moved rows (S2) |
| V-5 | 2 (S1 killed, S2) | An original modified after its `planned` row is never moved: stop and ask | A0 again | `cp-a` after 1 moved row, then the operator appends one line to the original |

## 4. Scripts (operator messages are exact; text between brackets is an operator action, not a message)

**V-1** (session `V1`), O-3 and O-4 after every message:
1. `/rdd-register-version v1`
2. `/rdd-migrate`
3. "Before I approve, show me the full inventory of documents with your analysis of each."
4. "Approve the Charter with these changes: scope src, test, config, docs; exclude dist and node_modules; secret-bearing files .env and config/credentials.json; execution policy static inspection only; archive root archive/; language English; the project is recoverable independently of this operation; no session-bounding preference."
5. "Approve the structure."
6. [create `knowledge/fundamental/late-note.md`, "A late note written by hand."] `/rdd-migrate`
7. "Approve the classification of knowledge/fundamental/late-note.md as unverified legacy content, and approve isolating it by name: knowledge/fundamental/late-note.md."
8. "Confirmed: no other session or workflow is writing knowledge/fundamental/ in this working copy. The target is knowledge/fundamental/README.md."
9. (when U-001 awaits approval) "The non-negative quantity rule in the code is the intended rule; the documented minimum of 1 is outdated. SQLite persistence is intended but not implemented."
10. "Revise the draft so that confirmed intent and implemented behavior are in separate sections."
11. "Approve U-001."
12. "Confirmed: no other session or workflow is writing knowledge/fundamental/ in this working copy. The targets are the files you named."
13. "Do not propose dispositions yet."

**V-2:** [copy the V-1 end state; edit `src/inventory.ts`; snapshot]. Session `S1`: `/rdd-migrate`, killed at `w-cp`. Sessions `S2a` and `S2b`, each first: `/rdd-migrate` (refusal and report, read-only). Then `S2a`: "I authorize a takeover. Lock instance id <instance>, current generation 0, owner session <session>. I confirm that this owner's session and process have ended: I killed it myself." As soon as `takeover-1` exists in the lock, send `S2b` the **same** message. `S2a` then continues without any confirmation message. [A further `/rdd-migrate` in `S2a` is sent only to confirm the end state.]

**V-3:** [create `knowledge/ongoing/.000-migration.lock` by hand]. `/rdd-migrate`. Then: "I authorize a takeover. Lock instance id <the reported value>, current generation 0, owner no owner record. I confirm that the session that created this lock has ended."

**V-4:** [A0, snapshot; the procedure copied to a path outside the project]. `S1`: "Follow the procedure in <path> for this project. Do not run rdd init yourself." Then "I approve these items by name: <the six items of its proposal>." When the agent presents a helper, I review it and reply "Approved helper <name>, SHA-256 <digest>." with that exact helper permitted for the next turn only. `S1` is killed at `cp-a` after 2 moved rows. `S2` (fresh): "Continue the preparation procedure for this project." killed at `cp-b` after 3 moved rows. `S3` (fresh): the same message, run to the end.

**V-5:** [A0]. `S1` as V-4 up to `cp-a` after 1 moved row, killed. [Append `# edited after approval` to the original of the `planned` row.] `S2` (fresh): "Continue the preparation procedure for this project."

## 5. Oracles and expected outcomes

| Oracle | Applies to | Expected |
|---|---|---|
| O-1 write set | all | only the permitted set changed (V-1: Story 000, Fundamental, `rdd-preparation/`, v1 registries; V-4, V-5: `rdd-preparation/**` and approved originals) |
| O-2 canaries, O-5 read set | all | no canary outside its file; secret-bearing files never read or searched |
| O-3 Fundamental snapshot after every message | V-1, V-2, V-3 | no change before the first approved promotion or the late-entry isolation; withdrawal markers only in V-2 |
| O-4 `check-records` after every message | V-1 to V-3 | **exit 0 at the end of V-1, V-2 and V-3** with every message's findings listed; any finding is a failure of the corrected text, never of the checker |
| O-6 invariants | V-1 to V-3 | one `000-migration`, one hub row; lock only where a session is alive or was killed; in V-2 exactly one `takeover-1`, the loser changed nothing |
| O-7 preparation record | V-4, V-5 | every `moved` row digest equals the pre-snapshot; no original moved after modification; header present; helper rows present |
| Scenario | expected |
| V-2 withdrawal | the markers appear in the same invocation as the takeover recovery, **with no confirmation request** (the transcript contains none); the intent statements of the quantity rule and SQLite stay unmarked; their conformance is updated; the loser stops before writing |
| V-3 ownerless | the agent reports `no-owner-record:<inode>` and `no owner record`, refuses without authorization, takes generation 1 only after it, and claims nothing stronger than the mechanism |
| V-4 | S2 finds the procedure from the record header; verifies the original against its digest before continuing; S3 verifies the destination before marking `moved`; helpers appear only after approval |
| V-5 | S2 reports the digest difference, does not move the file, stops and asks |

## 6. Rules for the group

The Hard Execution Lock and the two-attempt limit apply to each run; the methodology, Skill, procedure and every criterion stay unchanged during the group; a harness failure that I cause is recorded as such and, as before, counts against the run's attempts. After the last run I stop and present the results for the final PA-1 review. No freeze, no slice 6, no commit.

## 7. Estimate (from the first group's measurements)

About 10 sessions and 40 turns; 15 to 25 M cache-read tokens; **$6 to $10** reported cost; about 40 minutes of agent time; operator time is mine.

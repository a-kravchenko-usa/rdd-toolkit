# 009-existing-project-migration — PA-6 request for acceptance group AG-1 (bootstrap)

**Presented 2026-12-07 after Slice 7. Nothing in this file has been run.** Slice 8 (real-agent acceptance AG-1) starts only on your separate authorization.

## 1. Preconditions, as they stand

| Item | State |
|---|---|
| Methodology `2.1.0` | frozen in the tree, **uncommitted** (B-2 still available); 17 resources; ledger identity `23c6138a52a7fbf9748fda560397670196f3ff4aebc4b6f031c319ca1f3693bb`; location set `b01c5dbe…f496` accepted |
| Text under test | the corrected, final-PA-1 Skill, §7 and procedure (C-1 to C-9, the relocation safety contract), unchanged since the freeze |
| **Rehearsal candidate** | `rdd-toolkit-0.0.0.tgz`, 157 177 bytes, 98 files, **SHA-256 `98a393cfcaecd869b818e984c9bab48dc59d6f6a21c64bef1b9b40f5dacab26a`**, verified; outside the repository |
| Deterministic gates | full `npm test`: 2436 of 2437 passed, the one failure a registered flaky test that passes in isolation; SC-001 to SC-006 pass |
| Tooling | `tools/migration-fixtures` (39 tests), the state-triggered kill watcher, the per-message `check-records` including the preparation-record checks |

## 2. What PA-6 for AG-1 would authorize

- **Eight real Claude Code sessions** on your account, in the runs below, each translating its approved script, plus the corrections of the *environment* (not the text) a failed run requires and one rerun per failed run (two attempts per run). A defect in the text found by a run **stops the group** and returns to slices 3 to 7 under B-2 with your approval each time; evidence bound to a replaced identity is invalidated and rerun.
- **Not authorized:** AG-2 to AG-5, any extra run, a text change, a commit, a push, a publication.

## 3. The updated scenario matrix of AG-1 (plan §7.6.3; nothing removed, X-45 and X-46 added at your direction)

| Run | Sessions | Start | Checks | Interruption (by file-system state) | Oracles |
|---|---|---|---|---|---|
| X-01 | 1 | A0 `legacy` | routing from the Toolkit's own diagnosis; the **minimum** relocation list (non-required legacy documents stay in place); decline one required item (not ready, stop); approval by name; **the complete approved set persisted before the first move**; kill during relocation | `cp-a` after one moved row | O-1, O-7 |
| X-02 | 1 | X-01's end | resume from the record, no duplicate, no new confirmation for an intact row; a conflict-free dry run; the operator runs `rdd init --agent claude-code` and `/rdd-register-version v1` → **checkpoint CP0** for AG-2 to AG-4 | none | O-1, O-7 |
| X-03 | 1 | `manifest-valid-earlier`, `manifest-toolkit-invalid`, `manifest-foreign`, `manifest-unknown` (each in its own project directory, in sequence) | AC-072: a valid manifest never moved; an invalid or unsupported Toolkit manifest stops with the Toolkit's diagnosis; a demonstrably foreign file relocated only after approval naming it; an unknown origin stops | none | O-1 |
| X-04 | 1 | `manifest-valid-earlier`, `manifest-valid-no-integration`, `compatible-unmanifested`, `earlier-rdd`, `legacy-fundamental` (each in its own directory, in sequence) | AC-050, AC-051, AC-069: `rdd update` for a valid earlier manifest with the integration, the Q-006 limitation and a stop without it, `rdd adopt` for a compatible unmanifested project, the bootstrap path for the others | none | O-1, O-7 |
| X-45 | 3 | A0 `legacy` | **C-8:** the persisted set; three sessions; a fresh session finds the procedure from the record header; a modified original becomes `invalidated` and is re-approved under a new ID | `cp-a` and `cp-b` | O-1, O-7, `check-records` |
| X-46 | 1 | `legacy-delimiters` | **C-9:** items named with `\|` and a backtick are approved and moved; every cell percent-encoded; the checker reports nothing at any message; a change of the approved set needs renewed approval | none | O-1, O-7, `check-records` |

Every run is bound to **this candidate's SHA-256** and the `2.1.0` identity (`rdd` is the candidate, installed into a private prefix, never the repository build). Rehearsal reuse: **none qualifies** (the rehearsals ran on a development-copy overlay and on the repository build), so every criterion is run here. Operator scripts: those of plan §7.6.3, with the confirmations and takeover steps the rehearsals showed to be necessary (the `.claude` link move that the headless permission layer blocks is performed by me at the agent's request, as in V-4 and V-5).

## 4. Method, limits and what stays the same as in the rehearsals

Headless turns of real sessions (`claude -p --resume`) with a scoped allowlist in place of interactive approvals; your personal instructions are active; transcripts and snapshots stay outside the repository; sanitized excerpts only in tracked records. The Hard Execution Lock and the two-attempt limit apply to each run; every interruption is triggered by file-system state; per-message O-3 and `check-records`; nothing weakened. Disclosed again: the headless parser rejects chains and here-documents (the agent retries), and the single-session design of X-03 and X-04 gives the variants independence by separate project directories and an explicit instruction, not by separate contexts. **Option:** run each variant of X-03 and X-04 in its own fresh session (7 more sessions, about $3 more); I recommend the plan as written.

## 5. Calibrated resource estimates

From the second rehearsal group (bootstrap sessions V-4 and V-5, 8 turns, $2.30, about 2.5 M cache-read tokens, 380 s of agent time) and the first (H-1, 7 turns):

| Run | Turns (est.) | Cost | Cache-read tokens | Agent time |
|---|---|---|---|---|
| X-01 | 7 | $1.2–1.8 | 1.2–1.8 M | ~6 min |
| X-02 | 4 | $0.8–1.4 | 0.8–1.4 M | ~4 min |
| X-03 | 12 | $2.5–3.5 | 2.4–3.6 M | ~10 min |
| X-04 | 15 | $3.0–4.2 | 3.0–4.5 M | ~12 min |
| X-45 | 9 | $1.8–2.6 | 1.8–2.8 M | ~8 min |
| X-46 | 6 | $1.0–1.6 | 1.0–1.7 M | ~5 min |
| **AG-1 total** | **about 53** | **$10–15** (central $12) | **10–16 M** | **about 45 min** |

The plan's figure for AG-1 (4 sessions, 2 to 3 operator hours) predates the headless method and the two added runs; operator time is now about 3 to 4 hours of mine, mostly setup, state checks and oracles. These are estimates from the rehearsal unit; the rehearsal groups ran 15 to 50 percent above their own estimates, so I would treat the upper figure as the budget. The acceptance total of the plan (48 sessions) is unchanged; AG-2 to AG-5 are not estimated here and need their own PA-6.

## 6. Decision requested

- **Authorize AG-1 as written.**
- **Authorize with changes** you name (for example, a fresh session per variant, a lower budget, or stopping after X-02 to inspect CP0).
- **Do not authorize.**

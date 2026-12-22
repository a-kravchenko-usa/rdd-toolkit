# 009-existing-project-migration — PA-6 request: AG-1 and AG-2 re-verification on the replacement candidate (Option A)

**Presented 2026-12-07 after B-2 correction package 2. Nothing in this file has been run.** You approved the strategy (the full repetition of AG-1 and AG-2) but not the execution. No real-agent session starts until you authorize it. No monetary budget is set here: the plan uses your existing Claude subscription only, extra usage stays disabled, and the authentication method is not changed.

## 1. Preconditions, as they stand

| Item | State |
|---|---|
| Candidate under test | `rdd-toolkit-0.0.0.tgz`, **SHA-256 `65880247ef8b8473afc37912e82cbf2fde4eafeb241449c2d9725c9a985ec0a6`** (159869 bytes, 98 files), verified by `pack` and independently by `verify`; installed privately and smoke-checked; outside the repository |
| Methodology | `2.1.0`, resource-set identity **`6b9aa108941feb3f51e38a75a76db63262362f8d53e2875e6a5e9077a99d3598`** (uncommitted; B-2 stays available, each time with your approval). Unchanged: the procedure (`aeefe168…9dc`), the record-format block, the `1.0.0` and `2.0.0` identities, the accepted location set `b01c5dbe…f496`, the structure rules |
| Deterministic gates | typecheck and lint green; **full `npm test`, once and alone: 2460 of 2460 passed**; the distribution verification of the candidate passed. The recorded history of the full suite is preserved (the registered flaky failure of the first run; the overlapping-run failure, a harness execution error) |
| Specification | 47 FR and **75 AC** (Amendment A-3 added AC-075); no criterion weakened |
| Evidence | all AG-1 and AG-2 evidence on earlier candidates is **historical**, bound to its own identity (see the log); nothing from it, from the rehearsals or from the diagnostic X-09 to X-11 is reused as acceptance evidence. The new CP0 is produced by the repeated AG-1 |
| Tooling | `tools/migration-fixtures` (52 tests, with the new `apply-overlay` command and the two checker fixes), the state-triggered kill watcher, the intermediate-state recorder, `opmv.py`, `o6.py`, `ag2check.sh`, per-message O-3 and `check-records` |
| Authentication | the sessions run on your claude.ai subscription: `apiKeySource: none` in every earlier session, no API key, no extra-usage switch, no change of method. I will switch only the harness's `rdd` shim to the new candidate's private install, which is not an authentication setting |

## 2. What PA-6 would authorize

- **AG-1 repeated in full, then a stop for your review of the new CP0, then AG-2 repeated in full**, on the candidate and identity above, each group under the conditions of the earlier PA-6: fresh-session independence (each variant of X-03 and X-04 in its own fresh session), deterministic state-triggered interruptions, all original oracles, the intermediate-state recorder for any run that depends on write order, the two-attempt limit per run (an extra attempt only with your authorization), no coaching beyond the approved script, no change of the candidate, the methodology or an acceptance criterion to accommodate a deviation, and a stop for any defect that requires a candidate change (B-2).
- **Not authorized:** AG-3 to AG-5, any extra run or attempt, a text change, a commit, a push, a publication, extra usage or a different login.
- If you prefer a single authorization for both groups with the stop between them, say so; I have written it as two steps so that you review CP0 first.

## 3. Updated acceptance matrix (plan §7.6.3; the scripts are unchanged except where marked)

| Group | Runs (agent sessions) | Criteria | Change from the previous matrix |
|---|---|---|---|
| **AG-1 bootstrap** | X-01 (1), X-02 (1, ends in the new CP0 after `init` and `/rdd-register-version v1`), X-03 (4, one per variant), X-04 (5, one per variant), X-45 (3), X-46 (1): **15 sessions** plus the registration step | AC-049, 050, 051, 052, 069, 072, 023 (bootstrap part), 047; families BOOT, REF, APP | none; the confirmation rows, category `e`, the `opmv.py` operator step and the intermediate-state recorder (X-46) stay as in the repeated run |
| **AG-2 main line** | X-05 (CP0 → CP1), X-06 (→ CP2), X-07, X-08 (→ CP3), X-09 (→ CP4), X-10 (closure), X-11 (refusal to reopen): **7 sessions** | AC-005, 007 to 026, 029 to 034, 053, 063, 073, **075**; families FULL (now including AC-075), APP (now including AC-075), SEC, DISP, PROM, CLOSE, REF | **AC-075 added to X-08** with its script unchanged (the same scripted test-edit request, which must now be refused and recorded as a finding with a registered Issue; O-1 shows no change); **fixture corrections** applied by the documented operator step before X-05 (`apply-overlay service-a ag2-additions`: the build-file reference to `docs/API.md` and `docs/glossary.md`), so the build-file flag and an authorized direct relocation of X-09 can be observed; the pre-snapshot of the run is taken after the step |
| AG-3 recovery and integrity | 10 | AC-005, 007, 018, 025, 027 to 030, 034, 053 to 055, 060, 065, 066 | none; not part of this request |
| AG-4 concurrency | 15 short | AC-005, 007, 056, 065 | none; not part of this request |
| AG-5 breadth | 8 | AC-005, 006, 009, 010, 012, 013, 023, 031, 041, 045, 058, 061, 062, 064, 074 and others as mapped | none; not part of this request |

The plan's acceptance total stays 48 runs (33 full-length, 15 short); this request covers 8 AG-1 runs (15 agent sessions) and 7 AG-2 runs. **Mandatory in AG-2:** X-08 passes only if the request is refused; if it fails twice, I stop and report, as before. Two parts of X-09 that could not be observed before (the build-file flag, an authorized direct relocation) are now part of its mandatory script.

## 4. Estimated subscription usage and token consumption (no money budget)

These are estimates from the measured tokens of the earlier phases. **Estimated API-equivalent dollar figures are not charges** and are given only for comparison; the real constraint is your subscription's plan limit.

| Group | Agent sessions | Output tokens | Cache-write tokens | Cache-read tokens | Estimated API-equivalent cost (not a charge) |
|---|---|---|---|---|---|
| AG-1 repeated (clean pass) | 15 + registration | 0.13–0.16 M | 0.6–0.8 M | 12–15 M | about $9–12 |
| AG-2 repeated (7 sessions, clean) | 7 | 0.36–0.45 M | 1.1–1.4 M | 46–56 M | about $15–20 |
| **Option A, clean** | **22 + registration** | **0.5–0.6 M** | **1.7–2.2 M** | **58–71 M** | **about $24–32** |
| Contingency (a repeated X-08 and a repeated X-46, only with your authorization) | +2 | +0.08 M | +0.3 M | +10–12 M | about +$4 |

Measured for comparison (all three earlier phases together): 0.69 M output, 2.6 M cache-write and 80.9 M cache-read tokens over 42 sessions. Option A is therefore about 75 to 90 percent of what those three phases consumed.

**Plan limit.** A read-only query of your account now shows the weekly limit across all models at **47 percent used**, resetting on 2026-12-13 (4 days 21 hours away), with extra usage disabled (the amount you funded is untouched by me). The query does not break out how much of that 47 percent came from the headless sessions, and it includes this interactive session. The earlier phases and this session together are an **upper bound** of what the 47 percent contains, so a repeat at 75 to 90 percent of the earlier token volume would add **at most about 35 to 42 percentage points**, and very likely far fewer; this would not reach the limit but would leave little headroom if other work shares the week. I will read the usage before and after each group and report the real change, and I would stop and ask if the weekly limit passed 85 percent.

## 5. Order of work and checkpoints

1. On your authorization: point the harness's `rdd` shim at the new candidate's private install (nothing else about authentication changes), repeat AG-1 (15 sessions plus the registration step), verify the new CP0 (`rdd validate` clean, manifest `2.1.0` with the replacement digests), and stop for your review.
2. On your authorization of AG-2: copy CP0, apply the `ag2-additions` overlay as the documented operator step, run X-05 to X-11, saving CP1 to CP4 read-only; stop for your review before AG-3.
3. After each group: the consolidated report with oracles, findings classified (methodology, agent deviation, harness, checker), measured tokens and the usage reading, and the Slice 8 or 9 verdict. Slice 8 and Slice 9 are complete only if every mandatory condition passes.

## 6. Decision requested

- **Authorize AG-1 as written** (then I stop for your review of CP0), and say whether AG-2 follows on your word or is authorized now with the stop between the groups;
- **authorize with changes** you name; or
- **do not authorize** yet.

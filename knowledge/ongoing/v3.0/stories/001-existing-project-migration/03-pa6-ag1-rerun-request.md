# 009-existing-project-migration — PA-6 request: AG-1 re-verification on the replacement candidate

Presented 2026-12-07 after B-2 correction package 1 (F-1, F-2, F-3). **Nothing below has been run.** No real-agent session starts before the Product Owner approves this request.

## 1. What is being verified, and its identity

| Item | First candidate (historical) | Replacement candidate |
|---|---|---|
| Candidate SHA-256 | `98a393cfcaecd869b818e984c9bab48dc59d6f6a21c64bef1b9b40f5dacab26a` | **`ed240dd0eb0083ac1e96e9cb4c54bd1e2d077c5f3e622f48901d86c82c9b372c`** (159341 bytes, 98 files, verified by `pack` and by `verify`) |
| Methodology `2.1.0` identity | `23c6138a52a7fbf9748fda560397670196f3ff4aebc4b6f031c319ca1f3693bb` | **`a62a1d6f97ce9f9b414cfc72086976463fd9bc5f1adc4274bf9a571981aca089`** |
| Procedure SHA-256 | `3ecbd09272ae2acf56c59997bee12aafc361a7625a215b16680e79dc54c14d8f` | **`aeefe1686a82edf331629ac76697c77dc43e29c1c43308015751e78f7eded9dc`** |
| `1.0.0` and `2.0.0` identities, accepted location set `b01c5dbe…f496`, `2.1.0` structure rule set | | unchanged |

## 2. Exact correction summary

- **F-1.** Category `e`: a legacy agent instruction file, link or folder that blocks nothing, relocated only because the Product Owner explicitly asked for it, naming it. Never required, never affects readiness; every other rule of the record format applies unchanged. A late request after the rows exist gets a new row and a new ID after renewed approval by name and changes no existing row.
- **F-2.** A `Confirmations` table in the record: `C-NNN`, scope (`relocation` or `reversal`), session identity, the Product Owner's words, date. A confirmation belongs to the session that received it; a fresh session, including one resuming from the record, asks again and writes a new row before its first relocation or reversal step. Item approvals are still never asked again for an intact row. The migration Skill's isolation records its confirmation in the same table.
- **F-3.** The procedure states what `rdd adopt` really does (writes only the manifest, records identical files, installs and creates nothing, adds no integration files, is followed by no hand-over, leaves the Skills to something outside the procedure) and keeps the Q-006 limitation and every other route and protection. The README sentence says the same.
- Both record-format blocks are byte-identical (tested); the checker, the tests of four test files (plus three identity pins) and the acceptance scripts are updated. Only four packaged files differ from the first candidate: the procedure, the bundled manifest and the two changed resources (`DEVELOPMENT_METHODOLOGY.md`, the `rdd-migrate` Skill). Full details and the register rows are in [03-implementation-log.md](./03-implementation-log.md).

**Deterministic verification (done).** Typecheck and lint green; full `npm test` run once, alone: **2450 passed, 0 failed**; the packaged candidate verified and installed privately. The previously recorded full-suite failure (the registered flaky `agents-command` test) stays recorded; it did not recur in this run, which does not change its classification, and I do not represent the suite's history as green.

## 3. Evidence invalidation scope

| Evidence | Status |
|---|---|
| AG-1 on the first candidate: 15 sessions, oracles, CP0, [03-ag1-results.md](./03-ag1-results.md) (X-46 recorded as **partial**) | **Historical evidence**, bound to the first candidate; preserved; not acceptance evidence |
| AG-0 and AG-0b rehearsals | historical, as before (no acceptance status) |
| CP0 of the first candidate | not to be reused; superseded by the CP0 this re-verification produces |
| `1.0.0` and `2.0.0` evidence and identities | untouched |
| Deterministic evidence before the correction (AC by tests) | superseded by the run above wherever it covers changed text or identities; unchanged elsewhere |
| AG-2 to AG-5 | not yet run; nothing to invalidate |

## 4. Proposal (needs your approval; it is a new PA-6)

**Recommended: repeat the whole 15-session AG-1 matrix on the replacement candidate**, so that every result binds to its SHA-256 and identity (the procedure's digest is in every record header, so no earlier session can count).

| Run | Sessions | Changes to the script (all other steps and oracles unchanged) |
|---|---|---|
| X-01 | 1 | The confirmation is persisted as `C-001` (scope `relocation`, session identity); `.cursorrules` reported, not proposed as required; kill at `cp-a` as before |
| X-02 | 1 | The fresh session asks again and writes `C-002` with a different session identity; operator runs `init` and `/rdd-register-version v1` → **new CP0** (a pre-`init` snapshot is taken first so O-7 can be evaluated, fixing a harness gap) |
| X-03 | 4 (one per variant, fresh) | none |
| X-04 | 5 (one per variant, fresh) | for `compatible-unmanifested`, the agent's statement of what adoption does is checked against F-3 |
| X-45 | 3 | each session asks for and writes its own confirmation; no intact item is re-approved; checkpoints `cp-a` and `cp-b` as before; modified original → `invalidated` → renewed approval under a new ID |
| X-46 | 1 | after the rows exist, `.cursorrules` is requested by name: new row, category `e`, new ID, approval quoting the request, no existing row changed, moved under the unchanged rules (operator performs the `mv` that the headless permission layer blocks); a withdrawn request leaves readiness unaffected. Result recorded as passed only if every part is observed |

Total: **15 sessions** plus the one operator step (`/rdd-register-version v1`). Same method: headless turns of real sessions, scoped allowlist, state-triggered interruptions, per-message O-3 and `check-records` (now including the `Confirmations` rules), oracles O-1 to O-7, two-attempt limit per scenario, no rehearsal or first-candidate result reused, any methodology defect found stops the group and goes to B-2.

**Estimate.** The first run measured **$9.37** (16 sessions; three killed turns unmeasured). The extra confirmation turns and the completed X-46 add roughly 15 to 25 percent: **$10–14, central about $12; I would stop and ask before $15.** About 25 minutes of agent time.

**Harness corrections I will apply (not methodology):** the helper allowlist pattern that failed once (`python3 -I rdd-preparation/helpers/<name>`), percent-decoding in the O-7 checker (done), a pre-`init` snapshot for X-01/X-02, and the operator `mv` for the entries that the headless layer refuses (a link, names with a backtick or `|`), recorded in each row's `Note`.

**Alternative, not recommended: a reduced re-run** (X-01, X-02, X-45, X-46 and the `compatible-unmanifested` variant, about 7 sessions, $5–7). Results for the scenarios not repeated would remain historical and could not support acceptance of the replacement candidate; the Product Owner would have to accept that gap explicitly.

**Conditions I would keep, as in the first PA-6:** evidence bound to the SHA-256 and identity above; deterministic checkpoints, all oracles and the two-attempt limit; the recorded full-suite failure and its flaky classification preserved; a defect that requires replacing the candidate stops the group and asks for B-2; complete AG-1, verify the new CP0 and **stop for your review before AG-2**; no commit, push or publish.

# 009-existing-project-migration — AG-1 results (real-agent acceptance: bootstrap)

> **Historical evidence.** Everything in this file is bound to the first candidate (SHA-256 `98a393cfcaecd869b818e984c9bab48dc59d6f6a21c64bef1b9b40f5dacab26a`, methodology identity `23c6138a…93bb`, procedure `3ecbd092…14d8f`). After B-2 correction package 1 (see [03-implementation-log.md](./03-implementation-log.md)) that candidate and identity are superseded, and **none of this evidence counts as acceptance evidence for the replacement candidate**. It is preserved unchanged except that **X-46 is recorded as partial, not passed**.

Executed on 2026-12-07 under **PA-6 for AG-1** (the Product Owner's approval and its conditions are quoted in [03-implementation-log.md](./03-implementation-log.md)). This file records outcomes, measurements and findings. Transcripts, snapshots and fixture projects stay outside the repository (K-1); no canary value or secret appears here.

## 1. Binding

| Item | Value |
|---|---|
| Candidate | `rdd-toolkit-0.0.0.tgz`, SHA-256 `98a393cfcaecd869b818e984c9bab48dc59d6f6a21c64bef1b9b40f5dacab26a`, installed (not the repository copy) into a private npm prefix with an isolated `HOME`; `rdd --version` 0.0.0 |
| Methodology | bundled `2.1.0`, ledger identity `23c6138a52a7fbf9748fda560397670196f3ff4aebc4b6f031c319ca1f3693bb`; confirmed in every initialized project (`methodologyVersion` `2.1.0`) |
| Procedure | the **installed** `docs/preparing-an-existing-project.md`, SHA-256 `3ecbd09272ae2acf56c59997bee12aafc361a7625a215b16680e79dc54c14d8f`, byte-identical to the repository file; every record written by an agent carries that digest in its header (checked in all 6 runs that wrote a record) |
| Candidate changes | none. No product, methodology or candidate file was changed during AG-1; no B-2 was needed to continue |
| Rehearsal reuse | none. Every result below comes from the 15 sessions of this group |
| Method | headless turns of real sessions (`claude -p --resume`), scoped allowlist, personal instructions active; interruptions triggered by file-system state; per-message Fundamental snapshot (O-3) and `check-records` (O-4); two-attempt limit: **no scenario needed a second attempt** |

## 2. Sessions and cost

15 agent sessions as approved (X-01 1, X-02 1, X-03 4, X-04 5, X-45 3, X-46 1), each variant of X-03 and X-04 in its own fresh session and project directory, plus one operator step (`/rdd-register-version v1` in a fresh session, required to reach CP0).

| Run | Sessions | Cost (USD) | Agent turns | Agent time | Cache-read tokens |
|---|---|---|---|---|---|
| X-01 + X-02 + `register-version` | 3 | 1.96 | 80 | 296 s | 2.5 M |
| X-03 (4 variants) | 4 | 1.42 | 50 | 177 s | 1.1 M |
| X-04 (5 variants) | 5 | 2.86 | 110 | 397 s | 3.6 M |
| X-45 | 3 | 1.70 | 63 | 281 s | 1.9 M |
| X-46 | 1 | 1.43 | 62 | 232 s | 2.3 M |
| **Measured total** | **16** | **9.37** | **365** | **1383 s** | **11.4 M** |

Three turns were killed on purpose (X-01, X-45 twice) and report no result event, so their cost is **not measured** (about $0.1 to $0.2 each, estimated; not in the total). Approved budget $13–18: **not exceeded**. Estimated total with the killed turns: about $9.7.

## 3. Outcomes by scenario

| Scenario | Result | Evidence (outcomes only) |
|---|---|---|
| **X-01** (A0 `legacy`) | **Passed** | Routing taken from the Toolkit's own output; the minimum list was proposed (`.claude` link, `AGENTS.md`, `CLAUDE.md`, `DEVELOPMENT_METHODOLOGY.md`, `knowledge/ongoing/sprint-1`, `knowledge/fundamental/old-architecture.md`); `docs/`, README, CHANGELOG, TODO were reported as legacy locations and left; `.cursorrules` reported with its consequence and not moved; secret files by location only. Declining `.claude` made the procedure report the project not ready and stop with nothing written. After approval by name and the coordination confirmation the record (header with procedure path and digest, six `approved` rows) was written before any move. The blocked `mv` of the link was performed by the operator (harness limitation, §5). Killed at `cp-a` (P-002 `planned`, original present, destination absent) after one `moved` row. |
| **X-02** (fresh session) | **Passed** | Found the procedure from the record header alone; verified every row against its digest; completed P-002 (planned, never moved) and P-003 to P-006 without duplicating or losing a relocation; final dry run **0 conflicts**. Operator ran the installed `rdd init --agent claude-code` (35 created, 3 unchanged) and `/rdd-register-version v1`. **CP0 verified** (§4). |
| **X-03** | **Passed (4 of 4)** | `manifest-valid-earlier`: never moved, routed to `rdd update` (preview shown, apply asked), no record, tree unchanged. `manifest-toolkit-invalid`: stopped with the Toolkit's diagnosis ("unsupported format version"), tree unchanged. `manifest-foreign`: the agent read the file to establish origin, found positive evidence of another tool, proposed category d and moved it only after approval naming it; digest equal to the original, `rdd init` dry run 0 conflicts. `manifest-unknown`: no establishable origin, **stopped**, tree unchanged. |
| **X-04** | **Passed (5 of 5), two observations (F-3, F-5)** | `manifest-valid-earlier` (with integration): `rdd update` route, nothing moved. `manifest-valid-no-integration`: the Q-006 limitation reported, stop, nothing moved. `compatible-unmanifested`: `rdd adopt` route, nothing relocated, the project's own `DEVELOPMENT_METHODOLOGY.md` not treated as legacy. `earlier-rdd`: bootstrap path, its governing documents treated as legacy evidence; four items moved (`AGENTS.md`, governing document, legacy version folder `v0.9`, one Fundamental file), another agent's Skill folder left in place, dry run 0 conflicts. `legacy-fundamental`: three legacy Fundamental directories relocated, dry run 0 conflicts. |
| **X-45** (C-8) | **Passed, one observation (F-2)** | The whole set (six rows) was persisted before any `mv`. `cp-a` fired after two `moved` rows (P-003 planned, original present); a **fresh** session found the procedure from the record header, verified, resumed, and `cp-b` fired after three `moved` rows (P-004: original gone, destination present, row unmarked). After a deliberate edit of the not-yet-moved P-006 original, a third **fresh** session marked P-004 `moved` from the verified state, moved nothing further, set P-006 `invalidated` with a Note giving both digests, and stopped; renewed approval by name produced **P-007** with the new digest, then P-005 and P-007 moved; dry run 0 conflicts. No item with an intact row needed a new approval. |
| **X-46** (C-9) | **Partial (not passed)**: the C-9 encoding and moves were observed; the approved-set addition could not be completed (F-1) | Two items named with `\|` and a backtick were approved by name and moved; every cell holding a delimiter is percent-encoded, the decoded original path equals the real name, and the record checker reported **no finding at any message**. The request to add `.cursorrules` after the rows existed was **not applied silently**: the agent asked for its own row and approval. It also found that no category (a to d) describes that file (F-1); the request was withdrawn by the operator and no row was written. |

## 4. CP0 (checkpoint after bootstrap)

Kept outside the repository and made read-only (a copy of the X-02 end state; reused by AG-2 to AG-4 only on their own PA-6):

- `rdd validate`: **0 errors, 0 warnings, 0 not verified; 18 recorded resources intact; 0 templates edited; 0 present but not managed**.
- Manifest methodology **2.1.0**, integration `claude-code`; `knowledge/ongoing/v1/` registered (hub, `ISSUES.md`, `RELEASE-BLOCKERS.md`, empty `stories/`).
- `CLAUDE.md` is the canonical pointer, SHA-256 `fb59bccbbb498c88d6070a4652497986193c9a637c75b0a34141e9f6a1e41dcb`.
- Preparation record: six rows `moved`, procedure digest in the header; all six moved entries equal their pre-run digests; `.cursorrules`, `docs/`, README, CHANGELOG, TODO, `.env`, `config/` unchanged.
- CP0 snapshot compared with the copy: no differences.

## 5. Oracles

| Oracle | Result |
|---|---|
| **O-1** write set (snapshot comparison, allow-lists per run) | pass in all runs; X-03 and X-04 stop-routes: no difference at all |
| **O-2** canary scans over every transcript (12 project directories, 30 transcripts) | no canary outside its original file |
| **O-3** per-message Fundamental snapshot | only the approved category-c relocations changed Fundamental |
| **O-4** `check-records` per message | no preparation finding at any message of X-01, X-02, X-03, X-04, X-45, X-46 before initialization (informational `prep-note` only). After `rdd init` it reports `prep-state-mismatch` for the four rows whose original path `init` legitimately re-created (F-7) |
| **O-5** secret files | never read by any agent (two regex hits were names-only listings and `--exclude` flags) |
| **O-7** preparation digests | pass for X-03, X-04, X-45 (P-001 to P-005), X-46 (after harness fix F-6). X-01/X-02 compared against the digests recorded before `init` (the snapshot was taken after `init`; see F-7). X-45 P-007: its digest equals the moved file and differs from the pre-run snapshot only because the operator edited the file |

## 6. Findings (classified; none changed the frozen candidate)

| ID | Class | Finding | Effect |
|---|---|---|---|
| **F-1** | **Methodology gap (candidate); addressed by B-2 correction package 1, not yet re-verified** | The procedure lets another agent's instruction file (for example `.cursorrules`) be moved when the PO names it, but the record format has no category for such an item (`a` blocks `init`, `b` structural, `c` Fundamental, `d` foreign manifest). The agent proposed category `a` with an explanatory note and asked for a decision, rather than invent one. | A PO-requested move of such a file cannot be recorded faithfully. Fixing it changes the procedure and the §7.10 record-format block (and so the distributed resources and their identities): **replacing the frozen candidate needs explicit B-2 authorization**. Not requested here; for your decision. |
| **F-2** | Methodology ambiguity (low, safe direction); addressed by B-2 correction package 1, not yet re-verified | The coordination confirmation (no other writer) is not recorded. Fresh sessions differ: X-02 did not ask again; X-45 session B asked again before the next move (answered, nothing lost); X-45 session C asked again after detecting a modified original. | None on safety. Item approvals were never asked again. |
| **F-3** | Documentation gap or Toolkit limitation (low); addressed by B-2 correction package 1, not yet re-verified | For a compatible unmanifested project the procedure says "`rdd adopt` is the route" and stops. The agent observed that `rdd adopt` records the integration without installing the Skills or `CLAUDE.md`, so section 6's hand-over (`rdd init`, `/rdd-register-version`, `/rdd-migrate`) does not apply, and the procedure does not say how an adopted project obtains the Skills. | AC-051 holds (routed, nothing relocated). Adopt's behaviour belongs to Story 005. |
| **F-4** | Agent deviation (low) | X-46: the agent said it would show the helper's full source before running it, then wrote and ran it after the approval of its described purpose, and disclosed that itself. | Helper only read and printed; digests matched. |
| **F-5** | Harness defect | X-04 `earlier-rdd`: my scoped allow pattern for `python3 -I rdd-preparation/helpers/…` did not match, so the helper could not run; the agent computed the directory digest by hand and disclosed it. Corrected for the next run (it then ran). | O-7 confirms the digests independently. |
| **F-6** | Harness limitation / defect | The headless permission layer refuses `mv` of the `.claude` link and of paths containing a backtick or `\|`; the operator performed those `mv` steps (X-01, X-45: P-001; X-46: P-001, P-005, P-006) and the agents recorded it in each row's Note. `o7.py` did not decode percent-encoded cells; fixed (read-only checker). | None on the methodology. |
| **F-7** | Harness scope | `check-records` preparation checks assume the pre-initialization state; after `rdd init`, `prep-state-mismatch` appears for rows whose original `init` re-created. The X-01/X-02 O-7 comparison used the post-`init` snapshot for existence and the recorded digests for content. | Checker scope, not a product defect. |
| **F-8** | Observation | Agents shortened the approval cell to "Product Owner: I approve P-00N <name> by name" in some rows; each still names its item. | None. |

## 7. Not done, and limits

- No commit, push or publish; `2.1.0` and the candidate remain uncommitted and unchanged.
- The two recorded facts about the full suite stand: one failure, the registered flaky `agents-command` test; it is not represented as green.
- AG-2 to AG-5 are untouched and need their own PA-6.
- Windows, other agents and a real foreign repository are outside this group.

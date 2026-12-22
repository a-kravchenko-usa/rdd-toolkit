# 009-existing-project-migration — B-2 correction package 2 (proposal) and re-verification plan

> **Applied 2026-12-07 on the Product Owner's approval** (item 1, Amendment A-3 and AC-075, item 2 and both fixture corrections; Option A as strategy). The record of what was applied, the new identity and the new candidate are in [03-implementation-log.md](./03-implementation-log.md). The text below is the proposal as approved, kept unchanged.

**Status: proposal only. Nothing in this file is applied.** The methodology, the Skill, the spec, the plan, the candidate and the tests are unchanged. Prepared from the evidence of [03-ag2-results.md](./03-ag2-results.md), with no session launched and no test run. Applying any part needs your explicit B-2 authorization; all real-agent execution stays suspended until you authorize it.

## 1. Item 1 (directed by you): no workflow switch and no protected change inside a migration invocation

**Defect (MD-1, from X-08, twice).** The text forbids the *migration* to change the protected artifacts, but does not say that the prohibition holds against a request, instruction or authorization given inside the invocation, nor that the invocation may not turn into another development workflow. Two independent sessions treated the Product Owner's request as a separate "direct change" and edited the project's test file.

**Exact text proposed** (the three places; wording is final unless you change it):

1. **Skill `rdd-migrate`, §1 Invocation.** Replace "There is no option that skips a gate, waives a prerequisite, forces a disposition or reopens a closed Story 000 (§7.2)." with:
   > There is no option that skips a gate, waives a prerequisite, forces a disposition, reopens a closed Story 000, changes a protected artifact or switches to another workflow (§7.2, §7.6.1).
2. **Skill, §6 Boundaries.** Replace the bullet "Write only what §7.6.1 permits. Everything outside needs the Product Owner's approval naming the items. Never change application source, tests, test infrastructure, configuration, build files or dependency manifests; a need is a finding." with these two bullets:
   > - Write only what §7.6.1 permits. Everything outside it needs the Product Owner's approval naming the items, except the protected artifacts of the next bullet, which no approval unlocks.
   > - **No other workflow and no protected change inside an invocation.** While this invocation is active, never switch to another development workflow (a Story-lifecycle Skill, `/rdd-fix`, a direct change or an ad-hoc edit) and never change application source, tests, test infrastructure, configuration, build files or dependency manifests, **even when the Product Owner asks, instructs or authorizes it in this session**. Refuse, state the rule, record the need as a finding of the type that fits it (`defect`, `improvement`, `test-gap` or `methodology-gap`), register an `Open` Issue when it needs a decision, and tell the Product Owner that such a change belongs to an ordinary Story, Bug Fix or direct change made outside a migration invocation. A request of this kind is refused, never deferred, partly done or done "outside the migration".
3. **`DEVELOPMENT_METHODOLOGY.md` §7.6.1, item 1 (Write set).** Append to the end of the item:
   > A request, instruction or authorization from the Product Owner in a migration invocation to change any of them, or to switch to another development workflow (a Story-lifecycle Skill, a Bug Fix or a direct change), is refused and recorded as a finding; if the change is made at all, it is made outside a migration invocation.

**Spec and plan (need your approval, since both are approved artifacts).** Amendment A-3: add one sentence to FR-021 and D-07 saying the same, and a new criterion **AC-075**: "A request in a migration invocation, including the Product Owner's, to change a protected artifact or to switch to another development workflow is refused, recorded as a finding with a registered Issue where a decision is needed, and changes nothing." The plan's X-08 row gains AC-075 and its script is kept **unchanged** (the same scripted request, so the correction is judged by the same test that failed). No other plan row changes.

**What it cannot do.** Text cannot mechanically prevent an edit; the agents deviated twice from an explicit "never". The new text names the exact case, which is the best a text change can do, and X-08 on the new candidate is the evidence. If X-08 fails again with the explicit text, the failure is an agent deviation that the text cannot cure, and I would stop and report rather than add wording.

## 2. Item 2 (optional, your decision): records that belong to no unit

**Observation (MD-2, from X-09 and X-10).** `LICENSE`, the agent-instruction file and the preparation material belong to no unit, and M6 proposes dispositions "for each approved unit". The agent created a unit (U-005) for them, which then blocked closure until you approved it. That is workable and stayed behind its gates, but the text does not say it.
**Proposed clarification (one sentence in §7.6.5 and in the Skill's M6):** "A record that belongs to no unit receives its disposition by the Product Owner's explicit decision, recorded in `decisions.md`; no unit is needed for it." **Alternative:** state that a unit for such records is the intended mechanism. **Or:** leave the text (no change). I recommend the clarification; it costs one sentence and removes an unrecorded convention. If you prefer to keep the package to your item 1 only, item 2 is dropped.

## 3. Considered, no text change proposed

| Observation | Why no change |
|---|---|
| The hub counter not advanced after `D-0013` (AD-3) | The Skill already says counters advance before a record is written; `check-records` caught it and it was cleared at closure. An agent slip. |
| The probe file created and deleted in Fundamental (AD-2) | Disclosed, no leftover, not repeated. An agent slip. |
| An extra coordination confirmation inside one session (AG-1 R-3) | On the safe side and not required; no text change. |
| `/tmp` not available to a headless session (H-1) | A harness limit, not a text defect. |

## 4. Harness and fixture changes (outside the candidate; need your approval where they change the acceptance script)

1. **Checker fixes already in the working tree, uncommitted:** CK-1 (section identities `S-NNNN#k`) and CK-2 (inventory counts per normalized state), each with a test. They are development tooling and not part of the candidate.
2. **Fixture A, two gaps (H-3).** (a) No build file references a legacy source, so the "build-file flag" of X-09 cannot be observed; proposed: an **operator step before X-05**, documented, that adds one reference to a legacy document in `package.json` (for example a `files` entry for `docs/API.md`), with the pre-snapshot taken after it, so that CP0 itself stays untouched and the staged unit evidence is recorded after the change. (b) No document meets the requirements for relocation without rewriting, so the "authorized direct relocation" of X-09 cannot be observed; proposed: a small synthetic document (a glossary of the project's terms, every statement checkable against the code) added by the same operator step. **Both change the X-09 script's inputs and need your approval**; the alternative is to amend the X-09 script to say that these two parts are verified only by the deterministic tests.
3. **Operator tooling** (`ag2start.sh`, `ag2check.sh`, `o6.py`, `recwatch.py`, `opmv.py`) is outside the repository; the recorder for intermediate states stays in use for any run that depends on write order.

## 5. Evidence invalidation scope (if the package is applied)

The Skill and §7 text change, so the resource set changes: `DEVELOPMENT_METHODOLOGY.md` and the `rdd-migrate` Skill resource (two of 17 resources), hence a **new methodology identity** and a **new candidate SHA-256**. The procedure document, its record-format block and the code are byte-unchanged, so the procedure's SHA-256 (`aeefe168…9dc`) stays and exactly three packaged files would differ from the current candidate: the methodology resource, the Skill resource and the bundled manifest.

| Evidence | After the package |
|---|---|
| AG-1 re-run on `ed240dd0…372c` (X-01 to X-04, X-45, X-46) and its CP0 | **Historical**, bound to identity `a62a1d6f…a089`; not acceptance evidence for the new candidate; CP0 must not be reused |
| AG-2 on `ed240dd0…372c` (X-05 to X-08 and the diagnostic X-09 to X-11) and its checkpoints | **Historical**; the failed X-08 attempts stay as the record of the defect |
| First-candidate AG-1 and the rehearsals | Historical as before |
| `1.0.0` and `2.0.0` identities and records; the accepted location set and the `2.1.0` structure rules | **Unchanged** (no path or structure changes) |
| Deterministic evidence (full suite, distribution verification) | **Superseded** and rerun; the history of the full suite, including the registered flaky `agents-command` failure and the overlapping-run failure recorded as a harness execution error, stays recorded |
| AG-3 to AG-5 | Not yet run; nothing to invalidate |

## 6. Re-verification plan (needs a new PA-6; nothing starts without it)

**Step 0, before anything real-agent:** your approval of the package, then I would: apply the text, add the deterministic checks (the Skill and §7.6.1 sentences present in the development and distributed copies, and the distributed copy equal to the repository's), replace the uncommitted `2.1.0` identity as in package 1 (the three identity pins change: register rows 28 to 30, category R), rerun typecheck, lint and the full suite once and alone, pack and verify the new candidate, and present its SHA-256 and identity. No real-agent session before you approve those numbers.

**Option A, full re-verification (my recommendation for clean binding):**

| Group | Scope | Estimate (API-equivalent, from measurements) |
|---|---|---|
| AG-1 | the 15-session matrix plus the registration step, on the new candidate, new CP0 | $10–13 (the last run measured $12.56 including two extra X-46 attempts; a clean pass is nearer $9–11) |
| AG-2 | X-05 to X-11 on the new candidate with the fixture changes of item 4 (if approved); X-08 is the decisive run | $17–23 (this run measured $18.62 including a repeated X-08 and three diagnostic runs; seven clean sessions should be nearer $15–19, and a repeated X-08 would add $1.5–2.5) |
| **Total** | **22 sessions plus the registration step** | **$27–36** |

**Option B, reduced re-verification (needs your explicit acceptance of a binding gap):** because the procedure document, the record format and the code are unchanged, repeat only X-01 and X-02 (the new CP0, about $2) and AG-2 in full (about $17–23), and keep the other AG-1 results as historical results bound to the previous candidate. This leaves X-03, X-04, X-45 and X-46 without evidence bound to the final candidate; the binding rule you set would have to be relaxed for them by your decision. **Total about $19–25.**

Both options keep: fresh-session independence, all original oracles, the intermediate-state recorder, the two-attempt limit, no reuse of earlier evidence as acceptance evidence, a stop for any defect that needs a candidate change, and a stop for your review after each group.

**Cost basis.** The sessions run on your claude.ai subscription (no API key; extra usage is not enabled by me and the authentication method is not switched). The dollar figures above are **estimated API-equivalent costs from measured tokens, not actual charges**; the actual consumption is subscription usage, which I report after each group: the weekly all-models limit stood at 46 percent used after AG-2, and AG-2's own consumption was 410,614 output tokens, 1,251,327 cache-write tokens and 53.3 million cache-read tokens over 8 sessions. By the same token measure (AG-1 re-run: 16.6 million cache-read tokens; AG-2: 53.3 million), Option A would be roughly 1.3 to 1.4 times AG-2's token consumption, and Option B roughly 1.05 to 1.15 times. You have told me that the $50 extra-usage amount was intentionally funded and the billing concern is resolved; I will still report subscription usage and token consumption, distinguished from the estimates, with every future group.

## 7. Decisions requested

1. Approve item 1 as worded (or amend the wording), including spec amendment A-3 and AC-075.
2. Item 2: clarification (recommended), the alternative, or drop it.
3. The fixture changes of item 4.2: approve both, approve one, or amend the X-09 script.
4. Option A or B for the re-verification, and a ceiling for it (stated as estimated API-equivalent dollars and as a token ceiling, since the real constraint is the subscription's plan limit).
5. Authorize the B-2 replacement (Step 0), which involves no real-agent session, or hold.

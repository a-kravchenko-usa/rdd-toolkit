# 004 — Reconcile (in progress)

Stage state: **In Progress**, since 2026-12-16. Closure is **not** declared here. §9 lists what remains before Reconcile can complete.

## 1. Entry gate

Specify, Plan and Tasks are Completed, Sandbox is Skipped and Implement is Completed. All 10 parent slices are checked, and the Product Owner accepted them on 2026-12-16 together with MV-15, AC-012 and AC-029. No implementation iteration is open. The Reconcile carries two obligations: the MV15-F1 correction, and the final currency assessment of FR-051.

## 2. Requirement audit (current, not final)

The per-requirement evidence is in [03-implementation-log.md](./03-implementation-log.md), slices 1 to 10. The final FR/AC table is written when Reconcile closes. Its present state:

- **Implemented and accepted in Implement:** every FR and AC except those listed below, with the PO acceptances recorded in the implementation log.
- **FR-042 / AC-039: implemented in this Reconcile (§3).** The tag `product/public-documentation.md` resolves, and the Fundamental index lists it with `technical/public-documentation.md`.
- **FR-051 / AC-046: in progress.** The impact check after the Fundamental edits flagged 12 pages. Each was assessed against the changed facts with a cited record ([currency-assessment.md §9](./currency-assessment.md#9-final-assessment-at-reconcile-fr-051-ac-046)). Their digests can be refreshed only after the edits are committed (§8). Until then AC-046 is **not met**: no affected page may be left unverified when Reconcile completes.
- **AC-041:** this Reconcile changes no file under `apps/` or `packages/`, and the distributed methodology resources are untouched.
- **AC-048:** the repository-native checks are named in §5. `rdd validate` does not apply (this repository has no `.rdd/manifest.json`) and was not run.

## 3. Fundamental Knowledge

| File | Change | Why |
|---|---|---|
| `product/public-documentation.md` | **Created** (the tag) | What the public Documentation is and its authority relation; one editable source and the freeze; format version 1; the availability vocabulary and the four product states; PM-1; the presentation release contract; the three releases with their approvals; verification state and limitations (editorial, PP-1, `Q-033`, the open Release Blockers, MV15-F2) |
| `technical/public-documentation.md` | **Created** | How the two workspaces are built: the ported modules with provenance, the CLI commands, `produce` with its steps and the binding check, `recover`, package safety and privacy, the Git allow-list, the releases root, guards and suites |
| `technical/workspace-architecture.md` | Updated | Two workspaces in the layout and the table, their dependencies, `presentation-releases/` and the staging area, and `PRODUCT_METHODOLOGY.md` no longer described as heading-only |
| `testing/test-infrastructure.md` | Updated | The latest full `npm test` (5,737 of 5,737, 7 skipped, by workspace), declared extra reads (`rddTest.extraReads`, UT-T1, GT-D8), the presentation suites and GT-X1, the checks done in a disposable copy; "declared extra file-read dependencies" removed from *Not established* |
| `product/distribution.md` | Updated | Presentation deliverables are never in the package, with GT-X1 and the 209-file pack |
| `methodology/installed-methodology.md` | Corrected (CP-0 item 1) | `PRODUCT_METHODOLOGY.md` holds PM-1 and PM-2; `AGENTS.md` §2, §3 and §6; the development-copy check reports two differences |
| `methodology/distributed-methodology.md` | Corrected (CP-0 item 2) | The development-copy check reported one difference at the freeze and reports two now; `2.2.0` is unchanged |
| `README.md` (the index) | Updated | The *Last verified* entry for this Story, two index rows, and the *Not yet established* line about Product Methodology obligations corrected |

`technical/distribution.md` and `technical/build-and-tooling.md` were checked and left unchanged: the distribution contract, its files and the build configuration did not change. GT-X1 is described in `product/distribution.md` and `technical/public-documentation.md`. No T-2 functionality is described. The Landing statement in the tag (its pin of `presentation-1`) was observed read-only at Landing's HEAD.

## 4. Product Methodology obligations

- **PM-1 (currency):** the final impact check and the semantic assessment are in [currency-assessment.md §9](./currency-assessment.md#9-final-assessment-at-reconcile-fr-051-ac-046). The digest refresh is pending (§8, step 2).
- **PM-1, MV15-F1:** corrected in `reference/troubleshooting.md` (§9.4 of the currency assessment). This is a content change, so the next minor Documentation version is **1.2.0**.
- **PM-2 (releases):** `presentation-1`, `presentation-2` and `presentation-3` are unchanged. `presentation-releases/` is byte-identical to `HEAD`, `check` reports consistent, and the tags resolve to `75879de`, `69ac0d9` and `b714fd6`. The new release sequence is proposed in §7. Nothing has been produced.

## 5. Verification

### 5.1 Run R-1: estimate (PL-7, recorded before the run)

- Command: `npm run test -- --workspace public-documentation --workspace tools/presentation`.
- Why these workspaces: the Reconcile changed one Documentation page (`reference/troubleshooting.md`) and seven Fundamental files. Two of those files are declared Documentation sources, which reach `public-documentation` through its extra reads. `tools/presentation` builds and installs the real Documentation package in its integration tests. No product source, distribution contract or reporter file changed, so no other workspace is affected.
- Estimate: about 7 minutes (264 tests; slice 10 ran the same suites in a comparable time). This is within the standing 15-minute authorization.

### 5.2 Run R-1: result

`npm run test -- --workspace public-documentation --workspace tools/presentation` exited 0: **264 executed, 264 passed, 0 failed**, in 27 s (11 files in `public-documentation` with 116 tests, 8 in `tools/presentation` with 148). The run is recorded in `tests/status/TEST-STATUS.md` at `4677a96d4d64` / `dirty:1fd03821dc72`.

### 5.3 Other checks (executed)

- `impact`: exit 1, 12 pages (expected until the refresh; §8).
- `check`: consistent. `list`: three releases. `git diff HEAD -- presentation-releases`: no difference.
- The distributed `PRODUCT_METHODOLOGY.md` resource: 21 bytes, heading only (supports the pages' statement).
- Product diff `f3c5281..HEAD` over `apps/`, `packages/` and `docs/`: empty.

### 5.4 Not run, and why

- The full `npm test` was not run. No product, distribution, methodology or reporter file changed, so the full run of slice 10 (5,737 of 5,737) is inherited evidence for those workspaces, not a new execution.
- GT-X1 (`tools/distribution`) was not rerun. Its inputs (the inventory, the governing sources and the contract files) did not change.
- The package pack and verify were not rerun, for the same reason.

## 6. Trackers

No Issue or Release Blocker row changes. `Q-033` (the 15 Landing inconsistencies) and `Q-034` stay **Open**. `RB-003`, `RB-004` and `RB-005` stay **Open** and unchanged. MV15-F1 is corrected in the working tree only: it is not settled until the corrected page is in an approved release. MV15-F2 (the Documentation does not name `RB-003`) and PP-1 remain accepted limitations. Also unchanged: the editorial limitations (selective review only, VoiceOver not verified) and the deferred visuals (21 placeholders).

## 7. Proposed release sequence

**Recommended: two releases, the same pattern as `presentation-2` and `presentation-3`.**

1. **`presentation-4`**, `internal`, Documentation **1.2.0** (new artifact: a content change). It describes `v3-development@<A>`, where `<A>` is the Reconcile commit (§8 step 1).
   - Why `<A>` and not `f3c5281`: the Reconcile changed two declared sources after `f3c5281`, and the public gate refuses a release whose declared sources changed after its described revision.
   - The product is the same at both revisions: the diff over `apps/`, `packages/` and `docs/` is empty.
   - The approval entry is **PA-005: internal-release of presentation-4**, in the Product Owner's own words at CP-1.
2. **Pre-publication verification** on the produced `presentation-4`, then a new **public-presentation approval request** (CP-6) citing its integrity. PA-003 does not extend to it.
3. **`presentation-5`**, `public-presentation`, carrying `presentation-4`'s artifact byte for byte. It needs **PA-006** (public-presentation of presentation-5) and **PA-007** (internal-release of presentation-5), both only after the CP-6 decision.

Alternative: make `presentation-4` public directly. That saves one release identity, but the public decision would have to come before an artifact exists to review. Not recommended.

## 8. Proposed Git sequence (nothing performed)

Each step needs its own authorization.

1. **Commit A:** the Reconcile records and Fundamental. These exact 17 paths:
   - `knowledge/fundamental/README.md`
   - `knowledge/fundamental/methodology/distributed-methodology.md`
   - `knowledge/fundamental/methodology/installed-methodology.md`
   - `knowledge/fundamental/product/distribution.md`
   - `knowledge/fundamental/product/public-documentation.md` (new)
   - `knowledge/fundamental/technical/public-documentation.md` (new)
   - `knowledge/fundamental/technical/workspace-architecture.md`
   - `knowledge/fundamental/testing/test-infrastructure.md`
   - `public-documentation/content/reference/troubleshooting.md`
   - The Story: `004-public-documentation-ownership-and-presentation-release.md`, `03-implementation-log.md`, `03-tasks.md`, `landing-handoff.md`, `mv15-review.md` (new), `currency-assessment.md`, `04-reconcile.md` (new)
   - `tests/status/TEST-STATUS.md`

   The hub, implementation log, tasks, handoff and MV-15 records are the Implement closure, which was never committed.
2. **After A:** `node tools/presentation/dist/cli.js verify-page <page> --record knowledge/ongoing/v3/stories/004-public-documentation-ownership-and-presentation-release/currency-assessment.md#93-per-page-verification` for each of the 12 pages, one at a time. Then `impact` must report no drift, and the Documentation suites run again.
3. **Commit B (CP-1):** `public-documentation/sources.json`, the PA-005 entry in `03-implementation-log.md`, and the records of step 2 (`currency-assessment.md`, `04-reconcile.md`, `tests/status/TEST-STATUS.md`).
4. **CP-2:** `git tag presentation-4 <B>`.
5. **CP-3:** `node tools/presentation/dist/cli.js produce --release presentation-4 --kind internal --describes <A> --label v3-development --approval knowledge/ongoing/v3/stories/004-public-documentation-ownership-and-presentation-release/03-implementation-log.md#approval-pa-005-internal-release-of-presentation-4 --documentation new:1.2.0`
6. **CP-4:** commit `presentation-releases/presentation-4/` and `presentation-releases/ledger.jsonl`. Then **CP-5 / H-5:** hand over to Landing. Then the pre-publication verification and the CP-6 request.

## 9. Remaining before H-5 and Story completion

- Authorization of commit A, then the 12 `verify-page` refreshes (AC-046), a clean `impact`, and a rerun of the Documentation suites.
- CP-1 to CP-4 for `presentation-4` (PA-005 in the PO's words), then H-5.
- After H-5: the pre-publication verification of `presentation-4`, the CP-6 request and decision, and `presentation-5` if approved. Whether Story completion waits for `presentation-5` is the Product Owner's decision. Recommended: close after H-5, recording the public step as outstanding, unless the PO wants the public release inside this Story.
- The final FR/AC table, the hub's Relevant tags (adding `product/public-documentation.md` and `technical/public-documentation.md`), the Version Control Hub row, and the record-contract self-check. Then Reconcile Completed.

## 10. Checkpoints of `presentation-4`

The Product Owner's decisions of 2026-12-16 were: accept the Reconcile, complete `presentation-5` within this Story, authorize commit A, approve PA-005 (in [03-implementation-log.md](./03-implementation-log.md#approval-pa-005-internal-release-of-presentation-4)), and conditionally authorize CP-1 to CP-4 and the preparation of the handover. Each checkpoint is recorded on its own below.

### 10.1 Commit A

- Staged by name: exactly the 17 authorized paths (14 modified, 3 added). `git diff --cached --check` was clean, and nothing else was staged or left over.
- Commit **`811650dcf3c1ac707fff4ee13e61640ef187f7c6`**, parent `4677a96`. The tree was clean after it.
- Unchanged: the tags (`75879de`, `69ac0d9`, `b714fd6`), `presentation-releases/` and the ledger.

### 10.2 Digest refresh (AC-046)

- `verify-page` was run for each of the 12 pages, one at a time, citing `currency-assessment.md#93-per-page-verification`. Each was verified at `811650d`.
- 16 digests were refreshed: exactly the page and source pairs that `impact` had reported.
- The `sources.json` diff touches only those 12 pages' digests and records. The page set, the declared paths and `basis` are unchanged.
- `impact`: exit 0, no drift.
- The semantic assessment stays in [currency-assessment.md §9](./currency-assessment.md#9-final-assessment-at-reconcile-fr-051-ac-046). The refresh found no further content correction.

### 10.3 Run R-2: estimate (PL-7, recorded before the run)

- Command: `npm run test -- --workspace public-documentation --workspace tools/presentation`.
- Reason: `sources.json` changed, and GT-D4 and GT-D8 read it.
- Estimate: under 2 minutes (R-1 took 27 s).
- **Result:** exit 0. "Recorded 264 executed tests (264 passed, 0 failed) at 811650dcf3c1 / dirty:da85df8128e6": `public-documentation` 116 (9 files), `tools/presentation` 148 (8 files).

### 10.4 CP-1: commit B

Scope: `public-documentation/sources.json`, `03-implementation-log.md` (PA-005), `04-reconcile.md` (this record) and `tests/status/TEST-STATUS.md` (R-2). The commit's hash is recorded at the next checkpoint, so that the tree stays clean for tagging.

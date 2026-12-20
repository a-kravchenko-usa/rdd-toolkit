# 004 — Reconcile

Stage state: **Completed** on 2026-12-17, after the completion checks in §14. Reconcile was In Progress from 2026-12-16. §9 and §12 record what remained at earlier checkpoints, and all of it was done.

## 1. Entry gate

Specify, Plan and Tasks are Completed, Sandbox is Skipped and Implement is Completed. All 10 parent slices are checked, and the Product Owner accepted them on 2026-12-16 together with MV-15, AC-012 and AC-029. No implementation iteration is open. The Reconcile carries two obligations: the MV15-F1 correction, and the final currency assessment of FR-051.

## 2. Requirement audit (final, 2026-12-17)

Every FR of the specification (FR-001 to FR-053) is covered by at least one AC below. Every AC is **Implemented**: none is Changed without approval, Partial, Deferred or Dropped. Approved decisions that shaped how an AC was met are named in its row. The evidence for each slice is in [03-implementation-log.md](./03-implementation-log.md); the Reconcile evidence is in §3 to §14 of this record.

| AC | Requirements | Slices | Outcome |
|---|---|---|---|
| AC-001 | FR-001 | 1 | Implemented |
| AC-002 | FR-002 | 4, 10 | Implemented |
| AC-003 | FR-003, FR-005 | 2 | Implemented |
| AC-004 | FR-004, FR-043 | 1, 10 | Implemented |
| AC-005 | FR-006, FR-009 | 2 | Implemented |
| AC-006 | FR-007, FR-009 | 2 | Implemented |
| AC-007 | FR-008 | 2 | Implemented |
| AC-008 | FR-010, FR-034 | 5 | Implemented |
| AC-009 | FR-011 | 3, 5 | Implemented |
| AC-010 | FR-012, FR-013 | 3 | Implemented; D-2 approved (the availability guard in the package's source, not its entry) |
| AC-011 | FR-012, FR-020 | 3 | Implemented; D-1 approved (the illustrative `/Users/you/` path allowed by the privacy rule) |
| AC-012 | FR-013 | 3 | Implemented; executed in a disposable copy with a broken page, accepted by the PO (slice 10) |
| AC-013 | FR-014 | 3 | Implemented |
| AC-014 | FR-015, FR-018 | 4, 6 | Implemented |
| AC-015 | FR-016 | 6, 7 | Implemented |
| AC-016 | FR-017 | 6 | Implemented |
| AC-017 | FR-019, FR-020 | 4 | Implemented |
| AC-018 | FR-021 | 4 | Implemented |
| AC-019 | FR-022 | 4, 5, 8 | Implemented: `1.0.0`, `1.1.0` and, at Reconcile, `1.2.0` (content change) |
| AC-020 | FR-023 | 4 | Implemented |
| AC-021 | FR-024 | 4 | Implemented |
| AC-022 | FR-025, BR-04, BR-10 | 4 | Implemented |
| AC-023 | FR-026, FR-046 | 4 | Implemented |
| AC-024 | FR-027 | 4 | Implemented |
| AC-025 | FR-028 | 4 | Implemented |
| AC-026 | FR-029 | 4 | Implemented |
| AC-027 | FR-030 | 4 | Implemented |
| AC-028 | FR-031 | 4 | Implemented; D-3 approved (`drift` before impact detection) |
| AC-029 | FR-032, BR-12 | 4 | Implemented; production with external network blocked, executed in a disposable copy, accepted by the PO (slice 10) |
| AC-030 | FR-033 | 4 | Implemented |
| AC-031 | FR-034, BR-06 | 4, 5 | Implemented |
| AC-032 | FR-035 | 7 | Implemented |
| AC-033 | FR-036 | 7, 8 | Implemented |
| AC-034 | FR-037 | 7 | Implemented |
| AC-035 | FR-038, FR-039 | 5, 7 | Implemented |
| AC-036 | FR-050, BR-05, BR-11 | 4, 8, 9 | Implemented twice: `presentation-3` (PA-003) and, at Reconcile, `presentation-5` (PA-006); a decision for one artifact never extended to another |
| AC-037 | FR-040 | 1 | Implemented |
| AC-038 | FR-041 | 1, 6 | Implemented |
| AC-039 | FR-042 | Reconcile | **Implemented at Reconcile**: §3 and §14; the tag resolves and the index lists it |
| AC-040 | FR-044 | 3, 10 | Implemented; the Release Blocker rows unchanged to the end of Reconcile |
| AC-041 | FR-045 | 10 | Implemented |
| AC-042 | FR-009 | 5 | Implemented |
| AC-043 | FR-047 | 5, 8 | Implemented |
| AC-044 | FR-048 | 4 | Implemented |
| AC-045 | FR-049 | 7 | Implemented; the In-development wording revised and approved by the PO at CP-W (W-1) |
| AC-046 | FR-051 | Reconcile | **Implemented at Reconcile**: currency assessment §9, 12 pages re-verified with `verify-page` citing §9.3 at `811650d`; `impact` no drift at every later checkpoint; no page left unverified |
| AC-047 | FR-052 | 5 | Implemented; handoffs H-1 to H-5 and the final handover (§13 of the handoff) |
| AC-048 | FR-053 | 1, 10 | Implemented; every stage report names its repository-native checks; no `rdd validate` claimed |

- **FR-042 / AC-039 (Fundamental):** complete (§3 and §14).
- **FR-051 / AC-046 (final assessment):** complete:
  - the impact check after the Fundamental edits ([currency-assessment.md §9.1](./currency-assessment.md#91-impact-result));
  - the semantic assessment of all 12 affected pages (§9.2 and §9.3);
  - the validator, run by GT-D1 in runs R-1 to R-4;
  - the per-page refresh with a cited record (§10.2);
  - `impact` with no drift at commit B, at each production and after the final Fundamental edits (§14).
- **AC-041:** no file under `apps/` or `packages/` changed in this Story. The distributed methodology resources are byte-identical to `2.2.0`.
- **AC-048:** `rdd validate` does not apply to this repository and was never run. The repository-native checks are named in §5, §10, §13 and §14.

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

### 10.5 CP-1 and CP-2 results (recorded after production, so that the tree stayed clean)

- **CP-1:** commit **`f217cbd9a83b936e5724d2609e3228076393a1ad`**, "docs: record the v3/004 final currency verification and PA-005 for presentation-4", parent `811650d`.
  - It holds exactly 4 modified paths, staged by name, and `git diff --cached --check` was clean.
  - After it the tree was clean. The tool's `checkApproval` accepted PA-005 at `f217cbd`, and `check` reported consistent.
- **CP-2:** the local lightweight tag `presentation-4` resolves to `f217cbd9a83b936e5724d2609e3228076393a1ad`.
  - Before it: the tag was absent and the tree clean.
  - After it: `presentation-1` → `75879de`, `presentation-2` → `69ac0d9` and `presentation-3` → `b714fd6`, all unchanged. No push.

### 10.6 CP-3: production

`node tools/presentation/dist/cli.js produce --release presentation-4 --kind internal --describes 811650dcf3c1ac707fff4ee13e61640ef187f7c6 --label v3-development --approval knowledge/ongoing/v3/stories/004-public-documentation-ownership-and-presentation-release/03-implementation-log.md#approval-pa-005-internal-release-of-presentation-4 --documentation new:1.2.0`

- Exit 0 in 4.4 s.
- Artifact `rdd-toolkit-public-documentation-1.2.0.tgz`, integrity **`sha512-QRlhDXjZ7h5zKftZ6jZb7cBS7z+UiaqH5fTsD/wCWitH7u/UvvwVGE9Z/BNfbDFVeGerKpsfKex84tyzt/tzGw==`**.
- No interruption, and `recover` was not needed.
- Afterwards there was no staging directory. The only changes were `presentation-releases/presentation-4/` (two files) and one appended ledger line. `HEAD` and the tags were unchanged.

### 10.7 Release verification

| Check | Result |
|---|---|
| `check` (root, compared with `HEAD`) | consistent |
| `list` | Four releases; `presentation-4` is `internal`, `v3-development@811650d…`, source `f217cbd…`, 1.2.0 |
| Manifest | `kind` `internal`; `publicPresentationApproval` null; `productRelease` `v3-development@811650dcf3c1…`; source `f217cbd…`, tag `presentation-4`, `clean: true`; methodology `2.2.0`; contracts manifest 1 and documentationFormat 1 |
| Ledger | Append-only: the previous 3 lines (3,927 bytes) are byte-identical, and 1 line is added. That line has `baseline: false`; described `811650d…`/`v3-development`; PA-005's reference; `publicPresentation` null; build TypeScript 6.0.3, Node 24.22.2, npm 11.19.1; `drift: []` |
| `drift: []` | Necessary, not sufficient: accuracy rests on the semantic assessment, [currency-assessment.md §9](./currency-assessment.md#9-final-assessment-at-reconcile-fr-051-ac-046) |
| Three revisions | Described `811650d…` (commit A), produced by `f217cbd…`, source `f217cbd…` |
| Integrity and provenance | The independent SHA-512 of the tarball equals the manifest's and the ledger's (158,909 bytes, SHA-256 `3d4cb7f79dba1842994af1b2e0a7ff417ebf46cae4b0c79f00ddf1c90f82e823`). `rdd-artifact.json` (`1.2.0`, produced by `presentation-4` at `f217cbd…`, documentationFormat 1) equals its entry |
| Content binding | All 43 data files equal `git show f217cbd:public-documentation/<path>`, with none missing |
| Against `presentation-3`'s artifact (1.1.0) | Only `content/reference/troubleshooting.md` (line 654, the MV15-F1 sentence), `package.json` (`version` only) and `rdd-artifact.json` differ. `documentation.json`, the other 39 pages, the media and `LICENSE` are byte-identical |
| URL and section permanence | `documentation.json` is unchanged, so all 44 URLs are kept. 358 section identifiers before and after, none removed and none added |
| **The actual tarball installed offline and consumed** | In a temporary project outside the repository, `npm install --offline --ignore-scripts` added 70 packages, and the lockfile records the same integrity. The installed `1.2.0` returned `validate` `[]` and `assetInventory` 21 rows (VA-01 to VA-21). The project was removed. (A first attempt failed in the ad-hoc consumer script, which passed `media` in the wrong shape; it was corrected to the declared input of IT-R9. The artifact was not involved.) |
| Landing's consumer gates (read-only, scratch) | Landing's `consumer.ts` at its HEAD `6bab007`, transpiled in a scratch directory: gates 5, 6 and 7 (`verification`, `local`) pass, as do coherence rules 1, 2, 4 and 5. Rule 3 (carry-forward) passes against Landing's current pin `presentation-1`. A `deployable` build is **refused** (kind `internal`), as PA-005's scope requires. Landing's working tree is unchanged |
| **Earlier releases preserved** | `git diff HEAD -- presentation-releases/presentation-1 presentation-2 presentation-3` is empty; the tags are unchanged |

### 10.8 Run R-3: estimate (PL-7, recorded before the run)

- Command: `npm run test -- --workspace public-documentation --workspace tools/presentation`.
- Reason: `presentation-releases/` changed, and GT-R3, GT-D2, GT-D5 and GT-D7 read it.
- Estimate: under 2 minutes.
- The full suite is not repeated: no source, configuration or contract changed after the full run of slice 10.
- **Result:** exit 0. "Recorded 264 executed tests (264 passed, 0 failed) at f217cbd9a83b / dirty:cb5c806d9b30": `public-documentation` 116 and `tools/presentation` 148.

### 10.9 CP-4: the release commit

Scope: `presentation-releases/presentation-4/manifest.json`, `presentation-releases/presentation-4/rdd-toolkit-public-documentation-1.2.0.tgz`, `presentation-releases/ledger.jsonl` (one appended line), this record, and `tests/status/TEST-STATUS.md` (R-3). The commit's hash is recorded with the handover (§11).

## 11. After CP-4

- **CP-4 result:** commit **`01b149f4a36b706e2ee8ac595b6d3bfc7c25e35a`**, "release: produce presentation-4 (Documentation 1.2.0, internal)", parent `f217cbd`.
  - It holds exactly 5 paths: 2 added (the release directory), and 3 modified (the ledger, this record and `TEST-STATUS.md`).
  - After it the tree was clean and `check` reported consistent. No push.
- **H-5 prepared** in [landing-handoff.md §12](./landing-handoff.md#12-h-5-handover-presentation-4-prepared-2026-12-16-not-yet-handed-over). It is handed over only by the Product Owner.
- **Pre-publication verification and the CP-6 request** are in [approval-request-presentation-5.md](./approval-request-presentation-5.md). Public presentation of `presentation-5` is **not approved**.
- **Fundamental and further drift.**
  - No page declares `product/public-documentation.md`, `technical/public-documentation.md`, the index or anything under `presentation-releases/`. Recording the releases in Fundamental therefore causes no source drift and needs no further release.
  - The tag's release table is updated **once**, after `presentation-5`, so that it states the final verified release set. That avoids a second Fundamental edit for an intermediate state.

## 12. Remaining before Reconcile completes

1. The CP-6 decision on `presentation-5`.
2. If it is approved: CP-1 (PA-006 and PA-007, verbatim), CP-2, CP-3 (after the read-only pre-publication re-check), CP-4, and H-6.
3. The final Fundamental update:
   - `product/public-documentation.md`'s release table (`presentation-4` and `presentation-5`) and the index's *Last verified* entry;
   - a confirming `impact`.
   This needs commit authorization.
4. The final FR/AC table, the hub's Relevant tags, the Version Control Hub row and the record-contract self-check. Then Reconcile Completed.

## 13. Checkpoints of `presentation-5`

On 2026-12-17 the Product Owner:
- accepted the `presentation-4` checkpoints, AC-046 and the `1.2.0` artifact;
- accepted H-5 as received, with Landing adoption deferred;
- gave CP-6: [PA-006](./03-implementation-log.md#approval-pa-006-public-presentation-of-presentation-5) and [PA-007](./03-implementation-log.md#approval-pa-007-internal-release-of-presentation-5), recorded verbatim, plus the Landing preference PD-002;
- conditionally authorized the source commit, the tag, the carry-forward production, the release verification and commit, the final handover, and the final Fundamental and closure commit.

### 13.1 CP-1: source commit

Scope (exactly 5 paths): `03-implementation-log.md` (PA-006, PA-007, PD-002, H-5 acceptance), `approval-request-presentation-5.md` (new: the request, the §4.3 re-check and the outcome), `landing-handoff.md` (§12 and its status), this record, and the Story hub. The commit's hash is recorded after production, so that the tree stays clean.

### 13.2 CP-1 and CP-2 results (recorded after production, so that the tree stayed clean)

- **CP-1:** commit **`362517cc48a573f2c60c067e593fde91c46130c3`**, "docs: record CP-6 approvals PA-006 and PA-007 for presentation-5", parent `01b149f`.
  - It holds exactly 5 paths (4 modified, 1 added), staged by name, and `--check` was clean.
  - After it the tree was clean, and the tool's `checkApproval` accepted PA-006 (public-presentation) and PA-007 (internal-release) at `362517c`.
- **CP-2:** the local lightweight tag `presentation-5` resolves to `362517cc48a573f2c60c067e593fde91c46130c3`. The tags `presentation-1` to `presentation-4` are unchanged.

### 13.3 CP-3: production

- **Pre-publication re-check immediately before production** (07:46 CST, read-only):
  - The remote's `main` is `b1ee83d`, with no tags.
  - Local `HEAD` is 15 commits ahead, none pushed.
  - No declared source differs between `811650d` and `HEAD`, `impact` reports no drift, and the tree is clean.
  - PP-1 stands.
- **Command:**

  `node tools/presentation/dist/cli.js produce --release presentation-5 --kind public-presentation --describes 811650dcf3c1ac707fff4ee13e61640ef187f7c6 --label v3-development --approval …/03-implementation-log.md#approval-pa-007-internal-release-of-presentation-5 --public-decision …/03-implementation-log.md#approval-pa-006-public-presentation-of-presentation-5 --documentation carry:presentation-4 --currency …/currency-assessment.md#9-final-assessment-at-reconcile-fr-051-ac-046 --pre-publication …/approval-request-presentation-5.md#43-re-check-before-presentation-5-2026-12-17-0745-cst`

  (`…` stands for this Story's folder.)
- **Result:** exit 0. Carried forward, never rebuilt. No interruption, and `recover` was not needed.

### 13.4 Release verification

| Check | Result |
|---|---|
| `check` | consistent |
| `list` | Five releases; `presentation-5` is `public-presentation`, `v3-development@811650d…`, source `362517c…`, 1.2.0 |
| Exact artifact identity | `cmp` shows the tarball byte-identical to `presentation-4`'s. The manifest's artifact entry equals `presentation-4`'s: version `1.2.0`, integrity `sha512-QRlh…tzGw==`, `producedBy` `presentation-4`@`f217cbd…`. This matches PA-006 character for character |
| Manifest | `publicPresentationApproval` `{ by: Toolkit Product Owner, date: 2026-12-17, record: …#approval-pa-006-… }`; source `362517c…`, tag `presentation-5`, `clean: true` |
| Ledger | Append-only: the 4 previous lines are byte-identical, and 1 line is added. Internal approval PA-007, public PA-006; `currencyAssessment` §9; `prePublicationVerification` §4.3; `drift: []` (necessary, not sufficient) |
| Three revisions | Described `811650d…`, produced by `f217cbd…` (`presentation-4`), source `362517c…` |
| Earlier releases | `git diff HEAD -- presentation-releases/presentation-1 … presentation-4` is empty; the tags are unchanged |
| Landing's consumer gates (read-only, scratch, Landing HEAD `6bab007`) | Gates 5 and 6, gate 7 for `verification`, `local` and **`deployable`**, and coherence rules 1 to 5 all pass. Rule 3 passes against Landing's current pin `presentation-1`. That is eligibility only: Landing's tree is unchanged, and nothing was built, promoted or deployed |
| Offline installation and consumption | Inherited from `presentation-4` (§10.7): the tarball is byte-identical, so the same bytes were installed and consumed |

### 13.5 Run R-4: estimate (PL-7, recorded before the run)

- Command: `npm run test -- --workspace public-documentation --workspace tools/presentation`.
- Reason: `presentation-releases/` changed.
- Estimate: under 2 minutes.
- **Result:** exit 0. "Recorded 264 executed tests (264 passed, 0 failed) at 362517cc48a5 / dirty:00a547c27bd1".

### 13.6 CP-4: the release commit

Scope: `presentation-releases/presentation-5/manifest.json`, `presentation-releases/presentation-5/rdd-toolkit-public-documentation-1.2.0.tgz`, `presentation-releases/ledger.jsonl` (one appended line), this record, and `tests/status/TEST-STATUS.md` (R-4). The commit's hash is recorded in §14.

## 14. Final reconciliation and closure (2026-12-17)

### 14.1 CP-4 result for `presentation-5`

- Commit **`3257fb154e423ab7bde80617d2707e68654f3f03`**, "release: produce presentation-5 (public-presentation, Documentation 1.2.0)", parent `362517c`.
- It holds exactly 5 paths: 2 added (the release directory), and 3 modified (the ledger, this record and `TEST-STATUS.md`).
- After it the tree was clean and `check` reported consistent. No push.

### 14.2 Final Fundamental edits

- `product/public-documentation.md`:
  - The release table now lists all five releases with their current status: the **permanently internal migration baseline** (`presentation-1`, also Landing's current pin), the **superseded** releases (`presentation-2`'s content, and `presentation-3` as the preferred public release, still eligible under PA-003), the internal producer of `1.2.0` (`presentation-4`), and the **current preferred public-presentation release** (`presentation-5`, PD-002).
  - It keeps preference apart from **actual consumer adoption**: Landing pins `presentation-1`, re-observed read-only on 2026-12-17 at `6bab007`, with integrity equal to its ledger line. Landing has adopted none of the later releases.
  - Supersession is stated as a decision, never written into a release.
- `README.md` (the index): the Story's *Last verified* entry names the five releases and the date of the last check.
- **Drift:** none. No page declares either file, and `impact` reports no drift after the edits.
- **Index and tags:** the hub's Relevant tags add `product/public-documentation.md` and `technical/public-documentation.md`, and both resolve.

### 14.3 Completion verification (executed 2026-12-17, after the edits above)

| Check | Result |
|---|---|
| Release consistency | `check`: consistent |
| Append-only ledger | The ledger at each release commit (`9e8e00c`, `7e689b0`, `4677a96`, `01b149f`, `3257fb1`) extends the previous one byte for byte (1 to 5 lines), and the working tree equals `HEAD` |
| Immutability | Each release directory is unchanged since its own release commit; the tags `presentation-1` to `presentation-5` resolve to `75879de`, `69ac0d9`, `b714fd6`, `f217cbd` and `362517c` |
| `presentation-4` and `presentation-5` | `cmp`: tarballs byte-identical; the manifest artifact entries are equal (integrity, version and `producedBy`) |
| Approval and provenance integrity | The tool's `checkApproval` accepts PA-001 to PA-007, each at its own release tag |
| Declared source drift | `impact`: none |
| Story records | The Core record readers (methodology `2.2.0` contract set): stages C1 valid, with Reconcile `Completed`; the version hub row C9 `Completed`; tasks 10 of 10; registries valid; `Q-033` and `Q-034` `Open` |
| Trackers | `ISSUES.md` and `RELEASE-BLOCKERS.md` unchanged by this Reconcile (no diff since `4677a96`); `RB-003`, `RB-004` and `RB-005` Open |
| Product untouched | No diff under `apps/`, `packages/` or `docs/` since `f3c5281`, and no uncommitted change there |
| Links | Every relative link and anchor in the records and Fundamental files changed by this Reconcile resolves. The exceptions are quotations of page text and of PM-1, which keep their original targets |
| Tests | Runs R-1 to R-4 (264 of 264 each). There was no run after the last release commit: the closure changes only records and Fundamental files that no test reads and no page declares. The full `npm test` of slice 10 is inherited evidence |

### 14.4 Traceability of the Reconcile obligations

| Obligation (PO direction) | Where met |
|---|---|
| FR-042 / AC-039: the Fundamental tag, technical, workspace, testing, distribution, the index and the two CP-0 corrections | §3, §14.2 |
| PM-1 / FR-051 / AC-046: the final impact check and per-page re-verification, with no mechanical refresh | currency assessment §9; §10.2 |
| MV15-F1 correction within Reconcile, no new instructions, classification unchanged | currency assessment §9.4; released in `1.2.0` |
| PM-2: earlier releases preserved byte for byte; `1.2.0` and a new release sequence | §10, §13, §14.3 |
| PA-003 not extended; a separate CP-6 | [approval-request-presentation-5.md](./approval-request-presentation-5.md); PA-006 |
| `presentation-5` completed inside this Story | §13 |
| H-5 accepted; final handover extended to `presentation-5`; no adoption claimed | [landing-handoff.md §12 and §13](./landing-handoff.md#13-final-t-1-handover-presentation-5-the-preferred-public-presentation-release-prepared-2026-12-17) |
| Fundamental reflects the final release state, without drift and with no extra release | §14.2 |
| Preserved: PP-1, MV15-F2, the editorial limitations, the deferred visuals, `Q-033`, `Q-034`, `RB-003` to `RB-005`, the publication restrictions | §6; the tag's limitations |
| Executed verification, inherited evidence, limitations and outstanding checks kept apart | §5, §13.4, §14.3 |

### 14.5 Closure

All closure gates are met, so Reconcile and Story `v3/004` are **Completed**. Closing the Story is not release readiness: no launch, deployment, publication or push has happened.

**Outstanding beyond this Story**, none of which blocks T-1:
- Landing's adoption of a later release, owned by Landing.
- The pre-launch verification and the publication authorization (PA-006).
- Q-033 and Q-034.
- RB-003, RB-004 and RB-005.
- PP-1, which resolves only if the source is published.
- The comprehensive editorial and VoiceOver review.
- The 21 visuals.
- T-2.

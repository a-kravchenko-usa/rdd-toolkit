# 004-public-documentation-ownership-and-presentation-release — Tasks (Vertical Slices)

**Revision 2, 2026-12-16** (approved; the Product Owner's two clarifications applied, see the revision log). Derived from the approved [specification revision 2](./01-spec.md) and [plan revision 2](./02-plan.md). Sandbox was `Skipped` (PL-8).

Test identifiers (UT, IT, GT, MV) and checkpoints (CP) are those of [plan §5.5 and §6](./02-plan.md#6-test-scenarios). This document references them rather than restating them.

## Execution rules

- **Autonomy.** Implement runs without routine per-slice Product Owner approvals. It stops only at the **Product Owner checkpoints** marked ⛳ below, at the 2-strike circuit breaker, or for a genuine decision (plan §5.4).
- **Tests.** Tests run only through `npm test` with `--workspace` or `--affected` filters.
  - **PL-7:** standing authorization covers runs estimated at up to 15 minutes. Each run's estimate is recorded in the implementation log beforehand. Longer runs need the Product Owner's authorization.
  - Each slice's gate estimate is stated with its **Verify** line.
- **Scenarios.** No `SC-*` scenario exists: the Story is pure engine, domain and backend utility, with an E2E budget of 0 (plan §6.1).
- **Show-Runners.** None are configured (`knowledge/fundamental/show-runners/` does not exist), so no slice has a Show-Runner review.
- **Stage reports (FR-053).** Each parent slice's record in `03-implementation-log.md` states:
  - the Core record-reader result for the records it changed;
  - the `tools/methodology verify --development-copy` result;
  - what stayed unverified (MV-13).

  It never claims an execution of `rdd validate`.
- **Never in Implement.** No push, npm publication, deployment or public repository release. No Git mutation by an agent except a single command the Product Owner explicitly authorizes at a checkpoint. No write to the Landing repository or the evidence directory.

### Evidence tiers and external handover boundaries

| Boundary | After slice | Goes to | Evidence tier ([handoff §5](./landing-handoff.md#5-evidence-tiers-what-landing-can-rely-on-and-when)) |
|---|---|---|---|
| **H-1** `presentation-1` | 5 | Landing, by the Product Owner (CP-5) | **Tier 1, in full**, plus PM-1 and PM-2 adopted. Under Landing's decision, only the impact-detection check and the Fundamental description are deferred |
| **H-2** Impact detection | 6 | Landing, in the tier-2 handoff | The first deferred item |
| **H-3** `presentation-2` and the approval request | 8 | Landing (release); the Product Owner (request) | Tier 2 content; tier 3 input |
| **H-4** The public decision | 9 | Landing, only if approved | Tier 3 |
| **H-5** Final release list and Fundamental description | Reconcile | Landing, in the final handoff | The second deferred item; release statuses |

## Slice List

- [x] **1. Governance applied and workspaces in the gates**
  - **Scope:**
    - ⛳ **CP-0** applies the approved `AGENTS.md` §2 and §3 additions and the §6 *Presentation deliverables* invariant (architecture proposal §6.1, whose wording was approved), and adopts PM-1 and PM-2 through `/rdd-reconcile-methodology` (plan §5.2).
    - The re-established start record (MV-01).
    - The workspaces `public-documentation/` and `tools/presentation/` are scaffolded with the standard four scripts and listed in root `workspaces`. The `.gitignore` gains the `!presentation-releases/**/*.tgz` exception and `.presentation-release-staging/`. An empty, consistent `presentation-releases/` is created with `MANIFEST.md` as a placeholder heading, completed in slice 4.
    - The reporter extension for declared extra reads (plan §6.5), with `tests/README.md` updated.
    - The GT-X1 guard in `tools/distribution`.
  - **Dependencies:** None.
  - **Requirements:** FR-001, FR-004, FR-040, FR-041 (adoption), FR-043, FR-053; AC-001, AC-004 (guard), AC-037, AC-038 (adoption), AC-048.
  - **Data & Classifications:** Governing documents; test-infrastructure configuration. No personal data (plan §5.1).
  - **Cross-Cutting:**
    - Constitutional changes only as approved, with the approvals quoted (MV-14).
    - *Distribution integrity*: GT-X1.
    - PM-1 is adopted but **not yet active**; it activates in slice 6 under the bootstrap rule.
    - No product code is touched.
  - [x] **1.1** ⛳ CP-0: authorization to apply the `AGENTS.md` texts. `/rdd-reconcile-methodology` with the Product Owner's approval of the final PM-1 and PM-2 text. MV-14 recorded.
  - [x] **1.2** Start record (MV-01): `HEAD`, the remote, tags, methodology, Release Blockers, v3 Stories, Landing `HEAD` and status, and the 43 evidence digests.
  - [x] **1.3** Workspace scaffolding, root `workspaces` and `.gitignore`, and the empty `presentation-releases/`. Discovery is verified by both workspaces appearing in `npm test` (Testing Governance §1).
  - [x] **1.4** Reporter: `rddTest.extraReads` in `--affected`, with UT-T1. `tests/README.md` documents the mechanism.
  - [x] **1.5** GT-X1 in `tools/distribution/test/presentation-boundary.test.ts`.
  - **Verify (after full parent slice):**
    - `npm run typecheck`, `npm run lint`;
    - `npm test -- --workspace tests/reporter --workspace tools/distribution --workspace public-documentation --workspace tools/presentation` (estimate: under 10 minutes; `tools/distribution` dominates);
    - checks UT-T1 and GT-X1;
    - MV-01 and MV-14 recorded.
    - No `SC-*`: no user interface.
  - **Show-Runners (after tests pass):** None. No profiles are configured, and the slice has no user-facing behavior.

- [x] **2. Byte-identical import with navigation equivalence**
  - **Scope:**
    - The `tools/presentation import` command (plan §1.6): digest-list check, byte-identical copy, mechanical `hierarchy.ts` conversion, model comparison with a negative control, and the fixtures `import-model.json` and `import-sha256.txt`.
    - The model derivation the comparison needs (`public-documentation/src/model.ts`, ported per PL-2 with provenance).
    - The real import from the durable evidence copy (MV-02 to MV-04). Evidence lives in the import report in this Story's folder.
    - The authoring guide moved to `public-documentation/README.md`, with only its location-dependent lines changed. Each change is listed with its reason, and the authority relation of FR-005 is stated.
    - `public-documentation/LICENSE`.
  - **Dependencies:** 1.
  - **Requirements:** FR-003, FR-005, FR-006, FR-007, FR-008, FR-009 (import evidence), FR-038 (freeze start); AC-003, AC-005, AC-006, AC-007.
  - **Data & Classifications:** Public documentation content and navigation data. Read once from the evidence directory (read-only); no personal data.
  - **Cross-Cutting:**
    - FR-002: the evidence directory is only read, and is named only as a command argument, never in sources or tests (GT-R2 in slice 4 asserts it).
    - The content's meaning is unchanged.
    - **The Documentation freeze begins as soon as the import succeeds** in this slice, when MV-02's post-import digest check passes. From that moment, Documentation corrections are made only in the Toolkit (FR-038). The import report records the time. The commit that later contains the import (slice 5, CP-1) records that event; it does not postpone the ownership transition.
  - [x] **2.1** `src/model.ts` port with its provenance header. The `import` command and UT-R6 (fixture conversion and negative control).
  - [x] **2.2** The real import, with MV-02 (digest-list digest `61c3d078…8688`; `shasum -c` before and after) and MV-03 (44-URL model equality, negative control, `import-model.json`). On success, the freeze start is recorded in the import report and the implementation log.
  - [x] **2.3** Authoring guide location edits (MV-04). GT-D6 (single source) and GT-D5 against the workspace's `documentation.json`.
  - **Verify (after full parent slice):**
    - `npm run typecheck`, `npm run lint`;
    - `npm test -- --workspace public-documentation --workspace tools/presentation` (estimate: under 3 minutes);
    - checks UT-R6, GT-D5 (workspace mode) and GT-D6;
    - MV-02, MV-03 and MV-04 recorded in the import report.
    - No `SC-*`.
  - **Show-Runners (after tests pass):** None. No profiles are configured.

- [x] **3. Format contract, validator and asset inventory in the gates**
  - **Scope:**
    - `public-documentation/FORMAT.md`, format version 1 (plan §1.2).
    - Port of `markdown.ts`, `validate.ts` and `placeholders.ts` (as `inventory.ts`) at Landing `e0f52e4`, with provenance headers (PL-2).
    - The `{ documentation, files, media }` adapter, `Problem` objects, schema checks S-01 to S-06 (PL-9), deterministic order, and `src/index.ts` exports.
    - Exact dependencies `unified` 11.0.5, `remark-parse` 11.0.0 and `remark-gfm` 4.0.1 (PL-3).
    - Fixtures: one accepting fixture, one per rule (restated from Landing's cases), and `asset-inventory.json` (21 rows).
    - The ported availability guard.
  - **Dependencies:** 2.
  - **Requirements:** FR-011, FR-012, FR-013, FR-014, FR-020 (module purity), FR-044 (availability guard); AC-009 (contract document), AC-010, AC-011, AC-012, AC-013, AC-040 (guard).
  - **Data & Classifications:** Public documentation; no personal data.
  - **Cross-Cutting:**
    - The publication restrictions are enforced mechanically: GT-D1's installation and existing-project rules while `RB-005` is open.
    - The package code imports no `node:` module (GT-D3).
    - NFR-07: the gate duration is recorded.
  - [x] **3.1** `FORMAT.md`; port `markdown.ts` and `validate.ts`; adapter; S-01 to S-06; UT-D1 and UT-D2.
  - [x] **3.2** Port `placeholders.ts` as `inventory.ts`; UT-D3; `index.ts` exports.
  - [x] **3.3** GT-D1 (real content, 21 placeholders, availability guard) and GT-D3 (imports and exact dependencies). NFR-07 duration recorded.
  - **Verify (after full parent slice):**
    - `npm run typecheck`, `npm run lint`;
    - `npm test -- --workspace public-documentation` (estimate: under 2 minutes);
    - checks UT-D1, UT-D2, UT-D3, GT-D1, GT-D3, GT-D5 and GT-D6.
    - No `SC-*`.
  - **Show-Runners (after tests pass):** None. No profiles are configured.

- [x] **4. Release tool: fresh, verified, recoverable releases**
  - **Scope:**
    - `presentation-releases/MANIFEST.md`, manifest version 1 (plan §1.5).
    - `tools/presentation` commands `produce`, `produce-local`, `check`, `recover` and `list` (plan §1.6 to §1.8).
    - Exclusive staging lock and work area, with `owner.json` and the `recover.claim`.
    - Read-only pre-checks, then a **fresh build** into staging, the double-compile binding and a byte comparison of content with `HEAD`.
    - `npm pack --ignore-scripts`, offline, with the independent SHA-512.
    - Pending entry, placement `rename`, ledger commit point and cleanup.
    - Idempotent recovery for every state in the plan §1.7 table.
    - Typed approval-entry checks (plan §1.9).
    - The read-only Git helper with its allow-list, the package-safety and privacy scans, and the version rule.
  - **Dependencies:** 3.
  - **Requirements:** FR-002 (no Landing paths), FR-019 to FR-033, FR-034 (baseline refused for public), FR-045 (Git read-only), FR-046, FR-048, FR-050 (public gate checks); AC-002 (guard), AC-014 (declarations absent from the package), AC-017 to AC-030, AC-031 (refusal), AC-036 (fixture), AC-044.
  - **Data & Classifications:** Release metadata, revision identifiers and quoted approvals; no personal data. NFR-04 privacy scan.
  - **Cross-Cutting:**
    - *Local-first*: no network.
    - *Version control independence*: read-only Git; fixture repositories are written only by the test helper, under the OS temporary directory.
    - *Knowledge integrity*: immutable releases and an append-only ledger.
    - The approval rule of plan §1.9, that agents never create an approval entry without the Product Owner's verbatim words, holds from here on.
  - [x] **4.1** `MANIFEST.md`; manifest-v1 checks, identity grammar, version rule and label derivation: UT-R1 to UT-R4.
  - [x] **4.2** Approval-entry parsing and checks: UT-R7.
  - [x] **4.3** The Git helper and its allow-list; staging lock; pre-checks; fresh build and binding; packing; placement and ledger commit; `check`. Covers IT-R1, IT-R2, IT-R6, IT-R8, GT-R1 and GT-R2.
  - [x] **4.4** `recover` (all states, idempotent) with IT-R3; carry-forward and the three revisions with IT-R4; the public gate with IT-R5.
  - [x] **4.5** `produce-local`, `list`, copied-directory `check` (IT-R7), and the **real package installed offline and consumed** (IT-R9). GT-R3 on the empty committed root.
  - **Verify (after full parent slice):**
    - `npm run typecheck`, `npm run lint`;
    - `npm test -- --workspace tools/presentation --workspace public-documentation` (estimate: under 5 minutes; `npm pack` and the IT-R9 offline install dominate);
    - checks UT-R1 to UT-R4, UT-R7, IT-R1 to IT-R9, GT-R1, GT-R2 and GT-R3.
    - No `SC-*`.
  - **Show-Runners (after tests pass):** None. No profiles are configured.

- [x] **5. `presentation-1` produced, verified and handed over (H-1)**
  - **Scope:**
    - The final format and manifest contract differences for Landing (MV-06), and the brief §7 item mapping (AC-042), in `landing-handoff.md`.
    - The tier-1 evidence, complete under Landing's decision: everything except impact detection and the Fundamental description.
    - The baseline release through the checkpoints:
      - ⛳ **CP-1**: the Product Owner states the internal-release approval of `presentation-1`, which the agent records verbatim as an approval entry. The agent runs the Onion and presents the paths and diff. The Product Owner commits the clean source state, or authorizes that commit. Story v3/003's uncommitted work must be committed first; that is the Product Owner's decision.
      - ⛳ **CP-2**: the Product Owner creates the tag `presentation-1`, or authorizes that single command.
      - ⛳ **CP-3**: the Product Owner authorizes the run. The agent runs `produce` (`internal`, `--baseline`, `--describes b1ee83d6d0448f24338e78cd1d661ecf8013a57a --label v2`, `--freeze-start <the commit that records the import>`, `--documentation new:1.0.0`), then `check`.
      - ⛳ **CP-4**: the Product Owner commits the produced directory and ledger line, or authorizes that commit.
    - MV-05, including the **offline install and consumption of the actual `presentation-1` tarball** (expected `[]` and 21 rows).
    - GT-D2 and GT-D5 switched to the committed release.
    - ⛳ **CP-5**: the Product Owner hands the release directory to Landing (H-1). The Toolkit writes nothing into Landing.
  - **Dependencies:** 4.
  - **Requirements:** FR-001 (before release), FR-009 (brief mapping), FR-010, FR-034, FR-038, FR-047, FR-052; AC-008, AC-009 (contract differences for Landing), AC-019 (`1.0.0`), AC-031, AC-035 (freeze start), AC-042, AC-043, AC-047.
  - **Data & Classifications:** The release artifacts and ledger, and the Product Owner's quoted approval; no personal data.
  - **Cross-Cutting:**
    - The baseline is permanently internal (BR-06).
    - The release source revision does not contain the release (FR-047).
    - No push.
    - `RB-003`, `RB-004` and `RB-005` are unchanged.
  - [x] **5.1** MV-06: contract differences against Landing `e0f52e4` (read only); the brief §7 mapping; the tier-1 handoff.
  - [x] **5.2** ⛳ CP-1 to ⛳ CP-4 for `presentation-1`, with MV-01 re-established before production.
  - [x] **5.3** MV-05 (`check`, ledger fields, source not containing the release, real-tarball offline install and consumption). GT-D2 and GT-D5 switched to the release.
  - [x] **5.4** ⛳ CP-5 handover (H-1), recorded in the hub and the handoff.
  - **Verify (after full parent slice):**
    - The Onion before CP-1 and CP-4 (ring 0: `typecheck`, `lint`, and `npm test -- --workspace public-documentation --workspace tools/presentation --workspace tools/distribution`; estimate under 10 minutes);
    - after CP-4, checks GT-D2, GT-D5 and GT-R3 on the committed release;
    - MV-05 and MV-06 recorded.
    - No `SC-*`.
  - **Show-Runners (after tests pass):** None. No profiles are configured.

- [x] **6. Impact detection active and PM-1 activated (H-2)**
  - **Scope:**
    - `public-documentation/sources.json`: per-page declarations derived from Landing Story 004's per-page content evidence (read once, during Implement), with digests at the basis `b1ee83d`.
    - The `impact` and `verify-page` commands (plan §1.4).
    - `rddTest.extraReads` of `public-documentation` covering every declared path, including any under `apps/` or `packages/`, and `presentation-releases/`. Also `tools/presentation`'s declaration.
    - GT-D4 and GT-D8.
    - **PM-1 activation** recorded in the implementation log (bootstrap rule).
    - The impact-detection evidence goes to Landing in the tier-2 handoff (H-2).
  - **Dependencies:** 5, by priority. Technically it needs only slice 3, but plan PL-6 puts it after the baseline.
  - **Requirements:** FR-015, FR-016, FR-017, FR-018, FR-041 (activation); AC-014, AC-015 (mechanism; the real-state listing is recorded here and completed in slice 7), AC-016, AC-038 (activation).
  - **Data & Classifications:** Source digests and declarations; no personal data.
  - **Cross-Cutting:**
    - Affected-check coverage is complete (plan §6.5; GT-D8).
    - `impact` is read-only.
    - `verify-page` works one page at a time with a cited record (FR-017).
    - From activation onward, this Story's own work follows PM-1.
  - [x] **6.1** `impact` and `verify-page` with UT-R5.
  - [x] **6.2** `sources.json` for all 40 pages, with `b1ee83d` digests; GT-D4.
  - [x] **6.3** `extraReads` declarations; GT-D8; a UT-T1-style check that an affected run selects `public-documentation` when a declared `apps/` or `packages/` file changes, run on a fixture.
  - [x] **6.4** First real `impact` run recorded. It must list at least the Platforms and Agent integrations pages (AC-015). PM-1 activation logged; tier-2 handoff note (H-2).
  - **Verify (after full parent slice):**
    - `npm run typecheck`, `npm run lint`;
    - `npm test -- --workspace public-documentation --workspace tools/presentation --workspace tests/reporter` (estimate: under 5 minutes);
    - checks UT-R5, GT-D4, GT-D8 and UT-T1.
    - No `SC-*`.
  - **Show-Runners (after tests pass):** None. No profiles are configured.

- [x] **7. First Documentation currency update**
  - **Scope:**
    - **Precondition:** Story v3/003's work is committed, by the Product Owner's decision. Uncommitted work is not evidence.
    - The currency assessment in `currency-assessment.md` (MV-07), from `b1ee83d` to the update's described revision:
      - every affected page and statement, with its evidence and outcome;
      - **separate** assessments for the Codex integration and for adding an agent integration;
      - Landing Story 004's release-dependent statements, each with its trigger;
      - the development-versus-released distinction (FR-049).
    - ⛳ **CP-W**: the Product Owner approves the wording of *In development* and of the Codex and add-an-integration statements. Until then, those statements stay unchanged and the update cannot be proposed for public presentation.
    - Page updates, the validator passing, `verify-page` per affected page with its record, and GT-D7 (permanence of URLs and section identifiers). `approved-removals.json` stays empty unless the Product Owner decides a removal.
  - **Dependencies:** 6.
  - **Requirements:** FR-016 (real state), FR-035, FR-036 (content), FR-037, FR-039, FR-049; AC-015 (real state), AC-032, AC-033 (content), AC-034, AC-035 (evidence after the import), AC-045.
  - **Data & Classifications:** Public documentation; no personal data.
  - **Cross-Cutting:**
    - PM-1 applies.
    - BR-07: terms and definitions change only on the Product Owner's decision (CP-W).
    - Publication restrictions are kept (GT-D1).
    - No content change outside the assessment's findings.
  - [x] **7.1** The assessment: `impact`, and a review of committed changes from `b1ee83d` to the described revision, including Story v3/002 and the committed Story v3/003.
  - [x] **7.2** ⛳ CP-W, then the page updates. Citations of the evidence and triggers.
  - [x] **7.3** Validator, availability guard and GT-D7. `verify-page` per page. The assessment's final record.
  - **Verify (after full parent slice):**
    - `npm test -- --workspace public-documentation --workspace tools/presentation` (estimate: under 3 minutes);
    - checks GT-D1, GT-D4, GT-D7 and GT-D8;
    - `impact` reports no drift;
    - MV-07 recorded.
    - No `SC-*`.
  - **Show-Runners (after tests pass):** None. No profiles are configured.

- [x] **8. `presentation-2` and the public-presentation approval request (H-3)**
  - **Scope:**
    - ⛳ **CP-1** (internal-release approval entry of `presentation-2`; commit), ⛳ **CP-2** (tag), ⛳ **CP-3** (run: `internal`, `--describes <assessed revision> --label v3-development`, `--documentation new:1.1.0`, then `check`), and ⛳ **CP-4** (commit). Recorded as MV-08.
    - The approval request `approval-request.md` with every FR-050 element (MV-09):
      - the currency assessment;
      - the inherited **pre-publication source verification**, against the latest remote revision or with its limitation recorded;
      - the editorial status (selective acceptance, not comprehensive);
      - the restrictions and the open `RB-003`, `RB-004` and `RB-005`;
      - the statement that approval is not npm publication, public repository authorization or product release authorization.
    - ⛳ **CP-5**: the release directory is handed to Landing (H-3), and the request goes to the Product Owner.
  - **Dependencies:** 7.
  - **Requirements:** FR-036 (release), FR-047, FR-050 (request); AC-019 (`1.1.0`), AC-033 (release), AC-036 (request), AC-043.
  - **Data & Classifications:** Release artifacts and ledger; quoted approvals; no personal data.
  - **Cross-Cutting:**
    - BR-05 and BR-11.
    - No `public-presentation` release is produced here.
    - Release Blockers unchanged.
  - [x] **8.1** ⛳ CP-1 to ⛳ CP-4 for `presentation-2`, with MV-01 re-established before production, and MV-08.
  - [x] **8.2** Pre-publication source verification (read-only `git ls-remote`); `approval-request.md`; ⛳ CP-5 (H-3).
  - **Verify (after full parent slice):**
    - The Onion before CP-1 and CP-4 (as in slice 5; estimate under 10 minutes);
    - checks GT-R3, GT-D2 and GT-D7 on the committed releases;
    - MV-08 and MV-09 recorded.
    - No `SC-*`.
  - **Show-Runners (after tests pass):** None. No profiles are configured.

- [x] **9. Public-presentation decision (conditional, H-4)**
  - **Scope:**
    - ⛳ **CP-6**: the Product Owner's separate, explicit decision on the approval request.
    - **If approved:** the decision is recorded verbatim as a `public-presentation` approval entry, then ⛳ CP-1 to ⛳ CP-4 produce `presentation-3` as `public-presentation`, carrying `presentation-2`'s artifact forward byte for byte. Then `check`, and ⛳ CP-5 hands it to Landing (H-4).
    - **If not approved, or not yet decided:** the outcome is recorded in the hub and no release is produced. The slice is then complete with that recorded outcome (AC-036 allows either).
  - **Dependencies:** 8.
  - **Requirements:** FR-024 (public kind), FR-050 (decision); AC-036.
  - **Data & Classifications:** The Product Owner's quoted decision; release metadata.
  - **Cross-Cutting:**
    - BR-05: never automatic.
    - BR-11: the scope of the approval.
    - The baseline artifact can never be included (IT-R5).
  - [x] **9.1** ⛳ CP-6, recorded.
  - [x] **9.2** If approved: ⛳ CP-1 to ⛳ CP-5 for `presentation-3`.
  - **Verify (after full parent slice):**
    - If a release was produced: the Onion before CP-1 and CP-4, then GT-R3 on the committed root.
    - Otherwise: the recorded outcome.
    - No `SC-*`.
  - **Show-Runners (after tests pass):** None. No profiles are configured.

- [x] **10. Pre-Reconcile verification of the whole Story**
  - **Scope:**
    - **One** successful full `npm test`, with its estimate (10 to 15 minutes, within PL-7) recorded beforehand. It is not repeated unless a relevant change follows it; an unrelated record-only edit does not count.
    - MV-11: `distribution:pack` into a temporary directory and the existing `verify`, with the package still `private`; `tools/methodology verify --development-copy`; no diff under `apps/` or `packages/` for this Story.
    - MV-12: Landing `HEAD` and status, and the evidence `SHA256SUMS`, against the start record.
    - MV-15: Release Blocker rows unchanged, and the Product Owner's review that nothing planned or experimental is described as available.
    - The final MV-13 report.
  - **Dependencies:** 9.
  - **Requirements:** FR-002, FR-043, FR-044 (Release Blockers), FR-045, FR-053; AC-002, AC-004, AC-040, AC-041, AC-048.
  - **Data & Classifications:** None.
  - **Cross-Cutting:** *Distribution integrity* and *Independent versioning* confirmed on the final tree.
  - **Verify (after full parent slice):**
    - one successful full `npm test` (estimate: 10 to 15 minutes), not duplicated without a relevant later change;
    - MV-11, MV-12, MV-13 and MV-15 recorded.
    - No `SC-*`.
  - **Show-Runners (after tests pass):** None. No profiles are configured.

## Reconcile checkpoint (stage 6, not a slice)

`/rdd-reconcile` delivers these, after Implement is `Completed` (plan §1.10, §5.3 C):

- **FR-042 and AC-039:** `product/public-documentation.md` and the technical, workspace and testing updates.
- **FR-051 and AC-046:** the **final post-Fundamental currency verification** (MV-10), with one of two outcomes:
  - F1: re-verification only;
  - F2: page updates followed by a new `internal` release through ⛳ CP-1 to ⛳ CP-4, or the Product Owner's recorded deferral. Any public showing then needs a new ⛳ CP-6.
- **H-5:** the final handoff, with every release marked `current` or `superseded by presentation-<m>`, and the second deferred item, the Fundamental description.

No new lifecycle stage is introduced.

## Coverage

| FR | Slices | FR | Slices | FR | Slices |
|---|---|---|---|---|---|
| FR-001 | 1, 5 | FR-019 | 4 | FR-037 | 7 |
| FR-002 | 4, 10 | FR-020 | 3, 4 | FR-038 | 2, 5 |
| FR-003 | 2 | FR-021 | 4 | FR-039 | 7 |
| FR-004 | 1 | FR-022 | 4 | FR-040 | 1 |
| FR-005 | 2 | FR-023 | 4 | FR-041 | 1, 6 |
| FR-006 | 2 | FR-024 | 4, 9 | FR-042 | Reconcile |
| FR-007 | 2 | FR-025 | 4 | FR-043 | 1, 10 |
| FR-008 | 2 | FR-026 | 4 | FR-044 | 3, 10 |
| FR-009 | 2, 5 | FR-027 | 4 | FR-045 | 4, 10 |
| FR-010 | 5 | FR-028 | 4 | FR-046 | 4 |
| FR-011 | 3 | FR-029 | 4 | FR-047 | 5, 8 |
| FR-012 | 3 | FR-030 | 4 | FR-048 | 4 |
| FR-013 | 3 | FR-031 | 4 | FR-049 | 7 |
| FR-014 | 3 | FR-032 | 4 | FR-050 | 4, 8, 9 |
| FR-015 | 6 | FR-033 | 4 | FR-051 | Reconcile |
| FR-016 | 6, 7 | FR-034 | 4, 5 | FR-052 | 5 |
| FR-017 | 6 | FR-035 | 7 | FR-053 | 1, 10 |
| FR-018 | 6 | FR-036 | 7, 8 | | |

| AC | Slices | AC | Slices | AC | Slices |
|---|---|---|---|---|---|
| AC-001 | 1 | AC-017 | 4 | AC-033 | 7, 8 |
| AC-002 | 4, 10 | AC-018 | 4 | AC-034 | 7 |
| AC-003 | 2 | AC-019 | 4, 5, 8 | AC-035 | 5, 7 |
| AC-004 | 1, 10 | AC-020 | 4 | AC-036 | 4, 8, 9 |
| AC-005 | 2 | AC-021 | 4 | AC-037 | 1 |
| AC-006 | 2 | AC-022 | 4 | AC-038 | 1, 6 |
| AC-007 | 2 | AC-023 | 4 | AC-039 | Reconcile |
| AC-008 | 5 | AC-024 | 4 | AC-040 | 3, 10 |
| AC-009 | 3, 5 | AC-025 | 4 | AC-041 | 10 |
| AC-010 | 3 | AC-026 | 4 | AC-042 | 5 |
| AC-011 | 3 | AC-027 | 4 | AC-043 | 5, 8 |
| AC-012 | 3 | AC-028 | 4 | AC-044 | 4 |
| AC-013 | 3 | AC-029 | 4 | AC-045 | 7 |
| AC-014 | 4, 6 | AC-030 | 4 | AC-046 | Reconcile |
| AC-015 | 6, 7 | AC-031 | 4, 5 | AC-047 | 5 |
| AC-016 | 6 | AC-032 | 7 | AC-048 | 1, 10 |

### Planned checks by slice

| Slice | Checks |
|---|---|
| 1 | UT-T1, GT-X1, MV-01, MV-13, MV-14 |
| 2 | UT-R6, GT-D5, GT-D6, MV-02, MV-03, MV-04 |
| 3 | UT-D1, UT-D2, UT-D3, GT-D1, GT-D3 |
| 4 | UT-R1, UT-R2, UT-R3, UT-R4, UT-R7, IT-R1 to IT-R9, GT-R1, GT-R2, GT-R3 |
| 5 | GT-D2, MV-05, MV-06 |
| 6 | UT-R5, GT-D4, GT-D8 |
| 7 | GT-D7, MV-07 |
| 8 | MV-08, MV-09 |
| 9 | CP-6 outcome |
| 10 | MV-11, MV-12, MV-15 |
| Reconcile | MV-10 |

No `SC-*` scenario is planned (plan §6.1), so none is mapped.

## Revision log

- **Revision 1 (2026-12-16):** the initial breakdown.
- **Revision 2 (2026-12-16):** applies the Product Owner's two clarifications given with the Tasks approval. No slice, requirement, check or checkpoint changed.
  1. The Documentation freeze begins immediately after the import succeeds in slice 2. The later import commit records that event.
  2. In slice 10, one successful full test run is sufficient when no relevant change follows it.

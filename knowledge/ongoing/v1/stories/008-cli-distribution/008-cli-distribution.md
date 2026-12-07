# 008-cli-distribution

- **Name:** CLI Distribution Readiness
- **Version:** v1
- **Status:** Reconciled / Closed

## Relevant tags

- `+product/cli.md`
- `+product/project-initialization.md`
- `+product/project-adoption.md`
- `+product/project-validation.md`
- `+product/methodology-updates.md`
- `+product/agent-integrations.md`
- `+methodology/distributed-methodology.md`
- `+technical/workspace-architecture.md`
- `+technical/build-and-tooling.md`
- `+technical/project-initialization.md` (the exclusive hard-link publication technique reused by the packing command)
- `+testing/test-infrastructure.md`
- `+technical/distribution.md`
- `+product/distribution.md`

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (revision 3 approved 2026-12-07) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (revision 2 approved 2026-12-07) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped (approved by the Product Owner, 2026-12-07: no interactive UI) | |
| 4. Tasks | Completed (approved 2026-12-07) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (all 8 parent slices complete and verified) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **2026-12-07: Reconcile is `Completed` and the Story is `Reconciled / Closed`** (`/rdd-reconcile`, default mode). All 24 FR, 25 AC and 6 SC are Implemented (FR-006 and AC-006 are Changed by approved decision D-1); Fundamental updated (new `technical/distribution.md` and `product/distribution.md`, and the documents listed in `04-reconcile.md` §5); Issue `Q-004` is Resolved, `Q-003` stays Open; no new Issue and no Release Blocker. Verification is local only (macOS arm64 and Linux aarch64 containers); nothing is published, committed or pushed. Raw evidence and the final tarball stay outside the repository until the Product Owner's decision. Closure is not release approval. Where an earlier entry says Implement or Reconcile is in progress, this entry supersedes it.
- **2026-12-07: the Product Owner accepted the completed implementation and approved the four recorded interpretations. A final full `npm test` against the final candidate passed (exit 0, 2,328 of 2,328; fingerprint `bfa96a9de7ba` / `dirty:3e0037ec5938`; artifact SHA-256 `5f5e5be2…fe46` unchanged). Directions for `/rdd-reconcile` (not started): review `Q-004` for resolution from its recorded evidence; keep `Q-003` Open; distinguish historical implementation attempts from the final verified state in Fundamental; keep the raw evidence and the final tarball outside the repository until the Product Owner decides after Reconcile; do not commit, push or publish.**
- **2026-12-07: Implement is `Completed`: all eight parent slices are complete and verified; the final candidate `rdd-toolkit-0.0.0.tgz` (SHA-256 `5f5e5be2f83c34afbb090ad0077a61ffd9f60c1a64a4553d45af405704e0fe46`) passed every gate with independently observed exit statuses bound to that digest, and its sanitized evidence bundle is tracked in `evidence/5f5e5be2f83c34afbb090ad0077a61ffd9f60c1a64a4553d45af405704e0fe46/` (raw copy outside the repository until Reconcile).** `Q-004` stays Open for Reconcile's review; `Q-003` is disclosed. Nothing is committed, pushed or published. Next stage: `/rdd-reconcile`, not started. Details in `03-implementation-log.md`.
- **2026-12-07: Slice 7 (acquisition, multi-Node and Linux run) is complete.** The acquisition entry is separate and unused by any test; the rehearsal ran three Node versions on macOS and three Linux containers (full, 42 checks each) against a rehearsal candidate, without evidential status. Standard gate: 697 of 697. Next: slice 8.
- **2026-12-07: Slice 6 (the npm refusal probe under enforced network isolation) is complete** after the circuit-breaker stops and the Product Owner's directions (full history in `03-implementation-log.md`). Standard gate passed: 691 of 691. Implement is `In Progress`; next slice 7.
- **2026-12-07: slice 6, attempt 4: the corrected safeguard tests pass (33 of 33). The complete standard gate then failed once (690 of 691): an `evidence.test.ts` test that replaces the run list lacks the attempted-verification record that the tightened Linux not-verified rule now requires (a test defect). Per the instruction, control is returned to the Product Owner; slice 6 is not complete and slices 7 and 8 are not started.** Details and the proposed fix in `03-implementation-log.md`.
- **2026-12-07: after the Product Owner's direction, slice 6's correction was applied and confirmed (the root cause of the earlier failures is confirmed by a targeted diagnostic and fixed: 32 of 33 safeguard tests pass), but one stand-in test still fails (attempt 3), a defect of the stand-in itself, so the circuit breaker returns control to the Product Owner. Implement stays `Awaiting Approval`; slices 7 and 8 are not started.** The consistency gate was also tightened as directed (a Linux not-verified claim needs an attempted-verification record with its explicit reason). Details in `03-implementation-log.md`.
- **2026-12-07: Implement is `Awaiting Approval`: the 2-strike circuit breaker stopped slice 6 (the npm refusal probe).** Slices 1 to 5 are complete and verified. In slice 6 the probe stand-in tests of `safeguard.test.ts` failed in attempt 1 and again in attempt 2 (the probe child ends with status 1 before reporting). Root-cause hypothesis: Node's permission model needs the script path argument passed as a real path (the stand-in lives under `/var/folders`, reached through the symbolic link `/var`); the real probe passed in a by-hand rehearsal under `sandbox-exec`. Nothing further was attempted; slices 7 and 8 are not started. Details, the attempt history and the proposed one-line fix are in `03-implementation-log.md`. Nothing is committed, pushed or published.
- **2026-12-07: Slice 5 (gates, evidence bundle, statement grammar, consistency gate) is complete.** Standard gate: attempt 1 had one code defect and one guard defect, attempt 2 passed (652 of 652). SC-006 passes. Details in `03-implementation-log.md`.
- **2026-12-07: Slice 4 (installed-package verification and the migration of the 19 contracts) is complete.** The two old installation test files were removed last, after the traceability check. Full `npm test` after the removal: 2254 of 2254 passed. SC-001 to SC-003 pass. The `Q-004` evidence is identified in the log (status unchanged: Open). Details in `03-implementation-log.md`.
- **2026-12-07: Slice 3 (the packing command) is complete.** Full gate: attempt 1 had four test-defect failures (fixed, no product change); attempt 2 passed (552 of 552 for the affected workspaces). SC-004 and SC-005 pass. The root package is renamed `rdd-toolkit-repository` without a version. Measured: full `npm test` 6 min 8 s (existing `apps/cli` suite 313 s; `tools/distribution` 13 s). Details in `03-implementation-log.md`.
- **2026-12-07: Slice 2 (assembly: a verified staged candidate) is complete.** Standard gate passed on the first attempt (514 of 514 recorded; each command's exit status read on its own). A real candidate stages in about one second and verifies (96 entries, closure step added to `verify`). Details in `03-implementation-log.md`.
- **2026-12-07: the Product Owner approved the inventory (all 96 entries) and review points 1 to 5, 7 and 8; point 6 was changed (the broad `studio`/`sandbox` name-prefix rules and the `reporter`, `tools` and `scripts` segment rules were removed, with precise targeting and the inventory as the primary allow-list). The Slice 1 gate was repeated and passed (478 of 478; each command's own exit status recorded). Slice 1 is `[x]` and Implement is `In Progress` (1 of 8 parent slices complete).** The inventory file is byte-unchanged. Where the entry below says Implement is `Awaiting Approval`, this entry supersedes it.
- **2026-12-07: Implement is `Awaiting Approval` at the mandatory Product Owner gate of slice 1: review of the complete distribution inventory.** Slice 1's four sub-slices are coded and its Standard gate passed (build, typecheck and lint each exit 0; `npm test` for `tools/distribution` and `tools/methodology` exit 0, 476 of 476 recorded; one earlier attempt had four test-defect failures, fixed and rerun once). The parent checkbox stays unchecked until the inventory is approved. **Slice 2 does not begin without the Product Owner's explicit approval of the inventory.** The inventory (`tools/distribution/contract/inventory.json`, 96 entries) and its sibling contract files are presented in `03-implementation-log.md`, with the points to confirm. No product code changed; nothing is committed, pushed or published. `Q-004` stays Open.
- **2026-12-07: the Product Owner approved `03-tasks.md`: the eight parent slices, the dependency order, the parent-level verification gates and the test migration strategy (the 19 contracts, the two old files removed last in slice 4). Tasks is `Completed`.** This means the breakdown is approved, not that any implementation checkbox is complete. Every approved specification requirement, architectural decision and safety condition (C-1 to C-10, S-1, S-2) is preserved unchanged. Next stage: `/rdd-implement`, not started. Where the entry below says Tasks is `Awaiting Approval`, this entry supersedes it.
  - **Mandatory stop condition (Product Owner, 2026-12-07):** slice 1 ends at the Product Owner's review of the **complete distribution inventory** (`inventory.json` and its sibling contract files). **Slice 2 must not begin without the Product Owner's explicit approval of that inventory.** The inventory is the independent contract of FR-007 and is never adjusted to fit a build.
  - `Q-004` stays **Open** until Reconcile; its evidence is produced in slice 4 and reviewed there.
  - Nothing is committed, pushed or published.
- **2026-12-07: `03-tasks.md` drafted by `/rdd-tasks` (eight parent slices); Tasks is `Awaiting Approval`.** Next stage after approval: `/rdd-implement`, not started. No product code was changed and nothing is committed, pushed or published. Breakdown as drafted (plan §8's six boundaries kept in order and refined into eight; the refinement is the **sequencing decision for approval**):
  1. Contract, strict archive reader and content verification (new `tools/distribution`; the hand-authored contract, with the Product Owner's review of the inventory inside this slice).
  2. Assembly: a verified staged candidate (emission, specifier rewrite, module-graph closure, generated `package.json`).
  3. The packing command: staging, the non-replacing publication point, honest post-publication outcomes, signals, concurrency, root rename and convenience script (SC-004, SC-005).
  4. Installed-package verification inside `npm test` and migration of the 19 installation contracts, with the two old test files removed last (SC-001 to SC-003).
  5. Gates, evidence bundle, statement grammar and consistency gate (SC-006).
  6. The npm refusal probe under enforced network isolation (S-1).
  7. Acquisition, multi-Node and Linux container runs: tooling and rehearsal (non-evidential).
  8. Finalization: final candidate, every gate bound to its SHA-256, tracked evidence bundle; no commit.

  Dependencies: 1 → 2 → 3 → 4; 5 and 6 each need 4; 7 needs 4, 5, 6; 8 needs all. Coverage checked: all 24 FR, 25 AC and 6 SC are assigned to parent slices. Gates sit at the parent level only; no Show-Runner applies (none configured, no UI). `Q-004` stays Open; its evidence is produced in slice 4 and reviewed at Reconcile.
- **2026-12-07: the Product Owner approved specification revision 3 and plan revision 2**, including C-1 to C-10 and the three additional decisions (the FR-006 correction, tracked evidence, the omission of the three type-only modules). **Specify and Plan are `Completed`; Sandbox stays `Skipped`.** The approval carried two conditions, applied as written:
  - **S-1:** the npm refusal probe executes only under independently enforced OS-level network isolation, shown effective by a positive control (`sandbox-exec` on macOS; `--network none` in the Linux container), in addition to interception and process restrictions, with the registry set to the unroutable `192.0.2.1`. Without effective isolation the probe is not executed: static verification of `private: true` plus inspection of the installed npm implementation (read, never executed) stand, with the reduced evidence documented. No publication command is ever executed. Applied in `01-spec.md` AC-006 and edge cases and in `02-plan.md` §4.11, §7.2 and §7.5.
  - **S-2:** explicit authorization (constitution §8) to retain **sanitized** primary verification records under `evidence/<sha256>/` in this Story folder, with the approved substitutions and the 5 MiB limit. It does not extend to tarballs, binaries, credentials or unsanitized records. Applied in FR-021 and plan §4.10.

  Where earlier entries say Specify or Plan is `Awaiting Approval`, this entry supersedes them. Next stage: `/rdd-tasks`, not started. No product code was changed, and nothing is committed, pushed or published.
- **2026-12-07: Product Owner decisions on plan revision 1 (approved):** D-1 Option 1 (keep `"private": true`; a static check plus a fail-closed npm refusal probe; never a publish command); D-2 (root renamed `rdd-toolkit-repository`, no `version`); D-3 (migrate the 19 installation test contracts); interpretations I-1 to I-3; Sandbox **Skipped**. The Product Owner also set **conditions C-1 to C-10** and asked for specification revision 3 and plan revision 2.
- **2026-12-07: specification revision 3 and plan revision 2 written; both `Awaiting Approval`.**
  - **Specification revision 3** changes, with identifiers preserved and no requirement removed: FR-002 (post-publication outcomes, ownership, interference and SIGKILL limits), FR-005 (root rename), **FR-006 (consequential correction: refusal before any upload, with the observed npm limits disclosed)**, FR-017 and FR-018 (exact platform evidence; the image's npm), FR-020 (finalize and fingerprint, no commit), FR-021 (separate build and pack statuses; **tracked final evidence in `evidence/<sha256>/` in this Story folder, which by approval is the constitution §8 authorization**), FR-022 (19 contracts, removal after verification, fixture ownership), FR-024 (checksum separate from signature), the matching AC-002, AC-005, AC-006, AC-017, AC-018, AC-020, AC-021, AC-022 and AC-024, and edge cases. Its §12 maps C-1 to C-10.
  - **Plan revision 2** adds:
    - module-graph roots (the executable `bin/rdd.js`; the admitted verification root `dist/index.js`; three type-only modules omitted; unnecessary or undeclared modules fail)
    - the fail-closed probe design
    - separate `build` and `pack` gates
    - the evidence bundle layout and retention
    - post-publication outcome classification and cleanup ownership
    - fixture ownership and isolation
    - platform evidence
    - checksum and signature recorded separately
    - corrected SC-006, with a digest per synthetic archive and distinct reason codes

  The architecture, scope and the six scenarios are unchanged. No product code, configuration, registry or Fundamental knowledge was changed; nothing is committed, pushed or published.
- **2026-12-07: initial plan written; Plan is `Awaiting Approval`.** [02-plan.md](./02-plan.md) proposes:
  - a new development workspace `tools/distribution` with hand-authored contract files
  - one dependency-free tarball laid out like the CLI package, with the four components vendored under `lib/` and only their import specifiers rewritten; no product code change, no bundler, no new external dependency
  - the toolchain-Node verification inside `npm test` (estimated +40–60 s wall time), with the multi-Node, Linux and acquisition runs separate and recorded
  - six scenarios SC-001 to SC-006
  - Sandbox recommended `Skipped` (no UI)

  **Decisions awaiting the Product Owner (`02-plan.md` §3):**
  - **D-1 (required, specification correction):** npm 11.19.1 does not refuse `npm publish --dry-run` for a `private` package and contacts the registry in dry-run (experiment and npm source, plan F-4), so AC-006 cannot be met as written. Recommended: keep `"private": true`, and verify it statically plus with a probe of npm's own `libnpmpublish` refusal (`EPRIVATE`) that makes zero requests. AC-006 and AC-024 would be amended with their identifiers preserved. `01-spec.md` is unchanged until approval.
  - **D-2:** rename the root package to `rdd-toolkit-repository` and drop its `version`, so a stray root `npm pack` cannot produce a second `rdd-toolkit-0.0.0.tgz`.
  - **D-3:** move every assertion of `install.test.ts` and `packaged-install.test.ts` to the distribution tarball (traced in plan §7.6) and remove the two files.
  - **Interpretations I-1 to I-3:** Linux installs use each image's npm; a `sandbox-exec` network block is attempted on macOS; the statement ships as `PLATFORMS.md`.

  No product code, configuration, registry or Fundamental knowledge was changed; nothing is committed, pushed or published.
- **2026-12-07: the Product Owner approved Specification revision 2, all clarifications K-1 to K-11 and the three verification interpretations (§12 of `01-spec.md`). Specify is `Completed`.** The approved requirements, verification boundaries (evidence kinds E1 to E4, the exact Node versions 20.19.0, 22.12.0 and 24.22.2, the Linux wording rules, the finalization order and SHA-256 binding) and publication safeguards (FR-006, FR-024, BR-11 to BR-13) are preserved unchanged. Next stage: `/rdd-plan`, not started. No product code was changed, no methodology version introduced, and nothing is committed, pushed or published. Where the entry below says Specify is `Awaiting Approval`, this entry supersedes it.
- **2026-12-07: specification revision 2 written; Specify is `Awaiting Approval`.** Revision 1 (21 FR) was drafted earlier the same day. The Product Owner approved the general direction, resolved OQ-1 to OQ-6 and gave clarifications K-1 to K-11 (below); revision 2 applies them (24 FR, 13 BR, 9 NFR, 25 AC; every FR is covered by an AC). Revision 2 is not approved until the Product Owner says so. No product code was changed, no methodology version introduced, and nothing is committed, pushed or published.
- **Decisions of the Product Owner (2026-12-07):** package name `rdd-toolkit`; candidate version `0.0.0`; verify Node 20.19.0, 22.12.0 and 24.22.2 on macOS while preserving the declared `engines` range `^20.19.0 || >=22.12.0` and explicitly disclosing every unverified version; attempt Linux verification in an isolated Docker container; keep the publication safeguard; ship no Studio content or placeholder. Official Node distributions and an official Node container image may be acquired for isolated verification, as a step separate from offline packing and verification.
- **Clarifications applied (details and locations in `01-spec.md` §12):** K-1 isolated staging, a defined atomic non-replacing publication point, never overwrite or delete pre-existing artifacts, concurrency, handled interruptions, SIGKILL limitation; K-2 the inventory is an independently reviewed contract, with archive-safety rejection of missing, unexpected, duplicate and unsafe entries; K-3 a finalization order that verifies the exact final tarball and never edits a verified artifact; K-4 toolchain separated from installed-runtime compatibility, with `npm test` gaining no network, extra-Node or Docker dependency; K-5 four evidence kinds (offline, registry isolation, filesystem trace, enforced network isolation) with claims no stronger than the evidence; K-6 the secret and path scan is bounded pattern detection; K-7 existing coverage preserved, duplication avoided, Plan to estimate durations and propose a structure; K-8 a realistic Studio extension contract; K-9 Linux checks classed as passed, failed or excluded, incomplete verification never called full; K-10 independent exit statuses and SHA-256 binding for every mandatory gate; K-11 `Q-004` stays Open and the stale README stays outside this Story.
- **Open questions:** none. Three interpretations are flagged in `01-spec.md` §12 for the Product Owner to correct on review.
- **Issue pointers:** `Q-004` stays **Open**: FR-013 produces its missing evidence, to be verified and reviewed during Reconcile, and this Story does not change its status. `Q-003` is unaffected and appears only as a known limitation in the shipped statement (FR-020). No Release Blocker or Known Behavior applies.

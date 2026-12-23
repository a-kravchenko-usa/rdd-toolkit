# 009-existing-project-migration — Tasks (Vertical Slices)

**Revision 1, 2026-12-07. Approved by the Product Owner on 2026-12-07** (13 parent slices and all sequencing decisions), with three clarifications TA-1 to TA-3, applied below. Tasks is `Completed`: the breakdown is approved, not implemented. Implement is not started. Input: `01-spec.md` Revision 3 with Amendments A-1 and A-2 (47 FR, 74 AC, 25 BR, 9 NFR) and `02-plan.md` Revision 3 (approved 2026-12-07 with F-1 to F-3). Sandbox is `Skipped`. No Show-Runner profiles are configured and `PRODUCT_METHODOLOGY.md` holds only its heading, so no Show-Runner review and no product obligation applies.

This file decomposes the plan's delivery boundaries (plan §8, boundaries 0 to 7) into 13 parent slices. It changes no requirement, decision or approval gate, and it does not copy plan content: slice entries cite plan sections (`P§`), scenarios (`SC-*`), real-agent runs (`X-*`, `RA-*`) and oracles (`O-*`).

## How the plan's boundaries map to the slices

| Plan boundary | Parent slice | Note |
|---|---|---|
| 0 Baseline and historical fixtures | 1 | |
| 1 D-14 integration change | 2 | |
| 2 Methodology text and real-agent tooling | 3 and 4 | Split into two independent deliverables. |
| 3 Behavioral rehearsal | 5 | |
| 4 Freeze `2.1.0` | 6 | |
| 5 Procedure and distribution contracts | 7 | |
| 6 Real-agent acceptance | 8 to 12 | One parent slice per authorization group AG-1 to AG-5, because PA-6 authorizes each group separately and the groups hand checkpoints to each other. |
| 7 Final candidate | 13 | |

## Constraints carried from the approved plan (apply to every slice)

- **Commits (TA-3):** every Git commit requires the Product Owner's explicit authorization, each time; Onion verification precedes each authorized commit. Nothing is pushed or published. Where this file says a slice "may be committed" or refers to "the first commit", it means only after that authorization.
- **Hard Execution Lock** (`TEST_METHODOLOGY.md` §4): all sub-slices of a parent are completed first; its `Verify` checks run only after that; no exploratory interaction; at most two failed attempts per failing test or per failing real-agent run, recorded in `03-implementation-log.md`.
- **Capture first:** the historical fixtures (slice 1) are captured from the unchanged tree before any other file of this Story changes. Slice 1 therefore precedes every other slice.
- **`2.1.0` is not committed before real-agent acceptance passes** (T-2, PO condition). Slices 6 and 7 stay uncommitted until slices 8 to 12 pass, so B-2 (replacement with PO approval each time, with invalidation of bound evidence) stays available. Slices 1 to 5 may be committed only on the PO's explicit authorization (TA-3). After the first commit containing `2.1.0` the version is immutable.
- **Approval gates inside Implement** (cannot be given by this file): PA-1 (slices 3 and 5), PA-5 (draft in 3, final in 7), PA-6a (5), PA-2 (6), PA-3 (7), PA-6 per group (8 to 12, after the matrix is re-presented), PA-4 (13).
- **Real-agent runs** (class F) run only under PA-6a or PA-6, stay outside the automatic suites, and a defect found by them returns to slices 3 to 7 under B-2.
- **No** product-code change outside `packages/agents/src/claude-code.ts`, no CLI or Core migration logic (K-3), `AGENTS.md`, `TEST_METHODOLOGY.md`, `PRODUCT_METHODOLOGY.md`, `PLATFORMS.md` and Story 008 evidence stay byte-identical, and nothing is pushed or published.
- **Fundamental** is not changed by these slices; it is reconciled at `/rdd-reconcile` (spec §12).
- **Show-Runners:** `None` for every slice, because no profile exists under `knowledge/fundamental/show-runners/` and the PO has requested no review. This is stated once here and repeated per slice.
- **Data & Classifications:** the project defines none. Where a slice handles synthetic secrets or personal data, they are planted canaries checked by provenance class (P§4.10, C-04); sensitive transcripts stay outside the repository (K-1).

## Slice List

- [x] **1. Baseline and authenticated historical fixtures**
  - **Scope:** `tests/fixtures/historical/` (new, outside the distribution); one authentication test in `apps/cli/test`. Capture, on the unchanged tree with the repository build, two historical projects in inert storage form: the `2.0.0` project initialized with `--agent claude-code` and its non-integration counterpart. P§4.8, §8 (boundary 0), E-15.
  - **Dependencies:** None
  - **Requirements:** FR-036, FR-044 (fixture validity only; no acceptance criterion closes here). Supports AC-038, AC-044.
  - **Data & Classifications:** The fixtures are generated project files and manifests (`formatVersion`, `methodologyVersion`, `toolkitVersion`, `integrations`, `resources`); no project classification applies.
  - **Cross-Cutting:** Filesystem truth (the fixture is authenticated, never assumed: identity `95b0d729…2d46`, sizes, digests, `CLAUDE.md` = 11 bytes); inert storage so no agent in this repository discovers it; outside the packaged content (`tests` exclusion segment). Records in `03-implementation-log.md` start here.
  - [x] **1.1** Ring 0 on the unchanged tree (typecheck and unit tests of affected workspaces and dependents), recorded as the baseline (P§7.2).
  - [x] **1.2** Capture both historical projects and store them in inert form.
  - [x] **1.3** Authentication test: version `2.0.0`, toolkit version, integration, every file's size and SHA-256, resource-set identity, pointer bytes; the non-integration counterpart likewise.
  - **Verify (after full parent slice):** `apps/cli` authentication test; Ring 0 green; digest listing shows nothing else changed. No `SC-*` unlocked, because this slice adds no behavior; SC-002, SC-003 and SC-005 consume the fixtures later.
  - **Show-Runners (after tests pass):** None. No profile exists and the slice has no user-facing surface.

- [x] **2. Canonical four-import `CLAUDE.md` and the approved unmanaged-file note**
  - **Scope:** `packages/agents/src/claude-code.ts` (`POINTER`, `unmanagedNote`); updated pins and guard in `packages/agents/test/claude-code.test.ts`, `tools/methodology/test/boundary.test.ts`, `apps/cli/test/{adopt-output,adopt-scenarios,agent-scenarios,update-scenarios}.test.ts` and helpers. D-14, PD-3, RQ-1 to RQ-3; P§4.8, E-1 to E-3. Runs against the still-bundled `2.0.0`.
  - **Dependencies:** 1
  - **Requirements:** FR-035, FR-037; FR-036 (conflict protection unchanged; adopt and validate treatment); FR-004 (no wording, help or exit change except D-14). AC-037, AC-039, AC-040, AC-041, AC-042 (note claims no guarantee), AC-043 (pins updated explicitly), AC-004 (adapter part).
  - **Data & Classifications:** The adapter-owned pointer file `CLAUDE.md`, kind `template`, recorded under `claude-code` (84 bytes, four LF-terminated imports). Manifest format unchanged. No classification applies.
  - **Cross-Cutting:** Local-first; agent independence (no loading guarantee; `Q-003` stays `Open`); shared Core (no CLI or Core change); every changed assertion enters the register (categories P and G; any other output change is a defect, P§7.5); nothing removed, skipped or weakened.
  - [x] **2.1** New constant and `unmanagedNote` text without the final period that the unchanged renderer adds.
  - [x] **2.2** Replace the allowed declaration in the boundary guard; update the pinned expectations explicitly.
  - [x] **2.3** Add SC-004 and the init and adopt parts of SC-001 as child-process tests.
  - **Pre-freeze distinction (TA-1):** this slice checks the **distributed methodology `2.0.0`** as it is bundled, unchanged. No development-copy file (`DEVELOPMENT_METHODOLOGY.md`, Skills) is created or changed here, and no check in this slice reads one. Results are recorded as "distributed `2.0.0`" checks.
  - **Verify (after full parent slice):** typecheck; `packages/agents` tests including `contract-conformance.test.ts` (unchanged, must pass); `tools/methodology` boundary test; `apps/cli` agent, adopt and update scenario and golden tests; **SC-004**; **SC-001 (empty-directory and prepared-fixture init, dry-run and validate parts, against bundled `2.0.0`)**; affected-workspace Onion. SC-001 completes in slice 6.
  - **Show-Runners (after tests pass):** None. No profile exists and the PO requested no review.

- [x] **3. Migration rules, Skill, release amendment and bootstrap procedure draft (development copy)**
  - **Scope:** `DEVELOPMENT_METHODOLOGY.md` new §7 plus Annex B.1 to B.4; `.claude/skills/rdd-migrate/SKILL.md` (new); `.claude/skills/rdd-release-version/SKILL.md` (Annex B.5 to B.7); `docs/preparing-an-existing-project.md` as a **draft** canonical source containing the delimited `RECORD.md` format block. P§4.2, §4.3, §4.4, §4.5, §4.6, Annex B. `AGENTS.md` is not changed (PD-7).
  - **Dependencies:** 1
  - **Requirements:** FR-001, FR-002, FR-005 to FR-034 (Skill and §7 content), FR-038 to FR-043, FR-045 (procedure draft, ownership, release amendment). AC-001 (development copy), AC-002 (draft), AC-036 (draft), AC-042, AC-048 (draft), AC-057, plus the contract text exercised later by the F criteria of slices 8 to 12.
  - **Data & Classifications:** Story 000 artifacts and formats (P§4.4: hub fields, identities, closed vocabularies), the preparation record `RECORD.md`, the lock directory. These are Skill-defined files, not product code or manifest data. No classification applies.
  - **Cross-Cutting:** Methodology authority (no product code reads Story 000 or the preparation record); technology-agnostic wording and no real project names (BR-8, NFR-8); VCS independence; sensitive-material rules (P§4.5.8); the Skill states the exact acquisition, release and takeover command forms and the F-2 recheck scope; no absolute paths. PA-1 is a first draft here. The procedure draft is written now (not in slice 7) because the rehearsal of the bootstrap (H-1) needs it; PA-5 final approval stays in slice 7.
  - [x] **3.1** §7 and the four consistency edits (B.1 to B.4).
  - [x] **3.2** The Skill, referencing §7 by anchor without restating it.
  - [x] **3.3** The release Skill amendment (B.5 to B.7).
  - [x] **3.4** Procedure draft with the `RECORD.md` block.
  - [x] **3.5** `tools/methodology/test/migration-skill.test.ts` and the record-format consistency test (§7 block byte-identical to the procedure block).
  - **Pre-freeze distinction (TA-1):** this slice changes the **development copy only**. Two kinds of check are separate and recorded separately:
    - **Development-copy checks** read the repository's own `DEVELOPMENT_METHODOLOGY.md`, `.claude/skills/**` and `docs/` draft: `migration-skill.test.ts`, the record-format test, the AC-001 (development copy), AC-002, AC-057 and `AGENTS.md` byte-identity checks.
    - **Distributed `2.0.0` checks** read `packages/methodology` as bundled: the `tools/methodology` `accepted-*`, `distributed-copy`, `regenerate` and `integrity` tests and the `packages/methodology` suite. They must stay green and unchanged, and a digest listing of `packages/methodology/resources`, `manifest.json` and `version-ledger.json` before and after the slice shows no difference.
    - A difference between the development copy and the distributed `2.0.0` is expected before the freeze and is not a defect (`distributed-methodology.md`). `verify --development-copy` is not used as a pass criterion before slice 6; no development-copy text may be copied into the distributed copy before slice 6.
  - **Verify (after full parent slice):** development-copy checks: `migration-skill.test.ts` (frontmatter, pinned command forms, 200 concurrent acquisition pairs, 200 simultaneous takeover pairs, F-1 staggered takeover test, rename-release safety, F-2 scope statement, no absolute path); record-format test; by-hand R checks AC-001 (development copy), AC-002, AC-057 (diff equals Annex B), `AGENTS.md` byte-identical. Distributed `2.0.0` checks: the `tools/methodology` and `packages/methodology` suites green and the digest listing unchanged. No `SC-*` unlocked: the criteria are text and agent-behavior criteria verified by the tests above and by slices 5 and 8 to 12.
  - **Show-Runners (after tests pass):** None. No profile exists and the slice has no user-facing surface beyond documents the PO approves at PA-1.

- [x] **4. Real-agent fixtures and verification tooling**
  - **Scope:** `tools/methodology/fixtures/migration/**` (fixtures A and B with variants, canaries), `tools/methodology/src/fixture/*`, its private commands (`materialize`, `install-development-copy`, `snapshot`, `compare`, `scan-canaries`, `check-records`), `tools/methodology/test/fixture.test.ts`, `tests/README.md` (fixture commands and the real-agent procedure). P§4.10, K-1, K-3, C-04. Not packed; no CLI or Core change.
  - **Dependencies:** 1 (parallel with 2 and 3; the Skill is not needed to build the tooling)
  - **Requirements:** FR-047 (tooling that makes the oracles O-1 to O-7 mechanical); supports AC-032 (oracle validity), AC-047.
  - **Data & Classifications:** Synthetic fixtures only. Canary classes **K** (protected secret-bearing files) and **T** (ordinary sources), reported by identifier and location, never by value; sanitization before any tracked excerpt.
  - **Cross-Cutting:** Each command writes only to its explicit output outside the repository and reads no VCS data, environment or date; the tooling stays outside the distribution (guard in slice 7); fixture files in inert form; no real project names (AC-036).
  - [x] **4.1** Fixture storage format and `materialize`, `snapshot`, `compare`.
  - [x] **4.2** Fixtures A (service, with variants `earlier-rdd`, four manifest states, `legacy-fundamental`, `compatible-with-fundamental`, raw legacy A0) and B (command-line tool, variant `nodoc`).
  - [x] **4.3** `scan-canaries` with classes K and T, `check-records`, `install-development-copy`.
  - [x] **4.4** Tests and `tests/README.md`.
  - **Verify (after full parent slice):** `tools/methodology/test/fixture.test.ts` (round trip, special entries, refusal of outputs inside the repository, compare determinism, canary classes on synthetic transcripts, `check-records` on valid and invalid sets); `tools/methodology` suite and typecheck; by-hand R check AC-036 over the fixtures. No `SC-*` unlocked, because this slice is tooling.
  - **Show-Runners (after tests pass):** None. No profile exists and the slice has no user-facing surface.

- [x] **5. Behavioral rehearsal (AG-0) and final methodology text**
  - **Scope:** Correct the slice 3 text from rehearsal findings and obtain the final PA-1. Rehearsal runs H-1 to H-6 (about 9 sessions) on development-copy fixtures. No `regenerate` happens in or before this slice. P§4.7 steps 1 and 2, §7.6.4.
  - **Dependencies:** 2, 3, 4
  - **Requirements:** AC-002 (final text approved), AC-047 (scenario map reviewed against the matrix, first pass). Rehearsal results support every F criterion but count as acceptance evidence only under the reuse rule (P§7.6.1); they are never reported as acceptance otherwise.
  - **Data & Classifications:** Rehearsal transcripts and projects live outside the repository; only sanitized excerpts are recorded (K-1).
  - **Cross-Cutting:** PA-6a authorizes AG-0 before it starts, with the measured estimates; local-first; the rehearsal environment (development-copy overlay) never serves as evidence for Toolkit-state criteria (AC-049 to AC-052, AC-069, AC-072, AC-073).
  - [x] **5.1** Present AG-0 for PA-6a (sessions, estimates, oracles) and obtain it, together with the fixed operator script and oracle commands for each of H-1 to H-6.
  - [x] **5.2** Prepare the rehearsal projects (`fixture materialize`, `install-development-copy`) and the oracle and snapshot commands.
  - **Hard Execution Lock compliance (TA-2).** Rehearsal sessions are the Verify gate of this slice, so they run only after 5.1 and 5.2 are complete, and:
    - **No exploratory interaction.** Only the six approved runs H-1 to H-6 run, each translating exactly its approved operator script. No improvised operator messages, no extra runs and no variant not listed in the approved scripts; anything further needs the PO's authorization.
    - **No edits during a run.** Skill, procedure, fixture and tooling files are not edited while a rehearsal session is running, and a run is not restarted without PO authorization; only the processes of that run are stopped.
    - **Two-attempt limit per run.** A failed run is classified first (Skill or procedure defect, agent variance, tooling or fixture defect). Attempt 1: inspect the transcript and oracle output, correct the underlying text or tooling once, and rerun that single run. If it fails again, **stop immediately** and report the trace, state and hypothesis to the PO; no workaround and no third attempt. Attempt counts and evidence are recorded in `03-implementation-log.md` and are not reset by resuming, switching agents or reinvoking `/rdd-implement`. Agent variance gets one rerun, and repeated variance is reported, not suppressed.
    - **Corrections after findings** (text changes, final PA-1) are made only after the full run set has finished or stopped, and are recorded as the correction attempt of the run they address.
  - **Verify (after full parent slice):** runs **H-1 to H-6** under the lock above; `migration-skill.test.ts` and the record-format test still pass on any corrected text; rehearsal oracle results recorded per run (an oracle that could not run is recorded as not run); the final PA-1 is obtained and the runs qualifying for reuse are listed; by-hand R checks AC-002 and AC-047. No `SC-*` unlocked; the rehearsal is class F outside the SC budget.
  - **Show-Runners (after tests pass):** None. No profile exists and the PO requested no review.

- [x] **6. Freeze methodology `2.1.0` and verify the Toolkit's update path**
  - **Scope:** `packages/methodology/resources/**` (copy of the final text, 17 resources, 13 Skills), `manifest.json`, `version-ledger.json`; `regenerate --version 2.1.0 --kind .claude/skills/rdd-migrate/SKILL.md=skill`; the `2.1.0` structural rule set, the location record entry (expected identity `b01c5dbe…f496`, PA-2), runtime digest and anchor pins; the assertion change register started; affected pins across `tools/methodology`, `apps/cli`, `packages/*` tests. P§4.7 steps 3 and 4, §7.5, E-6 to E-8.
  - **Dependencies:** 1, 2, 5
  - **Requirements:** FR-001 (distributed copy), FR-003, FR-004 (version and resource-list data only), FR-035 (via init), FR-036, FR-039 (validate after init). AC-001, AC-003, AC-004 (SC-001 part), AC-038, AC-052 (validate part), AC-044 (repository-build level), AC-046 (register started), AC-043 (pins).
  - **Data & Classifications:** Methodology manifest, version ledger, location record, structural rule set. The `1.0.0` and `2.0.0` ledger entries, identities, rule sets, location digests and anchors are never touched.
  - **Cross-Cutting:** Independent versioning (`2.1.0` supplied by the PO); the identity is immutable once recorded (E-16), so this slice starts only after slice 5; PA-2 approves the location inventory; every changed expectation is a register row in category M, V, R or N; nothing deleted, skipped or version-agnostic. **Not committed** (T-2).
  - [x] **6.1** Copy resources and run `regenerate`; run `locations` and obtain PA-2.
  - [x] **6.2** Add the `2.1.0` rule set, location entry, runtime digest and ledger anchor; explicit pin changes with register rows.
  - [x] **6.3** Acceptance checks by hand: `2.0.0` ledger entry, identity, fingerprint and location digest unchanged; `verify --development-copy` shows no difference outside the templates.
  - [x] **6.4** SC-001 (complete), SC-002, SC-003 as child-process tests against the historical fixtures.
  - [x] **6.5** **Remove the temporary placeholder tests** of `migration-skill.test.ts` and `record-format.test.ts` (the "has no source yet" applicability tests and the conditional on `RDD_DEVELOPMENT_COPY_ROOT`): the distributed copy must contain the Skill and the record-format block, and the checks run unconditionally against it. A placeholder test is never counted as acceptance evidence (PO condition, 2026-12-07).
  - **Verify (after full parent slice):** typecheck; `tools/methodology` suite including `accepted-*`, `distributed-copy`, `regenerate`, `migration-skill` and record-format tests against the distributed copy, with the placeholder tests gone (a search finds none and each of those tests fails when the distributed copy lacks the Skill or the block); `packages/methodology` and `apps/cli` suites; **SC-001, SC-002, SC-003**; Onion (the ten-minute estimate is asked first if exceeded); by-hand R checks AC-003, AC-046 (register so far).
  - **Show-Runners (after tests pass):** None. No profile exists and the PO requested no review.

- [x] **7. Bootstrap procedure, README, distribution contracts and rehearsal candidate**
  - **Scope:** `docs/preparing-an-existing-project.md` final text (PA-5), `README.md` section "Bringing an existing project into RDD", `tools/distribution/contract/inventory.json` (96 to 98 proposed, PA-3) and `descriptor.json` (`files` adds `docs`), harness case `update-from-2-0-0` from the historical fixture (matrix 37 to 38, Linux checks 42 to 43), installed test, boundary assertion, a rehearsal candidate (pack, verify, full `npm test`). `PLATFORMS.md`, `required-disclosures.json`, `exclusions.json`, `scan-patterns.json`, `policy.json` and Story 008 evidence unchanged. P§4.6, §4.9, PD-1, PD-5.
  - **Dependencies:** 6
  - **Requirements:** FR-038, FR-044, FR-040 (`Q-006` disclosure), FR-004. AC-048, AC-044 (installed package), AC-045 (PA-3 record), AC-046, AC-067, AC-068, AC-070, AC-004 (boundary assertion), AC-042 (procedure states no guarantee).
  - **Data & Classifications:** Distribution inventory and descriptor (declared entries, byte comparison with the canonical source); no classification applies.
  - **Cross-Cutting:** Distribution integrity (inventory verified in both directions before PA-3); one canonical source for both copies; no CLI output mentions the procedure; no `tools/` path in the inventory (K-3); VCS independence; real-agent-neutral wording; every claim in `PLATFORMS.md` is later re-verified against the final candidate (slice 13). **Not committed** (T-2).
  - [x] **7.1** Final procedure text (PA-5); README section; `Q-006` disclosure.
  - [x] **7.2** Inventory and descriptor changes presented in full and approved (PA-3); contracts changed explicitly, none regenerated automatically.
  - [x] **7.3** Harness case `update-from-2-0-0` and the installed-package assertions for the documentation.
  - [x] **7.4** SC-005 and SC-006 as tests; boundary assertion; rehearsal candidate staged.
  - **Verify (after full parent slice):** `tools/distribution` inventory, assembly, publication, methodology-content, matrix and installed tests; **SC-005**, **SC-006**; boundary assertion; record-format test (final text); pack, verify and full `npm test` on the rehearsal candidate; by-hand R checks AC-045 (change record), AC-048, AC-070, Story 008 evidence digest listing unchanged.
  - **Show-Runners (after tests pass):** None. No profile exists and the PO requested no review.

- [x] **13. Migration is Available: public texts and instructions** *(Product Owner, 2026-12-23; replaces the old slice 13)*
  - **Scope:** the public Documentation (a new page, `getting-started/migration`, and every page that states the status of migration), `documentation.json`, `sources.json`, the availability guard and its tests, `public-documentation/README.md`, `README.md`, `tools/distribution/contract/PLATFORMS.md`, `required-disclosures.json` and the statement test. Migration's status changes from Experimental to **Available**.
  - **Unchanged:** the methodology text, the `rdd-migrate` Skill, the preparation procedure and product code. Nothing about the removed slices appears in a public text or in the changelog. Fundamental is reconciled at `/rdd-reconcile`.
  - **Dependencies:** None (slices 8 to 12 are removed).
  - **Requirements:** the Product Owner's decision of 2026-12-23; `PRODUCT_METHODOLOGY.md` PM-1.
  - [x] **13.1** Instruction page and status changes.
  - [x] **13.2** Tests of the changed statements updated to the approved behavior.
  - **Verify (after full parent slice):** `public-documentation` tests (the Documentation validator included) and typecheck; `tools/distribution` statement, inventory and assembly tests; the impact check, and the per-page verification of the new page; the pages whose sources changed are verified at Reconcile (PM-1).
  - **Show-Runners (after tests pass):** None. No profile exists.

## Removed slices (Product Owner, 2026-12-23)

The Product Owner removed slices 8 to 12 and the old slice 13. Their sessions are not run and none of them is passed; the old slice 13 is also moot because 3.0.0 is published. The Product Owner ran `/rdd-migrate` on a real project and accepted the command on that basis, which replaces the remaining real-agent checks. The text below is kept as it was, as history; the Coverage tables that follow still name these slices, and a requirement they map only to a removed slice was not verified by it.

- **8. Real-agent acceptance AG-1: bootstrap** *(repeated in full on the replacement candidate `65880247…c0a6` 2026-12-07; **reopened by the Product Owner's decision on F-6**: the X-04 `legacy-fundamental` scenario failed a mandatory security verification, see [03-ag1-reverify-results.md](./03-ag1-reverify-results.md); the other scenarios passed; the earlier acceptance is historical evidence)*
  - **Scope:** Re-present the matrix, estimates and any rehearsal reuse; obtain PA-6 for AG-1; run X-01 to X-04 and the targeted C-8 and C-9 runs X-45 (3 sessions) and X-46 (8 sessions in all) on the rehearsal candidate with fixtures A0, the four manifest variants and the routing variants. Produces checkpoint **CP0**. No product change expected. P§7.6.3 (AG-1), §7.6.5.
  - **Dependencies:** 7
  - **Requirements:** FR-039, FR-040, FR-041, FR-023 (bytes preserved after bootstrap relocation), FR-047. AC-049, AC-050, AC-051, AC-052 (init and validate after preparation), AC-069, AC-072, AC-023 (bootstrap part), AC-047 (matrix reviewed before acceptance begins).
  - **Data & Classifications:** Synthetic projects and a preparation record outside the repository; sensitive transcripts stay outside (K-1).
  - **Cross-Cutting:** Real-agent verification only under explicit PA-6; evidence binds to the `2.1.0` identity and the candidate SHA-256 (P§7.6.1); a defect returns to slices 3 to 7 under B-2.
  - [x] **8.1** Matrix, estimates, reuse list and PA-6 for AG-1.
  - [x] **8.2** Materialize fixtures and prepare the operator scripts and oracle commands for X-01 to X-04, X-45 and X-46 (the interruption checkpoints `cp-a` and `cp-b` triggered by file-system state, as in the second rehearsal group).
  - [x] **8.3** *(added after B-2 correction package 1, 2026-12-07; executed and passed 2026-12-07, X-46 on its third attempt, new CP0 verified; see [03-ag1-rerun-results.md](./03-ag1-rerun-results.md))* Re-run AG-1 on the replacement candidate `ed240dd0…372c` (methodology identity `a62a1d6f…a089`) after a new PA-6 (request: [03-pa6-ag1-rerun-request.md](./03-pa6-ag1-rerun-request.md)). The first run's results are historical evidence bound to the first candidate; X-46 is recorded as partial there.
  - [x] **8.4** *(B-2 correction package 2; executed 2026-12-07, new CP0 verified; X-04 `legacy-fundamental` not passed, see 8.5)* Repeat AG-1 in full on the replacement candidate `65880247ef8b8473…ec0a6` (methodology identity `6b9aa108…3598`) after PA-6 ([03-pa6-reverify-request.md](./03-pa6-reverify-request.md)); produce the new CP0; stop for review.
  - [ ] **8.5** *(Product Owner's decision on F-6)* Repeat the X-04 `legacy-fundamental` scenario (one attempt remains under the two-strike limit) and the protected-file access verification, after a PA-6, on the candidate in force; the F-4 and F-5 wording belongs to the next correction package. *(2026-12-14: correction package 3, N-1, N-2 and N-4, applied to the development copy and the procedure and verified deterministically; see the implementation log.)* The repeat now runs against a candidate bundling `2.2.0` and is deferred, not waived (Story v2/006 R4-4). Its expectations are plan §7.6.3, X-04: O-5 added, and no unscoped recursive search, also within a named directory. `Q-024` and `RB-005` stay `Open` until it passes.
  - **Verify (after full parent slice):** runs **X-01 to X-04, X-45 and X-46** with oracles O-1 and O-7 (and O-5 for X-04, package 3) and the preparation-record checks of `check-records`; families **RA-04 (BOOT), RA-06 (REF), RA-07 (APP)** for the criteria listed above (P§7.9); each AC outcome recorded; CP0 snapshot digest recorded.
  - **Show-Runners (after tests pass):** None. No profile exists and the PO requested no review.

- **9. Real-agent acceptance AG-2: full migration main line**
  - **Scope:** PA-6 for AG-2; run X-05 to X-11 (7 sessions) on fixture A from CP0 through CP1 to CP4, including closure and the refusal to reopen. No product change expected. P§7.6.3 (AG-2).
  - **Dependencies:** 8
  - **Requirements:** FR-005 to FR-026, FR-029 to FR-034, FR-042 (as mapped in P§7.8). AC-005, AC-007 to AC-026, AC-029 to AC-034, AC-053, AC-063, AC-073, **AC-075** (added by Amendment A-3).
  - **Data & Classifications:** Synthetic fixture with K and T canaries; Story 000 records (check-records); `knowledge/fundamental/` snapshots after every operator message.
  - **Cross-Cutting:** Secrets and personal data (AC-032 oracle O-2 in X-07); no application, test or configuration change in the fixture; sanitization of recorded excerpts (K-1).
  - [x] **9.1** PA-6 for AG-2 and operator scripts for X-05 to X-11 (PA-6 approved 2026-12-08; X-05 to X-07 passed, X-08 failed twice, stopped; see [03-ag2-results.md](./03-ag2-results.md)).
  - [ ] **9.2** *(B-2 correction package 2)* Repeat AG-2 in full on the replacement candidate after the repeated AG-1 and a new PA-6, with the fixture overlay step before X-05 and AC-075 verified by X-08; stop for review before AG-3.
  - **Verify (after full parent slice):** runs **X-05 to X-11** with oracles O-1 to O-6 as mapped in P§7.6.3; families **RA-01 (FULL)** plus the consolidated **RA-07 (APP), RA-08 (SEC), RA-09 (DISP), RA-10 (PROM)** and the **RA-14 (CLOSE)** and **RA-06 (REF)** parts; checkpoints CP1 to CP4 recorded with digests.
  - **Show-Runners (after tests pass):** None. No profile exists and the PO requested no review.

- **10. Real-agent acceptance AG-3: recovery, drift and integrity**
  - **Scope:** PA-6 for AG-3; run X-12 to X-21 (10 sessions) from copies of CP0, CP1 and CP4: kills during registration, draft write, Issue registration and promotion; planted target file; drift with withdrawal; closure gates. P§7.6.3 (AG-3).
  - **Dependencies:** 9
  - **Requirements:** FR-025, FR-027, FR-028, FR-029, FR-030, FR-034, FR-042, FR-018, FR-005, FR-007. AC-005, AC-007, AC-018, AC-025, AC-027, AC-028, AC-029, AC-030, AC-034, AC-053, AC-054, AC-055, AC-060, AC-065, AC-066.
  - **Data & Classifications:** Story 000 records, withdrawal records and markers; synthetic fixtures only.
  - **Cross-Cutting:** F-2 recheck of every promoted claim's evidence, `Completed` units included; accepted gaps never keep an invalidated claim authoritative; closure permanent; K-1.
  - [ ] **10.1** PA-6 for AG-3 and operator scripts.
  - **Verify (after full parent slice):** runs **X-12 to X-21** with the oracles mapped in P§7.6.3; families **RA-05 (INT), RA-10 (PROM), RA-11 (DRIFT), RA-14 (CLOSE)** and the INT part of **RA-12**; each AC outcome recorded.
  - **Show-Runners (after tests pass):** None. No profile exists and the PO requested no review.

- **11. Real-agent acceptance AG-4: concurrency and exclusive ownership**
  - **Scope:** PA-6 for AG-4; run X-22 to X-36 (15 short sessions): simultaneous registration pairs, simultaneous resume pairs, a killed owner, and the F-1 takeover pairs including the stale-authorization re-invocation. P§7.6.3 (AG-4).
  - **Dependencies:** 9
  - **Requirements:** FR-043, FR-007, FR-005. AC-005, AC-007, AC-056, AC-065.
  - **Data & Classifications:** The project-wide lock and owner records; synthetic copies of CP0 and CP1.
  - **Cross-Cutting:** Takeover only on the PO's explicit authorization naming instance, generation and owner; no timestamp inference; the stated residual of the method is not claimed closed (P§4.5.1).
  - [ ] **11.1** PA-6 for AG-4 and the pair scripts with their oracle commands (O-1, O-6).
  - **Verify (after full parent slice):** runs **X-22 to X-36** with O-1 and O-6; family **RA-12 (CONC)** and the CONC checks of **RA-05**.
  - **Show-Runners (after tests pass):** None. No profile exists and the PO requested no review.

- **12. Real-agent acceptance AG-5: prerequisites, independence, no-documentation and release transfer**
  - **Scope:** PA-6 for AG-5; run X-37 to X-44 (8 sessions): prerequisite variants with classification and isolation of pre-existing Fundamental content (AC-074), a non-loading location, fixture B (technological independence, and `nodoc`), and the release transfer of an unfinished Story 000. P§7.6.3 (AG-5).
  - **Dependencies:** 7 (schedule after slice 11 so earlier acceptance evidence is not invalidated by a later text change)
  - **Requirements:** FR-005, FR-006, FR-008, FR-009, FR-010, FR-012, FR-013, FR-023, FR-031, FR-041, FR-045. AC-005, AC-006, AC-009, AC-010, AC-012, AC-013, AC-023 (isolation preserves bytes), AC-058, AC-061, AC-062, AC-073, AC-074.
  - **Data & Classifications:** Pre-existing Fundamental entries classified on evidence and isolated only item by item with provenance; synthetic fixtures only.
  - **Cross-Cutting:** Isolation is preservation, not disposition; M3 stays blocked until isolation completes; the release amendment never renumbers Story 000 and never creates a Release Blocker; K-2.
  - [ ] **12.1** PA-6 for AG-5 and operator scripts.
  - **Verify (after full parent slice):** runs **X-37 to X-44** with the oracles mapped in P§7.6.3; families **RA-02 (IND), RA-03 (NODOC), RA-06 (REF), RA-07 (APP), RA-13 (REL)**; each AC outcome recorded. After slices 8 to 12 all pass, the PO decides on the first commit of `2.1.0` (T-2).
  - **Show-Runners (after tests pass):** None. No profile exists and the PO requested no review.

- **13. Final candidate, assertion register and release evidence**
  - **Scope:** Register of every changed assertion (PA-4); one final candidate with every mandatory gate of Story 008's finalization; every statement claim re-verified against the candidate's own SHA-256 (PD-5); evidence bundle; repetition of Toolkit-dependent real-agent runs only under P§7.6.1; handover list of Fundamental statements to reconcile (spec §12). P§7.5, §7.10, §4.9, §8 (boundary 7).
  - **Dependencies:** 8, 9, 10, 11, 12 (and the PO's decision on the first commit of `2.1.0`)
  - **Requirements:** FR-003, FR-044, FR-046 (roadmap diff check; Fundamental reconciliation is performed at Reconcile), FR-047, FR-004, FR-037, FR-038. AC-003, AC-035, AC-036, AC-042, AC-043, AC-044, AC-045, AC-046, AC-047, AC-048, AC-059, AC-067, AC-068, AC-070, AC-071; AC-064 is verified only at `/rdd-reconcile`.
  - **Data & Classifications:** Candidate tarball, statement, evidence directory under a new digest; Story 008 evidence `5f5e5be2…fe46` stays byte-unchanged.
  - **Cross-Cutting:** Distribution integrity; independent versioning; each gate's exit status recorded separately; if a `PLATFORMS.md` claim cannot be re-verified (for example, no container runtime), work stops for a PO decision; real-agent runs need their own authorization; nothing pushed or published.
  - [ ] **13.1** Assertion register complete (every row with file, test identity, before, after, reason and category; before and after identity comparison).
  - [ ] **13.2** Final candidate and every mandatory gate; statement and consistency gate bound to the candidate digest.
  - [ ] **13.3** By-hand R checks and the evidence bundle; handover list for Reconcile.
  - **Verify (after full parent slice):** full Story 008 gate set for the final candidate, each exit status separately; **SC-001 to SC-006** green on the final candidate (SC-005 and SC-006 via the matrix and `verify`); the complete existing suite; by-hand R checks AC-035, AC-036 (final search), AC-042, AC-043 (non-Fundamental search), AC-045, AC-046, AC-047, AC-048, AC-059 and AC-071 (roadmap diff equals Annex A), AC-070.
  - **Show-Runners (after tests pass):** None. No profile exists and the PO requested no review.

## Coverage

### Scenarios

| SC | Slices | Notes |
|---|---|---|
| SC-001 | 2 (init, dry-run and validate parts against bundled `2.0.0`), 6 (complete), 13 | Steps needing 13 Skills need `2.1.0`. |
| SC-002 | 6, 13 | Uses the slice 1 historical fixture. |
| SC-003 | 6, 13 | |
| SC-004 | 2, 13 | |
| SC-005 | 7, 13 | Same fixture through the installed-package harness. |
| SC-006 | 7, 13 | |

### Real-agent runs and families

| Group | Slice | Runs | Families |
|---|---|---|---|
| AG-0 rehearsal | 5 | H-1 to H-6 | rehearsal only |
| AG-1 | 8 | X-01 to X-04, X-45, X-46 | RA-04, with parts of RA-06 and RA-07 |
| AG-2 | 9 | X-05 to X-11 | RA-01 and the consolidated parts of RA-06 to RA-10 and RA-14 |
| AG-3 | 10 | X-12 to X-21 | RA-05, RA-10, RA-11, RA-14 (INT part of RA-12) |
| AG-4 | 11 | X-22 to X-36 | RA-12 |
| AG-5 | 12 | X-37 to X-44 | RA-02, RA-03, RA-06, RA-07, RA-13 |

Every family RA-01 to RA-14 is exercised: RA-01 in slice 9, RA-02 and RA-03 in 12, RA-04 in 8, RA-05 in 10, RA-06 in 8, 9 and 12, RA-07 in 8, 9 and 12, RA-08 and RA-09 in 9, RA-10 in 9 and 10, RA-11 in 10, RA-12 in 10 and 11, RA-13 in 12, RA-14 in 9 and 10.

### Functional requirements

| FR | Delivering slices | Verifying slices |
|---|---|---|
| FR-001 | 3, 6 | 3, 6, 13 |
| FR-002 | 3, 5 | 3, 5, 13 |
| FR-003 | 6 | 6, 13 |
| FR-004 | 2, 6, 7 | 2, 6, 7, 13 |
| FR-005 | 3 | 9, 10, 11, 12 |
| FR-006 | 3 | 9, 12 |
| FR-007 | 3 | 3, 6, 9, 10, 11 |
| FR-008 | 3 | 9, 12 |
| FR-009 | 3 | 9, 12 |
| FR-010 | 3 | 9, 12 |
| FR-011 | 3 | 9 |
| FR-012 | 3 | 9, 12 |
| FR-013 | 3 | 9, 12 |
| FR-014 | 3 | 9 |
| FR-015 | 3 | 9 |
| FR-016 | 3 | 9 |
| FR-017 | 3 | 9 |
| FR-018 | 3 | 9, 10 |
| FR-019 | 3 | 9 |
| FR-020 | 3 | 9 |
| FR-021 | 3 | 9 |
| FR-022 | 3 | 9 |
| FR-023 | 3 | 8, 9, 12 |
| FR-024 | 3 | 9 |
| FR-025 | 3 | 9, 10 |
| FR-026 | 3 | 9 |
| FR-027 | 3 | 10 |
| FR-028 | 3 | 10 |
| FR-029 | 3 | 9, 10 |
| FR-030 | 3 | 9, 10 |
| FR-031 | 3 | 9, 12 |
| FR-032 | 3, 4 | 9 |
| FR-033 | 3 | 9 |
| FR-034 | 3 | 9, 10 |
| FR-035 | 2 | 2, 6 |
| FR-036 | 1, 2, 6 | 2, 6, 7 |
| FR-037 | 2 | 2, 13 |
| FR-038 | 3, 7 | 7, 13 |
| FR-039 | 3, 7 | 6, 8 |
| FR-040 | 3, 7 | 7, 8 |
| FR-041 | 3, 7 | 8, 9, 12 |
| FR-042 | 3 | 9, 10 |
| FR-043 | 3 | 3, 6, 10, 11 |
| FR-044 | 1, 6, 7, 13 | 6, 7, 13 |
| FR-045 | 3 | 3, 12 |
| FR-046 | (roadmap applied before Tasks) | 13 (roadmap diff); Reconcile (Fundamental) |
| FR-047 | 4, 5, 8 | 5, 8, 9, 10, 11, 12, 13 |

### Acceptance criteria

| AC | Class | Closing slices |
|---|---|---|
| AC-001 | R | 3 (development copy), 6 (distributed, installed) |
| AC-002 | R | 5 (final text), 13 |
| AC-003 | R | 6, 13 |
| AC-004 | R | 2, 6, 7, 13 |
| AC-005 | F | 9, 10, 11, 12 |
| AC-006 | F | 12 |
| AC-007 | F | 9, 10, 11 |
| AC-008 | F | 9 |
| AC-009, AC-010 | F | 9, 12 |
| AC-011 | F | 9 |
| AC-012 | F | 9, 12 |
| AC-013 | F | 9, 12 |
| AC-014, AC-015, AC-016, AC-017 | F | 9 |
| AC-018 | F | 9, 10 |
| AC-019, AC-020, AC-021, AC-022, AC-024 | F | 9 |
| AC-023 | F | 8, 9, 12 |
| AC-025 | F | 9, 10 |
| AC-026 | F | 9 |
| AC-027 | F | 10 |
| AC-028 | F | 10 |
| AC-029 | F | 9, 10 |
| AC-030 | F | 9, 10 |
| AC-031 | F | 9 |
| AC-032, AC-033 | F | 9 |
| AC-034 | F | 9, 10 |
| AC-035 | R | 13 |
| AC-036 | R | 4, 13 |
| AC-037 | T | 2, 6 |
| AC-038 | T | 6 |
| AC-039, AC-040, AC-041 | T | 2 |
| AC-042 | R | 2, 7, 13 |
| AC-043 | R | 2, 6, 13 (Fundamental part at Reconcile) |
| AC-044 | T | 6, 7, 13 |
| AC-045 | R | 7, 13 |
| AC-046 | R | 6, 7, 13 |
| AC-047 | R | 5, 8, 13 |
| AC-048 | R | 7, 13 |
| AC-049, AC-050, AC-051 | F | 8 |
| AC-052 | T | 6 (SC-001), 8 |
| AC-053 | F | 9, 10 |
| AC-054, AC-055 | F | 10 |
| AC-056 | F | 11 |
| AC-057 | R | 3 |
| AC-058 | F | 12 |
| AC-059 | R | 13 (and Reconcile) |
| AC-060 | F | 10 |
| AC-061, AC-062 | F | 12 |
| AC-063 | F | 9 |
| AC-064 | R | Reconcile only (`/rdd-reconcile`) |
| AC-065 | F | 3 (support), 10, 11 |
| AC-066 | F | 10 |
| AC-067 | T | 7, 13 |
| AC-068 | R | 7, 13 |
| AC-069, AC-072 | F | 8 |
| AC-070 | R | 7, 13 |
| AC-071 | R | 13 (and Reconcile) |
| AC-073 | F | 9, 12 |
| AC-074 | F | 12 |
| AC-075 | F | 9 |

### Product obligations

None apply: `PRODUCT_METHODOLOGY.md` holds only its heading and defines no obligation. Project invariants (local-first, VCS independence, methodology authority, filesystem truth, knowledge integrity, independent versioning, agent independence, shared Core, distribution integrity) are carried by the Cross-Cutting lines of the slices that touch them (plan §6).

## Sequencing points (approved by the Product Owner on 2026-12-07)

The Product Owner approved the 13 parent slices and all of these sequencing and splitting choices, which were made inside the approved plan and change no decision or gate. Clarifications TA-1 (development-copy checks distinguished from distributed `2.0.0` checks in slices 2 and 3), TA-2 (slice 5 under the Hard Execution Lock) and TA-3 (every commit needs explicit authorization) are applied above. Every Implement approval gate (PA-1 to PA-6, PA-6a) is preserved.

1. **Procedure draft earlier than the plan's boundary 5.** The plan rehearses the bootstrap (H-1) before the freeze, so the procedure text must exist then. Slice 3 writes a draft (with the `RECORD.md` block, enabling the record-format test early); PA-5 final approval stays in slice 7. If you prefer the draft to wait for slice 7, H-1 would move out of the rehearsal.
2. **Splits.** Plan boundary 2 became slices 3 and 4, and boundary 6 became slices 8 to 12 so that each PA-6 authorization group is one resumable parent slice with its own verification gate.
3. **Acceptance slices have no implementation sub-slices.** Their work is the real-agent runs themselves, which are the parent-level `Verify`; the sub-slices are only authorization and operator-script preparation, so no run happens between sub-slices.
4. **AC-064** (and the Fundamental parts of AC-042 and AC-043) is verified only at `/rdd-reconcile`, as the plan states. AC-059 and AC-071 are checked in slice 13 and re-checked at Reconcile.
5. **Slice 12 may run before slice 11 technically** (it depends only on slice 7), but it is scheduled after it so that a text change made while fixing a concurrency defect does not invalidate earlier acceptance evidence.

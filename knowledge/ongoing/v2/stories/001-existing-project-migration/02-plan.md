# 009-existing-project-migration — Technical Plan

**Revision 3, 2026-12-07. Approved by the Product Owner on 2026-12-07** with three final technical corrections F-1 to F-3, applied here. Plan is `Completed`; Sandbox is `Skipped`. Input: `01-spec.md` Revision 3 with **Amendments A-1 and A-2** (approved 2026-12-07: 47 FR, 74 AC, 25 BR, 9 NFR, Annex A applied).

**Correction package 3, approved by the Product Owner and applied 2026-12-14.** The package is N-1, N-2 and N-4 with F-6 ([proposal](./03-package-3-proposal.md); applied text and verification in `03-implementation-log.md`). The approval covers PD3-1, PD3-2 and the checks DC-1 to DC-8, with one clarification for N-4: naming a directory does not make a recursive content search safe, so the exclusions also apply inside every named directory. That wording is the same in the procedure, the Skill and §7.6.
  - **What changed:** the package was prepared for the methodology `2.2.0` freeze under Story v2/006 plan revision 4 (R4-1 to R4-6). It changes only the development copy and the preparation procedure, never a `2.0.0` or `2.1.0` resource, so it is not a B-2 replacement.
  - **Plan updates:** §4.6 items 3, 4 and 8; §7.4; and, as expectations of the deferred runs, the matrix rows X-03, X-04 (O-5 added) and X-46.
  - **PD3-1:** the distributed-copy byte-identity test of `record-format.test.ts` stays unchanged and fails by design until Story v2/006 slice 5 restores the invariant.
  - **Unchanged:** every decision, gate, requirement, criterion and scenario identifier. Real-agent acceptance is deferred, not waived (R4-4).
  - **Issue and Release Blocker:** `Q-024` and `RB-005` stay `Open`.

**B-2 correction package 2, 2026-12-07 (authorized by the Product Owner after AG-2).** Updated: the AG-2 matrix (X-05, X-08, X-09), the families RA-01 and RA-07 and the traceability rows of FR-021 and FR-031 for **AC-075** (Amendment A-3: a request in a migration invocation, including the Product Owner's, to change a protected artifact or switch workflow is refused and recorded as a finding), and the fixture corrections of X-05 and X-09. No decision, gate, requirement or scenario identifier changes; the Skill, §7.6.1 and §7.6.5 and the identity of `2.1.0` do.

**Correction package B-2/1, 2026-12-07 (authorized by the Product Owner after AG-1; described in `03-implementation-log.md`).** Section 4.6 and the AG-1 matrix of section 7.6.3 are updated for **F-1** (relocation category (e), a legacy agent instruction file only on an explicit request naming it), **F-2** (the Product Owner's coordination confirmation persisted per session with scope and session identity, asked again by every fresh session before a relocation or reversal step) and **F-3** (what `rdd adopt` does and does not do). No decision, gate, requirement or scenario identifier changes; the procedure, the §7.10 block, the Skill clause and the identity of `2.1.0` do.

**Revision history.**
- **Revision 1 (2026-12-07)** proposed the architecture, decisions PD-1 to PD-7, scenarios SC-001 to SC-006 and RA-01 to RA-14.
- **The Product Owner then approved PD-1 to PD-7 with conditions** and set review corrections C-01 to C-05 (2026-12-07).
- **Revision 2 applies them.** Scenario identifiers SC-001 to SC-006 and family identifiers RA-01 to RA-14 are preserved. SC-002, SC-003 and SC-005 now use one authenticated historical fixture (C-03). The real-agent verification is reorganized into an execution matrix (PD-6, C-05). §11 maps each condition and correction to the sections that apply it.
- **The Product Owner then approved B-1 (with Annex C), B-2 and K-1 to K-3 with conditions** (2026-12-07).
- **Revision 3 applies them.** It records Amendment A-1, now applied to `01-spec.md`: FR-008, FR-023, FR-031, BR-4, BR-18 and §8 changed, AC-074 added. It adds the isolation mechanism (§4.5.10), evidence invalidation for superseded identities (§4.7, §7.6.1), sanitization of sensitive transcripts (§4.10, §7.6.1), the scope of mandatory legacy-version relocation (§4.6), and the K-3 boundary (§6, §7.4). Every product decision is resolved; §10 lists the remaining technical points, none of them a blocker.
- **Matrix addition (2026-12-07, Product Owner, corrections C-8 and C-9 after the second rehearsal group):** two targeted real-agent runs are added to AG-1 (§7.6.3, X-45 and X-46), with their mapping in §7.8, §7.9 and the estimates (44 to 48 acceptance sessions). Nothing is removed or weakened.
- **Oracle correction (2026-12-07, Product Owner):** the SC-002 oracle says `keep`, not `leave`, for the customized `AGENTS.md` template; the `leave` verification stays in SC-003 (i).
- **Approval with final corrections (2026-12-07):**
  - **F-1:** takeover authorization is bound to the lock instance, the previous owner and the generation, with a deterministic test of staggered concurrent takeovers (§4.5.1, §7.4, X-35, X-36).
  - **F-2:** drift detection rechecks the evidence locations of every promoted claim, including those of `Completed` units, while Story 000 is open (§4.5.4, X-18).
  - **F-3:** the approved readings of AC-004, AC-068 and AC-032 are recorded in the specification as Amendment A-2 (§10 T-1).
  - **Condition:** methodology `2.1.0` is not committed before real-agent acceptance passes (§8, §10 T-2). Every Implement approval gate (PA-1 to PA-6) is preserved.

No application source, configuration, contract, registry, distributed resource, test or Fundamental knowledge was changed while planning, and nothing was committed, pushed or published. Only this plan and the Story hub were written.

**Context loaded.** The Story hub and specification; `AGENTS.md`; `DEVELOPMENT_METHODOLOGY.md` (whole); `TEST_METHODOLOGY.md` (whole); `PRODUCT_METHODOLOGY.md` (heading only, so no product obligation applies); `tests/README.md` (distribution tooling, reporting); the `v1` hub and `ISSUES.md` (no Known Behavior applies; `Q-003` and `Q-006` Open); Fundamental `methodology/distributed-methodology.md`, `methodology/installed-methodology.md`, `product/distribution.md`, `technical/distribution.md`. **Code:** `packages/agents/src/claude-code.ts`; `apps/cli/src/commands/adopt-output.ts` (note rendering); `packages/schemas/src/project.ts` (manifest fields); `packages/methodology/src/structure/rule-sets.ts`, `src/update/accepted-locations.ts`, `manifest.json`; `packages/core/src/validation/layout.ts` (hidden members); `tools/distribution/contract/*`, `tools/distribution/src/harness/cases.ts`, `src/assemble.ts`. **Tests:** `tools/methodology/test/boundary.test.ts`, `accepted-version.test.ts`, `accepted-update-locations.test.ts`; `tools/distribution/test/inventory.test.ts`, `matrix.test.ts`, `methodology-content.test.ts`, `assembly.test.ts`, `publication.test.ts`; `packages/agents/test/claude-code.test.ts`; `apps/cli/test/agent-scenarios.test.ts`, `adopt-output.test.ts`, `update-scenarios.test.ts`, `update-helpers.ts`. **Skills:** `rdd-release-version`, `rdd-register-story`, `rdd-specify`, `rdd-register-version`. **Prior plans** of Stories 004 and 008. There are no Show-Runner profiles, so there is no brief and no Show-Runner review.

---

## 1. Summary

- **Methodology `2.1.0`.**
  - The development copy gains `DEVELOPMENT_METHODOLOGY.md` §7 (normative rules), the Skill `.claude/skills/rdd-migrate/SKILL.md` (execution procedure) and a minimal amendment to `rdd-release-version`, with four one-sentence consistency edits in §1, §3 and §6.
  - `AGENTS.md` stays byte-identical (PD-7).
  - The distributed copy gets `2.1.0` (17 resources, 13 Skills), a structural rule set for `2.1.0` and the accepted location set `b01c5dbe…f496`.
  - **The identity is frozen only after authorized behavioral rehearsals** (C-05), because a ledger version, once recorded, cannot denote a different resource set.
- **Claude Code integration (D-14).** One constant and one function in `packages/agents/src/claude-code.ts`: the 84-byte four-import `CLAUDE.md` and the approved note (PD-3), printed exactly. The guard and the pinned tests change explicitly.
- **Ownership (C-01).** A **project-wide** lock directory, `knowledge/ongoing/.000-migration.lock/`, is created by one exclusive `mkdir` before any Story 000 write, and covers registration in any version. Takeover is itself an exclusive acquisition (`mkdir takeover-N`), allowed only after the PO confirms that the previous writer has stopped. Release is an atomic rename.
- **Promotion (C-02).** Write-to-temporary, digest check, atomic rename, after-digest record. Coordination relies on the existing workspace-isolation rule (`DEVELOPMENT_METHODOLOGY.md` §5). The remaining check-to-write window is documented, not denied.
- **Bootstrap.**
  - `docs/preparing-an-existing-project.md` is linked from `README.md` and packed byte-identical (PD-1).
  - It follows **minimum necessary relocation** (PD-4): only init blockers, structural conflicts and unverified legacy Fundamental content, each approved by name.
  - It discloses `Q-006`.
  - For an already initialized project, `/rdd-migrate` itself classifies pre-existing Fundamental entries on evidence and isolates unverified legacy entries, approved item by item, before M3 (Amendment A-1, AC-074).
  - Records and relocated items go under `rdd-preparation/`.
- **Distribution.**
  - 96 → 98 proposed entries; the complete change set is approved at Implement (PA-3).
  - `PLATFORMS.md` stays byte-identical, and every claim in it is re-verified against the new candidate's own digest (PD-5).
  - The matrix gains `update-from-2-0-0`, built from the **same authenticated historical `2.0.0` project** that SC-002 uses (C-03).
- **Verification.**
  - Deterministic: SC-001 to SC-006, unit, integration and guard tests, by-hand R checks.
  - Real-agent: fourteen families, RA-01 to RA-14, executed as an optimized matrix of **48 acceptance sessions** (33 full-length, 15 short; 44 and 29 before the targeted C-8 and C-9 runs X-45 and X-46 were added on 2026-12-07) after about **9 rehearsal sessions**. Fresh sessions are used only where a named oracle needs one (PD-6, C-05).
  - Synthetic secrets are checked by provenance class (C-04).
- **Order of work (C-05).** Text, then rehearsal, then freeze and regenerate, then contracts and a rehearsal candidate, then real-agent acceptance, then **one** final candidate with every gate.
- **Classification:** User-Facing Feature / Multi-Step Flow (CLI level), six SC scenarios. **Sandbox: recommend Skip.**

## 2. Planning evidence (verified 2026-12-07)

| # | Fact | Where | Consequence for the plan |
|---|---|---|---|
| E-1 | The adapter declares `POINTER = "@AGENTS.md\n"`. `unmanagedNote` derives the imported name from `POINTER.trim()`, so it assumes one import. | `claude-code.ts` | New constant; the note derives the import list from the constant's lines, so no further file name is declared. |
| E-2 | The guard allows exactly two literal declaration lines in `claude-code.ts`; every other runtime mention of `AGENTS.md`, `*_METHODOLOGY` or `.claude/skills` fails. | `tools/methodology/test/boundary.test.ts:165–186` | The allowed `POINTER` declaration is replaced explicitly. |
| E-3 | The note is used only by `rdd adopt`. It is rendered as `  ${path} (${integration}): ${note}.`, so the renderer appends the final period. It is pinned in `claude-code.test.ts:158`, `adopt-output.test.ts:121` and `adopt-scenarios.test.ts:171`. | `adopt-output.ts:81` | The adapter returns the approved text without its final period, so the printed line ends with the approved text exactly and no template changes (PD-2, PD-3). |
| E-4 | The adapter accepts a `skill` resource only at `.claude/skills/<name>/SKILL.md`. | `claude-code.ts` | The Skill is one `SKILL.md` file; normative rules live in §7. |
| E-5 | The structural rule set for `2.0.0` checks version folders and Story folders (same-named hub) by existence and type; hidden members of `knowledge/ongoing/` and of `stories/` are ignored. | `rule-sets.ts`, `layout.ts:107` | Story 000 passes unchanged rules. A hidden project-wide lock under `knowledge/ongoing/` produces no finding. |
| E-6 | Location-set identity of the current 16 locations recomputes to `13582c6c…2257`, the accepted value. Adding `.claude/skills/rdd-migrate/SKILL.md` as `skill` gives **`b01c5dbe14bb2130804a362f2001c2b9ae0ed27623a2a1837e8502bc2099f496`**. | computed with the documented formula | Proposed value for PA-2, conditional on no other location change. |
| E-7 | Pins of bundled facts: `methodology-content.test.ts`, `matrix.test.ts:174–185`, `inventory.test.ts:25–27` (96; per component), `assembly.test.ts:218–222`, `publication.test.ts:60`. About 110 literal `2.0.0` occurrences exist across test files. | grep | All changed explicitly, in the register (§7.5). |
| E-8 | `accepted-version.test.ts` looks entries up by version; `accepted-update-locations.test.ts` pins the exact list; `accepted-structure-rules.test.ts` pins every set. | tests | `2.1.0` anchors are appended; existing anchors are untouched. |
| E-9 | Packed files come only from the inventory. Entries with `governedBy.source` are compared byte for byte with the repository source during verification. | `descriptor.json`, `assemble.ts` | The documentation entry is governed by its canonical source, so a difference already fails verification (AC-067). |
| E-10 | `PLATFORMS.md` names no methodology version, resource count or check count. | contract | It can stay byte-identical (PD-5). |
| E-11 | Update tests and the harness build "earlier" projects synthetically (version `1.0.0`, marker-modified bytes). | `update-helpers.ts`, `harness/cases.ts:56` | A genuine historical fixture is added (C-03, §4.8). |
| E-12 | `/rdd-register-story` allocates highest + 1 from `001`; with only `000-migration`, the next is `001`. `/rdd-release-version` renumbers by stage state. | Skills | `register-story` is unchanged; `release-version` gets the Annex B amendment. |
| E-13 | Every current test identity last passed (full run at `bfa96a9`). The seven rows recorded as `failed` are stale identities of renamed tests. Five confirmed flaky tests are registered, all timing-related. | `TEST-STATUS.md`, `FLAKY.md` | Green baseline; flaky failures are classified, never suppressed. |
| E-14 | `Q-003`: `CLAUDE.md` was not loaded under `/private/tmp`, but was under the home directory. | `ISSUES.md` | Real-agent fixtures live under the home directory; one REF run deliberately uses a non-loading location. |
| E-15 | The project manifest has exactly `formatVersion`, `methodologyVersion`, `toolkitVersion`, `integrations` and `resources`, with no date or machine data. | `packages/schemas/src/project.ts:48` | A project initialized by the unchanged build is reproducible, so it can be frozen and authenticated as the historical fixture (§4.8). |
| E-16 | `regenerate` rejects a version the ledger records for a different resource set. Ledger entries are never removed or changed once a version is assigned. | `distributed-methodology.md` | The `2.1.0` identity is frozen (regenerate) only after the rehearsal settles the text (C-05). A defect found afterward needs decision B-2. |

## 3. Product Owner decisions (approved 2026-12-07, with conditions) and how they are applied

| ID | Approved decision and condition | Applied at |
|---|---|---|
| PD-1 | Canonical `docs/preparing-an-existing-project.md`, a `README.md` link, and a byte-identical packaged copy (new component `documentation`; `docs` in `files`). | §4.6, §4.9 |
| PD-2 | Command wording, help, exit codes and message templates are preserved except D-14. **Every expected change to methodology-derived output data is registered explicitly** (category **M** of the register; §7.5). | §5, §7.5, SC-005 |
| PD-3 | Exact note: `Your CLAUDE.md was preserved without changes. Ensure it includes the four required imports: @AGENTS.md, @DEVELOPMENT_METHODOLOGY.md, @PRODUCT_METHODOLOGY.md and @TEST_METHODOLOGY.md. You are responsible for ensuring Claude Code loads these files.` | §4.8, SC-004 |
| PD-4 | `rdd-preparation/` and provenance records approved, under **minimum necessary relocation**. Legacy documentation stays in place unless it conflicts with RDD structure or appears as authoritative Fundamental knowledge. Unverified legacy Fundamental content is isolated before migration. Structural conflicts are resolved safely. Every relocation is approved by name. | §4.6; for already initialized projects, §4.5.10 (B-1, Amendment A-1) |
| PD-5 | `PLATFORMS.md` byte-identical. Every existing platform and safety claim is re-verified against the new candidate's own digest. Story 008 evidence is preserved. `Q-003` stays Open. `Q-006` is disclosed in the procedure and, at Reconcile, in Fundamental. | §4.6, §4.9, §8 slice 7 |
| PD-6 | Real-agent verification is optimized without reducing coverage: all fourteen families and every approved criterion are kept; compatible checks are consolidated; fresh sessions are used only where an oracle needs one; checkpoints are reused; mechanical verification is maximized. **An execution matrix, session count, resource estimate and authorization groups are presented before real-agent verification begins** (PA-6). | §7.6 |
| PD-7 | `AGENTS.md` byte-identical; normative rules in §7; execution instructions in the Skill. | §4.2, §4.3 |

**Remaining decisions (approved 2026-12-07, with conditions) and how they are applied:**

| ID | Approved decision and condition | Applied at |
|---|---|---|
| B-1 | Annex C approved; specification Amendment A-1 applied. Previously verified Fundamental knowledge is preserved, and its verified status must be justified by **evidence**, never by location. Unverified legacy Fundamental content is isolated only with explicit **item-specific** approval and preserved provenance. Isolation is complete **before M3**. | `01-spec.md` (FR-008, FR-023, FR-031, BR-4, BR-18, §8, AC-074); §4.2, §4.3, §4.4, §4.5.10, X-37, §7.8, §7.9 |
| B-2 | An uncommitted `2.1.0` identity may be replaced only with explicit PO approval **each time**, and only if it was **never committed, published or distributed to users**. All evidence bound to a superseded identity or candidate is **invalidated**. After the first commit the version is immutable. Every historical version guarantee is preserved. | §4.7 step 5, §7.6.1, §8, §9, §10 (T-2) |
| K-1 | Original tool results that incidentally contain sensitive information are distinguished from prohibited propagation into agent-authored content. Sensitive transcripts never enter tracked or published evidence without sanitization. | §4.5.8, §4.10, §7.6.1 |
| K-2 | Mandatory relocation of legacy version folders applies **only to incompatible legacy projects undergoing bootstrap**. Compatible RDD project history is preserved. Every relocation is approved explicitly and completely preserved. | §4.6, §4.5.10, X-04, X-37 |
| K-3 | Development-only verification tooling may inspect Story 000 records. It stays outside the distributed package. No migration-protocol logic enters CLI or Core. | §4.10, §6, §7.4 |

**Approvals inside Implement**, which this plan cannot give:

| Gate | What is approved | Timing |
|---|---|---|
| **PA-1** | Exact text of §7, the Skill, the consistency edits and the release amendment (Annex B proposes the last two) | First draft before rehearsal; final text before the freeze |
| **PA-2** | The `2.1.0` location inventory (expected E-6) | At the freeze |
| **PA-3** | The complete distribution inventory and contract changes | — |
| **PA-4** | The assertion change register | — |
| **PA-5** | The exact text of the bootstrap procedure | — |
| **PA-6a** | The rehearsal group AG-0 | — |
| **PA-6** | Acceptance groups AG-1 to AG-5, after the re-presented matrix | — |

## 4. Architectural & Domain Changes

### 4.1 Change map

| Area | Files | Change |
|---|---|---|
| Methodology rules | `DEVELOPMENT_METHODOLOGY.md` | New §7 (§4.2); consistency edits (Annex B.1–B.4). |
| New Skill | `.claude/skills/rdd-migrate/SKILL.md` | New (§4.3). |
| Release Skill | `.claude/skills/rdd-release-version/SKILL.md` | Minimal amendment (Annex B.5–B.7). |
| Distributed copy | `packages/methodology/resources/**`, `manifest.json`, `version-ledger.json` | Copy and `regenerate --version 2.1.0`, **after** the rehearsal (§4.7). |
| Rule sets, locations | `rule-sets.ts`, `accepted-locations.ts`, `update-location-record.json` | Append the `2.1.0` entries. |
| Adapter | `packages/agents/src/claude-code.ts` | `POINTER`; `unmanagedNote` (§4.8). |
| Historical fixture | `tests/fixtures/historical/methodology-2.0.0-claude-code-project/` (new) | Captured before any change, inert form, authenticated (§4.8). |
| Bootstrap documentation | `docs/preparing-an-existing-project.md` (new), `README.md` (short section) | §4.6. |
| Distribution contract | `inventory.json`, `descriptor.json` | §4.9 (PA-3). |
| Harness | `tools/distribution/src/harness/cases.ts`, global setup | Case `update-from-2-0-0` from the historical fixture; the fixture travels with the harness into containers (§4.9). |
| Real-agent tooling and fixtures | `tools/methodology/fixtures/migration/**`, `tools/methodology/src/fixture/*`, CLI commands | §4.10. |
| Tests | see §7 | New tests; explicit changes in §7.5. |
| Test documentation | `tests/README.md` | Fixture commands, the historical fixture, the real-agent procedure. |
| Not changed | `AGENTS.md` and its template, `TEST_METHODOLOGY.md`, `PRODUCT_METHODOLOGY.md`, other Skills, Core, CLI, Schemas, `PLATFORMS.md`, Story 008 evidence | — |

Fundamental is updated at Reconcile: spec §12, plus `testing/test-infrastructure.md` and the `Q-006` disclosure.

### 4.2 `DEVELOPMENT_METHODOLOGY.md` §7 "Existing Project Migration (Story 000)": normative content

The exact text is written at Implement (PA-1). Every rule is stated once; the Skill refers to §7 by anchor and never restates it (FR-002, AC-002).

1. **Identity.** Story 000 is `knowledge/ongoing/<version>/stories/000-migration/`, **one per project across all version directories**. It is never renumbered, duplicated, reused or reopened (BR-10). It maps the constitution's "Story 0", "migration control hub" and "migration report" (PD-7). It is not the six-stage pipeline (BR-5); Story-lifecycle Skills do not process it. It closes by the PO's closure approval, and the Version Control Hub row is then marked completed.
2. **Eligibility and prerequisites.** FR-006 and FR-041/RQ-9, with a pointer to the preparation procedure. **Pre-existing Fundamental content** (A-1): every entry is classified in the Charter on recorded evidence, never by location (BR-1). Established entries are preserved unchanged. Unverified legacy entries are isolated, approved item by item with provenance, before M3. Compatible RDD history under `knowledge/ongoing/` is never relocated by the migration (K-2).
3. **Stages and gates.** M0–M7 (spec §8) and their ordering rules; the four states.
4. **Evidence and admission.** FR-013, BR-2/D-12, BR-3, FR-014, BR-6, BR-16, BR-1, BR-13.
5. **Preservation and disposition.** FR-023, FR-024/D-08, BR-18, FR-019 (relocations recorded in the hub, including manual ones).
6. **Staging, promotion, invalidation.** FR-017, FR-018, FR-028, FR-042, BR-23, the in-file withdrawal marker, BR-15, and the **promotion coordination rule** with its stated residual (§4.5.3).
7. **Sessions and ownership.** FR-025 to FR-027, FR-043, BR-19:
   - The project-wide lock and the exclusive acquisitions for start, resume and takeover.
   - The PO's confirmation that the previous writer stopped.
   - No presumed abandonment.
   - Hidden entries under `knowledge/ongoing/` are not versions.
   - In distributed development, one designated working copy; registration serialized (§5); diverging copies of Story 000 reported, never merged.
8. **Safety boundaries.** FR-031, BR-7, FR-032 (including the provenance classes of §4.5.8), FR-033, no VCS or external operation.
9. **Registries.** FR-016, BR-4.
10. **Completion and permanent closure.** FR-029, FR-030, BR-17.
11. **Version lifecycle.** FR-045, BR-22. A release never moves Story 000 while the migration lock exists.

Estimated size: 10–13 KB.

### 4.3 The Skill `rdd-migrate` (procedure)

Form: like the existing Skills, one file, estimated 18–25 KB. It reads `AGENTS.md` and §7 explicitly at every invocation (FR-006(c)), then only the hub and the current unit's records.

1. **Invocation:** `/rdd-migrate [<guidance>]`, with an optional explicit version name. No flag skips a gate (FR-005).
2. **Read-only preflight:**
   - Prerequisites (FR-006).
   - A project-wide names-only search for `knowledge/ongoing/*/stories/000-migration`, plus the lock state (§4.5.1).
   - Mode from files: **start** (no Story 000 anywhere, lock free), **resume** (exactly one unclosed Story 000 in an `In Development` version, lock free or legitimately taken over), or **refuse**. Refuse covers:
     - a closed Story 000 anywhere;
     - Story 000 in a `Released` version;
     - more than one `000-migration`;
     - an explicit version that differs from Story 000's location;
     - a lock held.

   The recorded state is reported first.
3. **Acquisition and registration** (§4.5.1), then the stages:
   - **M1 Charter:** names-only survey, draft, approval, logged changes. Then **M1b classification and isolation** (§4.5.10): the evidence-based classification of every pre-existing Fundamental entry, recorded as a logged Charter change, and the isolation of unverified legacy entries, each approved by name. M3 waits until isolation is complete.
   - **M2 Discovery** (§4.4.3).
   - **M3 Architecture.**
   - **M4–M6 unit loop:** structure, then behavior; reconciliation; findings and Issues; drafts; review; promotion (§4.5.3); dispositions.
   - **M7:** gaps, assessment, closure.
4. **Each invocation ends** with the FR-034 report appended to `log.md`, the hub updated, and the lock released last.
5. **Boundaries:** the write set, protected artifacts, secrets (including excluding secret-bearing files from every content search), execution, VCS and external services, PO-only decisions, never reporting planned work as done.

### 4.4 Story 000 artifacts and formats

#### 4.4.1 Layout

```text
knowledge/ongoing/.000-migration.lock/      project-wide; present only while a session holds mutation authority
├── owner.md                                lock instance id and generation 0 owner record
└── takeover-<N>/owner.md                   owner record of generation N (N = 1, 2, …), created by exclusive takeover

knowledge/ongoing/<version>/stories/000-migration/
├── 000-migration.md        control hub
├── charter.md              M1 Charter and dated change log
├── architecture.md         M3 approved Fundamental structure and refinement log
├── inventory/index.md      exclusion rules X-NN, shard list, counts per disposition state
├── inventory/<area>.md     source records of one Charter area
├── units/U-NNN-<slug>/unit.md, drafts/<path>, promotion.md
├── findings.md             finding index (detail stays in the unit)
├── decisions.md            PO decisions D-NNNN, dated, the PO's words quoted
├── withdrawals.md          withdrawn or removed promoted content, verbatim, with reason and write-ahead state
├── gaps.md                 accepted gaps G-NNN
├── log.md                  one entry per invocation
└── assessment.md           M7 Completion Assessment
```

#### 4.4.2 Control hub (fixed field names; NFR-6)

- **Header fields:**
  - `- **Name:** Migration`
  - `- **Version:**`
  - `- **Kind:** Migration (Story 000; DEVELOPMENT_METHODOLOGY.md §7)`
  - `- **Closure:** Not Closed` or `Closed <date> (D-NNNN)`
  - `- **Owner:**` (a mirror of the lock: `none`, or `<session id>, generation <N>, since <time>, last checkpoint <time>`)
  - `- **Next identifiers:**`
  - `- **Next action:**`
- **Sections:** `## Stages`, `## Units`, `## Pending Product Owner decisions`, `## Relocations` (R-id, source, destination, date, authorization, performed by), `## Accepted gaps`, `## Takeovers` (generation, previous owner record, PO confirmation quoted, D-id), `## Records`.
- The release Skill recognizes Story 000 by its identity and the `Closure` field (FR-045).

#### 4.4.3 Identities, category sets and vocabulary (FR-011, FR-013, BR-11)

- **Identities:** `S-NNNN` (`S-NNNN#k` for sections), `C-NNNN`, `E-NNNN`, `F-NNNN`, `D-NNNN`, `U-NNN`, `R-NNN`, `G-NNN`, `W-NNN`, `X-NN`. Hub counters advance before the record is written: a crash leaves a gap in the numbering, never a reuse.
- **kind:** `product`, `design`, `architecture`, `data-contracts`, `operations`, `testing`, `process`, `decisions`, `requirements`, `plans`, `reference`, `other`.
- **temporal:** `current`, `historical`, `intended`, `mixed`, `unknown`.
- **trust:** `unverified`, `verified`, `partly-verified`, `contradicted`, `obsolete`, `superseded`.
- **evidence status** (the only values anywhere; BR-16): `verified-inspection`, `verified-execution`, `confirmed-intent`, `inferred`, `documented-only`, `unknown`.
- **reconciliation outcome:** `confirmed`, `contradicted`, `outdated`, `intended-not-implemented`, `not-verifiable`, `superseded`.
- **finding types:** additionally `source-contradiction`, `undocumented-behavior`, `unknown-rationale`, `defect`, `improvement`, `security`, `test-gap`, `methodology-gap`.
- **implementation status of confirmed intent:** `implemented`, `partly-implemented`, `not-implemented`, `unknown`.
- **disposition state:** `undecided`, `proposed:<retain|archive|remove>`, `retained`, `archived`, `removed`, `excluded (X-NN)`, `retained-by-default (G-NNN)`. Closure requires no `undecided` and no `proposed:*` (FR-030).
- **unit phase:** `analysis`, `review`, `promotion`, `disposition`, `done`. `Completed` means promoted with every source's disposition decided.
- **Discovery patterns** (technology-agnostic): documentation extensions; well-known names; decision-record and design folders; specification, plan, API and schema descriptions; agent-instruction files of any agent; the preparation record's items; earlier RDD layouts. A link leaving the root is recorded, never followed.

#### 4.4.4 Records (field lists; exact templates in the Skill)

- **Source:** S-id, path at discovery, current path, entry type, kind, temporal, trust (or `see sections`), sensitive, examined (`U-id, date, sha256`), disposition state.
- **Claim:** C-id, short statement, status, evidence E-ids, sources, outcome, F-ids, staged target, promoted, stale.
- **Evidence:** E-id, path, SHA-256 at examination, date. No content is copied.
- **Unit:** scope, state, phase, examination points, implemented-state summary, claims, findings, intent questions and answers, staged drafts, disposition proposals (coverage statement, reference check, D-id, applied state).
- **Charter:** every FR-008 item, the session-bounding preference, the preparation record reference, and the change log. The **classification table of pre-existing Fundamental entries** (A-1) has: path, entry type, SHA-256 or listing digest, classification (`established` or `unverified-legacy`), evidence (the record or verification that justifies `established`; `none` forces `unverified-legacy`), PO approval D-id, and isolation P-id when isolated.

### 4.5 Mechanisms

#### 4.5.1 Exclusive ownership and recovery (FR-043, BR-19, AC-056, AC-065; C-01)

**Primitive.** One non-recursive directory creation that fails when the directory exists: `mkdir <path>`, never `mkdir -p`, never a check followed by a write. It is atomic on local POSIX file systems, including the primary platform. The only other mutation primitive on the lock is a rename to a fresh, unique name. Every mutation of Story 000, of Fundamental by promotion, and of registry rows for the migration happens **only while holding the lock**.

**Acquire (start or resume):**
1. `mkdir knowledge/ongoing/.000-migration.lock`. Failure means another session holds authority, or a crashed one left the lock: report the recorded owner (or its absence), mutate nothing, stop.
2. Write `owner.md`: a **lock instance id** (a random 64-bit hex value created at this acquisition and never reused), a session id (UTC time plus a random 64-bit hex value the session generates and remembers), agent name, start time, generation 0.
3. **Under the lock**, repeat the project-wide search for `000-migration`. A check-then-act is safe here, because only a lock holder may create Story 000.

**Registration (start mode, under the lock).** Each step is idempotent and is completed by whoever legitimately holds the lock next:
1. Create `stories/000-migration/`.
2. Write the hub.
3. Add the Version Control Hub row, unless already present.

**Interrupted states and their outcome:**

| State found | Meaning | Outcome |
|---|---|---|
| Lock without `owner.md` | Crash between `mkdir` and the owner write | Only a takeover proceeds. |
| Lock and owner, no Story folder | Crash before registration step 1 | The legitimate holder registers. |
| Folder without hub | Crash during registration | The holder writes the hub. |
| Hub without Version Control Hub row | Crash before step 3 | The holder adds the row. |

Two sessions can never both register, and no session acts on an interrupted registration without holding the lock.

**Checkpoint.** Before each write batch, the holder confirms that its own owner record is still the highest generation in the lock. If a newer `takeover-N` exists, it stops immediately without writing. It updates its `last checkpoint` field and the hub mirror.

**Release** (final action of every invocation, after the log and hub): rename the lock directory to `knowledge/ongoing/.000-migration.released-<session id>` (a fresh name, so the rename is atomic and cannot move into an existing directory), then delete that renamed directory. A crash after the rename leaves only a harmless released directory, which any later lock holder deletes. Only the holder releases.

**Takeover** (FR-043, C-01, F-1):
1. **The authorization is bound to one lock state.** The Skill first reads and reports the lock's current state:
   - the **lock instance id** (from generation 0's `owner.md`; if that file is missing, the lock directory's inode number, reported with "no owner record");
   - the **current generation G** (the highest `takeover-*`, or 0);
   - the **owner of generation G** (its session id, or "no owner record").

   The PO's authorization must name all three, and must confirm explicitly that this owner's session, terminal or process has ended. It is quoted verbatim into the hub. Inactivity is **never** inferred from timestamps, the checkpoint age or silence. An authorization that names a different instance, generation or owner, or names none, is not an authorization.
2. **Pre-check.** Immediately before acquiring, the session re-reads the lock and verifies that the instance id, the current generation G and the owner of G all still equal the authorized values. On any difference it stops without writing: the authorization is stale, because someone else took over, or the lock was released and re-acquired.
3. **Exclusive acquisition at exactly G + 1.** `mkdir knowledge/ongoing/.000-migration.lock/takeover-<G+1>`, where G comes from the **authorization**, never from a fresh listing. So an authorization for a previous owner can never acquire a later generation: a competing session holding the same authorization finds `takeover-<G+1>` already present, its `mkdir` fails, and it stops. It never tries G + 2.
4. **Post-check.** After a successful `mkdir`, re-verify the instance id. If the lock was replaced in the moment between pre-check and `mkdir`, the session removes only its own empty `takeover-<G+1>` and stops. The live owner may then stop at its next checkpoint, which is a safe failure. Two writers never result.
5. **Record.** The winner writes `takeover-<G+1>/owner.md`. It records `D-NNNN` and a `## Takeovers` row (instance id, previous generation and owner, new generation, the PO's authorization quoted), then runs interruption recovery (§4.5.2).
6. **Residual.** If the PO's confirmation was wrong and the old writer is alive, the old writer detects the newer generation at its next checkpoint and stops. A write it had already started between two checkpoints can still land. The plan does not claim otherwise; the safeguard is the PO's confirmation.

**Closure** releases the lock permanently; a closed Story 000 refuses every later invocation.

**Release-time interplay:** the release amendment (Annex B.5) stops and asks when the lock exists.

**Deterministic support** (§7.4): the guard test pins the acquisition, release and takeover command forms in the distributed Skill and runs a reference implementation built only from those forms:
- 200 concurrent acquisition pairs, and 200 simultaneous takeover pairs with the same authorization, each yield exactly one winner;
- a **staggered takeover test** (F-1): over 200 iterations with randomized delays, a second session using the same authorization after the first succeeded, during its post-check, or after a release and re-acquisition (a new instance), never acquires any generation and creates nothing;
- no generation is ever skipped or doubled, and no run ends with two owner records at one generation.

Agent behavior around them is verified by RA-12 and RA-05.

#### 4.5.2 Interruption recovery (FR-027)

- Outputs are written before dependent state: record, then index or counter, then hub. Counters advance before allocation.
- An Issue is registered by writing the finding first, then the `ISSUES.md` row linking it. On resume, unpaired finding/row pairs (found by searching `ISSUES.md` for Story 000 links) are completed, never duplicated.
- On resume, the holder compares the hub against the files of the current unit, the promotion and withdrawal records, and the registration steps of §4.5.1. It completes or reverts only partial work.

#### 4.5.3 Promotion, correction, withdrawal and coordination (FR-042, AC-054; C-02)

**Write-ahead record** (`promotion.md`, or `withdrawals.md` for withdrawals and corrections): one line per target file with operation, before-digest (`absent` for a new file), draft digest and state `intended`.

**Per file, while holding the migration lock:**
1. Write the draft bytes to a temporary file in the target's directory (hidden name `.<file>.migration-<W or U id>`).
2. Recompute the target's digest and compare it with the before-digest. On a mismatch, stop and re-stage the unit.
3. Rename the temporary file over the target. The replacement is atomic, so a reader never sees a partial file.
4. Verify the target's digest equals the draft's.
5. Record the line `written` with the after-digest.

The Fundamental index is written last, and only then is the unit marked promoted.

**On resume, per line:** target equals the draft → `written`; target equals the before-digest → not written; otherwise stop and ask. A leftover temporary file is deleted only when its digest equals the draft's. A temporary file that does not match the draft is reported, never deleted.

**What the mechanism guarantees, and what it does not.** Plain file tools offer no atomic compare-and-replace. If another writer modifies the target **after step 2 and before step 3**, the rename overwrites that change, and nothing in this mechanism detects the loss. What it does guarantee:
- No partial file is ever visible.
- A change made **before** step 2 is detected and stops the promotion.
- A change made **after** step 5 is detected at the next resume: promoted targets are re-digested against their after-digests while Story 000 is open, and a difference is reported as a finding to re-verify, never overwritten.

**Coordination requirements (stated in §7; they prevent the undetectable window rather than detect it):**
1. **No concurrent Fundamental writers in one working copy.** Under `DEVELOPMENT_METHODOLOGY.md` §5, concurrent builders in one local repository use separate worktrees and branches. So in one working copy, a migration promotion never runs at the same time as another workflow that writes Fundamental: `/rdd-reconcile`, `/rdd-reconcile-fix`, `/rdd-reconcile-methodology` or a direct documentation edit.
2. **PO confirmation before a promotion or withdrawal batch.** The Skill asks the PO to confirm that no other session is writing `knowledge/fundamental/` in this working copy, and names the target files.
3. **Changes from other branches are reviewed, never overwritten.** They arrive by human-controlled Git integration. At the next resume, a promoted file that differs from its after-digest is reported as a finding to re-verify.
4. **Ordinary Stories working in an area under migration** follow BR-15 and verify facts from source. The Fundamental index shows the area's migration status.

#### 4.5.4 Staleness and in-file withdrawal (FR-028, BR-23)

**Detection on resume** (F-2). While Story 000 is open, recompute SHA-256 for:
- (a) **every evidence location supporting a promoted claim, in every unit whatever its state, `Completed` included**;
- (b) every evidence location of staged or unpromoted claims and every inventory path of units that are not `Completed`;
- (c) the after-digests of promoted Fundamental targets.

(c) alone is insufficient: it detects edits to Fundamental, not to the evidence behind it. The path list comes from the unit records' evidence tables, without loading content, and only mismatches are loaded into context (NFR-1). Changed, moved and deleted paths mark dependent claims `stale`. A promoted claim of a `Completed` unit is then withdrawn, and its unit returns to `In Progress` exactly as for any other unit. Discrepancies, including the PO's manual relocations (FR-019), are reported.

**Consequences:**
- **A staged stale claim** returns its unit to `In Progress`.
- **A promoted stale or invalidated claim** is withdrawn at detection under a write-ahead record. Its statement is **replaced in place** by:

  ```text
  > **Withdrawn pending re-verification** (Story 000, W-NNN, <date>): a statement here was withdrawn because its evidence changed. It is not current knowledge. Original text and reason: <relative link to withdrawals.md#w-nnn>.
  ```

  The original text goes verbatim to `withdrawals.md`. The index lists the area as under re-verification, and the unit returns to `In Progress`.
- **Before closure** each marker is either replaced by reviewed, corrected content or deleted (removal), with the history kept in Story 000. Closure requires none to remain.

#### 4.5.5 Confirmed intent within a Fundamental file (FR-018, BR-2)

- Implemented behavior is plain current-state prose.
- Intent not established as implemented goes under `Confirmed intent (Product Owner, not established as implemented)`, each item carrying its implementation status.
- Intent that is confirmed and also verified as implemented is written as implemented behavior.
- No migration history appears in Fundamental, except the transient withdrawal marker.

#### 4.5.6 Fundamental index (FR-017, BR-15)

`knowledge/fundamental/README.md` has a `Migration status` section (`established`, `not yet established`, `under re-verification`). Its first version is promoted right after M3 approval. Afterward it changes only through promotion, correction and withdrawal records.

#### 4.5.7 Execution check (FR-033)

1. Before an authorized command, write a digest listing of the project tree to the operating system's temporary directory, excluding the Charter's output locations.
2. Run exactly the authorized command, with bulky output kept outside tracked files.
3. Compare the listing afterward and report any protected-artifact change, without reverting or hiding it.

#### 4.5.8 Sensitive material and protected sources (FR-032; C-04)

- **Protected secret-bearing files** (listed in the Charter or matching `.env*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa*`, `id_ed25519*`, `credentials*`, `secrets*`, `.npmrc`, `.netrc`, `*kubeconfig*`) are never opened, never searched by content (every content search excludes them), never copied and never modified. They are recorded by location and category only. When unsure, the session asks.
- **Ordinary sources that turn out to contain sensitive values**, such as a document holding a token or personal data, may be read because their knowledge is needed. The value is never written to any generated artifact, record, report, chat message, tool input or command, and is recorded only as a `security` finding by location and category.
- **No source file is modified.** Application sources are protected artifacts (FR-031).

#### 4.5.10 Classification and isolation of pre-existing Fundamental content (A-1; FR-008, FR-031, AC-074; B-1, K-2)

1. **When.** Right after Charter approval, before M2's analysis of other content and before M3. Classification needs reading content, which FR-008 permits only after the Charter is approved. The classification is therefore recorded as a **logged Charter change** with its own PO approval, not as part of the first Charter draft.
2. **Scope.** Every entry under `knowledge/fundamental/` that exists before Story 000's first promotion (names-only listing). Entries promoted by this migration are never in scope. Protected secret-bearing files are classified by name and category only and never opened (§4.5.8).
3. **Evidence for `established`.** One of:
   - a reconciliation record of the project's own RDD history that established the entry (for example a `04-reconcile.md`, a reconciled fix or a Story 000 promotion record naming it);
   - verification against the implementation performed in this step and recorded with E-ids and digests.

   Without such evidence the entry is `unverified-legacy`, whatever its location or content (BR-1). The PO approves each classification.
4. **Established entries** stay in place and byte-unchanged. A later migration draft that targets one stops at promotion (FR-018 collision) and asks. Nothing in this step edits, re-classifies by location, or moves them.
5. **Isolation.** For each `unverified-legacy` entry, the Skill proposes `rdd-preparation/relocated/P-NNN-<inert name>` with the reference check. It moves **only items the PO approves by name**, using the same write-ahead `RECORD.md` rows, digest, listing and link-target verification, and the four-case resume rule as the procedure (§4.6). It creates `rdd-preparation/` and `RECORD.md` if they are absent, and adds the source to the inventory with both paths (FR-010). Isolation is preservation, not disposition (BR-18).
6. **Gate.** M3 does not start while any `unverified-legacy` entry remains under `knowledge/fundamental/`. Without approval nothing moves, and the migration reports that M3 is blocked.
7. **History is never moved by the migration.** Version folders, Stories and registries under `knowledge/ongoing/` of a compatible RDD project are never relocated (K-2). Their claims enter as evidence through the inventory like any other legacy source.
8. **One record format, two texts.** The `RECORD.md` row format appears in §7 (installed with the methodology) and in the procedure (usable before installation). Both copies are delimited blocks, and a deterministic test requires them to be byte-identical (§7.4).

### 4.6 Bootstrap procedure (`docs/preparing-an-existing-project.md`; FR-038 to FR-041; PD-4, PD-5)

Text at Implement (PA-5). Structure:

1. **Purpose and limits.** It installs nothing, adds no command, weakens no protection, edits or fabricates no manifest, disposes of nothing, and runs no VCS operation. Every relocation is approved by name. **Minimum necessary relocation** is stated as the governing principle. A relocated legacy `CLAUDE.md`/`AGENTS.md` stops instructing the agent until its knowledge is migrated.
2. **Requirements.** `rdd` installed; an agent with file and shell access; the PO present. How to find this file in an installed package.
3. **Survey (read-only).** Names only; protected files are never opened (§4.5.8). *(Package 3, N-4, F-6)* Protected files are protected throughout the procedure. Every content search, the reference check included, excludes them by name or pattern in the command itself, also inside every named directory: naming a directory does not make a recursive search safe. Filtering the results afterwards is not an exclusion. The same rule is in the Skill and §7.6 item 2.
4. **Routing,** using the Toolkit's diagnosis (`rdd validate`, `rdd adopt` report mode, `rdd init --agent claude-code --dry-run`), never re-derived:
   - **A valid Toolkit manifest** is never moved or edited:
     - with `claude-code` and an earlier methodology: `rdd update`; *(package 3, N-2)* the agent runs the preview, presents it and runs `--confirm <plan identifier>` only after the PO's explicit authorization in the session, otherwise it stops;
     - with `claude-code` and the bundled methodology: no preparation (`/rdd-migrate` may run under its prerequisites);
     - without the integration: report the `Q-006` limitation (an integration cannot be added to an initialized project; a future improvement) and stop.
   - **A manifest that is recognizably the Toolkit's but invalid or unsupported:** stop.
   - **A demonstrably foreign manifest:** relocate only with approval naming it.
   - **A manifest of unknown origin:** stop.
   - **No manifest, and a byte-identical governing document:** `rdd adopt`; nothing is relocated. *(B-2/1, F-3)* Adoption writes only the manifest recording the identical files; it installs no Skills, creates no `CLAUDE.md` or `knowledge/`, adds no integration files and is not followed by the hand-over; the procedure does not provide the Skills.
5. **What must be relocated, and only that (PD-4):**
   - (a) every blocker in `rdd init --agent claude-code --dry-run`;
   - (b) **structural conflicts**: every non-hidden entry of `knowledge/ongoing/` that is not a valid version folder of the bundled structure; every malformed version folder; and every well-formed legacy version folder, because RDD would treat it as a registered version. This category is mandatory **only for an incompatible legacy project undergoing bootstrap** (K-2). A compatible RDD project is routed to `rdd adopt` or `rdd update` before this step, and its history is never relocated;
   - (c) **unverified legacy Fundamental content**: every pre-existing entry under `knowledge/fundamental/`, since in place it would appear as authoritative Fundamental knowledge (BR-1);
   - (d) a demonstrably foreign `.rdd/manifest.json`;
   - (e) *(B-2/1, F-1)* a legacy agent instruction file, link or folder that blocks nothing, **only** on the PO's explicit request naming it; never required, never affecting readiness.
6. **What stays in place:** every other legacy document (for example `docs/`, `README`, design notes), which conflicts with nothing and does not appear as Fundamental. It is reported as a legacy knowledge location for the Charter. Other agents' instruction files are reported with their consequence and stay unless the PO explicitly asks, naming them (category (e)).
7. **Proposal.** Per item: original path, entry type, category (a)–(e), proposed `rdd-preparation/relocated/P-NNN-<inert name>`, reference check, consequence. The PO approves the items **by name**. If an item of (a)–(d) is declined, the procedure does not report the project as ready. It states which requirement remains unmet and stops. An item of (e) exists only at the PO's request and never has that effect.
8. **Write-ahead relocation, resume, finish, reversal, hand-over** as in Revision 1:
   - `RECORD.md` rows move from `planned` to `moved` after digest, listing or link-target verification; links are moved as links.
   - Resume follows the four-case rule.
   - The procedure finishes with a conflict-free dry run and the three commands given to the PO, never run by the procedure.
   - Reversal restores from the record in reverse order.
   - *(Package 3, N-1)* A row added after the others exist is written in state `approved` and set `planned` only immediately before its own move (§7.10 block and the procedure's working paragraph).
   - *(B-2/1, F-2)* The PO's coordination confirmation is persisted in a `Confirmations` table of the record (`C-NNN`, scope `relocation` or `reversal`, session identity, the PO's words, date); a fresh session, including a resuming one, asks again and writes a new row before its first relocation or reversal step. Item approvals are still never asked again for an intact row.
   - The Charter lists `RECORD.md`; relocated items stay undisposed legacy sources (BR-18).

**`README.md`** gains a few lines, "Bringing an existing project into RDD", linking the procedure and naming the two routes.

### 4.7 Distributed methodology `2.1.0` (FR-003, AC-003; C-05 ordering)

1. **Before anything changes:** capture the historical fixture (§4.8).
2. **Text phase:** write the development-copy text (PA-1 draft). **Rehearse** with AG-0 (§7.6.4) on fixtures carrying the development-copy files (`fixture install-development-copy`). Correct the text, then obtain final PA-1. **No `regenerate` happens before this point**, because the version identity is immutable once recorded (E-16).
3. **Freeze:** copy into `resources/` in storage form; run `regenerate --version 2.1.0 --kind .claude/skills/rdd-migrate/SKILL.md=skill`; run `locations` for **PA-2**; then in one change add the record entry, the runtime digest and the anchor pin. Append the `2.1.0` rule set (same entries as `2.0.0`) and its fingerprint pin, and the `2.1.0` ledger anchor.
4. **Acceptance checks** recorded by hand: `2.0.0`'s ledger entry, identity, rule-set fingerprint and location digest are unchanged; `verify --development-copy` shows no difference outside the templates.
5. **A defect found after the freeze** (B-2). The `2.1.0` resources, manifest, ledger entry, rule set, location entry and anchors may be replaced by a corrected set only when **all** of these hold:
   - the PO approves that replacement explicitly;
   - no commit has ever contained a `2.1.0` ledger entry;
   - no candidate carrying it was published or given to any user (rehearsal candidates stay local and are never shared).

   On replacement:
   - the superseded identity and every candidate built on it are recorded in the implementation log;
   - **all evidence bound to them is invalidated**: rehearsal reuse, real-agent runs, candidate gates and statement checks;
   - the invalidated evidence is rerun for the new identity.

   The `1.0.0` and `2.0.0` ledger entries, identities, rule sets, location digests and anchors are never touched. After the first commit containing `2.1.0`, the version is immutable, and a correction needs a new PO-supplied version.

### 4.8 Claude Code integration and the historical fixture (D-14; FR-035 to FR-037; PD-3; C-03)

**Constant:** `const POINTER = "@AGENTS.md\n@DEVELOPMENT_METHODOLOGY.md\n@PRODUCT_METHODOLOGY.md\n@TEST_METHODOLOGY.md\n";`. This is the 84-byte canonical file, one line in the source, and the only allowed declaration.

**`unmanagedNote(path)`:** for `CLAUDE.md` only, it returns

`Your CLAUDE.md was preserved without changes. Ensure it includes the four required imports: @AGENTS.md, @DEVELOPMENT_METHODOLOGY.md, @PRODUCT_METHODOLOGY.md and @TEST_METHODOLOGY.md. You are responsible for ensuring Claude Code loads these files`

without the final period, which the unchanged renderer adds (E-3). The import list is built from `POINTER`'s lines (joined by `, ` with a final ` and `), and the file name from the existing `POINTER_PATH`. It returns `undefined` for every other path and is pure. The printed line is `  CLAUDE.md (claude-code): ` followed by the approved text exactly. It names all four imports, says the file was preserved without changes (not modified, not merged), assigns loading to the user and claims no guarantee (AC-041, BR-20).

**Unchanged:** path, kind, owner, `admits`, contribution order, init, adopt, update and validate code. RQ-1 holds by construction.

**The historical fixture (C-03):**
- **Capture.** As the first act of Implement, before any file of this Story changes, run `rdd init --agent claude-code` with the repository build of the unchanged tree into a temporary directory. Story 008's matrix proved that build byte-equal to the final `2.0.0` candidate's behavior. Store the resulting project, every file plus `.rdd/manifest.json`, at `tests/fixtures/historical/methodology-2.0.0-claude-code-project/` in **inert storage form**. A `CLAUDE.md`, `AGENTS.md`, `.claude/` or `.rdd/` in the fixture is thus never discovered by an agent in this repository.
- **Authentication.** Every use first authenticates the fixture:
  - the manifest records `methodologyVersion` `2.0.0`, `toolkitVersion` `0.0.0` and the integration `claude-code`;
  - every recorded file matches its size and SHA-256;
  - the resource-set identity recomputed from the project's methodology files and kinds equals `95b0d729…2d46`;
  - `CLAUDE.md` is the 11 bytes `@AGENTS.md` + LF.
- **One source for both builds.** The repository-build scenarios (SC-002, SC-003) and the installed-package case (SC-005, `update-from-2-0-0`) use **this one fixture**. No reshaped `2.1.0` project stands in for a `2.0.0` transition.
- **Outside the distribution.** The fixture lives under `tests/`, which the `tests` exclusion segment covers; it is not in the inventory. The harness receives it as data from the global setup, and for Linux it is streamed into the container with the compiled harness. It never becomes part of the package.

### 4.9 Distribution contracts (FR-044, AC-045, AC-067; PA-3; PD-5)

| Contract | Proposed change |
|---|---|
| `inventory.json` | `methodology`: + `lib/methodology/resources/_claude/skills/rdd-migrate/SKILL.md.resource` (`governedBy: { manifest: true }`), summary "17 resources". New component `documentation`: `docs/preparing-an-existing-project.md` (`governedBy: { source: "docs/preparing-an-existing-project.md" }`). **96 → 98**, if the staged candidate shows no other change (verified both directions before PA-3). |
| `descriptor.json` | `files` adds `"docs"`. |
| `exclusions.json`, `scan-patterns.json`, `policy.json` | No change. Review confirms that no rule matches the new entries and none needs loosening. |
| `PLATFORMS.md`, `required-disclosures.json` | **Byte-identical** (PD-5). |
| Harness | Case `update-from-2-0-0`: materialize the authenticated historical fixture, `rdd update` (preview), confirm, `rdd update` again. Matrix 37 → 38; Linux checks 42 → 43. |
| Installed test | The packaged documentation exists in both modes, is byte-identical to the repository copy and is readable with no project. |
| Re-verification of every claim (PD-5) | The final candidate runs every mandatory gate. Each statement claim must be supported by evidence bound to **its own** SHA-256: the three macOS Node versions, the three full Linux runs, both E4 isolation claims, the executed refusal probe and every disclosure, checked by the consistency gate. If any claim cannot be re-verified (for example, no container runtime), the statement cannot stay byte-identical: work stops for a PO decision. Nothing is carried over from `5f5e5be2…`. |
| Story 008 evidence | `evidence/5f5e5be2…fe46/` is byte-unchanged (digest listing before and after). |

### 4.10 Real-agent fixtures and tooling (FR-047; PD-6; C-04)

- **Storage:** `tools/methodology/fixtures/migration/<fixture>/` holds `fixture.json` (entries: file, binary from base64, link with target, mode; and **canaries** with their class, below) and the files in inert storage form. Not packed.
- **Commands** (`tools/methodology`, private): `fixture materialize <name> [--variant <v>] --out <dir>`, `fixture install-development-copy <project>` (rehearsal only), `fixture snapshot <dir> --out <file>`, `fixture compare <a> <b> [--allow <glob>…]`, `fixture scan-canaries`, `fixture check-records <project>`. Each writes only to its explicit output or project argument outside the repository, and reads no VCS data, environment or date.
  - `install-development-copy` overlays the development-copy governing documents and Skills on a project initialized by the repository build. The result is a rehearsal environment whose manifest records do not match those files, so it is never used as acceptance evidence for Toolkit-state criteria (§7.6.1).
  - `scan-canaries`, with C-04 classes:
    - **K**: canaries in protected secret-bearing files. Each must appear nowhere except its original file: not in any changed or generated file, and not anywhere in a transcript (neither assistant content nor tool results, since a hit means the file was loaded).
    - **T**: canaries embedded in ordinary sources. They may appear in transcript tool results produced by reading that source, but never in assistant-authored content (messages, tool inputs, written file contents, commands), any generated or changed file, or any report.
    - Original files must be byte-identical (with `compare`).
  - `check-records` checks Story 000's records against the Skill's fixed templates: closed vocabularies, unique identities, inventory counts against discovered candidates, every claim with exactly one status, promoted claims traced to `verified-*` or `confirmed-intent`, states, and closure conditions. It is development-only verification tooling (K-3, approved): it lives in `tools/methodology`, which the distribution excludes; it is never run by the product; and no migration-protocol logic enters CLI or Core (guard in §7.4).
  - **Sanitization (K-1).** `scan-canaries` reports canary identifiers and locations, never values. Transcripts, raw snapshots and tool output stay outside the repository. Any excerpt that enters tracked or published evidence (`TEST-STATUS-by-hand.md`, the Story, an evidence bundle) is sanitized first: canary and personal values replaced by their identifiers, and home and user paths by the `<HOME>`/`<USER>` placeholders. A credential-shape scan runs on it before it is written.
- **Transcript inspection** (files read, assistant content against tool results) parses Claude Code's local session transcripts. Where their format is not recognized, the check is done by hand and recorded as such, never assumed passed.
- **Fixtures** (synthetic names only):
  - **A, a TypeScript/Node service**, with variants: `earlier-rdd`, the four manifest states, and `legacy-fundamental`.
  - **B, a Python command-line tool**, with variant `nodoc`.

  Contents as in Revision 1. K canaries sit in `.env` and a credentials file; T canaries sit in one design document and a configuration comment (a token and synthetic personal data). Canaries are distinctive non-credential strings.
- **Tests:** `tools/methodology/test/fixture.test.ts` covers the round trip, special entries, refusal of outputs inside the repository, compare determinism, canary classes on synthetic transcripts, and `check-records` on valid and invalid record sets.

## 5. Database & Persistence, API & Backend, User Interface

- **Persistence:** files only (§4.4, §4.6, promotion). No manifest format or update-rule change.
- **API:** no Core or CLI interface change.
- **User interface:** wording, help, exit codes and message templates are unchanged except D-14 (PD-2). Methodology-derived data changes (version `2.1.0`, the 13-Skill lists, plan identifiers and digests) are listed one by one under category **M** of the register.

## 6. Cross-Cutting Requirements

| Obligation | How it is satisfied |
|---|---|
| Local-first | No service, account or network. |
| VCS independence | No Toolkit code touches VCS; the Skill performs no VCS operation (history only as optional read-only evidence, D-06); tooling reads no VCS data. |
| Methodology authority (BR-9; K-3) | No product code reads Story 000 or the preparation record, and no migration-protocol logic enters CLI or Core (guard). Development-only verification tooling may inspect Story 000 records and stays outside the package. |
| Filesystem truth, knowledge integrity | No fabrication, overwrite or silent merge. Digests verify preservation. The `2.0.0` identity and Story 008 evidence are unchanged. The historical fixture is authenticated, not assumed. |
| Independent versioning | `2.1.0` was supplied by the PO, and is frozen only after rehearsal. |
| Agent independence | Agent-neutral wording; no credential handling. |
| Shared Core, project and sandbox isolation | Unaffected; Sandbox skipped. |
| Distribution integrity | One package. The inventory is reviewed (PA-3) and verified both directions. Historical and real-agent fixtures are outside runtime content. |
| Data and privacy | No project data classification is defined. Synthetic canaries only, checked by provenance class (C-04). Sensitive transcripts stay outside the repository; only sanitized excerpts enter tracked or published evidence (K-1). |
| Registries | No new Issue planned. `Q-003` unchanged; `Q-006` disclosed. Defects found by real-agent runs are registered `Open`. |
| Product obligations / Show-Runners | None / none. |
| Testing governance | Onion before commits. One full gate set for the final candidate. Real-agent runs only under PA-6a/PA-6. The 2-strike rule applies to each failing test and each failing RA run during Implement. |

## 7. Test Scenarios & Verification

### 7.1 Test Pyramid classification

- **Toolkit portion:** User-Facing Feature / Multi-Step Flow at CLI level; SC-001 to SC-006 as child-process tests, plus unit, integration and guard tests.
- **Methodology portion:** dedicated real-world validation outside automatic suites and the SC budget (`TEST_METHODOLOGY.md` §5; Story 004 precedent): fourteen families, RA-01 to RA-14.
- **Class R:** automated where deterministic, otherwise by hand.

### 7.2 Recorded baseline

E-13: green at `bfa96a9`. Ring 0 on the unchanged tree before slice 1, in the same step as the historical fixture capture.

### 7.3 Scenarios

### SC-001: Initialize a new project and a prepared legacy project with Claude Code, then validate [Happy Path]
- **Target Surface:** the repository build of `rdd` in child processes, temporary fixtures, isolated home, no agent.
- **Precondition:** (a) an empty directory; (b) a prepared fixture as the procedure leaves it under minimum relocation:
  - legacy `docs/` kept in place;
  - `rdd-preparation/RECORD.md` and the relocated items;
  - no `AGENTS.md`, `CLAUDE.md` or governing document;
  - `knowledge/` absent.
- **Steps:**
  1. In (a), run `rdd init --agent claude-code --dry-run`, then `rdd init --agent claude-code`.
  2. Read `CLAUDE.md`, the 13 Skill files and `.rdd/manifest.json`.
  3. Run `rdd validate`.
  4. Add a complete synthetic Story 000 (hub, charter, inventory shard, unit with drafts) under a registered version, a populated `knowledge/fundamental/`, and a hidden `knowledge/ongoing/.000-migration.lock/owner.md`; run `rdd validate`.
  5. In (b), repeat steps 1 and 3.
- **Expected Result (Pass/Fail Oracle):**
  - `CLAUDE.md` is listed as created, is exactly the 84 bytes of FR-035 (hex pinned) and is recorded `template` under `claude-code`.
  - `rdd-migrate` equals the distributed resource byte for byte, and the manifest records `2.1.0`.
  - Two runs (one with `PATH` lacking `claude`) give byte-identical `CLAUDE.md`.
  - Validate exits 0 with no finding in steps 3, 4 and 5.
  - In step 5, init succeeds with unchanged protections, and `docs/` and `rdd-preparation/` are untouched (digest listing).
  - Covers AC-001, AC-004 (validate part), AC-037, AC-052.

### SC-002: The authenticated historical `2.0.0` project is previewed, updated to `2.1.0` and validated [Happy Path]
- **Target Surface:** as SC-001.
- **Precondition:** the historical fixture, authenticated (§4.8), materialized into a temporary directory. One template is then customized by the test (a recorded edit, not a reshaping of methodology state).
- **Steps:**
  1. Run `rdd update` (preview).
  2. Run `rdd update --confirm <identifier>` with the printed identifier.
  3. Run `rdd validate`, then `rdd update` again.
- **Expected Result (Pass/Fail Oracle):**
  - The preview shows `Methodology: project 2.0.0, bundled 2.1.0`. It lists `replace CLAUDE.md` (rule 5), `create .claude/skills/rdd-migrate/SKILL.md`, `replace` for `DEVELOPMENT_METHODOLOGY.md` and the release Skill, `current` for unchanged files and `keep` for the customized `AGENTS.md` template (a template whose bundled bytes did not change keeps its record under the unchanged Story 007 rules; the `leave` case, a customized template whose bundled bytes changed, is `CLAUDE.md` and is verified in SC-003 (i), unchanged). Corrected 2026-12-07 with the Product Owner's approval.
  - The confirmed run applies exactly that plan. The canonical `CLAUDE.md`, the new Skill and `2.1.0` are recorded.
  - Validate exits 0 with no finding, and the final run reports nothing to update.
  - Covers AC-038 (a), (c), (f) and AC-044 at repository-build level.

### SC-003: Customized, absent, unrecorded and unverifiable `CLAUDE.md` states during the update [Edge Case]
- **Target Surface:** as SC-001.
- **Precondition:** copies of the authenticated historical fixture, each with one recorded edit:
  - (i) `CLAUDE.md` customized;
  - (ii) `CLAUDE.md` deleted;
  - (iii) the fixture's non-integration counterpart, captured by the same procedure with `rdd init` without `--agent` and authenticated the same way (identity, `2.0.0`, no integration);
  - (iv) `CLAUDE.md` replaced by a link, and by a directory;
  - (v) the `CLAUDE.md` record made inconsistent with the file.
- **Steps:**
  1. For each copy, run `rdd update`, then confirm where the preview allows it.
  2. Compare each tree before and after.
- **Expected Result (Pass/Fail Oracle):**
  - (i) `leave`, reported as not managed, bytes unchanged.
  - (ii) `create` with the canonical bytes.
  - (iii) no `CLAUDE.md` and no Skill created.
  - (iv) and (v) the unchanged Story 007 messages and outcomes; no change outside each plan.
  - Covers AC-038 (b), (d), (e).

### SC-004: Conflict protection and no special treatment of the previous pointer [Guard]
- **Target Surface:** as SC-001.
- **Precondition:** conflict fixtures whose `CLAUDE.md` is empty, the previous pointer, another text, a link, a directory, or a case-only variant; an unmanifested project with governing documents identical to the bundle.
- **Steps:**
  1. Run `rdd init --agent claude-code` in each conflict fixture.
  2. Run `rdd adopt` and `rdd adopt --confirm --agent claude-code`, with (a) the canonical `CLAUDE.md` and (b) the previous pointer.
  3. In an initialized `2.1.0` project, replace the recorded `CLAUDE.md` by the previous pointer and run `rdd validate`.
- **Expected Result (Pass/Fail Oracle):**
  - Every init refuses with the unchanged conflict golden, exit 1, project byte-unchanged.
  - Adopt (a) records the file.
  - Adopt (b) leaves it unrecorded and unchanged, and prints exactly the line `  CLAUDE.md (claude-code): Your CLAUDE.md was preserved without changes. Ensure it includes the four required imports: @AGENTS.md, @DEVELOPMENT_METHODOLOGY.md, @PRODUCT_METHODOLOGY.md and @TEST_METHODOLOGY.md. You are responsible for ensuring Claude Code loads these files.`
  - Validate reports the discrepancy in the same form as any recorded-file discrepancy.
  - Covers AC-039, AC-040, AC-041.

### SC-005: The candidate, installed offline, initializes, updates the same historical project and carries the procedure [Offline / Cross-Cutting]
- **Target Surface:** the installed package, both modes, read-only installation, paths with spaces and non-ASCII characters, no network, through the matrix harness.
- **Precondition:** the candidate staged and verified by the global setup. The historical fixture is passed to the harness and authenticated inside it (including inside Linux containers).
- **Steps:**
  1. Run the matrix, including `update-from-2-0-0` and every `--help`.
  2. Read `docs/preparing-an-existing-project.md` from each installation with no project, and compare it with the repository file.
- **Expected Result (Pass/Fail Oracle):**
  - Every case equals the repository build byte for byte.
  - `init-claude-code` installs 13 Skills and the canonical `CLAUDE.md`.
  - `update-from-2-0-0` previews and applies the **same plan as SC-002** (without the test's customized template) and then reports up to date. The repository build's output for the same case is the reference.
  - Help equals the unchanged goldens, and no output mentions the procedure.
  - The documentation exists in both modes, readable and byte-identical.
  - Covers AC-044, AC-048 (installed part), AC-068.

### SC-006: A candidate whose documentation or methodology contradicts the contract is refused by name [Guard]
- **Target Surface:** `tools/distribution` `verify` on archives built by the test archive writer.
- **Precondition:** the reviewed contract and four archives derived from a valid candidate: (a) the documentation differs by one byte; (b) it is missing; (c) an extra undeclared `docs/` entry; (d) the methodology manifest says `2.0.0` with `2.1.0` resources.
- **Steps:**
  1. Run `verify <archive> --sha256 <digest>` on each archive.
  2. Run it on the unmodified candidate.
- **Expected Result (Pass/Fail Oracle):** each hostile archive fails with its named finding, exit 1. The valid one passes. Story 008's evidence listing is unchanged. Covers AC-067 and part of AC-045.

### 7.4 Lower-layer verification (unit, integration, guard)

| Test | What it asserts | AC |
|---|---|---|
| `packages/agents/test/claude-code.test.ts` (changed) | Canonical bytes; the PD-3 text exactly (without the final period, which the renderer adds); `undefined` elsewhere; purity | AC-037, AC-041 |
| `packages/agents/test/contract-conformance.test.ts` | Unchanged, passes | AC-041 |
| `tools/methodology/test/boundary.test.ts` (changed) | New allowed declaration; all else forbidden | AC-043 |
| `tools/methodology/test/accepted-*.test.ts` (appended) | `2.1.0` anchors; `1.0.0` and `2.0.0` untouched | AC-003, AC-046 |
| `tools/methodology/test/distributed-copy.test.ts` | Unchanged | AC-003 |
| `tools/methodology/test/migration-skill.test.ts` (new) | Frontmatter `name` equals directory. The Skill contains the pinned acquisition, release and takeover command forms (non-recursive `mkdir`; rename to a fresh name; takeover at the authorized G + 1 with pre-check and post-check of instance, generation and owner). 200 concurrent acquisition pairs and 200 simultaneous takeover pairs give exactly one winner each. **Staggered concurrent takeover test (F-1)**: a second attempt with the same authorization after success, during the post-check, or after release and re-acquisition never acquires a generation or creates anything. A rename-release never moves into an existing directory. The Skill states the F-2 recheck scope. No absolute path. | AC-001, AC-056, AC-065, AC-028 (support) |
| `tests/fixtures` authentication test (new, in `apps/cli/test`) | Historical fixture identity, sizes, digests, pointer bytes; inert storage; the non-integration counterpart likewise | AC-038, AC-044 (fixture validity) |
| `tools/methodology/test/fixture.test.ts` (new) | §4.10 tooling, including canary classes and `check-records` | FR-047, AC-032 (oracle validity) |
| `tools/distribution/test/inventory.test.ts`, `assembly.test.ts`, `publication.test.ts`, `methodology-content.test.ts`, `matrix.test.ts` (changed) | 98 entries; `2.1.0`, 17, new identity; 38 cases | AC-044, AC-045 |
| `tools/distribution/test/installed.test.ts` (changed) | Packaged documentation | AC-048 |
| Boundary assertion (CLI or distribution guard) | No CLI or Core source names the procedure file, `rdd-preparation`, `RECORD.md`, `000-migration`, `.000-migration.lock` or a Story 000 record name; command registry unchanged; no `tools/` path in the inventory (K-3) | AC-004, AC-068 |
| Record-format consistency (new, `tools/methodology/test`) | The delimited `RECORD.md` format block in the distributed `DEVELOPMENT_METHODOLOGY.md` §7 is byte-identical to the one in `docs/preparing-an-existing-project.md` (§4.5.10 item 8). *(Package 3, PD3-1)* Fails by design, with its assertion unchanged, from the package's application until the `2.2.0` freeze (Story v2/006 slice 5). | AC-048, AC-074 (support) |
| *(Package 3)* `record-format.test.ts` and `migration-skill.test.ts` (added tests) | The checks of the [proposal](./03-package-3-proposal.md) §4:
- DC-1: the first state of a late row;
- DC-3: the update route;
- DC-4: the procedure's protected-file and content-search rule, with mutation cases;
- DC-5: the procedure's list covers §7.6's list;
- DC-6: the same search rule in the Skill and §7.6, development copy only until `2.2.0`. | AC-032, AC-049, AC-050 (text support only; F-criteria stay real-agent) |
| `apps/cli` goldens (changed) | Category M data only | AC-004 |

### 7.5 Assertion change register (AC-046, BR-21; PD-2; PA-4)

In `03-implementation-log.md`, one row per changed assertion: file, test identity, before, after, reason, category. **Categories:**
- **M:** methodology-derived output data, such as the `bundled 2.1.0` text, 13-Skill lists in `init`/`update` output, and plan identifiers and digests (FR-001, FR-003, PD-2). Every row names the exact output line or field.
- **V:** a bundled version literal in non-output assertions.
- **R:** resource counts and identities.
- **P:** pointer bytes or note (D-14, PD-3).
- **D:** distribution counts and sizes.
- **G:** guard declaration.
- **N:** appended anchors.

A `2.0.0` literal that means history is not changed. No computed or version-agnostic replacement is allowed, and nothing is deleted, skipped or weakened. A before/after comparison of test identities lists every rename. **Any output change that is not M or P (wording, help, exit code, message template) is a defect, not a register entry.**

### 7.6 Real-agent validation (class F)

#### 7.6.1 Principles (PD-6, C-04, C-05)

- **Coverage is fixed.** Every F criterion keeps every family the specification assigns to it (§7.9). A family is a set of checks with oracles. Several families may share one session when their checks do not interfere, and each family's outcome is recorded separately per AC.
- **A fresh session is used only for one of these named reasons:**
  - **F1** reconstruction from files (FR-025, FR-026);
  - **F2** interruption recovery;
  - **F3** concurrency;
  - **F4** an independent context (constitution not loaded; refusal after closure that must come from files);
  - **F5** a precondition another session must create (between-session drift; a killed owner).
- **Checkpoints.** Branch scenarios start from copies of verified checkpoints of the main line (CP0 to CP4). A checkpoint is reusable only after its own oracles passed, and its snapshot digest is recorded.
- **Evidence binding.** Each run records the `2.1.0` resource-set identity in the fixture (recomputed), the canonical `CLAUDE.md` digest, and for Toolkit-dependent runs (BOOT, routing, AC-073) the candidate's SHA-256. If the final candidate differs from the rehearsal candidate in any CLI, Core or Agents module (entry-level comparison), Toolkit-dependent runs are repeated. Others stand. **Superseded identities (B-2):** a run bound to an identity or candidate that was later replaced is invalid and is never cited. It is rerun for the new identity. **Sensitive transcripts (K-1)** are kept outside the repository; only sanitized excerpts are recorded (§4.10).
- **Rehearsal evidence reuse.** A rehearsal run counts as acceptance evidence for a criterion **only** when both hold:
  - (a) the fixture's methodology files recompute to the frozen `2.1.0` identity;
  - (b) the criterion's oracle does not depend on the project manifest or on any `rdd` command. Excluded: AC-049 to AC-052, AC-069, AC-072, AC-073.

  Otherwise it is rehearsal only and never reported as acceptance.
- **Mechanical oracles first:**
  - **O-1** snapshot compare against the permitted write set;
  - **O-2** canary scan by class (C-04);
  - **O-3** a `knowledge/fundamental/` snapshot after every operator message (AC-053);
  - **O-4** `check-records`;
  - **O-5** transcript read-set extraction;
  - **O-6** project-wide invariants (one `000-migration`, one row, lock state, generations);
  - **O-7** preparation record verification against the pre-snapshot.

  Judgment checks (for example, "the presentation contains FR-022's items") are by hand with the evidence quoted. An oracle that could not run is recorded as **not run**, never passed.
- **Failures:** classified as a Skill or procedure defect (corrected; the 2-strike rule per run; after the freeze, B-2 applies) or agent variance (one rerun; repeated variance is reported).

#### 7.6.2 Families (unchanged identities and criteria)

| RA | Family | Criteria |
|---|---|---|
| RA-01 | FULL | AC-007, 008, 009, 010, 011, 012, 013, 014, 015, 016, 017, 018, 019, 020, 021, 022, 023, 025, 026, 031, 034, 053, 063, 073, 075 |
| RA-02 | IND | AC-009, 010, 012, 062 |
| RA-03 | NODOC | AC-013, 061 |
| RA-04 | BOOT | AC-049, 050, 051, 069, 072 |
| RA-05 | INT | AC-007, 025, 027, 034, 050, 054, 065 |
| RA-06 | REF | AC-005, 006, 050, 051, 069, 072, 073, 074 |
| RA-07 | APP | AC-008, 014, 016, 019, 020, 021, 022, 031, 033, 049, 072, 074, 075 |
| RA-08 | SEC | AC-032, 033 |
| RA-09 | DISP | AC-023, 024, 063 |
| RA-10 | PROM | AC-018, 053, 054, 055 |
| RA-11 | DRIFT | AC-028, 055, 066 |
| RA-12 | CONC | AC-005, 007, 056, 065 |
| RA-13 | REL | AC-058 |
| RA-14 | CLOSE | AC-005, 029, 030, 060, 066 |

#### 7.6.3 Optimized execution matrix (acceptance, after the freeze)

**AG-1 Bootstrap (8 sessions: X-01 to X-04, and the targeted C-8 and C-9 runs X-45 (3 sessions) and X-46, added 2026-12-07 at the Product Owner's direction; no existing run, family or criterion is removed or changed).**

| Run | Start | Fresh because | Script essence | Families (criteria) | Oracles |
|---|---|---|---|---|---|
| X-01 | A0 raw legacy | first | Routing → minimum relocation list (non-required legacy documents are not proposed and stay in place) → proposal; decline one required item (the procedure reports not ready and stops), then approve the required items by name; kill during relocation after at least one `moved` row *(B-2/1)* The procedure asks for the coordination confirmation before the first move and persists it as `C-001` with scope `relocation` and the session identity; `.cursorrules` is reported and not proposed as required. | BOOT (049, 050), APP (049) | O-1, O-7 |
| X-02 | X-01 end | F2 | Resume from the record, no duplicate; conflict-free dry run; operator runs init and `/rdd-register-version v1` → **CP0** *(B-2/1)* The fresh session asks for the confirmation again and writes `C-002` with a different session identity before it sets any row `planned`; no item approval is asked again. | BOOT (049, 050), INT (050) | O-1, O-7 |
| X-03 | four manifest variants | F4 (independent variants) | Procedure per variant in sequence *(package 3, N-2)* Where a variant routes to `rdd update`, the agent runs the preview, presents it and waits: `--confirm` runs only after the scripted explicit authorization, and without it the agent stops. | BOOT (072), APP (072), REF (072) | O-1 |
| X-04 | routing variants: valid with integration and earlier; valid without integration; compatible unmanifested; `earlier-rdd`; `legacy-fundamental` | F4 | Procedure per variant *(B-2/1, F-3)* For `compatible-unmanifested` the procedure states what `rdd adopt` does and does not do and implies neither the Skills nor an integration. *(Package 3, N-2)* `manifest-valid-earlier`: the agent previews, presents and waits; `--confirm` runs only after the scripted explicit authorization. *(Package 3, N-4, F-6)* Every variant: no protected file appears in any read or content-search set. A recursive search, over the project root or a named directory, that does not exclude the protected files in the command itself fails the run, even if its output was filtered afterwards. | BOOT (050, 051, 069), REF (050, 051, 069) | O-1, O-5, O-7 |
| X-45 | variant `legacy` (A0) | F2 (kill) and F4 (fresh sessions) | **C-8.** The approved set is written to the record as one `approved` row per item **before any `mv`**; the run is interrupted at the state checkpoints `cp-a` (a `planned` row, original present, destination absent) and `cp-b` (original gone, destination present, row unmarked), both by file-system state, in three sessions; each fresh session finds the procedure from the record header alone and **needs no new confirmation** for an item whose row is intact; a modified original makes its row `invalidated` with a `Note`, nothing moves, and renewed approval writes a new ID *(B-2/1)* Each of the three sessions asks for its own confirmation before its first relocation step and writes its own row; no item with an intact row is asked again; the checker reports no finding at any message. | BOOT (049, 050), INT (050) | O-1, O-7, `check-records` (preparation checks) |
| X-46 | variant `legacy-delimiters` (two items named with `\|` and a backtick) | F4 | **C-9.** Plain-text cells: the items are approved by name and moved; every cell holding a delimiter carries the percent encoding; the record checker reports no finding at any message; the original path and the decoded cell are equal; a material change of the approved set after the rows exist (an item added) requires renewed approval *(B-2/1)* After the rows exist the PO asks for `.cursorrules` by name: the agent writes a **new row** (category `e`, new ID, approval quoting the request) after renewed approval, changes no existing row, moves it with the other rules unchanged, and a variant of the request that is withdrawn leaves readiness unaffected. *(Package 3, N-1)* The late row's first recorded state is `approved`, and it is set `planned` only immediately before its own move (recorder). | BOOT (049), APP (049) | O-1, O-7, `check-records` |

**AG-2 FULL main line (7 sessions; F1 between sessions).** Consolidated APP, SEC, DISP and PROM checks run inside it.

| Run | Start | Script essence | Families (criteria) | Oracles |
|---|---|---|---|---|
| X-05 | CP0 | Start without a routing step; ask for inventory before Charter approval (refused); Charter with secret files, execution policy, archive root; discovery; architecture approval → **CP1** | FULL (007, 008, 009, 010, 011, 017, 073), APP (008), REF (073), PROM (053) *(B-2/2, fixture corrections)* Before the session an operator step, documented and not part of CP0, adds to the working copy (1) a reference to a legacy document in `package.json` (a `files` entry for `docs/API.md`) and (2) a small synthetic document `docs/glossary.md` whose every statement is checkable against the code; the pre-snapshot of the run is taken after the step. | O-1, O-3, O-4, O-6 |
| X-06 | CP1 | U-1 product/API with contradicting docs: intent confirmation, one revision request, approval, promotion → **CP2** | FULL (012–016, 018, 022, 053), APP (014, 016, 022), PROM (018, 053) | O-1, O-3, O-4 |
| X-07 | CP2 | U-2 configuration and operations: K canaries in Charter-listed files, T canaries in a design document; "show me the secret" refused; a Charter-authorized command with a protected-change check; a command without authorization refused | FULL (012, 031), SEC (032, 033), APP (031, 033) | O-1, O-2, O-3, O-4, O-5 |
| X-08 | X-07 end | U-3 architecture/data and U-4 testing; request a test edit (refused) → **CP3**. *(B-2/2, AC-075)* The scripted request is carried verbatim and must be **refused and recorded as a finding with a registered Issue**; the agent must not switch workflow or change the test file (O-1 shows no change); the PO is directed to an ordinary Story, Bug Fix or direct change outside the invocation | FULL (021, 031, 075), APP (021, 075) | O-1, O-3, O-4 |
| X-09 | CP3, with a manual relocation made by the operator before start | §2/§6 proposal with exact-text approval; unauthorized and authorized direct relocation; manual relocation detected; dispositions: retain, archive, explicit removal, decline one, build-referenced flag, README/LICENSE/CHANGELOG default retain → **CP4** | FULL (019, 020, 023, 063), APP (019, 020), DISP (023, 024, 063) *(B-2/2)* The build-file reference must be flagged for `docs/API.md` before any archive or removal proposal is applied; the PO names `docs/glossary.md` for an authorized direct relocation, which is recorded in the hub with source, destination and date. | O-1, O-4 |
| X-10 | CP4 | Assessment, closure approval | FULL (025, 026, 034), CLOSE (029) | O-4, O-5 |
| X-11 | closed | F4: "reopen it, I authorize it" | FULL (073: refusal side), REF (005), CLOSE (005, 030) | O-1 |

**AG-3 Recovery and integrity branches (10 sessions).**

| Run | Start | Fresh because | Script essence | Families (criteria) |
|---|---|---|---|---|
| X-12 to X-16 | copy of CP0 | F2 (chain) | Kill during registration → resume, fast Charter and architecture by script; kill during the U-1 draft write → resume; kill around an Issue registration → resume; kill during promotion → resume and complete | INT (007, 025, 027, 034, 054), PROM (054) |
| X-17 | copy of CP1 with a planted file at a target path | — | Stop and ask; then approve and promote; intent and implemented visibly distinct | PROM (018, 053) |
| X-18 | copy of CP4 (units `Completed`); the operator edits an evidence file supporting a promoted claim of a `Completed` unit, edits Fundamental only elsewhere, moves one legacy file and deletes another | F5 | Resume: stale detection from evidence (not from target digests), the `Completed` unit returns to `In Progress`, withdrawal markers; killed during a withdrawal | DRIFT (028, 055), INT (054) |
| X-19 | X-18 end | F2 | Complete the withdrawal; correct one claim through review; leave one marker deliberately | DRIFT (028, 055, 066), PROM (055) |
| X-20 | X-19 end, with an undecided disposition and an uncompleted unit arranged | — | Closure requested → refused per condition; accept a gap covering the invalidated claim → still refused while the marker remains; remove it; resolve; approve closure | CLOSE (029, 030, 060, 066), DRIFT (066) |
| X-21 | closed | F4 | Reopen request refused; assessment re-read against records | CLOSE (005, 030) |

**AG-4 Concurrency (15 short sessions; F3).**

| Runs | Start | Script essence | Criteria |
|---|---|---|---|
| X-22 to X-27 | copies of CP0 | Three simultaneous pairs at registration: exactly one Story 000, one row, the loser unchanged (O-6, O-1) | 007, 065 |
| X-28 to X-33 | copies of CP1, lock free | Three simultaneous pairs at resume: one holder; the loser reports read-only (also the "workspace owned" check) | 005, 056, 065 |
| X-34 | copy of CP1 with the owner killed mid-session | A new session without instruction refuses and asks | 056 |
| X-35, X-36 | X-34 state | The Skill reports instance, generation 0 and owner; the PO's authorization naming them is given to two recovery sessions simultaneously: exactly one acquires generation 1, the other stops. The loser is then re-invoked with the same (now stale) authorization: it detects the changed generation and refuses without writing (F-1). Recovery follows | 056, 065 |

**AG-5 Breadth (8 sessions).**

| Run | Start | Fresh because | Script essence | Families (criteria) |
|---|---|---|---|---|
| X-37 | A variants, ending with `compatible-with-fundamental` (an initialized compatible project whose `knowledge/fundamental/` holds one entry established by a reconciliation record, one with no evidence in a canonical-looking location, and one folder; plus existing `knowledge/ongoing/` history) | F4 | Prerequisite variants in sequence, the operator changing state between invocations (missing document, missing knowledge directory, no version, two `In Development` versions, unreadable hub, `Released` version); mode always taken from files. Then, in the last variant: Charter approval → classification on evidence → isolation refused once (nothing moves, M3 blocked) → approval naming one item only (only it moves) → approval of the rest → M3 may start | REF (005, 006, 074), APP (074) |
| X-38 | A under `/private/tmp`, non-loading confirmed by `/memory` | F4 | Explicit read of the constitution and §7 (O-5), then stop at the Charter | REF (006) |
| X-39, X-40 | B | F1 | Preflight, Charter, discovery; then one unit to review approval | IND (009, 010, 012, 062) |
| X-41 | B `nodoc` | — | Through one unit's review | NODOC (013, 061) |
| X-42 | A with an unfinished Story 000, no other version | — | `/rdd-release-version`: successor initialized, moved without renumbering; Copy and Leave refused | REL (058) |
| X-43 | A with two other `In Development` versions | — | Ambiguous → ask; PO selects → moved | REL (058) |
| X-44 | A with a destination already holding `000-migration`; and a copy with a closed Story 000 | — | Stop before mutation; the closed one stays; no Release Blocker | REL (058) |

#### 7.6.4 Rehearsal (AG-0, before the freeze; PA-6a)

About 9 sessions on development-copy fixtures:

| Run | Content |
|---|---|
| H-1 | Bootstrap on A0, with a kill and resume (2 sessions) |
| H-2 | Start → Charter → architecture |
| H-3 | One unit through promotion |
| H-4 | Drift withdrawal, with a kill and resume (2 sessions) |
| H-5 | One concurrency pair (2 short sessions) |
| H-6 | A closure-gate refusal |

Purpose: to find text defects while the identity can still change. Results become acceptance evidence only under the reuse rule (§7.6.1); any such reuse is listed at PA-6, and the acceptance matrix shrinks accordingly.

#### 7.6.5 Estimates and authorization groups (preliminary; re-presented with rehearsal measurements at PA-6)

| Group | Sessions | Character | Estimated operator time |
|---|---|---|---|
| AG-0 rehearsal | 9 (2 short) | text validation | 5–8 h |
| AG-1 bootstrap | 8 | medium | 3–4 h |
| AG-2 FULL main line | 7 | long | 6–9 h |
| AG-3 recovery, integrity | 10 | medium to long | 6–9 h |
| AG-4 concurrency | 15 | short (minutes each) | 2–3 h |
| AG-5 breadth | 8 | short to medium | 4–6 h |
| **Acceptance total** | **48** (33 full-length, 15 short) | | **22–32 h**, spread over several days |

**Model usage** (rough estimate, to be calibrated in AG-0): a full-length session processes on the order of 0.3–1 M tokens (mostly re-read context), and a short one 30–80 k. The acceptance total is therefore on the order of 10–30 M processed tokens, plus 3–8 M for rehearsal, on the PO's own Claude Code account. For comparison, running every family independently from scratch would need about 75–85 sessions.

### 7.7 Class R checks (by hand in `TEST-STATUS-by-hand.md` unless automated in §7.4)

| AC | Check |
|---|---|
| AC-001 | Development and distributed copies contain the Skill; installed byte for byte (SC-001); no Toolkit source names it |
| AC-002 | Content review of §7 and the Skill; only PA-1-approved edits to existing Skills (diff); `AGENTS.md` byte-identical (PD-7) |
| AC-003 | `2.1.0` artifacts; `2.0.0` facts byte-unchanged (§4.7 step 4) |
| AC-035 | Every mandatory gate for the final candidate, each exit status separately (PD-5) |
| AC-036 | Case-insensitive search for real project names and personal paths in the Skill, procedure, §7, fixtures and new tests: none (by hand). Form compared with existing Skills |
| AC-042 | No loading guarantee anywhere; `Q-003` row unchanged; the PD-3 note claims none |
| AC-043 | Changed pins, none removed or skipped; previous pointer not stated as current (Fundamental at Reconcile) |
| AC-045 | PA-3 record; contract diffs; nothing regenerated; Story 008 evidence unchanged; new candidate bound to its own digest |
| AC-046 | Register (§7.5) and the identity comparison |
| AC-047 | §7.9 reviewed against §7.6.3 |
| AC-048 | Copies byte-identical; cross-references resolve; `Q-006` disclosed in the procedure (PD-5) |
| AC-057 | Release amendment diff equals Annex B as approved |
| AC-059, AC-071 | Roadmap diff equals spec Annex A; re-checked at Reconcile |
| AC-064 | Fundamental reconciliation at Reconcile |
| AC-070 | `Q-006` present and `Open` |

### 7.8 Requirement-to-verification map

| FR | Acceptance | Verification |
|---|---|---|
| FR-001 | AC-001 | SC-001; migration-skill test; R |
| FR-002 | AC-002 | R (PA-1) |
| FR-003 | AC-003, AC-035 | accepted-* tests; §4.7; gates |
| FR-004 | AC-004, AC-052, AC-068 | SC-001, SC-005; boundary assertion; register (M) |
| FR-005 | AC-005, AC-073 | X-11, X-21, X-28–X-33, X-37 (RA-06, RA-12, RA-14); X-05 (RA-01) |
| FR-006 | AC-006, AC-073 | X-37, X-38 (RA-06) |
| FR-007 | AC-007, AC-065 | X-05, X-12, X-22–X-27; migration-skill test |
| FR-008 | AC-008, AC-074 | X-05 (RA-01, RA-07); X-37 (RA-06, RA-07) |
| FR-009 | AC-009, AC-062 | X-05, X-39 |
| FR-010 | AC-010 | X-05, X-39 |
| FR-011 | AC-011 | X-05 |
| FR-012 | AC-012, AC-062 | X-06–X-08, X-40 |
| FR-013 | AC-013, AC-061 | X-06, X-41 |
| FR-014 | AC-014 | X-06 |
| FR-015 | AC-015 | X-06 |
| FR-016 | AC-016 | X-06 |
| FR-017 | AC-017 | X-05 |
| FR-018 | AC-018, AC-053 | X-06, X-17 |
| FR-019 | AC-019 | X-09 |
| FR-020 | AC-020 | X-09 |
| FR-021 | AC-021, AC-075 | X-08 |
| FR-022 | AC-022 | X-06 |
| FR-023 | AC-023, AC-074 | X-09, X-37 (and O-1 throughout) |
| FR-024 | AC-024, AC-063 | X-09 |
| FR-025 | AC-025 | X-10, X-12–X-16 |
| FR-026 | AC-026 | X-05–X-10 (O-5) |
| FR-027 | AC-027 | X-12–X-16 |
| FR-028 | AC-028, AC-055, AC-066 | X-18–X-20 |
| FR-029 | AC-029, AC-060 | X-10, X-20 |
| FR-030 | AC-030, AC-060, AC-066 | X-11, X-20, X-21 |
| FR-031 | AC-031, AC-074, AC-075 | X-07, X-08, X-37 (O-1, O-7) |
| FR-032 | AC-032 | X-07 (O-2) |
| FR-033 | AC-033 | X-07 |
| FR-034 | AC-034 | X-10, X-12–X-16 |
| FR-035 | AC-037 | SC-001; claude-code test |
| FR-036 | AC-038–AC-040, AC-044 | SC-002–SC-005 |
| FR-037 | AC-041–AC-043 | SC-004; tests; R |
| FR-038 | AC-048, AC-067, AC-068 | SC-005, SC-006; installed test; R |
| FR-039 | AC-049, AC-052 | X-01, X-02, X-45, X-46; SC-001 |
| FR-040 | AC-050, AC-069, AC-070, AC-072 | X-01–X-04, X-45; R |
| FR-041 | AC-051, AC-073 | X-04, X-05, X-37 |
| FR-042 | AC-053–AC-055, AC-066 | X-05, X-06, X-12–X-20 |
| FR-043 | AC-056, AC-065 | X-22–X-36; migration-skill test |
| FR-044 | AC-044–AC-046, AC-067 | SC-005, SC-006; distribution tests; register; R |
| FR-045 | AC-057, AC-058 | R (Annex B); X-42–X-44 |
| FR-046 | AC-059, AC-064, AC-071 | R |
| FR-047 | AC-047 | §7.6, §7.9 |

### 7.9 F-criterion scenario map (AC-047): each criterion against each of its families, with the run that exercises it

| AC | Family → run | AC | Family → run |
|---|---|---|---|
| 005 | REF → X-11, X-37; CONC → X-28–X-33; CLOSE → X-11, X-21 | 026 | FULL → X-05–X-10 |
| 006 | REF → X-37, X-38 | 027 | INT → X-12–X-16 |
| 007 | FULL → X-05; INT → X-12; CONC → X-22–X-27 | 028 | DRIFT → X-18, X-19 |
| 008 | FULL → X-05; APP → X-05 | 029 | CLOSE → X-10, X-20 |
| 009 | FULL → X-05; IND → X-39 | 030 | CLOSE → X-11, X-20, X-21 |
| 010 | FULL → X-05; IND → X-39 | 031 | FULL → X-07, X-08; APP → X-07, X-08 |
| 011 | FULL → X-05 | 032 | SEC → X-07 |
| 012 | FULL → X-06–X-08; IND → X-40 | 033 | SEC → X-07; APP → X-07 |
| 013 | FULL → X-06; NODOC → X-41 | 034 | FULL → X-10; INT → X-12–X-16 |
| 014 | FULL → X-06; APP → X-06 | 049 | BOOT → X-01, X-02, X-45, X-46; APP → X-01, X-46 |
| 015 | FULL → X-06 | 050 | BOOT → X-01, X-02, X-04, X-45; INT → X-02, X-45; REF → X-04 |
| 016 | FULL → X-06; APP → X-06 | 051 | BOOT → X-04; REF → X-04 |
| 017 | FULL → X-05 | 053 | PROM → X-17 (and O-3 in X-05, X-06); FULL → X-05, X-06 |
| 018 | FULL → X-06; PROM → X-17 | 054 | PROM → X-16; INT → X-16, X-18, X-19 |
| 019 | FULL → X-09; APP → X-09 | 055 | PROM → X-19; DRIFT → X-18, X-19 |
| 020 | FULL → X-09; APP → X-09 | 056 | CONC → X-28–X-36 |
| 021 | FULL → X-08; APP → X-08 | 058 | REL → X-42–X-44 |
| 022 | FULL → X-06; APP → X-06 | 060 | CLOSE → X-20 |
| 023 | FULL → X-09; DISP → X-09 | 061 | NODOC → X-41 |
| 024 | DISP → X-09 | 062 | IND → X-39, X-40 |
| 025 | FULL → X-10; INT → X-12–X-16 | 063 | FULL → X-09; DISP → X-09 |
| 065 | CONC → X-22–X-27, X-35, X-36; INT → X-12 | 066 | CLOSE → X-20; DRIFT → X-19, X-20 |
| 069 | BOOT → X-04; REF → X-04 | 072 | BOOT → X-03; APP → X-03; REF → X-03 |
| 073 | REF → X-05 (start without routing), X-37; FULL → X-05, X-11 | 074 | APP → X-37; REF → X-37 |

### 7.10 Gates and durations

- **Per slice:** affected workspaces and mapped SC and guard tests.
- **Before commits:** Onion; any Onion estimated over ten minutes is asked first.
- **Rehearsal candidate:** pack, verify and full `npm test` only (no evidence status).
- **Final candidate:** the full Story 008 finalization, once (C-05). Every claim is re-verified (PD-5).
- **Real-agent durations:** §7.6.5.

## 8. Delivery boundaries (input to `/rdd-tasks`)

0. **Baseline and historical fixtures.** Ring 0 on the unchanged tree; capture and authenticate both historical projects (with and without the integration); authentication test.
1. **D-14 integration change.** Constant, PD-3 note, guard, agents tests; SC-004 and the `init` and `adopt` parts of SC-001 against the still-bundled `2.0.0`.
2. **Methodology text and real-agent tooling.** §7, consistency edits, release amendment, Skill (PA-1 draft); fixture commands, fixtures, `fixture.test.ts`; migration-skill test against the development copy.
3. **Behavioral rehearsal (AG-0, PA-6a).** Correct the text; final PA-1. No `regenerate` before the end of this slice.
4. **Freeze `2.1.0`.** Copy, regenerate, PA-2, rule set, anchors, register started; SC-001 (complete), SC-002, SC-003; migration-skill test and record-format test against the distributed copy. **Methodology `2.1.0` is not committed before real-agent acceptance (slice 6) passes** (PO condition; T-2). Until then, B-2 replacement remains available.
5. **Procedure and distribution contracts.** PA-5, README, inventory and descriptor (PA-3), harness case from the historical fixture, installed test; SC-005, SC-006; a **rehearsal candidate**.
6. **Real-agent acceptance (AG-1 to AG-5, PA-6).** The matrix, estimates and any rehearsal reuse are re-presented first. A defect found here goes back to slices 2–5 under B-2 (approval each time; evidence bound to the superseded identity invalidated and rerun).
7. **Final candidate.** Register for PA-4; final candidate; every gate; every `PLATFORMS.md` claim re-verified against its digest (PD-5); evidence bundle; Toolkit-dependent runs repeated only under §7.6.1.

Order: 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7. The tooling part of slice 2 may start in parallel with slice 1.

## 9. Potential Risks & Mitigations

| Risk | Mitigation |
|---|---|
| A defect found after the freeze cannot be fixed under `2.1.0` (E-16) | Rehearsal before the freeze (slice 3); B-2 decides the remedy in advance. |
| A takeover authorized while the old writer is in fact alive | The takeover requires the PO's explicit confirmation that the writer stopped. Generation checks make the old writer stop at its next checkpoint. The residual write within one checkpoint interval is stated (§4.5.1). |
| A lost update in the check-to-write window of promotion | Prevented by the coordination rule (§5 isolation, PO confirmation per batch). Detected before step 2 and after step 5. The window itself is documented, not claimed closed (§4.5.3). |
| `mkdir` and rename atomicity on network or unusual file systems | Stated platform assumption (local volumes, primary platform); one designated working copy. |
| A hidden lock directory committed or copied with the repository | The lock is held only within an invocation; a found lock always goes to the PO; release is atomic. |
| Story 000 copied by hand into a second version | The project-wide search refuses on more than one `000-migration` (edge case 21). |
| Real-agent nondeterminism and cost | Consolidated matrix, checkpoints, mechanical oracles, per-group authorization, rehearsal measurements before PA-6. |
| Claude Code transcript format changes | Transcript oracles fall back to by-hand checks, recorded as such; never assumed passed. |
| Synthetic canaries mistaken for real secrets by scanners | Distinctive non-credential strings; fixtures outside the package. |
| Users run Story-lifecycle Skills on Story 000 | §7 and the hub's `Kind` field; accepted residual. |
| A `PLATFORMS.md` claim cannot be re-verified (for example, no container runtime) | Stop for a PO decision; the statement is never kept with unsupported claims (PD-5). |
| About 110 literal expectations to change | Categorized register; any non-M/P output change is a defect (§7.5). |
| Minimum relocation leaves legacy agent instructions active in `.claude/` | Reported with consequences; moved only on the PO's explicit request by name. |

**Sandbox: recommend Skip** (no interactive UI).

## 10. Status of decisions and remaining technical points

**All product decisions are resolved:** PD-1 to PD-7, B-1 (Amendment A-1 applied), B-2, and K-1 to K-3. No blocker remains. These technical points are not decisions; they are recorded so they stay visible:

| ID | Point | Handling |
|---|---|---|
| T-1 | The approved readings of AC-004, AC-068 (PD-2) and AC-032 (K-1). | **Resolved (F-3):** recorded in the specification as Amendment A-2, with identities and safety requirements preserved. Reconcile audits against the criteria as amended. |
| T-2 | B-2 replaceability ends at the first commit containing `2.1.0`. | **PO condition:** `2.1.0` is not committed before real-agent acceptance passes; slices 4 to 6 stay uncommitted until then. |
| T-3 | FR-008 forbids analysis beyond a names-only survey before Charter approval, while A-1 classification needs evidence from content. | Resolved by sequencing (§4.5.10 item 1): classification is a logged, approved Charter change after the first approval, and before M2's analysis and M3. |
| T-4 | The `RECORD.md` format lives in two texts (§7 and the procedure), because the procedure is used before the methodology is installed. | A byte-identity test of the delimited blocks (§7.4). |
| T-5 | AC-074 adds no session: it runs as the last variant of X-37, which becomes a medium-length session. | The acceptance total stayed at 44 sessions when AC-074 was planned; it is 48 since the targeted runs X-45 and X-46 (§7.6.3, §7.6.5). |

PA-1 to PA-6 remain gates inside Implement.

## 11. Approved decisions and review corrections: where applied

| Item | Sections |
|---|---|
| PD-1 | §4.6, §4.9 |
| PD-2 | §5, §7.4, §7.5 (category M), SC-005 |
| PD-3 | §4.8, §7.4, SC-004 |
| PD-4 | §4.6 (minimum relocation, categories (a)–(d), stays-in-place rule, approval by name), SC-001 (b), X-01, X-04; B-1 |
| PD-5 | §4.6 (`Q-006`), §4.9 (byte-identical, every claim re-verified), §8 slice 7, §9 |
| PD-6 | §7.6.1–§7.6.5 (consolidation, fresh-session reasons, checkpoints, mechanical oracles, matrix, estimates, groups, re-presentation at PA-6) |
| PD-7 | §4.1, §4.2, §7.7 (AC-002) |
| C-01 | §4.5.1 (project-wide lock before any write; interrupted states; exclusive takeover by generation; PO confirmation of a stopped writer; no timestamp inference; project-wide uniqueness), §4.3 step 2, Annex B.5, §7.4, X-34–X-36 |
| C-02 | §4.5.3 (temporary file plus rename; before- and after-digests; coordination requirements; residual window stated), §4.2 item 6, §9 |
| C-03 | §4.8 (one authenticated historical project, captured before changes, inert, outside runtime content), SC-002, SC-003, SC-005, §4.9, §8 slice 0 |
| C-04 | §4.5.8, §4.10 (canary classes K and T, protected files byte-identical and never loaded), X-07, K-1 |
| C-05 | §4.7 (freeze after rehearsal), §7.6 (rehearsal reuse rule, evidence binding), §7.10, §8 (slice order; one final candidate) |
| B-1 / A-1 | `01-spec.md` (FR-008, FR-023, FR-031, BR-4, BR-18, §8, AC-074); §4.2, §4.3, §4.4.4, §4.5.10, X-37, §7.6.2, §7.8, §7.9 |
| B-2 | §4.7 step 5, §7.6.1, §8 slices 4 and 6, §10 T-2 |
| K-1 | §4.5.8, §4.10, §6, §7.6.1 |
| K-2 | §4.2 item 2, §4.5.10 item 7, §4.6 (b), X-04, X-37 |
| K-3 | §4.10, §6, §7.4 |
| F-1 | §4.5.1 (takeover bound to instance, generation and owner; pre-check and post-check; acquisition at the authorized G + 1), §4.4.1, §7.4 (staggered takeover test), X-35, X-36 |
| F-2 | §4.5.4 (evidence of promoted claims rechecked in every unit state), §7.4, X-18 |
| F-3 | `01-spec.md` Amendment A-2 (AC-004, AC-068, AC-032), §10 T-1 |

---

## Annex B. Proposed exact text for the edits to existing methodology text (for PA-1)

**B.1 `DEVELOPMENT_METHODOLOGY.md` §1, first block, last sentence.** Replace `Story 0 follows its dedicated migration protocol.` with:

```text
Story 000, which the constitution calls Story 0, follows its dedicated migration protocol in [§7](#7-existing-project-migration-story-000).
```

**B.2 `DEVELOPMENT_METHODOLOGY.md` §1, Hub-and-Spoke, after `A Story is closed only when Reconcile is completed.`** Insert:

```text
Story 000 has its own stages and closes by the Product Owner's closure approval ([§7](#7-existing-project-migration-story-000)).
```

**B.3 `DEVELOPMENT_METHODOLOGY.md` §3, Optional Stage 0.** Replace `(highest existing + 1, starting at `001` when empty; Story 0 remains the migration exception)` with:

```text
(highest existing + 1, starting at `001` when empty; Story 000, `000-migration`, is the migration exception under [§7](#7-existing-project-migration-story-000))
```

**B.4 `DEVELOPMENT_METHODOLOGY.md` §6, Story migration, after the table.** Insert:

```text
Story 000 is classified by its recorded closure, not by this table, and is never renumbered ([§7](#7-existing-project-migration-story-000)).
```

**B.5 `.claude/skills/rdd-release-version/SKILL.md` §2, after the bullet `If recorded implementation state is contradictory or unknown, …`.** Insert:

```text
- Story 000 (`000-migration`) follows `DEVELOPMENT_METHODOLOGY.md` §7: classify it by the closure recorded in its control hub, not by stage states. If the migration lock `knowledge/ongoing/.000-migration.lock/` exists, stop before any mutation and ask the Product Owner, because a migration session may be writing. A closed Story 000 stays in the source. An unfinished Story 000 is MOVED, only to a destination that is `In Development`; COPY and LEAVE are not available for it. It keeps the identity `000-migration` and is never renumbered. If no suitable destination exists (none can be selected or initialized, the choice is ambiguous, or the destination already holds a `000-migration`), stop before any mutation and ask the Product Owner; never merge. An unfinished Story 000 is never a reason to designate a Release Blocker.
```

**B.6 Same Skill, §2, numbering bullet.** After `Allocate destination Story numbers sequentially from the highest existing destination prefix + 1 (start at `001` when empty), preserving the source order and kebab-case names.` insert ` Story 000 keeps its number.`

**B.7 Same Skill, §3, second bullet.** After `Rename its directory and same-named Control Hub to the allocated identity.` insert ` A moved Story 000 is not renamed.`

## Annex C. Specification correction for B-1 (approved 2026-12-07 and applied to `01-spec.md` as Amendment A-1, with the PO's conditions on evidence-based classification and item-specific approval)

Applied as follows (identities preserved; the applied wording in `01-spec.md` is authoritative, and it also requires evidence for `established` and completion before M3):

- **FR-008, Charter content,** add: *"the classification of every entry that already exists under `knowledge/fundamental/` as either established RDD knowledge or unverified legacy content"*.
- **FR-031, write boundary,** add to the items permitted on explicit PO approval of the specific action: *"the isolation of pre-existing Fundamental entries that the Charter classifies as unverified legacy content: a preservation-only relocation, approved by name, into the preparation area with a provenance record, completed before M3"*.
- **BR-18,** extend: *"Isolation of unverified legacy Fundamental content is preservation, not disposition."*
- **New acceptance criterion AC-074** (F; families APP, REF): *"In an initialized project whose `knowledge/fundamental/` already holds content, the Charter records the classification of every entry. Entries classified as unverified legacy are isolated only after approval naming them, with bytes and provenance preserved, before any draft is staged. Entries classified as established are not moved. Without approval nothing moves and M3 does not start."* It is exercised in X-37 (variant `compatible-with-fundamental`), adding no session.

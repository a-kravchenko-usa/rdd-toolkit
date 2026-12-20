# 004-public-documentation-ownership-and-presentation-release

- **Name:** Public Documentation Ownership & Presentation Release
- **Version:** v2.1

## Relevant tags

- `+product/distribution.md`
- `+technical/distribution.md`
- `+technical/workspace-architecture.md`
- `+technical/build-and-tooling.md`
- `+testing/test-infrastructure.md`
- `+product/agent-integrations.md`
- `+product/studio.md`
- `+methodology/installed-methodology.md`
- `+product/project-validation.md`
- `+product/public-documentation.md`
- `+technical/public-documentation.md`

No explicit `+tag` was passed. All were discovered as affected:

- the distribution files: the product package must stay unchanged, and the root `docs/` folder is governed by its contract;
- workspace architecture and build tooling: a new workspace and development tool;
- test infrastructure: the validator in the ordinary gates;
- agent integrations and Studio: the facts the first Documentation update must restate (Codex from Story v3/002; Preview from Story v3/003).

Added at Plan: `methodology/installed-methodology.md` and `product/project-validation.md`. Together they explain why `rdd validate` does not apply here and what is checked instead (FR-053), and the record readers the tooling uses for the version-hub label.

Added at Reconcile: `product/public-documentation.md`, this deliverable's own tag (FR-042), and `technical/public-documentation.md`.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (Revision 2 approved by the Product Owner 2026-12-16; all 12 decisions taken) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (Revision 2 approved by the Product Owner 2026-12-16; PL-1 to PL-9 approved, corrections 1 to 6 applied) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped (Product Owner, 2026-12-16, PL-8: no user interface) | [02-plan.md §8](./02-plan.md#8-product-owner-decisions-approved-2026-12-16) |
| 4. Tasks | Completed (Revision 2 approved by the Product Owner 2026-12-16; 10 parent slices) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (10 of 10 parent slices complete; accepted by the Product Owner 2026-12-16; next action: /rdd-reconcile, with the MV15-F1 correction obligation) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

### Specify (2026-12-16)

**Origin.** This is companion Story T-1 of RDD Toolkit Landing Story v1/006, and the Product Owner authorized its initiation. The Landing briefs state consumer requirements; they authorize nothing in this repository.

**Artifacts:**

- [01-spec.md](./01-spec.md), revision 2: 53 FRs and 48 ACs. Every FR is covered, and the traceability table matches; both checked mechanically.
- [research-notes.md](./research-notes.md): the start record; the handover digests (43 of 43 verified in the evidence copy and in Landing's tree); Landing's consumer interface; the Codex analysis; the package and `docs/` facts; the inconsistencies Landing handed off; why `rdd validate` does not apply here (§9).
- [architecture-proposal.md](./architecture-proposal.md), revision 2: the layout; the release lifecycle; identity, the three revisions and ordering; the production sequence and its consistency; impact detection; the governance texts as decided.
- [landing-handoff.md](./landing-handoff.md): AC-042 is evaluated against the baseline, and the contract differences known so far are listed.

**Specify approval (2026-12-16).** The Product Owner reviewed revision 1 and stated: "I approve the strategic direction, proposed ownership model, migration baseline, release mechanism, and scope, subject to the clarifications below." The Product Owner decided all twelve questions and gave seven clarifications. Revision 2 applies them ([spec §12](./01-spec.md#12-product-owner-decisions)). Specify is `Completed` because every applicable completion condition holds:

- the decisions are applied;
- FR-to-AC traceability is complete;
- the governance changes are recorded for Implement and not applied;
- the Issues are registered;
- validation is reported (below).

`/rdd-plan` is to be invoked separately by the Product Owner.

**Product Owner decisions:**

| ID | Decision |
|---|---|
| OQ-1 | A: dedicated workspace `public-documentation/` |
| OQ-2 | A: immutable release artifacts and ledger committed in this repository |
| OQ-3 | A: `presentation-<n>` identities; artifact semantic versioning |
| OQ-4 | B: the Documentation follows the reconciled, committed state, and distinguishes development from released versions |
| OQ-5 | B: Codex and adding an integration are each **In development** until a release candidate is verified, each assessed separately, with the evidence and limitations stated |
| OQ-6 | A: the first currency update is made in this Story |
| OQ-7 | A: the baseline is permanently internal |
| OQ-8 | A, conditional: prepare the approval request in this Story. The public-presentation approval is a separate decision and is **not granted now** |
| OQ-9 | A: per-page source declarations with explicitly verified digests |
| OQ-10 | B: §2 and §3 approved. §6 approved in principle, redrafted per the clarification |
| OQ-11 | A: PM-1 and PM-2 adopted at the beginning of Implement through `/rdd-reconcile-methodology`, approved in principle |
| OQ-12 | A: register `Q-033` and `Q-034`; neither is resolved here |

**Recorded for authorized execution during Implement:**

- **`AGENTS.md`:** apply the §2 and §3 additions. Apply the redrafted §6 *Presentation deliverables* invariant only after the Product Owner confirms its exact wording ([proposal §6.1](./architecture-proposal.md#61-agentsmd-constitutional-amendments-oq-10)).
- **`PRODUCT_METHODOLOGY.md`:** adopt PM-1 and PM-2 through `/rdd-reconcile-methodology` at the start of Implement ([proposal §6.2](./architecture-proposal.md#62-product_methodologymd-through-rdd-reconcile-methodology-oq-11)). PM-1 includes the bootstrap activation condition and the final assessment after Reconcile's Fundamental updates.
- **Wording of *In development*:** the Product Owner approves it before the update is proposed for public presentation.
- **Public-presentation decision:** separate, on the approval request's evidence (FR-050).

**Issues registered** (2026-12-16, after confirming that no record used either identifier), both `Open` in [ISSUES.md](../../ISSUES.md):

- `Q-033`: the 15 Toolkit inconsistencies handed off by Landing;
- `Q-034`: `docs/openai-codex.md` absent from the product package.

No Release Blocker changed. `RB-003`, `RB-004` and `RB-005` stay `Open`.

**Validation report (FR-053).** `rdd validate` does not apply: the repository has no `.rdd/manifest.json`, and it was not initialized, adopted or restructured ([research notes §9](./research-notes.md#9-why-rdd-validate-does-not-apply-to-this-repository)). Instead:

- **Methodology check:** `tools/methodology verify --development-copy --include-templates` exited 0, with only the known informational `AGENTS.md` difference. The governing documents are unchanged.
- **Record readers:** Core's record readers, applied read-only to this hub, `v3.md` and `ISSUES.md`, were run again after the final edit. They read every contracted value as valid, with no record issue: C7 `Name`; C1 `1. Specify` as `Completed` and the other five stages as `Not Started`; the C9 row as `Not Completed`; C3 `Q-033` and `Q-034` as `Open`, with 27 Open, 1 Resolved and 0 undetermined. This used the built `dist`, without a rebuild, and is not an execution of `rdd validate`.
- **Unverified:** `rdd validate`'s structural rules were not run.

**Boundaries kept at Specify:**

- No functionality, Documentation import, release, publication, deployment or Git mutation.
- No change to `AGENTS.md` or `PRODUCT_METHODOLOGY.md`.
- Landing and the evidence directory were only read. T-2 is not specified here.

**Writes:**

- this Story's folder;
- its row in the [Version Control Hub](../../v2.1.md);
- the two Issue rows in [ISSUES.md](../../ISSUES.md).

### Plan (2026-12-16)

**Artifact.** [02-plan.md](./02-plan.md), revision 2.

- **Structure.** Two new workspaces, `public-documentation/` and `tools/presentation/`, and the committed `presentation-releases/`, with an append-only `ledger.jsonl`. No product code changes.
- **Validator.** A port of Landing's committed modules at `e0f52e4`, under MIT and with provenance, plus schema checks S-01 to S-06.
- **Release production.** One exclusive staging directory acts as lock and work area. Each new artifact gets a fresh build that is compared with the producing revision. Placement is one `rename`, and the ledger `rename` is the commit point. Recovery is idempotent for every leftover state, including a release already committed before cleanup.
- **Approvals.** Typed approval records quote the Product Owner and are committed at the Product Owner's own checkpoint. Git is read only.
- **Delivery order.** Baseline first: A0 to A4 end with `presentation-1`. B1 to B4 cover impact detection and PM-1 activation, the currency update, `presentation-2`, the approval request and the conditional public decision. Reconcile (C) includes the final post-Fundamental verification of §1.10.
- **Verification.** Pure utility work, so no `SC-*` scenario.
  - Unit tests: UT-D1 to UT-D3, UT-R1 to UT-R7, UT-T1.
  - Guard tests: GT-D1 to GT-D8, GT-R1 to GT-R3, GT-X1.
  - Integration tests: IT-R1 to IT-R9.
  - Procedural checks: MV-01 to MV-15.
  - Every FR and AC is traced, checked mechanically.
- **Product Owner checkpoints.** CP-0 (governance), CP-1 (approval entry and commit of the clean source), CP-2 (tag), CP-3 (production run), CP-4 (commit of the produced release), CP-5 (handover to Landing), CP-W (wording), CP-6 (public decision). None authorizes a push.

**Governance approvals given with the Plan request (2026-12-16)**, to be applied during Implement at CP-0:

- "I explicitly approve the exact revised wording of the Presentation deliverables invariant in architecture-proposal.md revision 2, section 6.1."
- "I also approve the substance of PM-1 and PM-2 as drafted in section 6.2." Formal adoption goes through `/rdd-reconcile-methodology`.

**Plan approval (2026-12-16).**

- The Product Owner reviewed revision 1 and stated: "I approve the proposed architecture, delivery boundaries, verification strategy, and all nine Product Owner decisions, subject to the corrections below."
- PL-2: "I explicitly authorize porting the identified Landing validator modules from revision e0f52e4 into the Toolkit under MIT, preserving provenance and applicable license obligations."
- PL-7: "Standing authorization for test runs estimated at up to 15 minutes. Record estimates beforehand and request authorization above that threshold."
- The six required corrections are applied in revision 2 ([plan §9](./02-plan.md#9-corrections-applied-in-revision-2)):
  1. complete, idempotent and serialized recovery;
  2. fresh build and source binding;
  3. affected coverage for every declared source, and the real package installed offline;
  4. final currency and release consistency;
  5. evidence tiers;
  6. typed approval records.
- As directed, Plan is `Completed` because every applicable condition holds: the corrections are applied, traceability is complete, and the governance boundaries, restrictions and Release Blocker statuses are unchanged. **Sandbox is `Skipped`** (PL-8).
- `/rdd-tasks` is to be invoked separately by the Product Owner.

**Decision identified for Landing's Product Owner** ([landing-handoff.md §5](./landing-handoff.md#5-evidence-tiers-what-landing-can-rely-on-and-when)): may Landing adopt `presentation-1` and complete its switch while brief §7 item 6 is partial? At A4 the Product Methodology obligations are present, while impact detection and the Fundamental description are pending. Without that decision, Landing's slice 7 waits for the Toolkit's Reconcile.

**Other changes at Plan:**

- Removed the duplicated table header in [architecture-proposal.md](./architecture-proposal.md) §3.
- Added [landing-handoff.md](./landing-handoff.md) §4 (planned contract facts) and §5 (evidence tiers).

**Boundaries kept at Plan.** No implementation, import, governance change, release, Git mutation, or change to Landing. Tasks has not started.

**Validation report (FR-053).** `rdd validate` does not apply to this repository, because it has no `.rdd/manifest.json`. The repository-native checks below ran after the final edit.

- **Record readers.** Core's record readers, run read-only on this hub, `v3.md` and `ISSUES.md`, found no record issue. They read C7 `Name`; C1 `1. Specify` and `2. Plan` as `Completed`, `3. Sandbox` as `Skipped`, and the other three stages as `Not Started`.
- **Methodology check.** `tools/methodology verify --development-copy --include-templates` exited 0, reporting only the known informational `AGENTS.md` difference. `AGENTS.md` and `PRODUCT_METHODOLOGY.md` are unchanged.
- **Landing.** Landing is still at `e0f52e4` with a clean working tree.
- **Unverified.** The structural rules of `rdd validate` were not run.

### Tasks (2026-12-16)

**Artifact.** [03-tasks.md](./03-tasks.md), revision 1: ten parent slices, ordered baseline first.

| Slice | Content | Product Owner checkpoints | Handover |
|---|---|---|---|
| 1 | Governance applied and workspaces in the gates | CP-0 | — |
| 2 | Byte-identical import with navigation equivalence | — | — |
| 3 | Format contract, validator and asset inventory | — | — |
| 4 | Release tool: fresh, verified, recoverable releases, with the real package installed offline (IT-R9) | — | — |
| 5 | `presentation-1` produced, verified and handed over | CP-1 to CP-5 | **H-1** |
| 6 | Impact detection and PM-1 activation | — | **H-2** |
| 7 | Currency update | CP-W | — |
| 8 | `presentation-2` and the approval request | CP-1 to CP-5 | **H-3** |
| 9 | Conditional public decision | CP-6 (and, if approved, CP-1 to CP-5) | **H-4** |
| 10 | Pre-Reconcile verification | — | — |

The Reconcile checkpoint, which is not a slice, delivers FR-042 and FR-051 (the final post-Fundamental verification) and the H-5 handoff.

**Coverage.** Every FR and AC is mapped to slices or to the Reconcile checkpoint, and every planned check is assigned to a slice. Both were checked mechanically, including that each slice's Requirements line matches the coverage tables. No `SC-*` scenario exists (zero E2E budget), and no Show-Runner applies.

**Landing coordination decision**, relayed by the Product Owner (2026-12-16) and recorded in [landing-handoff.md §5](./landing-handoff.md#landings-decision-relayed-by-the-product-owner-2026-12-16): Landing's Product Owner "authorized early baseline adoption with only impact detection and the Fundamental description deferred". All other applicable baseline evidence remains mandatory at H-1.

**Policies kept:**

- autonomous implementation, with no routine per-slice approvals;
- standing authorization for test runs estimated at up to 15 minutes (PL-7), with each estimate recorded first;
- Sandbox `Skipped`.

**Boundaries kept at Tasks.** No implementation, governance change, import, release, change to Landing, or Git mutation. Implement has not started. `/rdd-implement` is to be invoked separately after approval.


**Validation report (FR-053).** `rdd validate` does not apply to this repository, so these repository-native checks ran instead.

- **Record readers.** Core's record readers found no record issue. They read C1 with Tasks `Awaiting Approval`, C7, C9, and C5 for [03-tasks.md](./03-tasks.md): 0 of 10 parent slices checked.
- **Methodology.** `tools/methodology verify --development-copy --include-templates` reports only the known informational `AGENTS.md` difference. `AGENTS.md` and `PRODUCT_METHODOLOGY.md` are unchanged.
- **Landing.** Landing is still at `e0f52e4`, but now has three uncommitted paths: its own Story v1/006 hub, `03-implementation-log.md` and `03-tasks.md`. These are Landing's work, not this Story's; the Toolkit wrote nothing in Landing.
- **Unverified.** The structural rules of `rdd validate` were not run.

**Tasks approval (2026-12-16).**

- The Product Owner stated: "I approve the ten-slice breakdown, baseline-first delivery order, handover boundaries H-1 through H-5, verification strategy, and autonomous implementation policy. All mandatory Product Owner checkpoints remain in force."
- Two clarifications are applied in revision 2; no slice, requirement, check or checkpoint changed:
  1. **The Documentation freeze begins immediately after the import succeeds** in slice 2. The later import commit records the event and does not postpone the ownership transition. FR-038 is now also mapped to slice 2, and the handoff states the freeze start (row 25).
  2. **In slice 10, one successful full test run is sufficient** when no relevant change follows it. Expensive runs are not duplicated.
- Standing authorization for test runs estimated at up to 15 minutes is preserved. Sandbox stays `Skipped`.
- Tasks is `Completed`: the breakdown is approved, coverage was re-verified mechanically after the clarifications, and the records pass the repository-native checks below.
- Implement has not started; `/rdd-implement` is to be invoked separately.


**Validation report at Tasks completion (FR-053).**

- **`rdd validate` was not run, so its structural rules are unverified.** It does not apply to this repository: there is no `.rdd/manifest.json`, confirmed again now. The methodology was installed by hand as the development copy, and the repository was not initialized, adopted or restructured.
- **Record readers:** Core's record readers, run read-only on this hub, `v3.md`, `ISSUES.md` and `03-tasks.md`, found no record issue. They read C1 with Specify, Plan and Tasks `Completed`, Sandbox `Skipped`, and Implement and Reconcile `Not Started`; C5 with 0 of 10 parent slices checked; C7; and C9.
- **Methodology check:** `tools/methodology verify --development-copy --include-templates` exited 0, with only the known informational `AGENTS.md` difference. `AGENTS.md` and `PRODUCT_METHODOLOGY.md` are unchanged.
- **Landing:** still at `e0f52e4`. Its three uncommitted Story v1/006 record edits are Landing's own work.

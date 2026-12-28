# 001-shared-presentation-package-and-appearance-export

- **Name:** Shared Presentation Package & Appearance Export
- **Version:** v3.1.1
- **Origin Story:** [v3.1/002-shared-presentation-package-and-appearance-export](../../../v3.1/stories/002-shared-presentation-package-and-appearance-export/002-shared-presentation-package-and-appearance-export.md) (copied at the release of v3.1, 2026-12-24; the source copy remains the historical record). Earlier origin: [v3.0/002-shared-presentation-package-and-appearance-export](../../../v3.0/stories/002-shared-presentation-package-and-appearance-export/002-shared-presentation-package-and-appearance-export.md) (copied at the release of v3.0, 2026-12-22; the source copy remains the historical record). Earlier origin: [v2.2/002-shared-presentation-package-and-appearance-export](../../../v2.2/stories/002-shared-presentation-package-and-appearance-export/002-shared-presentation-package-and-appearance-export.md) (copied at the release of v2.2, 2026-12-21; the source copy remains the historical record). Earlier origin: [v2.1/005-shared-presentation-package-and-appearance-export](../../../v2.1/stories/005-shared-presentation-package-and-appearance-export/005-shared-presentation-package-and-appearance-export.md) (copied at the release of v2.1, 2026-12-20; the source copy remains the historical record)

## Relevant tags

- `+product/visual-world.md`
- `+technical/visual-world.md`
- `+product/studio.md`
- `+technical/studio.md`
- `+technical/project-observation.md`
- `+product/agent-integrations.md`
- `+methodology/distributed-methodology.md`
- `+technical/workspace-architecture.md`
- `+technical/build-and-tooling.md`
- `+product/distribution.md`
- `+technical/distribution.md`
- `+product/public-documentation.md`
- `+technical/public-documentation.md`
- `+testing/test-infrastructure.md`

No explicit `+tag` was passed. All were discovered as affected:

- **Visual world and Studio:** the code extracted and the behavior to preserve.
- **Project observation, agent integrations and the distributed methodology:** the snapshot's sources, the command composition and the record contract sets (OQ-4, OQ-6).
- **Workspace architecture, build and distribution:** a new workspace, entries, and Studio's page still bundled into the product package.
- **Public Documentation, both files:** the release mechanism, the manifest contract, PM-1 and PM-2.
- **Test infrastructure:** guards and suites.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (Revision 4: the TD-1 correction approved at the Tasks review of 2026-12-17) | [01-spec.md](./01-spec.md) |
| 2. Plan | Completed (Revision 3: the targeted TD-1 refinement approved by the Product Owner on 2026-12-17) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Completed (S1 approved by the Product Owner on 2026-12-17) | [02b-sandbox-notes.md](./02b-sandbox-notes.md) |
| 4. Tasks | Completed (24 parent slices, approved by the Product Owner on 2026-12-17) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (21 of 24 parent slices complete; Slices 18 to 20 deferred by the Product Owner on 2026-12-25, `Q-092`) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (2026-12-25) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

### 2026-12-25: Slice 17 complete, Slices 18 to 20 deferred, Story closed

- **Product Owner's decisions.** Slice 17 is complete on the recorded evidence (SC-002 passed in Chromium and WebKit on 2026-12-25), and the recorded `studio.js` size is accepted. Slices 18, 19 and 20 are deferred and leave this Story's scope. The delivery chain and the handover are accepted as recorded.
- **What remains** is Issue [`Q-092`](../../ISSUES.md), with the untested VoiceOver and real touch device. The Sandbox candidates stay.
- **Report:** [04-reconcile.md](./04-reconcile.md). The entries below are history.

### 2026-12-17: presentation-7 and presentation-8 produced; delivery chain complete at the accepted scope

- `presentation-7` (internal, PA-009) and `presentation-8` (public-presentation, PA-010 verbatim and PA-011), local tags and commits only: no push, no npm publication, no change of visibility, Landing untouched. [Delivery-chain record](./03-implementation-log.md#delivery-chain-record-fr-060-ac-059-2026-12-17); [handover](./handover-landing-coordination.md#6-final-handover-2026-12-17).
- **Open decision for the Product Owner** (decided 2026-12-25, above)**:** whether `6. Reconcile` may be `Completed` now. Closing the Story hides Slices 17 to 20 from the version transition, which migrates by closure; left `In Progress` to keep them.

### 2026-12-17: Reconcile, first part

- **Result.** Fundamental reflects the shipped package; `Q-020` Resolved (audit, screen-reader check and Studio's SC 2.5.7 gap remain carried); six drifting Documentation pages, and the 13 further pages that this Reconcile's Fundamental edits touched, were checked and re-verified (`impact`: no drift); the handover and the bundle-size exception, regression evidence, review record and Landing compatibility evidence are preserved. Report: [04-reconcile.md](./04-reconcile.md).
- **The Story is not closed** and stays `Not Completed` in the version hub, so that Slices 17 to 20 migrate with it.
- **Public presentation: not ready.** The Documentation source now differs from `presentation-6`'s `1.2.0`; a new internal release (Documentation `1.3.0`) is needed first.

### 2026-12-17: Implement closed at the accepted release scope; internal release authorized

- **Product Owner's decision.** Accepted the final Landing compatibility evidence and the adjusted-scope implementation; closed Implement at that scope; Slices 17 to 20 stay open for the version transition; the manual Studio review was first waived and then **performed by the Product Owner as an exploratory review of the running product** (24.3 done; VoiceOver and a real device not performed; `tests/status/TEST-STATUS-by-hand.md`); approved the **internal** release only (**PA-008**, [log](./03-implementation-log.md#approval-pa-008-internal-release-of-presentation-6)); no public-presentation release, no push.
- **Next stage.** `/rdd-reconcile`, not started. Reconcile owns the Documentation currency work (six pages with drift), the Fundamental updates listed in the log, `Q-020`'s proposed resolution and the decisions on what Slices 17 to 20 leave open.

### 2026-12-17: first-release priority; Slices 21 to 24 at an adjusted scope, Implement Awaiting Approval

- **Product Owner's decision.** The first product release is prioritized over additional accessibility functionality. Slices 1 to 16 stay; Slice 17's implementation stays, unoptimized and without further coverage; **Slices 18, 19 and 20 are not implemented**; the `studio.js` overrun is accepted for this release; the SC-002 failure evidence is preserved. The unfinished work and its requirements stay in these records for the existing version-transition mechanism: [the carried-forward table](./03-implementation-log.md#carried-forward-work-for-the-version-transition), the unchecked slices, and the package's contract document ("Not provided in this version"). Nothing unfinished is marked complete.
- **Slices 21 to 23 completed at the adjusted scope** ([scope](./03-tasks.md#scope-adjustment-of-2026-12-17)): the Sandbox consumer case on contract entries only; SC-001 and SC-003 to SC-006; the completed isolation, style and identifier guards; the final contract document with its equality test, the size record and its +10 % guards, and the inventory delta (12 added, 3 relocated, equal to the actual difference). Gates: 987, 2,484 and 1,945 tests, each passing at its first run of the gate.
- **Slice 24, automated part done:** the full run, 17 min 57 s: **6,610 executed, 6,603 passed, 7 failed**: SC-002 in both engines (the preserved F17-2 evidence) and five load timeouts that passed in isolation (registered in `FLAKY.md`). A local artifact from the working tree, provenance (i) and (ii), Landing's actual gates, installation and `prepare` read-only over it, the committed releases and three fixture releases: compatible ([evidence pack](./verification/c1-evidence.md)).
- **For the Product Owner:**
  - **The manual comparison (24.3)** is required for Implement to complete (AC-003); steps are in the evidence pack, three entries are "not performed" in `tests/status/TEST-STATUS-by-hand.md`.
  - **The Landing compatibility run is complete: compatible** ([record](./verification/landing-compat-final-2026-12-17.md)), at your direction after the adjusted-scope results were accepted. It binds to the release tool's sources: a change to `tools/presentation/src` before the tag makes it inapplicable.
  - **`studio.js` is 1,607,754 bytes, +2.03 %**, 400 over the tolerance, accepted and recorded; `studio.css` is inside.
  - **Process disclosure:** while writing SC-001, a new test, three direct runs failed before it first passed, past the two-attempt rule, for defects of the test and of the case's page ([failed attempts](./03-implementation-log.md#failed-attempts)). The slice's gate passed at its first run.
- **Not done, not authorized:** commit, tag, publication, any ordered release, any change to Landing.

### 2026-12-17: Slice 16 completed; Slice 17 held, Implement Awaiting Approval

- **Authorization.** The Product Owner accepted Slices 10 to 15 and F15-1 (the highlighter and its dependencies stay; the plan's sentence is corrected and the Preview's actual payload recorded at Slice 23; AC-068 is not weakened), kept the size budgets (to be measured after every slice, never raised, no speculative optimization), left `Q-035` separate, required the Landing compatibility evidence to be refreshed at Slice 24, and authorized Slices 16 to 20 autonomously, to stop after Slice 20. The repeated-failure rule covers mandatory gates and additional regression verification alike.
- **Slice 16** (the way back's colors): complete. Lowest contrast over every blend, season and state 4.54:1; both engines; the Documentation page's sentence on the contrast corrected. [Log](./03-implementation-log.md#slice-16-the-way-backs-approved-colors-2026-12-17).
- **Slice 17 (move and resize without dragging): held.** Code and BC-02 (both engines) are done; two stops apply: **[F17-1](./03-implementation-log.md#decisions-deviations-and-findings-1): `studio.js` is 1,607,754 bytes, 400 over the approved +2 % (1,607,354); `studio.css` 52,012, 772 inside**. Causes and remedies are in the log; the plan's remaining Slices 18 and 19 are estimated to need more of both. **[F17-2](./03-implementation-log.md#decisions-deviations-and-findings-1): SC-002 failed twice** and is stopped by the circuit breaker, with a hypothesis for the Product Owner. No tolerance was changed and no code was trimmed.
- **For the Product Owner's notice, D17-1:** the foundation now imports `react-dom` (for the pad's portal), a declared peer; the build and two guards were widened, the sentence "React" in plan-contracts §2 is to read "React and React DOM".
- **Slices 18 to 20 were not started.**

### 2026-12-17: Slices 10 to 15 completed, checkpoints CP-S2 and C

- **Authorization.** The Product Owner accepted Slice 9 and CP-A and authorized Slices 10 to 15 as one sequential batch, stopping before Slice 16. Landing's missing rule on peer dependencies is recorded as a consumer-side validation gap for the coordination handover.
- **Outcome.** Every contract entry exists and Studio is built from them: `./world` with its consumer interface and contained mode, `./windows`, `./commands`, `./preview`, `./source`. Evidence per slice: [03-implementation-log.md](./03-implementation-log.md#slice-10-two-city-composition-moves-to-world-2026-12-17).
- **Gates:** 2,089, 2,166 (attempt 2), 2,196, 2,236, 2,256 and 2,953 tests. Failed attempts, the additional release-tool runs included, are in the [log](./03-implementation-log.md#failed-attempts); two new flaky rows in `FLAKY.md`.
- **CP-S2:** no Sandbox S2 was ordered; implementation continued without it.
- **For the Product Owner:**
  - [F15-1](./03-implementation-log.md#decisions-deviations-and-findings): a page that uses `./preview` is also sent `@codemirror/view` code, against a sentence of plan §11. The spec's AC-068 is met. Due before Slice 23.
  - `studio.js` is at +1.58 % of its +2 % budget, about 6.6 KB of room before Slices 16 to 20 ([sizes](./verification/sizes.md)).
- **Issue registered:** [Q-035](../../../v2.1/ISSUES.md), a pre-existing missing hover highlight, found by Slice 10's planned investigation. Not fixed.

### 2026-12-17: Slice 9 completed, checkpoint CP-A

- **Authorization.** The Product Owner accepted Slices 7 and 8: D7-2 with the explicit limitation of AC-008's equality, D7-4 as a temporary state until Slice 10, and D8-1 provided that production safety cannot be bypassed by another package name. It authorized Slice 9 alone, with F8-1 resolved by conditional exports: "Approve conditional exports with a Node-compatible entry that does not import CSS. Do not weaken the approved Node import-safety contract."
- **F8-1.** `./foundation` resolves in Node to a module that imports no stylesheet and in bundlers to a browser module that imports it and re-exports exactly the same names. This is the pattern for every later entry, held by guards in the package and the release tool. Plain Node, with no loader, imports every entry and renders the foundation without a DOM, on the installed artifact too. Chromium and WebKit receive the stylesheet and find the same 211 names. Studio's page is byte-identical. The Slice 6 limitation is corrected in the log (D9-2).
- **Slice 9.** The release tool builds Studio's page twice, at the source revision and from the tarball, and records `studioBuiltFrom` only when both builds load the same package bytes and give the same page. The new manifest fields are defined in version 1. An ordered release refuses incomplete artifacts, another package name for the kind, and a first release without a compatibility record of this tool. Evidence: [03-implementation-log.md](./03-implementation-log.md#slice-9-provenance-manifest-activation-and-the-first-compatibility-record-2026-12-17).
- **Compatibility with Landing's actual code: compatible** ([record](./verification/landing-compat-2026-12-17.md)). Landing was at `e01ba4f` and unchanged across the run. Two later changes in Landing's own Story records (13:10 and 13:23) come from other work there, not from this session; they were left untouched.
  - Existing releases keep their results.
  - Fixture releases with the artifact (internal, Documentation-only, public-presentation) pass every gate in both phases, Landing's offline installation and `prepare` included.
  - Seven of eight negatives are refused by Landing.
- **Gate: 730 of 730 at attempt 2.** Attempt 1 failed one foundation file-listing guard that did not yet name `browser.ts` (extended under R-2). Regression runs:
  - Studio and Sandbox: 1,723, with one real-terminal timing failure that passed in isolation, now registered in `FLAKY.md`;
  - distribution and repository guards: 951;
  - Documentation validator: 116;
  - typecheck and lint pass.
- **Changes for the Product Owner's attention:**
  - IT-R4, a v3/004 test, and Slice 8's carry tests changed, because the condition on D8-1 and plan §3.2 now refuse their stand-in. Recorded in the register.
  - One lockfile record gained a workspace development dependency; nothing was installed (D9-6).
- **For the Product Owner:** Landing has no rule on peer dependencies. An artifact with a peer outside React passes its gates; the Toolkit refuses one.
- **No Issue registered.**

### 2026-12-17: Slices 7 and 8 completed

- **Authorization.** The Product Owner accepted Slice 6, including D6-1, D6-2, D6-4, D6-6 and the validator path repair, and authorized Slices 7 and 8 as one sequence with separate gates, stopping before Slice 9.
- **Slice 7.** `./snapshot` with 36 rules; Studio's page draws from a snapshot and accepts records through the same rules; the derivation equals Studio's production on seven synthetic projects. `methodology.development` is `null` without records. Studio's snapshot names neither methodology version, because the page is not told them (D7-2). Evidence: [03-implementation-log.md](./03-implementation-log.md#slice-7-snapshot-contract-2026-12-17).
- **Slice 8.** The release tool builds, binds, checks and packs a presentation artifact; `produce-local --presentation new`. Production is deterministic, and the Documentation artifact is byte-identical to before the refactor. No ordered production exists for the new kind yet. Evidence: [03-implementation-log.md](./03-implementation-log.md#slice-8-release-tool-build-pack-and-safety-of-a-presentation-artifact-2026-12-17).
- **Gates:** 3,239 of 3,239 (Slice 7, second attempt: the first was not recorded because of a duplicate test title and hit the registered flaky test of `Q-012`) and 761 of 761 (Slice 8, first attempt).
- **For Slice 9:** F8-1, plain Node does not import an entry that imports its stylesheet, while plan-contracts §5.5 declares those entries import-safe in Node.
- **No Issue registered.**

### 2026-12-17: Slice 6 completed

- **Authorization.** The Product Owner accepted Slices 3–5 with their decisions and limitations and authorized Slice 6 alone. Retained obligations: the `methodology.development` null semantics in Slice 7; the public appearance contract kept distinct from its internal extensions; the Documentation source relocations verified for currency at Reconcile; the macOS browser-baseline limitations kept on record.
- **Scope.** The foundation (80 files, byte-identical) is now `packages/presentation/src/foundation/` behind the internal `./foundation` entry. Studio's page and the Sandbox's bridge draw through it. 193 tests moved with it, and its guards were split from Studio's. It imports in Node without a DOM; the keyboard target is a parameter; `Region` has its viewport mode. Evidence: [03-implementation-log.md](./03-implementation-log.md#slice-6-foundation-moves-into-the-package-2026-12-17).
- **Gate: passing at its first attempt.** 1,996 of 1,996 in 74 s, with BC-01 within 0.5 px in Chromium and WebKit at both sizes.
  - The Documentation validator failed once on an uncovered moved source (GT-D8), was repaired with the PM-1 path repair, and passed at its rerun.
  - Typecheck and lint pass.
  - Additionally, the distribution suites (665) and the repository guards (286) pass.
- **Studio's page:** `index.html` is byte-identical to Slice 1. `studio.css` is identical but for one 73-byte region rule. `studio.js` is +0.38 % against Slice 1. Inventory unchanged.
- **For the Product Owner:**
  - D6-1: the foundation imports two appearance modules, not only React as plan-contracts §2 lists; the contracts document should say so at Slice 23.
  - D6-2: the default key target is the global object, today's listener, where plan §1.3 says `document`.
  - D6-4: a stylesheet lost in the first build was found and guarded.
- **No Issue registered.**

### 2026-12-17: Slices 3, 4 and 5 completed

- **Authorization.** The Product Owner accepted Slice 2 and authorized Slices 3–5 as one batch with separate gates, stopping before Slice 6. The Slice 3 gate re-estimated above 10 minutes and ran on a separate authorization (one run, 15-minute cap).
- **Scope.** `@rdd-toolkit/agents/invocation`; the new `@rdd-toolkit/presentation` workspace with `./appearance`, which Studio now takes its environment rules and base colors from; the `tests/browser` workspace with the BC-01 layout baseline. Evidence: [03-implementation-log.md](./03-implementation-log.md#execution-batch-slices-3-4-and-5-2026-12-17).
- **Gates: each passing at its first run.** 3,588 in 11 min 0 s; 4,155 in 6 min 7 s; 679 in 5 min 5 s. Records: [inventory delta](./verification/inventory-delta.md), [palette coverage](./verification/palette-coverage.md), [sizes](./verification/sizes.md).
- **Slice 2 decisions recorded** in [plan-contracts.md](./plan-contracts.md): async `deriveSnapshot`, empty directories, `methodologyLocation` in place, and `methodology.development` as `boolean | null` (its code follows in Slice 7).
- **No Issue registered.**

### 2026-12-17: Slice 2 completed

- **Scope:** `@rdd-toolkit/methodology/records` and `@rdd-toolkit/core/browser`. The record reader is split from its filesystem binding, and the records message and wire conversion move from Studio's server into Core. The in-memory port and `deriveSnapshot` are new. Seven inventory entries are added, each with a delta line ([inventory delta](./verification/inventory-delta.md)). Evidence: [03-implementation-log.md](./03-implementation-log.md#slice-2-browser-safe-record-reading-and-snapshot-derivation-2026-12-17).
- **Gate: passing.** Attempt 1 had one failure, in an existing Core guard that listed only `records/project.ts`. It was re-pointed under R-2 and passed at the one rerun. Final: methodology 247, schemas 27, Core 1,209, Studio 1,796, distribution 664, Documentation 116; typecheck and lint pass. Studio's page is byte-identical to Slice 1.
- **Deviations, recorded in the log:** `methodologyLocation` stays in the methodology package (D2-1); shipped modules keep the `"."` specifiers, with the browser closure defined under one resolution (D2-2).
- **For the Product Owner (contract text, Slice 7):**
  - `deriveSnapshot` returns a `Promise` (D2-3);
  - `methodology.development` is `false` when no records were read (D2-4);
  - empty folders cannot be expressed as file pairs (D2-5).
- **No Issue registered.**

### 2026-12-17: Implement started, Slice 1 completed

- **Baseline commit:** `5a4aeb0732108e4dd2272c1ebbeb2c462ab05516`, the Product Owner-authorized local preparatory commit. Not pushed.
- **Slice 1:** build digests, starting inventory, golden appearance values, reproduction steps and the full baseline run are in [03-implementation-log.md](./03-implementation-log.md#slice-1-baseline-and-source-state-record-2026-12-17).
- **Baseline gate: passing.** The first full run had one reproducible environment-dependent failure (the UTF-8 locale of the launching wrapper). A second full run, authorized at the Product Owner's review and made in the normal environment, passed in full: 5,737 of 5,737, 12 min 17 s. No test or code was changed.
- **Next:** Slice 2, not started and not authorized.

### 2026-12-17: TD-1 resolved, Tasks approved; Plan and Tasks completed

- **Product Owner's decision.** "I approve the proposed decomposition into 24 parent slices, 82 sub-slices and seven execution groups, subject to the following refinement." It approved TD-1 Option A, set the model allocation, and directed: "Restore Plan to Completed and mark Tasks Completed once the approved refinement is consistently recorded and the breakdown is verified."
- **TD-1: Resolved, Option A.** The product inventory may follow the approved extraction of first-party modules, with a traceable delta giving a reason per file. Third-party expansion, presentation deliverables, unrelated distribution changes and behavior changes beyond scope stay prohibited. Applied as **spec Revision 4** (FR-054, AC-050, AC-060, §12.5) and **plan Revision 3** (§11), with plan-contracts §7, Tasks and traceability updated.
- **Execution allocation.** Opus High: 2, 6, 9. Sonnet Low: 1. Sonnet Medium: 16, 18. Sonnet High: all others, 4 and 10 included. Escalation rule: [03-tasks.md R-11](./03-tasks.md#how-to-execute-a-slice-in-a-fresh-session).
- **Verified after the refinement:** 67 FR and 68 AC mapped and owned by slices, SC-001 to SC-006, BC-01 to BC-12, PM-1 and PM-2 mapped; all 24 verification gates unchanged.
- **Sandbox.** S1 is preserved unchanged; no new review was required. S2 remains optional and separately authorized.
- **Next stage.** `/rdd-implement`, Slice 1, not started. No implementation or release execution is authorized.

### 2026-12-17: Tasks written, awaiting approval

- **Breakdown.** [03-tasks.md](./03-tasks.md): 24 parent slices in seven execution groups, with the checkpoints after Implement kept outside the slice list. Coverage of FR, AC, SC, browser checks, S1 decisions and obligations: [tasks-traceability.md](./tasks-traceability.md).
- **Open decision, TD-1.** FR-054 and AC-050 say the product inventory changes only in the page's built bytes, while the approved plan adds and moves shipped first-party modules listed in that inventory. Recommended: correct the wording through a short `/rdd-plan` refinement. Needed before Slice 2; Slice 1 is unaffected ([03-tasks.md, TD-1](./03-tasks.md#resolved-decision-td-1)).
- **Not authorized by Tasks:** Implement, Sandbox S2 (decision point after Slice 12), Reconcile and every release operation.
- **No Issue registered** at this stage.

### 2026-12-17: Sandbox S1 approved, Sandbox completed

- **Product Owner's approval:** "Approve S1", after one change at review: the way back's offset from the bottom border in a narrow container was halved ([notes §7](./02b-sandbox-notes.md#7-product-owner-decisions)).
- **Approved design:** [notes §2](./02b-sandbox-notes.md#2-approved-design), on the case `apps/sandbox/src/experiments/v3.1.1/001-shared-presentation/`. Aligned with plan Revision 2; no change to the specification or the plan.
- **Next stage.** `/rdd-tasks`, not started. S2 remains a separate decision after M7.

### 2026-12-17: Sandbox S1 prepared, awaiting approval

- **Case.** `apps/sandbox/src/experiments/v3.1.1/001-shared-presentation/`, route `#/v3.1.1/001-shared-presentation`. How to open it, the proposed design and the evidence are in [02b-sandbox-notes.md](./02b-sandbox-notes.md).
- **For approval:** the way-back colours, the move-and-resize key and pad, the optional carousel chips, and scaling the world's picture in regions narrower than 640 px ([notes §2](./02b-sandbox-notes.md#2-approved-design)). Nothing is approved yet.
- **New evidence on `Q-020`:** the lettering falls to 1.00:1 at twilight. Same Issue; no new Issue and no status change ([notes §3](./02b-sandbox-notes.md#3-findings)).
- **No impact found** on the specification or the plan. S2 is not authorized, and Tasks has not started.

### 2026-12-17: Plan approved (Revision 2), Plan completed

- **Product Owner's Plan review.** "I approve the proposed technical architecture, migration sequence, verification strategy and Sandbox scope, subject to the following decisions and clarifications." It directed: "Mark Plan Completed once all approved decisions are recorded. Stop before Sandbox."
- **PD-1: option A.** The Markdown, CodeMirror and Lezer packages become exact runtime dependencies of `./preview` and `./source` only, under these conditions: one CodeMirror instance; nothing in the lightweight entries; independent, on-demand loading; complete notices; offline installation by Landing's process; Landing's safety rules accepted without weakening others; no expansion of the product package's third-party inventory; installed dependencies distinguished from executable payload.
  - Applied as **spec Revision 3**: FR-049, FR-054, NFR-004 and AC-045 amended, and AC-068 added. Identifiers are unchanged, and 67 FR and 68 AC are covered.
  - Recorded in plan §11 and plan-contracts §1.
- **`./foundation`.** Approved as internal only. It is not a consumer contract, and Landing must not depend on it. Its status is documented and it is guarded against becoming a second implementation.
- **Provenance.** The two-part verification is approved, with no silent normalization. A separate decision is needed if the evidence cannot be established.
- **Releases.** C1 to C6 approved. `presentation-6` and `presentation-7` are expected identities only. A content change from Reconcile's currency work requires a new verified internal release before public-presentation approval is requested. **No ordered release production is authorized.**
- **Verification.** The Playwright development dependency, the bounded Chromium and WebKit strategy and the size tolerances are approved. Dependency isolation is verified by actual resolution. The 15–18 minute full suite is an estimate, not standing authorization.
- **Sandbox.**
  - S1 is approved, with package-ready implementations.
  - The Studio carousel limitation stays recorded.
  - S2 is a separate decision after M7.
  - The shortcut-list hover color is investigated at M6, with no change to settled behavior and no unverified defect registered.
- **Next stage.** `/rdd-sandbox` (S1), not started.

### 2026-12-17: Plan written (Revision 1), awaiting approval

- **Plan.** [02-plan.md](./02-plan.md), with [plan-contracts.md](./plan-contracts.md) (package, entries, contracts `appearance`, `snapshot`, `components` at major 1, and the browser-safe workspace entries).
- **Architecture.**
  - `@rdd-toolkit/presentation` (`packages/presentation`) is a development dependency of Studio's page and of the Sandbox, never of the product package.
  - Browser-safe subpaths: `@rdd-toolkit/methodology/records`, `@rdd-toolkit/core/browser` and `@rdd-toolkit/agents/invocation`. They are compiled into the package, while Studio's server keeps importing `"."`, because the distribution accepts no subpath in shipped code.
  - A non-contract `./foundation` entry keeps the existing foundation surface for Studio and the older Sandbox cases.
- **Migration.** 13 phases, M0 to M12. Each phase leaves Studio building and passing its suites. The early order covers browser-safe entries, appearance, the foundation, the snapshot and release support (M1 to M5).
- **Provenance.** Input identity plus build equality: Studio's page is built from the workspace and from the extracted tarball, and both must be byte-identical. The evidence is recorded in the ledger with `studioBuiltFrom`.
- **Manifest version 1.** The reserved names are activated only after a recorded compatibility run of Landing's actual parser and gates, in a scratch directory outside both repositories.
- **Delivery chain.** C1 to C6, each release under its own authorization.
- **Verification.**
  - Six E2E scenarios, SC-001 to SC-006, in Chromium and WebKit, plus 12 browser component checks.
  - Browser tooling: `playwright-core` 1.63.0 in a new `tests/browser` workspace, using the cached browser builds.
  - Packed-artifact and provenance tests IT-R10 to IT-R15 and GT-R4.
  - Size tolerances: `studio.js` +2 %, `studio.css` +6 KB, and `environmentAt.toString()` of at most 2,048 bytes.
- **Sandbox.** S1, before Tasks, reviews the `Q-020` colors, the frame controls, the carousel control and the contained look. S2, on the real package after M7, needs the Product Owner's authorization at that time.
- **Open decision.** **PD-1**: exact third-party dependencies for `./preview` and `./source`, which needs a correction of FR-049 and AC-045 (recommended), or bundling.
- **Noted with the plan.** The `playwright-core` development dependency, the `tools/presentation` development dependencies, `./foundation`, and the `preview.css` specificity-preserving rewrite.
- **Studio accessibility gap.** Studio's carousel offers no single-pointer non-drag control. It is recorded as a gap for the audit and is not resolved by the unused option.
- **Candidate observation.** `--chip-hover` may be unset for `.world-shortcut-list`. It is to be verified at M6 before any Issue is registered.

### 2026-12-17: Plan started; FR-064 interpretation accepted

The Product Owner's Plan instruction: "Accept the current interpretation of FR-064. The shared package provides the non-drag single-pointer carousel control as an optional capability, disabled by default. Landing will enable it. Studio retains its existing behavior. Any remaining Studio accessibility gap must be documented accurately rather than treated as resolved by an unused capability."

### 2026-12-17: specification approved (Revision 2), Specify completed

- **Product Owner's review of Revision 1.** "I accept the Story registration as v3/005 and the overall specification scope." It decided OQ-1 to OQ-9, recorded as D-1 to D-9 in [01-spec.md §12](./01-spec.md#12-product-owner-decisions-2026-12-17), and gave clarifications on browser verification, consumer accessibility, provenance, consumer compatibility and governance. It directed: "Mark Specify Completed once the approved scope is fully and consistently recorded. Stop before Plan."
- **Revision 2** records the decisions. All requirements are now mandatory, with none conditional or optional, and no open question remains.
- **New requirements:**
  - FR-060: the delivery chain and completion boundary;
  - FR-061: real-browser verification in Chromium and WebKit;
  - FR-062 to FR-066: the allocation of accessibility requirements, touch, a non-drag carousel control, suspension while hidden, and contained layout at 320 px and 200 % text;
  - FR-067: the cross-repository records.
- **Revised requirements:** FR-005, FR-010, FR-039 to FR-041, FR-044, FR-046, FR-052 and FR-053.
- **Coverage:** 67 FR and 67 AC, every FR covered by an AC, no dangling reference.
- **Interpretation recorded for the Product Owner's attention.** FR-064's single-pointer carousel control is an option of the package, off by default and not enabled in Studio. This follows "Preserve every other existing Studio behavior", since D-7 approved new Studio controls for the frames only.

### Decisions (summary; the authoritative text is spec §12)

| Decision | Summary |
|---|---|
| D-1 | `@rdd-toolkit/presentation`, a new workspace |
| D-2 | All Essential addendum needs in scope; N-15 and Working Tree Review deferred; addendum handover confirmed and recorded without modifying Landing |
| D-3 | Reserved names activated within manifest version 1, with backward compatibility demonstrated against Landing's actual parser and gates; an incompatible change needs a separate decision |
| D-4 | A browser-safe agents entry for the pure invocation and composition rules; no operational agent capability exported |
| D-5 | Isolated `./preview` (CodeMirror highlighting allowed) and read-only `./source` (Studio's Source implementation); no CodeMirror in the other entries |
| D-6 | Browser-safe Core and methodology entries; one implementation; no change to semantics or operational behavior |
| D-7 | `Q-020` correction, keyboard and single-pointer frame controls, and a consumer-only ambient pause; Sandbox review |
| D-8 | Completion requires the verified delivery chain through a `public-presentation` release and handover; each release operation needs its own authorization; no advance approval |
| D-9 | One Story, with early sequencing; no intermediate checkpoint unblocks Landing by itself |

### Records

- **Discovery:**
  - [discovery-source-state-and-architecture.md](./discovery-source-state-and-architecture.md): the start record R-T2;
  - [discovery-consumer-requirements.md](./discovery-consumer-requirements.md): the addendum handover, and the dispositions of A-1 to A-13 with their obligations and blocking effects.
- **Coordination handover** for the Landing Product Owner: [handover-landing-coordination.md](./handover-landing-coordination.md).
- **Limitation.** The `presentation-1` to `presentation-5` tags are local-only: the remote lists none. This is recorded as a repository synchronization limitation, and no tag is created or pushed ([spec §12.3](./01-spec.md#123-recorded-limitation-local-only-release-tags)).

### Obligations

- **PM-1:** the impact check at Specify reported no drift. The affected pages are in [spec §7.3](./01-spec.md#73-product-obligations-pm-1-pm-2).
- **PM-2:** applies to the release-tool changes and to every release of the delivery chain.
- **Show-Runner:** no profile is configured.

### Next stage

`/rdd-plan`, not started. The Sandbox is planned for the frame controls, the carousel control and the `Q-020` colors (D-7).

### Issues

- **Related:** [Q-020](../../../v2.1/ISSUES.md) (proposed for resolution only with evidence, D-7), [Q-007](../../../v2.1/ISSUES.md) (browser verification; the new browser suite does not settle it by itself) and [Q-032](../../../v2.1/ISSUES.md) (unchanged).
- **No new Issue** was registered.

### 2026-12-17: registered and specified (Revision 1)

- Requested by the Product Owner as T-2.
- Revision 1 had 59 FR and 57 AC and nine open questions.
- Source state at Specify: `HEAD` and `origin/main` were both `82b84f6`; Landing pinned `presentation-1`.

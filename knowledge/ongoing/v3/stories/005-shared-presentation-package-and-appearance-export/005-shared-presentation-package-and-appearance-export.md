# 005-shared-presentation-package-and-appearance-export

- **Name:** Shared Presentation Package & Appearance Export
- **Version:** v3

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
| 5. Implement | Not Started | |
| 6. Reconcile | Not Started | |

## Key Decisions / Open Questions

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
- **Approved design:** [notes §2](./02b-sandbox-notes.md#2-approved-design), on the case `apps/sandbox/src/experiments/v3/005-shared-presentation/`. Aligned with plan Revision 2; no change to the specification or the plan.
- **Next stage.** `/rdd-tasks`, not started. S2 remains a separate decision after M7.

### 2026-12-17: Sandbox S1 prepared, awaiting approval

- **Case.** `apps/sandbox/src/experiments/v3/005-shared-presentation/`, route `#/v3/005-shared-presentation`. How to open it, the proposed design and the evidence are in [02b-sandbox-notes.md](./02b-sandbox-notes.md).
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

- **Related:** [Q-020](../../ISSUES.md) (proposed for resolution only with evidence, D-7), [Q-007](../../ISSUES.md) (browser verification; the new browser suite does not settle it by itself) and [Q-032](../../ISSUES.md) (unchanged).
- **No new Issue** was registered.

### 2026-12-17: registered and specified (Revision 1)

- Requested by the Product Owner as T-2.
- Revision 1 had 59 FR and 57 AC and nine open questions.
- Source state at Specify: `HEAD` and `origin/main` were both `82b84f6`; Landing pinned `presentation-1`.

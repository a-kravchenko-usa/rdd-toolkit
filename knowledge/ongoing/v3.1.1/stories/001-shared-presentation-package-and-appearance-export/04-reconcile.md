# 005-shared-presentation-package-and-appearance-export: Reconcile (first part, at the accepted release scope)

Reconcile of 2026-12-17, run after the internal release `presentation-6` (commit `a1bf7b2`, release commit `ca1074e`, tag `presentation-6`, not pushed). **This is the first part of Reconcile (plan C3, CP-R): the Story is not closed.** Slices 17 to 20 are unfinished by the Product Owner's decision, and the Story's own completion boundary (D-8, FR-060) is the delivery chain through a public-presentation release and the Landing handover (C4 to C6), which has not happened. `6. Reconcile` therefore stays `In Progress`, the Story stays `Not Completed` in the version hub, and the unfinished work migrates with the Story under the existing version transition. Nothing unfinished is represented as completed.

## Entry gate

Specify, Plan, Sandbox and Tasks `Completed`; Implement `Completed`, closed by the Product Owner at the accepted release scope (20 of 24 parent slices checked; Slices 17 to 20 open). No Show-Runner profile is configured. No implementation iteration is open.

## Audit of requirements

Evidence for every row: [03-implementation-log.md](./03-implementation-log.md) per slice, the gates recorded there, [tasks-traceability.md](./tasks-traceability.md) for the requirement-to-slice map, the full run ([evidence pack](./verification/c1-evidence.md)) and this Reconcile's checks.

| Outcome | Requirements | Evidence and note |
|---|---|---|
| **Implemented** | FR-001 to FR-020, FR-022 to FR-029, FR-031 to FR-044, FR-047 to FR-059, FR-067 and their ACs; SC-001, SC-003, SC-005, SC-006; BC-01, BC-02, BC-05, BC-06, BC-08, BC-09, BC-12 | Slices 1 to 16, 21 to 23, passing gates (2,484 and 1,945 tests in the last two, the full run 6,603 of 6,610). FR-050 to FR-053, FR-060 steps 1 and 2: the local artifact and `presentation-6` |
| **Changed (approved)** | AC-003 (the manual Studio comparison) | The Product Owner declined the scripted comparison and performed an exploratory review of the running Studio instead, 2026-12-17: satisfied. No side-by-side comparison with the baseline was made ([by-hand record](../../../../../tests/status/TEST-STATUS-by-hand.md)). BC-01's automated layout equality stands |
| **Changed (approved)** | FR-003, FR-055 (Sandbox case) | The case replaces the S1 review case and exercises navigation, transitions and release, the clock and reduced motion, the frames with consumer bodies and the included components; its ambient pause and the non-drag carousel control are not there, as those are not delivered. The S1 carousel and contained-layout designs are retained in `v3/005-shared-presentation-candidates` |
| **Partial** | FR-030, FR-045 (frame controls); AC-027; SC-002 | Slice 17: the move and resize key is implemented and shown in both engines (BC-02); **SC-002 fails** on its own locator (F17-2, evidence preserved), the slice's gate was never completed; Studio's regression suites and BC-01 pass with it. Tracker: none (not a defect of the product); carried by the Story |
| **Not delivered, carried** | FR-021, FR-062 (container, carousel, touch, hidden, pause rows), FR-063, FR-064, FR-065, FR-066 (world part); AC-019, AC-063, AC-064, AC-065, AC-066 | Slices 18 and 19, not implemented by the Product Owner's decision of 2026-12-17. SC-004's 320 px, pause and hidden steps; BC-03, BC-04, BC-10, BC-11 |
| **Not delivered, carried** | FR-045, FR-046 (audit part), FR-061 (accessibility evidence), FR-062; AC-041, AC-042 (audit part), AC-061, AC-062; BC-06 (partly), BC-07 | Slice 20, not implemented. `Q-020`'s contrast correction itself is delivered (FR-046, AC-042's computed part, BC-08). No screen reader and no real touch device was used |
| **Deferred by earlier decision** | N-15 Knowledge Search and Working Tree Review for consumers | D-2 |
| **Not yet, by design** | FR-060 steps 3 to 5, FR-067 (handover accepted), AC-059 steps 3 to 5, AC-067 | The public-presentation decision (C4), release (C5) and final verification and handover (C6) are the Product Owner's later checkpoints |

The full list of open items is in the log's [carried-forward table](./03-implementation-log.md#carried-forward-work-for-the-version-transition); the unchecked slices of [03-tasks.md](./03-tasks.md) are the migrating record.

## Preserved, as decided

- **Bundle size.** `studio.js` 1,607,754 bytes, +2.03 % against the Slice 1 baseline, 400 over the +2 % tolerance; **accepted by the Product Owner for the first release**; the tolerance is unchanged ([sizes](./verification/sizes.md)). `studio.css` is inside its tolerance.
- **Regression evidence.** Full run 2026-12-17: 6,610 executed, 6,603 passed, 7 failed: SC-002 in both engines (preserved evidence) and five load timeouts that passed in isolation (registered in `FLAKY.md`). Not repeated by this Reconcile.
- **Manual verification.** The Product Owner's exploratory review of Studio: performed. VoiceOver: not performed. A real touch device: not performed.
- **Landing compatibility.** [landing-compat-final-2026-12-17.md](./verification/landing-compat-final-2026-12-17.md), `Result: compatible`, bound to the release tool's sources (digest `10a7195b…`, unchanged by this Reconcile). Not repeated. Landing was not modified.
- **Handover.** [handover-landing-coordination.md](./handover-landing-coordination.md) lists what the package provides and does not, and names `presentation-6`.

## Fundamental updated

| File | Why |
|---|---|
| `technical/visual-world.md` | The foundation moved to `packages/presentation/src/foundation/`; the "where it lives" statements corrected, a mapping rule for the older path names, and a section on the shared package (entries, `World`, way back, the move and resize key, not-built list, provenance, tests) |
| `README.md` | Its line for `technical/visual-world.md` |
| `product/visual-world.md` | The way back's contrast (was below 4.5:1, now at or above, `Q-020`); the arrangement "settled" statement qualified; a section of the Story's changes and what is not delivered |
| `product/studio.md` | The move and resize key |
| `technical/studio.md` | The page after the move to the package; the accepted size exception |
| `technical/workspace-architecture.md` | The `presentation` and `tests/browser` workspaces, `tools/presentation`'s additions, the browser-safe subpath entries |
| `technical/build-and-tooling.md` | The package's build and the per-entry size evidence |
| `technical/distribution.md` | 221 inventory entries, the delta (12 added, 3 relocated), the unchanged third-party list; no presentation deliverable in the product |
| `technical/public-documentation.md`, `product/public-documentation.md` | The presentation artifact kind, `studioBuiltFrom`, provenance, the compatibility gate, `presentation-6` |
| `technical/project-observation.md` | Derivation in a browser |
| `testing/test-infrastructure.md` | The guards, the browser workspace, SC and BC coverage and what is open, load-sensitive tests, by-hand records |

**No change:** `product/distribution.md` (the shipped Toolkit is unchanged for users), `product/agent-integrations.md` and the methodology files (`distributed-methodology.md`): the agents' invocation and composition moved to a browser-safe entry without any change of behavior, adapter contract or distributed content, and Studio's and the CLI's behavior are as documented. Older sections of `technical/visual-world.md` and `technical/studio.md` keep their historical file names for modules that moved; the mapping rule at the top of the first states how to read them (this is a deliberate economy, not a claim that each path is current).

## Registries

- **`Q-020`: Resolved (2026-12-17).** The lettering contrast is corrected in the package and Studio and verified by computed contrast at every reference instant in both browser engines (BC-08) and by unit tests. **Remaining, unfinished and not part of the resolution:** the accessibility audit (Slice 20), screen-reader verification, and Studio's carousel SC 2.5.7 gap. They are carried by the Story, not by a new Issue, because nothing is a defect of delivered behavior.
- **No Issue and no Release Blocker is registered or changed otherwise.** `Q-007` (real-browser verification) is not settled by the new browser suite and the Product Owner's review. `Q-032` is unchanged. The release blockers of the version are those of [RELEASE-BLOCKERS.md](../../../v2.1/RELEASE-BLOCKERS.md), unchanged by this Story.

## Documentation currency (PM-1, FR-058, AC-055)

Six pages had drifted sources: `studio`, `studio/knowledge`, `studio/terminals`, `reference/cli`, `reference/agent-integrations` and `reference/troubleshooting`. Their drifting sources are the Story's moves (`PaperComposer`, `StoryBoard`, `composer`, `guided`, `Cloud.tsx`, `claude-code.ts`, the search form and kite, `words.ts`, `DocumentWorkspace`, `editor-config`, `WorldLayout`, `run.ts`) and the two behavior changes. For each source, `git diff -M` against the Story's start showed extractions that kept behavior (the content moved to the package or was split from a modified file), apart from the two approved changes below; each page's statements were then checked against them.

### Documentation currency check

- **Checked.** Behavior of the six pages' subjects is unchanged except: the way back's lettering (the page `studio/visual-world` already says it is at least 4.5:1) and the move and resize key (the page `studio/terminals` already describes it, for clouds and for document windows). `studio/visual-world` was also corrected in one sentence: browser checks of the world's keys now exist. No statement of the six pages contradicts the delivered system; no page text of the six needed a change.
- **Not checked.** No screen reader; no real device; no page was read in a browser by this Reconcile.
- **Consequence for the release.** The Documentation's content differs from the carried `1.2.0` (the edits to `studio/terminals` in Slice 17 and `studio/visual-world` here). A new Documentation version (`1.3.0` under the version rule) and a new verified internal release are needed before a public-presentation decision may be requested (CP-R). The Fundamental files this Reconcile edited (`product/studio.md`, `product/visual-world.md`) are declared sources of further pages; their additions are new sections about the move and resize key, the way back's contrast and what is not delivered, and contradict no statement of those pages, which were read against them. Declared digests of the six pages and of those further pages were refreshed with `verify-page`, citing this section; `impact` reports no drift.

## Delivery chain and final state (update of 2026-12-17)

`presentation-7` (internal, PA-009) and `presentation-8` (public-presentation, PA-010 and PA-011) were produced from committed, tagged, clean revisions; the [delivery-chain record](./03-implementation-log.md#delivery-chain-record-fr-060-ac-059-2026-12-17) and the [final handover](./handover-landing-coordination.md#6-final-handover-2026-12-17) are complete at the accepted delivery scope. The pre-publication verification is [here](./verification/pre-publication-presentation-8.md). The documentation currency check above is the currency assessment; the Documentation `1.3.0` of both releases includes its corrections. Nothing was pushed or published.

**State of the Story.** Everything Reconcile audits, consolidates and records is done at the accepted scope. **`6. Reconcile` is nevertheless left `In Progress`, on purpose:** the version-transition mechanism classifies a Story as unfinished by its closure, which the `6. Reconcile` cell alone records; closing the Story now would take Slices 17 to 20 (and the open end-to-end test SC-002) out of what the mechanism migrates, which the Product Owner asked to preserve. Setting the cell to `Completed` is one edit and awaits the Product Owner's decision on how the unfinished work travels (see the report).

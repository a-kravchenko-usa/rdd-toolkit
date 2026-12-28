# 001-shared-presentation-package-and-appearance-export: Reconcile

**Closed on 2026-12-25** by the Product Owner's decision, at the delivered scope. Reconcile ran in two parts: the audit, Fundamental, Documentation and delivery chain on 2026-12-17, when the Story was `v3/005`, and the closing part on 2026-12-25. Sections and statements dated 2026-12-17 are kept as written then.

## Closing decisions (Product Owner, 2026-12-25)

- **Slice 17 is complete:** the records confirm it ([evidence](./03-implementation-log.md#slice-17-completed-2026-12-25)). The recorded size of `studio.js` is accepted.
- **Slices 18, 19 and 20 are deferred** and leave this Story's scope. They were not done and stay unchecked. The approved specification and plan keep their text; Issue [`Q-092`](../../ISSUES.md) carries what they hold.
- **VoiceOver and a real touch device were not tested.** The same Issue records it.
- **The delivery chain and the handover are accepted** as recorded ([chain](./03-implementation-log.md#delivery-chain-record-fr-060-ac-059-2026-12-17), [handover](./handover-landing-coordination.md#6-final-handover-2026-12-17)).

## Entry gate

Specify, Plan, Sandbox, Tasks and Implement `Completed`; no implementation iteration is open. 21 of 24 parent slices are complete and three are deferred. Full Tests: the run of 2026-12-17 (6,603 of 6,610), whose seven failures were SC-002 in two engines, which passes now, and five load timeouts that passed alone. The later Full Tests of Story [003](../003-terminal-activity-colors/04-reconcile.md) on 2026-12-25 include this Story's suites. No Show-Runner profile is configured.

## Audit of requirements

Evidence for every row: [03-implementation-log.md](./03-implementation-log.md) per slice, the gates recorded there, [tasks-traceability.md](./tasks-traceability.md) for the requirement-to-slice map, the full run ([evidence pack](./verification/c1-evidence.md)) and this Reconcile's checks.

| Outcome | Requirements | Evidence and note |
|---|---|---|
| **Implemented** | FR-001 to FR-020, FR-022 to FR-044, FR-047 to FR-060, FR-067 and their ACs, except those named below; SC-002, SC-003, SC-005, SC-006; BC-01, BC-02, BC-05, BC-08, BC-09, BC-12 | Slices 1 to 17, 21 to 24, passing gates (2,484 and 1,945 tests in the last two, the full run 6,603 of 6,610). FR-050 to FR-053, FR-060, AC-059: the delivery chain through `presentation-8`; FR-067, AC-067: the handover, both accepted on 2026-12-25. FR-030, AC-027, SC-002: [Slice 17](./03-implementation-log.md#slice-17-completed-2026-12-25) |
| **Changed (approved)** | AC-003 (the manual Studio comparison) | The Product Owner declined the scripted comparison and performed an exploratory review of the running Studio instead, 2026-12-17: satisfied. No side-by-side comparison with the baseline was made ([by-hand record](../../../../../tests/status/TEST-STATUS-by-hand.md)). BC-01's automated layout equality stands |
| **Changed (approved)** | FR-003, FR-055 (Sandbox case) | The case replaces the S1 review case and exercises navigation, transitions and release, the clock and reduced motion, the frames with consumer bodies and the included components; its ambient pause and the non-drag carousel control are not there, as those are not delivered. The S1 carousel and contained-layout designs are retained in `v3/005-shared-presentation-candidates` |
| **Partial** | FR-045, FR-046, FR-061, FR-062; SC-001, SC-004; BC-06 | Delivered: the frames' controls (FR-045), the way back's contrast (FR-046, AC-042's computed part), the browser verification (FR-061), SC-001 with the pointer drag, SC-004's night and motion part. The rest is deferred by the Product Owner, 2026-12-25: `Q-092` |
| **Deferred (Product Owner, 2026-12-25)** | FR-021, FR-062 (container, carousel, touch, hidden and pause rows), FR-063, FR-064, FR-065, FR-066 (world part); AC-019, AC-063 to AC-066; BC-03, BC-04, BC-10, BC-11 | Slices 18 and 19, not implemented: `Q-092` |
| **Deferred (Product Owner, 2026-12-25)** | The accessibility audit and evidence of FR-045, FR-046, FR-061 and FR-062; AC-041, AC-042 (audit part), AC-061, AC-062; BC-07 | Slice 20, not implemented. No screen reader and no real touch device was used: `Q-092` |
| **Deferred by earlier decision** | N-15 Knowledge Search and Working Tree Review for consumers | D-2 |

Rows updated on 2026-12-25. The deferred requirements are in the approved [specification](./01-spec.md); nothing deferred is described as delivered.

## Preserved, as decided (2026-12-17)

- **Bundle size.** `studio.js` 1,607,754 bytes, +2.03 % against the Slice 1 baseline, 400 over the +2 % tolerance; **accepted by the Product Owner for the first release**; the tolerance is unchanged ([sizes](./verification/sizes.md)). `studio.css` is inside its tolerance.
- **Regression evidence.** Full run 2026-12-17: 6,610 executed, 6,603 passed, 7 failed: SC-002 in both engines (preserved evidence) and five load timeouts that passed in isolation (registered in `FLAKY.md`). Not repeated by this Reconcile.
- **Manual verification.** The Product Owner's exploratory review of Studio: performed. VoiceOver: not performed. A real touch device: not performed.
- **Landing compatibility.** [landing-compat-final-2026-12-17.md](./verification/landing-compat-final-2026-12-17.md), `Result: compatible`, bound to the release tool's sources (digest `10a7195b…`, unchanged by this Reconcile). Not repeated. Landing was not modified.
- **Handover.** [handover-landing-coordination.md](./handover-landing-coordination.md) lists what the package provides and does not, and names `presentation-6`.

## Fundamental updated

**2026-12-25:** `product/visual-world.md`, `technical/visual-world.md` and `testing/test-infrastructure.md` no longer call the slices open parts of this Story: Slice 17 is stated as verified, and what is not built refers to `Q-092`. In the last one the path of the Sandbox consumer case was also repaired. No other Fundamental file named the slices as open.

**2026-12-17:**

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

- **`Q-092`: registered `Open` (2026-12-25).** It carries Slices 18 to 20, Studio's missing carousel control without dragging, and the untested VoiceOver and touch device. It replaces the statement below that the Story carries them.
- **`Q-037` (SC-002's own locator):** `Resolved` on 2026-12-21 in v3.0; unchanged here.
- **Release Blockers:** v3.1.1 has none.

As recorded on 2026-12-17:

- **`Q-020`: Resolved (2026-12-17).** The lettering contrast is corrected in the package and Studio and verified by computed contrast at every reference instant in both browser engines (BC-08) and by unit tests. **Remaining, unfinished and not part of the resolution:** the accessibility audit (Slice 20), screen-reader verification, and Studio's carousel SC 2.5.7 gap. They are carried by the Story, not by a new Issue, because nothing is a defect of delivered behavior.
- **No Issue and no Release Blocker is registered or changed otherwise.** `Q-007` (real-browser verification) is not settled by the new browser suite and the Product Owner's review. `Q-032` is unchanged. The release blockers of the version are those of [RELEASE-BLOCKERS.md](../../../v2.1/RELEASE-BLOCKERS.md), unchanged by this Story.

## Product obligations at closure (2026-12-25)

- **PM-1:** the statements about moving and resizing were checked and need no change ([17.4](./03-implementation-log.md#slice-17-completed-2026-12-25)). No page claims what is deferred. `impact` names 24 pages, the same number as before this closing part. Their check and their digests wait for the one check before the release, by the Product Owner's direction.
- **PM-2:** no presentation release was produced.
- **PM-3:** no changelog entry: this closure changes records only, and what the Story delivered is in versions already published.

## Documentation currency (PM-1, FR-058, AC-055; 2026-12-17)

Six pages had drifted sources: `studio`, `studio/knowledge`, `studio/terminals`, `reference/cli`, `reference/agent-integrations` and `reference/troubleshooting`. Their drifting sources are the Story's moves (`PaperComposer`, `StoryBoard`, `composer`, `guided`, `Cloud.tsx`, `claude-code.ts`, the search form and kite, `words.ts`, `DocumentWorkspace`, `editor-config`, `WorldLayout`, `run.ts`) and the two behavior changes. For each source, `git diff -M` against the Story's start showed extractions that kept behavior (the content moved to the package or was split from a modified file), apart from the two approved changes below; each page's statements were then checked against them.

### Documentation currency check

- **Checked.** Behavior of the six pages' subjects is unchanged except: the way back's lettering (the page `studio/visual-world` already says it is at least 4.5:1) and the move and resize key (the page `studio/terminals` already describes it, for clouds and for document windows). `studio/visual-world` was also corrected in one sentence: browser checks of the world's keys now exist. No statement of the six pages contradicts the delivered system; no page text of the six needed a change.
- **Not checked.** No screen reader; no real device; no page was read in a browser by this Reconcile.
- **Consequence for the release.** The Documentation's content differs from the carried `1.2.0` (the edits to `studio/terminals` in Slice 17 and `studio/visual-world` here). A new Documentation version (`1.3.0` under the version rule) and a new verified internal release are needed before a public-presentation decision may be requested (CP-R). The Fundamental files this Reconcile edited (`product/studio.md`, `product/visual-world.md`) are declared sources of further pages; their additions are new sections about the move and resize key, the way back's contrast and what is not delivered, and contradict no statement of those pages, which were read against them. Declared digests of the six pages and of those further pages were refreshed with `verify-page`, citing this section; `impact` reports no drift.

## Delivery chain and final state (update of 2026-12-17)

`presentation-7` (internal, PA-009) and `presentation-8` (public-presentation, PA-010 and PA-011) were produced from committed, tagged, clean revisions; the [delivery-chain record](./03-implementation-log.md#delivery-chain-record-fr-060-ac-059-2026-12-17) and the [final handover](./handover-landing-coordination.md#6-final-handover-2026-12-17) are complete at the accepted delivery scope. The pre-publication verification is [here](./verification/pre-publication-presentation-8.md). The documentation currency check above is the currency assessment; the Documentation `1.3.0` of both releases includes its corrections. Nothing was pushed or published.

**State of the Story.** On 2026-12-17 `6. Reconcile` was left `In Progress` on purpose, so that Slices 17 to 20 would migrate with the Story. The decisions of 2026-12-25 end that: the Story is closed, and its remaining work is an Issue.

## Verification of the closing part (2026-12-25)

Only what this part changed was checked: `rdd validate` (0 errors, 0 warnings), the Documentation validator (120 of 120) and the links of the changed lines. No Full Tests and no product code change; every other result is reused from the runs named above.

Not tested: VoiceOver, a real touch device. Closing this Story is not a release approval.

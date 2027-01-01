# 002-serious-mode — Reconcile

Closure audit of Story v3.2/002, Serious Mode (in the product: the **Workbench**), on 2027-01-01. Ordered by the Product Owner that day: «Все, что мне нужно, это чтобы ты сделал reconcile». He uses the result himself afterwards and polishes it with later fixes or Stories; the Story closes as a first version (D-12). Evidence: [03-implementation-log.md](./03-implementation-log.md), [documentation-check.md](./documentation-check.md), `tests/status/TEST-STATUS.md`.

**Closed on 2027-01-01** with the Product Owner's answer «Да, закрывай» ([Before the closure](#before-the-closure)).

## What was built

RDD Studio has a second view, the Workbench: the project's knowledge as a tree with its recorded states and commands, documents beside it, terminals below, in tiled windows made of the parts of the World's own windows. A control in each view changes to the other without losing work, and the choice is remembered for the user. The code is in `258659b` and `ef539f1` on `v3.2`, not pushed.

## Requirement audit

"Implemented" means delivered and verified by the tests that [plan 8.3](./02-plan.md#83-coverage) and the [tasks](./03-tasks.md#coverage) map, all passed, in Chromium and WebKit where a browser is named. D-1 to D-9 below are [deviations](#deviations).

| Requirement | Outcome | Evidence |
|---|---|---|
| FR-001, FR-002, FR-053 | Implemented | `parity-register` (P-01 to P-48), `workbench-guards`; Slice 12 |
| FR-003, FR-005, FR-006, FR-008 | Implemented | `mode-switch`, SC-003, SC-005, `emulator-move` |
| FR-004 | Implemented; three small things outside it are not kept (D-1) | SC-003, `workbench-switch-open-work`, `workbench-kept` |
| FR-007 | Implemented, with the accepted limit of plan 4.5 | BC-01, `mode-switch`, `theme-pill-place` |
| FR-009 to FR-012 | Implemented | SC-001, `workbench-look`, `-contrast`, `-words`; 34 pairs of pictures |
| FR-013, FR-022 | **Changed**, approved (D-2) | `workbench-outline`; `workbench-documents` |
| FR-014 to FR-018, FR-027 | Implemented | `workbench-outline`, `-states`, `-knowledge`; SC-001, SC-004 |
| FR-019, FR-021 | Implemented | `workbench-following`, `-released`, `-reveal`; SC-004 |
| FR-020 | Implemented after a correction: the latest release is told in the tree at every width | Log, *Correction after Slice 12*; `workbench-versions` |
| FR-023 to FR-026 | Implemented | `workbench-documents` in both suites, SC-003 to SC-005; the document rules' tests unchanged |
| FR-028, FR-033 | Implemented; **changed**, accepted by the Product Owner: more is said than decision A-7 allowed (D-3) | `workbench-terminals`, SC-006 |
| FR-029 to FR-032, FR-034, FR-035 | Implemented | `workbench-terminals`, `emulators`, SC-001 to SC-003, SC-006, `image-attachments` |
| FR-036 to FR-039, FR-056 | Implemented | `workbench-actions`, `-composer`; SC-002, SC-004, SC-006 |
| FR-040 | Implemented as today; "Show" of the approved case left out (D-4) | `sessions-window`, SC-002 |
| FR-041, FR-042 | Implemented; the changes were not tried over a real repository in the browser (D-5) | `workbench-tools`, `working-tree-real` (unchanged code) |
| FR-043 to FR-046 | Implemented | `launcher*`, `stop`, `workbench-page`, `workbench-chips` |
| FR-047 to FR-051 | Implemented; no screen reader (D-6) | SC-006, `workbench-borders`, `-roles`, `-contrast` |
| FR-052 | Implemented | [Product obligations](#product-obligations) |
| FR-054, FR-055, FR-057, FR-058 | Implemented | SC-001, SC-002, SC-004; `workbench-knowledge`, `-arrangement` |
| FR-059, FR-060 | Implemented | `mode-file`, `mode-channel`, `theme-guards`, `settings-isolation`, SC-005 |
| BR-1 to BR-5 | Implemented | As above; no link or address carries the view |
| NFR-1, NFR-2, NFR-5, NFR-7 | Implemented | `boundary`, `page-bundle-csp`, `mode-file`; the exception in `AGENTS.md` section 6, approved 2026-12-31 |
| NFR-3, NFR-4 | Implemented | `terminal-performance` in its unchanged bounds, without a measurement before the Story; 1,000 entries in 8 to 18 ms |
| NFR-6 | Implemented as stated: no new platform or browser is claimed | [Not verified](#verification) |

| Criteria | Outcome |
|---|---|
| AC-001 to AC-009, AC-011, AC-013 to AC-025, AC-027 to AC-044, AC-046 to AC-051 | Implemented |
| AC-010 | Implemented; its last sentence, the Product Owner's own trial before Reconcile, is **changed by his order:** it follows the closure (D-7) |
| AC-012 | **Changed**, approved: the set, names, kinds and words are the World's, the order the approved case's (D-2) |
| AC-026 | Implemented; see D-3 |
| AC-045 | Implemented: pages updated and verified, validator passed, changelog entry written |
| SC-001 to SC-006 | Passed in Chromium and WebKit |
| VC-01 to VC-13, VC-16 | Passed |
| VC-14, VC-15 | VC-14 not done (D-7); VC-15 passed but for VoiceOver, recorded as not done (D-6) |

Nothing was deferred or dropped but what is named here.

### Deviations

| | What | Disposition |
|---|---|---|
| D-1 | A change of view does not keep a name being typed into a pencil's field, an open menu of a row, and the World's unfolded Story Actions Board. They close as with Escape | Accepted by the orchestrating agent, 2026-12-31 |
| D-2 | The order in the tree is the approved case's (FR-013, AC-012). A document's kind has no line of its own; it is in the status line where there is room, else in the tooltip and description (FR-022) | Decided by the orchestrating agent, 2026-12-30; the specification was corrected |
| D-3 | **The Workbench says the limit of terminals, a failed start, a refused input or paste and an end that failed,** for 8 seconds under "Open terminal". Decision A-7 (OQ-8) says that the messages which the Product Owner removed on 2026-12-18 stay removed in both views. The log named this difference from the case (Slice 3), with FR-028 as its reason, but not that it goes against A-7; the public pages describe it. The specification's author had recommended showing them | Found in this audit; **accepted by the Product Owner, 2027-01-01** («Да, закрывай»). The World stays without the messages |
| D-4 | "Show" at a running session, which the approved case had, does not exist: the server does not tell the page which terminal holds a conversation (D-1 of the specification) | Left out by the orchestrating agent, 2026-12-30; a candidate for later |
| D-5 | In the browser tests of uncommitted changes the answers of Git are the test's own | Recorded in Slice 8; the server's test with a real repository is unchanged and passed |
| D-6 | No pass with a screen reader | Planned so (plan, VC-15) |
| D-7 | The Product Owner did not try the built Workbench before Reconcile as the plan asked, or nothing is recorded of it | His order of 2027-01-01 |
| D-8 | Weaker than FR-050 in one place: the border of a round key in a title bar is 1.7 to 1, as in the World; its sign is 9.7 to 1 | Accepted with Slices 10 to 12 by the orchestrating agent |
| D-9 | Slices 2, 3, 11 and 13 did not run complex infrastructure tests that they affected. Five held outdated numbers in the first commit | Run and corrected before the second commit; no fault of the product |

## Verification

- **Full Tests** at `ef539f1`, clean, 2026-12-31: **8,531 of 8,532 passed**, 58 skipped by their own conditions, the 32 complex infrastructure files left out. The one failure, `readme-opening` in Chromium, passed alone (8 of 8) and did not come again in 340 repeated openings. It is in [FLAKY.md](../../../../../tests/status/FLAKY.md); **its cause is not established** (`Q-093`). Accepted by the Product Owner, 2027-01-01 («Да, закрывай»).
- **Complex infrastructure tests** that the Story affects ran at the second commit and passed in the end: the real package assembled, packed, installed and used (293 entries), `presentation-build`, `presentation-release`, `local`, `bc-12`.
- **Show-Runners:** none; no profile is configured.
- **Not verified:** a real agent in the Workbench; Safari and Chrome themselves; a screen reader; Linux; a real touchpad or touch device.
- **Installed package, by hand, 2027-01-01 (the orchestrating agent, macOS arm64):** a test package from the code of `ef539f1`, labeled `3.2.0-preview.1` in a copy outside the repository (293 entries, SHA-256 `af600d60608d86e2737ee3d1850f2125c17c9e3cc45c888a9fd8a90c081c21d1`), installed offline into an empty prefix with a temporary home. Studio started from it, a terminal opened in the Workbench, and after a stop and a new start the page opened in the Workbench.
- **Not run for this Reconcile:** any test of the product. No application code was changed. What ran for the changed documents is under [Checks of this Reconcile](#checks-of-this-reconcile).

### Checks of this Reconcile

Run in the private copy of the repository at `ef539f1` with these uncommitted changes, as in Slice 13; nothing was built in this working copy. CPU at most 161 % of the 600 % allowed.

| Check | Result |
|---|---|
| `public-documentation`, whole: the Documentation validator | 120 passed, 4 s |
| `apps/studio -- documents-links` | 16 passed, 5 s; it turned out to test Studio's link check on invented projects and says nothing of these documents |
| `tools/presentation -- changelog impact guards presentation-closure` | 76 passed, 4 s |
| Every link and heading anchor in `knowledge/fundamental/` and in the changed records of this Story, by a script | One finding, older: an example address in `agent-integrations.md` that is no link target |
| `tools/presentation impact` | 22 pages before the commit; after `verify-page` at `37f77ef` no drift, no open page |
| After `verify-page`, in the private copy at `37f77ef`: `public-documentation`, whole, and `tools/presentation -- impact` | 120 passed, 3 s; 15 passed, 8 s |
| `rdd validate`, `git diff --check` | 0 errors, 0 warnings; clean |

## Product obligations

- **PM-1.** After Fundamental was updated, `impact` names 22 pages, all for four documents of `knowledge/fundamental/product/`. Each was compared with the changes; none had to be edited. `product/workbench.md` is a declared source of five pages now. The record is [page by page](./documentation-check.md#at-reconcile). **Verified** at `37f77ef`, all 22 pages with `verify-page`, one by one. The Workbench is **Available** by the existing definition; the sentence that the published `3.1.1` has the World only must change when a version with it is published.
- **PM-2:** no presentation release was produced.
- **PM-3:** one entry under "Unreleased", New. Nothing is asked of a user after updating. The faults corrected on the way were never published and have no entry.

## Fundamental knowledge updated

| File | Why |
|---|---|
| `product/workbench.md` (new) | The second view: the switch, arrangement, tree, documents, terminals, commands, look, limits, verification state |
| `product/studio.md` | Two views with the same functions; *The chosen view* with `mode.json`, how it is read and written and its guards; the exception's new name; what the Workbench says or places differently; "no file tree" and "no tabs or tiling" corrected |
| `product/visual-world.md` | It describes the World, one of two views; the chip that changes the view |
| `product/cli.md` | The help and the files outside the project name the view |
| `product/distribution.md`, `technical/distribution.md` | 293 entries, Studio 121, 217 modules; the view is not among the installed checks |
| `product/public-documentation.md`, `technical/public-documentation.md` | 22 picture placeholders; the Workbench's term; two folders of declared sources |
| `technical/studio.md` | The two layouts on one set of properties, the emulators, the switch, the Workbench's modules, `settings/word-file.ts`, the view's service and messages, guards |
| `technical/visual-world.md`, `technical/workspace-architecture.md` | The internal entry `./workbench`, the parts that both views draw, 255 internal names; the two settings files |
| `testing/test-infrastructure.md` | The new suites; which complex tests such a change reaches; the latest Full Tests |
| `README.md` | The index and the verification state |

## Trackers

- **Issues, new and `Open`:** `Q-093` (a start at which the question about the README or its answer may be lost) and `Q-094` (what this first version leaves open, in one place).
- **Related and unchanged:** `Q-091` (two pages and one terminal) holds in both views. `Q-092` concerns the World and the shared package. `Q-021`, `Q-022` and `Q-041` are Known Behavior of the World and do not occur in the Workbench; `Q-009` and `Q-032` are of shared functions and hold in both.
- **Release Blockers:** none is recorded in v3.2, and none was proposed.

## Open after the closure

Kept in `Q-094`. None of it blocks the closure.

- **Not verified:** the list [above](#verification).
- **For the Product Owner:** whether every future feature must work in both views (OQ-4, a Product Methodology obligation if he wants it); a question about the view on the first start (OQ-1).
- **Candidates:** a mark on a folded version for something that waits inside; "Show" at a running session (D-4); what a change of view does not keep (D-1); the other [weak points of the design](./02b-sandbox-notes.md#weak-points-now-visible), above all whether its warm colors convince the developers it was made for.

## Before the closure

**Settled on 2027-01-01.** The Product Owner was asked whether to close the Story with the messages in the Workbench staying, which depart from his decision of 2026-12-18 for the page, with the one failure of Full Tests accepted, and with local commits on `v3.2`. He answered: **«Да, закрывай»**.

1. **The commit** is `37f77ef`, made by the orchestrating agent. All 22 pages were then verified, one by one, each with its heading in the record; the impact check has no open page and the validator passes.
2. **D-3** is accepted; the specification and the hub say so, with the earlier decision beside it.
3. **The one failure of Full Tests** is accepted; `Q-093` stays `Open`.
4. `6. Reconcile` and the row of the version hub are `Completed`.

Closing this Story says nothing about release readiness. Nothing was pushed.

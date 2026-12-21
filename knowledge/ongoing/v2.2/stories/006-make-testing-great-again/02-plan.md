# 006-make-testing-great-again — Technical Plan

Plan for the approved [specification](./01-spec.md). The change is rule text plus the established version step for the distributed methodology. No product behavior, command, tool or mechanism is added.

## 1. Approach

1. The full rule lives once, in `TEST_METHODOLOGY.md` §5. `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md` and the Skills name it and point to it.
2. The repository's copy is edited first and checked. The same bytes are then frozen as methodology `2.4.0`, after the Product Owner approves the resulting identities.
3. No commit is made between the two, so no committed state holds diverging copies (`Q-059`).

## 2. Rule text

### 2.1 `TEST_METHODOLOGY.md` §5: two new subsections, placed first

> ### Verification by lifecycle point
>
> Onion Verification is the principle of all incremental verification: start at the change and grow outward only as far as the current point requires. This table is the one statement of what runs when.
>
> | Point | What runs | Product Owner approval |
> |---|---|---|
> | **Parent Slice** | The slice's mapped checks on its affected surface, as defined below | Before any full regression suite, and when the slice's verification is estimated to exceed, or has exceeded, ten minutes in total |
> | **Commit** | The Onion, Rings 0 to 2, for the change being committed | Before a run estimated to exceed ten minutes |
> | **Push** | The fixed backbone under *Local development and pre-push* | Not needed for the backbone |
> | **Release** | The complete Onion, full regression scope and release checks | Under the Product Owner's authority |
>
> Completing a slice does not by itself require a commit Onion. A commit or push made between slices runs its own checks. The Product Owner may always order a broader run.
>
> ### Parent Slice verification
>
> A slice's checks are:
>
> - static checks, such as typecheck and lint, for the affected components and their dependents;
> - the unit, component, integration and guard tests that exercise the behavior the slice changes, including direct consumers of a contract it changes;
> - the `SC-*` scenarios the slice unlocks, and any product obligation due at the slice.
>
> Depending on a changed component is not by itself a reason to run the dependent's whole suite, and running a whole component suite needs a stated reason. Regression samples belong to the commit. A narrow gate never excuses an untested change: if a behavior the slice changes has no test, write it.
>
> - **Minimum and maximum.** The approved checks are both. If the change reaches a surface the mapping missed, add the specific tests for that surface and record what was added and why. After a failure, rerun the failing tests and the tests of what the fix touched; a failure does not justify a full run.
> - **Full regression suite.** This is a run of all, or substantially all, tests of the repository or of the product, whatever command, selector or split into parts produces it. Between Parent Slices, the last one included, it is prohibited without the Product Owner's prior approval, however short it is. If a change can affect every test, such as a change to build or test configuration, name the risk and ask.
> - **Ten minutes.** The estimate covers the slice's whole verification, not each command. Above ten minutes, ask first and state what would run, why, the estimate and a narrower alternative. Without a basis for an estimate, say so and start with the narrowest checks. A command that runs unexpectedly long may finish, and its duration counts. Once the time spent on the slice exceeds ten minutes, start no further verification of it, reruns included, without approval; report what passed, what remains and the estimate for the rest.
> - **Approval.** It covers only the run it names. Approval of `03-tasks.md` covers a full or over-ten-minute run only if that run was presented separately, with its reason and estimate, when the approval was requested.

### 2.2 Other places in `TEST_METHODOLOGY.md`

| Place | Change |
|---|---|
| §4, Parent-Slice Gate | "Execute the mapped checks" becomes "Execute the mapped checks, within the limits of *Parent Slice verification* (Section 5)," |
| §5, Local development, first bullet | "Keep the Parent-Slice Gate and execution limits in Section 4" gains "and *Parent Slice verification* above" |
| §5, Onion verification | New first sentence: "The three rings below are the commit's verification. A Parent Slice takes from Rings 0 and 1 only what *Parent Slice verification* names, and nothing from Ring 2." The rings and the ten-minute rule stay as they are |
| §6, item 3 | "widen to the touched feature and neighbors" gains ", within the limits of the current point (Section 5)" |
| §7, last bullet | `Q-059` wording (2.5) |

### 2.3 `AGENTS.md` (exact text, approved 2026-12-21)

**§7.** Current:

> Run affected checks for small changes, onion for commits, fixed backbone for pushes, and full release checks for actual product releases (not the documentation-only `/rdd-release-version` operation). Never run planned-only commands. Ask before an onion exceeding ten minutes.

New:

> Run affected checks for small changes **and Parent Slices**, onion for commits, fixed backbone for pushes, and full release checks for actual product releases (not the documentation-only `/rdd-release-version` operation). **Between Parent Slices, the last included, never run a full regression suite without the Product Owner's prior approval.** Never run planned-only commands. Ask before an onion, **or a Parent Slice's total verification,** exceeding ten minutes.

**§9** (`Q-059`). Current:

> For an actual fix, a Release Blocker settles only when the PO considers the work verified in the project-approved release verification environment or equivalent delivery context, or through the agreed forward resolution propagation in the methodology.

New:

> Release Blocker settlement requires the Product Owner to accept appropriate verification evidence within the applicable version, or the agreed forward resolution propagation in the methodology. Release, publication, installation, or delivery is not a condition of settlement.

Bold marks what is new in §7 and is not part of the text. The distributed template gets the same two edits.

### 2.4 `DEVELOPMENT_METHODOLOGY.md` and the Skills

| File | Change |
|---|---|
| Core, Stage 2, action 3 | Add: "Map verification to the affected surface, and keep slice checks apart from commit, push and release checks." |
| Core, Stage 4, Verification Target | Add: "Name the narrowest checks that prove the slice, with one duration estimate, under *Parent Slice verification* in `TEST_METHODOLOGY.md`." |
| Core, Stage 5, step 2 | Add: "These checks are the maximum as well as the minimum; `TEST_METHODOLOGY.md` governs additions, broad runs and time." |
| `rdd-plan`, §3 item 6 | New bullet: map verification to the affected surface; no uniform gate of all affected workspaces and dependents for every slice; slice checks stated apart from commit, push and release checks |
| `rdd-tasks`, §2 item 5 | Narrowest checks that prove the slice, named so that they run as written (suite, file or filter), with one estimate; a whole component suite needs a stated reason; no full regression suite, except one presented separately with its reason and estimate |
| `rdd-tasks`, template | `Verify`: `<Narrowest exact checks (suite, file or filter), unlocked SC-* IDs or justified absence, and one duration estimate>` |
| `rdd-tasks`, approval step | Present any full or over-ten-minute run separately, with its reason and estimate |
| `rdd-implement`, step 2 | `Verify` is minimum and maximum; a missed surface gets its specific tests, recorded with the reason; after a failure, only the failing tests and those of what the fix touched; a full or over-ten-minute run in an older breakdown that was not approved separately needs a question first |
| `rdd-reconcile`, entry gate | Add: "The absence of a full regression run is not missing verification when the approved slice checks are complete." |

Each Skill edit links to `TEST_METHODOLOGY.md` and repeats only what the agent must do at that step. `.agents/skills/` gets the same bytes as `.claude/skills/`.

`rdd-fix`, `rdd-reconcile-fix`, `rdd-specify`, `rdd-sandbox` and `PRODUCT_METHODOLOGY.md` were checked: nothing in them conflicts, and they stay unchanged.

### 2.5 `Q-059`

The approved wording replaces the present rule in Core §1 (Release Blocker bullet, the canonical statement), `AGENTS.md` §9, `TEST_METHODOLOGY.md` §7 and `rdd-reconcile` §3, which then refers to the Core rule. One adaptation is needed: "§6" in the approved sentence means the Core's §6. In the other documents it is written as "in the methodology" or "in the development methodology", because their own §6 is something else.

### 2.6 `tests/README.md`

- Remove the claim that the whole suite runs "in well under a minute". State the latest measured full run instead: 1,361 s on 2026-12-20.
- Replace "After adding or moving tests, run `npm test`" with a run of the added file through its filter.
- Replace the Onion section with three short ones:

| Point | Commands |
|---|---|
| Parent Slice | `npm run typecheck`, `npm run lint`, then `npm test -- --workspace <ws> -- <file or -t pattern>` |
| Commit | The present Ring 0, 1 and 2 commands, unchanged |
| Push | `npm run typecheck`, `npm run lint`, then `npm test` with `--workspace` for the 12 unit workspaces below |

- **Push backbone (D-4).** Always: `apps/cli`, `apps/sandbox`, `apps/studio`, `packages/agents`, `packages/core`, `packages/methodology`, `packages/presentation`, `packages/schemas`, `public-documentation`, `tests/reporter`, `tools/methodology`, `tools/migration-fixtures`. Only when affected: `tests/browser` (browser), `tools/distribution` and `tools/presentation` (packaging). By the last measured run the first group takes about 455 s and the other three about 904 s.
- One caution: the reporter runs Vitest with `--passWithNoTests`, so a filter that matches nothing passes. The recorded test count must be checked.

## 3. Methodology `2.4.0`

The resource list stays at 18 files at the same locations, so the accepted location set and the package inventory do not change. Seven resources change: `AGENTS.md` (template), `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md` and four Skills.

1. **Candidate, outside the repository.** Copy the resources to a scratch folder and run the existing `regenerate --version 2.4.0` there. Present the resource-set identity and the structure rule set identity for approval.
2. **Freeze, after approval.**

| Area | Change |
|---|---|
| `packages/methodology` | The seven resources; `manifest.json` and one new entry in `version-ledger.json`, by `regenerate`; a `2.4.0` structure rule set and record contract set with the content of `2.3.0` |
| `packages/core` | `INITIAL_VERSION_METHODOLOGY` to `2.4.0`; the form it writes is unchanged |
| `packages/agents` | `claude-code-baseline.json`: the manifest and the seven changed files only |
| Tests that pin the bundled version, identity or update counts | `packages/methodology` (`records`); `tools/methodology` (`accepted-version`, `accepted-structure-rules`, `record-contracts`); `tools/distribution` (`methodology-content`, `matrix`, `migration-contract`); `apps/studio` (`records-delivery`, `commands-harness`); `apps/cli` (`update-scenarios`, `update-process`, `init-initial-version`, `completion-scenarios`, `migration-update-scenarios`) |

`TEST_METHODOLOGY.md` was unchanged since `2.0.0`, so update previews from `2.0.0` and `2.1.0` are expected to count one more "replace" and one fewer "current". Each expectation is changed individually, not by search and replace. Entries for `1.0.0` to `2.3.0` and the historical fixtures do not change.

**This repository's own manifest stays at `2.3.0` for now.** The installed `rdd` 2.1.0 bundles `2.3.0`. If `.rdd/manifest.json` moved to `2.4.0`, that Studio would have no record contract for the project and would show no Story or version states. Until a Toolkit that bundles `2.4.0` is installed and `rdd update` is run, `rdd validate` reports the changed files as `resource-modified` warnings (an estimated 10), with no errors.

## 4. Documentation

**Public pages (PM-1).** The Documentation describes methodology `2.2.0` and marks later changes as "development state". This Story follows that convention:

| Page | Change |
|---|---|
| `guides/testing` | The full statement: slice, commit, push and release, the full-suite prohibition and the ten-minute rule; the settlement sentence |
| `story-lifecycle/plan`, `tasks`, `implement`; `reference/glossary` | One short statement each, linking to `guides/testing` |
| `concepts/issues-and-blockers` | The settlement rule |
| `reference/platforms` | The bundled development version is `2.4.0` and what it changes |
| Pages that say `2.3.0` is the bundled version | "`2.3.0` or later"; the bundled version is `2.4.0`. Among `reference/skills`, `records`, `guides/versions`, `parallel-work`, `concepts/versions`, `roles`, `studio/terminals`, `visual-world`, only where the sentence becomes false |
| `story-lifecycle/reconcile`, `guides/review-and-approve`, `getting-started/first-story` | Read; changed only if they contradict the rule |

No page or section identifier is removed or renamed. `verify-page` refuses while sources are uncommitted, so refreshing the recorded digests waits for a commit and joins the `Q-054` backlog. Nothing is refreshed in bulk.

**Fundamental (at Reconcile).** `methodology/distributed-methodology.md` and `installed-methodology.md`, `testing/test-infrastructure.md`, and the pages that name `2.3.0` as bundled: `README.md`, `product/` (`project-initialization`, `project-validation`, `agent-integrations`, `methodology-updates`, `distribution`) and `technical/` (`project-initialization`, `project-validation`, `workspace-architecture`, `methodology-updates`, `distribution`). The impact check then runs again.

**Update note** in `product/methodology-updates.md`: a project with a customized `AGENTS.md` changes the two sentences of 2.3 itself. The rule still applies there, because `TEST_METHODOLOGY.md` holds it completely.

## 5. Delivery boundaries

| Part | Content | Depends on |
|---|---|---|
| A. Rules in this repository | 2.1 to 2.6 and the read-through | Plan approval |
| B. Methodology `2.4.0` | Section 3 | A, and approval of the identities |
| C. Public Documentation | Section 4, public pages | B |

## 6. Verification

**Classification:** rule text and versioned data, with no user interface change. By the Test Pyramid Gate this allows **zero E2E scenarios**, so there are no `SC-*`. No new automated test is planned: the wording is checked by reading, and existing guards cover the version step.

| Part | Checks | Estimate |
|---|---|---|
| A | The read-through below; `RDD_DEVELOPMENT_COPY_ROOT="$PWD" npm test -- --workspace tools/methodology -- record-contracts record-format rename-skill migration-skill`; `diff` of the two Skill folders | Under 1 min |
| B | Typecheck and lint; the pinned test files listed in section 3 plus `distributed-copy`, `initial-version`, `claude-code-baseline`, `migration-boundary` and the Studio tests that use `commands-harness` for command availability and rename, all by file filter; `verify --development-copy --include-templates` | 4 to 6 min |
| C | Documentation validator (`npm test -- --workspace public-documentation`) and the impact check | Under 1 min |

- **B is the only part with a real duration.** The estimate is a judgment: these files are a subset of suites that took 321 s (`apps/cli`), 307 s (`tools/distribution`) and 74 s (`apps/studio`) in full. If the narrow runs approach ten minutes, the new rule applies and I ask.
- **No full regression run is planned in any part.**
- **Known failures outside this Story:** `Q-061` (two `boundary` tests of `tools/methodology`) and `Q-056` (`inventory-delta` does not load). Neither file is in the lists above.
- **A commit** needs its Onion when you ask for one. Nearly every workspace depends on `packages/methodology`, so Ring 0 will probably exceed ten minutes and need your approval then.

**Read-through (AC-009, AC-013).** Each case of spec section 10 is answered from the final text alone, with the sentence that decides it. The in-scope files are then searched for statements that contradict it. The result is one short table in the implementation log.

| Requirement | Verified by |
|---|---|
| FR-001 to FR-012, FR-016; AC-001 to AC-009, AC-013, AC-015 | Part A: read-through and text comparison with sections 2.1 to 2.5 |
| FR-013; AC-010 | Part A: every command in the new sections exists and its options are accepted |
| FR-014; AC-011 | Part B: guards, anchors and the development-copy comparison |
| FR-015; AC-012 | Part C, and Reconcile for Fundamental |
| AC-014 | Implementation log: checks run and time spent per slice |

## 7. Cross-cutting obligations

- **PM-1** applies (section 4). **PM-2** does not: no presentation release is made.
- **Independent versioning:** the freeze waits for separate approval of its identities.
- **Constitution:** the two `AGENTS.md` edits need approval of their exact text (2.3).
- **Data and classifications:** none. **Show-Runners:** none configured, and no user-facing slice.

## 8. Risks

| Risk | Handling |
|---|---|
| A defect in the text is found after the freeze | The read-through comes before the freeze. An uncommitted, unreleased candidate can still be corrected with your approval, as happened with `2.3.0` |
| The new subsections are read as covering Bug Fixes or Nightly Net | They speak of Parent Slices only. The Bug Fix and Nightly Net texts are untouched |
| A pinned expectation was missed | It appears at the commit Onion, which covers all dependents |

**Sandbox:** `Skipped` (P-4). There is no interaction or technical approach to try out.

## 9. Decisions

The Product Owner approved this plan and all four decisions as proposed on 2026-12-21. The freeze of methodology `2.4.0` keeps its own approval gate (section 3).

- **P-1.** The exact `AGENTS.md` text of 2.3.
- **P-2.** The push backbone of 2.6. `tools/presentation` counts as a packaging suite because it builds and checks release archives.
- **P-3.** This repository's manifest stays at `2.3.0` until a Toolkit that bundles `2.4.0` is installed (section 3).
- **P-4.** Sandbox is skipped.

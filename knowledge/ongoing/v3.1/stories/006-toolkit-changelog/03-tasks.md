# 006-toolkit-changelog — Tasks (Vertical Slices)

Specification: [01-spec.md](./01-spec.md). Plan: [02-plan.md](./02-plan.md). Sandbox: skipped. Slices 1 to 4 are the plan's delivery groups A to D ([plan, section 7](./02-plan.md#7-verification)).

**Approved by the Product Owner on 2026-12-23**, including the two details found while splitting and the wording of Story 005's changelog entry (below).

**Before slice 1:** Story 005 is closed, that is, its Reconcile is `Completed` (Product Owner, 2026-12-23). Slice 1 then begins by comparing what the plan says about the code with the code as Story 005 left it. Anything that no longer holds goes back to the plan.

**Common to every slice**

- **Data and classifications:** None ([plan, section 6](./02-plan.md#6-cross-cutting-requirements)).
- **No `SC-*`:** development tooling without a user interface, zero browser scenarios ([plan, section 1](./02-plan.md#1-summary)).
- **Show-Runners:** None. No profile is configured (`knowledge/fundamental/show-runners/` does not exist), and no slice changes a user interface.
- **PM-1:** nothing changed during Implement is a declared source of a public page ([plan, section 8](./02-plan.md#8-public-documentation-and-fundamental-pm-1)); slice 4 confirms it. The page work belongs to Reconcile. **PM-2:** no presentation release is produced and no approval entry is written.
- **Never in this Story:** publishing a package, raising the Toolkit version, changing `packages/methodology` or a committed release, writing in the landing repository.
- **Checks:** first `npm run typecheck` and `npm run lint`, then the named files. "(new)" is created in that slice. The identifiers `UT-`, `IT-`, `GT-` and `MV-` are those of [plan, section 7](./02-plan.md#7-verification).

**Found while splitting, within the approved plan**

1. `tools/presentation/src/provenance.ts` loads `@rdd-toolkit/distribution-tools/dist/page.js`. An `exports` field that names only `./changelog` would block that path, and no release with the presentation package could be produced. The field therefore also names `./dist/page.js` (slice 3).
2. The evidence scenario in `tools/distribution/test/scenarios.test.ts` (SC-006 of Story v1/008) runs `consistency` on copies of the shared package. That package becomes a test build, which `consistency` refuses. The copies are therefore made as publication builds; the scenario's own assertions stay (slice 2). This is a fourth changed expectation beside the three the plan lists.

**Approved entry of Story 005** (Product Owner, 2026-12-23), under New:

```markdown
- Studio shows every Superstory as its own building with a flag, for example "2/4", so you see at once how much is finished. A paused Story carries a "PAUSED" banner.
- You can start both Superstory commands and a Superstory's next Story right in Studio.
```

Before it is added, it is checked against what Story 005 really delivered. Stop and ask the Product Owner only if something in it is not true.

## Slice List

- [x] **1. The changelog in its new form, and the check that judges it**
  - **Scope:** `CHANGELOG.md` as in [plan, 5.1](./02-plan.md#51-changelogmd-after-this-story); `tools/distribution/src/changelog.ts` with every message of [plan, section 2](./02-plan.md#2-the-check-fr-010-to-fr-012-nfr-1-nfr-2); `CHANGELOG.md` among the extra reads of `tools/presentation`, also in the table of `tests/README.md`. No command uses the check yet. **To see:** the finished text, and the check's answers on the written examples.
  - **Dependencies:** None (see "Before slice 1").
  - **Requirements:** FR-001 to FR-004, FR-010 (the judgment), FR-012; BR-1 to BR-4; NFR-1, NFR-2; AC-001, AC-002, AC-009 (the messages).
  - **Data & Classifications:** None.
  - **Cross-Cutting:** The module reads no file, network or clock, as the workspace's guards require.
  - [x] **1.1 The check** (UT-1)
  - [x] **1.2 `CHANGELOG.md`** with the approved entries, and the guard on its form (GT-1)
  - [x] **1.3 The entry of Story 005:** the approved wording above, checked against what that Story delivered (its `04-reconcile.md` and the code), then added. The result of the check is recorded. Stop only if something in it is not true.
  - **Verify (after full parent slice):** `npm test -- --workspace tools/distribution -- test/changelog.test.ts test/boundary.test.ts` (the first is new); `npm test -- --workspace tools/presentation -- test/changelog.test.ts` (new); the entries read against [specification, section 13](./01-spec.md#13-approved-entries-for-v31). No `SC-*`. **Estimate: 2 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

- [x] **2. Test build and publication build**
  - **Scope:** [Plan, section 3](./02-plan.md#3-test-build-and-publication-build-fr-006-to-fr-009-fr-013-fr-014): `pack --publication`, the mark, the identity check, the kind in `pack`, `verify` and `consistency`, the printed section, the help of `safeguard-probe`; the kind in the shared test fixture; the packing commands and the order before a publication in `tests/README.md`. **To see:** an ordinary package that npm refuses, and a publication build stopped by the unfinished changelog.
  - **Dependencies:** 1.
  - **Requirements:** FR-006 to FR-009, and FR-010, FR-011, FR-013, FR-014 for packages; NFR-3; AC-004 (package), AC-005 to AC-008, AC-009 to AC-011 (package).
  - **Data & Classifications:** None.
  - **Cross-Cutting:** Distribution integrity: the package gains no file, and `CONTRIBUTING.md`, the Linux workflow and the file name stay unchanged. The kind defaults to "test" everywhere.
  - [x] **2.1 The kind of a package:** `package.json`, assembly, identity, `verify` (UT-2, UT-3, IT-3)
  - [x] **2.2 The command:** the check before staging, the refusal, the section as the last output (IT-1, IT-2)
  - [x] **2.3 Existing tests on a test build:** fixture kind, installed package, safeguard, and finding 2 above (IT-4)
  - [x] **2.4 `consistency` refuses a test build; help texts and `tests/README.md`**
  - **Verify (after full parent slice):** `npm test -- --workspace tools/distribution -- test/identity.test.ts test/verify.test.ts test/assembly.test.ts test/pack.test.ts test/publication.test.ts test/fixtures.test.ts test/installed.test.ts test/safeguard.test.ts test/scenarios.test.ts test/boundary.test.ts test/changelog.test.ts`; MV-1: `pack` into a scratch folder outside the repository, then `safeguard-probe` on that file. No `SC-*`. **Estimate: 6 minutes** (the shared package is built and installed twice).
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

- [x] **3. The changelog in presentation releases**
  - **Scope:** [Plan, section 4](./02-plan.md#4-presentation-releases-fr-010-to-fr-018): the check in `produce`, the file in the Documentation's archive, the carry-forward rule, the printed section, local artifacts, `presentation-releases/MANIFEST.md`; the module shared through `exports` with type declarations, as a normal dependency (lockfile included), and finding 1 above; a finished changelog in the fixture repository. **To see:** a local artifact that holds the changelog and that the website's own check accepts.
  - **Dependencies:** 1.
  - **Requirements:** FR-010, FR-011, FR-013, FR-014 for releases, FR-015 to FR-018; NFR-1 to NFR-4; AC-004 (local artifact), AC-009 to AC-011 (release), AC-012 to AC-016.
  - **Data & Classifications:** None.
  - **Cross-Cutting:** Presentation deliverables: committed releases and the manifest's fields stay unchanged, and the tool only reads Git. If the website's check refuses the archive, stop: the way to the website returns to the Product Owner.
  - [x] **3.1 Sharing the check** (`exports`, declarations, dependency)
  - [x] **3.2 `produce`:** the check with the other checks, and the section printed last (UT-4, IT-5)
  - [x] **3.3 The archive:** the file, its binding to the source revision, the allowed files, privacy, no page (UT-5, IT-7, IT-8)
  - [x] **3.4 Carrying forward** (IT-6)
  - [x] **3.5 `MANIFEST.md`**, section 4
  - **Verify (after full parent slice):** `npm test -- --workspace tools/presentation -- test/changelog.test.ts test/cli.test.ts test/guards.test.ts test/produce.test.ts test/recover.test.ts test/local.test.ts test/presentation-build.test.ts test/presentation-version.test.ts test/presentation-release.test.ts test/manifest-activation.test.ts` (GT-2 included); `npm test -- --workspace tools/distribution -- test/boundary.test.ts test/inventory.test.ts test/presentation-boundary.test.ts`; MV-2: `produce-local --presentation new` into a scratch folder, then the landing repository's exported `precheck` on it, never its `adopt`, with that repository's `git status` equal before and after. No `SC-*`. **Estimate: 6 minutes.**
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

- [x] **4. The rule PM-3**
  - **Scope:** PM-3 in `PRODUCT_METHODOLOGY.md`, word for word as in [specification, section 14](./01-spec.md#14-approved-text-of-pm-3), added with `/rdd-reconcile-methodology`; then one reading of all texts of this Story against what was approved. **To see:** the rule in force, describing builds that behave as it says.
  - **Dependencies:** 2, 3 (PM-3 describes what they do).
  - **Requirements:** FR-005; AC-003; the final reading for AC-002 and AC-015.
  - **Data & Classifications:** None.
  - **Cross-Cutting:** PM-1 and PM-2 stay byte for byte the same. PM-3 is active from here on: this Story's Reconcile records why it needs no entry itself, and Story 007 applies it from its next stage.
  - **Verify (after full parent slice):** MV-3, by reading and `git diff`: PM-3, the entries and `MANIFEST.md` against the approved texts, no difference in `packages/methodology`; `node apps/cli/bin/rdd.js validate`; `node tools/presentation/dist/cli.js impact`, where no page may be listed because of this Story. No automated test covers these texts, and no `SC-*`. **Estimate: 1 minute.**
  - **Show-Runners (after tests pass):** None: no profile configured; no user interface.

**Order:** 1 → 2 → 3 → 4, then Full Tests. Slices 2 and 3 do not depend on each other. No slice contains a full regression suite or is estimated above ten minutes.

## Coverage

| Slice | Requirements | Criteria | Checks of the plan |
|---|---|---|---|
| 1 | FR-001 to FR-004, FR-010, FR-012; BR-1 to BR-4; NFR-1, NFR-2 | AC-001, AC-002, AC-009 | UT-1, GT-1 |
| 2 | FR-006 to FR-011, FR-013, FR-014; NFR-3 | AC-004 to AC-011 | UT-2, UT-3, IT-1 to IT-4, MV-1 |
| 3 | FR-010, FR-011, FR-013 to FR-018; NFR-1 to NFR-4 | AC-004, AC-009 to AC-016 | UT-4, UT-5, IT-5 to IT-8, GT-2, MV-2 |
| 4 | FR-005 | AC-002, AC-003, AC-015 | MV-3 |

All 18 `FR-*`, 16 `AC-*`, 4 `NFR-*` and 4 `BR-*` are covered. The plan has no `SC-*`.

## After All Slices

- **Full Tests:** `npm test -- --ordinary`, estimated 13 to 15 minutes (12 min 34 s on 2026-12-23, plus Story 005's new files). No approval needed. The documentation-only exception does not apply.

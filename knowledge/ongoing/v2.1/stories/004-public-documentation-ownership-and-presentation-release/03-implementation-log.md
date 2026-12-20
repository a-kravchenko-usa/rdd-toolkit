# 004-public-documentation-ownership-and-presentation-release — Implementation log

Execution evidence for [03-tasks.md](./03-tasks.md), revision 2. Implementation was authorized by the Product Owner on 2026-12-16 by invoking `/rdd-implement`:

> "Implement Story v3/004 according to the approved specification, plan, and tasks. Begin with CP-0 and proceed through the approved slices in order. Prioritize Phase A (slices 1–5), with presentation-1 and its complete mandatory handover evidence as the first delivery milestone. Preserve autonomous execution without routine per-slice approvals. Respect all mandatory Product Owner checkpoints and the standing test authorization of up to 15 minutes. Stop at H-1 to hand over the verified baseline release to Landing before continuing Phase B. Do not perform unauthorized Git mutations, publication, deployment, or modifications to the Landing repository."

Failed verification attempts (two-strike rule): none so far.

## Slice 1. Governance applied and workspaces in the gates

### 1.1 CP-0 — governance

**`AGENTS.md` (applied 2026-12-16).** The three approved texts of [architecture proposal §6.1](./architecture-proposal.md#61-agentsmd-constitutional-amendments-oq-10) were inserted verbatim, with no other change to the file:

| Section | Where | Approval |
|---|---|---|
| §2 Project Identity | A paragraph after the product list | OQ-10 B, Specify review: §2 "approved as proposed" |
| §3 Knowledge Architecture | A bullet after the tag-resolution bullet | OQ-10 B, Specify review: §3 "approved as proposed" |
| §6 Global Project Invariants | *Presentation deliverables*, after *Distribution integrity* | Plan request: "I explicitly approve the exact revised wording of the Presentation deliverables invariant in architecture-proposal.md revision 2, section 6.1." Applied at Implement as directed ("Apply the amendment during Implement, not during Plan") |

MV-14 for `AGENTS.md`: `git diff AGENTS.md` shows exactly three added blocks, each byte-equal to the approved text in the proposal (checked by extracting the quoted text from the proposal and searching for it in the file; 3 of 3 found, and the diff contains no deleted line).

**`PRODUCT_METHODOLOGY.md` (not yet applied).** The Product Owner approved the *substance* of PM-1 and PM-2; CP-0 requires the Product Owner's approval of the **final text** through `/rdd-reconcile-methodology` (plan §5.5). The final text below is the [§6.2 draft](./architecture-proposal.md#62-product_methodologymd-through-rdd-reconcile-methodology-oq-11), normalized under that Skill's rules:

- restatements of RDD Core rules are replaced by references (the recheck at stage handoffs and resumption; an unfulfilled obligation keeping its checkpoint open; direct changes needing no phase artifacts);
- the content rule on development versus released functionality is moved out of the list of Product Owner decisions into its own bullet, since it directs content rather than reserving a decision;
- the tool commands that will implement the checks are named.

No obligation, trigger, activation condition or enforcement strength differs from the approved substance. **Status: awaiting the Product Owner's approval of this exact text.** Until then `PRODUCT_METHODOLOGY.md` is unchanged (heading only) and PM-1 and PM-2 impose nothing.

<details open>
<summary>Proposed final text of <code>PRODUCT_METHODOLOGY.md</code></summary>

```markdown
# Product Methodology

## PM-1 Public Documentation currency

- **Scope.** The public Documentation in `public-documentation/`: its pages, their declared sources (`public-documentation/sources.json`) and the Documentation validator.
- **Activation.** Active once `public-documentation/` holds the imported pages, the Documentation validator runs in the test gates, and the impact check (`tools/presentation impact`) exists. Before that it requires nothing. Work underway at activation applies it from its next stage handoff or resumption, under the [RDD Core](DEVELOPMENT_METHODOLOGY.md#product-methodology-integration).
- **Applies when** work changes any of:
  - product behavior, or a user-visible statement or command;
  - an availability term, its definition or a publication restriction;
  - a verified platform or version fact;
  - any file that a public page declares as a source.
- **Story.**
  - Specify runs the impact check and names the affected pages, or records "none" with the reason.
  - Plan maps the page updates and their validation.
  - Tasks assigns them to slices.
  - Implement makes them and runs the Documentation validator at the parent-slice gate.
  - Reconcile, **after it has updated Fundamental**, runs the impact check again, counting its own Fundamental changes as declared sources. It re-verifies every affected page and updates it where needed, runs the validator, and confirms the obligation against evidence before closure.
- **Documented Fix.** The impact is assessed and recorded in the fix workspace. Updates are made and validated within the fix's own verification. `/rdd-reconcile-fix` confirms them, including after any Fundamental change it makes, before removing the workspace.
- **Direct Fix and authorized direct change.** The impact is assessed, and any update is made and validated within the change. The outcome is recorded in its ordinary change record or handoff.
- **Explicit verification.** A page's recorded source digests are refreshed only after its statements have been checked against the current sources and found accurate or corrected: page by page, citing the record of that check (`tools/presentation verify-page`), never as a bulk acceptance of changed bytes.
- **Development and release.** The Documentation distinguishes functionality in the reconciled development state from functionality verified in a released or installable product.
- **Product Owner decisions.**
  - Changing an availability term, its definition or a publication restriction requires authoritative evidence and the Product Owner's decision. The restrictions cover installation, existing-project migration while `RB-005` is open, platform support and agent integrations.
  - Removing or renaming a published page or section identifier requires the Product Owner's decision and coordination with presentation consumers.

## PM-2 Presentation releases

- **Scope.** Presentation releases in `presentation-releases/`, produced by `tools/presentation`.
- **Activation.** Active on adoption.
- **Non-local releases** (`internal`, `public-presentation`):
  - are produced only with the release tool, from a committed, tagged, clean revision, after the Documentation validator passes, at the Product Owner's checkpoints: commit, tag, production, and committing the result;
  - producing one is a separate operation that the Product Owner authorizes; no Story stage produces a release implicitly;
  - an `internal` approval and a public-presentation decision are separate, recorded Product Owner decisions;
  - a public-presentation decision requires a currency assessment against the release's described product revision, the inherited pre-publication source verification, and a statement of the content's editorial status;
  - it authorizes showing the named artifacts on the public website only: it is not npm publication, public repository authorization or product release authorization.
- **Local integration artifacts** (`local`) may be produced from any working state for development and integration. They are never ordered, approved, handed over as presentation candidates or presented publicly, and they need no checkpoint.
```

</details>

Expected effect on the methodology check: `tools/methodology verify --development-copy --include-templates` will report a second informational difference (`PRODUCT_METHODOLOGY.md` against its heading-only template). Development-copy differences are informational by design (exit 0); the distributed methodology `2.2.0` does not change (*Independent versioning*). The Fundamental statements that `PRODUCT_METHODOLOGY.md` holds only its heading, and that `AGENTS.md` differs from its template only in §2 and §6, become out of date; Reconcile updates them (`methodology/installed-methodology.md`, `methodology/distributed-methodology.md`).

### 1.2 Start record (MV-01), 2026-12-16 20:39 CST

| Fact | Value |
|---|---|
| Toolkit `HEAD` | `9b495ade7fa9e3501573bebd8c93acf41009f527` (Reconcile Story v3/002), on `main` |
| Remote `origin/main` (`git ls-remote`, read only) | `b1ee83d6d0448f24338e78cd1d661ecf8013a57a`; local `main` is 4 commits ahead, unpushed |
| Tags | None |
| Methodology | `2.2.0` (`packages/methodology/manifest.json`) |
| Release Blockers | `RB-003`, `RB-004`, `RB-005` `Open`, rows unchanged |
| v3 Stories | 001 `Not Completed`; 002 `Completed` (committed); 003 `Completed` in the working tree, **uncommitted** (its Studio, Fundamental and status edits are untouched by this Story); 004 `Not Completed` |
| Working tree before Implement | Story v3/003's uncommitted work (14 modified, 5 untracked paths), and this Story's folder |
| Landing `HEAD` | `e0f52e4c8646a86df7cbeab89f2922e80179ce61` (2026-12-16) |
| Landing status | 3 modified paths, all Landing's own Story v1/006 records (hub, `03-implementation-log.md`, `03-tasks.md`); not written by this Story |
| Handover digest list | `handover-documentation-sha256.txt`, SHA-256 `61c3d078d1df601a8e26104c816f30e98bbe129d528ede4a45e63ee541fc8688`, 43 lines, equal to the handover |
| Evidence copy | `shasum -a 256 -c` of the list in `…/documentation/`: **43 of 43 OK**; in Landing's tree: **43 of 43 OK** |
| Evidence `SHA256SUMS` | SHA-256 `3ac27536d97f495bff3b465d6e1822eb6f58c1b2be7603b86bb77fff3fe5b24e`; `shasum -a 256 -c SHA256SUMS`: no line other than `OK` |

All facts agree with the Specify start record ([research notes §1–§2](./research-notes.md)), except Landing's status, which now shows Landing's own three Story-record edits.

### 1.3 Workspaces and releases root

- `public-documentation/` (`@rdd-toolkit/public-documentation`, `private`, `files: []`, `exports` `.` → `./dist/index.js`) and `tools/presentation/` (`@rdd-toolkit/presentation-tools`, `private`, `files: []`), each with the four standard scripts and a `tsconfig.json`/`tsconfig.build.json` pair. The package build of `public-documentation` compiles with `types: []`, so its sources cannot reach Node's types.
- Root `workspaces` gains both. `npm install --offline --ignore-scripts` linked them; `package-lock.json` gained only the two workspace entries and links.
- `.gitignore`: `!presentation-releases/**/*.tgz` after `*.tgz`, and `.presentation-release-staging/`.
- `presentation-releases/` with an empty `ledger.jsonl` and a placeholder `MANIFEST.md` (completed in slice 4).
- One scaffold test per workspace (`public-documentation/test/workspace.test.ts`: private, no files, the export, the declaration; `tools/presentation/test/cli.test.ts`: usage and refusal).

### 1.4 Reporter: declared extra reads (plan §6.5)

`tests/reporter/src/workspaces.ts`: `readExtraReads`, `coversPath`, `selectByExtraReads`, `changedPaths` (committed changes since the merge base with `TURBO_SCM_BASE`, default `main`, plus `git status --porcelain=v1 -z --untracked-files=all`, both sides of renames), `combineAffected`. `affectedWorkspaces` adds the declared selection to Turborepo's result. `--workspace` and full runs are unchanged. UT-T1: `tests/reporter/test/workspaces.test.ts`. `tests/README.md` documents the mechanism and the declaring workspaces.

### 1.5 GT-X1

`tools/distribution/test/presentation-boundary.test.ts`: no inventory path, `governedBy.source`, component source or contract file names the presentation deliverables; the descriptor's `files` list is unchanged.

### Verification

- `npm run typecheck`: passed (20 tasks). `npm run lint`: passed (13 tasks).
- **Estimate recorded before the run (PL-7):** `npm test -- --workspace tests/reporter --workspace tools/distribution --workspace public-documentation --workspace tools/presentation`, under 10 minutes (`tools/distribution` dominates).
- **Run 1 (20:43–20:48 CST): not recorded.** Every test passed (41, 664, 2 and 1), but the reporter refused to record because I edited the Story hub while the run was in progress ("The working tree changed while tests were running"). This is a reporter refusal caused by the edit, not a test failure; it is not counted as a failed attempt, and no file was edited during run 2.
- **Run 2 (20:49–20:54 CST): passed and recorded.** "Recorded 708 executed tests (708 passed, 0 failed) at 9b495ade7fa9 / dirty:6a8fb9c1efd1." `tests/reporter` 41 (UT-T1: 7), `tools/distribution` 664 (GT-X1: 3), `public-documentation` 2, `tools/presentation` 1. Both new workspaces were discovered with no registration, as Testing Governance §1 requires. Duration about 5 minutes, within the estimate.
- MV-01: recorded above (1.2). MV-14: `AGENTS.md` recorded above; `PRODUCT_METHODOLOGY.md` pending the Product Owner's approval of the final text.

### CP-0 completed (2026-12-16)

**Product Owner's approval, verbatim:**

> "I explicitly approve the exact final PM-1 and PM-2 text presented in 03-implementation-log.md, slice 1.1. Apply PRODUCT_METHODOLOGY.md verbatim through the approved methodology reconciliation process. Complete MV-14 and the remaining slice 1 verification. The expected informational methodology-template differences are accepted. Record the identified Fundamental inconsistencies for correction at this Story's Reconcile. Preserve the bootstrap activation condition for PM-1."

- **Applied under `/rdd-reconcile-methodology`'s rules:** only the root `PRODUCT_METHODOLOGY.md` was edited. Its content is now exactly the approved block above, followed by one newline (checked programmatically: the file without its final newline equals the block, 4,162 bytes). No other governing document changed in this step.
- **MV-14 complete.** `AGENTS.md`: three added blocks, each byte-equal to the approved texts, no line removed. `PRODUCT_METHODOLOGY.md`: equal to the approved final text.
- **Methodology check after adoption:** exit 0, "2 differences (informational)": `AGENTS.md` and `PRODUCT_METHODOLOGY.md` against their templates. Accepted by the Product Owner as expected. The distributed methodology `2.2.0` is unchanged.
- **PM-1 is adopted but not active.** Its bootstrap condition is preserved: it activates only when `public-documentation/` holds the imported pages, the validator runs in the gates and `tools/presentation impact` exists (slice 6, logged there). **PM-2 is active** from adoption.
- **Recorded for this Story's Reconcile** (Fundamental inconsistencies created by CP-0):
  - `knowledge/fundamental/methodology/installed-methodology.md`: states that `PRODUCT_METHODOLOGY.md` holds only its heading (21 bytes).
  - `knowledge/fundamental/methodology/distributed-methodology.md` (and the "Current state" line of `installed-methodology.md`): state that the development copy's `AGENTS.md` differs from its template only in §2 and §6, and that `verify --development-copy --include-templates` reports exactly one difference. It now differs in §2, §3 and §6, and the check reports two.
- **Effect on the recorded gate:** none. No test in the gated workspaces reads the root `PRODUCT_METHODOLOGY.md` (the only occurrence is a string literal in `tools/distribution/test/matrix.test.ts`), so the 708-test run stays valid evidence.

### Stage report (FR-053, MV-13), slice 1

- **Slice 1 complete.** 1.1 to 1.5 done; typecheck, lint and the recorded gate pass; CP-0, MV-01 and MV-14 recorded. No Show-Runner applies (none configured).
- **Record readers** (Core's readers, read-only, on this hub, `v3.md`, `ISSUES.md` and `03-tasks.md`): no record issue. C7 `Name`; C1 Specify, Plan and Tasks `Completed`, Sandbox `Skipped`, Implement `In Progress`, Reconcile `Not Started`; C9 row `Not Completed`; C3 `Q-033` and `Q-034` `Open` (27 Open, 1 Resolved, 0 undetermined); C5 0 of 10 parent slices checked.
- **Methodology check:** `tools/methodology verify --development-copy --include-templates` exit 0, "2 differences (informational)" after adoption (`AGENTS.md`, `PRODUCT_METHODOLOGY.md`).
- **Unverified:** `rdd validate` does not apply to this repository (no `.rdd/manifest.json`) and was not run; its structural rules are unverified.
- **Next action:** slice 2.

## Slice 2. Byte-identical import with navigation equivalence

### 2.1 Model port and the `import` command

- `public-documentation/src/model.ts`: Landing's `model.ts` at `e0f52e4`, **verbatim** below a provenance header (source SHA-256 `5373840a…bf0c`). The whole module is ported rather than a subset: navigation equivalence (FR-007) compares trails, neighbors, indexability and overviews, which only the full derivation yields.
- `public-documentation/src/format.ts`: the format version 1 navigation types, `hierarchyOf` and `modelOf`. The package build now emits declarations.
- `tools/presentation/src/import.ts` and the `import` command: checks the list's own digest, then every listed file; refuses an existing target; transpiles `hierarchy.ts` with the repository's TypeScript and imports its data; restates it as `documentation.json`; compares the two derived models as a whole and per URL in every FR-007 attribute; runs the negative control; only then copies, writes the fixtures and verifies the copies and the evidence again.
- UT-R6: `tools/presentation/test/import.test.ts` (conversion of a fixture `hierarchy.ts`, equal models, the negative control reporting exactly the altered field, refusals).

### 2.2 The real import (MV-02, MV-03), 2026-12-16 21:00 CST

Command (the evidence path is given only here, as an argument):

```text
node tools/presentation/dist/cli.js import --evidence <evidence>/documentation --digests <Landing Story 006>/handover-documentation-sha256.txt --digest-of-list 61c3d078d1df601a8e26104c816f30e98bbe129d528ede4a45e63ee541fc8688 --into public-documentation --report <this Story>/import-report.md
```

Output: "Imported 42 files; 44 URLs derive equally; freeze start 2026-12-17T03:00:09.262Z." Exit 0. Afterwards the evidence's own `SHA256SUMS` still verifies (no line other than `OK`), and Landing's status is unchanged (its 3 own paths). Details, every digest and the negative control: [import-report.md](./import-report.md).

**Freeze start (FR-038):** 2026-12-16 21:00:09 CST (2026-12-17T03:00:09.262Z), when the post-import check passed. From then on, Documentation corrections are made only in the Toolkit. The commit that later contains the import (slice 5, CP-1) records this event.

### 2.3 Authoring guide, LICENSE and guards

- The guide's location-dependent lines and the FR-005 authority statement (MV-04): listed with reasons in the [import report](./import-report.md#authoring-guide-mv-04-fr-008-fr-005).
- `public-documentation/LICENSE`: copy of the root `LICENSE`.
- GT-D5 (workspace mode) and GT-D6: `public-documentation/test/import-guards.test.ts`. GT-D6 walks the repository (skipping dependencies, build output and `.git`) for navigation data and for any `.md` or `.svg` file whose digest is an imported one outside `public-documentation/`. Note: it reads the whole repository, which no `extraReads` declaration can express; a stray copy elsewhere is caught by `--workspace` and full runs, not by `--affected`.

### Verification

- `npm run typecheck`: passed (21 tasks). `npm run lint`: passed (13 tasks).
- **Estimate recorded before the run (PL-7):** `npm test -- --workspace public-documentation --workspace tools/presentation`, under 3 minutes.
- **Run (21:01:44–21:01:45 CST): passed and recorded.** "Recorded 15 executed tests (15 passed, 0 failed) at 9b495ade7fa9 / dirty:d1a345d75c91." `public-documentation` 6 (GT-D5 1, GT-D6 3, scaffold 2), `tools/presentation` 9 (UT-R6 8, CLI 1).
- MV-02, MV-03 and MV-04 recorded in the [import report](./import-report.md).

### Stage report (FR-053, MV-13), slice 2

- **Slice 2 complete.** 2.1 to 2.3 done; checks UT-R6, GT-D5 (workspace mode) and GT-D6 pass. No Show-Runner applies.
- **Record readers** (after the checkbox and hub updates): no record issue; C1 Implement `In Progress`; C5 2 of 10 parent slices checked; C9 and C3 unchanged (`Q-033`, `Q-034` `Open`).
- **Methodology check:** exit 0, "2 differences (informational)".
- **Unverified:** `rdd validate` does not apply and was not run.

## Slice 3. Format contract, validator and asset inventory in the gates

### 3.1 Contract, validator, schema checks

- `public-documentation/FORMAT.md`: format version 1 — files, content syntax, navigation data, S-01 to S-06, derived values, V-01 to V-37, interfaces and the deterministic order; version 1 is closed.
- Exact dependencies `unified` 11.0.5, `remark-parse` 11.0.0, `remark-gfm` 4.0.1, installed with `npm install --offline --ignore-scripts` from the local npm cache. The lockfile gained the parser packages; on 56 shared transitive packages it dropped only the `"dev": true` flag, which is correct now that a runtime dependency uses them. No version of an existing package changed.
- `src/markdown.ts`: Landing's module verbatim except one change of form: each `parsePlaceholder` problem carries its rule number (V-26 to V-32). Recorded in its header.
- `src/validate.ts`: Landing's rules and messages, with the input adapter (`{ documentation, files, media }`, read the way Landing's consumer reads `files`), `Problem` objects, schema first, and the deterministic order. Three messages that named Landing's locations (V-07, V-08, V-20) name the workspace's.
- `src/schema.ts`: S-01 to S-06 (PL-9).
- `src/globals.d.ts`: declares `structuredClone`, the one runtime global the ported code uses, because the package compiles without Node or DOM types.
- UT-D1 (`test/schema-model.test.ts`), UT-D2 (`test/validate.test.ts`: the accepting fixture, one refusing fixture per rule V-01 to V-37 each yielding exactly that rule at its file and line, a five-fault run in a fixed order, determinism, a real page copy with one fault).

### 3.2 Inventory

- `src/inventory.ts`: Landing's `placeholders.ts`, derivation unchanged, with the same input as `validate`. `src/index.ts` exports `validate`, `assetInventory`, `formatVersion`, `buildModel`, `modelOf`, `hierarchyOf` and the types.
- UT-D3 (`test/inventory.test.ts`).

### 3.3 Guards and the port cross-check

- GT-D1 (`test/real-content.test.ts`): the real content validates to `[]`; the inventory equals `test/fixtures/asset-inventory.json` (21 rows, VA-01 to VA-21); the availability guard, a port of Landing's GT-02 (SHA-256 `de224887…5474` at `e0f52e4`).
- GT-D3 (`test/module-guard.test.ts`): `src` imports only the three parser packages and relative modules, uses no `process`, `require`, `fetch` or `globalThis`, and the three dependencies are exact.
- **Port cross-check (evidence for the fixture).** Landing's own `markdown.ts`, `model.ts`, `placeholders.ts` and `validate.ts` at `e0f52e4` and the evidence `hierarchy.ts` were run in a scratch directory outside both repositories (Node's type stripping, the Toolkit's parser packages) on the evidence content: 0 errors and 21 placeholders. The Toolkit's port on the imported workspace gives `[]`, and its inventory and derived model are **equal, field for field, to Landing's**. `asset-inventory.json` is the Toolkit port's output.

### Verification

- `npm run typecheck`: passed. `npm run lint`: passed.
- **Estimate recorded before the run (PL-7):** `npm test -- --workspace public-documentation`, under 2 minutes.
- **Run (21:07:49–21:07:51 CST): passed and recorded.** "Recorded 103 executed tests (103 passed, 0 failed) at 9b495ade7fa9 / dirty:edfdf7229c90." Checks UT-D1, UT-D2, UT-D3, GT-D1, GT-D3, GT-D5 and GT-D6 are among them.
- **NFR-07:** `validate` on the real content took 281 ms (printed by GT-D1); the whole workspace run took about 2 seconds including the reporter's build step.
- Local iterations before the gate (unrecorded direct `vitest` runs, not evidence) found three test-side mistakes, each fixed before the recorded run: a wrong page name in the real-page case, a purity pattern that matched a comment, and a reading-order count of 9 instead of 8 in the fixture. None was a product failure.

### Stage report (FR-053, MV-13), slice 3

- **Slice 3 complete.** 3.1 to 3.3 done. The publication restrictions (installation; existing-project while `RB-005` is open) are now enforced by GT-D1. No Show-Runner applies.
- **Record readers:** no record issue; Implement `In Progress`; C5 3 of 10. **Methodology check:** exit 0, "2 differences (informational)". **Unverified:** `rdd validate` (not applicable, not run).

## Slice 4. Release tool: fresh, verified, recoverable releases

### 4.1 Contract, identities, manifest, version rule

- `presentation-releases/MANIFEST.md`: manifest version 1 (layout, identities and kinds, `manifest.json`, the Documentation artifact, versions, the ledger, production and recovery).
- `tools/presentation/src/identity.ts`: the identity grammar, Landing's comparator, the local namespace, and the label derivation. The label is read with **Core's own version-hub reader** on `git show <rev>:knowledge/ongoing/vN/vN.md`, with the contract set of the methodology version at that revision. Core exports its project reader but not this document reader, and this Story changes nothing under `packages/`, so the development tool loads the repository's built `packages/core/dist/records/documents.js` directly (stated in the module).
- `src/manifest.ts`: gate 2, coherence rules 2 and 4, gate 6 (documentation phase) and gate 7, restated from Landing's `consumer.ts` at `e0f52e4`, collecting every problem. Version 1 emits no field beyond Landing's approved contract; `studioBuiltFrom` is refused as reserved.
- `src/version.ts`: the FR-022 rule from content and code digests of the package files.
- UT-R1 to UT-R4: `test/rules.test.ts`.

### 4.2 Approval entries

- `src/approval.ts`: parses `### Approval PA-NNN: <type> of <release>` entries and checks them **at the tag** (`git show <tag>:<path>`): exactly one entry at the anchor; type, release, `Decided by: Toolkit Product Owner`, a valid date no later than today, a non-empty quoted decision, no duplicate. A mention, a working-tree-only entry, another release or type, and a duplicate are refused.
- UT-R7: in `test/rules.test.ts`. The test helper writes entries only inside temporary fixture repositories.

### 4.3 to 4.5 Production, recovery, local artifacts

- `src/git.ts`: the read-only allow-list (`rev-parse`, `show`, `status`, `cat-file`, `ls-files`, `ls-tree`, `diff`, `log`, `for-each-ref`, and `tag` for listing only), no network subcommand, `GIT_OPTIONAL_LOCKS=0` so that `status` cannot refresh the index.
- `src/build.ts`: the fresh compile of the workspace sources in memory with the workspace's own build options (never its `dist`); a second, independent compile of the sources extracted from the revision; the binding check (data files equal `git show`, the revision holds no other data file, both compiles equal); the fresh package's validator and availability guard run in a separate Node process; `npm pack --ignore-scripts --offline` with the independent SHA-512 compared to npm's.
- `src/produce.ts`: `produce` in the plan's seven steps (lock and `owner.json`; all pre-checks, reported together; fresh build, binding, version rule, manifest and every check rule on the staged release; `pending.json`; placement by one rename; the ledger by one rename as the commit point; cleanup). A refusal removes staging and consumes nothing. `produce-local` writes only to `--out`.
- `src/check.ts` (§1.8, also on a copied directory), `src/recover.ts` (every state of the §1.7 table, idempotent, exclusive claim, busy refusals), `src/ledger.ts` (fixed key order), `src/safety.ts` (FR-019, FR-020, NFR-04), `src/tar.ts` (a strict archive reader), `src/sources.ts` (declarations and drift, used by the public gate; the `impact` and `verify-page` commands are slice 6).
- `public-documentation/src/availability.ts`: the availability guard, moved out of the GT-D1 test into one pure module (not exported from the package entry), so that GT-D1 and the release tool use the same rules.
- CLI: `produce`, `produce-local`, `check`, `recover`, `list`.
- Tests: IT-R1, IT-R2, IT-R4, IT-R5 and IT-R8 (`test/produce.test.ts`); IT-R3 (`test/recover.test.ts`); IT-R6, IT-R7 and IT-R9 (`test/local.test.ts`); GT-R1, GT-R2 and GT-R3 (`test/guards.test.ts`). Fixture repositories are created only by `test/support/repo.ts`, under the OS temporary directory.

### Decisions taken within the approved scope

- **D-1 Illustrative home directory (NFR-04).** The imported pages show `/Users/you/projects/example` in eleven places and say "Paths such as `/Users/you/projects/example` are illustrative." The baseline must stay byte-identical. The privacy scan therefore allows exactly the home directory `/Users/you/`, refuses any other `/Users/<name>/` or `/home/<name>/` path, and also refuses by name the producing machine's own home directory and user name. GT-R1 covers both.
- **D-2 Availability guard in the package's source, not its entry.** Plan §1.7 has the release tool run "the availability guard" on the fresh output. Rather than keep two copies of its rules, the guard is `public-documentation/src/availability.ts`; the package's `exports` still expose only `.` (`validate`, `assetInventory`, `formatVersion` and the model functions).
- **D-3 `drift` before impact detection.** The ledger's `drift` lists declared sources that differ from their verified digests; it is `[]` where no `sources.json` exists, which is the case for `presentation-1` (declarations arrive in slice 6). `MANIFEST.md` states this.

### Verification

- Local iterations (unrecorded direct `vitest` runs, not evidence) found and fixed, before the recorded run: the independent compile treating extracted sources as CommonJS (it now gets the workspace's `"type": "module"` marker); the privacy scan refusing the illustrative home (D-1); GT-R2 matching its own pattern literals (it now looks for real path forms, built from parts); a duplicated block from a test-file edit; and two test-side mistakes in IT-R5.
- `npm run typecheck`: passed (21 tasks). `npm run lint`: passed (13 tasks).
- **Estimate recorded before the run (PL-7):** `npm test -- --workspace tools/presentation --workspace public-documentation`, under 5 minutes (local iterations took about 50 seconds for `tools/presentation`).
- **Gate run 1 (21:23:58–21:24:25 CST): failed, not recorded — strike 1 of 2.** `public-documentation` 104 of 104 passed. `tools/presentation`: 132 passed, 1 failed (GT-R2: it matched the comment in `src/safety.ts` that explains D-1's illustrative `/Users/you/`), and the reporter refused to record because two `it.each` cases had the same title ("the Git helper refuses git tag"). **Classification:** both test-side defects, not product failures. **Fix:** GT-R2 allows `/Users/you/` exactly as D-1 does (with a check that it still sees any other home); the `it.each` titles now include every argument. A local check found 133 tests, 0 failed, no duplicate title. (That local check wrote a Vitest JSON report into `tools/presentation/.vitest/`; I removed it.)
- **Gate run 2 (21:25:28–21:25:54 CST): passed and recorded.** "Recorded 237 executed tests (237 passed, 0 failed) at 9b495ade7fa9 / dirty:b8a7715d9dba." `tools/presentation` 133 (UT-R1 to UT-R4, UT-R6, UT-R7, IT-R1 to IT-R9, GT-R1 to GT-R3), `public-documentation` 104. The strike count for this gate ends at 1; no second failure occurred.

### Stage report (FR-053, MV-13), slice 4

- **Slice 4 complete.** 4.1 to 4.5 done; every planned check passes. GT-R3 holds on the committed, still empty releases root. No Show-Runner applies.
- **Record readers:** no record issue; Implement `In Progress`; C5 4 of 10. **Methodology check:** exit 0, "2 differences (informational)". **Unverified:** `rdd validate` (not applicable, not run).

## Slice 5. `presentation-1` produced, verified and handed over (H-1)

### 5.1 MV-06, the brief mapping and the tier-1 handoff

Recorded in [landing-handoff.md §6](./landing-handoff.md#6-final-contract-and-tier-1-evidence-implement-slice-51-mv-06-2026-12-16): ten final contract differences (rows 12 to 21), none requiring a change to Landing's gates; the brief §7 mapping with each item's tier-1 status; the freeze start. Read-only checks of the real production inputs with the built tool: `describe(b1ee83d…, v2)` gives `v2@b1ee83d6d0448f24338e78cd1d661ecf8013a57a` (the hub `knowledge/ongoing/v2/v2.md` reads `Released` there, read by Core's reader), `v2-development` is refused; the approval anchor is `approval-pa-001-internal-release-of-presentation-1`; `check` reports the committed root consistent; `list` reports no release.

### 5.2 CP-1 preparation: the Onion

- **Estimate recorded before the run (PL-7):** ring 0 `npm run typecheck`, `npm run lint`, `npm test -- --workspace public-documentation --workspace tools/presentation --workspace tools/distribution --workspace tests/reporter`; ring 2 sample `--workspace tools/methodology`, chosen because the governing documents changed. Under 10 minutes in all.
- `npm run typecheck`: passed (21 tasks). `npm run lint`: passed (13 tasks).
- **Onion run (21:27:26–21:32:59 CST): passed and recorded.** "Recorded 1228 executed tests (1228 passed, 0 failed) at 9b495ade7fa9 / dirty:72aa56298adf." `public-documentation` 104, `tools/presentation` 133, `tools/distribution` 664, `tests/reporter` 41, `tools/methodology` 286 passed and 7 skipped. The 7 are `record-contracts.test.ts`'s development-copy checks, which by design run only with an explicit methodology root (`explicitRoot === undefined`); unrelated to this Story, and their previous results are preserved.

### 5.2 ⛳ CP-1 — awaiting the Product Owner (2026-12-16)

Presented to the Product Owner: the required approval statement, the commit boundaries and the verification evidence (this log, slices 1 to 5.1, and the Onion above). Nothing is committed, tagged or produced. **No approval entry exists yet**: PA-001 is written only to record the Product Owner's own words for `presentation-1`, and becomes effective when the Product Owner commits it (CP-1) and tags that commit (CP-2).

Proposed commit boundaries:

1. **Story v3/003's work, first (the Product Owner's decision):** its Studio, test and Fundamental files, its Story files, the `Q-007` and `Q-032` changes in `ISSUES.md`, its row in `v3.md`, `tests/status/FLAKY.md` and `tests/status/TEST-STATUS-by-hand.md`.
2. **The `presentation-1` source commit (this Story):** everything else, including PA-001, the `Q-033` and `Q-034` rows and this Story's row, and `tests/status/TEST-STATUS.md`. This commit records the import, and so the freeze start; it is tagged `presentation-1` at CP-2.

After CP-2 the agent re-establishes MV-01 read-only, runs `produce` at CP-3 on the clean tagged tree, and writes this log only after the run, so that the tree is clean while the release is produced.

### Approval PA-001: internal-release of presentation-1

- **Type:** internal-release
- **Release:** presentation-1
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-16
- **Decision:** "I explicitly approve presentation-1 as the internal-only, immutable Documentation migration baseline for RDD Toolkit Landing. This approval is limited to the byte-identical imported Documentation describing Toolkit v2 at revision b1ee83d6d0448f24338e78cd1d661ecf8013a57a. The baseline is permanently ineligible for public presentation. This approval does not authorize npm publication, public repository release, product release, deployment, or any push."
- **Scope:** "This approval is limited to the byte-identical imported Documentation describing Toolkit v2 at revision b1ee83d6d0448f24338e78cd1d661ecf8013a57a."

Recorded verbatim at the Product Owner's instruction ("Record this statement verbatim as PA-001"). The statement's four paragraphs are joined with single spaces so that the decision is one quoted line; no word is changed.

### CP-1 decisions (2026-12-16)

- **D-1, D-2 and D-3 approved:** "I approve D-1, D-2 and D-3."
- **Empty drift:** "An empty drift array in presentation-1 must not be interpreted as verified absence of Documentation drift. Impact detection remains pending until slice 6." `MANIFEST.md` §5 and [landing-handoff.md](./landing-handoff.md) row 21 now say so.
- **Git authorization**, verbatim: "I explicitly authorize you to create exactly two local Git commits: 1. Commit the completed Story v3/003 work, including its corresponding Studio, tests, Fundamental and Story records, and only its respective changes in shared records. 2. Commit the presentation-1 source state, including Story v3/004 implementation, approved governance changes, PA-001, the remaining Story records, and the generated TEST-STATUS.md." With: "Do not amend previous commits, rewrite history, stash changes, or push." The tag (CP-2) and production (CP-3) are not authorized yet.
- The `presentation-1` source commit contains this log as it stands here. The two commit hashes are recorded in the next update of this log, after the commits, so that the tree stays clean for CP-2.

### CP-1 and CP-2 results (recorded at CP-3, after production, so that the tree stayed clean)

- **CP-1 (2026-12-16).** Two local commits, as the Product Owner authorized, each after verifying the exact staged contents:
  - `f3c528108ecea15966b6583c8732834ee32e2548` "Implement and reconcile Story v3/003: Markdown rendering": 20 paths. In the shared records only Story v3/003's changes (`Q-007`, `Q-032`, its `v3.md` row), put in the index without changing the working files.
  - `75879de9ab4be597d50864b82a5a69b01ae2ca44` "Implement Story v3/004 slices 1-4: public Documentation and release tool": 122 paths, including PA-001 and `TEST-STATUS.md`. Before it: every new file listed (no build output, archive or report); the 41 staged content and media files byte-identical to `import-sha256.txt`; `git diff --cached --check` clean after removing a trailing blank line from `03-tasks.md` and `research-notes.md`. After it: the tree clean, no tag, `origin/main` still `b1ee83d`; the release tool's `checkApproval` accepted PA-001 at the commit.
- **The freeze event** is recorded by `75879de`, the commit that contains the import.
- **CP-2 (2026-12-16).** The Product Owner authorized exactly `git tag presentation-1 75879de9ab4be597d50864b82a5a69b01ae2ca44`. Before: `HEAD` was that commit, the tree clean, the tag absent. After: the lightweight tag resolves to `75879de9ab4be597d50864b82a5a69b01ae2ca44`, the tree clean. No push.

### 5.2 CP-3 — production of `presentation-1`

**Authorization**, verbatim: "I explicitly authorize the production of presentation-1 using the exact command and arguments presented in your CP-2 completion report." With: "Do not commit, push, publish, deploy, modify Landing, or begin Phase B."

**MV-01 re-established before production** (2026-12-16 21:40:06 CST, read only): `HEAD` and `refs/tags/presentation-1` both `75879de9ab4be597d50864b82a5a69b01ae2ca44`; the only tag `presentation-1`; the tree clean (0 status lines); `origin/main` `b1ee83d6d0448f24338e78cd1d661ecf8013a57a` (`git ls-remote`); methodology `2.2.0`; `RB-003`, `RB-004`, `RB-005` `Open`; v3 Stories 001 `Not Completed`, 002 and 003 `Completed`, 004 `Not Completed`; Landing `e0f52e4c8646a86df7cbeab89f2922e80179ce61` with only its own 3 Story-record edits; the handover list `61c3d078…8688`; the evidence copy 43 of 43 OK and Landing's tree 43 of 43 OK; the evidence `SHA256SUMS` (`3ac27536…b24e`) with no line other than `OK`; the releases root empty and consistent. Equal to the earlier start records.

**Run** (21:40:19–21:40:21 CST), after rebuilding the tool from the committed source (only ignored build output written) and confirming the tree clean:

```text
node tools/presentation/dist/cli.js produce --release presentation-1 --kind internal --baseline --describes b1ee83d6d0448f24338e78cd1d661ecf8013a57a --label v2 --approval knowledge/ongoing/v3/stories/004-public-documentation-ownership-and-presentation-release/03-implementation-log.md#approval-pa-001-internal-release-of-presentation-1 --documentation new:1.0.0 --freeze-start 75879de9ab4be597d50864b82a5a69b01ae2ca44
```

Exit 0: "Produced presentation-1 (internal) at presentation-releases/presentation-1", with `rdd-toolkit-public-documentation-1.0.0.tgz`, integrity `sha512-dYIxp/uErg/zPlR0QzMIXXC/zkDASENta7FI2y1hAWIpMQnYMRj/Qt0+HCsWXrwLpSNeFM5vCMjS+WOy17eHyw==`. No interruption, so `recover` was not needed. Afterwards no staging directory exists, and the only changes are `presentation-releases/ledger.jsonl` (one line) and the two files of `presentation-releases/presentation-1/`. `HEAD`, the tag and the tag list are unchanged.

### 5.3 MV-05 — verification of the produced release

| Check | Result |
|---|---|
| `check` on the root, compared with `HEAD` | "check: consistent", exit 0 |
| `list` | `presentation-1  internal (migration baseline)  v2@b1ee83d…  source 75879de9ab4b  @rdd-toolkit/public-documentation@1.0.0` |
| Ledger line | `baseline: true`; `kind: internal`; `source` `75879de…`/`presentation-1`; `described` `b1ee83d…`/`v2`; `productRelease` `v2@b1ee83d6d0448f24338e78cd1d661ecf8013a57a`; methodology `2.2.0`; contracts `manifest: 1`, `documentationFormat: 1`; build TypeScript 6.0.3, Node 24.22.2, npm 11.19.1; `approvals.internal` PA-001's reference, `publicPresentation` null; `freezeStart` `75879de9ab4be597d50864b82a5a69b01ae2ca44`; `drift: []`, which by the Product Owner's decision is **not** a verified absence of drift (impact detection is pending until slice 6) |
| Three revisions | Described `b1ee83d…`; produced by `75879de…`; source `75879de…` (the baseline's producing and source revisions coincide, as FR-046 expects) |
| The source does not contain the release (FR-047) | `git ls-tree HEAD presentation-releases/presentation-1` is empty |
| Integrity | The independent SHA-512 of the tarball (158,311 bytes, SHA-256 `5eb56a98b0044956e1e0b09b89d0e46953be84c527347e35241885558bda3fc5`) equals the manifest's and the ledger's |
| Identity | `rdd-artifact.json` = `{ package, version 1.0.0, producedBy { presentation-1, 75879de… }, contracts { documentationFormat: 1 } }`, equal to the manifest entry |
| Archive | 61 entries, all regular files under `package/`: `package.json`, `rdd-artifact.json`, `documentation.json`, `LICENSE`, `dist/` (8 modules with declarations), 40 pages and the media file |
| Content equivalence (AC-008) | The 41 content and media files in the tarball equal `import-sha256.txt`; `documentation.json` and `LICENSE` equal `HEAD`'s; the model from the tarball's `documentation.json` equals `import-model.json` (44 URLs) |
| **The actual tarball installed offline and consumed** | In a temporary project outside the repository: `npm install --offline --ignore-scripts ./rdd-toolkit-public-documentation-1.0.0.tgz` added 70 packages from the local cache; the lockfile records the same integrity; importing the installed package's `.` entry, `validate` on its own data returned `[]` and `assetInventory` 21 rows (VA-01 to VA-21). The project was removed afterwards |
| Landing's consumer gates (read only) | Landing's `consumer.ts` at `e0f52e4`, run in a scratch directory on the produced manifest and identity: gate 2, gate 5 (phase `documentation`), gate 6, gate 7 (`verification`, `local`) and coherence rules 2, 4 and 5 pass; a `deployable` build is **refused** (kind `internal`), as the permanently internal baseline requires |

GT-D2, GT-D5 and GT-R3 run against the committed release after CP-4, as the tasks state.

### 5.2 ⛳ CP-4 — awaiting the Product Owner

Files for the CP-4 commit: `presentation-releases/presentation-1/manifest.json`, `presentation-releases/presentation-1/rdd-toolkit-public-documentation-1.0.0.tgz`, `presentation-releases/ledger.jsonl` (one appended line), and the record updates of this checkpoint (this log and the Story hub).

**Onion before CP-4.** Estimate recorded before the run (PL-7): ring 0 `npm run typecheck`, `npm run lint`, `npm test -- --workspace public-documentation --workspace tools/presentation --workspace tools/distribution`, under 10 minutes. Since the CP-1 Onion, only records and contract wording changed, plus the new release directory, which GT-R3 and the guards now read.
- `npm run typecheck`: passed (21 tasks). `npm run lint`: passed (13 tasks).
- **Onion run (21:41:41–21:46:51 CST): passed and recorded.** "Recorded 901 executed tests (901 passed, 0 failed) at 75879de9ab4b / dirty:724a1af3044a." `public-documentation` 104, `tools/presentation` 133 (including GT-R3 on the root that now holds the uncommitted `presentation-1`), `tools/distribution` 664 (including GT-X1).
- The CP-4 commit therefore also includes `tests/status/TEST-STATUS.md`, which this run regenerated.

### 5.2 CP-4 — the release committed

**Authorization**, verbatim: "I explicitly authorize one local Git commit containing only the six files presented in your CP-4 report". With: "Do not modify the immutable release, push, publish, deploy, modify Landing, or begin Phase B."

- Staged exactly the six files (nothing else pending); `git diff --cached --check` clean; the ledger diff one added line and no removed line; the staged tarball's SHA-512 equal to the ledger's and the manifest's.
- **Commit `9e8e00cb8bac0061734232e52d0f4dc85e646726`** "release: produce presentation-1 documentation migration baseline", parent `75879de`. After it: the committed tarball's integrity `sha512-dYIxp/uErg/zPlR0QzMIXXC/zkDASENta7FI2y1hAWIpMQnYMRj/Qt0+HCsWXrwLpSNeFM5vCMjS+WOy17eHyw==`; the tag `presentation-1` unchanged at `75879de9ab4be597d50864b82a5a69b01ae2ca44`; the only tag; the tree clean; `origin/main` still `b1ee83d`. No push.

### 5.3 After CP-4: the committed-release checks

- **Finding F-1 (fixed within scope).** Right after the commit, `check` reported one problem: "`.DS_Store`: a stray file in the releases root". A `.DS_Store` (6,148 bytes, written 21:49, after the CP-4 Onion, by the macOS file manager when the folder was displayed) appeared in `presentation-releases/`; Git ignores it (`.gitignore` line 13), and `presentation-1/` itself still holds exactly its manifest and tarball. Not created by this work, so it was left in place. The defect was in `check`, which treated ignored operating-system metadata in the root as a stray file although `tools/methodology` already ignores `.DS_Store`. `check` now tolerates `.DS_Store` **in the root only**; a release directory stays exact, because a consumer adopts it as it is. IT-R7 now proves both. The release and the ledger were not touched.
- **GT-D2 and GT-D5 switched to the release.** `public-documentation/test/release.test.ts`: GT-D2 (every content and media file of `presentation-1`'s tarball equals the import's digest; none missing or added) and GT-D5 (the model from `presentation-1`'s `documentation.json` equals `import-model.json`, 44 URLs). The workspace-mode GT-D5 is removed from `import-guards.test.ts`, since the workspace's navigation data may change from slice 7 on. `test/support/tarball.ts` reads the archive without depending on the release tool.
- **Estimate recorded before the run (PL-7):** `npm test -- --workspace public-documentation --workspace tools/presentation`, under 3 minutes.
- **Run (21:51:36–21:52:03 CST): passed and recorded.** "Recorded 239 executed tests (239 passed, 0 failed) at 9e8e00cb8bac / dirty:9bf23a29981b." `public-documentation` 106 (GT-D2 2, GT-D5 1 against `presentation-1`), `tools/presentation` 133 (GT-R3 on the committed root; IT-R7 with the root-metadata rule). Typecheck and lint passed. The status file keeps the last result of the removed workspace-mode GT-D5, because the reporter preserves results of tests it does not run; it is not re-executed.
- `check` on the real root: "consistent". The release files are unchanged since production (`manifest.json` `259fc202…d170`, tarball `5eb56a98…3fc5`).
- **MV-05 complete.**

### 5.4 ⛳ CP-5 — H-1 prepared, awaiting the Product Owner

The handover package is [landing-handoff.md §7](./landing-handoff.md#7-h-1-handover-presentation-1-prepared-2026-12-16-handed-over-by-the-toolkit-product-owner-at-cp-5): the absolute release directory path, both files with digests, the release facts, and every tier-1 item with its evidence. Uncommitted after CP-4: this log, `landing-handoff.md`, the Story hub and `03-tasks.md`, the F-1 fix (`tools/presentation/src/check.ts`, `test/local.test.ts`), the GT-D2 and GT-D5 switch (`public-documentation/test/release.test.ts`, `test/support/tarball.ts`, `test/import-guards.test.ts`) and `tests/status/TEST-STATUS.md`. None touches the release or the ledger. Phase B has not begun.

### 5.4 CP-5 — H-1 handed over (2026-12-16)

The Product Owner, verbatim: "I accept the CP-4 results and the verified committed presentation-1 release. I approve the F-1 correction concerning .DS_Store in the releases root. Individual release directories must remain strictly validated. H-1 has been handed over to Landing Story 006. Complete CP-5 and close slice 5. I authorize Phase B to begin." The Toolkit wrote nothing into Landing; the handover was the Product Owner's act.

### Stage report (FR-053, MV-13), slice 5

- **Slice 5 complete.** 5.1 to 5.4 done: MV-06 and the brief mapping; CP-1 to CP-4 with PA-001; MV-05 including the actual tarball installed offline and consumed; GT-D2, GT-D5 and GT-R3 on the committed release; CP-5 (H-1). `RB-003`, `RB-004` and `RB-005` unchanged. No push. No Show-Runner applies.
- **Record readers:** run after the hub update below. **Methodology check:** exit 0, 2 informational differences. **Unverified:** `rdd validate` (not applicable).

## Slice 6. Impact detection active and PM-1 activated (H-2)

Phase B authorized by the Product Owner at CP-5: "Proceed autonomously through slice 6 and the preparation of slice 7 according to the approved tasks. Activate PM-1 when its bootstrap conditions are satisfied. Prepare the H-2 impact-detection evidence for Landing. Stop at CP-W".

### 6.1 `impact` and `verify-page`

`tools/presentation/src/impact.ts` and the CLI: `impact [--json]` (read-only; exit 0 no drift, 1 drift, 2 invalid declarations) and `verify-page <page> --record <path#anchor>` (exactly one page; refuses without a resolvable record, for an unknown page, for anything selecting several pages, and while a declared source of that page has uncommitted changes, so that a recorded verification always names a committed revision). UT-R5: `tools/presentation/test/impact.test.ts`.

### 6.2 `sources.json` for all 40 pages

Derived mechanically from Landing Story v1/004's per-page content evidence (read once, never written), with digests at the basis `b1ee83d`: 40 pages, 367 page-source pairs, 71 distinct files; the method, inputs with their digests, and five adjustments with reasons are in [sources-derivation.md](./sources-derivation.md). GT-D4: `public-documentation/test/declarations.test.ts`.

### 6.3 Extra reads and coverage

`public-documentation`'s `rddTest.extraReads` now covers every declared source (exact paths, or directory prefixes where several sources share a directory), `presentation-releases/`, and `tests/reporter/src/`, which its affected-selection test imports. GT-D8 and the slice 6.3 fixture check (an affected run selects `public-documentation` when a declared `apps/` or `packages/` source changes, and not for an unrelated change) are in `declarations.test.ts`. `tests/README.md` updated.

### 6.4 The first real `impact` run (2026-12-16, about 22:00 CST)

`node tools/presentation/dist/cli.js impact`: exit 1, **27 of 40 pages** with changed sources since `b1ee83d`, none missing; the full list is in [currency-assessment.md](./currency-assessment.md) §2. It includes `reference/platforms` and `reference/agent-integrations` (AC-015). `sources.json` was not written by the run.

### Verification

- **Estimate recorded before the run (PL-7):** `npm test -- --workspace public-documentation --workspace tools/presentation --workspace tests/reporter`, under 5 minutes.
- `npm run typecheck`: passed (21 tasks). `npm run lint`: passed (13 tasks).
- **Run (22:01:55–22:02:35 CST): passed and recorded.** "Recorded 302 executed tests (302 passed, 0 failed) at 9e8e00cb8bac / dirty:49618d166c18." `public-documentation` 113 (GT-D4, GT-D8 and the affected-selection check among them), `tools/presentation` 148 (UT-R5 15), `tests/reporter` 41 (UT-T1).
- Local iterations (unrecorded): three `any` types rejected by lint and three unchecked indexed accesses rejected by typecheck in the new UT-R5 test, fixed before the recorded run.

### PM-1 activation (bootstrap rule), 2026-12-16 22:03 CST

PM-1's activation condition holds from slice 6 on, each part with its evidence:

| Condition | Evidence |
|---|---|
| `public-documentation/` holds the imported pages | 40 pages, byte-identical to the handover (slice 2; GT-D2, GT-D6) |
| The Documentation validator runs in the test gates | GT-D1 in `public-documentation`'s recorded runs (slices 3 to 6) |
| The impact check `tools/presentation impact` exists | Slice 6.1; first real run in 6.4 |

**PM-1 is active.** Under the RDD Core's recheck rule, this Story applies it from its next resumption, which is slice 7: the currency update makes the page changes `impact` found, runs the validator at the parent-slice gate, and refreshes digests only through `verify-page` with a cited record. Reconcile runs `impact` again after its Fundamental changes (plan §1.10). PM-2 has been active since CP-0.

### H-2 prepared

The impact-detection evidence for Landing is in [landing-handoff.md §8](./landing-handoff.md#8-h-2-impact-detection-2026-12-16).

### Stage report (FR-053, MV-13), slice 6

- **Slice 6 complete.** 6.1 to 6.4 done; UT-R5, GT-D4, GT-D8 and UT-T1 pass; PM-1 activated; H-2 prepared. No Show-Runner applies.
- **Record readers and methodology check:** run after the hub update (below). **Unverified:** `rdd validate` (not applicable).
- **Record readers** (after the hub update): no record issue; Implement `In Progress`; C5 6 of 10. **Methodology check:** exit 0, 2 informational differences.

## Slice 7. First Documentation currency update

**Precondition:** Story v3/003 is committed (`f3c5281`), as the Product Owner decided at CP-1.

### 7.1 The assessment (MV-07)

[currency-assessment.md](./currency-assessment.md): from `b1ee83d` to the proposed described revision `f3c5281` (no declared source differs from there to `HEAD`). `impact` (27 pages), a review of the three commits that change declared sources (16 files; facts F-1 to F-7, none in a verified package), a search of all 40 pages, and Landing Story v1/004's 83 release-dependent statements against their triggers (two triggers fired, 17 statements). Separate assessments for the OpenAI Codex integration (A-1) and adding an integration to an initialized project (A-2): **In development** proposed for both. Per page: 15 statements to change (all wording for CP-W), the fired release-dependent statements that stay accurate with reasons, and the other impact pages unaffected with reasons.

**Finding:** the Glossary restates agent facts but declares only `visual-world.md`, so `impact` missed it; the release-dependency check found it. Its declaration is corrected when it is verified after CP-W.

### 7.2 ⛳ CP-W — awaiting the Product Owner

The proposed wording is [currency-assessment.md §6](./currency-assessment.md#6-the-wording-proposed-for-cp-w): W-0 (the development-versus-released rule), W-1 (the definition of *In development*), W-2 (the Platforms introduction), W-3 (Codex statements), W-4 (adding an integration). No page has been changed.

### 7.2 CP-W decided and applied (2026-12-16)

**The Product Owner's decision** is quoted in [currency-assessment.md §7](./currency-assessment.md#7-cp-w-decision-and-application): W-0, W-2, W-3 and W-4 approved; W-1 approved with a revised definition; the described revision `f3c528108ecea15966b6583c8732834ee32e2548` and the label `v3-development` approved; "Do not describe development-state capabilities as available released functionality or provide runnable usage instructions for them."

- **Applied:** 23 replacements in 10 pages, exactly the approved texts (W-1 verbatim; W-2 phrased to match it). A new section `reference/platforms#in-development` holds both capabilities; the `#not-available` section and its identifier stay. No other content changed. Validator and availability guard pass locally.
- **Terms.** The approved W-3 and W-4 texts say "the verified package", which the Platforms introduction defines ("the Toolkit's last verified development package"); the approved W-1 and W-2 say "a released package". Both were kept as approved.

### 7.3 Declarations, per-page verification, permanence

- **Glossary declarations corrected** (the Product Owner: "Correct the missing Glossary source declarations"): `reference/glossary` gained `knowledge/fundamental/product/agent-integrations.md` and `project-initialization.md`, first with their digests at `b1ee83d`, so that `impact` showed the drift (28 pages), then verified with the page.
- **Per-page verification:** 28 `verify-page` commands, one page each, citing [currency-assessment.md §8.1](./currency-assessment.md#81-pages-verified-2026-12-16), which states each page's outcome. The other 12 pages keep their import verification. `impact` afterwards: "no drift; every declared source equals its verified digest" (exit 0).
- **Dependency-coverage limitation and the semantic review that found it:** recorded in [currency-assessment.md §8.2](./currency-assessment.md#82-dependency-coverage-limitation-recorded-at-the-product-owners-request): `impact` is necessary but not sufficient; every currency assessment also searches the pages and checks the release-dependent statements.
- **GT-D7** (`public-documentation/test/release.test.ts`): every one of `presentation-1`'s 44 URLs and 357 section identifiers is present in the current content unless `approved-removals.json` lists it with a decision; that file is new and empty. A negative case removes one section and one URL and expects both reported.
- **GT-D6 adapted:** its third check compared the workspace's content with the import digests, true only until this first update. It now checks that the content and media files are the imported ones by path; their imported bytes stay pinned by GT-D2 in `presentation-1`.

### Verification

- **Estimate recorded before the run (PL-7):** `npm test -- --workspace public-documentation --workspace tools/presentation`, under 3 minutes.
- `npm run typecheck`: passed (21 tasks). `npm run lint`: passed (13 tasks).
- **Run (22:15:29–22:16:21 CST): passed and recorded.** "Recorded 264 executed tests (264 passed, 0 failed) at 9e8e00cb8bac / dirty:ae531421ffe0." `public-documentation` 116 (GT-D1 on the updated content, GT-D4, GT-D7, GT-D8), `tools/presentation` 148 (IT-R9 builds and consumes the updated real package offline).
- After it: `impact` "no drift" (exit 0); `check` "consistent".
- **MV-07 recorded** ([currency-assessment.md](./currency-assessment.md), complete).

### Stage report (FR-053, MV-13), slice 7

- **Slice 7 complete.** 7.1 to 7.3 done; PM-1 applied (page updates, the validator at the gate, digests refreshed only by `verify-page` with a cited record). Publication restrictions (GT-D1) and Release Blockers unchanged; no URL or section identifier removed. No Show-Runner applies.
- **Record readers:** no record issue; C5 7 of 10. **Unverified:** `rdd validate` (not applicable).

## Slice 8. `presentation-2` and the public-presentation approval request (H-3)

### 8.1 CP-1 preparation for `presentation-2`

- Read-only dry check with the built tool: `describe(f3c528108ecea15966b6583c8732834ee32e2548, v3-development)` gives `v3-development@f3c528108ecea15966b6583c8732834ee32e2548` (the v3 hub reads `In Development` there, read by Core's reader).
- **Onion estimate recorded before the run (PL-7):** ring 0 `npm run typecheck`, `npm run lint`, `npm test -- --workspace public-documentation --workspace tools/presentation --workspace tools/distribution --workspace tests/reporter`. Under 10 minutes.
- `npm run typecheck`: passed (21 tasks). `npm run lint`: passed (13 tasks).
- **Onion run (22:16:46–22:22:17 CST): passed and recorded.** "Recorded 969 executed tests (969 passed, 0 failed) at 9e8e00cb8bac / dirty:33385ff99a0b." `public-documentation` 116, `tools/presentation` 148, `tools/distribution` 664 (GT-X1), `tests/reporter` 41.

### 8.1 ⛳ CP-1 for `presentation-2` — awaiting the Product Owner

No approval entry exists yet: PA-002 is written only to record the Product Owner's own words for `presentation-2`. The proposed source commit contains every uncommitted path (30, including the regenerated `tests/status/TEST-STATUS.md`): the F-1 fix, the GT-D2, GT-D5 and GT-D7 guards, slice 6 (impact detection and declarations), slice 7 (the ten updated pages, the assessment, the verification record), the records, and PA-002 once stated. It contains no release and no ledger line. After CP-2, the proposed CP-3 command is `produce --release presentation-2 --kind internal --describes f3c528108ecea15966b6583c8732834ee32e2548 --label v3-development --approval <this log>#approval-pa-002-internal-release-of-presentation-2 --documentation new:1.1.0`.

### CP-1 for `presentation-2` (2026-12-16)

The Product Owner accepted slice 7, the currency assessment, the per-page verification, the permanence guards and the Onion, and authorized "one local source commit containing the 30 reported uncommitted paths and the necessary approval and coordination records described above."

**Terminology.** The Product Owner asked that the distinction between a verified development package and a released package be unambiguous, without a mechanical replacement or reopening the approved wording. One clarifying change in the Platforms introduction, re-verified and recorded: [currency-assessment.md §8.3](./currency-assessment.md#83-terminology-clarification-at-cp-1-of-presentation-2-2026-12-16).

### Approval PA-002: internal-release of presentation-2

- **Type:** internal-release
- **Release:** presentation-2
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-16
- **Decision:** "I approve the production of presentation-2 as an immutable internal presentation release containing Documentation version 1.1.0, describing v3-development at revision f3c528108ecea15966b6583c8732834ee32e2548. This approval authorizes internal integration, verification, and explicitly authorized access-controlled Product Owner review only. It does not authorize public presentation, public deployment, npm publication, public repository access, or a Toolkit product release."
- **Scope:** "This approval authorizes internal integration, verification, and explicitly authorized access-controlled Product Owner review only."

Recorded verbatim at the Product Owner's instruction ("Record this approval verbatim as PA-002"); the statement's three paragraphs are joined with single spaces so that the decision is one quoted line; no word is changed.

### Decision PD-001: protected Product Owner review of presentation-1 (clarifies PA-001)

- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-16
- **Decision:** "As the Toolkit Product Owner, I explicitly confirm that PA-001 permits private Product Owner review of presentation-1 on internet-reachable infrastructure protected by an effective Password Wall. The intended initial target is rddtoolkit.clutchbook.org. This is an additional access-controlled review authorization, not public presentation. presentation-1 remains permanently internal, immutable, and ineligible for public presentation. No artifact produced by presentation-1 may enter a public-presentation release."
- **Ownership:** "Landing Story 007 owns the protected deployment implementation and verification. This decision does not authorize an actual deployment."

Recorded separately, as the Product Owner directed: PA-001, `presentation-1`'s manifest, its ledger line, its release directory and its tag `presentation-1` are not changed. This is a decision record, not an approval entry: the release tool's approval check reads only `### Approval PA-NNN` entries, and a public-presentation release still cannot include a `presentation-1` artifact (the tool refuses it, IT-R5). The coordination note for Landing is [landing-handoff.md §9](./landing-handoff.md#9-coordination-access-controlled-review-2026-12-16).

**Re-verification after the clarification.** Estimate recorded before the run (PL-7): `npm test -- --workspace public-documentation --workspace tools/presentation`, under 3 minutes, because `reference/platforms` changed after the Onion.
- **Run (22:27:07–22:27:36 CST): passed and recorded.** "Recorded 264 executed tests (264 passed, 0 failed) at 9e8e00cb8bac / dirty:db641a720d34." `public-documentation` 116 (GT-D1, GT-D7 on the clarified page), `tools/presentation` 148. `impact`: no drift.
- The commit hash of this CP-1 is recorded in the next update of this log, after the commit, so that the tree stays clean for CP-2.

### CP-1 and CP-2 results for `presentation-2` (recorded at CP-3, after production, so that the tree stayed clean)

- **CP-1.** Commit **`69ac0d9f302a6817a932e5f6ff05e653fbb7d69e`** "feat: implement documentation impact detection and currency update for presentation-2", parent `9e8e00c`: exactly the 30 authorized paths (9 added, 21 modified), staged by name; nothing under `presentation-releases/`, no build output or archive; `git diff --cached --check` clean. After it: the tree clean; the release tool's `checkApproval` accepted PA-002 at the commit and PA-001 at the tag `presentation-1`; `presentation-1` unchanged since `9e8e00c`; `check` consistent; `origin/main` still `b1ee83d`.
- **CP-2.** The Product Owner authorized exactly the tag `presentation-2` on `69ac0d9`. Before: `HEAD` that commit; the tree clean; the tag absent; PA-002 valid at `69ac0d9`; `presentation-1`'s files, tag (`75879de`) and single ledger line unchanged. After: the lightweight tag resolves to `69ac0d9f302a6817a932e5f6ff05e653fbb7d69e`; `presentation-1` at `75879de`; the tree clean. No push.

### 8.1 CP-3 — production of `presentation-2`

**Authorization**, verbatim: "I explicitly authorize the production of presentation-2 using the exact command and arguments presented in your CP-2 completion report." With: "Do not commit, push, publish, deploy, modify Landing, or begin public-presentation release production."

**MV-01 re-established** (2026-12-16 22:33:14 CST, read only): `HEAD` and `refs/tags/presentation-2` `69ac0d9…`, `presentation-1` at `75879de…`, the tree clean; `origin/main` `b1ee83d…`; methodology `2.2.0`; `RB-003`, `RB-004`, `RB-005` `Open`; v3 Stories unchanged; Landing `e0f52e4c8646a86df7cbeab89f2922e80179ce61`, its working tree now with 90 changed paths of Landing's own ongoing work (this Story only reads Landing); the handover list `61c3d078…8688`; the evidence copy 43 of 43 OK and `SHA256SUMS` all OK; `check` consistent; `impact` no drift.

**Run** (22:33:22–22:33:28 CST):

```text
node tools/presentation/dist/cli.js produce --release presentation-2 --kind internal --describes f3c528108ecea15966b6583c8732834ee32e2548 --label v3-development --approval knowledge/ongoing/v3/stories/004-public-documentation-ownership-and-presentation-release/03-implementation-log.md#approval-pa-002-internal-release-of-presentation-2 --documentation new:1.1.0
```

Exit 0: `rdd-toolkit-public-documentation-1.1.0.tgz`, integrity `sha512-8oOHTKQ1rfvjMnyFqmh8ACQSKfGLJHXBSOKT9v3T4V7Ig8YNyzvzn6rRxD54Rvlxnrhh76TYNR23lPqsparCfQ==`, `productRelease` `v3-development@f3c528108ecea15966b6583c8732834ee32e2548`, source `69ac0d9…`. No interruption; `recover` not needed. Afterwards no staging directory; the only changes are `presentation-releases/presentation-2/` (two files) and one appended ledger line; `HEAD` and both tags unchanged.

### 8.1 MV-08 — verification of `presentation-2`

| Check | Result |
|---|---|
| `check` (root, compared with `HEAD`) | consistent |
| `list` | `presentation-1` (baseline, `v2@b1ee83d…`, 1.0.0) and `presentation-2` (`internal`, `v3-development@f3c5281…`, 1.1.0) |
| Ledger line | `baseline: false`; source `69ac0d9…`/`presentation-2`; described `f3c5281…`/`v3-development`; PA-002's reference; `publicPresentation` null; `freezeStart` null; build TypeScript 6.0.3, Node 24.22.2, npm 11.19.1; `drift: []` |
| `drift: []` | Here the declarations exist, and every declared source equals its verified digest at the source revision. **This is not proof of complete semantic accuracy**: `impact` sees only declared sources (currency assessment §8.2); accuracy rests on the per-page verification of §8.1 and the semantic review of the assessment |
| Three revisions | described `f3c5281…`, produced by `69ac0d9…`, source `69ac0d9…` |
| Integrity and provenance | independent SHA-512 of the tarball (158,888 bytes, SHA-256 `63af959aa7d60568ecf17bef47164f748ec64f816fc36776c9435f4baeca515e`) equals the manifest's and the ledger's; `rdd-artifact.json` (`1.1.0`, produced by `presentation-2` at `69ac0d9…`) equals its entry; the version rule accepted `1.1.0` for the content change since `1.0.0` |
| Content equivalence with the verified sources | all 43 data files (40 pages, the media file, `documentation.json`, `LICENSE`) equal `git show 69ac0d9:public-documentation/<path>`, none missing; the pages are those verified in [currency-assessment.md §8](./currency-assessment.md#8-verification-record), and `impact` at the source revision reports no drift |
| Against `presentation-1` | exactly the 10 pages updated in slice 7 differ; every other page and the media are byte-identical |
| URL and section permanence | 44 URLs kept; all 357 section identifiers of `presentation-1` kept; one added, `/docs/reference/platforms/#in-development` |
| **The actual tarball installed offline and consumed** | in a temporary project outside the repository: `npm install --offline --ignore-scripts` added 70 packages from the cache; the lockfile records the same integrity; the installed `1.1.0` package's `validate` returned `[]` and `assetInventory` 21 rows (VA-01 to VA-21); the project was removed |
| Landing's consumer gates (read only, scratch) | gates 2, 5, 6, 7 (`verification`, `local`) and coherence rules 2, 4, 5 pass; a `deployable` build is refused (kind `internal`), as PA-002's scope requires |
| **`presentation-1` preserved** | `manifest.json` `259fc202…` and its tarball `5eb56a98…` unchanged; the ledger begins with its previous bytes (the `presentation-1` line unchanged; 2 lines); its tag at `75879de…` |
| Impact-detection and currency evidence | [currency-assessment.md](./currency-assessment.md) (MV-07) and its §8 verification record, committed in the source revision |

**Onion before CP-4.** Estimate recorded before the run (PL-7): ring 0 `npm run typecheck`, `npm run lint`, `npm test -- --workspace public-documentation --workspace tools/presentation --workspace tools/distribution --workspace tests/reporter`, under 10 minutes.
- `npm run typecheck`: passed (21 tasks). `npm run lint`: passed (13 tasks).
- **Onion run (22:34:33–22:40:19 CST): passed and recorded.** "Recorded 969 executed tests (969 passed, 0 failed) at 69ac0d9f302a / dirty:e647ab13cc05." `public-documentation` 116 (GT-D2, GT-D5, GT-D7 against `presentation-1`), `tools/presentation` 148 (GT-R3 on the root that now holds the uncommitted `presentation-2`), `tools/distribution` 664 (GT-X1), `tests/reporter` 41.

### 8.1 ⛳ CP-4 for `presentation-2` — awaiting the Product Owner

Files for the CP-4 commit: `presentation-releases/presentation-2/manifest.json`, `presentation-releases/presentation-2/rdd-toolkit-public-documentation-1.1.0.tgz`, `presentation-releases/ledger.jsonl` (one appended line), `tests/status/TEST-STATUS.md` (regenerated by the Onion), and this log and the Story hub with the checkpoint evidence.

### 8.1 CP-4 — `presentation-2` committed

**Authorization**, verbatim: "I explicitly authorize one local Git commit containing only the six files presented in your CP-4 report". With: "No public-presentation approval, new release production, additional Git commit, push, publication, deployment, or Landing modification is authorized."

- Staged exactly the six files (nothing else pending); `git diff --cached --check` clean; the staged tarball's SHA-512 equal to the manifest's and the ledger's; the ledger append-only (it begins with the committed bytes and adds one line); no `presentation-1` path staged.
- **Commit `7e689b0004282915d64aca83e0df2a77b1c62670`** "release: produce presentation-2 documentation currency update", parent `69ac0d9`. After it: the committed tarball's integrity unchanged; `presentation-1` at `75879de…` and `presentation-2` at `69ac0d9…`; `presentation-1`'s files unchanged since `9e8e00c` and its ledger line byte-identical; `check` consistent; the tree clean; `origin/main` still `b1ee83d`. No push.
- **MV-08 complete.**

### 8.2 Pre-publication source verification and the approval request (MV-09)

- **Pre-publication source verification** (2026-12-16 22:44 CST, read only: `git ls-remote origin 'refs/heads/*' 'refs/tags/*'`): the remote's `main` is `b1ee83d`, with no tags; local `HEAD` is 9 commits ahead, none pushed; the described revision `f3c5281` is **not** on the remote. The 16 cited sources that differ between the remote and the described revision are exactly those the currency assessment reviewed; none differs between the described revision and `HEAD`.
- **Finding PP-1.** The two In-development statements rest on committed, reconciled evidence that exists only locally. They are accurate as worded, so **`presentation-2` needs no change, and none was made**; whether to show the content publicly before the source state is published is a point for the Product Owner's CP-6 decision. No push is proposed or made.
- **[approval-request.md](./approval-request.md)** with every element of FR-050: the release and its described revision; the currency assessment and its limitation; the pre-publication verification with PP-1 and the three product states kept apart (released and verified, remotely available, local development); the editorial status (selective acceptance only; no comprehensive review; VoiceOver not verified; placeholders; `Q-033`, `Q-034` open); the restrictions and the open `RB-003`, `RB-004`, `RB-005`; and that an approval is not npm publication, public repository authorization or a product release.
- **H-3 prepared:** [landing-handoff.md §10](./landing-handoff.md#10-h-3-handover-presentation-2-prepared-2026-12-16-handed-over-by-the-toolkit-product-owner-at-cp-5).
- **MV-09:** the request is complete; the CP-6 outcome is recorded in slice 9.

### 8.2 ⛳ CP-5 (H-3) — awaiting the Product Owner

The Product Owner hands `presentation-2` to Landing as files, and receives the approval request. Uncommitted after CP-4: `approval-request.md`, `landing-handoff.md`, this log, the Story hub and `03-tasks.md`.

### 8.2 CP-5 (H-3) — delivered and received; Landing adoption pending (2026-12-16)

The Product Owner, verbatim: "I acknowledge receipt of the H-3 release directory and its supporting evidence. Landing adoption is deliberately deferred. Landing will retain presentation-1 for its current integration and protected deployment preparation." Recorded as: **H-3 delivered to and received by the Product Owner, Landing adoption pending**. Landing has not installed or independently verified `presentation-2` ([landing-handoff.md §10.4](./landing-handoff.md#104-status-cp-5-2026-12-16)).

- **PP-1 acknowledged.** "Do not alter presentation-2 or push the Toolkit repository to resolve PP-1." Neither was done.
- **Four states kept apart** in [approval-request.md §3.2](./approval-request.md#32-what-this-means-four-states-kept-apart), as directed: verified released functionality (none: nothing is published), verified development-package functionality ("the verified package"), local committed development-state functionality (`f3c5281`), and remotely available source (`b1ee83d`).
- Editorial limitations, deferred visuals, open Issues, Release Blockers and publication restrictions are preserved in the request (§4, §5).
- **Committed-release checks (slice 8 Verify).** Estimate recorded before the run (PL-7): `npm test -- --workspace public-documentation --workspace tools/presentation`, under 3 minutes.
- **Run (22:49:23–22:49:52 CST): passed and recorded.** "Recorded 264 executed tests (264 passed, 0 failed) at 7e689b000428 / dirty:6dd7b158ec59." GT-R3 on the committed root with both releases; GT-D2, GT-D5 and GT-D7 against the committed `presentation-1`. (The working tree differs from the commit only in this Story's records and `approval-request.md`.)

### Stage report (FR-053, MV-13), slice 8

- **Slice 8 complete.** 8.1: CP-1 to CP-4 for `presentation-2` with PA-002, MV-01 re-established, MV-08. 8.2: the pre-publication source verification (PP-1), `approval-request.md` with every FR-050 element (MV-09), and CP-5 (H-3 delivered to and received by the Product Owner; Landing adoption pending). Verify: the Onion before CP-1 and before CP-4 (969 of 969 each); GT-R3, GT-D2 and GT-D7 on the committed releases (above). `RB-003`, `RB-004`, `RB-005` unchanged; no `public-presentation` release produced. No Show-Runner applies.
- **Record readers and methodology check:** after the hub update (below). **Unverified:** `rdd validate` (not applicable).

## Slice 9. Public-presentation decision (conditional, H-4)

### 9.1 ⛳ CP-6 — awaiting the Product Owner's separate decision

The formal request is [approval-request.md](./approval-request.md). Its outcome is recorded here and in the request's §7: approved (then recorded verbatim as a `public-presentation` approval entry, followed by CP-1 to CP-5 for `presentation-3`), refused, or not decided.
- **Record readers:** no record issue; Implement `Awaiting Approval`; C5 8 of 10. **Methodology check:** exit 0, 2 informational differences.

### 9.1 CP-6 — the Product Owner's public-presentation decision (2026-12-16)

The Product Owner accepted slice 8, the H-3 handover and the approval request, and decided as recorded verbatim in PA-003 below.

### Approval PA-003: public-presentation of presentation-3

- **Type:** public-presentation
- **Release:** presentation-3
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-16
- **Decision:** "I approve Documentation version 1.1.0, produced by presentation-2 and describing v3-development at revision f3c528108ecea15966b6583c8732834ee32e2548, for public presentation. I authorize its exact immutable artifact to be carried forward byte for byte into presentation-3, of kind public-presentation. This approval applies exclusively to the identified Documentation artifact and authorizes its eligibility for presentation on the public website. It does not authorize an actual public website launch, deployment, npm publication, public repository access, or a Toolkit product release."
- **Scope:** "This approval applies exclusively to the identified Documentation artifact and authorizes its eligibility for presentation on the public website."

Recorded verbatim. At CP-1 of `presentation-3` the Product Owner directed: "Replace the previous PA-003 approval entry with the following explicit decision"; the Decision above is that restatement, its four sentences joined into one quoted line, no character changed.

**Discrepancy D-CP6 (resolved at CP-1 of `presentation-3`, 2026-12-16).** *Audit record.* The decision as first stated at CP-6 named the revision `f3c528108ecea15966b6583c8732834ee2e2548`: 39 characters, no commit, lacking the `3` at position 34 of `f3c528108ecea15966b6583c8732834ee32e2548`. The entry was recorded verbatim, flagged, and neither committed nor used. The Product Owner: "I acknowledge D-CP6. The incorrect revision in my previous approval was a typographical error. The release process correctly stopped rather than inferring authorization." and restated the decision with the correct revision, which replaced the entry before any commit. Otherwise the restated decision is identical to the first statement. "All previously accepted limitations, restrictions, immutability requirements, and the Reconcile boundary remain in force."

**Recorded with the decision:**

- **PP-1 accepted:** "I acknowledge PP-1 and accept that the explicitly marked In-development statements are supported by committed local development-state evidence that is not yet remotely available."
- **Before a public launch:** "Before actual public launch, the applicable currency, editorial, availability-wording, accessibility, and publication checks must be assessed separately."
- **Immutability:** `presentation-3` carries forward the exact `1.1.0` artifact of `presentation-2` — version, tarball bytes, SHA-512 integrity, original `producedBy` identity and producing revision, content and media — without rebuilding it. No artifact of `presentation-1` may enter it or any later public-presentation release. `presentation-1` and `presentation-2` stay unchanged.
- **Reconcile boundary:** "If the final Reconcile currency assessment requires any Documentation content change, produce a new artifact through the applicable release process and obtain a new public-presentation approval."
- **The internal-release approval of `presentation-3`.** The release tool requires, for every non-local release, an `internal-release` entry for that release as well (plan §1.9), and an agent never derives one from another statement. It is requested from the Product Owner at CP-1.

### 9.2 CP-1 preparation for `presentation-3`

- **Public-gate inputs, re-checked read only** (2026-12-16 22:56 CST; [approval-request.md §3.3](./approval-request.md#33-re-check-before-presentation-3-2026-12-16-2256-cst)): the remote unchanged (`b1ee83d`, no tags); no drift; no declared source differs between `f3c5281` and `HEAD`; the label `v3-development@f3c5281…` holds; the carried `1.1.0` artifact matches its ledger integrity, keeps `producedBy` `presentation-2` at `69ac0d9`, and is not from the baseline.
- **Onion estimate recorded before the run (PL-7):** ring 0 `npm run typecheck`, `npm run lint`, `npm test -- --workspace public-documentation --workspace tools/presentation --workspace tools/distribution --workspace tests/reporter`, under 10 minutes.
- `npm run typecheck`: passed (21 tasks). `npm run lint`: passed (13 tasks).
- **Onion run (22:57:16–23:02:39 CST): passed and recorded.** "Recorded 969 executed tests (969 passed, 0 failed) at 7e689b000428 / dirty:46eb1b070b79." `public-documentation` 116, `tools/presentation` 148 (IT-R5, the public gate, among them), `tools/distribution` 664, `tests/reporter` 41.

### 9.2 ⛳ CP-1 for `presentation-3` — awaiting the Product Owner

Needed from the Product Owner: (1) D-CP6 resolved (the decision restated with `f3c528108ecea15966b6583c8732834ee32e2548`, or that revision explicitly confirmed); (2) the internal-release approval of `presentation-3`, in the Product Owner's own words, to be recorded as PA-004; (3) authorization of the source commit. The proposed scope and the CP-3 command are in the CP-1 report.

### CP-1 for `presentation-3` (2026-12-16)

The Product Owner resolved D-CP6 (above), stated the internal-release approval, and authorized "one local source commit containing only the six proposed paths".

### Approval PA-004: internal-release of presentation-3

- **Type:** internal-release
- **Release:** presentation-3
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-16
- **Decision:** "I explicitly approve the creation of presentation-3 through the non-local presentation release process, of kind public-presentation, carrying forward the exact Documentation 1.1.0 artifact produced by presentation-2. The described product is v3-development at revision f3c528108ecea15966b6583c8732834ee32e2548. This is the required internal-release approval for presentation-3, supplementary to PA-003. It does not change the release kind or authorize actual publication or deployment."
- **Scope:** "This is the required internal-release approval for presentation-3, supplementary to PA-003. It does not change the release kind or authorize actual publication or deployment."

Recorded verbatim at the Product Owner's instruction ("Record this decision verbatim as PA-004"); the three paragraphs are joined into one quoted line; no character is changed.

**Before the commit** (verification re-established after correcting the records): both entries checked by the release tool's own `checkApproval` against the staged file (below); the public-gate inputs and `presentation-1`/`presentation-2` re-checked. The Onion of 9.2 stays applicable: since it ran, only this log, the approval request and the hub changed (records the tests do not read). The commit hash is recorded in the next update of this log, after the commit, so that the tree stays clean for CP-2.

### CP-1 and CP-2 results for `presentation-3` (recorded at CP-3, after production, so that the tree stayed clean)

- **CP-1.** Commit **`b714fd63d5a98f63dcf3ec8d6e22ec5d6ad966b2`** "docs: record public-presentation approval and presentation-3 source state", parent `7e689b0`: exactly the six authorized paths; nothing under `presentation-releases/`; `git diff --cached --check` clean. Before it, with the log staged, the release tool's `checkApproval` accepted PA-003 (public-presentation) and PA-004 (internal-release), each naming the exact described revision; after it, all four entries (PA-001 to PA-004) were accepted at `HEAD`; the tree clean; `presentation-1` and `presentation-2` unchanged since `7e689b0`.
- **CP-2.** The Product Owner authorized exactly the tag `presentation-3` on `b714fd6`. Before: `HEAD` that commit; the tree clean; the tag absent; PA-003 and PA-004 valid at `b714fd6` and naming the exact revision; `presentation-1` (`75879de`) and `presentation-2` (`69ac0d9`) with their files and the two ledger lines unchanged; the `1.1.0` artifact eligible to carry (integrity equal to its ledger line, `producedBy` `presentation-2` at `69ac0d9`, not from the baseline). After: the lightweight tag resolves to `b714fd63d5a98f63dcf3ec8d6e22ec5d6ad966b2`; the other tags unchanged; the tree clean; both evidence references resolve at the tag.

### 9.2 CP-3 — production of `presentation-3`

**Authorization**, verbatim: "I explicitly authorize the production of presentation-3 using the exact command and arguments presented in your CP-2 completion report." With: "No Git commit, push, publication, promotion, actual deployment, public website launch, or Landing repository modification is authorized."

**MV-01 re-established, with a fresh pre-publication source verification** (2026-12-16 23:09:29 CST, read only): `HEAD` and `refs/tags/presentation-3` `b714fd6…`, the other tags unchanged, the tree clean; the remote's `main` `b1ee83d…`, **no tags** (`git ls-remote`, no fetch); local 10 commits ahead, none pushed; methodology `2.2.0`; `RB-003`, `RB-004`, `RB-005` `Open`; the handover list and the evidence copy (43 of 43, `SHA256SUMS` all OK); PA-003 and PA-004 valid at the tag; no drift at the tag; no declared source changed between `f3c5281` and the tag; the label holds; the artifact to carry matches its integrity; `check` consistent. **No material change** in any evidence or approval condition. One external change, not a condition of this release: Landing committed its own work (`HEAD` `e997d94bd0a376b806e4dfd211b51e3d5464a45f`, "feat: integrate pinned Toolkit documentation and complete migration"); its `consumer.ts` now uses phase `documentation` and a `neverDeployable` list containing `presentation-1`.

**Run** (23:09:50–23:09:58 CST):

```text
node tools/presentation/dist/cli.js produce --release presentation-3 --kind public-presentation --describes f3c528108ecea15966b6583c8732834ee32e2548 --label v3-development --approval knowledge/ongoing/v3/stories/004-public-documentation-ownership-and-presentation-release/03-implementation-log.md#approval-pa-004-internal-release-of-presentation-3 --public-decision knowledge/ongoing/v3/stories/004-public-documentation-ownership-and-presentation-release/03-implementation-log.md#approval-pa-003-public-presentation-of-presentation-3 --documentation carry:presentation-2 --currency knowledge/ongoing/v3/stories/004-public-documentation-ownership-and-presentation-release/currency-assessment.md#8-verification-record --pre-publication knowledge/ongoing/v3/stories/004-public-documentation-ownership-and-presentation-release/approval-request.md#33-re-check-before-presentation-3-2026-12-16-2256-cst
```

Exit 0: "Produced presentation-3 (public-presentation)", `rdd-toolkit-public-documentation-1.1.0.tgz` `sha512-8oOHTKQ1…CfQ==` "(produced by presentation-2)". No interruption; `recover` not needed. No staging directory left; only `presentation-releases/presentation-3/` (two files) and one ledger line written; `HEAD` and the three tags unchanged. **The artifact was not rebuilt**: carry-forward copies the producing release's tarball and never compiles.

### 9.2 Verification of `presentation-3`

| Check | Result |
|---|---|
| `check`, `list` | consistent; three releases listed, `presentation-3` `public-presentation` |
| Manifest | `kind: public-presentation`; `publicPresentationApproval` `{ by: "Toolkit Product Owner", date: "2026-12-16", record: <PA-003> }`; `productRelease` `v3-development@f3c5281…`; source `b714fd6…`/`presentation-3`, clean; contracts `manifest: 1`, `documentationFormat: 1` |
| Ledger line | `baseline: false`; approvals internal PA-004, public PA-003; `currencyAssessment` `currency-assessment.md#8-verification-record`; `prePublicationVerification` `approval-request.md#33-…`; `freezeStart` null; `drift: []` (not proof of complete semantic accuracy) |
| Three revisions | described `f3c5281…`; produced by `69ac0d9…` (the original producing revision of `presentation-2`); source `b714fd6…` — all three differ, as FR-046 expects for an approval-only carry-forward |
| **Byte identity** | `cmp` of `presentation-2`'s and `presentation-3`'s `rdd-toolkit-public-documentation-1.1.0.tgz`: identical (SHA-256 `63af959a…515e`, 158,888 bytes) |
| Version, integrity, identity | `1.1.0`; independent SHA-512 `sha512-8oOHTKQ1…CfQ==` equals the manifest's, the ledger's and `presentation-2`'s; `rdd-artifact.json` `producedBy` `presentation-2` at `69ac0d9…`, unchanged; content and media therefore unchanged |
| Approval and evidence references | PA-003 and PA-004 accepted by the tool at the tag; the currency and pre-publication anchors resolve at the tag |
| **The carried artifact installed offline and consumed** | temporary project outside the repository: `npm install --offline --ignore-scripts` (70 packages from the cache), lockfile integrity equal; installed `1.1.0`: `validate` `[]`, `assetInventory` 21 rows, 44 URLs; the project removed |
| URL and section permanence | identical bytes to `presentation-2`, whose permanence against `presentation-1` was verified (44 URLs and 357 section identifiers kept, `#in-development` added) |
| **Landing eligibility (gate functions only, read only, in a scratch directory)** | With Landing's `consumer.ts` at `e0f52e4` and at `e997d94`: gates 2, 5 (phase `documentation`), 6 and coherence rules 2, 4, 5 pass for all three releases. `checkEligibility("deployable")` **accepts `presentation-3`** and **refuses `presentation-1`** (at `e0f52e4` as kind `internal`; at `e997d94` also by its `neverDeployable` rule) and **refuses `presentation-2`** (kind `internal`). Coherence rule 3 (same identity, same bytes) holds by the byte identity above; it was not executed separately. **This is a verification of eligibility functions, not a deployable build, a promotion or a deployment, none of which was run** |
| **Earlier releases preserved** | `presentation-1` (`259fc202…`, `5eb56a98…`) and `presentation-2` (`85c80bda…`, `63af959a…`) byte-identical before and after; the ledger begins with its previous bytes (3 lines, 1 added); tags `75879de`, `69ac0d9` unchanged |

**Onion before CP-4.** Estimate recorded before the run (PL-7): ring 0 `npm run typecheck`, `npm run lint`, `npm test -- --workspace public-documentation --workspace tools/presentation --workspace tools/distribution --workspace tests/reporter`, under 10 minutes.
- `npm run typecheck`: passed (21 tasks). `npm run lint`: passed (13 tasks).
- **Onion run (23:11:03–23:16:25 CST): passed and recorded.** "Recorded 969 executed tests (969 passed, 0 failed) at b714fd63d5a9 / dirty:866c7dd48977." `public-documentation` 116, `tools/presentation` 148 (GT-R3 on the root that now holds the uncommitted `presentation-3`), `tools/distribution` 664, `tests/reporter` 41.

### 9.2 ⛳ CP-4 for `presentation-3` — awaiting the Product Owner

Files for the CP-4 commit: `presentation-releases/presentation-3/manifest.json`, `presentation-releases/presentation-3/rdd-toolkit-public-documentation-1.1.0.tgz`, `presentation-releases/ledger.jsonl` (one appended line), `tests/status/TEST-STATUS.md` (regenerated by the Onion), and this log and the Story hub with the checkpoint evidence.

### 9.2 CP-4 — `presentation-3` committed

**Authorization**, verbatim: "I explicitly authorize one local Git commit containing only the six proposed files". With: "No additional commit, push, artifact rebuild, publication, promotion, deployment, public website launch, or Landing modification is authorized."

- Before: exactly the six files staged, nothing else pending, `git diff --cached --check` clean; the staged tarball byte-identical (`cmp`) to `presentation-2`'s committed tarball, SHA-512 `sha512-8oOHTKQ1…CfQ==`, `producedBy` `presentation-2` at `69ac0d9…`; PA-003 and PA-004 accepted by the tool at the tag `presentation-3`, the manifest's approval record equal to the ledger's PA-003 reference; the ledger append-only (one line); no `presentation-1` or `presentation-2` path staged or changed; tags `75879de`, `69ac0d9`, `b714fd6`.
- **Commit `4677a96d4d6441e44e92297424a9576ff9d41049`** "release: produce presentation-3 with public-presentation approval", parent `b714fd6`. After it: the committed tarball's integrity unchanged; `check` consistent with three releases; `presentation-1` and `presentation-2` unchanged since `7e689b0`; the three tags unchanged; the tree clean; `origin/main` still `b1ee83d`. No push.

### 9.2 ⛳ CP-5 (H-4) — prepared, awaiting the Product Owner

[landing-handoff.md §11](./landing-handoff.md#11-h-4-handover-presentation-3-the-public-presentation-release-prepared-2026-12-16-handed-over-by-the-toolkit-product-owner-at-cp-5): the release directory, integrity, approval references, verification results (with eligibility-gate verification kept apart from any build, promotion or deployment) and the outstanding limitations.

### 9.2 CP-5 (H-4) — delivered and received; Landing adoption deferred (2026-12-16)

The Product Owner: "I accept the CP-4 results, the committed presentation-3 release at 4677a96d4d6441e44e92297424a9576ff9d41049, and the complete H-4 handover." Recorded as **H-4 delivered to and received by the Product Owner; Landing adoption deferred** ([landing-handoff.md §11.5](./landing-handoff.md#115-status-cp-5-2026-12-16)). No claim is made that Landing adopted `presentation-3`, built, promoted or deployed anything.

### Stage report (FR-053, MV-13), slice 9

- **Slice 9 complete.** 9.1: CP-6 decided — public presentation approved (PA-003, restated after D-CP6). 9.2: CP-1 to CP-5 for `presentation-3` (PA-004; carry-forward of `presentation-2`'s `1.1.0` artifact byte for byte; H-4). Verify: the Onion before CP-1 (969 of 969) and before CP-4 (969 of 969); GT-R3 on the committed root with three releases. AC-036 holds: the request has every FR-050 element, and a `public-presentation` release exists that cites the Product Owner's separate decision, made after the request. No Show-Runner applies.

## Slice 10. Pre-Reconcile verification of the whole Story

The Product Owner: "I explicitly authorize the full npm test execution, with the reported estimated duration of 10 to 15 minutes, under the applicable Test Methodology requirements."

- **Estimate recorded before the run (PL-7):** `npm test` (every workspace), 10 to 15 minutes. One run, not repeated unless a relevant change follows it.

### 10.1 Executed verification (2026-12-16)

| Check | Result |
|---|---|
| **One full `npm test`** (23:20:29–23:32:44 CST, within the 10-to-15-minute estimate) | "Recorded 5737 executed tests (5737 passed, 0 failed) at 4677a96d4d64 / dirty:9b37a6abda2a." Every workspace: `apps/cli` 809, `apps/sandbox` 95, `apps/studio` 1,796, `packages/agents` 288, `packages/core` 1,171, `packages/methodology` 244, `packages/schemas` 27, `public-documentation` 116, `tests/reporter` 41, `tools/distribution` 664, `tools/methodology` 286 + 7 skipped (the known development-copy checks, which run only with an explicit methodology root), `tools/migration-fixtures` 52, `tools/presentation` 148. Not repeated: no relevant change followed it (the tree differs from `4677a96` only in this Story's records and the regenerated status) |
| **MV-11 product package** | `npm run distribution:pack -- --out <temporary directory outside the repository>`: "published and verified", `rdd-toolkit` `0.0.0`, 209 files, SHA-256 `a189fcc7c5e29b8bda95990d8097a88ac64aed22b6839f292043e8c9c3ff41bf`; the existing `verify <tarball> --sha256 <hex>`: "verified: every check passed" (exit 0); `private: true` kept and `files` unchanged; **no path** of `public-documentation`, `presentation-releases`, `tools/presentation` or the staging directory in the package. The temporary directory was removed |
| MV-11 product code and contract | none of this Story's commits (`75879de`, `9e8e00c`, `69ac0d9`, `7e689b0`, `b714fd6`, `4677a96`) touches `apps/`, `packages/`, `docs/` or `tools/distribution/contract/`; the only distribution-tool file added is the GT-X1 test |
| MV-11 methodology | `tools/methodology verify --development-copy --include-templates`: exit 0, "2 differences (informational)" (`AGENTS.md`, `PRODUCT_METHODOLOGY.md`, accepted at CP-0); `packages/methodology` unchanged since `b1ee83d`, so the distributed resources stay byte-identical to `2.2.0` (*Independent versioning*) |
| Release consistency and immutability | `check`: consistent (three releases); the ledger append-only across all three productions; `presentation-1` and `presentation-2` byte-identical since their commits; tags `75879de`, `69ac0d9`, `b714fd6` unchanged |
| Impact and currency | `impact`: no drift (exit 0); currency assessment complete with per-page verification (MV-07) |
| Record readers (Core's readers) | no record issue: C7 name; C1 Specify, Plan, Tasks `Completed`, Sandbox `Skipped`, Implement as recorded, Reconcile `Not Started`; C9 row `Not Completed`; C3 `Q-033`, `Q-034` `Open` (27 Open, 1 Resolved, 0 undetermined); C5 as recorded |
| **MV-12 Landing and evidence** (read only) | The evidence directory's `SHA256SUMS` (`3ac27536…b24e`) verifies with no line other than `OK`; the handover list is unchanged (`61c3d078…8688`). **Landing differs from the start record by its own work**: `HEAD` `6bab007426e6f269ab1d9490037e921279715797` (from `e0f52e4`), four Landing commits — "feat: integrate pinned Toolkit documentation and complete migration" (`e997d94`), and three of Landing's records and rules (`3398584`, `93aabb9`, `6bab007`) — with a clean working tree. This Story wrote nothing into Landing or the evidence directory; every Landing access was a read (AC-002 attributes such changes to Landing) |
| **MV-15 Release Blockers** | `knowledge/ongoing/v2.1/RELEASE-BLOCKERS.md` unchanged since `b1ee83d`; `RB-003`, `RB-004`, `RB-005` `Open`. The Product Owner's review that nothing planned or experimental is described as available is **pending** (evidence for it: GT-D1's availability guard on every release's content; the CP-W wording; the In-development section) |

### 10.2 Inherited evidence, deferred checks and acknowledged limitations

- **Inherited, not re-executed in slice 10:** the import evidence (MV-02 to MV-04); the port cross-check against Landing's own modules; each release's MV-05/MV-08 and `presentation-3` verification (offline installs, byte identity, Landing eligibility-gate calls); the Onions before each CP-1 and CP-4. All are recorded above with their dates.
- **Deferred to Reconcile (by plan):** FR-042/AC-039 (Fundamental description, H-5); FR-051/AC-046 (the final post-Fundamental currency verification, F1 or F2); the final release list in the handoff.
- **Not executed, with the reason:**
  - **AC-029 "without network access":** enforced statically (GT-R2: no network module or `fetch` in the tool; the Git helper refuses every network subcommand) and by `npm pack --offline`; production was not run inside a network block.
  - **AC-012 "a deliberately broken page makes the gate fail":** shown by UT-D2 (a real page copy with one fault is refused) and by the release tool refusing a fixture with a broken page (IT-R2); the repository's gate was not run against a broken real page.
  - **Landing:** eligibility-gate functions were called read-only; no Landing build, promotion or deployment was executed, and Landing has adopted neither `presentation-2` nor `presentation-3`.
  - `rdd validate`: not applicable to this repository (no `.rdd/manifest.json`); its structural rules were not run.
- **Acknowledged limitations (preserved):** PP-1 and the four product states; selective editorial acceptance only, no comprehensive review, VoiceOver not verified; 21 placeholder visuals; `Q-033`, `Q-034`; `RB-003`, `RB-004`, `RB-005`; the publication restrictions; impact detection necessary but not sufficient (§8.2 of the assessment); an empty drift is not proof of semantic accuracy; the Reconcile boundary of PA-003.

### 10.3 Requirement and acceptance traceability

Every FR is delivered by its mapped slices ([03-tasks.md coverage](./03-tasks.md#coverage)), except FR-042 and FR-051, which belong to Reconcile. Acceptance criteria, with their evidence:

| AC | Status | Evidence |
|---|---|---|
| AC-001 | Met | start records at Specify, Implement and before each of the three productions (MV-01) |
| AC-002 | Met, at Reconcile re-checked | evidence `SHA256SUMS` unchanged; Landing's changes are its own (MV-12 above) |
| AC-003 | Met | GT-D6; the authoring guide's authority paragraph (MV-04) |
| AC-004 | Met | MV-11 pack and `verify`; GT-X1; contract unchanged; `private` kept |
| AC-005, AC-006, AC-007 | Met | import report (MV-02, MV-03 with negative control, MV-04) |
| AC-008 | Met | GT-D2 on `presentation-1`; MV-05 |
| AC-009 | Met | `FORMAT.md`; contract differences in the handoff §6 |
| AC-010 | Met | GT-D1 (`[]`), UT-D2 (37 rules with file and line, five faults in one run, determinism) |
| AC-011 | Met | GT-D3 |
| AC-012 | Met, with the note in 10.2 | GT-D1 in every gate and in `npm test`; UT-D2; IT-R2 |
| AC-013 | Met | GT-D1 inventory equal to `asset-inventory.json`; equal to Landing's modules |
| AC-014 | Met | GT-D4, GT-D8; declarations outside the package (GT-R1, safety rules) |
| AC-015 | Met | first real `impact` (27 pages incl. Platforms and Agent integrations); UT-R5 (unchanged lists nothing; one change lists its pages; tree unchanged) |
| AC-016 | Met | UT-R5 (`verify-page` one page, cited record, bulk refused); 28 recorded verifications |
| AC-017 | Met | GT-R1 crafted refusals; the safety check in every production |
| AC-018 | Met | IT-R1, IT-R4; each release's identity check, including the carried artifact |
| AC-019 | Met | `1.0.0` and `1.1.0`; UT-R4; reuse refused (IT-R2) |
| AC-020 | Met | `MANIFEST.md`; UT-R2; `check`; no extra field |
| AC-021 | Met | IT-R2, IT-R5; IT-R7 (local outside the ledger) |
| AC-022 | Met | UT-R1 (1 to 120 against Landing's comparator); IT-R2 |
| AC-023 | Met | UT-R3; the three ledger lines with three revisions |
| AC-024 | Met | `check`; GT-R3 |
| AC-025 | Met | IT-R6; the lockfile integrity of every offline install |
| AC-026 | Met | IT-R4; `presentation-3` byte-identical to `presentation-2`; earlier releases unchanged |
| AC-027 | Met | IT-R2 (each condition and the combined case, nothing written) |
| AC-028 | Met | the ledger's fixed form; append-only across three productions |
| AC-029 | Met, with the note in 10.2 | IT-R1 (refs, index, config unchanged); IT-R7 (copied directory); GT-R2 |
| AC-030 | Met | IT-R4 fixture second kind; no presentation package exists |
| AC-031 | Met | `presentation-1` (MV-05); IT-R5 and the `presentation-3` gate refuse the baseline artifact |
| AC-032 | Met | `currency-assessment.md` |
| AC-033 | Met | `presentation-2` (`1.1.0`), CP-W wording, GT-D7 |
| AC-034 | Met | assessment §5.2; unchanged pages byte-identical to the baseline |
| AC-035 | Met | freeze start in the ledger (`75879de`) and the import report; every later content change cites the assessment |
| AC-036 | Met | `approval-request.md` (FR-050); `presentation-3` cites PA-003, decided after the request |
| AC-037 | Met | CP-0 (MV-14) |
| AC-038 | Met | CP-0; PM-1 activation in slice 6 |
| AC-039 | **Reconcile** | — |
| AC-040 | Met | Release Blocker rows unchanged; the availability guard on every release's content |
| AC-041 | Met | MV-11 (no `apps/` or `packages/` change; resources byte-identical to `2.2.0`) |
| AC-042 | Met | handoff §6.2 and §7.2 |
| AC-043 | Met | all three releases: tagged before production, committed later, never contained in their own source |
| AC-044 | Met | IT-R3 |
| AC-045 | Met | the Platforms In-development section and terminology; CP-W review record |
| AC-046 | **Reconcile** | — |
| AC-047 | Met | handoff §2, §6 (before Landing adopted the baseline) |
| AC-048 | Met | every stage report names the checks and states that `rdd validate` was not run |

### 10.4 Proposed Fundamental changes for Reconcile (FR-042; for the Product Owner's information)

- **New `knowledge/fundamental/product/public-documentation.md`** (the tag): the deliverable and its one editable source; its authority relation to Fundamental and to `docs/`; format version 1 (pointer to `FORMAT.md`); the availability vocabulary with the approved In-development definition, the verified-package terminology and the four product states; release kinds, identity, ordering, the three revisions and approvals (pointer to `MANIFEST.md`); the release list (`presentation-1` internal baseline, `presentation-2` internal, `presentation-3` public-presentation) and what each approval authorizes; the relation to Landing; the verification state and limitations.
- **New technical description** (`knowledge/fundamental/technical/public-documentation.md`, or sections of existing files, as Reconcile decides): the two workspaces, the ported validator and inventory with provenance, the availability guard, `tools/presentation` (import, impact, verify-page, produce, produce-local, check, recover, list), the staging and recovery model, the read-only Git helper, the guards (GT-D*, GT-R*, GT-X1).
- **Updates:** `technical/workspace-architecture.md` (the two workspaces); `testing/test-infrastructure.md` (declared extra reads; the new guards); `product/distribution.md` (presentation deliverables never in the package, GT-X1); the Fundamental index.
- **Corrections recorded at CP-0:** `methodology/installed-methodology.md` (`PRODUCT_METHODOLOGY.md` now holds PM-1 and PM-2) and `methodology/distributed-methodology.md` (the development copy's `AGENTS.md` differs from its template in §2, §3 and §6; the development-copy check reports two differences).
- **After those edits (PM-1, plan §1.10):** `impact` again; `distributed-methodology.md` is a declared source of several pages, so its correction will list them for re-verification (F1), or for page changes with a new release and a new CP-6 (F2). Then the H-5 handoff with every release marked `current` or `superseded`.

### Stage report (FR-053, MV-13), slice 10

- **Slice 10 executed; its completion awaits the Product Owner's MV-15 review** (that nothing planned or experimental is described as available) and the review of this report. Record readers: no issue. Methodology check: exit 0, 2 informational differences. **Unverified:** `rdd validate` (not applicable). No Show-Runner applies.

### 10.5 Targeted verification requested by the Product Owner (2026-12-16)

The Product Owner asked for AC-029 and AC-012 to be executed, in a disposable copy outside the repository, and for an MV-15 review report. No branch or worktree was created; the copy was a copy-on-write clone of the working tree (`cp -Rc`) in the session's scratch directory, a separate repository at the same `HEAD` (`4677a96`) with the same uncommitted records (identical diff fingerprint).

**AC-012 — a broken page and the real gate** (in the copy; `npm test -- --workspace public-documentation`, the repository's gate):

| Run | State | Result |
|---|---|---|
| 1 (23:36:18) | valid content | exit 0; "Recorded 116 executed tests (116 passed, 0 failed) … dirty:ec1a5e01bbdc" |
| 2 (23:36:26) | `# Broken heading {#broken}` appended to `content/reference/platforms.md` | **exit 1**; "Recorded 116 executed tests (114 passed, 2 failed)". GT-D1 ("passes the validator") failed with `rule: "V-11"`, `file: "content/reference/platforms.md"`, `line: 121`, message `"Broken heading {#broken}" is a # heading; the page title comes from the hierarchy and content starts at ##`. UT-D2's real-page case failed as a consequence (it copies that page and expects only its own planted fault). Deliberate; not counted as a failed attempt |
| 3 (23:36:35) | page restored (`git checkout` in the copy; SHA-256 `51e8527c…` as before) | exit 0; 116 of 116; the tested state's fingerprint back to `dirty:ec1a5e01bbdc` |

**AC-012 is now met by execution** of the repository's own gate, replacing the note of 10.2.

**AC-029 — production under enforced network isolation** (in the copy):

- **Isolation:** macOS `sandbox-exec` with a profile that allows everything except IP networking (`(deny network-outbound (remote ip "*:*"))`, `(deny network-inbound (local ip "*:*"))`); per process and its children, no administrator rights, no system configuration changed. **Proof:** outside the sandbox a TCP connect to `1.1.1.1:443` connected (control; no data sent); inside it the same connect failed with `EPERM` (denied by the kernel, not a timeout), `curl https://registry.npmjs.org/` failed ("Couldn't connect to server", exit 7); local processes (Git) still ran.
- **Production inside the sandbox:** `npm test -- --workspace tools/presentation -- -t "IT-R1|IT-R6|IT-R9"`: 3 of 3 passed (the whole build also ran inside the sandbox); then `-t "IT-R"`: **32 of 32 passed, covering IT-R1 to IT-R9** — a full `produce` from a tagged, clean fixture repository built from the real workspace (fresh build, binding, `npm pack --offline`), carry-forward, the public gate, interruption and recovery, the stale-build binding, and the real package installed offline and consumed. Also the real CLI: `produce-local --out <temporary directory>` produced `local-20261217T053733Z` (exit 0) and `check` on the copy's root reported "consistent". **No authoritative release was produced**; the fixture approvals are the test harness's, inside temporary fixture repositories.
- **AC-029 is now met by execution**, replacing the static-only note of 10.2.

**Recording.** These targeted executions were recorded by the reporter in the **copy's** `tests/status/TEST-STATUS.md`, which was removed with the copy, as the Product Owner required the authoritative repository to stay untouched; this log is their record. The authoritative `TEST-STATUS.md` keeps the full run of 5,737 tests unchanged.

**Cleanup.** The copy, the produce-local output and the fixture repositories were removed and their absence confirmed. The authoritative repository was compared before and after: `HEAD`, status, tags, the working-tree diff, every release file, the ledger, the page and `TEST-STATUS.md` are identical. No worktree or branch beyond `main` exists.

**MV-15.** The review report is [mv15-review.md](./mv15-review.md): exact excerpts with their locations for every status, OpenAI Codex, adding an integration, installation, migration, and the statements related to `RB-003`, `RB-004` and `RB-005`. Findings: **MV15-F1** — `reference/troubleshooting.md:654` ("cannot gain it later") lacks the approved W-4 qualifier; accurate for the verified package, not an over-claim, missed by the assessment's statement search (a further instance of its §8.2 limitation); correctable only in a later release (recommendation: in the update that Reconcile's final currency verification may produce). **MV15-F2** — `RB-003` is not named on any page; for awareness. **MV-15 is not marked passed**: it awaits the Product Owner's review.

### 10.6 The Product Owner's final implementation acceptance (2026-12-16)

- **AC-012 and AC-029 accepted** as supported by actual execution evidence. The distinction is kept: the authoritative `tests/status/TEST-STATUS.md` records the full run of 5,737 tests (and earlier recorded gates); the targeted AC-012 and AC-029 executions ran in a disposable copy, whose status file was removed with it, and are recorded in 10.5.
- **MV-15 accepted**, with the correction obligation **MV15-F1** and all existing limitations ([mv15-review.md §13](./mv15-review.md#13-the-product-owners-disposition-2026-12-16)): during Reconcile's final currency assessment, `reference/troubleshooting.md:654` is qualified by the verified development package and the approved In-development status of adding an integration, with no new usage instructions and no change of classification; the changed content needs a new Documentation version, the presentation release process (CP-1 to CP-4) and a separate public-presentation approval (CP-6); it is not deferred beyond Reconcile. **MV15-F2** accepted as a documented limitation; `RB-003` and its restrictions preserved.

### Stage report (FR-053, MV-13), slice 10

- **Slice 10 complete.** One full `npm test` (5,737 of 5,737); MV-11 (product package packed and verified, no presentation path, `private` kept; no change to `apps/`, `packages/`, `docs/` or the distribution contract; methodology resources identical to `2.2.0`); MV-12 (evidence unchanged; Landing's changes its own); MV-13 (this report); MV-15 accepted by the Product Owner with MV15-F1; AC-012 and AC-029 executed. No Show-Runner applies.
- **Record readers and methodology check:** after the hub update (below). **Unverified:** `rdd validate` (not applicable to this repository).

## Implement completed (2026-12-16)

All ten parent slices are complete. Three releases exist and are committed, each immutable: `presentation-1` (internal, the migration baseline, PA-001), `presentation-2` (internal, Documentation `1.1.0`, PA-002), `presentation-3` (public-presentation, carrying `1.1.0` byte for byte, PA-003 and PA-004). H-1 to H-4 delivered to the Product Owner; Landing adoption of `presentation-2` and `presentation-3` deferred; no build, promotion or deployment by Landing is claimed.

### Reconcile entry state

| Item | State |
|---|---|
| `HEAD` | `4677a96d4d6441e44e92297424a9576ff9d41049` (local; the remote's `main` is `b1ee83d`, nothing pushed) |
| Tags | `presentation-1` `75879de`, `presentation-2` `69ac0d9`, `presentation-3` `b714fd6` |
| Uncommitted | this Story's records (hub, log, tasks, handoff, `mv15-review.md`) and `tests/status/TEST-STATUS.md`; no product or Documentation change |
| PM-1 / PM-2 | active |
| `impact` | no drift |
| Issues and Release Blockers | `Q-033`, `Q-034` Open; `RB-003`, `RB-004`, `RB-005` Open and unchanged |

**Reconcile obligations** (not part of Implement):

1. **FR-042 / AC-039:** the Fundamental description: `product/public-documentation.md` (the tag), the technical description, and the updates to workspace architecture, test infrastructure, distribution and the index; the two methodology-file corrections recorded at CP-0 (§10.4).
2. **FR-051 / AC-046:** after those edits, the final `impact` check and currency assessment (plan §1.10), with every affected page re-verified with a cited record.
3. **MV15-F1:** the correction of `reference/troubleshooting.md:654` in that assessment — therefore outcome **F2**: a new Documentation version (`1.2.0` under the version rule), a new release through CP-1 to CP-4, and a separate public-presentation decision (CP-6) before it can be shown publicly; not deferred beyond Reconcile.
4. **H-5:** the final handoff, with every release marked `current` or `superseded by presentation-<m>`, and the Fundamental description.
5. Preserved throughout: PP-1 and the four product states, the editorial limitations, the placeholder visuals, the publication restrictions, the approval boundaries of PA-001 to PA-004 and PD-001, and the immutability of the three releases.

## Reconcile: release of `presentation-4` (2026-12-16)

The Product Owner accepted the Reconcile's Fundamental edits, the final currency assessment, the MV15-F1 correction and Documentation version 1.2.0. They decided that this Story completes `presentation-5`, the public-presentation release, before Reconcile completes, and that this step is not deferred to T-2. They authorized the checkpoints together and directed that each is recorded separately. The checkpoint records are in [04-reconcile.md §10](./04-reconcile.md#10-checkpoints-of-presentation-4).

### Approval PA-005: internal-release of presentation-4

- **Type:** internal-release
- **Release:** presentation-4
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-16
- **Decision:** "I explicitly approve the creation of presentation-4, of kind internal, containing Documentation version 1.2.0, including the approved MV15-F1 correction and the final Reconcile currency verification. Its described revision must be the exact commit A produced under the authorization above, with the verified v3-development label. This approval authorizes internal integration, verification and authorized access-controlled review only. It does not authorize public presentation, actual deployment, publication, npm publication, public repository access or a Toolkit product release."
- **Scope:** "This approval authorizes internal integration, verification and authorized access-controlled review only."

Recorded verbatim, as the Product Owner instructed ("Record this decision verbatim as PA-005"). The decision's paragraphs are joined with single spaces so that it is one quoted line; no word is changed.

**Supporting evidence (not part of the decision).** "Commit A" resolves to **`811650dcf3c1ac707fff4ee13e61640ef187f7c6`**, "docs: reconcile v3/004 into Fundamental and correct MV15-F1", parent `4677a96`. It holds exactly the 17 paths authorized at the Reconcile checkpoint. The approval contract (`tools/presentation/src/approval.ts`) checks the entry's type, release, decider, date and quoted decision. It does not require a literal revision in the decision, so the conditional wording is supported and no further confirmation was requested. At production, the release tool checks the label `v3-development` at that revision.

## Reconcile: CP-6 and release of `presentation-5` (2026-12-17)

The Product Owner accepted the completed `presentation-4` checkpoints, the final currency assessment, the AC-046 verification and the Documentation `1.2.0` artifact. They accepted H-5 as received by the Product Owner, with Landing adoption still deferred. They gave the CP-6 decision and the conditional checkpoint authorizations recorded below, and directed that each checkpoint is recorded separately ([04-reconcile.md §13](./04-reconcile.md#13-checkpoints-of-presentation-5)).

### Approval PA-006: public-presentation of presentation-5

- **Type:** public-presentation
- **Release:** presentation-5
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-17
- **Decision:** "I explicitly approve presentation-5, of kind public-presentation, describing v3-development at revision 811650dcf3c1ac707fff4ee13e61640ef187f7c6. It must carry the exact Documentation version 1.2.0 artifact produced by presentation-4, with integrity: sha512-QRlhDXjZ7h5zKftZ6jZb7cBS7z+UiaqH5fTsD/wCWitH7u/UvvwVGE9Z/BNfbDFVeGerKpsfKex84tyzt/tzGw== The artifact must remain byte-identical, retain its original producing revision and producedBy identity, and must not be rebuilt. This decision authorizes eligibility for presentation on the public website only. It does not authorize an actual public launch, deployment, publication, npm publication, public repository access or a Toolkit product release. All existing limitations, availability classifications, Release Blockers and pre-publication restrictions remain in force. Separate pre-launch verification and explicit publication authorization remain mandatory."
- **Scope:** "This decision authorizes eligibility for presentation on the public website only."

### Approval PA-007: internal-release of presentation-5

- **Type:** internal-release
- **Release:** presentation-5
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-17
- **Decision:** "I explicitly approve the production of presentation-5 under the approved presentation release process, carrying the exact presentation-4 Documentation artifact identified in PA-006. This approval authorizes the release production, internal integration, verification and authorized access-controlled review. No additional publication or deployment authority is granted."
- **Scope:** "This approval authorizes the release production, internal integration, verification and authorized access-controlled review."

Both were recorded verbatim, as the Product Owner instructed ("Record PA-006 and PA-007 verbatim in the required approval records"). Each decision's lines are joined with single spaces so that it is one quoted line; no word is changed. The PA-006 revision and integrity were compared character by character with the commit A hash and `presentation-4`'s ledger integrity, and both are equal.

### Decision PD-002: preferred public-presentation release (Landing preference)

- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-17
- **Decision:** "Once successfully produced and verified, presentation-5 supersedes presentation-3 as the preferred public-presentation Documentation release for future Landing integration. This is a release preference, not an adoption instruction. Preserve the current Landing pin and do not modify Landing. Future integration must use the latest appropriate compatible release, respecting T-2 requirements and Story 006's coordination boundaries."

This is a decision record, not an approval entry. No manifest, tarball, tag or ledger line expresses supersession. `presentation-3` stays `public-presentation` and immutable.

### H-5

H-5 is accepted as received by the Product Owner ("I accept the presentation-4 handover as received by the Product Owner. Landing adoption remains deferred."). Landing has not adopted `presentation-4`, and no Landing build, promotion or deployment took place.

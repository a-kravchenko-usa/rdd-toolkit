# 004-public-documentation-ownership-and-presentation-release — Research notes

Discovery for Specify, 2026-12-16 (19:00 to 19:40 CST). Everything here was established **read-only**: no file of the Landing repository or of the durable evidence directory was written, no Git state of either repository changed, nothing was fetched, published or deployed. Sections 1 and 2 are this Story's **start record** (Landing FR-043, AC-041; brief T-1 §1, §7 item 7). They are re-established again when Implement starts (FR-001).

Kinds of statement used below: **Verified** (checked now, with the command or file named), **Recorded** (taken from a record, not re-checked), **Inference** (reasoned from verified facts), **Observation** (noticed, not investigated to a conclusion).

## 1. Toolkit source state at Specify (start record)

| Item | Found | Kind | How |
|---|---|---|---|
| Local `HEAD` | `9b495ade7fa9e3501573bebd8c93acf41009f527`, branch `main` ("Reconcile Story v3/002: OpenAI Codex integration") | Verified | `git rev-parse HEAD`, `git log` |
| Remote | `HEAD` and `refs/heads/main` are `b1ee83d6d0448f24338e78cd1d661ecf8013a57a`; also `refs/pull/1/head` `a6730cc…` | Verified | `git ls-remote origin` (read-only, no fetch) |
| Local commits not on the remote | 4: `fb902cb` (test guard against an installed agent), `59f5a8f` (Codex), `fb1a90d` (v3/003 Specify, Plan, Sandbox), `9b495ad` (v3/002 Reconcile) | Verified | `git log` |
| Tags | None | Verified | `git tag` |
| Toolkit version | `0.0.0`, declared once ([`product/distribution.md`](../../../../fundamental/product/distribution.md)) | Recorded | Fundamental |
| Methodology | `2.2.0` | Verified | `packages/methodology/manifest.json` |
| Release Blockers (v3) | `RB-003`, `RB-004`, `RB-005`: all `Open` | Verified | [`RELEASE-BLOCKERS.md`](../../RELEASE-BLOCKERS.md) |
| v3 status | `In Development`, created 2026-12-15, not released | Verified | [`v3.md`](../../v2.1.md) |
| Last released version | v2, `Released` 2026-12-15 ("internal v2 release"); its release record is commit `b1ee83d` ("Record v2 release and set up v3") | Verified | [`v2.md`](../../../v2/v2.md), `git log` |
| Working tree | 20 uncommitted paths, all Story v3/003 (Markdown Preview: Studio page sources, tests, `product/studio.md`, `technical/studio.md`, `ISSUES.md` with new `Q-032`, test status) plus this Story's registration | Verified | `git status --short` |
| Product Methodology | `PRODUCT_METHODOLOGY.md` holds only its heading: no obligation applies | Verified | file |
| Show-Runners | Not configured (`knowledge/fundamental/show-runners/` does not exist) | Verified | Fundamental index |

### Concurrent v3 Stories

| Story | State | Relevance to this Story |
|---|---|---|
| [v3/001 Existing project migration](../001-existing-project-migration/001-existing-project-migration.md) | Implement `Awaiting Approval`, suspended by the Product Owner 2026-12-14; Reconcile `Not Started` | Only through `RB-005`, which the Documentation's "Bring an existing project" restriction depends on. Not changed here |
| [v3/002 OpenAI Codex integration](../002-openai-codex-integration/002-openai-codex-integration.md) | All stages `Completed` (Reconcile 2026-12-16); **committed locally** (`59f5a8f`, `9b495ad`), not pushed; v3 not released | Changes facts the imported Documentation states (section 4) |
| [v3/003 Markdown rendering and visual experience](../003-markdown-rendering-and-visual-experience/003-markdown-rendering-and-visual-experience.md) | All stages `Completed` in the working tree (Reconcile 2026-12-16), **uncommitted** | Changes Studio's document Preview. Uncommitted work is not evidence until committed (section 4) |

## 2. Handover inputs and their verification

| Input | Location | Kind |
|---|---|---|
| Brief T-1 | `../rdd_toolkit_landing/knowledge/ongoing/v1/stories/006-toolkit-integration-and-single-source-of-truth/brief-t1-public-documentation.md` | Read |
| Handover inputs | same folder, `handover-inputs.md` (sections 1 to 5 for T-1) | Read |
| Brief T-2 | same folder, `brief-t2-presentation-package.md` (compatibility only) | Read |
| Landing plan | same folder, `02-plan.md` §1.1 to §1.5 (consumer architecture) | Read |
| Toolkit inconsistencies | `../rdd_toolkit_landing/knowledge/ongoing/v1/stories/004-complete-documentation-content/toolkit-inconsistencies.md` | Read |
| Release dependencies | same Story 004 folder, `release-dependencies.md` | Read (summary only) |
| Durable evidence | `/Users/you/Desktop/products/rdd_toolkit_landing-evidence/v1/006-toolkit-integration-and-single-source-of-truth/` | Read |

**Landing repository state.** `HEAD` is `e0f52e4` ("feat: website, Documentation, and Toolkit integration slices 1-6 (Stories v1/002-006)"), working tree clean (Verified, `git log`, `git status`). The handover recorded Story 004's content as uncommitted on `129353c`; it is now committed. Landing Story 006 hub: Implement `In Progress`, 6 of 11 parent slices, paused before slice 7 for a T-1 release (Recorded). Landing Story 004: Reconcile `Completed` (Recorded in the handover).

**Content digests (Verified).**

- The digest list `handover-documentation-sha256.txt` has SHA-256 `61c3d078d1df601a8e26104c816f30e98bbe129d528ede4a45e63ee541fc8688`, equal to the value the handover records.
- `shasum -a 256 -c` of that list: **43 of 43 OK** in the durable evidence copy (`…/documentation/`) and **43 of 43 OK** in Landing's current tree. The import source and Landing's tree are therefore byte-identical today.
- The 43 files: 40 Markdown pages under `apps/landing/content/docs/`, the authoring guide `apps/landing/content/README.md`, the media `apps/landing/public/media/docs/story-lifecycle.svg`, and the navigation data `apps/landing/docs/hierarchy.ts` (135 lines; converted, not copied).

**Recorded, not re-checked here:** the content's shape (357 section identifiers; fenced blocks and callouts by kind; 44 derived URLs), the 37 validator rules V-01 to V-37, the asset inventory fields and its 21 placeholders, the 83 release-dependent statements, and Story 004's editorial status (accepted on a selective review; comprehensive editorial review and VoiceOver check not verified; nothing claims publication readiness). The pre-publication source verification of Story 004 (FR-036) is an **open obligation** inherited by the Toolkit.

## 3. Landing's consumer interface (facts the Toolkit's contracts must fit)

Read from Landing's committed source at `e0f52e4` (Verified by reading; Landing's tests were not run).

| Fact | Source | Consequence for T-1 |
|---|---|---|
| Landing orders releases by comparing `release` strings with `localeCompare(…, "en", { numeric: true })` | `apps/landing/scripts/toolkit.ts` `compareReleases`; its implementation log records this as an assumption pending T-1 | The release identity grammar must make this comparator agree with production order. Checked with Node: `presentation-9` < `presentation-10`; `presentation-2026.9.0` < `presentation-2026.10.0`; but `presentation-1` < `presentation-1-baseline` (a suffix sorts later) and `presentation-01` = `presentation-1` (leading zeros compare equal). Suffixes and leading zeros must therefore be excluded |
| `status --source <directory>` reads `<directory>/<name>/manifest.json` for each subdirectory, skips kind `local` and unreadable manifests, and takes the greatest identity | same file, `status` | A releases root holds one subdirectory per release |
| `adopt` pre-checks: each `file` is a plain name present in the release directory, and **the directory holds nothing else** | `02-plan.md` §1.4 | The Toolkit's release record cannot live inside a release directory |
| Tarball pre-checks: only regular files and directories under `package/`; no lifecycle scripts, `bin` or `bundleDependencies`; exact dependency versions; `rdd-artifact.json` equal to the manifest entry | `02-plan.md` §1.4; `apps/landing/toolkit/tarball.ts` | Package safety rules (FR-019) |
| Gate 2 accepts `manifestVersion` 1; requires non-empty `release` and `productRelease`; `publicPresentationApproval` must be non-null exactly for `public-presentation`, as `{ by, date, record }`. It does **not** refuse unknown top-level fields (re-read for the revision 2 clarification) | `apps/landing/toolkit/consumer.ts` `parseManifest` | Manifest contract (FR-023). `productRelease` can carry the exact described revision as `<label>@<revision>` with no interface change (FR-026). An additive structured field would be tolerated by today's parser, but it still extends the approved contract, so it goes through the handoff (FR-052) |
| Gate 4 coherence: installed packages named by the manifest; `rdd-artifact.json` equals the entry; `contracts` equals the union; a held identity with different integrity is refused | `consumer.ts` | Carry-forward and union rules (FR-028) |
| Gate 7: an untagged or unclean source is accepted only for kind `local`; a deployable build only for `public-presentation` | `consumer.ts` | Kinds and eligibility (FR-023) |
| Landing calls the package's `validate` and `assetInventory` in a separate Node process with input `{ documentation, files: { "content/…": text }, media: ["media/…"] }` | `apps/landing/toolkit/documentation.ts`, `run-package.ts` | The draft input form; the Toolkit defines it (FR-011) |
| `documentation.json` as Landing reads it: `formatVersion`, `methodologyVersion`, `navigation { siteName, home { title, description, readers[{ who, what, href }] }, groups[] }`, sections (`slug`, `title`, `description`, optional `overview { title, written, status? }`, `children`), pages (`slug`, `title`, `description`, `written`, optional `status`), `files[{ path, page }]` | `apps/landing/docs/artifact.ts` | The draft navigation schema (FR-010) |
| Phase `documentation` requires contracts `manifest` and `documentationFormat`, each at major 1 | `consumer.ts` | Contract names and majors |

## 4. Codex and the other changes since `b1ee83d` (migration equivalence)

**Verified facts.**

- The imported Documentation states OpenAI Codex as **Not available** in three places of `reference/platforms.md` (summary table, AI agents, end table) and in `reference/agent-integrations.md`, and states "Adding an agent integration to an initialized project" as **Not available**. Its Platforms page says it "describes methodology 2.2.0 and RDD Toolkit as examined for this Documentation", that the Toolkit is not published, and defines five availability terms (Available, Available with limitations, Experimental, In development, Not available).
- The Documentation's evidence revision `b1ee83d` is the **v2 release record** commit. At `b1ee83d`, Codex was not part of the Toolkit (its work was uncommitted, Story 004 record MV-02).
- At `HEAD` (`9b495ad`), Story v3/002 is reconciled: [`product/agent-integrations.md`](../../../../fundamental/product/agent-integrations.md) describes OpenAI Codex as the second supported agent, verified by automated tests and real-agent runs on Codex 0.178.0 and Claude Code 2.1.350 on macOS 27.2, **in projects prepared with verification infrastructure that `rdd init` does not create**, with **no release candidate built or verified** from this state ([Fundamental index](../../../../fundamental/README.md)). Issue `Q-006` (adding an integration to an initialized project) is `Resolved` by `rdd init --agent`.
- v3 is `In Development`. No released Toolkit version contains Codex. The Toolkit is not published.

**Inference.** "Codex: Not available" is accurate for the **released** product (v2) and inaccurate for the **reconciled development state** at `HEAD`. Whether the public Documentation is wrong therefore depends on which product state it claims to describe. That is a Product Owner decision (spec OQ-4), followed by a decision on the availability term (OQ-5). Under the Documentation's own vocabulary, "In development" ("not part of any version you can use") or "Available with limitations" (with the limitation that no package candidate was verified) are both defensible for Codex; "Not available" is not, once the Documentation describes the development state. **Decided (2026-12-16):** the Documentation follows the reconciled, committed state and distinguishes development from released versions (OQ-4 B). Codex and adding an integration are each described as **In development**, with their evidence and limitations, until a release candidate is verified, and each is assessed separately (OQ-5 B).

**Preliminary list of affected pages (Observation, by text search only; not an impact assessment).** Pages that mention Codex, `--agent`, or "Claude Code" as the only agent: `getting-started/first-story`, `getting-started/installation`, `getting-started/new-project`, `guides/ai-agents`, `reference/agent-integrations`, `reference/cli`, `reference/glossary`, `reference/platforms`, `reference/project-structure`, `reference/troubleshooting`, `studio/index`, `studio/terminals`. Pages that mention Preview (possibly affected by v3/003 once committed): `getting-started/new-project`, `reference/cli`, `reference/troubleshooting`, `studio/index`, `studio/knowledge`. Story 004's release-dependency record holds about nine statements triggered by "Integration added". The actual assessment is FR-034's.

**Landing coordination point (Inference).** Landing AC-042 requires the release-dependent statements to be "present unchanged" after the switch. That holds for a byte-identical baseline. A later Documentation update that changes "Integration added" statements is the event those triggers anticipate, so Landing has to evaluate AC-042 at the switch against the baseline release. This is Landing's matter. It is stated for the Product Owner to relay in [landing-handoff.md](./landing-handoff.md).

## 5. Product package and the root `docs/` folder

**Verified.**

- The package descriptor lists `docs` among the package's `files` (`tools/distribution/contract/descriptor.json`), but assembly is **inventory-driven**: only entries of the inventory's `documentation` component are copied, each from its declared canonical source (`tools/distribution/src/assemble.ts`). The inventory has 209 entries; its only documentation entry is `docs/preparing-an-existing-project.md`.
- `docs/openai-codex.md` (Story v3/002's user guide, linked from the repository `README.md` and from `product/agent-integrations.md`) is **not** in the inventory, so it is not in a package built from the current contract. `README.md` is not packaged either.
- A new top-level directory or workspace is not packaged unless the inventory names it; exclusions additionally cover `knowledge`, Sandbox, tests, fixtures and development tools.

**Consequences.** Brief T-1's premise "the root `docs/` folder is shipped in the product package" is imprecise: the folder holds both a packaged document and an unpackaged one, and the contract, not the folder, decides. Placing the public Documentation outside `docs/` remains right: it keeps the product package's documentation component, governed by the distribution contract, separate from the presentation deliverable.

**Observation O-2 (not investigated to a conclusion).** Whether `docs/openai-codex.md` was meant to be packaged is not established. Story v3/002 FR-021 names "the README and the package's user-facing statements", and its acceptance (AC-027) cites `PLATFORMS.md`. Registered as Issue `Q-034` (`Open`) at the Product Owner's direction (OQ-12 A). It is not resolved in this Story.

## 6. Toolkit inconsistencies handed off by Landing Story 004

Fifteen items (plus five Skill-versus-Core differences and stale lines found earlier). Assessment:

| Items | Where | Relation to this Story |
|---|---|---|
| 1 to 13 | `knowledge/fundamental/product/` (agent integrations, adoption, validation, initialization, methodology updates, CLI, Studio, visual world) | **Not in scope.** They are inconsistencies inside Fundamental or between Fundamental and code. The Documentation already followed the implementation evidence in each case, so no imported page is wrong because of them. Correcting Fundamental is documentation maintenance (`AGENTS.md` §5, §10). Once impact detection exists (FR-015 to FR-017), each Fundamental correction lists the pages that declare the corrected file, which is the right moment to recheck them |
| 14 | `DEVELOPMENT_METHODOLOGY.md.resource` (a distributed methodology resource) | **Not in scope.** A methodology resource changes only with methodology authorization (`AGENTS.md` §6 Independent versioning) |
| 15 | `PLATFORMS.md` (a packaged statement) vs `product/distribution.md` | **Not in scope**, but relevant: the public Platforms page and the packaged `PLATFORMS.md` describe the same facts. The page declares `PLATFORMS.md` as a source (FR-015) so that a correction there reaches the page |

Registered as Issue `Q-033` (`Open`) at the Product Owner's direction (OQ-12 A). It is resolved outside this Story; impact detection will connect each correction to the pages that declare the corrected file.

## 7. Toolkit facts the specification relies on

| Fact | Source | Kind |
|---|---|---|
| The Toolkit's product is one local npm package `rdd-toolkit`, `private`, `0.0.0`, unpublished; removing `private` is the Product Owner's act at publication | [`product/distribution.md`](../../../../fundamental/product/distribution.md) | Recorded |
| Workspaces: `apps/*`, `packages/*`, `tests/reporter`, `tools/methodology`, `tools/migration-fixtures`, `tools/distribution` | root `package.json` | Verified |
| Development tooling already reads Git state read-only (`git rev-parse HEAD`, `git status --porcelain`) to bind evidence | `tools/distribution/src/gate.ts` | Verified |
| Studio parses Markdown with `micromark` 4 and `mdast-util-from-markdown` 2 directly; `remark-parse` and `remark-gfm` are not dependencies of any workspace | `apps/studio/package.json` | Verified |
| Test gates: affected checks, Onion for commits, full `npm test` before push, release checks for actual product releases | `AGENTS.md` §7, `TEST_METHODOLOGY.md` §5 | Recorded |
| Roadmap Step 12 "Public Documentation" (Human + AI) precedes Step 13 security and license review and Steps 15 to 16 public releases (Human) | `RDD-TOOLKIT-ROADMAP.md` | Verified |
| The v3 Issue registry runs from `Q-003` to `Q-032`; no record anywhere uses `Q-033`, so it is the next free identifier | [`ISSUES.md`](../../ISSUES.md) | Verified |

## 8. Limitations of this discovery

- No test of either repository was run. Landing's consumer behavior is read from source, not executed.
- The navigation conversion was not attempted; its feasibility is inferred from `hierarchy.ts` (135 lines of data) and Landing's `artifact.ts` adapter, which already maps the draft schema to Landing's `Hierarchy`.
- The affected-page list in section 4 is a text search, not an assessment.
- npm's integrity value for a packed tarball and the determinism of repeated packing were not tested.

## 9. Why `rdd validate` does not apply to this repository

Investigated on 2026-12-16 at the Product Owner's request (clarification 6). Nothing was initialized, adopted or restructured.

**Finding (Verified).** `node apps/cli/bin/rdd.js validate`, run at the repository root, stops with "the working directory is not an initialized RDD project" and exit status 1. This is the documented behavior ([`product/project-validation.md`](../../../../fundamental/product/project-validation.md), case 1 "Not an initialized project").

1. `rdd validate` reads a project only through its Toolkit manifest, `.rdd/manifest.json`, which records the methodology version that selects the record-contract set. The repository has no `.rdd` directory.
2. The repository is where the Toolkit is developed, not a project initialized by it. Its methodology was installed by hand as the **development copy** at Roadmap Step 03, before `rdd init` existed. It is maintained independently of the distributed copy in `packages/methodology` ([`methodology/installed-methodology.md`](../../../../fundamental/methodology/installed-methodology.md)).
3. Running `rdd init` or `rdd adopt` here would write a manifest and integration files. That would change the repository's structure, and could disturb the development copy's governance or the distribution tests that use the repository as a source. The Product Owner directed that this not be done.

**Consequence.** The RDD Core self-validation rule applies "when it is available". It is not available here, so each stage of this Story reports what was checked instead (spec FR-053).

**Repository-native checks available, and what each shows.**

| Check | What it covers | Result at Specify (revision 2) |
|---|---|---|
| `node tools/methodology/dist/cli.js verify --development-copy --include-templates` (read-only; the repository's own methodology tool) | That the governing documents and Skills of the development copy equal the distributed methodology `2.2.0`. This shows the governing documents were not changed by this Specify | Exit 0, "1 difference (informational)": `AGENTS.md`, the known difference in its sections 2 and 6 recorded in `installed-methodology.md`. No other difference |
| Core's record readers applied directly to the changed records (`readStoryHub`, `readVersionHub`, `readRegistry` from `packages/core/dist/records/documents.js`, with the `2.2.0` contract set from `packages/methodology`), through a read-only script in the session's scratch area | Contracts C1, C7 (this Story's hub), C2, C6, C9 (`v3.md`) and C3 (`ISSUES.md`). These are the same readers `rdd validate` and Studio use, but **this is not an execution of `rdd validate`**: no manifest, no layout rules, no structural findings | See the spec's stage report in the hub. The built `dist` present in the working tree was used and not rebuilt |

**Unverified.** The structural layout rules of `rdd validate` (`layout-*` findings) and its other checks were not run on this repository, because they cannot be without a manifest. Manual inspection of the records is not reported as a validation.

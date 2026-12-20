# 004-public-documentation-ownership-and-presentation-release — Specification

**Revision 2, 2026-12-16.** Revision 1 was reviewed by the Product Owner, who decided the twelve Open Questions and gave seven clarifications; this revision applies them ([§15](#15-revision-log)).

Companions:

- [research-notes.md](./research-notes.md): the start record, verified handover evidence, Landing's consumer interface, the Codex analysis, and why `rdd validate` does not apply to this repository;
- [architecture-proposal.md](./architecture-proposal.md): the proposed architecture and the governance texts as approved or revised;
- [landing-handoff.md](./landing-handoff.md): the concise handoff for Landing.

**Authority.** The Landing briefs state consumer requirements; they authorize nothing in this repository. This specification is written under the Toolkit's constitution and RDD Core. `PRODUCT_METHODOLOGY.md` is empty at Specify, so no product obligation applies to this Story until the approved obligations are adopted at the start of Implement (FR-041). No Show-Runner is configured.

## 1. Overview

The Toolkit takes ownership of the public Documentation of RDD and RDD Toolkit, which the Landing website authored in its Story 004. The Documentation becomes a dedicated Toolkit deliverable:

- with one editable source, outside Fundamental Knowledge and outside the product package;
- kept true by the Toolkit's lifecycles;
- checked by a Toolkit-owned validator;
- delivered to Landing as an immutable, identified **presentation release**.

The first release is a **migration baseline**: Story 004's content, byte for byte. It is permanently internal and exists so that Landing can prove migration equivalence. The first **Toolkit-owned** content is a separately identified Documentation update. It brings the content in line with the reconciled, committed product state, and clearly distinguishes development-state functionality from functionality verified in a released or installable product. The update is prepared for a public-presentation decision, which the Product Owner takes separately, on its evidence.

## 2. Problem Statement

- **Two owners, drifting facts.** The website authors statements about a product it does not own. The Codex integration shows the cost:
  - Story v3/002 reconciled it on 2026-12-16;
  - the Documentation, written against the v2 release revision `b1ee83d`, states Codex as **Not available**.
- **No release identity.** The Toolkit has no tags and reports `0.0.0`. It has no way to hand an approved, immutable set of artifacts to a consumer.
- **Two conflicting requirements.** Landing's switch needs a byte-identical import, but the public must only see accurate content.
  - Folding the correction into the import would destroy the migration evidence.
  - Approving the import for public presentation would publish stale facts.
- **A blocked consumer.** Landing Story 006 is paused before its slice 7 until a conforming T-1 release exists.

## 3. Goals

- **G-1 One source.** One editable source of the public Documentation, in the Toolkit, with its authority relation to Fundamental stated.
- **G-2 Verifiable import.** An import Landing can verify: byte-identical content and media, and navigation that derives the same model.
- **G-3 Currency without memory.** A Toolkit-owned format contract, validator, asset inventory and impact detection, running in the ordinary gates, so that keeping the Documentation current does not depend on memory.
- **G-4 Release mechanism.** A presentation release mechanism with:
  - explicit release identity and ordering;
  - separately recorded described, producing and assembling revisions;
  - artifact identity, immutability and carry-forward;
  - kinds and approvals;
  - consistency under failure;
  - compatibility with Landing's adoption interface, and room for T-2 to extend it.
- **G-5 Both migration requirements.** An immutable, permanently internal baseline satisfies migration equivalence. A separately identified update is accurate and alone is prepared for public presentation.
- **G-6 Governance as approved.** The approved governance changes are recorded here and applied through their authorized processes during Implement.
- **G-7 Nothing else changes.** Every existing distribution guarantee, publication restriction and Release Blocker stays unchanged.

## 4. Scope & Out of Scope

### In scope

1. The deliverable: the top-level workspace `public-documentation/`, and its authority relation to Fundamental and to the root `docs/` folder.
2. The import of Landing Story 004's reconciled Documentation, with import evidence:
   - 40 pages and one media file;
   - the navigation data, converted mechanically;
   - the authoring guide, moved.
3. Documentation format contract version 1, the validator, the asset inventory, and their place in the test gates.
4. Impact detection: per-page source declarations and a read-only check. A page's sources are recorded as verified only after its accuracy has been explicitly verified.
5. The Documentation package and its artifact identity.
6. The presentation release mechanism:
   - the manifest contract, kinds and approvals;
   - release identity and ordering;
   - the described-product, producing and assembling revisions;
   - release directories and the committed ledger;
   - integrity, immutability and carry-forward;
   - refusals and consistency under interruption;
   - handover as files, and extension points for T-2.
7. The migration-baseline release, the currency assessment, the first Documentation update release, and the preparation of a public-presentation approval request. The approval itself is a separate Product Owner decision.
8. Governance, recorded here and applied during Implement:
   - the approved constitutional amendments;
   - the Product Methodology obligations, through `/rdd-reconcile-methodology`;
   - the Fundamental description and tag, at Reconcile.
9. Registering Issues `Q-033` and `Q-034` (done at Specify; they are not resolved in this Story).
10. The Landing handoff: AC-042 timing, and the final list of contract differences before Landing adopts the baseline.

### Out of scope

- **T-2:** the presentation package, appearance export, snapshot and components contracts, the values of `studioBuiltFrom`, and any change to Studio's page. T-1 only reserves their names and proves carry-forward with a test fixture.
- **Publication:**
  - npm publication of anything;
  - a public repository release;
  - product release authorization;
  - Roadmap Steps 13 to 18;
  - the npm scope reservation.
- **Landing's own work:** its rendering, URLs, design, accessibility of rendering, adoption commands, tests, records and acceptance criteria. This Story writes nothing to the Landing repository or the evidence directory.
- **Content work beyond the currency update:**
  - changing the content's meaning beyond that update;
  - a comprehensive editorial review;
  - the VoiceOver check that Story 004 did not verify.
- **Resolving the registered Issues:** `Q-033` (the 15 Toolkit inconsistencies handed off by Landing) and `Q-034` (Observation O-2).
- **Neighboring Toolkit material:** any methodology resource change, and consolidating the root `docs/` guides into the public Documentation.
- **Protected state:** settling, withdrawing or reinterpreting any Release Blocker; changing the product package, its contract or its `private` safeguard.
- **Product code:** changes in `apps/` and `packages/`.
- **Repository restructuring:** initializing, adopting or restructuring this repository so that `rdd validate` can run (FR-053).

## 5. User Stories

- **US-1 Toolkit Product Owner:** I own one source of the public Documentation and decide every availability term and every public-presentation approval on evidence. I can see exactly which product revision each release describes.
- **US-2 Toolkit agent working on a Story or Bug Fix:** when my change touches a fact that a public page restates, a check tells me which pages are affected. The validator tells me whether my update is well-formed, and the obligations tell me when it is due.
- **US-3 Landing maintainer:** I adopt a named release from files and verify its integrity, coherence, eligibility and compatibility mechanically. I can tell which release is newer without asking.
- **US-4 Public reader:** what the website states about RDD Toolkit is true of the product state it describes. It tells me plainly what is only in development, as opposed to verified in a released or installable product.
- **US-5 T-2 author:** I add a presentation artifact to the same release mechanism without redesigning identity, ordering, revisions or carry-forward.

## 6. Functional Requirements

### 6.1 Start record and boundaries

- **FR-001 Start record.** The Toolkit source state is recorded at Specify ([research notes §1, §2](./research-notes.md#1-toolkit-source-state-at-specify-start-record)). It is re-established when Implement starts and again before each release is produced. Each record contains:
  - local `HEAD`, and the remote revision or the recorded limitation;
  - tags and the methodology version;
  - Release Blocker statuses and the state of every v3 Story;
  - the Landing repository's `HEAD` and working-tree state;
  - the 43 handover digests, checked against the evidence copy.

  Each record states its differences from the previous one.
- **FR-002 Landing and evidence are read-only.** This Story writes nothing in the Landing repository or in the durable evidence directory. The import reads the evidence copy once. No Toolkit test, gate or tool reads either location, and every fixture lives in the Toolkit.

### 6.2 The deliverable

- **FR-003 One editable source.** The public Documentation lives in the top-level workspace `public-documentation/`, package name `@rdd-toolkit/public-documentation` (OQ-1 A). That workspace holds:
  - the pages, navigation data and media;
  - the authoring guide and the source declarations;
  - the validator and the asset inventory.

  No second editable copy exists in the Toolkit.
- **FR-004 Not in the product package.** No file of the deliverable, the release tooling or any release enters the `rdd-toolkit` package. This Story does not change the distribution contract. A guard fails if any such path enters the package inventory or a packed product.
- **FR-005 Authority relation.** Fundamental Knowledge and implementation evidence are authoritative. The public Documentation restates verified facts and is corrected where it disagrees with them. The root `docs/` guides remain documents governed by the distribution contract, and a public page that restates one declares it as a source (FR-015). The authoring guide states this relation.

### 6.3 Import (migration baseline content)

- **FR-006 Byte-identical content and media.** The 40 Markdown pages and the media file are imported byte for byte from the durable evidence copy. Their digests are checked against the handover list (`61c3d078…8688`) before the import and again after it.
- **FR-007 Mechanical navigation conversion.** Landing's `hierarchy.ts` is converted mechanically into the navigation data of the format contract (FR-011). The model derived from the converted data equals the model derived from `hierarchy.ts` in:
  - the site name, the home page and its reader entry points;
  - each of the 44 URLs, with its title or label, description and reading order;
  - written state, status and overviews;
  - the content-file mapping.
- **FR-008 Authoring guide.** Landing's `apps/landing/content/README.md` is moved and changed only where its new location requires. Each changed line is listed with its reason.
- **FR-009 Import evidence.** The Story records:
  - every imported file with its SHA-256, equal to the handover's;
  - the conversion method and the equality result;
  - the authoring guide's changes;
  - a mapping of brief T-1 §7 items 1 to 7 to Toolkit evidence, for Landing.
- **FR-010 Isolated import.** The imported files are unchanged between the import and the baseline release's source revision. Every later content change is a separate, identifiable change.

### 6.4 Format contract, validator, asset inventory

- **FR-011 Format contract version 1.** A versioned contract document in the deliverable defines:
  - **content syntax:** CommonMark with GFM, as parsed by `remark-parse` 11 and `remark-gfm` 4; no HTML, MDX or frontmatter; authored `{#identifier}` section identifiers; root-absolute `/docs/…/` links; the reserved block kinds `terminal`, `template`, `agent`, `output` and `visual`; the `visual` placeholder fields; the four callout kinds; no task lists;
  - **navigation data:** the `documentation.json` schema (`formatVersion`, `methodologyVersion`, `navigation`, `files`);
  - **media rules;**
  - **interfaces:** the validator's input, and the `Problem` and `Placeholder` shapes;
  - **compatibility:** version 1 is closed. Any change to the set of accepted inputs or to their meaning is a new major version.

  The contract document also lists every difference from Landing's draft shapes for Landing (FR-052).
- **FR-012 Validator.** `validate(input) → Problem[]`:
  - refuses exactly the cases of rules V-01 to V-37 ([handover §3](../../../../../../rdd_toolkit_landing/knowledge/ongoing/v1/stories/006-toolkit-integration-and-single-source-of-truth/handover-inputs.md#3-validator-rules-at-story-004s-closure-t-1-format-version-1), restated in the contract);
  - reports every problem in one run, each with its rule, its file and, where it has one, its line, in a deterministic order;
  - depends only on its input;
  - is Node-only ESM, with its parser dependencies declared at exact versions.
- **FR-013 In the gates.** The validator runs in the Toolkit's ordinary test gates (affected checks, Onion, pre-push). It passes on the current content, and has an accepting fixture and one refusal fixture per rule.
- **FR-014 Asset inventory.** `assetInventory(input) → Placeholder[]` lists every `visual` block in reading order. Each entry has `id`, `kind`, `purpose`, `shows`, `caption` and `alt`, the page URL, the content file, the line of the opening fence, and the section.

### 6.5 Impact detection

- **FR-015 Source declarations.** Each page declares the Toolkit sources it restates:
  - Fundamental files and packaged statements;
  - `docs/` guides and methodology resources;
  - the modules behind commands and record formats.

  A page with no sources has an explicit empty list with its reason. Declarations live outside the page content, so the baseline's bytes are untouched, and they are not part of the shipped package. For each declared source, the record holds the digest of the source as it was when the page was last explicitly verified against it. The import records the digests at the content's evidence revision, `b1ee83d` (OQ-9 A).
- **FR-016 Impact check.** A read-only command lists, per page, each declared source that changed since the page was last verified, or that no longer exists. It reports in human-readable and machine-readable form, with an exit status that distinguishes "none" from "some", and it writes nothing.
- **FR-017 Explicit verification of page accuracy.** A page's recorded digests change only through an explicit, separate act. That act:
  - is performed after the page's statements have been checked against the current sources and found accurate, or corrected;
  - names the page;
  - cites the Story or fix record where that check is recorded;
  - is made page by page, never as a bulk acceptance of changed source bytes.

  The check, the validator and the release tool never change the recorded digests.
- **FR-018 Completeness.** A gate fails when a page has no declaration, or when a declaration names a path that does not exist.

### 6.6 Documentation package

- **FR-019 Contents.** The package holds:
  - `documentation.json`, `content/**.md` and `media/**`;
  - `LICENSE`, and any third-party notice its declared dependencies require;
  - `rdd-artifact.json`;
  - the module that exports `validate` and `assetInventory`.

  It holds nothing else: no tests, no fixtures and no source declarations.
- **FR-020 Package safety.**
  - No lifecycle scripts (`preinstall`, `install`, `postinstall`, `prepare`, `prepack`, `postpack`), no `bin` and no `bundleDependencies`.
  - Tarball entries are only regular files and directories under `package/`, with no link or device.
  - Dependencies are declared at exact versions.
  - No server, network, shell or agent capability, and no file access beyond the data passed in.
- **FR-021 Artifact identity.** `rdd-artifact.json` holds `package`, `version`, `producedBy { release, commit }` and `contracts`. It is written once, when the artifact is produced, names the producing release, and is never changed.
- **FR-022 Artifact versions.** The package follows semantic versioning (OQ-3 A):
  - **major:** the `documentationFormat` major;
  - **minor:** any change to content or navigation;
  - **patch:** a packaging-only change, with identical `content/`, `media/` and `documentation.json`.

  A version is produced once and never reused for different bytes. It is independent of the Toolkit version (`0.0.0`) and of the methodology version.

### 6.7 Presentation releases

- **FR-023 Manifest contract version 1.** A contract document defines `manifest.json` with these fields:
  - `manifestVersion`, `release`, `kind` and `publicPresentationApproval`;
  - `productRelease` (FR-026);
  - `source { commit, tag, clean }`;
  - `methodologyVersion`;
  - `contracts`: the union of the artifacts' contracts, plus `manifest`;
  - `artifacts[]`, each with `kind`, `package`, `version`, `file`, `integrity` and `producedBy`.

  Every non-local release satisfies Landing's gates 2 to 7 and coherence rules 1 to 4, as recorded in research notes §3. Any addition beyond Landing's approved consumer contract is proposed through the Landing handoff and emitted only after Landing has adopted it (FR-052).
- **FR-024 Kinds and their preconditions.**
  - **Local integration artifacts (`local`):** any working state, identified in their own namespace. They are never entered in the ordered sequence, never approved, and never handed over as presentation candidates.
  - **Non-local releases, `internal`:** produced from a committed, clean revision whose authorized tag points at that commit, after the validator passes, with the Product Owner's recorded approval of the release.
  - **Non-local releases, `public-presentation`:** everything `internal` requires, plus:
    - the Product Owner's separate, explicit public-presentation decision with a decision reference;
    - the currency assessment (FR-035);
    - the inherited pre-publication source verification (FR-050).

  An internal approval or a tag never implies public presentation.
- **FR-025 Release identity and ordering contract.**
  - Ordered releases are named `presentation-<n>`, where `n` is 1, 2, 3 and so on, with no leading zero and no suffix (OQ-3 A). The authorized Git tag has the same name.
  - Each new identity is exactly one greater than the last one the ledger records, consumed or abandoned (FR-048).
  - An identity is never reused.
  - The numeric order of identities and Landing's comparator (`localeCompare` with numeric collation) always agree.
  - The tool refuses any other identity.
- **FR-026 `productRelease`.** The manifest's `productRelease` names the product state the release's content describes, in the form `<label>@<40-hex revision>`:
  - `<label>` is the Knowledge version name (`v2`) when that version's hub reads `Released` at that revision;
  - `<label>` is `<version>-development` (for example `v3-development`) when the version is still `In Development` there.

  The label distinguishes development from released states (OQ-4 B), and the revision is exact. The value is derived from recorded facts and never invented. It fits Landing's approved interface, which requires a non-empty string.
- **FR-027 Layout.** A committed releases root holds one directory per release (OQ-2 A). Each directory holds exactly `manifest.json` and the tarballs it names. The ledger is kept outside every release directory.
- **FR-028 Integrity.** `integrity` is npm's `sha512-<base64>` of the exact tarball bytes. It equals the value npm records when it installs that tarball.
- **FR-029 Immutability and carry-forward.**
  - A produced release directory, manifest or tarball is never modified.
  - A carried-forward artifact is copied byte for byte from its producing release, and its digest is checked before inclusion.
  - It keeps its `version`, `file`, `integrity` and `producedBy`, and is never rebuilt.
- **FR-030 Refusals.** The tool refuses, reports every reason at once and writes nothing, when:
  - validation fails;
  - for a non-local kind, the source is uncommitted, unclean or untagged, or the tag does not point at it;
  - the identity breaks FR-025;
  - the releases root and the ledger disagree, for example a directory without a ledger entry (FR-048);
  - a required approval record is missing;
  - `contracts` would not equal the union;
  - an artifact version would be reused with different bytes;
  - a carried-forward artifact differs from its producing release;
  - a package-safety rule (FR-020) is broken;
  - for `public-presentation`, declared sources have changed between the described revision and the source revision and the currency assessment does not cover that change.
- **FR-031 Ledger.** A committed, append-only record lists every identity in order. Each entry holds:
  - the identity, kind and status (`produced` or `abandoned`, with the reason);
  - the release source commit and tag;
  - the described product revision and `productRelease` (FR-046);
  - each artifact with its `producedBy` (release and producing revision) and integrity;
  - the approvals, with their decision references;
  - the migration-baseline marker.

  Earlier entries never change.
- **FR-032 Handover and side effects.** A release is handed over by copying its directory as files, without any registry, network or repository access. The release tool:
  - makes no network access;
  - makes no Git mutation of any kind (no commit, tag, push, branch, stash or configuration change);
  - reads Git state read-only;
  - publishes and deploys nothing.
- **FR-033 T-2 extension.** The manifest contract reserves, by name only:
  - the artifact kind `presentation`;
  - the contracts `appearance`, `snapshot` and `components`;
  - the optional field `studioBuiltFrom`.

  Carry-forward of a second artifact kind, and the union rule, are proven with a test fixture. No presentation package is created.
- **FR-046 Three revisions.** For every release, the ledger records three revisions separately, which may differ:
  - (a) the **described product revision**: the exact revision whose product state the content was verified against;
  - (b) each artifact's **producing revision**, `producedBy.commit`;
  - (c) the **release source revision**, `source.commit`: the revision from which the release was assembled and approved.

  They are distinct in, for example:
  - the migration baseline: (a) `b1ee83d`, while (b) and (c) are the import's tagged revision;
  - a Documentation-only release that carries another artifact forward;
  - an approval-only carry-forward release: (a) and (b) are those of the carried artifact, and (c) is the revision holding the approval.

  `productRelease` carries (a) in the manifest (FR-026). The record never relies on a version label alone, or on the packaging commit.
- **FR-047 Production sequence and Product Owner checkpoints.** Producing a non-local release follows this sequence, and Plan names a Product Owner checkpoint for each step:
  1. committing the clean source state;
  2. creating the authorized tag;
  3. authorizing the production run;
  4. committing the generated release directory and ledger entry in a later commit.

  A release's source revision never contains its own artifacts or ledger entry, so there is no circular dependency. The next release's source revision contains every earlier release and ledger entry.
- **FR-048 Consistency under failure.**
  - A refusal writes nothing and consumes no identity.
  - Production builds the release outside the releases root, verifies it, moves it into place under its final name in one step, and then appends the ledger entry, which is the commit point.
  - If interrupted, production leaves either nothing, or an incomplete state that the tool detects and refuses to pass until it is either completed against the recorded inputs or recorded as `abandoned`.
  - An abandoned identity is never reused.
  - A partially written directory never appears under a release's final name.
  - The implementation stays as simple as the repository's scale allows.

### 6.8 Migration baseline, currency, and public presentation

- **FR-034 Migration-baseline release.** The first ordered release:
  - is `internal`;
  - contains the imported content exactly, at the Documentation package's first version;
  - has the `productRelease` `v2@b1ee83d6d0448f24338e78cd1d661ecf8013a57a`;
  - is marked as the migration baseline in the ledger.

  It is **permanently internal** and never eligible for public presentation (OQ-7 A). No later decision can make it eligible.
- **FR-035 Currency assessment.** Before a release is proposed for public presentation, an assessment runs from the content's verified basis to the release's described product revision. It finds affected pages through impact detection and a review of the changes in between. It lists every affected page and statement with its evidence and outcome: updated, or unaffected with the reason. Uncommitted work is not evidence.
- **FR-036 First Documentation update.** Within this Story (OQ-6 A), a separately identified release carries a new Documentation version. That version updates every statement the assessment finds, from `b1ee83d` to its described product revision, including whatever committed Story v3/003 changed.
  - **Separate assessments.** OpenAI Codex and adding an agent integration to an initialized project (both from Story v3/002) are each assessed separately, against their own evidence.
  - **Term.** Each is described as **In development** until a release candidate that includes it has been verified (OQ-5 B). The description states that the functionality is implemented in the reconciled development state, gives the actual verification evidence and how it was obtained, and states the outstanding limitations.
  - **Definition.** The definition of the term *In development* is refined to cover this case. The exact wording is approved by the Product Owner during Implement (BR-07).
  - **Instructions.** Pages give no runnable instructions for an In development capability unless the approved wording says otherwise.
  - **Validity and permanence.** The validator passes. No baseline URL or section identifier is removed or renamed without the Product Owner's decision.
- **FR-037 Release-dependent statements.** Where the update changes a statement that Landing Story 004 recorded as release-dependent, the change cites its trigger and its evidence. All other such statements stay unchanged.
- **FR-038 Freeze rule.** From the import onward, corrections to the Documentation are made only in the Toolkit. The import's revision is recorded as the start of the freeze, for Landing's verification.
- **FR-039 Evidence from the import onward.** Every content change after the import cites its Toolkit evidence (path and revision) in the Story or fix record that makes it.
- **FR-049 Development versus released or installable.** Wherever the public Documentation describes functionality, it distinguishes:
  - functionality present only in the reconciled development state;
  - functionality verified in a released or installable product.

  The Platforms page states that distinction and the product state the Documentation describes.
- **FR-050 Public-presentation approval request.** Within this Story, the updated content is prepared for a public-presentation decision (OQ-8 A, conditional). An approval request is written that states:
  - the release and its described product revision;
  - the currency assessment;
  - the inherited pre-publication source verification (Landing Story 004 FR-036), performed against the latest remote revision or with its limitation recorded;
  - the editorial status: Story 004's selective acceptance, **not** a comprehensive editorial review or publication readiness;
  - the publication restrictions, and that `RB-003`, `RB-004` and `RB-005` are open;
  - that a public-presentation approval is **not** npm publication, public repository authorization or product release authorization.

  The approval is a separate, explicit Product Owner decision taken on that evidence; it is not granted by this specification. A `public-presentation` release is produced only after that decision, never automatically.

### 6.9 Governance

- **FR-040 Constitutional amendments.** As decided under OQ-10 B ([architecture proposal §6.1](./architecture-proposal.md#61-agentsmd-constitutional-amendments-oq-10)):
  - the §2 and §3 additions are approved as proposed;
  - the §6 invariant is approved in principle and redrafted per the Product Owner's clarification, separating:
    - public Documentation and presentation release archives, which are excluded from the product distribution;
    - browser-consumable presentation interfaces, which expose no real machine capability;
    - shared presentation implementation, which may build Studio and be bundled in its distribution;
    - release tooling, which is separate from runtime product functionality.

  Nothing in it prevents T-2's shared package from being consumed by Studio, and Distribution integrity, Local-first, Version control independence and Sandbox isolation are preserved. The amendments are applied during Implement, before the first release. The redrafted §6 text is applied only once the Product Owner confirms its exact wording.
- **FR-041 Product Methodology obligations.** PM-1 and PM-2, approved in principle and revised per the clarification ([architecture proposal §6.2](./architecture-proposal.md#62-product_methodologymd-through-rdd-reconcile-methodology-oq-11)), are adopted through `/rdd-reconcile-methodology` at the beginning of Implement (OQ-11 A), with the Product Owner's approval of the final text in that process.
  - **No new stage.** They introduce no lifecycle stage and keep the Story, Documented Fix and Direct Fix boundaries.
  - **Bootstrap.** PM-1 activates only once the deliverable, the validator and the impact check exist in the repository. Before that, it requires nothing that is unavailable, including in this Story's own early slices.
- **FR-042 Fundamental.** Reconcile writes, from implemented evidence:
  - `knowledge/fundamental/product/public-documentation.md`, the tag for later Stories;
  - the technical, workspace and testing descriptions;
  - the update to the Fundamental index.

  No page content goes into Fundamental.
- **FR-051 Final assessment at Reconcile.** After Reconcile has updated Fundamental, this Story runs a final impact check and currency assessment, because Reconcile's own Fundamental changes are declared sources of public pages.
  - Pages affected by those changes are re-verified, and updated where needed, and the validator is run.
  - Their digests are refreshed only after explicit verification (FR-017).
  - Reconcile does not complete while an affected page is unverified.

  PM-1 requires the same final step of every Story that touches declared sources.

### 6.10 Preservation, coordination and validation

- **FR-043 Distribution guarantees.** The product package's contents, contract, `private` safeguard and unpublished state are unchanged. The existing distribution checks pass on the final tree.
- **FR-044 Release Blockers and publication restrictions.** No Release Blocker status changes. Every release's content keeps the publication restrictions:
  - no runnable installation command while the Toolkit is unpublished;
  - existing-project migration described as experimental while `RB-005` is open;
  - nothing planned or experimental described as available.

  A Toolkit check enforces the first two mechanically.
- **FR-045 Product invariants.**
  - No product code (`apps/`, `packages/`) changes in this Story.
  - Outside Working Tree Review, the product still never runs Git, and release tooling reads Git state read-only.
  - Methodology `2.2.0` is not changed. The Documentation states the methodology version it describes.
- **FR-052 Landing handoff.**
  - At Specify, a concise handoff ([landing-handoff.md](./landing-handoff.md)) states that Landing's AC-042 is to be evaluated against the immutable migration baseline, and lists the contract differences known so far.
  - Before Landing adopts the baseline, a final list of format and manifest contract differences is handed over.
  - Landing keeps its authority over its own requirements, implementation and acceptance criteria. Nothing in the Landing repository is modified.
- **FR-053 Record validation in this repository.** `rdd validate` does not apply to this repository ([research notes §9](./research-notes.md#9-why-rdd-validate-does-not-apply-to-this-repository)). The repository is not initialized, adopted or restructured to make it run.
  - Each stage report states which repository-native checks ran on the records it changed, with their results.
  - Each stage report states what remained unverified.
  - Manual inspection is never reported as an execution of `rdd validate`.

## 7. Business Rules

- **BR-01 One editable source.** At every moment, each public page has exactly one editable source: Landing's before the import, the Toolkit's from the import onward (FR-038).
- **BR-02 Release, not revision.** Consumers present releases, never a working tree or an arbitrary commit.
- **BR-03 Immutability.** Released tarballs and manifests never change, and ledger entries are only ever appended. A release's kind cannot change: approving artifacts for public presentation produces a new release that carries them forward, or the update is produced directly as `public-presentation` after the decision.
- **BR-04 Ordering.** Production order, ledger order and Landing's comparator always agree.
- **BR-05 Public presentation is a decision, never a consequence.** No tag, internal approval, successful validation, migration need or approval request ever implies public presentation. Public-presentation approval is given release by release, on accuracy evidence.
- **BR-06 The baseline is permanently internal.**
- **BR-07 Availability terms are the Product Owner's.** A term, its definition or a publication restriction changes only on authoritative evidence and the Product Owner's decision.
- **BR-08 Permanence.** Page slugs and section identifiers are treated as permanent once published. Removing or renaming one requires the Product Owner's decision and coordination with Landing.
- **BR-09 Fundamental wins.** Where a public page disagrees with Fundamental or with implementation evidence, the page is wrong until evidence shows otherwise.
- **BR-10 Serialized release identities.** Only one producer allocates release identities at a time, against the agreed shared branch. In distributed work, the Orchestrator allocates them.
- **BR-11 Approval scope.** A public-presentation approval authorizes showing the named artifacts on the public website and nothing else. It is not npm publication, public repository authorization or product release authorization.
- **BR-12 No Git mutation by tooling.** Commits, tags and pushes are made by the Product Owner, or under the Product Owner's explicit authorization, at the checkpoints of FR-047.

## 8. Non-Functional Requirements

- **NFR-01 Local and offline.** Validation, impact detection, packing and release production need no network and no account.
- **NFR-02 Determinism.** The validator, the asset inventory and the impact check give identical output for identical input. Release production records every input it used. Byte-reproducible packing is desirable, but nothing may depend on it: carry-forward copies bytes (FR-029).
- **NFR-03 Clear failures.** Every refusal names the rule, the file or field, and the expected and found values.
- **NFR-04 Privacy and safety of artifacts.** A release contains no absolute local path, user name, e-mail address, credential or Landing-internal record. A scan of every tarball enforces this.
- **NFR-05 Licensing.** The package carries the MIT `LICENSE`. Every third-party dependency is MIT-compatible, and its notice obligations are met.
- **NFR-06 Platform.** The tooling runs on the repository's declared Node.js range on macOS, the primary platform.
- **NFR-07 Gate cost.** The validator and the declaration checks add no more than a few seconds to an affected-checks run on the imported content. Plan sets the measured budget.
- **NFR-08 Simplicity.** The release mechanism uses the simplest design that meets FR-046 to FR-048 at this repository's scale: a handful of releases, small tarballs, and one producer at a time.

## 9. Acceptance Criteria

- **AC-001** (FR-001) The start record exists in the research notes with every listed item. Implement's start, and each release's production, record the re-established state and its differences.
- **AC-002** (FR-002) At Reconcile, the Landing repository's `HEAD` and working-tree status, and the evidence directory's `SHA256SUMS` check, are the same as in the start record. Any change Landing made itself is attributed to Landing. No Toolkit test, gate or tool references either location; the only read is the documented import.
- **AC-003** (FR-003, FR-005) `public-documentation/` is the only editable copy, and no page, navigation data or media copy exists elsewhere in the Toolkit. The authoring guide states the authority relation.
- **AC-004** (FR-004, FR-043) A product package built from the final tree passes the existing distribution verification, and its file list contains no path of the deliverable, the release tooling or a release. The distribution contract files are unchanged by this Story, and `private` is still set. A guard test fails when such a path is added.
- **AC-005** (FR-006, FR-009) The import evidence lists the 40 pages and the media file with SHA-256 values equal to the handover's, compared mechanically. The evidence copy still verifies after the import.
- **AC-006** (FR-007, FR-009) A mechanical comparison shows that the model derived from the converted navigation data equals the model derived from `hierarchy.ts`, in every attribute of FR-007, across all 44 URLs. A deliberately altered field in a copy is detected, as a negative control.
- **AC-007** (FR-008) The moved authoring guide differs from Landing's only in the listed, location-dependent lines.
- **AC-008** (FR-010, FR-034) At the baseline release's source revision, every imported file is byte-identical to the import evidence.
- **AC-009** (FR-011) The format contract version 1 document exists, covers every part of FR-011, states the closed-major rule, and lists every difference from Landing's draft shapes.
- **AC-010** (FR-012, FR-013) The validator:
  - returns no problem on the current content;
  - for each rule V-01 to V-37, produces that rule's problem on a fixture, with its file and line;
  - produces all faults in one run on a fixture with several;
  - produces identical output on two runs over the same input.
- **AC-011** (FR-012, FR-020) A guard shows that the validator's module imports no filesystem, network, process or child-process module. Its parser dependencies are exact versions of `remark-parse` 11 and `remark-gfm` 4.
- **AC-012** (FR-013) The validator runs in the affected checks, Onion and `npm test`, and a deliberately broken page makes the gate fail.
- **AC-013** (FR-014) On the imported content, the asset inventory returns 21 placeholders, `VA-01` to `VA-21`, in reading order. Every field equals the value recorded for Story 004, carried into a Toolkit fixture.
- **AC-014** (FR-015, FR-018) Every page has a declaration, or an explicit empty one with a reason, and removing one or naming a missing path fails a gate. The declarations leave the baseline's Markdown bytes unchanged and are absent from the packed package.
- **AC-015** (FR-016) The impact check:
  - on the import's state, lists at least the Platforms and Agent integrations pages, against the sources that changed since `b1ee83d`;
  - on an unchanged fixture, lists nothing;
  - after one declared source changes in a fixture, lists exactly the pages that declare it.

  The working tree is identical before and after each run.
- **AC-016** (FR-017) Only the explicit verification act changes a page's recorded digests, and it requires a named page and a cited verification record. A bulk refresh is refused. The check, validator and release tool never change the digests.
- **AC-017** (FR-019, FR-020) A packed Documentation tarball contains exactly the files of FR-019 and satisfies every rule of FR-020, checked by the release tool and by a test. A fixture breaking each package-safety rule is refused.
- **AC-018** (FR-021) Each artifact's `rdd-artifact.json` equals its manifest entry and names its producing release, including when the artifact is carried forward.
- **AC-019** (FR-022) The baseline's Documentation version is `1.0.0`, and the update's is the next minor version. Producing an existing version with different bytes is refused.
- **AC-020** (FR-023) The manifest contract document exists. Every produced manifest passes a Toolkit check of contract version 1 that applies Landing's gate 2, 4, 6 and 7 rules. No field outside Landing's approved consumer contract is emitted unless the handoff records Landing's adoption of it.
- **AC-021** (FR-024) The tool refuses:
  - a non-local release from an uncommitted, unclean or untagged revision;
  - one whose tag points elsewhere;
  - one without the required approval record;
  - `public-presentation` without the decision reference, the currency assessment and the pre-publication verification record.

  Local integration artifacts stay outside the ordered sequence and the ledger order.
- **AC-022** (FR-025, BR-04, BR-10) Every produced identity is `presentation-<n>`. The tool refuses a reused identity, one that is not next after the ledger's last, a leading zero and a suffix. A test shows that numeric order and Landing's comparator agree on the produced identities, and on fixtures spanning a digit-count boundary (9 to 10).
- **AC-023** (FR-026, FR-046) Each manifest's `productRelease` has the form `<label>@<40-hex>`, with the label stating whether the version was `Released` or in development at that revision. The ledger records the described, producing and source revisions separately for each release. Fixtures where all three differ (a baseline-like case, and an approval-only carry-forward) are recorded correctly.
- **AC-024** (FR-027) Each release directory holds exactly `manifest.json` and its named tarballs. The releases root holds one directory per release, and the ledger is outside them.
- **AC-025** (FR-028) Each manifest's `integrity` equals an independent SHA-512 of the tarball, and the value npm records when installing it.
- **AC-026** (FR-029) In a fixture carry-forward, the carried tarball is byte-identical to its producing release's, and a modified copy is refused. Producing a further release leaves every existing release directory and ledger entry byte-identical.
- **AC-027** (FR-030) Each refusal condition of FR-030 has a test showing that every reason is reported and nothing is written.
- **AC-028** (FR-031) The ledger has one entry per identity with every field of FR-031, and earlier entries are byte-identical after each new entry.
- **AC-029** (FR-032, BR-12) Release production runs without network access. The Git refs, index and configuration are identical before and after it; only new working-tree files appear. A release directory copied to an unrelated location passes the manifest and tarball checks there.
- **AC-030** (FR-033) The fixture release with a second artifact kind passes the union and carry-forward rules. No presentation package exists in the repository.
- **AC-031** (FR-034, BR-06) The baseline release exists. It:
  - is first in the ledger, `internal`, and marked as the migration baseline;
  - holds Documentation `1.0.0`, whose content equals the import evidence;
  - has `productRelease` `v2@b1ee83d6d0448f24338e78cd1d661ecf8013a57a`;
  - comes from a clean, tagged source;
  - has no public-presentation approval.

  The tool refuses a `public-presentation` release that carries the baseline artifact.
- **AC-032** (FR-035) A currency assessment record covers the changes from `b1ee83d` to the update's described product revision, including Story v3/002 and committed Story v3/003. It gives each affected page and statement its evidence and outcome.
- **AC-033** (FR-036) The update release exists, with Documentation `1.1.0` and a greater identity, and the validator passes. In it:
  - Codex and adding an integration each have their own assessment, are described as In development with the evidence and limitations, and give no runnable instructions unless the approved wording allows them;
  - the refined definition of the term is the wording the Product Owner approved;
  - a mechanical comparison shows every baseline URL and section identifier still present, unless the Product Owner decided a removal.
- **AC-034** (FR-037) Each changed release-dependent statement cites its trigger and evidence in the currency assessment. The statements that were not changed are byte-identical to the baseline.
- **AC-035** (FR-038, FR-039) The ledger and the Story record the import revision as the freeze start. Every content change after the import cites Toolkit evidence in its record.
- **AC-036** (FR-050, BR-05, BR-11) The approval request exists with every element of FR-050. One of the following holds:
  - a `public-presentation` release exists that cites the Product Owner's separate decision, made after the request;
  - the Story records that no decision was taken, or that approval was refused.

  No `public-presentation` release was produced without such a decision. A fixture `public-presentation` release proves the mechanism.
- **AC-037** (FR-040) `AGENTS.md` changes exactly as approved:
  - §2 and §3 as approved;
  - §6 only with the Product Owner's confirmation of its exact wording, quoted in the Story.

  The §6 text separates the four elements of FR-040 and leaves the four named invariants unchanged.
- **AC-038** (FR-041) `PRODUCT_METHODOLOGY.md` changes only through `/rdd-reconcile-methodology`, with the approval quoted. The adopted text keeps the existing lifecycle boundaries, adds no stage, and states PM-1's activation condition. The implementation log records when PM-1 became active for this Story.
- **AC-039** (FR-042) At Reconcile, `product/public-documentation.md` and the technical, workspace and testing updates describe the implemented state. The tag resolves, and the Fundamental index lists it.
- **AC-040** (FR-044) This Story leaves the Release Blocker rows unchanged. A Toolkit check passes on every release's content: no runnable installation command, and the existing-project migration restriction present while `RB-005` is open. The Product Owner's review records that nothing planned or experimental is described as available.
- **AC-041** (FR-045) This Story's changes include no file under `apps/` or `packages/`. The distributed methodology resources are byte-identical to `2.2.0`.
- **AC-042** (FR-009) The handover record maps each of brief T-1 §7 items 1 to 7 to Toolkit evidence, or to a recorded decision.
- **AC-043** (FR-047) Plan names the four Product Owner checkpoints. For each real release:
  - the source commit was tagged before production;
  - the release directory and ledger entry were produced afterwards and committed in a later commit;
  - no release's source revision contains that release's own artifacts.
- **AC-044** (FR-048) Tests interrupt production at each step. Every case leaves either nothing, or an incomplete state that the next run detects and refuses until it is completed or recorded as `abandoned`. No partial directory appears under a final name. An abandoned identity is never reused, and a refused run consumes no identity.
- **AC-045** (FR-049) In the update, every capability supported only by development-state evidence is marked as such. The Platforms page states the distinction and the described product state, and the Product Owner's review records it.
- **AC-046** (FR-051) Reconcile records a final impact check and currency assessment, run after its Fundamental updates. Every page affected by them is re-verified with a cited record, and none is left unverified when Reconcile completes.
- **AC-047** (FR-052) [landing-handoff.md](./landing-handoff.md) exists at Specify with the AC-042 statement and the known differences. The final list of contract differences is recorded as handed over before Landing adopts the baseline. Nothing in the Landing repository changed (AC-002).
- **AC-048** (FR-053) Each stage report of this Story names the repository-native checks that ran on its changed records, with their results, and what stayed unverified. No report claims an execution of `rdd validate`.

### Traceability

| FR | AC | FR | AC | FR | AC |
|---|---|---|---|---|---|
| FR-001 | AC-001 | FR-019 | AC-017 | FR-037 | AC-034 |
| FR-002 | AC-002 | FR-020 | AC-011, AC-017 | FR-038 | AC-035 |
| FR-003 | AC-003 | FR-021 | AC-018 | FR-039 | AC-035 |
| FR-004 | AC-004 | FR-022 | AC-019 | FR-040 | AC-037 |
| FR-005 | AC-003 | FR-023 | AC-020 | FR-041 | AC-038 |
| FR-006 | AC-005 | FR-024 | AC-021 | FR-042 | AC-039 |
| FR-007 | AC-006 | FR-025 | AC-022 | FR-043 | AC-004 |
| FR-008 | AC-007 | FR-026 | AC-023 | FR-044 | AC-040 |
| FR-009 | AC-005, AC-006, AC-042 | FR-027 | AC-024 | FR-045 | AC-041 |
| FR-010 | AC-008 | FR-028 | AC-025 | FR-046 | AC-023 |
| FR-011 | AC-009 | FR-029 | AC-026 | FR-047 | AC-043 |
| FR-012 | AC-010, AC-011 | FR-030 | AC-027 | FR-048 | AC-044 |
| FR-013 | AC-010, AC-012 | FR-031 | AC-028 | FR-049 | AC-045 |
| FR-014 | AC-013 | FR-032 | AC-029 | FR-050 | AC-036 |
| FR-015 | AC-014 | FR-033 | AC-030 | FR-051 | AC-046 |
| FR-016 | AC-015 | FR-034 | AC-008, AC-031 | FR-052 | AC-047 |
| FR-017 | AC-016 | FR-035 | AC-032 | FR-053 | AC-048 |
| FR-018 | AC-014 | FR-036 | AC-033 | | |

**Business rules:**

| Rule | Criteria |
|---|---|
| BR-01, BR-02 | AC-003, AC-021, AC-035 |
| BR-03 | AC-026, AC-028 |
| BR-04 | AC-022 |
| BR-05 | AC-036 |
| BR-06 | AC-031 |
| BR-07 | AC-033, AC-040 |
| BR-08 | AC-033 |
| BR-09 | AC-003 |
| BR-10 | AC-022 |
| BR-11 | AC-036 |
| BR-12 | AC-029, AC-043 |

FR numbers are stable across revisions. FR-046 to FR-053 were added in revision 2, after FR-033 and FR-039 in reading order.

## 10. Edge Cases

- **Landing's content changed after the handover**, through a freeze violation or Landing work before the import: the digest check of FR-006 fails, against the evidence copy or against Landing's tree. The import stops and both Product Owners are told. The import source is the evidence copy, not Landing's tree.
- **The evidence copy is damaged or missing:** the import stops. Nothing is reconstructed from memory, or from Landing's Git history, without the Product Owner's direction.
- **The converted navigation cannot derive an equal model**, because the format cannot express something in `hierarchy.ts`: the import stops and the format gap goes to the Product Owner. The format is not bent silently.
- **A rule is ambiguous between Landing's validator and the handover's wording:** the contract records the interpretation, and the difference goes to Landing in the final contract-differences list, before the baseline is adopted.
- **Uncommitted Story v3/003 work at the time of the currency assessment:** it is not evidence. Either it is committed by then, or the assessment records it as excluded and the update does not describe it.
- **The wording of *In development* is not yet approved** when the update is otherwise ready: the update may be produced `internal` with those statements unchanged, but it cannot be proposed for public presentation.
- **`RB-005` or another Release Blocker settles during the Story:** the restriction's text changes only through a new currency assessment and the Product Owner's decision (BR-07). Releases already produced are unaffected.
- **A fault is found in a produced release:** the release is never modified. A new release with a greater identity supersedes it, and the ledger records the reason.
- **A tag exists but production is refused:** nothing is written and no identity is consumed. After correction, the same identity and tag are used if the tag still points at the intended commit. Moving a tag is the Product Owner's act.
- **Production is interrupted after the directory is moved into place but before the ledger entry:** the next run detects the directory without a ledger entry and refuses until the release is completed against its recorded inputs, or recorded as `abandoned`. The identity is never reused (FR-048).
- **A tag is moved or deleted after a release:** the release keeps its recorded commit. The tool refuses to produce from a tag that no longer points at its commit. The ledger is the evidence of what was released.
- **Two producers allocate the same identity** in separate working copies: once both are on the shared branch, the second is refused against the ledger. BR-10 prevents this in the first place.
- **The release artifacts or ledger are lost locally:** they are committed, so they are restored from the repository and their bytes are checked against the ledger's integrity values.
- **npm records a different integrity** from the one the tool computed: this is a defect to stop on, never to paper over (AC-025).
- **A local integration artifact is handed to Landing by mistake:** it has no ordered identity. Landing's gates accept it only for local builds, and never for deployment.
- **The described revision is older than the source revision, and declared sources changed in between:** this is allowed for an `internal` release, and is the normal case for the baseline. For `public-presentation`, it is refused unless the currency assessment covers the change (FR-030).
- **Reconcile changes a Fundamental file that a page declares:** the final assessment of FR-051 catches it before closure.
- **A Fundamental inconsistency recorded in `Q-033` is corrected later:** the impact check lists the pages that declare the corrected file, and PM-1 applies to that work.
- **A page is added or retitled in a later release:** Landing's decision ID-7.1 means compatible changes need no Landing edit. Removals and renames fall under BR-08.

## 11. Dependencies

- **Landing Story v1/004** (Reconcile `Completed`): the content, the release-dependency record (83 statements), the asset inventory record, and the open pre-publication source verification obligation.
- **Landing Story v1/006:** the consumer of this Story's releases (its gates, adoption and decision ID-7.1). Its slice 7 waits for the baseline release, and its deployable build waits for a `public-presentation` release.
- **The durable evidence directory** at `/Users/you/Desktop/products/rdd_toolkit_landing-evidence/v1/006-toolkit-integration-and-single-source-of-truth/`: the import source.
- **Story v3/002** (reconciled, committed locally, unpushed): the Codex facts and the facts about adding an integration.
- **Story v3/003** (reconciled in the working tree, uncommitted): the Preview facts, usable once committed.
- **`/rdd-reconcile-methodology`:** adopts the Product Methodology obligations.
- **Product Owner approvals:**
  - the confirmation of the §6 wording;
  - each release and each tag;
  - the *In development* wording;
  - the public-presentation decision.
- **New third-party code** in a non-product workspace: `unified`, `remark-parse` 11 and `remark-gfm` 4 (MIT), at exact versions. The consumer contract's parser semantics require them. Studio's own Markdown stack is unaffected.
- **Release Blockers** `RB-003`, `RB-004` and `RB-005`: unchanged. The content's restrictions depend on them.
- **Issues** `Q-033` and `Q-034`: registered at Specify, not resolved here.
- **T-2** (future): depends on this Story's release mechanism, and can be specified in parallel.

### Coordination with Landing

These points are Landing's to decide; [landing-handoff.md](./landing-handoff.md) states them for relay.

- **L-1 AC-042 timing.** Landing's criterion "release-dependent statements present unchanged" is evaluated against the immutable migration baseline. The update changes some of those statements by design.
- **L-2 Ordering.** The identity grammar fits Landing's existing comparator, so no Landing change is needed.
- **L-3 Contract differences.** The known differences are listed now. The final list is handed over before the baseline is adopted (FR-052).
- **L-4 Restated inputs.** Landing's Story 004 asset inventory values and the rule cases of its `validate.test.ts` are carried into Toolkit fixtures by restatement, not by reading Landing's repository.

## 12. Product Owner decisions

Decided in the Product Owner's review of revision 1 (2026-12-16). Quoted words are the Product Owner's.

| ID | Decision | Where applied |
|---|---|---|
| OQ-1 | **A:** "dedicated public-documentation workspace" | FR-003 |
| OQ-2 | **A:** "immutable release artifacts and ledger committed in the Toolkit repository" | FR-027, FR-031, FR-047 |
| OQ-3 | **A:** "presentation-<n> release identities and the proposed artifact versioning rules" | FR-022, FR-025 |
| OQ-4 | **B:** "Documentation follows the reconciled, committed product state, with explicit distinction between development and released product versions" | FR-026, FR-046, FR-049 |
| OQ-5 | **B:** "use In development until the corresponding release candidate has been verified", explaining the implementation, the actual evidence and the limitations; Codex and adding an integration assessed separately | FR-036 |
| OQ-6 | **A:** the first currency update is made within this Story | FR-036 |
| OQ-7 | **A:** "the migration baseline is permanently internal and never eligible for public presentation" | FR-034, BR-06 |
| OQ-8 | **A, conditional:** prepare the updated content for public-presentation approval within this Story; the approval is a "separate explicit Product Owner decision based on the actual verification evidence" and "is not granted now" | FR-050, BR-05 |
| OQ-9 | **A:** "per-page source declarations with explicitly verified source digests" | FR-015 to FR-017 |
| OQ-10 | **B:** §2 and §3 approved; §6 approved subject to the clarification | FR-040 |
| OQ-11 | **A:** adopt at the beginning of Implement "through the authorized methodology reconciliation process"; PM-1 and PM-2 approved in principle with clarifications | FR-041, FR-051 |
| OQ-12 | **A:** register `Q-033` and `Q-034` as `Open` "after confirming the identifiers remain available"; not resolved in this Story | Registered ([§13](#13-registered-issues)) |

### Clarifications and where they are applied

| Clarification | Applied in |
|---|---|
| 1. Product state, artifact provenance and release identity | FR-026, FR-046; AC-023; Landing compatibility through FR-023 and FR-052 |
| 2. Constitutional amendments | FR-040; [architecture proposal §6.1](./architecture-proposal.md#61-agentsmd-constitutional-amendments-oq-10) |
| 3. Documentation governance and final verification | FR-017, FR-041, FR-051; [architecture proposal §6.2](./architecture-proposal.md#62-product_methodologymd-through-rdd-reconcile-methodology-oq-11) |
| 4. Release production and version control | FR-032, FR-047, FR-048, NFR-08, BR-12 |
| 5. Publication authority and accuracy | FR-044, FR-049, FR-050, BR-05, BR-11 |
| 6. Validation of this repository | FR-053; [research notes §9](./research-notes.md#9-why-rdd-validate-does-not-apply-to-this-repository) |
| 7. Landing coordination | FR-052; [landing-handoff.md](./landing-handoff.md) |

No question remains open for Specify. The decisions left to Implement are the confirmation of the exact §6 wording, the *In development* wording, and the public-presentation decision. Each is a requirement of this specification, not an open question.

## 13. Registered Issues

Registered as `Open` in [ISSUES.md](../../ISSUES.md) on 2026-12-16, after confirming that no record used either identifier. Neither is resolved in this Story.

- **`Q-033`:** the 15 Toolkit inconsistencies handed off by Landing Story 004 ([research notes §6](./research-notes.md#6-toolkit-inconsistencies-handed-off-by-landing-story-004)).
- **`Q-034`:** Observation O-2, `docs/openai-codex.md` absent from the product package ([research notes §5](./research-notes.md#5-product-package-and-the-root-docs-folder)).

## 14. Constitutional and methodology constraints applied

- **`AGENTS.md` §6 invariants:** *Distribution integrity*, *Filesystem truth*, *Knowledge integrity*, *Independent versioning*, *Version control independence*, *Local-first*, *Sandbox isolation* and *Open-source accessibility* apply through FR-004, FR-040, FR-043, FR-045, NFR-01 and NFR-05.
- **`AGENTS.md` §5 and §10:** governing documents change only as the Product Owner approves (FR-040, FR-041), and Fundamental changes only through reconciliation (FR-042).
- **`AGENTS.md` §8:** no publication without explicit authorization, and no Git mutation by tooling (FR-032, FR-047, BR-12).
- **`AGENTS.md` §9:** Release Blockers are the Product Owner's (FR-044). Issues are registered under the registry rules (§13).
- **RDD Core:** the Product Methodology integration points are used unchanged, and no lifecycle gains a stage (FR-041). Record self-validation is unavailable in this repository, which is reported rather than worked around (FR-053).
- **Classification of affected data:** no personal or sensitive data is processed. The content is public documentation, and artifact privacy is covered by NFR-04. The project defines no further classification.

## 15. Revision log

- **Revision 1 (2026-12-16):** initial specification, with 45 FRs, 42 ACs and 12 open questions.
- **Revision 2 (2026-12-16):** applies the Product Owner's decisions on OQ-1 to OQ-12 and clarifications 1 to 7.
  - **Added** FR-046 to FR-053, AC-043 to AC-048, BR-11, BR-12 and NFR-08.
  - **Revised** FR-003, FR-015, FR-017, FR-022 to FR-027, FR-030 to FR-032, FR-034 to FR-036, FR-040, FR-041 and FR-044, and AC-015, AC-016, AC-019 to AC-023, AC-029, AC-031, AC-033, AC-036 to AC-038.
  - **Recorded** the decisions (§12), registered `Q-033` and `Q-034` (§13), and added the Landing handoff.
  - Final count: 53 FRs and 48 ACs, with every FR covered.

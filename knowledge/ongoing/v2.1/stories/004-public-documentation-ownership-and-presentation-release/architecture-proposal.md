# 004-public-documentation-ownership-and-presentation-release — Proposed architecture and governance texts

**Status: revision 2 (2026-12-16), aligned with the Product Owner's decisions on the specification ([spec §12](./01-spec.md#12-product-owner-decisions)).** This document is input to `/rdd-plan`. Nothing in it is implemented.

- [01-spec.md](./01-spec.md) states the requirements. This document shows one coherent way to satisfy them, with the alternatives considered.
- The governance texts in §6 are recorded for their authorized execution during Implement. They are not applied at Specify.
- Plan decides the technical design within the approved requirements.

## 1. Ownership and flow

```text
Toolkit repository (owns)                                        Landing repository (presents)
───────────────────────────────────────────────────────          ─────────────────────────────
knowledge/fundamental/  ── authoritative product facts ──┐
implementation, PLATFORMS.md, docs/ (packaged guides) ───┤ declared sources
                                                         ▼
public-documentation/   (one editable source: pages, navigation, media, authoring guide,
                         source declarations; validator and asset inventory)
        │ build + validate (ordinary test gates)
        ▼
tools/presentation-release/  (reads a committed, tagged, clean revision; never tags, commits or pushes)
        │ produces once, immutable
        ▼
presentation-releases/<release-id>/manifest.json + *.tgz ──── files ────▶ vendor/rdd-toolkit/ (pin)
presentation-releases/RELEASES.md (ledger and approvals, outside every release directory)
```

- **Reconcile once.** A behavior change updates Fundamental at Reconcile and the affected public pages within the same Story, under the Product Methodology obligation (§6.2).
- **Build once.** A Documentation artifact is packed once, at the release that produces it, and carried forward byte for byte afterwards.
- **Reuse everywhere.** Landing installs the same tarball; T-2 adds a second artifact kind to the same manifest.

## 2. Proposed repository layout

| Path | Kind | Purpose | Packaged in `rdd-toolkit`? |
|---|---|---|---|
| `public-documentation/` | New npm workspace, package `@rdd-toolkit/public-documentation` | The deliverable's source and its package: `content/**.md`, `media/**`, `documentation.json`, `README.md` (the authoring guide), `src/` (validator, asset inventory), `LICENSE` | No (not in the inventory; a guard proves it) |
| `public-documentation/sources.json` (name for Plan) | Source-only file, excluded from the packed artifact | Each page's declared Toolkit sources and their recorded digests (§5) | No |
| `public-documentation/test/` | Tests and one refusal fixture per rule | Runs in the ordinary gates | No |
| `tools/presentation-release/` | New development-tool workspace | Produces and checks presentation releases; reads Git state read-only, as `tools/distribution` already does | No |
| `presentation-releases/<release-id>/` | Committed, immutable | Exactly `manifest.json` and the tarballs it names (Landing's `adopt` refuses any other file) | No |
| `presentation-releases/RELEASES.md` | Committed ledger | Every issued release identity in order, its kind, source tag, artifacts, approvals with decision references, and the migration-baseline marker | No |

**Why a top-level workspace, not `packages/` or `docs/`.**

- `packages/*` holds the product's shared code (Core, Schemas, Agents, Methodology), all of which ship. A presentation deliverable there blurs that line.
- `docs/` holds product-package documents selected by the distribution contract (today `preparing-an-existing-project.md`) and repository guides (`openai-codex.md`). Mixing the public Documentation into it would make one folder carry three different publication regimes.
- A workspace runs in Turborepo's ordinary `build`, `lint`, `typecheck` and `test` tasks, so the validator is in the gates without new machinery.

**Alternatives.** (B) a plain top-level directory with the validator in `tools/`: works, but splits the package from its validator, which Landing needs inside the package anyway. (C) Outside the repository: rejected, no lifecycle governs it.

## 3. Release lifecycle (the migration-baseline answer)

Manifests are immutable and `kind` is part of the manifest. A release therefore never changes kind: approving a set of artifacts for public presentation means producing a **new release** that carries the same artifacts forward with the approval recorded. This gives every approval its own identity, order and record.

| # | Release | Kind | Artifact | Described product revision (`productRelease`) | Producing / source revision | Content | Purpose |
|---|---|---|---|---|---|---|---|
| 1 | `presentation-1` | `internal`, **permanently** | `@rdd-toolkit/public-documentation` `1.0.0`, produced here | `v2@b1ee83d6d0448f24338e78cd1d661ecf8013a57a` | The import's tagged revision, for both | **Byte-identical import** | Migration baseline: Landing's switch, freeze evidence, navigation equality, its AC-040 and AC-042. Never eligible for public presentation (OQ-7 A) |
| 2 | `presentation-2` | `internal` | `1.1.0`, produced here | `v3-development@<the revision the currency assessment verified>` | The update's tagged revision, for both | The currency update. Codex and adding an integration are each **In development**, with their evidence and limitations (OQ-5 B) | Landing adopts and verifies it with plain `adopt`; its decision ID-7.1 means compatible changes need no Landing edit. The approval request (spec FR-050) is written for it |
| 3 | `presentation-3` | `public-presentation` | `1.1.0` **carried forward** from `presentation-2`, with the same `file`, `integrity` and `producedBy` | Same as release 2 | Producing: release 2's. Source: the revision that holds the approval record | Unchanged | Exists only after the Product Owner's **separate, explicit decision** on the approval request (OQ-8 A, conditional). This approval is not granted at Specify. Landing's `promote` then becomes possible |

The Product Owner may also decide on the approval request before release 2 is produced. Release 2 is then produced directly as `public-presentation`, and release 3 does not exist. Either path meets the requirements. In both, no `public-presentation` release is ever produced automatically.

**Both requirements are met without compromise.**

- Landing's migration compares against release 1, which is exactly Story 004's content.
- The Toolkit's first content of its own is release 2: separately identified, separately versioned (`1.1.0`), and the only content that can become public.
- Release 3 shows why the three revisions are recorded separately (spec FR-046): its described, producing and source revisions all differ.

## 4. Identity, ordering and versions

**Release identity grammar (decided, OQ-3 A).**

- Ordered releases: `presentation-<n>`, `n` a positive decimal integer without leading zeros, assigned in production order, starting at 1, never reused, never skipped silently (the ledger records each).
- Local releases: `local-<anything safe>`, never entered in the ordered sequence and never handed over as presentation input; Landing already ignores kind `local` in `status`.
- No suffix of any kind. A suffix (`presentation-1-baseline`) sorts after the unsuffixed id under Landing's comparator, and leading zeros compare equal, so both would break ordering. Meaning such as "baseline" lives in the ledger and in `productRelease`, not in the id.
- **Ordering contract:** for any two ordered releases A and B, A was produced before B if and only if `n(A) < n(B)`, which is exactly the result of Landing's `localeCompare(…, { numeric: true })` for this grammar. The Toolkit's release tool refuses an id that is not exactly one greater than the ledger's last.

Alternative (OQ-3 B): `presentation-<year>.<n>` carries a date at the cost of a second rule (year rollover) and no added safety. Alternative (C): semantic versions for releases: rejected, because compatibility is expressed by the contract majors and artifact versions, not by the release id.

**Artifact versions.** The Documentation package follows semantic versioning with this meaning: major = `documentationFormat` major; minor = any content or navigation change; patch = a packaging-only change with identical `content/`, `media/` and `documentation.json`. A version is produced once and never reused for different bytes.

**`productRelease` (OQ-4 B, clarification 1).** The form is `<label>@<40-hex described revision>`:

- `v2@b1ee83d…` when the described revision is a released version's state;
- `v3-development@9b495ad…` when it is the reconciled, committed state of a version still `In Development`.

The described revision comes from the ledger, where the currency assessment records it. The label comes from the Version Control Hub's `Status` field at that revision. Neither is ever invented.

This needs no change to Landing's interface, which accepts any non-empty string. A structured field, for example `describedProduct { revision, version, versionStatus }`, would be clearer for machines. Landing's current parser ignores unknown top-level fields (verified by reading `consumer.ts`), but the field would still extend the approved consumer contract. It is therefore only proposed through the handoff, and emitted once Landing has adopted it ([landing-handoff.md](./landing-handoff.md)).

**The three revisions** are recorded in the ledger for every release:

| Revision | Meaning | Where it is recorded |
|---|---|---|
| Described product revision | The state the content was verified against | `productRelease` and the ledger |
| Producing revision | Where each artifact was built | `producedBy.commit` in the manifest, in `rdd-artifact.json` and in the ledger |
| Release source revision | Where the set was assembled and approved | `source.commit` in the manifest and in the ledger |

## 4a. Production sequence and consistency (clarification 4)

**The Product Owner's checkpoints**, in order (spec FR-047):

| Step | Who | Result |
|---|---|---|
| 1. Commit the clean source state | Product Owner, or an authorized agent | The content and the prior ledger committed; no release artifacts of this release |
| 2. Create the tag `presentation-<n>` on that commit | Product Owner, or under explicit authorization | The authorized tag |
| 3. Authorize and run the release tool | Product Owner authorizes; the tool runs | The new release directory and the ledger entry, in the working tree only |
| 4. Commit the generated directory and ledger entry | Product Owner, or an authorized agent | A later commit. The next release's source contains it |

**No circularity.** Release *n*'s source revision never contains release *n*'s artifacts or ledger entry. They are committed afterwards, in step 4.

**Consistency (simple by design).**

1. All checks run before anything is written. A refusal writes nothing and consumes no identity.
2. The release is built and verified in a staging directory outside the releases root.
3. One `rename` moves it to `presentation-<n>/`.
4. The ledger entry is appended through a temporary file and a `rename`. This is the commit point.
5. A run that finds a release directory without a ledger entry, or a stale staging directory, refuses. It reports the state and offers two explicit outcomes: complete the entry against the recorded inputs, or record the identity as `abandoned`. An abandoned identity is never reused.

No lock file or journal beyond this is needed, given one producer at a time (BR-10) and a handful of releases.

## 5. Impact detection (decided, OQ-9 A)

- Each page declares its sources in `sources.json`: repository paths of Fundamental files, packaged statements (`tools/distribution/contract/PLATFORMS.md`), `docs/` guides, methodology resources and code modules for commands and record formats. An explicit empty list with a reason is allowed and must be written, not implied.
- For each declared source the file records the SHA-256 of the source **as last verified for that page**. The import records the digests of the sources at `b1ee83d`, the revision Landing's content evidence verified.
- `impact` (a command of the workspace, name for Plan) recomputes the digests in the working tree and lists, per page, each declared source whose digest differs, plus declared sources that no longer exist. It writes nothing. After a page is checked against its sources and found accurate, or corrected, its digests are refreshed by a separate, explicit command. The command takes one named page and the record of that check, and refuses bulk refreshes. It is the recorded act of verifying the page's accuracy, not an acceptance of changed source bytes.
- Advantages: no Git dependency, works on uncommitted work, shows exactly what was verified against what, and makes the Codex case visible on the first run (the agent-integration and Platforms pages' sources changed since `b1ee83d`).
- Alternatives: (B) a Git revision-range diff (needs Git, does not record what was verified); (C) declarations inside `documentation.json` or the pages (changes the shipped format or breaks the baseline's byte identity).

## 6. Governance texts (as decided; applied during Implement through their authorized processes)

### 6.1 `AGENTS.md` (constitutional amendments, OQ-10)

**Decision (OQ-10 B).** The §2 and §3 additions are **approved as proposed**. The §6 invariant is approved in principle, subject to the clarification. The text below is redrafted accordingly, and is applied during Implement only after the Product Owner confirms its exact wording (spec FR-040). Nothing is applied at Specify.

**§2 Project Identity**, added after the product list (approved):

> The Toolkit also owns the **public Documentation** of RDD and RDD Toolkit: a product deliverable kept outside `knowledge/` and outside the product package, with one editable source in this repository. The Toolkit delivers it, and any reusable presentation of the product, to presentation consumers such as the RDD Toolkit Landing website as versioned **presentation releases**.

**§3 Knowledge Architecture**, one bullet added (approved):

> - The public Documentation is not Knowledge and not a tag source. It restates verified product facts for readers. Fundamental Knowledge and implementation evidence remain authoritative: a conflict is corrected in the public Documentation, or in Fundamental through reconciliation, and never settled in favor of the public text.

**§6 Global Project Invariants**, added (revised draft, awaiting confirmation of its exact wording):

> - **Presentation deliverables:** The public Documentation and the presentation release archives are Toolkit deliverables outside the product package and are never distributed in it. Presentation interfaces that a browser consumes expose no real machine capability to their consumer — no server, filesystem, network, storage, shell, terminal process or agent access — and work only on the data and handlers their consumer supplies. Shared presentation implementation may be used to build Studio and is then bundled in the product package under *Distribution integrity*; Studio's real capabilities stay in Studio, outside that shared implementation. Non-local presentation releases are produced only from committed, tagged, clean revisions, are immutable once produced, never reuse a release identity, and are approved for public presentation only by an explicit, recorded Product Owner decision; local integration artifacts are never presented publicly. Release tooling is development tooling, separate from runtime product functionality, and makes no version-control mutation.

How the redraft answers the clarification:

| Element of the clarification | Where the text answers it |
|---|---|
| Public Documentation and release archives excluded from the product distribution | First sentence |
| Browser-consumable interfaces expose no real machine capability | Second sentence |
| Shared presentation implementation may build Studio and be bundled in it; no prohibition on T-2's package being consumed by Studio | Third sentence |
| Release tooling separate from runtime product functionality | Last sentence |
| Existing invariants preserved | Below |

The existing invariants are preserved:

- *Distribution integrity:* the product package still contains everything Studio needs. The shared implementation, once bundled, is governed by it.
- *Local-first:* no release, interface or tool needs a remote service.
- *Version control independence:* the product is unaffected, and the tooling makes no Git mutation.
- *Sandbox isolation:* unaffected. No presentation deliverable depends on the Sandbox.

### 6.2 `PRODUCT_METHODOLOGY.md` (through `/rdd-reconcile-methodology`, OQ-11)

**Decision (OQ-11 A).** PM-1 and PM-2 are approved in principle, with clarifications. They are adopted through `/rdd-reconcile-methodology` at the beginning of Implement, where the Product Owner approves the final text. The draft below applies the clarifications.

**PM-1 Public Documentation currency.**

- **Activation (bootstrap).** PM-1 is active once `public-documentation/` holds the imported pages, the validator and the impact check. Before that, it requires nothing. Work underway at activation applies it from its next stage handoff or resumption, under the RDD Core's recheck rule.
- **Applies when** work changes any of the following:
  - product behavior, a user-visible statement or command;
  - an availability term, its definition or a restriction;
  - a verified platform or version fact;
  - any file that a public page declares as a source.
- **Story.**
  - Specify runs the impact check and names the affected pages, or records "none" with the reason.
  - Plan maps the page updates and their validation.
  - Tasks assigns them to slices.
  - Implement makes them and runs the Documentation validator at the parent-slice gate.
  - Reconcile, **after it has updated Fundamental**, runs the impact check again. Its own Fundamental changes are declared sources too. It then re-verifies and, where needed, updates every affected page, runs the validator, and confirms the obligation against evidence before closure. An unfulfilled obligation keeps the checkpoint open. This is part of Reconcile, not a new stage.
- **Documented Fix.** The impact is assessed and recorded in the fix workspace. Updates are made and validated as part of the fix's own verification. `/rdd-reconcile-fix` confirms them, including after any Fundamental change it makes, before removing the workspace.
- **Direct Fix and authorized direct change.** The impact is assessed, and any update is made and validated within the change. The outcome is recorded in its ordinary change record or handoff. No Reconcile stage is introduced.
- **Verification is explicit.** A page's recorded source digests are refreshed only after its statements have been checked against the current sources and found accurate or corrected. The refresh is done page by page, citing the record of that check, and never as a bulk acceptance of changed bytes.
- **Decisions reserved to the Product Owner.**
  - Changing an availability term, its definition or a publication restriction requires authoritative evidence and the Product Owner's decision. The restrictions cover installation, existing-project migration while `RB-005` is open, platform support and agent integrations.
  - Removing or renaming a published page or section identifier requires the Product Owner's decision and coordination with presentation consumers.
  - The Documentation distinguishes functionality in the reconciled development state from functionality verified in a released or installable product.

**PM-2 Presentation releases.**

- **Non-local releases** (`internal`, `public-presentation`):
  - Produced only with the release tool, from a committed, tagged, clean revision, after the Documentation validator passes, at the Product Owner's checkpoints: commit, tag, production, and committing the result.
  - Producing one is a separate operation that the Product Owner authorizes. No Story stage produces a release implicitly.
  - An `internal` approval and a public-presentation decision are separate, recorded Product Owner decisions.
  - A public-presentation decision requires a currency assessment against the release's described product revision, the inherited pre-publication source verification, and a statement of the content's editorial status.
  - It authorizes showing the named artifacts on the public website only: it is not npm publication, public repository authorization or product release authorization.
- **Local integration artifacts** (`local`) may be produced from any working state for development and integration. They are never ordered, approved, handed over as presentation candidates or presented publicly, and they need no checkpoint.

### 6.3 Fundamental (written at Reconcile, from implemented evidence)

- `knowledge/fundamental/product/public-documentation.md`, the tag Stories use: what the public Documentation is and where its source lives; its relation to Fundamental and to `docs/`; the availability vocabulary and the publishing rules about product truth (moved from Landing's `website.md` and the authoring guide, as far as Landing's own Reconcile releases them); the contracts and their versions; release kinds, identity, ordering and approvals; the verification state.
- `knowledge/fundamental/technical/public-documentation.md` (or a section of an existing technical file, Plan decides): the workspace, validator, asset inventory, impact check, release tool and guards.
- Updates to `technical/workspace-architecture.md`, `testing/test-infrastructure.md` and the Fundamental index.

## 7. T-2 compatibility (no T-2 implementation)

- The manifest's `artifacts[].kind` and `contracts` are open sets defined by contract documents; T-1 defines `documentation` and `documentationFormat`, and reserves `presentation`, `appearance`, `snapshot`, `components` and the optional `studioBuiltFrom` field by name only.
- Carry-forward is proven in T-1 with a **test fixture** of a second artifact kind, never with a real presentation package.
- T-2 adds its package to the same release tool, its contract majors to the manifest, and `studioBuiltFrom`; a later Documentation-only release carries the presentation tarball forward.

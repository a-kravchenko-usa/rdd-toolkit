# Public Documentation and presentation releases

Verified current state of the **public Documentation** of RDD and RDD Toolkit, and of the **presentation releases** that deliver it to presentation consumers such as the RDD Toolkit Landing website. Established by Story `v3/004`. How it is built is in [technical/public-documentation.md](../technical/public-documentation.md).

## What it is

- **A Toolkit deliverable, not Knowledge.** The public Documentation restates verified product facts for readers. Fundamental Knowledge and implementation evidence are authoritative: a conflict is corrected in the Documentation, or in Fundamental through reconciliation, and never settled in favor of the public text (`AGENTS.md` §3). It is not a tag source.
- **One editable source:** the workspace `public-documentation/` (`@rdd-toolkit/public-documentation`): the pages (`content/**.md`, 41 pages), the navigation data (`documentation.json`), the media (`media/`), the authoring guide (`README.md`), the format contract (`FORMAT.md`), the per-page source declarations (`sources.json`), the validator and the asset inventory. No other copy of a page, the navigation data or the media exists in the repository (guarded).
- **Outside the product package.** Neither the Documentation nor any presentation release is part of `rdd-toolkit`, and neither is distributed in it (`AGENTS.md` §6 *Presentation deliverables*; [distribution.md](distribution.md)).
- **Ownership.** The content was imported byte for byte from the Landing repository's Story v1/004 work on 2026-12-16 (40 pages and one media file, digests equal to the handover list `61c3d078…8688`; the navigation data converted mechanically, with 44 URLs deriving equally). **The freeze started at 21:00:09 CST that day; the commit that records it is `75879de`**: from then on, Documentation corrections are made only in the Toolkit.
- **The root `docs/` guides** stay documents of the product package, governed by the distribution contract; a page that restates one declares it as a source.

## Format version 1

`public-documentation/FORMAT.md` defines it and is closed: a change that alters what is accepted or refused, or a derived value, is a new major version.

- CommonMark with GFM under `unified` 11.0.5, `remark-parse` 11.0.0 and `remark-gfm` 4.0.1; no HTML, MDX or frontmatter; every heading ends with an authored `{#identifier}`; content starts at `##`.
- Navigation data: `formatVersion`, `methodologyVersion`, `navigation { siteName, home, groups }`, and `files[] { path, page }`; schema checks S-01 to S-06 run first.
- Content rules V-01 to V-37, with Landing's semantics (the validator was ported from Landing's committed modules at `e0f52e4`, with provenance, under MIT, on the Product Owner's authorization).
- Interfaces: `validate({ documentation, files, media }) → Problem[]` (`{ rule, file, line?, message }`, deterministic order) and `assetInventory(same) → Placeholder[]`; both pure.
- On the current content: `validate` returns no problem; the inventory has 22 placeholders, `VA-01` to `VA-22`, all still placeholders: no screenshot has been produced. The one real media file is the imported diagram `media/story-lifecycle.svg`.

## Availability vocabulary

Owned by the Platforms page; five terms. The Product Owner's definitions of 2026-12-21, which replace the earlier ones:

- **Available:** implemented and available in the product version being described.
- **Available with limitations:** implemented, with explicitly stated limitations.
- **In development:** implementation is not yet complete.

**Experimental** and **Not available** are unchanged. Publication, delivery, platform support and verification coverage are separate concerns: the pages state them separately, and none of them changes a term by itself. Implemented functionality is never **In development** only because it is not published.

The Documentation keeps four product states apart:

| State | Today |
|---|---|
| Verified released functionality | Toolkit `3.0.0` is on npm since 2026-12-22, `3.1.0` since 2026-12-24 and `3.1.1` since 2026-12-27. The files of `3.1.0` and `3.1.1` were checked before their publication, on macOS and in Linux containers ([`3.1.0`](distribution.md#the-published-package-310-2026-12-24), [`3.1.1`](distribution.md#the-published-package-311-2026-12-27)). On a package downloaded from npm, that of `3.0.0`, only the installation, `rdd --version`, `rdd agents`, `rdd init` and `rdd validate` were checked, on macOS ([distribution.md](distribution.md#the-published-package-300-2026-12-22)) |
| Verified development-package functionality | The last fully gated development package (Story `v2/012`, December 2026, methodology `2.2.0`). The pages no longer describe it: they describe the current version, and say that their test results come from builds and packages tested during its development |
| Implemented functionality of the current version | What the pages describe, by the terms above. **Available with limitations** among others: RDD Studio, the OpenAI Codex integration, dropping an image on a terminal, `/rdd-rename-version` with Studio's Rename Version control, and Superstories (tested with Claude Code only). **Available**: adding an agent integration to an initialized project (`rdd init --agent`), migrating an existing project (`/rdd-migrate`), Studio's theme switch and the Workbench, Studio's second view. The Workbench's term follows from the definition; the pages say that it belongs to the development state and not to the published `3.1.1`, a statement to be changed when a version with it is published. The Product Owner decided the terms of Superstories and the theme switch on 2026-12-24 ([record](../../ongoing/v3.1/release-3.1.0.md#decisions)). No described capability is **In development** |
| Remotely available source | The repository's remote revision, which may lag the local development state (finding PP-1). Which revision it holds is not recorded here |

**Publication restrictions**, enforced by a test on every page and in every production:

- **Installation.** On 2026-12-21 the Product Owner had the Documentation prepared for its launch state, before the package is on npm. The pages therefore state that installation is **Available** and show one command, `npm install --global rdd-toolkit`. The guard refuses any other installation command and any wording that calls the Toolkit unpublished. The package is on npm since 2026-12-22, so this text now states a fact. The presentation release `v3.0.0` was produced shortly before that, by the Product Owner's decision ([record](../../ongoing/v3.0/presentation-release-v3.0.0.md)); `presentation-10` and earlier keep the former wording.
- **Existing projects carry no restriction** since 2026-12-23, when the Product Owner made migration **Available** (Story [`v3.1/001`](../../ongoing/v3.1/stories/001-existing-project-migration/04-reconcile.md)). The page `getting-started/migration` gives the instructions.

Changing a term, its definition or a restriction needs authoritative evidence and the Product Owner's decision (PM-1). **Platform declarations** are not capability terms: the Platforms page states which operating systems the Toolkit declares as supported, by verification. Since the Product Owner's decision of 2026-12-20 (Story `v2.2/004`) Linux is declared supported as **Beta**, with its verified environments, evidence tiers and limitations stated on that page ([studio.md](studio.md#linux-beta-story-v22004)); macOS on Apple silicon stays the primary platform.

## Currency (PM-1)

`PRODUCT_METHODOLOGY.md` PM-1 is active since 2026-12-16: work that changes product behavior, a user-visible statement, an availability term, a verified platform fact or a declared source assesses the affected pages with the impact check, updates them, runs the validator, and refreshes a page's recorded source digests only through an explicit per-page verification citing its record. The impact check sees only declared sources; it is necessary but not sufficient, and every currency assessment also searches the pages for the changed facts and checks the release-dependent statements against their triggers. URLs and section identifiers are permanent unless the Product Owner decides a removal (`approved-removals.json`, empty).

## Presentation releases (PM-2)

Contract: `presentation-releases/MANIFEST.md`, manifest version 1.

- **Identities** are the Toolkit version, `v<MAJOR.MINOR.PATCH>` (for example `v3.0.0`), one release per version. An existing release of the current version is reused as it is; changed content or another kind needs a new Toolkit version. The numbered `presentation-1` to `presentation-10` are historical and stay unchanged; Landing's comparator orders every Toolkit version after them.
- **Source and history:** the source is a committed, clean revision on `main`; no tag is needed. If the Toolkit's own release tag of the same name exists, it must point at that revision and is recorded. A release adds no separate tag, branch or commit outside `main`. The tags `presentation-9` and `presentation-10` point outside `main`, because the branch they were set on was squash-merged afterwards.
- **The changelog** (Story `v3.1/006`). Every release produced from now on that holds the Documentation carries the repository's `CHANGELOG.md` in the Documentation's archive, byte for byte, beside the pages. It is no page: navigation, validation and page counts do not know it, and the format stays at version 1. A website that shows it leaves out the section "Unreleased". A non-local release is produced only when the changelog has a finished section for the Toolkit version, which is printed at the end; a `local` artifact is not checked. An archive whose changelog is missing or different cannot be carried forward, so every release of a new Toolkit version builds a new Documentation archive. The releases up to `v3.0.0` do not hold the file and stay unchanged. Landing's release check accepted a local artifact with it on 2026-12-23, read-only; showing it there is Landing's own work.
- **Kinds:** `internal`; `public-presentation`, which needs the Product Owner's separate, recorded decision and authorizes **eligibility for presentation on the public website only** — not a launch, deployment, npm publication, public repository access or product release; `local` integration artifacts in a `local-<timestamp>` namespace, never ordered, approved or presented.
- **Production** only with the release tool, from that source, at the Product Owner's checkpoints: the approval entry and the source commit on `main` (CP-1), the production run (CP-3), the commit of the release (CP-4), the handover (CP-5); a public-presentation decision is CP-6. CP-2, the tag, is no longer a checkpoint. Approvals are typed entries quoting the Product Owner verbatim (`### Approval PA-<NNN>: <type> of v<Toolkit version>`); a mention, a working-tree-only entry or an agent's paraphrase is never an approval.
- **Immutable:** a produced directory holds exactly `manifest.json` and its tarballs and is never changed; the ledger `presentation-releases/ledger.jsonl` is append-only; a carried artifact is copied byte for byte and keeps its version, integrity and `producedBy`.
- **Three revisions** are recorded per release: the described product revision (`productRelease`, `<label>@<40-hex>`, the label `vN` or `vN-development`, where `vN` is the Knowledge version's name, such as `v3.0`), each artifact's producing revision, and the source revision.

### The releases (`presentation-1` to `presentation-10`, `v3.0.0`, `v3.1.0` and `v3.1.1`, as of 2026-12-27)

`presentation-2` to `presentation-10` describe a `v3-development` revision, and `presentation-1` to `presentation-10` record methodology `2.2.0`. `v3.0.0` describes a `v3.0-development` revision, `v3.1.0` a `v3.1` revision (released) with methodology `3.1.0`, and `v3.1.1` a `v3.1.1-development` revision with methodology `3.1.1`. The ledger and each `manifest.json` are the record.

| Release | Kind | Documentation | Describes | Source | Approvals | Current status |
|---|---|---|---|---|---|---|
| `presentation-1` | `internal`, the **migration baseline** | `1.0.0` (the import, byte for byte) | `v2@b1ee83d…` | `75879de` | PA-001; PD-001 permits private, password-protected Product Owner review | **Permanently internal**; never eligible for public presentation; no artifact of it may enter a public-presentation release |
| `presentation-2` | `internal` | `1.1.0` (the first currency update) | `v3-development@f3c5281…` | `69ac0d9` | PA-002 (internal integration, verification and authorized access-controlled review only) | Superseded: its content was corrected in `1.2.0` |
| `presentation-3` | `public-presentation` | `1.1.0`, carried from `presentation-2` | `v3-development@f3c5281…` | `b714fd6` | PA-003 (public-presentation), PA-004 | Still eligible for presentation on the public website (PA-003 is not withdrawn). Superseded by `presentation-5` as the preferred public-presentation release (PD-002) |
| `presentation-4` | `internal` | `1.2.0` (the Reconcile currency update, with the MV15-F1 correction) | `v3-development@811650d…` | `f217cbd` | PA-005 (internal integration, verification and authorized access-controlled review only) | Internal; the producer of the `1.2.0` artifact |
| `presentation-5` | `public-presentation` | `1.2.0`, carried from `presentation-4` | `v3-development@811650d…` | `362517c` | PA-006 (public-presentation), PA-007 | Eligible for presentation on the public website. PD-002 named it the preferred one (a preference, not an adoption instruction), before `presentation-8` existed |
| `presentation-6` | `internal` | `1.2.0`, carried | `a1bf7b2` | `a1bf7b2` | PA-008 | The first release with the presentation package (`1.0.0`) |
| `presentation-7` | `internal` | `1.3.0` | `6b164d2` | `6b164d2` | PA-009 | Presentation package `1.0.0`, carried |
| `presentation-8` | `public-presentation` | `1.3.0`, carried from `presentation-7` | `7172c2a` | `7172c2a` | PA-010 (public-presentation), PA-011 | The latest numbered public-presentation release, and the first with the presentation package (`1.0.0`, carried). No decision naming it the preferred one is recorded here |
| `presentation-9` | `internal` | `1.4.0` | `611e7c3` | `611e7c3` | PA-012 | Presentation package `1.1.0` |
| `presentation-10` | `internal` | `1.4.0`, carried from `presentation-9` | `ceb00aa` | `ceb00aa` | PA-013 | The latest numbered release. Presentation package `1.2.0`. **Landing's pin** (see below) |
| `v3.0.0` | `public-presentation` | `1.5.0` | `0842819` | `0842819`, without a tag | PA-014 (public-presentation), PA-015 | Presentation package `1.3.0`. Whether Landing adopted it was not checked |
| `v3.1.0` | `public-presentation` | `1.6.0`, the first with `CHANGELOG.md` | `8c90908` | `8c90908`, without a tag | PA-016 (public-presentation), PA-017 | Public-presentation. Presentation package `1.4.0`. Whether it was handed over to Landing was not checked |
| `v3.1.1` | `public-presentation` | `1.7.0` | `6923ee8` | `6923ee8`, without a tag | PA-018 (public-presentation), PA-019 | **The latest release**, and the latest public-presentation one. Presentation package `1.5.0`. Not yet handed over to Landing |

- **Releases are never edited.** Supersession and preference are recorded only as the Product Owner's decisions in Story `v3/004`. The approvals PA-008 to PA-013 are in Story `v2.4/002`'s implementation log, PA-014 and PA-015 in the [record of `v3.0.0`](../../ongoing/v3.0/presentation-release-v3.0.0.md), PA-016 and PA-017 in the [record of `v3.1.0`](../../ongoing/v3.1.1/presentation-release-v3.1.0.md), and PA-018 and PA-019 in the [record of `v3.1.1`](../../ongoing/v3.1.1/presentation-release-v3.1.1.md). No manifest, tarball, tag or ledger line expresses them.
- **What a public-presentation approval covers:** eligibility for presentation on the public website only. Each one states that a public launch, deployment, publication, npm publication, public repository access and a product release are **not** authorized, and that separate pre-launch verification and explicit publication authorization remain mandatory. The npm publication of 2026-12-22 was a separate act of the Product Owner.
- **Actual consumer adoption.** Landing's vendored copy pins `presentation-10` (observed read-only on 2026-12-21 at Landing's `78ac5b6`). It is an internal release, so it is not eligible for public presentation. Whether Landing has deployed anything was not checked.
- **Landing's gates**, checked by calling its gate functions, not by a build or deployment, accept a public-presentation release for a deployable build and refuse the internal ones (the recorded checks cover `presentation-1` to `presentation-8`).

## Verification state and limitations

- Verified: the import's digests and navigation equality; the validator on the content and on one refusing fixture per rule; every release's integrity, provenance and offline installation and consumption (for a carried artifact, through its byte identity with the producing release); recovery after interruption; production with external network blocked (in a disposable copy); the product package without any presentation path; and the Documentation and presentation suites on each later change.
- **Editorial:** the content was accepted on a selective review only; no comprehensive editorial review; screen-reader (VoiceOver) use not verified; of Landing's 15 handed-off Toolkit inconsistencies (Issue `Q-033`, resolved 2026-12-21), 13 were corrected, one was delivered with methodology `3.0.0` and one was reviewed and needed no correction.
- **PP-1:** statements about the current version rest on committed evidence that a reader cannot see while the remote lags the local state.
- **`v3.1.1` holds the working content of its source revision.** It differs from `v3.1.0` by the statements on methodology `3.1.1` (2026-12-24), on the colors and states of terminals and on actions that name their version (2026-12-25), and by the check for the release of Toolkit `3.1.1` (2026-12-27). `v3.1.0` differs from `v3.0.0` by the statements on Superstories, migration, the theme switch and methodology `3.1.0`. A later change of the pages needs a new Toolkit version to reach a release.
- `RB-005` was resolved on 2026-12-21. Migration has been **Available** in the working content since 2026-12-23, with a new page of instructions; the release `v3.0.0` still says **Experimental**. `RB-004` was resolved on 2026-12-21 and `RB-003` on 2026-12-20; the Documentation names neither now (it named `RB-004` until 2026-12-21, and never named `RB-003`, as accepted by the Product Owner, MV15-F2).

## Story `v3/005`

Releases may now also carry the **presentation package** (`@rdd-toolkit/presentation`, appearance, snapshot and components for a website to draw RDD Toolkit's world). It is a Toolkit deliverable outside the product package and outside this Documentation. `presentation-6` (internal) is the first release that holds it and `presentation-8` the first public-presentation one.

# Public Documentation and presentation releases

Verified current state of the **public Documentation** of RDD and RDD Toolkit, and of the **presentation releases** that deliver it to presentation consumers such as the RDD Toolkit Landing website. Established by Story `v3/004` (2026-12-16). How it is built is in [technical/public-documentation.md](../technical/public-documentation.md).

## What it is

- **A Toolkit deliverable, not Knowledge.** The public Documentation restates verified product facts for readers. Fundamental Knowledge and implementation evidence are authoritative: a conflict is corrected in the Documentation, or in Fundamental through reconciliation, and never settled in favor of the public text (`AGENTS.md` §3). It is not a tag source.
- **One editable source:** the workspace `public-documentation/` (`@rdd-toolkit/public-documentation`): the pages (`content/**.md`, 40 pages), the navigation data (`documentation.json`), the media (`media/`), the authoring guide (`README.md`), the format contract (`FORMAT.md`), the per-page source declarations (`sources.json`), the validator and the asset inventory. No other copy of a page, the navigation data or the media exists in the repository (guarded).
- **Outside the product package.** Neither the Documentation nor any presentation release is part of `rdd-toolkit`, and neither is distributed in it (`AGENTS.md` §6 *Presentation deliverables*; [distribution.md](distribution.md)).
- **Ownership.** The content was imported byte for byte from the Landing repository's Story v1/004 work on 2026-12-16 (40 pages and one media file, digests equal to the handover list `61c3d078…8688`; the navigation data converted mechanically, with 44 URLs deriving equally). **The freeze started at 21:00:09 CST that day; the commit that records it is `75879de`**: from then on, Documentation corrections are made only in the Toolkit.
- **The root `docs/` guides** stay documents of the product package, governed by the distribution contract; a page that restates one declares it as a source.

## Format version 1

`public-documentation/FORMAT.md` defines it and is closed: a change that alters what is accepted or refused, or a derived value, is a new major version.

- CommonMark with GFM under `unified` 11.0.5, `remark-parse` 11.0.0 and `remark-gfm` 4.0.1; no HTML, MDX or frontmatter; every heading ends with an authored `{#identifier}`; content starts at `##`.
- Navigation data: `formatVersion`, `methodologyVersion`, `navigation { siteName, home, groups }`, and `files[] { path, page }`; schema checks S-01 to S-06 run first.
- Content rules V-01 to V-37, with Landing's semantics (the validator was ported from Landing's committed modules at `e0f52e4`, with provenance, under MIT, on the Product Owner's authorization).
- Interfaces: `validate({ documentation, files, media }) → Problem[]` (`{ rule, file, line?, message }`, deterministic order) and `assetInventory(same) → Placeholder[]`; both pure.
- On the current content: `validate` returns no problem; the inventory has 21 placeholders, `VA-01` to `VA-21`, all still placeholders (no screenshot or diagram has been produced).

## Availability vocabulary

Owned by the Platforms page; five terms. **In development** (approved by the Product Owner, 2026-12-16): "Being built, or present in the Toolkit's development state but not yet verified in a released package. Not currently documented as available for general use. This Documentation describes what exists and what has been verified, without providing usage instructions."

The Documentation keeps four product states apart:

| State | Today |
|---|---|
| Verified released functionality | None: RDD Toolkit is not published and no released package exists |
| Verified development-package functionality | The last verified development package (Story v2/012, December 2026), which the pages call "the verified package"; **Available** and **Available with limitations** refer to it |
| Local committed development-state functionality | Capabilities committed and reconciled but in no verified package: the OpenAI Codex integration and adding an agent integration to an initialized project, both **In development**, with what exists and what was verified and no usage instructions |
| Remotely available source | The repository's remote revision, which may lag the local development state (as of 2026-12-16 it is `b1ee83d`, the v2 state; finding PP-1) |

**Publication restrictions**, enforced by a test on every page and in every production: no installation command for the unpublished package, and Installation states it is not available and offers nothing to run; migrating an existing project's knowledge is **Experimental**, its page states that the Release Blocker `RB-005` is open and offers nothing to run. Changing a term, its definition or a restriction needs authoritative evidence and the Product Owner's decision (PM-1). **Platform declarations** are not capability terms: the Platforms page states which operating systems the Toolkit declares as supported, by verification. Since the Product Owner's decision of 2026-12-20 (Story `v2.2/004`) Linux is declared supported as **Beta**, with its verified environments, evidence tiers and limitations stated on that page ([studio.md](studio.md#linux-beta-story-v22004)); macOS on Apple silicon stays the primary platform.

## Currency (PM-1)

`PRODUCT_METHODOLOGY.md` PM-1 is active since 2026-12-16: work that changes product behavior, a user-visible statement, an availability term, a verified platform fact or a declared source assesses the affected pages with the impact check, updates them, runs the validator, and refreshes a page's recorded source digests only through an explicit per-page verification citing its record. The impact check sees only declared sources; it is necessary but not sufficient, and every currency assessment also searches the pages for the changed facts and checks the release-dependent statements against their triggers. URLs and section identifiers are permanent unless the Product Owner decides a removal (`approved-removals.json`, empty).

## Presentation releases (PM-2)

Contract: `presentation-releases/MANIFEST.md`, manifest version 1.

- **Identities** `presentation-<n>` (no leading zero, no suffix; numeric order equals Landing's comparator), each one more than the last the ledger records, never reused. The authorized Git tag has the same name.
- **Kinds:** `internal`; `public-presentation`, which needs the Product Owner's separate, recorded decision and authorizes **eligibility for presentation on the public website only** — not a launch, deployment, npm publication, public repository access or product release; `local` integration artifacts in a `local-<timestamp>` namespace, never ordered, approved or presented.
- **Production** only with the release tool, from a committed, tagged, clean revision, at the Product Owner's checkpoints: the approval entry and the source commit (CP-1), the tag (CP-2), the production run (CP-3), the commit of the release (CP-4), the handover (CP-5); a public-presentation decision is CP-6. Approvals are typed entries quoting the Product Owner verbatim (`### Approval PA-<NNN>: <type> of presentation-<n>`); a mention, a working-tree-only entry or an agent's paraphrase is never an approval.
- **Immutable:** a produced directory holds exactly `manifest.json` and its tarballs and is never changed; the ledger `presentation-releases/ledger.jsonl` is append-only; a carried artifact is copied byte for byte and keeps its version, integrity and `producedBy`.
- **Three revisions** are recorded per release: the described product revision (`productRelease`, `<label>@<40-hex>`, the label `vN` or `vN-development`), each artifact's producing revision, and the source revision.

### The releases (as of 2026-12-17)

| Release | Kind | Documentation | Describes | Source | Approvals | Current status |
|---|---|---|---|---|---|---|
| `presentation-1` | `internal`, the **migration baseline** | `1.0.0` (the import, byte for byte) | `v2@b1ee83d…` | `75879de` | PA-001; PD-001 permits private, password-protected Product Owner review | **Permanently internal**; never eligible for public presentation; no artifact of it may enter a public-presentation release. **Landing's current pin** |
| `presentation-2` | `internal` | `1.1.0` (the first currency update) | `v3-development@f3c5281…` | `69ac0d9` | PA-002 (internal integration, verification and authorized access-controlled review only) | Superseded: its content was corrected in `1.2.0` |
| `presentation-3` | `public-presentation` | `1.1.0`, carried from `presentation-2` | `v3-development@f3c5281…` | `b714fd6` | PA-003 (public-presentation), PA-004 | Still eligible for presentation on the public website (PA-003 is not withdrawn). **Superseded by `presentation-5` as the preferred public-presentation release** (PD-002) |
| `presentation-4` | `internal` | `1.2.0` (the Reconcile currency update, with the MV15-F1 correction) | `v3-development@811650d…` | `f217cbd` | PA-005 (internal integration, verification and authorized access-controlled review only) | Internal; the producer of the `1.2.0` artifact |
| `presentation-5` | `public-presentation` | `1.2.0`, carried from `presentation-4` | `v3-development@811650d…` | `362517c` | PA-006 (public-presentation), PA-007 | **The current preferred public-presentation release** for future Landing integration (PD-002: a preference, not an adoption instruction) |

- **Releases are never edited.** Supersession and preference are recorded only as the Product Owner's decisions in Story `v3/004`. No manifest, tarball, tag or ledger line expresses them.
- **What a public-presentation approval covers:** eligibility for presentation on the public website only. Each one states that a public launch, deployment, publication, npm publication, public repository access and a product release are **not** authorized, and that separate pre-launch verification and explicit publication authorization remain mandatory. No launch has taken place.
- **Actual consumer adoption.** Landing pins `presentation-1` (observed read-only on 2026-12-17 at Landing's `6bab007`: release, kind and integrity equal to this repository's). `presentation-2` to `presentation-5` were handed over to the Product Owner, and Landing's adoption of them is deferred: Landing has built, promoted and deployed none of them.
- **Landing's gates**, checked by calling its gate functions, not by a build or deployment, accept `presentation-3` and `presentation-5` for a deployable build and refuse the internal releases.

## Verification state and limitations

- Verified: the import's digests and navigation equality; the validator on the content and on one refusing fixture per rule; every release's integrity, provenance and offline installation and consumption (for a carried artifact, through its byte identity with the producing release); recovery after interruption; production with external network blocked (in a disposable copy); the product package without any presentation path; the full `npm test` of 2026-12-16 (5,737 of 5,737, 7 skipped), and the Documentation and presentation suites on each later change (264 of 264 each).
- **Editorial:** the content was accepted on a selective review only; no comprehensive editorial review; screen-reader (VoiceOver) use not verified; Landing's 15 handed-off Toolkit inconsistencies (Issue `Q-033`) are open.
- **PP-1:** the In-development statements rest on committed evidence held only locally while the remote lags.
- `RB-003`, `RB-004` and `RB-005` stay open; the Documentation names `RB-004` and `RB-005` and does not name `RB-003`, as accepted by the Product Owner (MV15-F2).

## Story `v3/005`

Releases may now also carry the **presentation package** (`@rdd-toolkit/presentation`, appearance, snapshot and components for a website to draw RDD Toolkit's world). It is a Toolkit deliverable outside the product package and outside this Documentation. `presentation-6` (internal) is the first release that holds it; no public-presentation release holds it yet. The Documentation's own content is unchanged in kind; PM-1 currency applies as before.

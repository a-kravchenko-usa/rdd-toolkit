# Handoff to RDD Toolkit Landing — Toolkit Story v3/004 (T-1), at Specify

**From:** RDD Toolkit, Story v3/004 (Public Documentation Ownership & Presentation Release), specification revision 2, 2026-12-16. **For:** Landing Story v1/006, relayed by the Product Owner.

**Authority.** This note informs; it decides nothing in Landing. Landing keeps its authority over its own requirements, implementation and acceptance criteria. The Toolkit has not modified, and will not modify, the Landing repository.

## 1. Migration equivalence versus later content updates (approved by the Toolkit Product Owner)

- **`presentation-1` is the migration baseline:**
  - Documentation `1.0.0`;
  - the byte-identical import of Story 004's reconciled content, with its navigation converted mechanically;
  - **permanently `internal`**, never eligible for public presentation.
- **Landing's AC-042 should be evaluated against `presentation-1`.** Only the baseline guarantees that Story 004's release-dependent statements are "present unchanged". Landing's switch (its slice 7 freeze evidence, navigation equality and AC-040) uses the same release.
- **`presentation-2` will intentionally change content:** Documentation `1.1.0`, the Toolkit's first content of its own.
  - It changes release-dependent statements by design, including those under the "Integration added" triggers.
  - OpenAI Codex and adding an agent integration to an initialized project are each described as **In development** until a release candidate is verified.
  - Every changed release-dependent statement cites its trigger and evidence in the Toolkit's currency assessment.
- **Promotion waits for a separate decision.** Because the baseline is internal, Landing's `promote` cannot use it. A deployable Landing build waits for a `public-presentation` release, which exists only after a separate, explicit decision of the Toolkit Product Owner. That decision is not granted at this stage. It is not npm publication, public repository authorization or product release authorization.

## 2. Contract facts and differences known at Specify

Compared with brief T-1 §5 and Landing's committed consumer code at `e0f52e4` (read, not executed).

| # | Topic | Toolkit specification | Effect on Landing |
|---|---|---|---|
| 1 | Release identity | `presentation-<n>`, `n` = 1, 2, 3…, no leading zero, no suffix. The Git tag has the same name | Matches `compareReleases` (numeric collation). Landing's slice 4 assumption holds; no change needed |
| 2 | `productRelease` | `<label>@<40-hex described revision>`, for example `v2@b1ee83d6d0448f24338e78cd1d661ecf8013a57a` for the baseline, or `v3-development@<revision>`. The label distinguishes released from development states | A non-empty string, as gate 2 requires. If Landing's tests or provenance pin the brief's example values, they would need the new form |
| 3 | Three revisions | The described product revision (in `productRelease`), each artifact's `producedBy.commit`, and `source.commit` may all differ, for example in an approval-only carry-forward release | None. The fields are those of the brief. Landing should not assume they are equal |
| 4 | Possible additive field | A structured `describedProduct { revision, version, versionStatus }` is **proposed, not emitted**. Landing's parser ignores unknown top-level fields, but the field would extend the approved contract | Landing decides whether to adopt it. The Toolkit emits it only after Landing records adoption |
| 5 | Release directory | Exactly `manifest.json` and the named tarballs. The Toolkit's ledger, its record of identities, revisions and approvals, stays outside the release directory and is not handed over | Matches Landing's `adopt` pre-check |
| 6 | Releases root | One subdirectory per release | Matches `status --source` |
| 7 | Local integration artifacts | Kind `local`, identities in a separate `local-…` namespace, never ordered, approved or handed over as presentation candidates | Matches Landing's handling of `local` |
| 8 | Internal approval | Recorded in the Toolkit's ledger only. The manifest carries `publicPresentationApproval` (`null`, or `{ by, date, record }`) exactly as Landing parses it | None |
| 9 | Documentation package | `@rdd-toolkit/public-documentation`, `1.0.0` for the baseline. Minor versions for content changes, the major tied to `documentationFormat` | None expected |
| 10 | Format version 1 | Closed: any change to the accepted inputs or their meaning is a new major. The validator enforces V-01 to V-37 | None expected |
| 11 | `validate` and `assetInventory` interfaces | The Toolkit intends to accept Landing's current input form `{ documentation, files, media }`. The final `Problem` and `Placeholder` shapes are fixed during Plan and Implement | **To be confirmed in the final list (§3)** |

## 3. What follows

Before Landing adopts the baseline, the Toolkit hands over the **final list of format and manifest contract differences**, if any, as fixed by its implementation (Toolkit spec FR-052, AC-047). The source state of both repositories is re-established at that point.

## 4. Additions at Plan (2026-12-16; plan revision 2, approved)

These are planned, not implemented. The final list (§3) replaces them once implementation fixes the details.

| # | Topic | Planned | Effect on Landing |
|---|---|---|---|
| 12 | Content paths | Package files are `content/<slug path>.md` and `content/<section path>/index.md`. The `docs/` segment of Landing's tree is not kept. `files[]` maps each to its page | Matches Landing's adapter (`filesOf`) and fixture builder |
| 13 | Validator | A port of Landing's `markdown.ts`, `validate.ts`, `placeholders.ts` and the needed part of `model.ts` at `e0f52e4`, under MIT with provenance, authorized by the Toolkit Product Owner. Same parser versions: `unified` 11.0.5, `remark-parse` 11.0.0, `remark-gfm` 4.0.1, declared exactly, not bundled | Matches Landing's installed versions, so adoption installs nothing new |
| 14 | `Problem` | `{ rule, file, line?, message }`, where `rule` is `V-01` to `V-37` or `S-01` to `S-06` | Landing already reads `message` |
| 15 | Schema checks | New identifiers `S-01` to `S-06` for malformed `documentation.json`. Landing's TypeScript types enforced the same shape before | Reported as problems, not thrown |
| 16 | `Placeholder` | Landing's current shape, with `file` relative to `content/` | None |
| 17 | Artifact `package.json` | `private: true`; `exports` for `.` (`./dist/index.js`), `./package.json`, `./rdd-artifact.json` and `./documentation.json`; no scripts | `run-package.ts` resolves `.`. `private` does not affect a `file:` install |
| 18 | Contract documents | `public-documentation/FORMAT.md` and `presentation-releases/MANIFEST.md` in the Toolkit repository, not inside the artifacts | Landing cites them by release |
| 19 | Releases root | `presentation-releases/` also holds `ledger.jsonl` and `MANIFEST.md`, which are files, not release directories | `status --source` reads only subdirectories |
| 20 | Delivery | `presentation-1` is produced at the end of the Toolkit's first delivery boundary, before the currency work, and handed over as files by the Product Owner | Landing's slice 7 can start then |
| 21 | Build provenance | Each new Documentation artifact is compiled fresh from its producing revision, and its content files are compared byte for byte with that revision before packing. Carried-forward artifacts are never rebuilt | None. This strengthens `producedBy` |
| 22 | Approvals | Each release's internal approval, and any public-presentation decision, is a typed record quoting the Toolkit Product Owner, committed in the tagged source. The manifest's `publicPresentationApproval.record` cites it | None. The `{ by, date, record }` shape is unchanged |
| 23 | Releases after a correction | If the Toolkit's Reconcile changes page content, earlier releases and approvals are not reused for it. A new release follows, or a deferral is recorded, and the final handoff marks each release `current` or `superseded by presentation-<m>` | Landing should not assume a pinned release stays current after the Toolkit's closure |
| 24 | Real-package check | Before handover, the Toolkit installs the actual `presentation-1` tarball offline, with its exact dependencies, and calls `validate` and `assetInventory` as Landing's runner does. Expected results: `[]` and 21 rows | None |
| 25 | Freeze start | The freeze begins as soon as the Toolkit's import succeeds (its slice 2, when the post-import digest check passes). The import report records the time, and the later import commit records the event | From then on, Landing's Documentation content is read-only under its BR-02, and corrections go only to the Toolkit |

## 5. Evidence tiers: what Landing can rely on, and when

This separates the evidence needed to **adopt `presentation-1` and complete the migration switch** from the evidence needed for **full T-1 completion** and for **public presentation**. The Toolkit's delivery order is A0 to A4 (baseline), then B1 to B4, then Reconcile.

| Tier | Purpose | Evidence (brief T-1 §7 items) | Available |
|---|---|---|---|
| **1. Adopt `presentation-1` and complete the switch** | Landing slice 7: freeze evidence, navigation equality, Landing AC-040, AC-042 and AC-044 | Item 1, import digests; item 2, navigation equality; item 3, the validator in the Toolkit gates, passing on the imported content and failing one fixture per rule; item 4, the `presentation-1` directory (`internal`, tagged, clean, `rdd-artifact.json`) with its ledger record; item 7, the source state. Also the final contract differences, the authoring guide diff and the real-package offline check | End of the Toolkit's baseline boundary (A4) |
| **2. Full T-1 completion** | Closure of Toolkit Story v3/004 | Item 6 in full:<ul><li>Product Methodology obligations PM-1 and PM-2, **adopted at A0**, before `presentation-1`;</li><li>the impact-detection check, **pending after A4** (B1);</li><li>the Fundamental description, **pending after A4** (written at Reconcile).</li></ul>Also `presentation-2`, the currency assessment, the approval request, the final post-Reconcile verification and the final release list | End of the Toolkit's Reconcile |
| **3. Public-presentation approval** | Landing's first deployable build | Item 5: a currency assessment, the pre-publication source verification, an approval request (stating the editorial status, the restrictions and that `RB-003`, `RB-004` and `RB-005` are open), the Toolkit Product Owner's separate decision, and a `public-presentation` release | Conditional, after `presentation-2` |

**Pending after A4:** the impact-detection check, the Fundamental description, the currency update and its release, and everything in tier 3. `presentation-1` stays `internal` permanently and never becomes deployable.

**A decision for Landing's Product Owner.** Brief T-1 §7 says Landing MV-07 checks the evidence "before its unit C". At A4, item 6 is only partly available: the Product Methodology obligations are present, but impact detection and the Fundamental description are pending. Landing's Product Owner decides whether Landing may adopt `presentation-1` and complete its switch with item 6 partial, completing item 6 later. Without that decision, Landing's slice 7 waits for the Toolkit's Reconcile. The Toolkit does not reinterpret or weaken Landing's acceptance requirements. Item 5 concerns only a deployable build and does not affect slice 7.

### Landing's decision (relayed by the Product Owner, 2026-12-16)

**Landing's Product Owner has authorized early adoption of `presentation-1` with exactly two items of brief §7 item 6 deferred:**

- the impact-detection check, delivered in the Toolkit's slice 6;
- the Fundamental description, written at the Toolkit's Reconcile.

All other applicable baseline acceptance evidence **remains mandatory** at handover. That covers tier 1 in full, and the Product Methodology obligations PM-1 and PM-2, adopted in the Toolkit's slice 1. Landing's own acceptance criteria are otherwise unchanged, and the Toolkit has not reinterpreted them. The two deferred items are delivered to Landing in the tier-2 handoff.


## 6. Final contract and tier-1 evidence (Implement, slice 5.1, MV-06; 2026-12-16)

Compared, read only, with Landing's committed consumer at `e0f52e4` (`toolkit/consumer.ts`, `toolkit/documentation.ts`, `toolkit/run-package.ts`, `docs/artifact.ts`). The Toolkit's contract documents are [`public-documentation/FORMAT.md`](../../../../../public-documentation/FORMAT.md) (format version 1) and [`presentation-releases/MANIFEST.md`](../../../../../presentation-releases/MANIFEST.md) (manifest version 1).

### 6.1 Final contract differences

| # | Topic | Toolkit, as implemented | Effect on Landing |
|---|---|---|---|
| 12 | `validate` result | A list of `Problem` objects `{ rule, file, line?, message }` (`rule` is `S-01`…`S-06` or `V-01`…`V-37`), in a deterministic order: schema, navigation and files, then pages in reading order by line. `[]` when valid | Landing's `checkDocumentation` accepts it (an array) and prints each problem's `message`. **The file and line are then not shown**: navigation messages name their URL, but page messages do not name their file. Landing may print `rule`, `file` and `line` as well; its choice |
| 13 | Message text | Landing's messages, except V-07, V-08 and V-20, which name `content/`, `documentation.json` and `media/` instead of `content/docs/`, `docs/hierarchy.ts` and `public/media/docs/` | Landing's own validator tests restated against the Toolkit's validator (its UT-C2) should compare `rule`, `file` and `line`, not Landing's former message strings |
| 14 | Schema checks | S-01 to S-06 run first; content rules run only on well-formed data | No effect on well-formed data. Malformed navigation data is refused with `file: "documentation.json"` |
| 15 | `assetInventory` | `Placeholder` is Landing's shape (`id`, `kind`, `purpose`, `shows`, `caption`, `alt`, `url`, `file` relative to `content/`, `line`, `section`); on the imported content it equals Landing's own result field for field (21 rows, VA-01 to VA-21). It throws on data that fails the schema checks | None |
| 16 | Package `exports` | `.` → `./dist/index.js` (a string), plus `./package.json`, `./rdd-artifact.json` and `./documentation.json`. The entry exports `validate`, `assetInventory`, `formatVersion`, `buildModel`, `modelOf`, `hierarchyOf` and `root` | Landing's `run-package.ts` resolves a string `.` entry. Its availability guard module ships in `dist/` but is not exported |
| 17 | Package files | `package.json`, `rdd-artifact.json`, `documentation.json`, `LICENSE`, `dist/*.js`, `dist/*.d.ts`, `content/**.md`, `media/**`. No source maps, tests, fixtures or `sources.json` | Landing's license-notice step finds `LICENSE` |
| 18 | Dependencies | `unified` 11.0.5, `remark-parse` 11.0.0, `remark-gfm` 4.0.1, exact; not bundled | Landing's install resolves them like any dependency; the Toolkit's IT-R9 installs the real package offline from the local npm cache and consumes it (`[]`, 21 rows) |
| 19 | `private: true` | Kept in the artifact (PL-4) | `npm install <tarball>` works; nothing is published |
| 20 | Manifest fields | Exactly manifest version 1; nothing beyond Landing's approved contract. The proposed `describedProduct` (row 4) is **not emitted**, and `studioBuiltFrom` stays reserved | None |
| 21 | Ledger `drift` | `[]` on `presentation-1`, because source declarations arrive with impact detection (slice 6). **By the Product Owner's decision this is not a verified absence of Documentation drift**: impact detection is pending until slice 6 | The ledger is not handed over; for information only. Landing should not read `presentation-1` as drift-checked |

No difference requires a change to Landing's gates 2 to 7 or coherence rules 1 to 4.

### 6.2 Brief T-1 §7 mapping (AC-042 against the baseline; FR-009)

| Brief §7 item | Toolkit evidence | Tier 1 status |
|---|---|---|
| 1. The import | [import-report.md](./import-report.md): every page and the media file with its SHA-256, equal to the handover list (`61c3d078…8688`), checked before and after the import (MV-02); `public-documentation/test/fixtures/import-sha256.txt` | **Ready** |
| 2. Navigation equality | The model from `documentation.json` equals the model from `hierarchy.ts` across 44 URLs, with a negative control (MV-03); `import-model.json`; GT-D5. Also checked against Landing's own modules at `e0f52e4` on the evidence content: equal field for field | **Ready** |
| 3. The validator in the Toolkit gates | GT-D1 (real content `[]`), UT-D2 (one refusing fixture per rule V-01 to V-37, each yielding exactly that rule at its file and line), recorded in `tests/status/TEST-STATUS.md` | **Ready** |
| 4. A release directory | `presentation-1`: `internal`, tagged, clean, with `rdd-artifact.json` and the ledger line | **After CP-1 to CP-4** |
| 5. A public-presentation approval | Not for the baseline, which is permanently internal | Tier 3 |
| 6. Governance | PM-1 and PM-2 adopted at CP-0 (2026-12-16; PM-1 activates in slice 6 under its bootstrap rule). Impact detection (slice 6) and the Fundamental description (Reconcile) are the two items Landing's decision defers | **Partial, as Landing decided** |
| 7. Source state | The start record at Specify ([research notes §1–§2](./research-notes.md)) and again at Implement (implementation log, 1.2), re-established before production | **Ready**; re-established at CP-3 |

**Freeze start:** 2026-12-16 21:00:09 CST (`2026-12-17T03:00:09.262Z`), when the import's post-import check passed. The commit that records the import is the `presentation-1` source commit; its hash is entered in the ledger as `freezeStart` at production.

## 7. H-1 handover: `presentation-1` (prepared 2026-12-16; handed over by the Toolkit Product Owner at CP-5)

### 7.1 What is handed over

| Item | Value |
|---|---|
| Release directory (absolute path) | `/Users/you/Desktop/products/rdd_toolkit/presentation-releases/presentation-1/` |
| How | Copied as files, exactly the two below, by the Toolkit Product Owner. The Toolkit writes nothing into Landing. No registry, network or repository access. The ledger is not handed over |
| `manifest.json` | 863 bytes, SHA-256 `259fc20298bff988fe1997dc91dbd64776eb256b1a040441140609d485edd170` |
| `rdd-toolkit-public-documentation-1.0.0.tgz` | 158,311 bytes, SHA-256 `5eb56a98b0044956e1e0b09b89d0e46953be84c527347e35241885558bda3fc5`, integrity `sha512-dYIxp/uErg/zPlR0QzMIXXC/zkDASENta7FI2y1hAWIpMQnYMRj/Qt0+HCsWXrwLpSNeFM5vCMjS+WOy17eHyw==` |
| Release | `presentation-1`, kind `internal`, the **migration baseline**, permanently ineligible for public presentation (PA-001) |
| `productRelease` | `v2@b1ee83d6d0448f24338e78cd1d661ecf8013a57a` (described product revision) |
| Source | commit `75879de9ab4be597d50864b82a5a69b01ae2ca44`, tag `presentation-1`, clean; also the artifact's producing revision |
| Committed in the Toolkit | `9e8e00cb8bac0061734232e52d0f4dc85e646726` (local; not pushed) |
| Artifact | `@rdd-toolkit/public-documentation` `1.0.0`, `private`, format version 1; dependencies `unified` 11.0.5, `remark-parse` 11.0.0, `remark-gfm` 4.0.1 |
| Contracts | `manifest: 1`, `documentationFormat: 1` |
| Freeze start | The import passed its post-import check at 2026-12-16 21:00:09 CST; the commit that records it is `75879de9ab4be597d50864b82a5a69b01ae2ca44` (the ledger's `freezeStart`). From then on, Documentation corrections are made only in the Toolkit |

### 7.2 Tier-1 evidence (all mandatory items under Landing's decision)

| Brief §7 item | Evidence | Status |
|---|---|---|
| 1. The import | [import-report.md](./import-report.md): 42 files with SHA-256 equal to the handover list `61c3d078…8688`, checked before and after; the evidence copy still verifies. In the release, the 41 content and media files equal those digests (GT-D2, recorded) | **Complete** |
| 2. Navigation equality | Model equality over 44 URLs with a negative control (MV-03); the release's `documentation.json` derives the same model (GT-D5 against `presentation-1`, recorded); equal field for field to Landing's own modules at `e0f52e4` | **Complete** |
| 3. The validator in the Toolkit gates | GT-D1 (real content `[]`, 21 placeholders) and UT-D2 (one refusing fixture per rule V-01 to V-37), recorded in `tests/status/TEST-STATUS.md`; the actual tarball, installed offline, returns `[]` and 21 rows | **Complete** |
| 4. A release directory | `presentation-1`: `internal`, tagged, clean, with `rdd-artifact.json` equal to its entry, integrity equal across tarball, manifest and ledger; the ledger line records the baseline, the three revisions, PA-001 and the freeze start. Landing's own gates 2, 5, 6, 7 and coherence rules 2, 4, 5 at `e0f52e4` accept it; a deployable build is refused | **Complete** |
| 5. A public-presentation approval | Not applicable: the baseline is permanently internal | Tier 3 |
| 6. Governance | PM-1 and PM-2 adopted (CP-0). **Deferred by Landing's decision:** the impact-detection check (slice 6, H-2) and the Fundamental description (Reconcile, H-5) | **Complete as decided** |
| 7. Source state | Start records at Specify, at Implement, and before production (MV-01, 2026-12-16 21:40 CST): all equal | **Complete** |

Also for Landing: the final contract differences (§6.1, rows 12 to 21), none requiring a change to Landing's gates. **The ledger's empty `drift` for `presentation-1` is not a verified absence of Documentation drift**: impact detection is pending until slice 6.

### 7.3 Not in this handover

Impact detection (H-2), the first currency update and `presentation-2` (H-3), any public-presentation decision (H-4), and the Fundamental description with the final release list (H-5). Nothing here authorizes npm publication, a public repository release, a product release, a deployment or a push.

## 8. H-2: impact detection (2026-12-16)

The first item Landing's decision deferred from tier 1 (brief §7 item 6), now present in the Toolkit:

- **Declarations:** `public-documentation/sources.json`: every one of the 40 pages declares the Toolkit files its statements restate, with each file's SHA-256 as last verified (basis `b1ee83d`, derived from Landing Story v1/004's content evidence; [sources-derivation.md](./sources-derivation.md)). 71 distinct files, including Fundamental knowledge, the distributed methodology's resources, `docs/preparing-an-existing-project.md`, `PLATFORMS.md` and the code the evidence cites.
- **The check:** `node tools/presentation/dist/cli.js impact [--json]`, read-only; exit 0 for no drift, 1 for drift, 2 for invalid declarations. `verify-page <page> --record <path#anchor>` refreshes one page at a time, only with a record of the check and only from committed sources.
- **In the Toolkit's gates:** GT-D4 (declarations complete and well formed) and GT-D8 (every declared source selects the Documentation's tests in an affected run), recorded with UT-R5.
- **Governance:** PM-1 is active (2026-12-16); every Story, fix or direct change that touches a declared source now assesses and updates the affected pages.
- **First real result:** 27 of 40 pages have sources changed since `b1ee83d` (Stories v3/002 and v3/003). They are the subject of the first currency update (slice 7) and of `presentation-2`. `presentation-1` stays as it is; its empty `drift` field predates the declarations and is not a verified absence of drift.

The Fundamental description, the second deferred item, follows at the Toolkit's Reconcile (H-5).

## 9. Coordination: access-controlled review (2026-12-16)

Decisions of the Toolkit Product Owner that bear on Landing; recorded in the Toolkit's [implementation log](./03-implementation-log.md#decision-pd-001-protected-product-owner-review-of-presentation-1-clarifies-pa-001).

- **PD-001 (presentation-1).** PA-001 permits **private Product Owner review** of `presentation-1` on internet-reachable infrastructure protected by an effective password wall; the intended initial target is `rddtoolkit.clutchbook.org`. This is access-controlled review, **not public presentation**: `presentation-1` stays permanently internal, immutable and ineligible for public presentation, and no artifact it produced may enter a `public-presentation` release. **Landing Story 007 owns the protected deployment's implementation and verification.** The decision does not authorize an actual deployment.
- **PA-002 (presentation-2, when produced).** Internal integration, verification, and explicitly authorized access-controlled Product Owner review only; not public presentation, public deployment, npm publication, public repository access or a product release.
- **For Landing's gates.** Landing's gate 7 at `e0f52e4` admits only `public-presentation` releases in a `deployable` build. A protected-review build of an `internal` release is therefore Landing's own build path to define in Story 007; nothing in the Toolkit's releases, manifests or contracts changes for it.

## 10. H-3 handover: `presentation-2` (prepared 2026-12-16; handed over by the Toolkit Product Owner at CP-5)

### 10.1 What is handed over

| Item | Value |
|---|---|
| Release directory (absolute path) | `/Users/you/Desktop/products/rdd_toolkit/presentation-releases/presentation-2/` |
| How | Copied as files, exactly the two below, by the Toolkit Product Owner; the Toolkit writes nothing into Landing; the ledger is not handed over |
| `manifest.json` | 875 bytes, SHA-256 `85c80bdacfe635132fbb975a6e1b96bf87b21ee92a1efe026a4da4d9b4a8b9be` |
| `rdd-toolkit-public-documentation-1.1.0.tgz` | 158,888 bytes, SHA-256 `63af959aa7d60568ecf17bef47164f748ec64f816fc36776c9435f4baeca515e`, integrity `sha512-8oOHTKQ1rfvjMnyFqmh8ACQSKfGLJHXBSOKT9v3T4V7Ig8YNyzvzn6rRxD54Rvlxnrhh76TYNR23lPqsparCfQ==` |
| Release | `presentation-2`, kind `internal` (PA-002: internal integration, verification, and explicitly authorized access-controlled Product Owner review only) |
| `productRelease` | `v3-development@f3c528108ecea15966b6583c8732834ee32e2548`, the Toolkit's local, committed development state; not on the Toolkit's remote |
| Source | commit `69ac0d9f302a6817a932e5f6ff05e653fbb7d69e`, tag `presentation-2`, clean; also the artifact's producing revision |
| Committed in the Toolkit | `7e689b0004282915d64aca83e0df2a77b1c62670` (local; not pushed) |
| Artifact | `@rdd-toolkit/public-documentation` `1.1.0`, format version 1, same dependencies as `1.0.0` |

### 10.2 What changed for Landing

- **Content:** 10 pages changed (the CP-W availability wording: OpenAI Codex and adding an integration are **In development**, and a new Platforms section `#in-development`; the Platforms terminology clarification). Every other page and the media are byte-identical to `presentation-1`.
- **Navigation:** no page added, removed or retitled, and no written state changed, so Landing's pinned navigation expectations hold. All 44 URLs and all 357 section identifiers of `presentation-1` are kept; one section identifier is added, `/docs/reference/platforms/#in-development`.
- **Release-dependent statements:** the 17 statements of Landing Story v1/004's record whose triggers fired ("Integration added"; "Adding an integration to an initialized project becomes possible") are handled in the Toolkit's [currency assessment](./currency-assessment.md) §5; they change by design in `presentation-2`.
- **Contracts:** unchanged (`manifest: 1`, `documentationFormat: 1`); Landing's gates 2, 5, 6, 7 and coherence rules 2, 4, 5 accept it (checked read-only against Landing's `consumer.ts` at `e0f52e4`); a `deployable` build refuses it (kind `internal`).

### 10.3 Evidence

| Evidence | Where |
|---|---|
| Release verification (MV-08): consistency, integrity and provenance, content equal to the verified sources, permanence, the actual tarball installed offline and consumed (`[]`, 21 rows), `presentation-1` preserved | Toolkit implementation log, slice 8.1 |
| Currency assessment, with the per-page verification record and the dependency-coverage limitation | [currency-assessment.md](./currency-assessment.md) |
| Impact detection (H-2) | §8 above |
| **The public-presentation approval request** | [approval-request.md](./approval-request.md), for the Toolkit Product Owner's separate decision (CP-6) |

The ledger's empty `drift` for `presentation-2` means only that every declared source equals its verified digest; it is **not** proof of complete semantic accuracy.

### 10.4 Status (CP-5, 2026-12-16)

**H-3 delivered to and received by the Toolkit Product Owner; Landing adoption pending.** The Product Owner: "I acknowledge receipt of the H-3 release directory and its supporting evidence. Landing adoption is deliberately deferred. Landing will retain presentation-1 for its current integration and protected deployment preparation." Landing has **not** installed or independently verified `presentation-2`; the compatibility results in §10.2 are the Toolkit's read-only checks against Landing's committed consumer code.

## 11. H-4 handover: `presentation-3`, the public-presentation release (prepared 2026-12-16; handed over by the Toolkit Product Owner at CP-5)

### 11.1 What is handed over

| Item | Value |
|---|---|
| Release directory (absolute path) | `/Users/you/Desktop/products/rdd_toolkit/presentation-releases/presentation-3/` |
| How | Copied as files, exactly the two below, by the Toolkit Product Owner; the Toolkit writes nothing into Landing; the ledger is not handed over |
| `manifest.json` | 1,132 bytes, SHA-256 `d506793f7569fa6d888c5f53cbb1dc8d52c9e41a96bbbb3c198fae29c1fdd515` |
| `rdd-toolkit-public-documentation-1.1.0.tgz` | 158,888 bytes, SHA-256 `63af959aa7d60568ecf17bef47164f748ec64f816fc36776c9435f4baeca515e`, integrity `sha512-8oOHTKQ1rfvjMnyFqmh8ACQSKfGLJHXBSOKT9v3T4V7Ig8YNyzvzn6rRxD54Rvlxnrhh76TYNR23lPqsparCfQ==`; **byte-identical to `presentation-2`'s** |
| Release | `presentation-3`, kind **`public-presentation`** |
| Artifact | `@rdd-toolkit/public-documentation` `1.1.0`, carried forward, never rebuilt; `producedBy` `presentation-2` at `69ac0d9f302a6817a932e5f6ff05e653fbb7d69e` |
| `productRelease` | `v3-development@f3c528108ecea15966b6583c8732834ee32e2548` (the Toolkit's local, committed development state) |
| Source | commit `b714fd63d5a98f63dcf3ec8d6e22ec5d6ad966b2`, tag `presentation-3`, clean |
| Committed in the Toolkit | `4677a96d4d6441e44e92297424a9576ff9d41049` (local; not pushed) |
| `publicPresentationApproval` | `{ by: "Toolkit Product Owner", date: "2026-12-16", record: "…/03-implementation-log.md#approval-pa-003-public-presentation-of-presentation-3" }` |

### 11.2 Approvals and what they authorize

- **PA-003** (public-presentation): Documentation `1.1.0` of `presentation-2`, carried byte for byte into `presentation-3`; "eligibility for presentation on the public website" only. Not an actual public website launch, deployment, npm publication, public repository access or a Toolkit product release. Restated with the correct revision after discrepancy D-CP6 (audit record in the Toolkit's implementation log).
- **PA-004** (internal-release): the required release-process approval for `presentation-3`; it changes neither the kind nor authorizes publication or deployment.
- **Before an actual public launch**, the currency, editorial, availability-wording, accessibility and publication checks are to be assessed separately (the Product Owner at CP-6).

### 11.3 Verification results

| Evidence | Result |
|---|---|
| Release consistency | `check` consistent on the committed root (three releases); the ledger append-only |
| Byte identity and provenance | `cmp` identical to `presentation-2`'s tarball; integrity, version and `producedBy` unchanged; three distinct revisions recorded (described `f3c5281`, produced `69ac0d9`, source `b714fd6`) |
| Offline install and consumption | the tarball installed with `npm install --offline --ignore-scripts` in a temporary project; lockfile integrity equal; `validate` `[]`, `assetInventory` 21 rows, 44 URLs |
| Permanence | identical to `presentation-2`: all 44 URLs and 357 section identifiers of `presentation-1` kept; `#in-development` added |
| **Landing eligibility — gate functions only** | Landing's own `consumer.ts` at `e0f52e4` and at `e997d94`, called read-only in a scratch directory: gates 2, 5 (phase `documentation`), 6 and coherence rules 2, 4, 5 pass; `checkEligibility("deployable")` **accepts `presentation-3`** and **refuses `presentation-1` and `presentation-2`**. **No deployable build, promotion or deployment was run**; those are Landing's own operations and checkpoints |
| Currency and pre-publication evidence | [currency-assessment.md](./currency-assessment.md) §8; [approval-request.md](./approval-request.md) §3.1 and §3.3 |

### 11.4 Outstanding limitations (all preserved)

- **PP-1:** the In-development statements (OpenAI Codex; adding an integration) rest on committed development-state evidence held only locally; the Toolkit's remote is at `b1ee83d`. The four states stay distinct: verified released functionality (none), verified development-package functionality, local committed development-state functionality, remotely available source.
- **Editorial:** selective acceptance only (Landing Story v1/004); no comprehensive editorial review; VoiceOver not verified; the 10 changed pages carry the Product Owner's CP-W wording with no separate editorial review.
- **Visuals:** the 21 placeholders VA-01 to VA-21 remain placeholders.
- **Open:** Issues `Q-033`, `Q-034`; Release Blockers `RB-003`, `RB-004`, `RB-005`. Publication restrictions (Installation **Not available**; migration **Experimental**) enforced.
- **Semantic accuracy:** an empty `drift` is not proof of complete semantic accuracy (currency assessment §8.2).
- **Reconcile boundary:** if the Toolkit's final Reconcile currency assessment requires any Documentation content change, a new artifact and a new public-presentation approval are needed; `presentation-3` then covers only its own content.

### 11.5 Status (CP-5, 2026-12-16)

**H-4 delivered to and received by the Toolkit Product Owner; Landing adoption deferred.** The Product Owner accepted "the committed presentation-3 release at 4677a96d4d6441e44e92297424a9576ff9d41049, and the complete H-4 handover". Landing has **not** adopted `presentation-3`, completed a deployable build, promoted an artifact or performed a deployment; nothing here claims otherwise.

## 12. H-5 handover: `presentation-4` (prepared 2026-12-16; not yet handed over)

### 12.1 What is handed over

| Item | Value |
|---|---|
| Release directory (absolute path) | `/Users/you/Desktop/products/rdd_toolkit/presentation-releases/presentation-4/` |
| How | The Toolkit Product Owner copies exactly the two files below. The Toolkit writes nothing into Landing, and the ledger is not handed over |
| `manifest.json` | 875 bytes, SHA-256 `587b236a221a969b20ca8873eda46fd18c7d41234d1baad6760b105a6d1f5d07` |
| `rdd-toolkit-public-documentation-1.2.0.tgz` | 158,909 bytes, SHA-256 `3d4cb7f79dba1842994af1b2e0a7ff417ebf46cae4b0c79f00ddf1c90f82e823`, integrity `sha512-QRlhDXjZ7h5zKftZ6jZb7cBS7z+UiaqH5fTsD/wCWitH7u/UvvwVGE9Z/BNfbDFVeGerKpsfKex84tyzt/tzGw==` |
| Release | `presentation-4`, kind **`internal`** |
| Artifact | `@rdd-toolkit/public-documentation` `1.2.0`, new; `producedBy` `presentation-4` at `f217cbd9a83b936e5724d2609e3228076393a1ad` |
| `productRelease` | `v3-development@811650dcf3c1ac707fff4ee13e61640ef187f7c6` (the Reconcile commit; the same product files as `f3c5281`) |
| Source | Commit `f217cbd9a83b936e5724d2609e3228076393a1ad`, tag `presentation-4`, clean |
| Committed in the Toolkit | `01b149f4a36b706e2ee8ac595b6d3bfc7c25e35a` (local, not pushed) |
| Approval | [PA-005](./03-implementation-log.md#approval-pa-005-internal-release-of-presentation-4): internal integration, verification and authorized access-controlled review only. Not public presentation, deployment, publication, npm publication, public repository access or a product release |

### 12.2 What changed for Landing

- **Content:** one sentence on Troubleshooting (MV15-F1). Everything else is byte-identical to `presentation-3`'s `1.1.0`, including `documentation.json`, all URLs and all 358 section identifiers.
- **Eligibility:** `presentation-4` is `internal`. Landing's gate 7 refuses it for a deployable build, which was verified read-only against Landing's `consumer.ts` at `6bab007`. The public-presentation release of this content is proposed as `presentation-5` and requires a separate CP-6 decision ([approval-request-presentation-5.md](./approval-request-presentation-5.md)).

### 12.3 Evidence

The release verification is in [04-reconcile.md §10.7](./04-reconcile.md#107-release-verification), and the currency assessment in [currency-assessment.md §9](./currency-assessment.md#9-final-assessment-at-reconcile-fr-051-ac-046).

### 12.4 Outstanding limitations (all preserved)

- PP-1 and MV15-F2.
- The editorial limitations: selective review only; VoiceOver not verified.
- The 21 deferred visuals.
- `Q-033` and `Q-034` Open; `RB-003`, `RB-004` and `RB-005` Open.
- The publication restrictions.

### 12.5 Status (2026-12-17)

- **H-5 accepted** by the Toolkit Product Owner as received. Landing adoption of `presentation-4` is **deferred**: Landing's pin remains `presentation-1`, and no Landing build, promotion or deployment took place.
- `presentation-5` (the public-presentation release of the same `1.2.0` artifact) was approved at CP-6 (PA-006, PA-007). After its production and verification, this handover is extended to it in §13.

## 13. Final T-1 handover: `presentation-5`, the preferred public-presentation release (prepared 2026-12-17)

This extends H-5, as the Product Owner directed. The Toolkit Product Owner copies the files; the Toolkit writes nothing into Landing.

### 13.1 What is handed over

| Item | Value |
|---|---|
| Release directory (absolute path) | `/Users/you/Desktop/products/rdd_toolkit/presentation-releases/presentation-5/` |
| `manifest.json` | 1132 bytes, SHA-256 `b3ddae11364d7afd41450bdb89add573937ce93f3417fb81f6163b28af525494` |
| `rdd-toolkit-public-documentation-1.2.0.tgz` | Byte-identical to `presentation-4`'s: 158,909 bytes, SHA-256 `3d4cb7f79dba1842994af1b2e0a7ff417ebf46cae4b0c79f00ddf1c90f82e823`, integrity `sha512-QRlhDXjZ7h5zKftZ6jZb7cBS7z+UiaqH5fTsD/wCWitH7u/UvvwVGE9Z/BNfbDFVeGerKpsfKex84tyzt/tzGw==` |
| Release | `presentation-5`, kind **`public-presentation`** |
| Artifact | `@rdd-toolkit/public-documentation` `1.2.0`, carried forward and never rebuilt; `producedBy` `presentation-4` at `f217cbd9a83b936e5724d2609e3228076393a1ad` |
| `productRelease` | `v3-development@811650dcf3c1ac707fff4ee13e61640ef187f7c6` |
| Source | Commit `362517cc48a573f2c60c067e593fde91c46130c3`, tag `presentation-5`, clean |
| Committed in the Toolkit | `3257fb154e423ab7bde80617d2707e68654f3f03` (local, not pushed) |
| `publicPresentationApproval` | `{ by: "Toolkit Product Owner", date: "2026-12-17", record: "…/03-implementation-log.md#approval-pa-006-public-presentation-of-presentation-5" }` |

### 13.2 Approvals, preference and what they authorize

- **PA-006 (public-presentation)** authorizes **eligibility for presentation on the public website only**. It is not a public launch, deployment, publication, npm publication, public repository access or a Toolkit product release. Separate pre-launch verification and explicit publication authorization remain mandatory, and every limitation, availability classification, Release Blocker and pre-publication restriction stays in force.
- **PA-007 (internal-release):** release production, internal integration, verification and authorized access-controlled review.
- **PD-002:** `presentation-5` supersedes `presentation-3` as the **preferred** public-presentation Documentation release for future Landing integration. This is a preference, **not an adoption instruction**. Landing's pin (`presentation-1`) is preserved, and future integration uses the latest appropriate compatible release, respecting T-2 and Story 006's coordination boundaries. `presentation-3` is not withdrawn and stays immutable.

### 13.3 Verification results

The full set is in [04-reconcile.md §13.4](./04-reconcile.md#134-release-verification).
- The artifact is byte-identical to `presentation-4`'s, and `presentation-4`'s tarball was installed offline and consumed.
- `check` reports consistent, and the ledger is append-only.
- Landing's gates, checked read-only at Landing `6bab007`: 5, 6, 7 (`verification`, `local`, `deployable`) and coherence 1 to 5 pass. That is eligibility only, not a Landing build.

### 13.4 Outstanding limitations (all preserved)

- PP-1: the In-development statements rest on local, unpushed evidence; the remote is `b1ee83d`.
- MV15-F2.
- The editorial limitations: selective review only; VoiceOver not verified.
- The 21 deferred visuals.
- `Q-033` and `Q-034` Open; `RB-003`, `RB-004` and `RB-005` Open.
- The publication restrictions: Installation Not available; migration Experimental.

### 13.5 Status

Prepared. Landing has adopted neither `presentation-4` nor `presentation-5`, and no Landing build, promotion or deployment took place.

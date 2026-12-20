# 004-public-documentation-ownership-and-presentation-release — Technical Plan

**Revision 2, 2026-12-16.** This plan is based on the approved [specification revision 2](./01-spec.md) and refines [architecture-proposal.md](./architecture-proposal.md) revision 2 into a buildable design; where they differ, this plan governs (§0.3). Revision 2 applies the Product Owner's approval of PL-1 to PL-9 and six required corrections ([§10](#10-revision-log)).

## 0. Summary

### 0.1 Approach

- **New parts, no product change.** The Story adds two workspaces and one committed directory, with no change to product code under `apps/` or `packages/`:
  - `public-documentation/`: the deliverable;
  - `tools/presentation/`: import, impact detection and release production;
  - `presentation-releases/`: the immutable releases and their ledger.
- **The validator is ported, not reinvented** (PL-2, authorized). Landing's committed validator modules at `e0f52e4` are ported with their provenance recorded, so rule semantics stay identical by construction. The schema checks are added on top (PL-9).
- **Baseline first** (PL-6). The first delivery boundaries (A0 to A4) end with `presentation-1`, and Landing's evidence for it is separated from the evidence for full completion and for public presentation (§5.6).
- **Releases are simple and safe.**
  - One exclusive `mkdir` of the staging directory serializes `produce` and `recover`.
  - Every check runs before anything is placed.
  - The package is built fresh from the producing revision, and its contents are compared with that revision.
  - One `rename` places the release, and a ledger `rename` is the commit point.
  - `recover` resolves every leftover state idempotently, including a release that committed before cleanup (§1.7).
- **Git is read, never written.** The tool uses a fixed allow-list of read-only Git commands. Commits and tags are the Product Owner's checkpoints (§5.5).
- **Approvals are structured records.** An approval is a typed entry quoting the Product Owner's words, committed in the tagged source at the Product Owner's own commit checkpoint. The tool checks its form; it never treats a mere mention, or the existence of a file, as an approval (§1.9).

### 0.2 Approvals recorded

| Date | Approval | Status |
|---|---|---|
| 2026-12-16, with the Plan request | "I explicitly approve the exact revised wording of the Presentation deliverables invariant in architecture-proposal.md revision 2, section 6.1." | Applied at CP-0 during Implement |
| 2026-12-16, with the Plan request | "I also approve the substance of PM-1 and PM-2 as drafted in section 6.2." | Formal adoption through `/rdd-reconcile-methodology` at CP-0 |
| 2026-12-16, Plan review | "I approve the proposed architecture, delivery boundaries, verification strategy, and all nine Product Owner decisions, subject to the corrections below." PL-1 to PL-9 approved (§8) | Applied in this revision |
| 2026-12-16, Plan review, PL-2 | "I explicitly authorize porting the identified Landing validator modules from revision e0f52e4 into the Toolkit under MIT, preserving provenance and applicable license obligations." | §1.3 |
| 2026-12-16, Plan review, PL-7 | "Standing authorization for test runs estimated at up to 15 minutes. Record estimates beforehand and request authorization above that threshold." | §5.4 |

Nothing here authorizes public presentation, npm publication, a Git mutation by an agent, a push, or a public repository release.

### 0.3 Refinements of the architecture proposal

| Proposal | Plan | Reason |
|---|---|---|
| `tools/presentation-release/` | `tools/presentation/` (`@rdd-toolkit/presentation-tools`) | One development tool holds the import, impact detection and releases, all of which read the repository and none of which belongs in the shipped package |
| `presentation-releases/RELEASES.md` | `presentation-releases/ledger.jsonl` (one JSON object per line, append-only) | Append-only is a byte-prefix check, and the format is machine-readable; `list` prints it readably |
| Impact detection inside the deliverable | In `tools/presentation`; the declarations `sources.json` stay in `public-documentation/` | The shipped package must not touch the filesystem (FR-020) |
| Contract documents unspecified | `public-documentation/FORMAT.md`; `presentation-releases/MANIFEST.md` | Beside what they govern; not shipped in an artifact |
| Approval records unspecified | Typed approval entries (§1.9) | Correction 6 |

## 1. Architectural & Domain Changes

### 1.1 Repository layout after this Story

| Path | Kind | Purpose | In `rdd-toolkit`? |
|---|---|---|---|
| `public-documentation/` | Workspace `@rdd-toolkit/public-documentation` (`private`, `0.0.0` in source, `files: []`) | The one editable source (FR-003) | No |
| `public-documentation/README.md` | The authoring guide, moved | FR-008 | No |
| `public-documentation/FORMAT.md` | Contract | Format version 1 (FR-011) | No |
| `public-documentation/documentation.json` | Navigation data | FR-007 | No |
| `public-documentation/content/**.md`, `media/story-lifecycle.svg` | Imported content | FR-006 | No |
| `public-documentation/sources.json` | Declarations and verified digests | FR-015; never packed | No |
| `public-documentation/LICENSE` | MIT (copy of the root `LICENSE`) | FR-019 | No |
| `public-documentation/src/` | `format.ts`, `markdown.ts`, `model.ts`, `validate.ts`, `inventory.ts`, `index.ts` | Pure validator and inventory | No |
| `public-documentation/test/` | Tests; fixtures such as `import-model.json`, `import-sha256.txt`, `asset-inventory.json` | §6 | No |
| `tools/presentation/` | Workspace `@rdd-toolkit/presentation-tools` (`private`, `files: []`), CLI `dist/cli.js` | §1.6 | No |
| `presentation-releases/MANIFEST.md` | Contract | Manifest version 1 (FR-023) | No |
| `presentation-releases/ledger.jsonl` | Committed, append-only | FR-031 | No |
| `presentation-releases/presentation-<n>/` | Committed, immutable | `manifest.json` and the named tarballs only (FR-027) | No |
| `.presentation-release-staging/` | Git-ignored; created exclusively | Lock, staging, pending entry (§1.7) | No |
| Root `package.json` | Edited | `workspaces` gains `public-documentation` and `tools/presentation` | — |
| Root `.gitignore` | Edited | `!presentation-releases/**/*.tgz` (the root ignores `*.tgz`); `.presentation-release-staging/` | — |
| `tests/reporter/src/workspaces.ts` and its tests | Edited (development infrastructure) | Declared extra reads in affected selection (§6.5) | No |
| `tests/README.md` | Edited | Documents the declaration mechanism and the two declaring workspaces | — |
| `tools/distribution/test/presentation-boundary.test.ts` | New guard | GT-X1 (FR-004) | — |
| `AGENTS.md`, `PRODUCT_METHODOLOGY.md` | Edited at CP-0 | Approved governance | — |

No file under `apps/` or `packages/` changes, and the distribution contract (`tools/distribution/contract/*`) is unchanged (FR-043, FR-045).

### 1.2 Documentation format version 1 (`FORMAT.md`)

- **Content syntax.** CommonMark with GFM, with the semantics of `remark-parse` 11.0.0 and `remark-gfm` 4.0.1 under `unified` 11.0.5.
  - No HTML, MDX or frontmatter.
  - An authored `{#identifier}` ends every heading, and content starts at `##`.
  - Link forms, reserved block languages, `visual` fields, the callouts `NOTE`, `TIP`, `WARNING` and `INFO`, and no task lists.
- **Content rules V-01 to V-37.** Each refusal condition exactly as in handover §3, with the message form. Their semantics are unchanged (PL-9).
- **Navigation data schema** (`documentation.json`):
  - `formatVersion` (1), `methodologyVersion`;
  - `navigation`: `siteName`; `home { title, description, readers[{ who, what, href }] }`; `groups[]`;
  - sections: `{ kind: "section", slug, title, description, overview?: { title, written, status? }, children[] }`;
  - pages: `{ kind: "page", slug, title, description, written, status? }`;
  - `files[]`: `{ path: "content/…", page: "<slug path>" }`.
- **Schema checks S-01 to S-06.** These run before the content rules:
  - S-01 wrong type;
  - S-02 missing field;
  - S-03 unknown `kind`;
  - S-04 slug not matching `[a-z0-9]+(-[a-z0-9]+)*`;
  - S-05 a `files` path outside `content/`;
  - S-06 `formatVersion` other than 1.

  Content rules run only on a well-formed input.
- **Derived values.** These are the parts of Landing's `model.ts` that the rules depend on:
  - URL: `/docs/` + slug path + `/`;
  - page file: `content/<slug path>.md`; overview file: `content/<section path>/index.md`;
  - document title: `title · section label · siteName`;
  - reading order.

  Landing keeps rendering, URL permanence, indexability and trails.
- **Interfaces.**
  - `validate({ documentation, files: { "content/…": text }, media: ["media/…"] }) → Problem[]`, where `Problem` is `{ rule, file, line?, message }`.
  - `assetInventory(same) → Placeholder[]`, where `Placeholder` is Landing's current shape (`id`, `kind`, `purpose`, `shows`, `caption`, `alt`, `url`, `file` relative to `content/`, `line`, `section`).
- **Compatibility.** Version 1 is closed (FR-011).

### 1.3 The validator and inventory (port, PL-2)

| Toolkit module | Ported from (Landing `e0f52e4`) | Change |
|---|---|---|
| `src/markdown.ts` | `apps/landing/docs/markdown.ts` | None to semantics |
| `src/model.ts` | `apps/landing/docs/model.ts`: `root`, the URL and file rule, document title, order | Only what the rules need |
| `src/validate.ts` | `apps/landing/docs/validate.ts` | Input adapter; `{ rule, file, line, message }`; S-01 to S-06 first; deterministic order (schema, hierarchy and files, pages in reading order, by line) |
| `src/inventory.ts` | `apps/landing/docs/placeholders.ts` | The same input adapter |
| `src/index.ts` | — | Exports `validate`, `assetInventory`, `formatVersion` |

**Provenance and license obligations.**

- Each ported module's header names its source file and Landing commit `e0f52e4`, and states that the module was ported into the Toolkit under the MIT license on the Product Owner's authorization of 2026-12-16.
- The import record lists the modules with the SHA-256 of each source file at `e0f52e4`.
- The package's `LICENSE` is the Toolkit's MIT license.
- The three parser dependencies are declared exactly and not bundled, so no third-party notice is owed in the tarball (PL-3).

### 1.4 Impact detection (in `tools/presentation`)

`sources.json`:

```jsonc
{ "basis": "b1ee83d6d0448f24338e78cd1d661ecf8013a57a",
  "pages": { "reference/platforms": {
      "sources": [ { "path": "knowledge/fundamental/product/distribution.md", "sha256": "<as last verified>" }, … ],
      "verified": { "record": "<repository path#anchor>", "revision": "<40-hex or 'import'>" } },
    "introduction/why-rdd": { "sources": [], "reason": "Explains the methodology's rationale; restates no Toolkit fact" } } }
```

- **Import.** Each page's declared sources come from Landing Story 004's per-page content evidence, read once during Implement as input. The digests are read at `b1ee83d` (`git show`). No test reads Landing.
- **`impact [--json]`** is read-only. Exit status: 0 for no drift, 1 for drift, 2 for invalid declarations.
- **`verify-page <page> --record <path#anchor>`** refreshes one page only. It refuses without a record, for an unknown page, and for any form that selects several pages (FR-017).
- **Declared paths may lie anywhere in the repository**, including `apps/` and `packages/`. Their test coverage is guaranteed by §6.5.

### 1.5 Release and artifact contracts (`MANIFEST.md`, version 1)

**Manifest.** Exactly the fields of Landing's gate 2. No additional field is emitted (FR-023).

| Field | Value |
|---|---|
| `manifestVersion` | `1` |
| `release` | `presentation-<n>` |
| `kind` | `internal` or `public-presentation`; `local` only for local integration artifacts |
| `publicPresentationApproval` | `null`, or `{ by: "Toolkit Product Owner", date, record }`, taken from the approval entry (§1.9) |
| `productRelease` | `<label>@<40-hex>` (FR-026) |
| `source` | `{ commit, tag, clean: true }`; for local: `{ commit, tag: null, clean: <actual> }` |
| `methodologyVersion` | That of `documentation.json` |
| `contracts` | `{ manifest: 1, documentationFormat: 1 }`, the union |
| `artifacts[]` | `{ kind: "documentation", package, version, file, integrity, producedBy: { release, commit } }` |

**Artifact.** The package directory `package/` holds:

- `package.json`, generated with:
  - `name`, `version`, `type: "module"`, `license: "MIT"`, `private: true` (PL-4);
  - `exports` for `.` (`./dist/index.js`), `./package.json`, `./rdd-artifact.json` and `./documentation.json`;
  - the three dependencies at exact versions;
  - no `scripts`, `bin` or `bundleDependencies`.
- `dist/*.js` and `dist/*.d.ts` from a **fresh build** (§1.7), with no source maps.
- `documentation.json`, `content/**`, `media/**` and `LICENSE`.
- `rdd-artifact.json`: `{ package, version, producedBy, contracts: { documentationFormat: 1 } }`.

**Versions (FR-022).**

- Major: `formatVersion`.
- Minor: `content/`, `media/` or `documentation.json` differ from the latest produced Documentation artifact.
- Patch: only code or metadata differ.
- Nothing differs: a new artifact is refused, and the artifact must be carried forward instead.

**Ledger line** (one JSON object per line; fixed key order):

```jsonc
{ "release": "presentation-1", "status": "produced", "kind": "internal", "baseline": true,
  "source": { "commit": "…", "tag": "presentation-1" },
  "described": { "revision": "b1ee83d…", "label": "v2" }, "productRelease": "v2@b1ee83d…",
  "methodologyVersion": "2.2.0", "contracts": { "manifest": 1, "documentationFormat": 1 },
  "artifacts": [ { "kind": "documentation", "package": "@rdd-toolkit/public-documentation", "version": "1.0.0",
                   "file": "rdd-toolkit-public-documentation-1.0.0.tgz", "integrity": "sha512-…",
                   "producedBy": { "release": "presentation-1", "commit": "…" } } ],
  "build": { "typescript": "6.0.3", "node": "24.22.2", "npm": "11.19.1" },
  "approvals": { "internal": "<path#anchor>", "publicPresentation": null },
  "currencyAssessment": null, "prePublicationVerification": null, "freezeStart": "<import commit>",
  "drift": [ "<page>: <source>", … ] }
```

An `abandoned` line holds only `release`, `status` and `reason`.

### 1.6 `tools/presentation` commands

All commands are non-interactive and print a summary; with `--json` they print one JSON object. Exit status: 0 success, 1 refusal or finding, 2 usage error.

| Command | Effect | Writes |
|---|---|---|
| `import --evidence <dir> --digests <list> --digest-of-list <sha256> --into public-documentation --report <file>` | One-time import. Checks the digest list, then each file. Copies the 40 pages and the media file byte for byte. Converts `hierarchy.ts` by transpiling it with the repository's TypeScript and importing the data. Copies the guide. Compares the two derived models, including a negative control. Writes `import-model.json`, `import-sha256.txt` and the report | Workspace files and the report |
| `impact [--json]` | §1.4 | Nothing |
| `verify-page <page> --record <ref>` | §1.4 | `sources.json` |
| `produce --release presentation-<n> --kind internal\|public-presentation --describes <rev> --label <vN\|vN-development> --approval <ref> (--documentation new:<version> \| --documentation carry:<release>) [--baseline --freeze-start <rev>] [--public-decision <ref> --currency <ref> --pre-publication <ref>]` | §1.7 | Staging; then the release directory and one ledger line |
| `produce-local --out <dir>` | A local integration artifact from any working state (`local`, `local-<timestamp>`), with a fresh build; never under the releases root or in the ledger | `--out` only |
| `check [<releases-root>]` | §1.8; also runs on a copied directory | Nothing |
| `recover [--complete \| --abandon --reason <text>]` | §1.7; idempotent | Staging removal; at most one ledger line; removal of an uncommitted placed directory only with `--abandon` |
| `list` | Prints the ledger | Nothing |

### 1.7 `produce` and `recover`: sequence, freshness and recovery (corrections 1 and 2)

**Mutual exclusion (minimal).**

- `produce` begins with a non-recursive `mkdir .presentation-release-staging`, which fails if the directory exists. The directory is at once the lock and the work area.
- `produce` immediately writes `owner.json` into it: process identifier, host, command, start time.
- `recover` never creates the directory. It claims an existing one by exclusively creating `recover.claim` inside it (`open` with `wx`). It refuses as `busy` when that claim exists, or when `owner.json`'s process is still alive on this host.
- Two producers, a producer and a recoverer, or two recoverers therefore never act on the release state at once.
- A `busy` refusal names the owner and changes nothing. Nothing removes a live owner's state.

**`produce`, in order.**

1. **Lock.** `mkdir` the staging directory and write `owner.json`. If the directory exists, refuse and point to `recover`.
2. **Pre-checks (reading only).** All failures are reported together (FR-030). On refusal, the staging directory is removed, so nothing is consumed. The checks:
   - the releases root and the ledger are consistent (§1.8);
   - `--release` is the last identity plus 1;
   - the tree is clean, `HEAD` equals `refs/tags/<release>^{commit}`, and the tag exists;
   - the label holds at `--describes` (C2, read with Core's record reader on `git show`);
   - the approval entries hold (§1.9);
   - the version rule holds;
   - a carried tarball's digest equals its ledger integrity;
   - for `public-presentation`:
     - the decision, currency and pre-publication records exist;
     - no baseline artifact is included;
     - `impact` shows no drift at `HEAD`;
     - the declared sources' digests at `--describes` equal those at `HEAD`.
3. **Fresh build and binding (correction 2).**
   - The tool never uses `public-documentation/dist`.
   - It compiles `public-documentation/src` with the repository's TypeScript (`tsconfig.build.json`, with the output directory redirected into staging) and runs the ported validator and the availability guard from that **fresh** output on the workspace content.
   - It assembles `package/` in staging and writes `rdd-artifact.json`.
   - Before packing, it verifies the binding:
     - every `content/`, `media/`, `documentation.json` and `LICENSE` file in `package/` is byte-identical to `git show HEAD:<path>`;
     - a second, independent compile of `HEAD`'s `src` into another staging subdirectory is byte-identical to `package/dist`.
   - Then it runs `npm pack --ignore-scripts --json` offline and requires the independent SHA-512 to equal npm's reported integrity.
   - Carried tarballs are copied byte for byte from their producing release and are **never** rebuilt.
   - It writes `manifest.json`, then runs every `check` rule on the staged release, including the package-safety and privacy scans.
4. **Pending entry.** It writes `pending.json`: the complete ledger line plus the staged files' digests.
5. **Place.** One `rename` moves the release from staging to `presentation-releases/<release>/`.
6. **Commit point.** It writes `ledger.next`, the current ledger bytes plus the new line, inside staging, and renames it over `presentation-releases/ledger.jsonl`.
7. **Cleanup.** It removes the staging directory, including the lock.

**`recover`.** It decides from the observed state alone and is idempotent:

| State found | `recover` (no option) | `--complete` | `--abandon --reason` |
|---|---|---|---|
| No staging; root and ledger consistent | `nothing-to-recover` (exit 0) | Same | Same |
| Staging, no `pending.json` (failed in steps 1 to 3) | Removes staging. No identity consumed | Same | Same |
| `pending.json`, release not placed (failed in step 4 or 5) | Removes staging. No identity consumed | Same | Same |
| Placed, ledger has no line for it (failed in step 6) | Refuses and states the two choices | Verifies the placed directory against `pending.json`, appends the line, removes staging | Appends an `abandoned` line, removes the placed directory (never committed, never in the ledger), removes staging |
| Placed, and the ledger's last line **equals** `pending.json`'s line (failed in step 7: already committed) | Verifies the placed directory against the ledger line, then removes staging. **Never** writes the ledger, abandons the identity or touches the release | Same | **Refused**: a committed release cannot be abandoned |
| Placed, and the ledger has a different line for the identity, or any other inconsistency | Refuses with a report and changes nothing; the Product Owner decides | Refused | Refused |
| No staging, but a release directory without a ledger line (staging deleted by hand) | Refuses with a report | Refused (no pending entry to verify against) | Appends an `abandoned` line and removes that directory |

A second `recover` after any successful outcome finds a consistent state and reports `nothing-to-recover`. Abandoned identities are never reused, and a committed release is never modified.

### 1.8 `check` rules (also GT-R3 on the committed root)

- Each release directory has exactly one `produced` line, and each `produced` line has its directory. `abandoned` identities have no directory. No `ledger.next`, temporary file or staging leftover exists inside the releases root.
- Each directory holds only `manifest.json` and its named files.
- Each manifest passes the manifest-v1 rules: Landing gate 2, coherence rules 2, 4 and 5, gate 6, and gate 7.
- Integrity is equal across the tarball, the manifest and the ledger. `rdd-artifact.json` equals its entry. The package-safety rules hold.
- The same `package` and `version` always have the same integrity.
- Identities are contiguous from 1.
- On the committed tree, the working ledger starts with the bytes of `git show HEAD:presentation-releases/ledger.jsonl`, and every committed release directory is byte-identical to `HEAD`.

### 1.9 Approval records (correction 6)

**Form.** An approval is a typed entry in a Story record (by default this Story's `03-implementation-log.md`) with its own heading:

```markdown
### Approval PA-<NNN>: <internal-release | public-presentation> of presentation-<n>

- **Type:** internal-release
- **Release:** presentation-<n>
- **Decided by:** Toolkit Product Owner
- **Date:** 2027-01-04
- **Decision:** "<the Product Owner's words, verbatim>"
- **Scope:** <what the decision covers, as the Product Owner stated it>
```

**What the tool checks** for `--approval`, and for `--public-decision` on `public-presentation`:

- the reference `path#anchor` resolves, **at the tagged revision** (`git show <tag>:<path>`), to exactly one such heading;
- `Type` equals the gate's type: `internal-release` for every non-local release, plus `public-presentation` for that kind;
- `Release` equals the release being produced;
- `Decided by` is `Toolkit Product Owner`;
- `Date` is a valid date no later than today;
- `Decision` is a non-empty quotation;
- no other approval entry of the same type exists for the same release in that file.

Any of the following is refused: a record that only mentions the release identity; an entry of the wrong type or for another release; an entry present only in the working tree; a duplicate.

**What the tool cannot check, and the rule that covers it.**

- The tool checks form; it cannot know that a person decided. Authorization is the Product Owner's own words, and existence of a Story record is never authorization.
- **Agents never create an approval entry without a verbatim statement from the Product Owner in the session, and never paraphrase one into existence.** An entry is written only to record such a statement.
- An entry becomes effective only when the Product Owner commits it at CP-1, or authorizes that commit after reviewing the presented diff, and then tags that commit at CP-2.
- The entry's commit and the tag are the Product Owner's own acts, which is the attestation.
- A missing or doubtful approval stops the release; it is never worked around.

### 1.10 Final currency verification and release consistency (correction 4)

These are actions inside Reconcile and the existing PM-2 operation, not a new stage.

1. **Final check.** After Reconcile has written its Fundamental changes, the agent runs `impact` (FR-051). Any page whose declared source changed is reviewed against the post-Reconcile state.
2. **Outcome F1: no page content needs to change.**
   - Pages whose sources changed are re-verified with `verify-page`, citing the Reconcile record.
   - Reconcile records that the latest release's content was verified accurate against the post-Reconcile revision.
   - No release is produced, and existing releases and approvals stand unchanged.
3. **Outcome F2: page content changes.**
   - The source pages are updated, the validator runs, and `verify-page` records each affected page.
   - Earlier releases remain immutable and continue to describe their own `described.revision`. **No earlier release, approval or currency assessment is treated as covering the changed content.**
   - A public-presentation approval covers exactly the release and artifacts it names. A `public-presentation` release whose content is superseded is recorded as superseded in the Reconcile record and in the Landing handoff.
   - Showing the changed content publicly requires a new CP-6 decision on a new approval request.
   - Reconcile closes only once one of two things is recorded:
     - **(a)** a new `internal` release with the corrected content, produced through CP-1 to CP-4 as a PM-2 operation, with its own currency assessment; or
     - **(b)** the Product Owner's explicit decision to defer that release, recorded with the reason and with the latest release's described revision stated in the handoff.

     Plan recommends (a), so the Story does not end with source content silently ahead of every release.
4. **Other invalidated inputs.** If Reconcile changes another input of an existing currency assessment (for example a Fundamental fact a page restates) without needing a content change, the assessment is re-recorded for the new revision under F1. An existing release is never re-labeled, re-approved or rebuilt.
5. **Handoff.** The final Landing handoff (§5.6, tier 2) lists every release with its kind, described revision and status (`current`, or `superseded by presentation-<m>`).

## 2. Database & Persistence Changes

There is no database. The persistent records are files:

- `ledger.jsonl` (append-only);
- the release directories (immutable);
- `sources.json` (changed only by `verify-page` and by declaration edits);
- the import fixtures (written once);
- the approval entries in Story records (§1.9).

## 3. API & Backend Changes

- No product interface changes.
- New package interfaces (§1.2) and contracts (§1.5).
- New development commands (§1.6).
- **Git, read-only** through one helper with an allow-list: `rev-parse`, `status --porcelain`, `show <rev>:<path>`, `cat-file -e`, `tag --list`, `diff --name-only` (used by the reporter extension, §6.5). Any other command throws (GT-R2).
- **npm:** `pack --ignore-scripts`, always. In tests only (IT-R6, IT-R9): `install --offline --ignore-scripts`.
- **The reporter's `--affected`** also selects workspaces by declared extra reads (§6.5).

## 4. User Interface Changes

None.

## 5. Cross-Cutting Requirements

### 5.1 Constitutional obligations

| Obligation | How it is met |
|---|---|
| §6 *Distribution integrity* | Inventory-driven assembly excludes the new paths; GT-X1; MV-11 |
| §6 *Local-first* | No network in any command; `npm pack` and the IT-R9 install run offline; GT-R2 |
| §6 *Version control independence* | The product is untouched. Development tooling reads Git through the allow-list only |
| §6 *Sandbox isolation* | No new workspace names or depends on `apps/sandbox` |
| §6 *Knowledge integrity*, *Filesystem truth* | Byte-identical import, immutable releases, an append-only ledger; leftovers are recovered explicitly and never repaired silently |
| §6 *Independent versioning* | Methodology `2.2.0` is untouched (MV-11); artifact versions are independent of `0.0.0` |
| §6 *Presentation deliverables* (at CP-0) | GT-X1, GT-D3, GT-R2, §1.9 |
| §8 | No publication, push or deployment; tarballs are committed only at CP-4 |
| §9 | Release Blocker rows are unchanged (MV-15); the approval request states that `RB-003`, `RB-004` and `RB-005` are open |

**Affected data:** public documentation text, release metadata, revision identifiers, and the Product Owner's quoted decisions. No personal data; NFR-04's scan applies. No other classification.

**Registries:** no change is planned. `Q-033` and `Q-034` stay `Open`. A new finding is registered under the registry rules.

### 5.2 Product Methodology obligations

- **CP-0:** apply the approved `AGENTS.md` texts, and adopt PM-1 and PM-2 through `/rdd-reconcile-methodology`.
- **PM-1** activates at the end of B1, when the deliverable, the validator and `impact` exist. The activation is logged. This Story's B2 to C then follow PM-1, including the final step of §1.10.
- **PM-2** applies from `presentation-1` on. Its operational form is §1.7, §1.9 and §5.5.

### 5.3 Delivery boundaries (input for `/rdd-tasks`)

| Boundary | Content | Ends with | Unblocks |
|---|---|---|---|
| **A0 Start** | CP-0 governance; MV-01; both workspaces scaffolded with discovery verified; the reporter extension (§6.5) | Governance applied | — |
| **A1 Import** | `import` and its tests; the real import (MV-02 to MV-04); the guide's location edits | Import evidence recorded | — |
| **A2 Validator** | `FORMAT.md`; the port; schema and rule fixtures; the inventory; availability and module guards | GT-D1 passing on the imported content | — |
| **A3 Release tool** | `MANIFEST.md`; `produce`, `check`, `recover`, `list`, `produce-local`; approval-entry checks; GT-R1 to GT-R3; GT-X1 | IT-R1 to IT-R9 passing | — |
| **A4 Baseline release** | The tier-1 evidence and handoff (§5.6); the final contract differences (MV-06); CP-1 to CP-4 for `presentation-1` (MV-05), including the real-package offline install | **`presentation-1` committed and handed over (CP-5)** | Landing slice 7 |
| **B1 Impact** | `sources.json` (basis `b1ee83d`); `impact`; `verify-page`; GT-D4, GT-D8; PM-1 activation | `impact` lists the Codex pages | PM-1 |
| **B2 Currency update** | Precondition: Story v3/003 committed. The assessment; CP-W; page updates; `verify-page` per page; GT-D7 | Assessment recorded | — |
| **B3 Update release** | CP-1 to CP-4 for `presentation-2` (MV-08); the approval request (MV-09) | `presentation-2` committed; request delivered | CP-6 |
| **B4 Public decision** (conditional) | CP-6; if approved, CP-1 to CP-4 for `presentation-3` (carry-forward), or `presentation-2` produced directly as public | Public release, or a recorded "not approved" | Landing `promote` |
| **C Reconcile** | Fundamental; §1.10 (F1, or F2 with its release or a recorded deferral); MV-10 to MV-15; tier-2 handoff | Story closed | — |

A0 to A4 contain nothing from B or C, and the currency update is never moved ahead of the baseline. A defect found after A4 is corrected in a later release; `presentation-1` is never changed.

### 5.4 Autonomous implementation policy

- No routine per-slice Product Owner approvals. Work stops only at §5.5 checkpoints, at the 2-strike circuit breaker, or for a genuine decision.
- Tests run only through `npm test` with filters.
- An Onion runs before each commit checkpoint, estimated at under ten minutes.
- **PL-7:** standing authorization covers test runs estimated at up to 15 minutes, with the estimate recorded beforehand. Longer runs need authorization.

### 5.5 Mandatory Product Owner checkpoints

| ID | When | The Product Owner | The agent |
|---|---|---|---|
| CP-0 | Start of Implement | Authorizes applying the approved `AGENTS.md` texts; approves the PM-1 and PM-2 text in `/rdd-reconcile-methodology` | Applies and records, quoting the approvals |
| CP-1 | Before each non-local release | **States the release approval** (§1.9), recorded verbatim by the agent; **commits the clean source state**, including that approval entry, or authorizes the agent to commit the presented paths and diff. Story v3/003's uncommitted work must be committed first | Runs the Onion; presents the path list and diff |
| CP-2 | After CP-1 | **Creates the tag** `presentation-<n>`, or explicitly authorizes that single command | Verifies that the tag points at `HEAD` |
| CP-3 | After CP-2 | **Authorizes the production run** | Runs `produce`, then `check`; reports; runs `recover` on any interruption |
| CP-4 | After CP-3 | **Commits the produced directory and ledger line**, or authorizes it | Presents the exact files |
| CP-5 | After a release Landing needs | **Hands the release directory to Landing** as files | Provides the path and the tiered handoff |
| CP-W | B2 | **Approves the wording** of *In development* and of the Codex and add-an-integration statements | Drafts them from the evidence |
| CP-6 | B4, and again after any F2 change | **Decides on public presentation** from an approval request | Produces nothing public without a `public-presentation` approval entry |

No checkpoint authorizes a push.

### 5.6 Evidence tiers for Landing (correction 5)

| Tier | Purpose | Evidence | Available |
|---|---|---|---|
| **1. Adopt `presentation-1` and complete the migration switch** | Landing slice 7 (freeze evidence, navigation equality, its AC-040, AC-042, AC-044) | Brief §7 items 1 (import digests, MV-02), 2 (navigation equality, MV-03, `import-model.json`), 3 (validator in the Toolkit gates: GT-D1, UT-D2 with one fixture per rule), 4 (`presentation-1` directory, `internal`, tagged, clean, with `rdd-artifact.json` and the ledger line), 7 (start record, MV-01); the final contract differences (MV-06); the authoring guide diff (MV-04); the real-package offline install (MV-05) | **End of A4** |
| **2. Full T-1 completion** | Story closure | Brief §7 item 6 in full: PM-1 and PM-2 adopted (**A0**); the impact-detection check (**B1**); the Fundamental description (**C**). Plus `presentation-2`, the currency assessment, the approval request, the final assessment (§1.10), MV-10 to MV-15, and the final release list | End of C |
| **3. Public-presentation approval** | Landing's first deployable build (brief §7 item 5) | Currency assessment; pre-publication source verification; approval request with the editorial status, restrictions and open Release Blockers; the Product Owner's separate decision recorded as a `public-presentation` approval entry; a `public-presentation` release | B4, conditional |

**Pending after A4:**

- the impact-detection check (B1);
- the Fundamental description and tag (C);
- the currency update and its release (B2, B3);
- everything in tier 3.

PM-1 and PM-2 are already adopted at A0.

**A decision for Landing, identified, not presumed.** Brief §7 says Landing MV-07 checks items 1 to 7 "before its unit C". Item 5 is needed only before a deployable build. Item 6, however, is partly unavailable at A4. Landing's Product Owner therefore has to decide whether Landing may adopt `presentation-1` and complete its switch with item 6 partial:

- PM obligations: present;
- impact detection: pending in B1;
- Fundamental description: pending in C.

If Landing requires item 6 complete, its slice 7 waits for C, or at the earliest for B1 plus Reconcile. The Toolkit does not weaken or reinterpret Landing's criteria. `landing-handoff.md` §5 states this.

### 5.7 Non-applicable obligations

Show-Runner reviews (none configured), UI accessibility (no UI), persistence migration (no database), mobile and offline scenarios (no mobile surface).

## 6. Test Scenarios

### 6.1 Classification

**Pure engine, domain and backend utility. E2E budget: 0.** No `SC-*` scenario is planned. Procedural verification (MV) covers one-time steps and those needing the Product Owner.

### 6.2 `public-documentation` tests

| ID | Layer | Contract |
|---|---|---|
| UT-D1 | Unit | S-01 to S-06: each accepted and refused case. Model derivation (URLs, files, document titles) for nested sections, overviews and pages |
| UT-D2 | Unit | One accepting fixture, and **one refusing fixture per rule V-01 to V-37**, each yielding exactly that rule's problem with `file` and `line`. A five-fault fixture yields all five in one run. Two runs produce deep-equal output. A real page copy with one fault is refused. Fixtures restate Landing's `validate.test.ts` cases as data |
| UT-D3 | Unit | Inventory on fixtures: order, fields, section fallback |
| GT-D1 | Guard, real content | `validate` returns `[]`. `assetInventory` returns 21 rows (`VA-01` to `VA-21`) equal to `asset-inventory.json`. The availability guard (a port of Landing's GT-02) holds |
| GT-D2 | Guard, declared read | From A4: every `content/**` and `media/**` file in `presentation-1`'s tarball matches `import-sha256.txt` (AC-008) |
| GT-D3 | Guard | `src/**` imports only `unified`, `remark-parse`, `remark-gfm` and relative modules. The three dependencies are exact |
| GT-D4 | Guard, declared read | Every page has a declaration or a reasoned empty one. Every declared path exists. Every digest is 64 hex characters |
| GT-D5 | Guard | The model from `presentation-1`'s `documentation.json` equals `import-model.json`. Before A4, the workspace's file is compared |
| GT-D6 | Guard | Pages and `documentation.json` exist only under `public-documentation/` (AC-003) |
| GT-D7 | Guard, declared read | From B2: every URL and section identifier of `presentation-1` is present in the current content, unless listed in `approved-removals.json` with a decision reference |
| GT-D8 | Guard | **Coverage of declared sources (correction 3).** Every path in `sources.json` is covered by an entry of this workspace's `rddTest.extraReads` (§6.5). An uncovered fixture declaration is reported |

### 6.3 `tools/presentation` tests

Fixture repositories are temporary Git repositories created by a test helper under the OS temporary directory. The helper alone runs `git init`, `commit` and `tag`, and only there.

| ID | Layer | Contract |
|---|---|---|
| UT-R1 | Unit | The identity grammar (`presentation-01`, a `-baseline` suffix, `presentation-0`, `local-x` refused). For `n` from 1 to 120, numeric order equals Landing's comparator |
| UT-R2 | Unit | Manifest-v1 checks restating Landing's gates 2, 4, 6 and 7: accepted per kind; each refusal |
| UT-R3 | Unit | Label derivation at `Released` and `In Development` revisions; a missing or unreadable hub is refused; `<label>@<40-hex>` |
| UT-R4 | Unit | The version rule: minor, patch and major cases; nothing changed means carry-forward required; a reused version with different bytes is refused |
| UT-R5 | Unit | `impact` and `verify-page`: no drift, one change, a missing source, invalid declarations; record, unknown and multi-page refusals; the tree unchanged by `impact` |
| UT-R6 | Unit | `import` conversion on a fixture `hierarchy.ts`: mechanical, equal models, and a negative control that reports exactly the altered field |
| UT-R7 | Unit | **Approval entries (correction 6).** Accepted: a well-formed `internal-release` entry; a `public-presentation` entry for the public gate. Refused: a mention of the release with no entry; the wrong `Type`; another release; `Decided by` not the Product Owner; an empty or unquoted `Decision`; an invalid or future date; a duplicate entry; an entry present only in the working tree, not at the tag |
| IT-R1 | Integration | `produce internal` from a tagged, clean fixture repository: exact directory; one ledger line with every FR-031 field and the three revisions; `rdd-artifact.json` equals its entry; integrity equals an independent SHA-512 and npm's value; the fixture repository's refs, index, config and `HEAD` unchanged |
| IT-R2 | Integration | Each FR-030 condition alone, and one combined fixture reporting all of them; afterwards the releases root, ledger and staging are as before, and no identity is consumed |
| IT-R3 | Integration | **Interruption and recovery (correction 1).** Seams stop `produce` after each of steps 1, 3, 4, 5 and 6, and after step 6 but before step 7. For each state, `recover` behaves as in the §1.7 table:<ul><li>no identity is consumed before placement;</li><li>`--complete` and `--abandon` work after placement;</li><li>for the committed-but-not-cleaned state, the ledger and release are byte-identical before and after, there is no second line, and `--abandon` is refused;</li><li>no partial directory ever exists under a final name.</li></ul>Each `recover` is run twice; the second run reports `nothing-to-recover` and changes nothing |
| IT-R4 | Integration | Carry-forward and three revisions: Documentation `1.0.0`; a second artifact kind from a **fixture** tarball; an approval-only release carrying both forward. The tarballs are byte-identical, the three revisions are recorded and differ, and a modified copy is refused |
| IT-R5 | Integration | Public presentation: refused without the decision, currency or pre-publication records; refused with the baseline artifact; refused on drift, or on declared sources that differ between `--describes` and `HEAD`. Accepted when complete, with the approval in the manifest |
| IT-R6 | Integration | `npm install --package-lock-only --offline --ignore-scripts` of a dependency-free fixture tarball records the tool's integrity |
| IT-R7 | Integration | A copied release directory passes `check`. `produce-local` writes only to `--out`, uses the `local-…` namespace, and leaves the ledger untouched |
| IT-R8 | Integration | **Stale or mismatched build output (correction 2).** In a fixture repository, `public-documentation/dist` holds output from an older commit, and the tool's tarball `dist` is the fresh compile of `HEAD`, not the stale bytes. Seams that replace a staged `dist` file, or a staged content file, with bytes that differ from `HEAD`'s are refused at the binding check, with nothing placed. Carry-forward copies the producing release's tarball byte for byte and never compiles |
| IT-R9 | Integration | **The real package, offline (correction 3).** `produce-local` builds the Documentation artifact from the real `public-documentation` workspace. In a temporary project it is installed with `npm install --offline --ignore-scripts`, using its declared exact dependencies from the local npm cache populated by the repository's install. A child Node process then imports the installed package's `.` entry, as Landing's `run-package.ts` does, and calls `validate` and `assetInventory` on the package's own `documentation.json`, `content/` and `media/`. The results are `[]` and 21 rows. If the cache lacks a dependency, the test fails and names it (an environment finding, never skipped) |
| GT-R1 | Guard | Package safety and privacy on produced fixture tarballs, with a crafted tarball for each rule refused |
| GT-R2 | Guard | No network module is imported. The Git helper refuses `commit`, `tag <name>`, `push`, `config` and any other subcommand outside the allow-list. No Landing or evidence-directory path appears in the sources or tests of either new workspace |
| GT-R3 | Guard, declared read | `check` passes on the committed `presentation-releases/` (an empty, consistent root before A4) |

### 6.4 Other guards

| ID | Workspace | Contract |
|---|---|---|
| GT-X1 | `tools/distribution` | No inventory path, `governedBy.source` or descriptor `files` entry names `public-documentation`, `presentation-releases` or `tools/presentation`. The descriptor's `files` list is unchanged |
| UT-T1 | `tests/reporter` | Affected selection by declared extra reads: a workspace whose `rddTest.extraReads` prefix matches a changed path is selected, together with Turborepo's result. A non-matching change selects nothing extra. Committed changes against the base and uncommitted changes (tracked and untracked) both count. A malformed declaration aborts with a message. Without declarations, the result equals Turborepo's alone |

### 6.5 Affected selection for declared extra reads (correction 3)

- **Mechanism (compatible with the existing reporter).** A workspace's `package.json` may declare `"rddTest": { "extraReads": ["<repository-relative path or directory prefix>", …] }`. With `--affected`, the reporter's existing `turbo ls --affected` result gains every workspace with a declared extra read that matches a changed path. The changed paths are:
  - committed changes against the same base Turborepo uses: `TURBO_SCM_BASE`, defaulting to `main`;
  - plus uncommitted tracked and untracked, non-ignored changes, read with `git diff --name-only` and `git status --porcelain`.

  `--workspace` and full runs are unchanged. `tests/README.md` documents the mechanism and lists the declaring workspaces.
- **`public-documentation` declares:**
  - `presentation-releases/`;
  - every path of `sources.json`, given as exact paths, or as directory prefixes where several pages declare files in one directory. Paths under `apps/` or `packages/` are included in the same way, and **GT-D8 fails if any declared source is not covered**.
- **`tools/presentation` declares:** `presentation-releases/`.
- `public-documentation` is also selected through Turborepo whenever its own files change.

### 6.6 Procedural verification (MV)

| ID | What | Evidence |
|---|---|---|
| MV-01 | Start record at Implement start and before each release | Implementation log |
| MV-02 | The handover list digest (`61c3d078…8688`); `shasum -c` of the evidence copy before and after the import | Import report |
| MV-03 | The real conversion: model equality over 44 URLs, the negative control, `import-model.json` | Import report |
| MV-04 | The guide's location-dependent lines with their reasons, and the authority statement | Import report |
| MV-05 | `presentation-1` through CP-1 to CP-4. Then:<ul><li>`check`;</li><li>the ledger shows the baseline, `productRelease` `v2@b1ee83d…`, the freeze start, the build versions, and the internal approval entry;</li><li>the release is not contained in its own source revision;</li><li>**the actual `presentation-1` tarball is installed offline in a temporary project and its `validate` and `assetInventory` are consumed, with results `[]` and 21 rows**</li></ul> | Implementation log |
| MV-06 | Final format and manifest differences against Landing `e0f52e4`, read only; the brief §7 mapping; the tier-1 handoff | `landing-handoff.md` |
| MV-07 | The currency assessment from `b1ee83d` (after v3/003 is committed); separate Codex and add-an-integration assessments; release-dependent statements with their triggers; the development-versus-released distinction; CP-W | `currency-assessment.md` |
| MV-08 | `presentation-2` through CP-1 to CP-4, then `check` | Implementation log |
| MV-09 | The approval request with every FR-050 element; the CP-6 outcome and, if approved, its `public-presentation` approval entry | `approval-request.md`; hub |
| MV-10 | At Reconcile, after the Fundamental edits: `impact`; outcome F1 or F2 per §1.10, with re-verification records; for F2, the new release or the recorded deferral; superseded releases recorded | `04-reconcile.md` |
| MV-11 | The final tree: `distribution:pack` into a temporary directory, then the existing `verify` (`private` kept); `tools/methodology verify --development-copy`; no diff under `apps/` or `packages/` | `04-reconcile.md` |
| MV-12 | Landing `HEAD` and status, and the evidence `SHA256SUMS`, against the start record | `04-reconcile.md` |
| MV-13 | Per stage: Core record readers on the changed records, the methodology check, and what is unverified; never claimed as `rdd validate` | Stage reports |
| MV-14 | The `AGENTS.md` and `PRODUCT_METHODOLOGY.md` diffs equal the approved texts, with the approvals quoted | Implementation log |
| MV-15 | Release Blocker rows unchanged; the Product Owner's review that nothing planned or experimental is described as available | `04-reconcile.md` |

### 6.7 Gates and duration

| Gate | Command | Estimate |
|---|---|---|
| Parent-slice gate | `npm test -- --workspace public-documentation --workspace tools/presentation`, plus `typecheck` and `lint` | Under 3 minutes, dominated by `npm pack` and the IT-R9 offline install. A0 adds `--workspace tests/reporter` |
| Before CP-1 and CP-4 | Onion, adding `--workspace tools/distribution` | Under 10 minutes |
| Before Reconcile | Full `npm test` | 10 to 15 minutes, within the PL-7 authorization; the estimate is recorded first |

### 6.8 Traceability

| FR | Verification | FR | Verification |
|---|---|---|---|
| FR-001 | MV-01 | FR-028 | IT-R1, IT-R6, IT-R9 |
| FR-002 | GT-R2, MV-12 | FR-029 | IT-R4, IT-R8, GT-R3 |
| FR-003 | GT-D6 | FR-030 | IT-R2, IT-R5, UT-R7 |
| FR-004 | GT-X1, MV-11 | FR-031 | IT-R1, GT-R3 |
| FR-005 | GT-D6, MV-04 | FR-032 | IT-R1, IT-R7, GT-R2 |
| FR-006 | MV-02, GT-D2 | FR-033 | IT-R4 |
| FR-007 | UT-R6, MV-03, GT-D5 | FR-034 | MV-05, IT-R5, GT-D2 |
| FR-008 | MV-04 | FR-035 | MV-07 |
| FR-009 | MV-02 to MV-04, MV-06 | FR-036 | MV-07, MV-08, GT-D7 |
| FR-010 | GT-D2 | FR-037 | MV-07 |
| FR-011 | UT-D1, MV-06 | FR-038 | MV-05 |
| FR-012 | UT-D2, GT-D3 | FR-039 | MV-07 |
| FR-013 | GT-D1, UT-D2, UT-T1 | FR-040 | MV-14 |
| FR-014 | UT-D3, GT-D1 | FR-041 | MV-14 |
| FR-015 | GT-D4, UT-R5 | FR-042 | MV-10 |
| FR-016 | UT-R5, MV-07, UT-T1, GT-D8 | FR-043 | GT-X1, MV-11 |
| FR-017 | UT-R5 | FR-044 | GT-D1, MV-15, IT-R5 |
| FR-018 | GT-D4, GT-D8 | FR-045 | MV-11, GT-R2 |
| FR-019 | GT-R1, IT-R9 | FR-046 | IT-R1, IT-R4, UT-R3 |
| FR-020 | GT-R1, GT-D3, IT-R9 | FR-047 | MV-05, MV-08 |
| FR-021 | IT-R1, IT-R4 | FR-048 | IT-R3 |
| FR-022 | UT-R4 | FR-049 | MV-07 |
| FR-023 | UT-R2, GT-R3 | FR-050 | MV-09, IT-R5, UT-R7 |
| FR-024 | UT-R2, IT-R2, IT-R5, IT-R7, UT-R7 | FR-051 | MV-10 |
| FR-025 | UT-R1, IT-R2 | FR-052 | MV-06 |
| FR-026 | UT-R3 | FR-053 | MV-13 |
| FR-027 | IT-R1, GT-R3 | | |

| AC | Verification | AC | Verification | AC | Verification |
|---|---|---|---|---|---|
| AC-001 | MV-01 | AC-017 | GT-R1 | AC-033 | MV-07, MV-08, GT-D7 |
| AC-002 | MV-12, GT-R2 | AC-018 | IT-R1, IT-R4 | AC-034 | MV-07 |
| AC-003 | GT-D6, MV-04 | AC-019 | UT-R4, MV-05, MV-08 | AC-035 | MV-05, MV-07 |
| AC-004 | GT-X1, MV-11 | AC-020 | UT-R2, GT-R3 | AC-036 | MV-09, IT-R5, UT-R7 |
| AC-005 | MV-02 | AC-021 | UT-R2, IT-R2, IT-R5, IT-R7, UT-R7 | AC-037 | MV-14 |
| AC-006 | MV-03, UT-R6, GT-D5 | AC-022 | UT-R1, IT-R2 | AC-038 | MV-14 |
| AC-007 | MV-04 | AC-023 | UT-R3, IT-R4 | AC-039 | MV-10 |
| AC-008 | GT-D2 | AC-024 | IT-R1, GT-R3 | AC-040 | GT-D1, MV-15 |
| AC-009 | UT-D1, MV-06 | AC-025 | IT-R1, IT-R6, IT-R9 | AC-041 | MV-11 |
| AC-010 | UT-D2, GT-D1 | AC-026 | IT-R4, IT-R8, GT-R3 | AC-042 | MV-06 |
| AC-011 | GT-D3 | AC-027 | IT-R2 | AC-043 | MV-05, MV-08 |
| AC-012 | GT-D1, UT-D2, UT-T1 | AC-028 | IT-R1, GT-R3 | AC-044 | IT-R3 |
| AC-013 | GT-D1, IT-R9 | AC-029 | IT-R1, IT-R7, GT-R2 | AC-045 | MV-07 |
| AC-014 | GT-D4, GT-D8, GT-D2, GT-R1 | AC-030 | IT-R4 | AC-046 | MV-10 |
| AC-015 | UT-R5, MV-07 | AC-031 | MV-05, IT-R5, GT-D2 | AC-047 | MV-06, MV-12 |
| AC-016 | UT-R5 | AC-032 | MV-07 | AC-048 | MV-13 |

**Business rules:**

| Rule | Verification |
|---|---|
| BR-03 | IT-R3, IT-R4, IT-R8, GT-R3 |
| BR-04 | UT-R1 |
| BR-05 | IT-R5, UT-R7, MV-09, §1.10 |
| BR-06 | IT-R5, UT-R7, MV-09 |
| BR-08 | GT-D7 |
| BR-10 | IT-R2, IT-R3 (exclusive staging) |
| BR-11 | MV-09 |
| BR-12 | GT-R2, §5.5 |

**Non-functional requirements:**

| NFR | Verification |
|---|---|
| NFR-01 | GT-R2, IT-R9 |
| NFR-02 | UT-D2 |
| NFR-03 | IT-R2 |
| NFR-04 | GT-R1 |
| NFR-05 | GT-R1 |
| NFR-07 | Duration recorded at A2 |
| NFR-08 | §1.7 |

## 7. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| The ported validator drifts from Landing's | Same modules and parser versions; restated fixtures; Landing's UT-C2 cross-checks against the Toolkit package |
| `hierarchy.ts` cannot be evaluated after transpiling | The import stops; nothing is converted by hand |
| `.gitignore` hides tarballs | The `!presentation-releases/**/*.tgz` exception; GT-R3 fails on an untracked tarball |
| Another Story's uncommitted work blocks a clean source | Stated at CP-1; the tool never stashes |
| Stale build output | A fresh build into staging, the double-compile binding and the `HEAD` byte comparison (IT-R8) |
| `npm pack` output differs between npm versions | Nothing depends on reproducibility; carry-forward copies bytes; the build versions are recorded in the ledger |
| The npm cache lacks a dependency in IT-R9 | The test names the missing package. Running `npm install` in the repository populates the cache; the test is never skipped |
| A stale lock after a crash | `recover` claims staging only when `owner.json`'s process is no longer alive on this host. A reused process identifier can only cause a refusal, never corruption |
| Declared reads are missed in affected runs | UT-T1 for the mechanism; GT-D8 for completeness |
| An approval entry is fabricated | §1.9: the tool checks form, the Product Owner's own commit and tag attest, and agents are forbidden to create entries without the Product Owner's verbatim words |
| Landing requires brief §7 item 6 complete before slice 7 | The decision is identified for Landing's Product Owner (§5.6) |
| Reconcile changes content after the public release | §1.10 F2: a new release; the earlier approval stays specific |

**Sandbox:** `Skipped` (PL-8). There is no user interface.

## 8. Product Owner decisions (approved 2026-12-16)

| ID | Decision |
|---|---|
| PL-1 | Approved: paths and names as in §1.1, with the `.gitignore` exception |
| PL-2 | Approved: port at `e0f52e4` under MIT, with provenance and license obligations preserved |
| PL-3 | Approved: exact dependencies `unified` 11.0.5, `remark-parse` 11.0.0, `remark-gfm` 4.0.1 |
| PL-4 | Approved: `private: true` in the artifact |
| PL-5 | Approved: approvals recorded in Story records and cited by reference, made precise by §1.9 |
| PL-6 | Approved: baseline first; prioritize early delivery of `presentation-1` |
| PL-7 | Approved: standing authorization for test runs estimated up to 15 minutes; estimates recorded beforehand |
| PL-8 | Approved: Sandbox `Skipped` |
| PL-9 | Approved: existing content-rule semantics preserved; structured schema validation S-01 to S-06 added |

## 9. Corrections applied in revision 2

| # | Correction | Where |
|---|---|---|
| 1 | Complete release recovery, idempotence, concurrency | §1.6, §1.7, IT-R3 |
| 2 | Build provenance and freshness, with negative case | §1.5, §1.7 step 3, IT-R8 |
| 3 | Affected coverage for every declared source; the real package installed offline | §6.5, GT-D8, UT-T1, IT-R9, MV-05 |
| 4 | Final currency and release consistency | §1.10, MV-10, CP-6 |
| 5 | Evidence tiers and the pending items after A4 | §5.6, `landing-handoff.md` §5 |
| 6 | Approval records distinguished from mentions | §1.9, UT-R7 |

## 10. Revision log

- **Revision 1 (2026-12-16):** initial plan.
- **Revision 2 (2026-12-16):** applies the approval of PL-1 to PL-9 and corrections 1 to 6.
  - Added §1.9, §1.10, §5.6 and §9.
  - Added UT-R7, IT-R8, IT-R9, GT-D8 and UT-T1.
  - Extended IT-R3 and MV-05.
  - Added the reporter extension, so `tests/reporter` is now touched as development infrastructure.
  - No requirement, acceptance criterion, governance boundary or publication restriction changed.

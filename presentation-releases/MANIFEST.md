# Presentation release manifest, version 1

The contract of the releases in this directory: what each release directory holds, its `manifest.json`, the artifacts, the release identities and the ledger. It is versioned on its own; this document defines version 1 (`manifestVersion: 1`, the contract `manifest: 1`). The tool `tools/presentation` produces and checks releases under it (`produce`, `produce-local`, `check`, `recover`, `list`). Releases are produced only at the Product Owner's checkpoints: commit, production, and committing the result.

**Compatibility.** Version 1 is closed. Version 1 emits exactly the fields below and no other; an addition is proposed to presentation consumers first and emitted only after they adopt it. The presentation artifact, its contracts and `studioBuiltFrom`, reserved by name when version 1 was defined, are defined within version 1 (Story v3/005, decision D-3): a consumer that reads version 1 already accepts them, every existing manifest and release stays valid and unchanged, and the first release that holds the presentation artifact cites a recorded compatibility run against the consumer's actual parser and gates (section 6).

## 1. Layout

| Path | Content |
|---|---|
| `v<Toolkit version>/`, and the historical `presentation-<n>/` | One directory per produced release, holding exactly `manifest.json` and the tarballs it names. Never modified once produced |
| `ledger.jsonl` | Every identity in order, one JSON line each; append-only (section 5) |
| `MANIFEST.md` | This contract |

A release is handed over by copying its directory as files. No registry, network or repository access is involved.

## 2. Identities and kinds

- **Ordered releases** are named by the Toolkit version they are produced from: `v<MAJOR.MINOR.PATCH>`, for example `v3.0.0`, equal to the version `apps/cli/package.json` declares at the source revision. No leading zero and no pre-release suffix.
- **One release per Toolkit version.** If the release of the current version already exists, `produce` checks it and reuses it as it is, building and writing nothing. A produced release never changes, its kind included; changed content or another kind needs a new Toolkit version. Each new identity is later than the last one the ledger records, whether produced or abandoned, and none is ever given to other content.
- **The source** is a committed, clean revision on `main`. No tag is needed. If the Toolkit's own release tag of the same name exists, it must point at that revision and is recorded in `source.tag`; a tag set later changes nothing in the release. No separate presentation tag, branch or commit outside `main` is made for a release; the produced directory and its ledger line are committed to `main` afterwards.
- **Numbered identities.** `presentation-1` to `presentation-10` were produced before releases took the Toolkit version. They, their tags and their ledger lines stay valid and unchanged, and no further one is produced.
- **Order** is that of `a.localeCompare(b, "en", { numeric: true })`: numbered identities first, then Toolkit versions as they rise.
- **Kinds:**
  - `internal`: produced from a committed, clean revision on `main`, after the Documentation validator passes, with the Product Owner's recorded internal-release approval.
  - `public-presentation`: everything `internal` requires, plus the Product Owner's separate, recorded public-presentation decision, a currency assessment and the pre-publication source verification. It authorizes showing the named artifacts on a public website only; it is not npm publication, public repository authorization or product release authorization.
  - `local`: a local integration artifact from any working state, named `local-<UTC timestamp>`. Never in this directory or the ledger, never ordered, approved, handed over as a presentation candidate or presented publicly.
- **The migration baseline**, `presentation-1`, is `internal` and permanently ineligible for public presentation; no artifact it produced may enter a `public-presentation` release.

## 3. `manifest.json`

| Field | Value |
|---|---|
| `manifestVersion` | `1` |
| `release` | The identity |
| `kind` | `internal`, `public-presentation` or `local` |
| `publicPresentationApproval` | `null`, or for `public-presentation` `{ by: "Toolkit Product Owner", date: "YYYY-MM-DD", record: "<path#anchor>" }`, taken from the approval entry |
| `productRelease` | `<label>@<40-hex revision>`: the product state the content describes. `<label>` is `vN` when that Knowledge version's hub reads `Released` at the revision, and `vN-development` when it reads `In Development`; `vN` is the version's name, such as `v3` or `v3.0`. For `local`: `local@<HEAD>` |
| `source` | `{ commit, tag, clean: true }` for an ordered release, whose `tag` is `release` when the Toolkit's release tag existed at production, otherwise `null`; for `local`, `{ commit, tag: null, clean: <actual> }` |
| `methodologyVersion` | That of the Documentation's `documentation.json` |
| `contracts` | `{ manifest: 1 }` plus the union of the artifacts' contracts |
| `artifacts[]` | `{ kind, package, version, file, integrity, producedBy: { release, commit } }` |
| `studioBuiltFrom` | Only in a release that holds the presentation artifact, and then always: `{ package, integrity }`, in this key order, equal to that artifact's `package` and `integrity`. It states that RDD Studio's page at the release's source revision is built from exactly that artifact's content (section 4b). A release without the presentation artifact has no such field |

- `kind` of an artifact is `documentation` (section 4) or `presentation` (section 4b). A release holds at most one artifact of each kind. The presentation artifact provides the contracts `appearance`, `snapshot` and `components`, each at major 1.
- `integrity` is npm's `sha512-<base64>` of the exact tarball bytes; it equals what npm records when it installs the tarball.
- Each artifact's `rdd-artifact.json` equals its entry: `package`, `version` and `producedBy`, plus its `contracts`.
- A consumer checks a manifest by its gates 2 to 7 and coherence rules 1 to 5; `tools/presentation check` restates gate 2, coherence rules 2, 4 and 5, gate 6 and gate 7. Rule 5: `studioBuiltFrom`, when present, equals the presentation artifact's `{ package, integrity }`. Gate 6: a release with the Documentation artifact provides `documentationFormat` 1, and one with the presentation artifact provides `appearance`, `snapshot` and `components` at 1. The tool is stricter than a consumer: it refuses a field this section does not define, and requires `studioBuiltFrom` whenever a presentation artifact is present.

## 4. The Documentation artifact

`@rdd-toolkit/public-documentation`, file `rdd-toolkit-public-documentation-<version>.tgz`. The archive holds, under `package/`, only regular files and directories:

- `package.json`: `name`, `version`, `description`, `license: "MIT"`, `type: "module"`, `private: true`, `exports` for `.` (`./dist/index.js`), `./package.json`, `./rdd-artifact.json` and `./documentation.json`, and the three parser dependencies at exact versions. No `scripts`, `bin` or `bundleDependencies`.
- `dist/*.js` and `dist/*.d.ts` from a fresh compile of the producing revision, with no source maps.
- `documentation.json`, `content/**.md`, `media/**` and `LICENSE`, byte-identical to the producing revision.
- `rdd-artifact.json`: `{ package, version, producedBy, contracts: { documentationFormat: 1 } }`, written once.
- `CHANGELOG.md`, the changelog from the repository's root, byte-identical to the producing revision. It is no page: navigation, validation and the asset inventory do not read it. A website that shows it leaves out the section `Unreleased`. A release other than `local` is produced only when that revision's changelog has a finished section for the Toolkit version; a `local` artifact is not checked, and is made without the file when there is none. Artifacts produced before the changelog was carried do not have it.

Nothing else: no tests, fixtures, source declarations, local paths, user names, e-mail addresses, credentials or Landing records.

**Versions.** Major is the format version. Minor follows any change to `content/`, `media/` or `documentation.json` since the latest produced Documentation artifact; patch follows a packaging-only change. When nothing differs, no new artifact is produced: the previous one is carried forward. A version is never reused for different bytes. A carried artifact is copied byte for byte from the release that holds it and keeps its `version`, `file`, `integrity` and `producedBy`. The Documentation artifact is carried forward only while its `CHANGELOG.md` equals the one of the release's source revision; a change of only the changelog is a packaging-only change. Since every Toolkit version has a section of its own, a release of a new version builds a new Documentation artifact.

## 4b. The presentation artifact

`@rdd-toolkit/presentation`, file `rdd-toolkit-presentation-<version>.tgz`: the appearance rules, the project snapshot contract and the components that draw a project, as `packages/presentation/CONTRACTS.md` in the archive defines them. An artifact of the `presentation` kind is this package and no other. The archive holds, under `package/`, only regular files and directories:

- `package.json`: `name`, `version`, `description`, `license: "MIT"`, `type: "module"`, `private: true`, `sideEffects`, `exports` for the entries, `./package.json` and `./rdd-artifact.json`, `peerDependencies` on `react` and `react-dom` only, and `dependencies` at exact versions, limited to the Markdown, CodeMirror and Lezer packages that `./preview` and `./source` use. No `scripts`, `bin` or `bundleDependencies`.
- `dist/**` (`.js`, `.d.ts`, `.css`) from a fresh compile of the producing revision by the package's own build script, bound to an independent compile of that revision; `CONTRACTS.md`, `LICENSE` and `THIRD-PARTY-NOTICES.md`, byte-identical to the producing revision.
- `rdd-artifact.json`: `{ package, version, producedBy, contracts: { appearance, snapshot, components } }`, written once.

Nothing else: no tests, fixtures, sources, source maps, local paths, user names, e-mail addresses, credentials or Landing records.

**Complete entries.** An ordered release holds only a presentation artifact whose contract document marks every entry provided. A `local` artifact may hold entries marked "Not yet provided".

**Versions.** The first artifact is `1.0.0`. A change of a contract's major gives the next major; any other change of `dist/**`, `CONTRACTS.md`, `THIRD-PARTY-NOTICES.md` or a dependency's version the next minor; a change of the rest of `package.json` the next patch. When nothing differs, the previous artifact is carried forward byte for byte. A version is never reused for different bytes.

**Provenance.** Before a release that holds the presentation artifact is placed, whether the artifact was built for it or carried into it, the tool builds RDD Studio's page twice at the release's source revision: as shipped, with the package compiled from that revision, and with the package taken from the artifact's tarball. Every package module the first build loads must be in the tarball with identical bytes, the second build must load exactly those modules from the tarball, and the two pages must be byte-identical. Otherwise production is refused; a carried artifact that no longer passes is replaced by producing a new one. `studioBuiltFrom` records the result in the manifest and `studioBuild` in the ledger.

## 5. Ledger

One JSON object per line, with this fixed key order:

```text
{ release, status: "produced", kind, baseline, source { commit, tag }, described { revision, label }, productRelease,
  methodologyVersion, contracts, artifacts[], [studioBuiltFrom { package, integrity },
  studioBuild { page { "index.html", ["assets/first-paint.js",] "assets/studio.js", "assets/studio.css" }, inputs, inputsDigest },]
  build { typescript, node, npm }, approvals { internal, publicPresentation }, currencyAssessment,
  prePublicationVerification, freezeStart, drift[] }
{ release, status: "abandoned", reason }
```

- `studioBuiltFrom` and `studioBuild` are written only for a release that holds the presentation artifact, so that every line written without them keeps its bytes. `studioBuild.page` holds the SHA-256 of each file of RDD Studio's page built at the source revision; the lines up to `v3.1.0` hold none for `assets/first-paint.js`, every later one does; `inputs` counts the package modules the page is built from, and `inputsDigest` is the SHA-256 over those modules, each as `<path in the package>\0<SHA-256 of its bytes>\n` in path order.

- Three revisions are recorded separately: `described.revision` (the product state the content was verified against), each artifact's `producedBy.commit` (the revision it was built from), and `source.commit` (the revision the release was assembled and approved from). A release's source revision never contains the release itself.
- `approvals` hold the references of the Product Owner's approval entries. `freezeStart` is the commit that records the Documentation import, on the migration baseline only. `drift` lists the declared sources that differ from their last verified digest at the source revision, as `<page>: <path>`, and is empty where no declarations exist. An empty list where no declarations exist is **not** a verified absence of drift: it means impact detection did not yet apply to that release (the case of `presentation-1`).
- An identity's line is the commit point of its production. Earlier lines never change.

## 6. Production and recovery

**The first release with the presentation artifact.** It is produced only with `--compatibility <path#anchor>`, naming a section at the source revision that records a run of the consumer's actual manifest parser and gates on the existing releases and on fixture releases with and without the presentation artifact. The section holds `- **Result:** compatible` and `- **Tool sources:** <digest>`, the SHA-256 over `tools/presentation/src/` (each file as `<path>\0<SHA-256>\n` in path order) of the tool that produced the fixtures, which must equal that of the tool at the source revision.

**Order of work.** The approval entries and every change are committed on `main`; the release is produced from that commit once it is in its final place in `main` (a squash merge replaces commits, so a source commit recorded before one is left outside `main`); the result is committed to `main`. The tool only reads Git. It refuses a source that is not in the history of the local branch `main`, and an existing tag of the release's name that is not at `HEAD`.

`produce` takes an exclusive staging directory (`.presentation-release-staging/`, ignored by Git) as lock and work area, runs every check before anything is placed, places the release with one rename, and appends the ledger line with a second rename, its commit point. A refusal reports every reason at once and consumes nothing. After an interruption, `recover` resolves the state it finds: it removes an unplaced staging area; for a placed release without a ledger line it completes against the pending entry (`--complete`) or records the identity as abandoned (`--abandon --reason`); a committed release is never abandoned or modified. An abandoned identity stays used: that Toolkit version has no release. A second `recover` reports `nothing-to-recover`.

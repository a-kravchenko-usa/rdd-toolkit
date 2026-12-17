# Presentation release manifest, version 1

The contract of the releases in this directory: what each release directory holds, its `manifest.json`, the artifacts, the release identities and the ledger. It is versioned on its own; this document defines version 1 (`manifestVersion: 1`, the contract `manifest: 1`). The tool `tools/presentation` produces and checks releases under it (`produce`, `produce-local`, `check`, `recover`, `list`). Releases are produced only at the Product Owner's checkpoints: commit, tag, production, and committing the result.

**Compatibility.** Version 1 is closed. Version 1 emits exactly the fields below and no other; an addition is proposed to presentation consumers first and emitted only after they adopt it.

## 1. Layout

| Path | Content |
|---|---|
| `presentation-<n>/` | One directory per produced release, holding exactly `manifest.json` and the tarballs it names. Never modified once produced |
| `ledger.jsonl` | Every identity in order, one JSON line each; append-only (section 5) |
| `MANIFEST.md` | This contract |

A release is handed over by copying its directory as files. No registry, network or repository access is involved.

## 2. Identities and kinds

- **Ordered releases** are named `presentation-<n>`: `n` is 1, 2, 3 and so on, with no leading zero and no suffix. The authorized Git tag has the same name. Each new identity is exactly one more than the last one the ledger records, whether produced or abandoned, and no identity is ever reused. Numeric order equals the order of `a.localeCompare(b, "en", { numeric: true })`.
- **Kinds:**
  - `internal`: produced from a committed, clean revision that the tag `presentation-<n>` names, after the Documentation validator passes, with the Product Owner's recorded internal-release approval.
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
| `productRelease` | `<label>@<40-hex revision>`: the product state the content describes. `<label>` is `vN` when that version's hub reads `Released` at the revision, and `vN-development` when it reads `In Development`. For `local`: `local@<HEAD>` |
| `source` | `{ commit, tag, clean: true }` for an ordered release, whose `tag` equals `release`; for `local`, `{ commit, tag: null, clean: <actual> }` |
| `methodologyVersion` | That of the Documentation's `documentation.json` |
| `contracts` | `{ manifest: 1 }` plus the union of the artifacts' contracts |
| `artifacts[]` | `{ kind, package, version, file, integrity, producedBy: { release, commit } }` |

- `kind` of an artifact is `documentation` (defined by this Story) or `presentation` (reserved by name). The contracts `appearance`, `snapshot` and `components`, and the field `studioBuiltFrom`, are reserved by name only and not emitted.
- `integrity` is npm's `sha512-<base64>` of the exact tarball bytes; it equals what npm records when it installs the tarball.
- Each artifact's `rdd-artifact.json` equals its entry: `package`, `version` and `producedBy`, plus its `contracts`.
- A consumer checks a manifest by its gates 2 to 7 and coherence rules 1 to 4; `tools/presentation check` restates gate 2, coherence rules 2 and 4, gate 6 and gate 7.

## 4. The Documentation artifact

`@rdd-toolkit/public-documentation`, file `rdd-toolkit-public-documentation-<version>.tgz`. The archive holds, under `package/`, only regular files and directories:

- `package.json`: `name`, `version`, `description`, `license: "MIT"`, `type: "module"`, `private: true`, `exports` for `.` (`./dist/index.js`), `./package.json`, `./rdd-artifact.json` and `./documentation.json`, and the three parser dependencies at exact versions. No `scripts`, `bin` or `bundleDependencies`.
- `dist/*.js` and `dist/*.d.ts` from a fresh compile of the producing revision, with no source maps.
- `documentation.json`, `content/**.md`, `media/**` and `LICENSE`, byte-identical to the producing revision.
- `rdd-artifact.json`: `{ package, version, producedBy, contracts: { documentationFormat: 1 } }`, written once.

Nothing else: no tests, fixtures, source declarations, local paths, user names, e-mail addresses, credentials or Landing records.

**Versions.** Major is the format version. Minor follows any change to `content/`, `media/` or `documentation.json` since the latest produced Documentation artifact; patch follows a packaging-only change. When nothing differs, no new artifact is produced: the previous one is carried forward. A version is never reused for different bytes. A carried artifact is copied byte for byte from the release that holds it and keeps its `version`, `file`, `integrity` and `producedBy`.

## 5. Ledger

One JSON object per line, with this fixed key order:

```text
{ release, status: "produced", kind, baseline, source { commit, tag }, described { revision, label }, productRelease,
  methodologyVersion, contracts, artifacts[], build { typescript, node, npm },
  approvals { internal, publicPresentation }, currencyAssessment, prePublicationVerification, freezeStart, drift[] }
{ release, status: "abandoned", reason }
```

- Three revisions are recorded separately: `described.revision` (the product state the content was verified against), each artifact's `producedBy.commit` (the revision it was built from), and `source.commit` (the revision the release was assembled and approved from). A release's source revision never contains the release itself.
- `approvals` hold the references of the Product Owner's approval entries. `freezeStart` is the commit that records the Documentation import, on the migration baseline only. `drift` lists the declared sources that differ from their last verified digest at the source revision, as `<page>: <path>`, and is empty where no declarations exist. An empty list where no declarations exist is **not** a verified absence of drift: it means impact detection did not yet apply to that release (the case of `presentation-1`).
- An identity's line is the commit point of its production. Earlier lines never change.

## 6. Production and recovery

`produce` takes an exclusive staging directory (`.presentation-release-staging/`, ignored by Git) as lock and work area, runs every check before anything is placed, places the release with one rename, and appends the ledger line with a second rename, its commit point. A refusal reports every reason at once and consumes nothing. After an interruption, `recover` resolves the state it finds: it removes an unplaced staging area; for a placed release without a ledger line it completes against the pending entry (`--complete`) or records the identity as abandoned (`--abandon --reason`); a committed release is never abandoned or modified. A second `recover` reports `nothing-to-recover`.

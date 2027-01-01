# Public Documentation and presentation tooling (how they are built)

Technical description of the public Documentation workspace and the presentation release tooling, established by Story `v3/004` (2026-12-16). What they are and their contracts: [product/public-documentation.md](../product/public-documentation.md).

## `public-documentation/` (`@rdd-toolkit/public-documentation`)

- **Package:** `private`, version `0.0.0` in source, `files: []` (never packed from source), `exports` `.` → `./dist/index.js`; exact dependencies `unified` 11.0.5, `remark-parse` 11.0.0, `remark-gfm` 4.0.1. The build compiles with `types: []`, so the sources cannot reach Node's or the DOM's types; `src/globals.d.ts` declares the one runtime global used, `structuredClone`.
- **Modules** (`src/`), all pure (no `node:` import, no `process`, `require`, `fetch` or `globalThis`; guarded):
  - `model.ts`: Landing's `apps/landing/docs/model.ts` at `e0f52e4`, verbatim below a provenance header (`buildModel`: URLs, files, document titles, trails, neighbors, indexability, reading order).
  - `markdown.ts`: Landing's module, with one change of form: each placeholder problem carries its rule number.
  - `format.ts`: the format version 1 types, `hierarchyOf`, `modelOf`, `formatVersion`.
  - `schema.ts`: S-01 to S-06.
  - `validate.ts`: Landing's rules and messages (three messages name the workspace's locations), the input adapter that reads `files` the way Landing's consumer does, `Problem` objects, the deterministic order.
  - `inventory.ts`: Landing's `placeholders.ts` with the same input; `assetInventory`.
  - `availability.ts`: the availability guard (a port of Landing's GT-02), used by the tests and by the release tool; not exported from the entry.
  - `index.ts`: exports `validate`, `assetInventory`, `formatVersion`, `buildModel`, `modelOf`, `hierarchyOf`, `root` and the types.
  Each ported module's header names its Landing source, the commit and the source's SHA-256.
- **Data:** `documentation.json`, `content/**.md`, `media/`, `LICENSE` (the Toolkit's MIT), `README.md` (the authoring guide), `FORMAT.md`, `sources.json` (per page: declared sources with their SHA-256 as last verified, and the record and revision of that verification), `approved-removals.json`.
- **Extra reads:** `rddTest.extraReads` lists `presentation-releases/`, `tests/reporter/src/` and every declared source (exact paths, or directory prefixes such as `apps/studio/src/shared/` and `packages/presentation/src/workbench/`), so an affected run selects this workspace whenever one changes (see [test-infrastructure.md](../testing/test-infrastructure.md)).

## `tools/presentation/` (`@rdd-toolkit/presentation-tools`)

Development tooling, `private`, `files: []`, never distributed; depends on `@rdd-toolkit/public-documentation`, `@rdd-toolkit/core`, `@rdd-toolkit/methodology`, `@rdd-toolkit/distribution-tools` (its changelog check and its build of Studio's page) and `typescript`. CLI `node tools/presentation/dist/cli.js <command>`; exit 0 success, 1 refusal or finding, 2 usage error.

| Command | What it does | Writes |
|---|---|---|
| `import` | One-time import (done 2026-12-16): checks the handed-over digest list and every file, refuses an existing target, transpiles `hierarchy.ts` and restates it as `documentation.json`, compares the two derived models per URL with a negative control, then copies byte for byte and verifies again | The workspace and the report |
| `impact [--json]` | Compares every declared source in the working tree with its recorded digest; exit 0 no drift, 1 drift, 2 invalid declarations | Nothing |
| `verify-page <page> --record <path#anchor>` | Refreshes one page's digests and verification record; refuses without a resolvable record, for an unknown page, for anything selecting several pages, and while a declared source of the page has uncommitted changes | `sources.json` |
| `produce` | Produces the ordered release of the current Toolkit version, or reuses the existing one (below) | Staging; then the release directory and one ledger line |
| `produce-local --out <dir>` | A local integration artifact from any working state, fresh build, no ordering; the changelog is included when it exists and is not checked | `<dir>` only |
| `check [<dir>]` | The consistency of a releases root, compared with `HEAD` when it is the repository's; also on a copied directory | Nothing |
| `recover [--complete \| --abandon --reason <text>]` | Resolves what an interrupted production left, idempotently | Staging removal; at most one ledger line; removal of an uncommitted placed directory only with `--abandon` |
| `list` | Prints the ledger | Nothing |

**Git** is reached only through `src/git.ts`: an allow-list of reading subcommands (`rev-parse`, `show`, `status`, `cat-file`, `ls-files`, `ls-tree`, `diff`, `log`, `for-each-ref`, and `tag` for listing only), no network subcommand, `GIT_OPTIONAL_LOCKS=0`. The tool commits, tags and pushes nothing. The label of `--describes` accepts version names with further numbers (`v3.0`) and is read with Core's version-hub reader (loaded from the repository's built Core, which exports its project reader but not that document reader).

### `produce`

1. **Lock:** a non-recursive `mkdir` of `.presentation-release-staging/` (Git-ignored) is the lock and the work area; `owner.json` records the process.
2. **Pre-checks**, all reported together, nothing consumed on refusal: the releases root consistent; the identity equal to the version in `apps/cli/package.json` at `HEAD` and later than the last one in the ledger; the tree clean; `HEAD` in the history of the local `main` (`for-each-ref --contains`); a tag of that name, if there is one, at `HEAD` (`source.tag` is then the identity, otherwise `null`); the source not containing the release; the label at `--describes`; `CHANGELOG.md` at the source revision, judged by `checkChangelog` for the version declared there ([distribution.md](distribution.md#the-kind-of-a-build-and-the-changelog-check-story-v31006)); a carried Documentation archive holding exactly that changelog; the approval entries at the source revision (`internal-release`, plus `public-presentation` for that kind); for the baseline, `--freeze-start`; for `public-presentation`, the decision, currency and pre-publication references, no drift at the source revision, no declared source changed since the described revision, and no artifact produced by a baseline release; carried tarballs equal to their ledger integrity.
   **Reuse:** when the ledger already holds a produced release of this identity, `produce` stops here. With the root consistent, the version equal and the kind the same, it returns that release and writes nothing; the tag and the working tree are not consulted. Otherwise it refuses.
3. **Fresh build and binding** (new artifacts only): the sources compiled in memory with the workspace's build options (its own `dist` never used); a second, independent compile of the sources extracted from the revision; every data file equal to `git show <revision>:public-documentation/<path>`, and the packed `CHANGELOG.md` to the revision's own; the fresh package's validator and availability guard run in a separate process; the version rule (major = format; minor for content; patch for packaging; nothing changed → carry forward); `npm pack --ignore-scripts --offline` with the independent SHA-512 compared to npm's; the manifest, and every check rule and the package-safety and privacy scans on the staged release.
4. `pending.json` (the complete ledger line and the staged files' digests); 5. placement by one `rename`; 6. the ledger by one `rename`, **the commit point**; 7. cleanup. The command then prints the version's changelog section last; a reused release prints none.

`recover` claims an existing staging directory exclusively (`recover.claim`), refuses while the owner is alive, and decides from the state found: staging only or pending not placed → removed, no identity consumed; placed without a ledger line → `--complete` (verified against the pending entry) or `--abandon` (an `abandoned` line); placed and committed → staging removed, the release untouched, `--abandon` refused; any other inconsistency → refused with a report. A second run reports `nothing-to-recover`.

**Package safety and privacy** (`src/safety.ts`): only `package/` entries, regular files and directories; the Documentation package's allowed file set; no scripts, `bin` or bundled dependencies; exact dependency versions; `private`; no absolute local path (the Documentation's illustrative `/Users/you/` is the one home directory allowed), the producing machine's home directory or user name, e-mail address, credential or Landing-internal record.

## The releases root `presentation-releases/`

`MANIFEST.md` (the contract), `ledger.jsonl` (one JSON object per line, fixed key order) and one directory per release. `check` requires the historical numbered identities to be contiguous from 1 and every later identity to be a rising Toolkit version. `check` tolerates operating-system metadata (`.DS_Store`, Git-ignored) in the root only; a release directory must hold exactly its manifest and tarballs. The root `.gitignore` ignores `*.tgz` except `!presentation-releases/**/*.tgz`.

## Guards and suites

- `public-documentation/test/`: UT-D1 (schema and model), UT-D2 (one refusing fixture per rule V-01 to V-37, five faults in one run, determinism, a real page copy with a fault), UT-D3 (inventory), GT-D1 (the real content validates; the inventory equals `test/fixtures/asset-inventory.json`; the availability guard), GT-D2 and GT-D5 (`presentation-1`'s content and model equal the import), GT-D3 (purity and exact dependencies), GT-D4 (declarations complete and well formed), GT-D6 (one editable source), GT-D7 (every URL and section identifier of `presentation-1` still present unless approved for removal), GT-D8 (every declared source covered by the extra reads), and the affected-selection check on a fixture.
- `tools/presentation/test/`: UT-R1 to UT-R7 (identities, manifest version 1 restating Landing's gates, the label, the version rule, impact and verify-page, the import conversion, approval entries) and IT-R1 to IT-R9 (production, refusals, interruption and recovery, carry-forward with a second artifact kind, the public gate, npm's integrity, copied directories and local artifacts, fresh build and binding, the real package installed offline and consumed), GT-R1 (crafted unsafe tarballs), GT-R2 (no network module, the Git allow-list, no Landing or evidence path), GT-R3 (`check` on the committed root); `changelog.test.ts` (the real `CHANGELOG.md` keeps its form: versions, dates, groups, only `https://` links) and `presentation-closure.test.ts` (an ordinary test that asks the release's own import rule of every entry of the built presentation package, so that a breach shows before a release is built, `Q-083`). Fixture repositories are created only by the test helper, under the OS temporary directory.
- `tools/distribution/test/presentation-boundary.test.ts` (GT-X1): no inventory path, governing source, component source or contract file names the presentation deliverables; the package's `files` list unchanged.

## Story `v3/005`: the presentation artifact in releases

Manifest version 1 now defines, within itself, the artifact kind `presentation` (`@rdd-toolkit/presentation`), the contracts `appearance`, `snapshot` and `components` at major 1, and `studioBuiltFrom { package, integrity }` (present in every release that holds the artifact, built or carried). The release tool (`tools/presentation`) gained `produce --presentation new|carry:<release>` with `--compatibility <path#anchor>`, a provenance step (the artifact's inputs equal the package's at the source, and Studio's page built from the workspace and from the extracted tarball are byte-identical), production gating (complete entries, one package identity, a compatibility record whose `Tool sources` equals the digest of `tools/presentation/src` at the source revision, approval entries), and `produce-local --presentation new`. Landing compatibility is demonstrated by a recorded run of Landing's actual gates. `presentation-6` (internal, 2026-12-17) is the first release with the artifact.

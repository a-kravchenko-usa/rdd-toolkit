# 006-toolkit-changelog — Technical Plan

Status of this document: **Approved** by the Product Owner on 2026-12-23. Implement starts only after Story 005 is closed.

Input: [01-spec.md](./01-spec.md), approved on 2026-12-23. Evidence: [research-notes.md](./research-notes.md) and the code at `c428dc5` with Story 005's uncommitted work in the tree. Nothing was built or run for this plan.

## 1. Summary

1. One small module judges the form of the changelog. The packing tool and the release tool both use it.
2. `pack` makes a test build that npm refuses. `pack --publication` checks the changelog, leaves out the mark and prints the section at the end.
3. `produce` runs the same check, puts `CHANGELOG.md` into the Documentation's archive and prints the section at the end.
4. The changelog text, PM-3 and the descriptions are written.

| Where | What changes |
|---|---|
| `CHANGELOG.md` | New form, date of `3.0.0`, the entries of v3.1 |
| `PRODUCT_METHODOLOGY.md` | PM-3, the approved text |
| `tools/distribution` | The check, the two kinds of build, `verify`, `consistency` |
| `tools/presentation` | The check in `produce`, the archive, the carry-forward rule, the printed section |
| `presentation-releases/MANIFEST.md` | The new file and what a website does with it |
| `tests/README.md` | The packing commands and the order of the final checks |

**Not changed:** the CLI, Studio, Core, the package's content apart from the mark, the distributed methodology, the Documentation format and its validator, the fields of the manifest, existing releases, `CONTRIBUTING.md`, the Linux workflow and the Toolkit version. No third-party dependency is added.

**Classification** (Test Pyramid Gate): development tooling without a user interface. Unit, integration and guard tests; **no browser scenario, so no `SC-*`**. **Show-Runners:** none is configured. **Sandbox:** skipped (section 9).

## 2. The check (FR-010 to FR-012, NFR-1, NFR-2)

New module `tools/distribution/src/changelog.ts`, without file access, network or clock:

```ts
type ChangelogResult = { ok: true; section: string } | { ok: false; problems: string[] };
function checkChangelog(bytes: Uint8Array | undefined, version: string): ChangelogResult;
```

- **The caller reads the file.** The packing tool reads it from the working tree, the release tool from the source revision. `undefined` or text that is not valid UTF-8 is "missing or cannot be read", and is reported alone.
- **Headings.** Every line that begins with `##` and not `###` is a heading, also inside a code block or a comment, so nothing can hide there. Allowed are exactly `## Unreleased` and `## <MAJOR.MINOR.PATCH> (<YYYY-MM-DD>)`. The date must exist in the calendar and is not compared with today.
- **A section** runs to the next such heading. An entry is a line that begins with `- `. The returned section is the text as written, its heading included.

| Condition | Message (the version and the entries are filled in) |
|---|---|
| 1. No file | `CHANGELOG.md is missing or cannot be read. Restore it in the repository root.` |
| 2. No section | `CHANGELOG.md has no section for 3.1.0. Give the text under "Unreleased" the heading "## 3.1.0 (YYYY-MM-DD)", put a new, empty "## Unreleased" above it, and have the text approved.` |
| 2. Several | `CHANGELOG.md has 2 sections for 3.1.0. Keep one.` |
| 3. No valid date | `The section for 3.1.0 has no valid date. Write its heading as "## 3.1.0 (YYYY-MM-DD)", with the day of publication.` |
| 3. No entry | `The section for 3.1.0 has no entry. Add what changed for users and have it approved.` |
| 4. Missing | `CHANGELOG.md has no "## Unreleased" heading. Add it, empty, above the versions.` |
| 4. Twice | `CHANGELOG.md has "## Unreleased" 2 times. Keep one, empty, above the versions.` |
| 4. Entries left | `CHANGELOG.md still has 1 entry under "Unreleased": "Studio no longer …". Move it into the section for 3.1.0, or remove it, and have the changed lines approved.` |
| 4. Other text left | `CHANGELOG.md still has text under "Unreleased": "### New". Remove it.` |
| 5. Other heading | `CHANGELOG.md has the heading "## 3.1". Every "##" heading is "Unreleased" or a version with its date, such as "## 3.1.0 (2026-12-30)".` |

- All problems are returned together. A heading of the version being built that lacks a valid date gets message 3 and not message 5 as well.
- The order of versions and groups does not stop a build, because FR-010 does not list it. A test holds the real file to the whole form of FR-002 (GT-1).

**Sharing.** `tools/distribution/package.json` exports `./changelog`, and its build starts to write type declarations, which it does not today. `tools/presentation` already lists that workspace as a development dependency, which becomes a normal one, and imports only this module. The other direction is closed by an existing guard: `tools/distribution` may depend on the methodology package only.

## 3. Test build and publication build (FR-006 to FR-009, FR-013, FR-014)

- **Command.** `pack --out <dir>` makes a test build. `pack --publication --out <dir>` makes a publication build; `npm run distribution:pack -- --publication --out <dir>` works too.
- **The mark.** `generatePackageJson` writes `"private": true` after `version` for a test build only. The kind is passed through assembly and defaults to "test", so a forgotten argument can never give a publishable package.
- **Identity check.** It accepts `private` only when it is exactly `true` and still refuses any other value. `pack` also requires that the staged file is of the kind asked for, and otherwise publishes nothing.
- **Order of a publication build.** The changelog is read and checked after the output directory is found usable and before the staging area exists. A refusal exits with 1 and leaves nothing.
- **Output.** `pack` prints one more line, `kind test build (npm refuses to publish it)` or `kind publication build`, and `verify` states the same. After a verified publication build the section is printed last, after any note about the staging area.
- **`consistency`** refuses a test build with `test-build` before it looks at any evidence.
- **Unchanged:** the file name, the refusal of an existing file, exit codes, signals and staging.
- **The refusal probe** (`safeguard-probe`) applies again to test builds. Its code stays; its help and description are corrected.

**Tests against a given package.** The final checks run the suite on the finished file (`RDD_DISTRIBUTION_TARBALL`), which will be a publication build, while ordinary runs use a test build. The shared fixture therefore records the kind of its file, and the two assertions about `private` follow it. Without a given file the kind must be "test".

**Order before a publication** (`tests/README.md`, Finalization procedure): finish the changelog and have it approved; `gate pack` with `--publication`; note the SHA-256; run every final check on that file; publish that same file.

## 4. Presentation releases (FR-010 to FR-018)

- **Check in `produce`.** It runs with the other checks before anything is built and reports with them. It reads `CHANGELOG.md` at the source revision and uses the Toolkit version declared there. Reusing an existing release returns earlier, so it neither checks nor prints.
- **Archive.** The Documentation builder adds `package/CHANGELOG.md`. The binding check requires it to equal the source revision byte for byte. The list of allowed files admits it, but `check` does not require it, so existing releases stay valid. The privacy scan already covers every file of the archive.
- **No page.** The validator, the navigation and the page list read only `documentation.json`, `content/` and `media/`. Nothing changes there.
- **Artifact version.** The existing rule sees any file outside the content as packaging, so a change of only the changelog raises the patch number. `MANIFEST.md` says so.
- **Carrying forward** (FR-017). A Documentation archive whose changelog is missing or differs from the source revision is refused: `The Documentation archive of v3.0.0 has no CHANGELOG.md [or: has another CHANGELOG.md], so it cannot be carried forward. Build a new one with --documentation new:<version>.`
- **Printing.** `produce` returns the section, and the command prints it after its existing lines. `recover`, `check`, `list` and `produce-local` print none.
- **Local artifacts** are never checked for form. If the file is missing, the archive is made without it.
- **`MANIFEST.md`**, section 4: the file, its byte identity, that it is no page, that a website leaves out the section `Unreleased`, that earlier archives do not have it, and the version and carry-forward rules. The manifest stays at version 1.

**Consequence to know.** Every Toolkit version has its own section, so the changelog always differs from the one in an earlier release. In practice, **every new non-local release therefore builds a new Documentation archive**, even when no page changed. This follows from FR-017 and costs nothing at the website, which adopts whole releases. Carrying the presentation package forward is unaffected.

## 5. Text

### 5.1 `CHANGELOG.md` after this Story

The entries are those approved in the specification. New here is only the introduction, whose old sentence "each entry names the methodology version" no longer holds for every version.

```markdown
# Changelog

What changed for users in each version of RDD Toolkit, newest first. "Unreleased" lists changes that are finished but not published yet. The Toolkit and the RDD methodology have separate version numbers.

## Unreleased

### After updating

- To use Superstories in an existing project, run `rdd update` there and confirm the changes it shows. Until then the project keeps its current rules.

### New

- Superstories: split a large goal into several Stories, work on them one at a time, and see what is done and what comes next. The new commands are `/rdd-superstory` and `/rdd-sync-superstory`.
- `rdd validate` also checks the records of a Superstory.

## 3.0.0 (2026-12-22)

The first public release. It bundles RDD methodology 3.0.0.

### New

- **RDD CLI:** … (the four entries, unchanged)

[Platforms and limitations](https://rddtoolkit.com/docs/reference/platforms/) states what was verified and the known limitations.
```

Story 005 is closed by then (FR-004), so the wording of its entry is proposed to the Product Owner first and added here.

### 5.2 PM-3

The text of section 14 of the specification, word for word, added with `/rdd-reconcile-methodology`. Story 005 is closed by then, so PM-3 does not apply to it; its entry comes from FR-004.

## 6. Cross-cutting requirements

| Subject | How it is met |
|---|---|
| Data and classification | None. No user, personal or project data |
| Distribution integrity | The package gains no file. The changelog stays outside it, and the inventory is unchanged |
| Presentation deliverables | No release is produced. Produced releases are not touched, and neither tool changes Git |
| Version control independence | The product is untouched. The release tool only reads Git, as today |
| Methodology | `packages/methodology` and the Skills are unchanged |
| **PM-1** | Applies at Reconcile (section 8) |
| **PM-2** | Unchanged and respected: no release, no approval entry |
| **PM-3** | This Story adopts it. Its own Reconcile records why no entry is needed: users cannot notice it |
| Issues and Release Blockers | None found that bears on this work |
| Not applicable | Database, API, user interface, authorization, migration |

## 7. Verification

No `SC-*` (section 1). The identifiers below are for `/rdd-tasks`.

| ID | Check | Covers |
|---|---|---|
| UT-1 | `checkChangelog` on written examples: a finished file, each row of section 2, several problems at once, 29 February, `3.0.0` with a filled "Unreleased", an empty group heading, the returned section byte for byte | FR-010 to FR-012, AC-009 |
| UT-2 | `package.json` of both kinds differs by one line; the identity check accepts `true` and refuses `false`, `"true"` and a kind other than the one asked for | FR-006, FR-008, AC-007 |
| UT-3 | `verify` names the kind; `consistency` refuses a test build and goes on with a publication build | FR-009, AC-008 |
| UT-4 | The lines `produce` prints: the section last after a production, none after a reuse | FR-013, AC-011 |
| UT-5 | Archive rules: the changelog is accepted, and one with an e-mail address or a local path is refused | NFR-4, FR-015 |
| IT-1 | `pack` on the real sources with the real, unfinished changelog: succeeds, carries the mark, prints no section | FR-006, FR-014, AC-004 |
| IT-2 | `pack --publication` on a temporary view of the repository with a changelog of its own: refused for each condition with nothing left behind; with a finished one it succeeds and the section is the last output | FR-008, FR-011, FR-013, AC-007, AC-009 to AC-011 |
| IT-3 | Both kinds assembled from the same sources: every file equal except `package.json` | AC-007 |
| IT-4 | The installed-package tests, now on a test build: global and project-local installation, `rdd` runs | FR-007, AC-005 |
| IT-5 | `produce` in a fixture repository: refused for each condition, together with another check's problem, with no directory, ledger line or staging left; a finished one gives an archive with the identical file | FR-010, FR-011, FR-015, AC-009, AC-010, AC-012 |
| IT-6 | Carrying forward: refused without the changelog and with another one, accepted with the same one | FR-017, AC-014 |
| IT-7 | `produce-local` with an unfinished and with a missing changelog succeeds; the file is identical when present | FR-014, AC-004, AC-012 |
| IT-8 | Validation result, asset list and derived pages with and without the changelog in the package are equal | FR-016, AC-013 |
| GT-1 | The real `CHANGELOG.md` has the form of FR-002: order of versions and groups, dates, only `https://` links. It requires no entry | FR-001 to FR-003, BR-4, AC-001 |
| GT-2 | Existing guards: `check` on the committed releases, the package's inventory, no network, Git read-only | FR-018, NFR-1, NFR-3, AC-015 |
| MV-1 | `safeguard-probe` on a real test build: npm's own code refuses it inside a network block | AC-006 |
| MV-2 | The website's own check of a release (`precheck` in its adoption tool), called read-only on a local artifact with the changelog, made with `--presentation new` because the website requires both packages. Nothing is written in that repository | AC-016 |
| MV-3 | Reading: the entries, PM-3 and `MANIFEST.md` against the approved texts; no difference in `packages/methodology` | AC-002, AC-003, AC-015 |

**Where the tests go**

- UT-1 is a new file, `tools/distribution/test/changelog.test.ts`. GT-1 is a new file, `tools/presentation/test/changelog.test.ts`. Both are ordinary tests.
- IT-1 to IT-8 go into files that are already listed as complex infrastructure tests, so the list does not change.
- `tools/presentation` declares `CHANGELOG.md` among its extra reads. `tools/distribution` tests never read the real text, so an edit of the changelog does not select its five-minute suite.
- The fixture repository gets a finished changelog with a section for each version its tests use. The existing carry-forward tests then stay as they are.

**Expectations that change because behavior changes:** `private: true` is refused (identity test), the shared package has no `private` field (installed-package test), and the static safeguard check fails for the shared package (safeguard test).

**Delivery groups, for the slices**

| Group | Checks | Estimate |
|---|---|---|
| A. The check and the changelog text | UT-1, GT-1 | 1 minute |
| B. Test build and publication build | UT-2, UT-3, IT-1 to IT-4, MV-1 and the boundary tests, by file | 5 minutes |
| C. Presentation releases | UT-4, UT-5, IT-5 to IT-8, GT-2, MV-2, by file | 4 minutes |
| D. PM-3 and descriptions | MV-3, `rdd validate` | 1 minute |

- Each group also runs typecheck and lint. B and C need A and are independent of each other. The estimates come from recorded runs of the whole suites: 285 to 297 s for `tools/distribution`, 86 to 191 s for `tools/presentation`.
- **Full Tests** runs once after the last slice, separately. It takes less than the 23 minutes measured for all tests together, because the complex ones are left out.
- Commit and push checks are separate and belong to those moments.

## 8. Public Documentation and Fundamental (PM-1)

- The impact check ran today: four pages show changes, all from Story 005. **Nothing this Story changes during Implement is a declared source of a page.**
- Reconcile corrects `product/distribution.md`, a declared source of eight pages: `getting-started`, `getting-started/installation`, `getting-started/new-project`, `guides/updating`, `studio`, `studio/terminals`, `reference/project-structure` and `reference/platforms`. No statement on them is expected to change. Each is verified and recorded one by one, which needs the Fundamental changes committed first.
- Reconcile also updates `technical/distribution.md`, both `public-documentation.md` documents and `testing/test-infrastructure.md`. Two outdated statements were found in `technical/distribution.md` and are corrected then: its verification section still lists `private: true`, and it counts 279 entries where the current package has 281.

## 9. Risks and open points

| Risk | Answer |
|---|---|
| **Story 005 is half done in the same working copy.** Tests that build Studio or the presentation package could fail because of it, and both Stories write `TEST-STATUS.md` | Implement starts only after Story 005 is closed (Product Owner, 2026-12-23). The two change no common source file |
| A test build is used for the final checks by mistake | `pack`, `verify` and `consistency` name the kind, and `consistency` refuses it |
| npm changes how it refuses a private package | An existing test reads the installed npm's code and fails |
| The website refuses the archive | Its code was read: it accepts any regular file under `package/` and reads only the Documentation's own files. MV-2 confirms it. Otherwise the way to the website returns to the Product Owner |
| A local artifact made together with the presentation package already runs the privacy check | It stays and now covers the changelog. It can stop only on private data, never on the form |
| The packing tool's guards forbid certain words and clock access in its sources | The date is checked by arithmetic, and messages avoid the forbidden command names |

**Sandbox: skipped** by the Product Owner on 2026-12-23. There is no screen to try, and the technical question (does the website accept the file) is answered by MV-2.

**Approved with this plan:** the option name `--publication`, the introduction in 5.1 and the consequence in section 4. Open questions: none.

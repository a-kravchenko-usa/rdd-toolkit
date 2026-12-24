# 006-toolkit-changelog — Research notes

Read on 2026-12-23 at `c428dc5` with Story 005's uncommitted work in the tree. Nothing was built or run.

## 1. One command builds every package

- `node tools/distribution/dist/cli.js pack --out <dir>` builds every package: the one that is published, private trial builds, the build in `CONTRIBUTING.md` (through `npm run distribution:pack`) and the one in the manual workflow `.github/workflows/linux.yml`. It has no notion of purpose, and its file is always `rdd-toolkit-<version>.tgz`.
- The Toolkit version is declared once, in `apps/cli/package.json`. It still reads `3.0.0`, although the tree holds the work of v3.1.
- Until 2026-12-22 every package declared `"private": true`, which npm refuses to publish. The field was removed so that `3.0.0` could be published, and today's identity check refuses it. Since then nothing stops the publication of any build ([Fundamental, limits](../../../../fundamental/product/distribution.md#limits-and-disclosures)).
- The tests of `tools/distribution` pack through the library functions, not through the command line.

## 2. Presentation releases

- `produce` makes the non-local kinds `internal` and `public-presentation`; `produce-local` makes `local` ones. The distinction the safeguard needs exists here. `produce` runs all its checks first and reports every problem together.
- A release is named by the Toolkit version and never changes. An existing release of the version is reused without a new build, so a later correction of the changelog reaches the website only with the next Toolkit version.
- A release directory holds exactly `manifest.json` and the archives it names. According to Story v2.1/004's notes, the website's `adopt` refuses a directory that holds anything else, so **a loose `CHANGELOG.md` in the directory would be refused** until the website changes. The website's code was not read again.
- Manifest version 1 is closed: a new field or artifact kind is agreed with the website first.
- The website's recorded checks of an archive accept any regular file under `package/`. The Toolkit's own check of the Documentation archive has a fixed list of allowed files, which would have to admit the changelog. The Documentation's validator reads only `documentation.json`, `content/` and `media/`, so a file beside them is no page and enters neither navigation nor search data.
- The archive's privacy check refuses e-mail addresses, local paths and user names; it would apply to the changelog too.

## 3. The changelog today

- `CHANGELOG.md` exists with an introduction and one section, `## 3.0.0`, without a date and without the groups New, Changed and Fixed. There is no "Unreleased" section. It is not in the npm package.

## 4. What v3.1 has closed since `3.0.0`

- **Story 004, Superstory:** methodology `3.1.0`, two new commands, and `rdd validate` reads Superstories. A project gets the new methodology only through `rdd update`, so this is something a user does after updating.
- **The status `Paused`** (`d6d88df`), a correction of the unpublished `3.1.0`; users never saw the earlier form.
- **Story 005, Superstory in Studio,** is in Implement. It counts if it closes before this Story's entries are written. It ships in the same Toolkit release as Story 004.
- Stories 001 to 003 were copied from v3.0 and are not closed.

## 5. Rules that bear on this Story

- PM-1 applies to the pages that declare the changed files as sources; the impact check decides at the end of specification.
- `PRODUCT_METHODOLOGY.md` is maintained with `/rdd-reconcile-methodology`. Adding PM-3 needs the Product Owner's approval of its text.
- `/rdd-release-version` belongs to the distributed methodology and stays unchanged; PM-3 states that it does not touch the changelog.

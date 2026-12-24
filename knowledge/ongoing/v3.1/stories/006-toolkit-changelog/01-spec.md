# 006-toolkit-changelog — Specification

Status of this document: **Approved** by the Product Owner on 2026-12-23, with two changes that this text incorporates (FR-018 and the Superstories entry in section 13). Decisions and the choices made without a question: section 12. Evidence: [research-notes.md](./research-notes.md).

## 1. Overview

`CHANGELOG.md` tells a user what changed in each version of the Toolkit. This Story adds a rule that keeps it current, a check that stops a publication without it, and its way to the website.

## 2. Problem Statement

- The file exists with one section, `3.0.0`. Nothing requires an entry when work is finished, so v3.1 already lacks one.
- A package or a presentation release can be built although the changelog says nothing about its version.
- The website receives the public Documentation in presentation releases, which do not contain the changelog.
- One command builds every package, so a private trial build can be published by mistake ([notes, section 1](./research-notes.md#1-one-command-builds-every-package)).

## 3. Goals

1. A user can read, in plain words, what changed in each version and what to do after updating.
2. Finished work cannot reach a publication without its entry.
3. The text is written in one place.

## 4. Scope & Out of Scope

**In scope:** the form of `CHANGELOG.md`; PM-3; the test build and the publication build; the check and the printed section; the changelog in presentation releases; the missing entries of v3.1.

**Out of scope**

- The History page of the landing site, a separate repository.
- Any change to the distributed methodology, its Skills included.
- A recorded approval or fingerprint of the changelog text (Product Owner, question 3).
- `CHANGELOG.md` inside the npm package, GitHub Releases, and new links to the changelog in the README or the public Documentation.
- Publishing a package, producing a presentation release and raising the Toolkit version. Each stays a separate act of the Product Owner.

## 5. User Stories

- As a user, I read what is new, changed and fixed in a version, and first of all what I must do after updating.
- As the Product Owner, I read the complete section of a version at the end of the build, before I publish anything.
- As the Product Owner, I am stopped when an entry or a section is missing, and told in plain words what to do.
- As a developer, I build and install a test package at any time, whatever the changelog says.

## 6. Functional Requirements

### The changelog

- **FR-001** `CHANGELOG.md` in the repository root is the only place where its text is written. Any other copy is made by a tool.
- **FR-002** The file has this form:

  ```markdown
  # Changelog

  <short introduction>

  ## Unreleased

  ## 3.1.0 (2026-12-30)

  ### After updating
  ### New
  ### Changed
  ### Fixed
  ```

  - Every `##` heading is `Unreleased` or a version with its publication date. `Unreleased` is always present, once, and comes first; versions follow, newest first.
  - The groups appear in this order, and only those that have entries. Each entry is a list item of one or two lines. A section may begin with one sentence before its groups.
- **FR-003** The section `3.0.0` gets its date, 2026-12-22, and its entries go under New. Its wording otherwise stays. The introduction is adapted to the new form.
- **FR-004** The entries for everything closed in v3.1 before this Story are added under `Unreleased`: Story 004, and Story 005 if it is closed by then. Approved text: section 13.

### The rule

- **FR-005** `PRODUCT_METHODOLOGY.md` gets PM-3 with the text of section 14.

### Test build and publication build

- **FR-006** The ordinary packing command makes a **test build**. It never checks the changelog. Its package carries the mark that makes npm refuse to publish it (`"private": true`).
- **FR-007** A test build installs from its file with npm, globally and as a dependency of another project, exactly as today. Its file name, content and behavior are unchanged apart from the mark. The steps in `CONTRIBUTING.md` and the Linux workflow keep working without a change.
- **FR-008** A **publication build** is made only on an explicit request to the same command. It passes the check of FR-010 first, and its package does not carry the mark.
- **FR-009** The packing command and the verification of a package file say which of the two builds the file is. The final checks before a publication run on the publication build itself, identified by its SHA-256, and that same file is published. The final consistency check refuses a test build. The packing documentation describes this order.

### The check

- **FR-010** A publication build and a non-local presentation release (`internal` and `public-presentation`) stop when, for the Toolkit version being built:
  1. `CHANGELOG.md` is missing or cannot be read;
  2. it has no section, or more than one, for that version;
  3. the section has no valid date or no entry;
  4. `Unreleased` is missing, appears twice or still holds any text;
  5. a `##` heading is neither `Unreleased` nor a version with a date.
- **FR-011** The check comes before anything is built. A stop leaves nothing behind and uses up no release identity. The changelog's problems are reported together, for a presentation release along with the problems its other checks find.
- **FR-012** Each message says in plain words what is missing and what to do, and names the version. For `Unreleased` it lists the entries that are left. Examples:
  - `CHANGELOG.md has no section for 3.1.0. Give the text under "Unreleased" the heading "## 3.1.0 (YYYY-MM-DD)" and have it approved.`
  - `CHANGELOG.md still has 1 entry under "Unreleased": "Studio no longer …". Move it into the section for 3.1.0, or remove it, and have the changed lines approved.`
- **FR-013** After success, the publication build and the production of a non-local presentation release print the complete section of the version, as written, as the last part of their output.
- **FR-014** Test builds and local presentation artifacts are never stopped by the state of the changelog.

### The way to the website

- **FR-015** Every presentation release produced from now on that holds the public Documentation carries `CHANGELOG.md` as a file of its own in the Documentation's archive, beside the pages and not among them. It equals the file in the repository root at the source revision, byte for byte.
- **FR-016** The changelog is no documentation page: it appears in no navigation, page list, URL or search data, and the Documentation validator neither reads nor counts it. The Documentation format stays at version 1.
- **FR-017** A non-local release cannot carry an earlier Documentation archive forward when that archive's changelog is missing or differs from the current one. The message says that a new archive is needed.
- **FR-018** Existing releases stay valid and unchanged. The fields of the manifest stay as they are. The contract of the releases (`presentation-releases/MANIFEST.md`) names the new file and says that a website leaves out the section `Unreleased` when it shows the changelog.

## 7. Business Rules

- **BR-1** The text is short, plain English from the user's point of view. It names no Story, Issue, test or internal detail.
- **BR-2** A correction of something that was never published gets no entry of its own; the existing `Unreleased` entry is corrected instead.
- **BR-3** The check judges the form of the changelog, never whether the text is true, complete or approved. That is the Product Owner's reading (FR-013).
- **BR-4** Links in the changelog are complete `https://` addresses, because the text is read on GitHub and on the website.

## 8. Non-Functional Requirements

- **NFR-1** The check needs no network and changes no file.
- **NFR-2** One implementation of the check serves both builds.
- **NFR-3** The release tooling stays development tooling: nothing of it enters the product, and neither tool changes Git.
- **NFR-4** The archive's existing privacy check also covers the changelog.

## 9. Acceptance Criteria

- **AC-001** (FR-001 to FR-003) `CHANGELOG.md` has the form of FR-002, `3.0.0` is dated and grouped, and no second editable copy exists.
- **AC-002** (FR-004) `Unreleased` holds entries for every Story closed in v3.1 before this Story, in the wording the Product Owner approved.
- **AC-003** (FR-005) `PRODUCT_METHODOLOGY.md` contains PM-3 as approved; PM-1, PM-2 and the distributed methodology are unchanged.
- **AC-004** (FR-006, FR-014) With an unfinished or missing changelog, the ordinary command builds a package that carries the mark, and a local presentation artifact is produced.
- **AC-005** (FR-007) A test build installs from its file globally and as a dependency of another project, and `rdd` runs in both cases.
- **AC-006** (FR-006) npm's own publication code refuses the test build, shown without contacting the registry.
- **AC-007** (FR-008) A publication build with a finished changelog succeeds, and its package differs from a test build of the same sources only by the mark.
- **AC-008** (FR-009) Packing and verification name the kind of the file; the consistency check refuses a test build.
- **AC-009** (FR-010, FR-012) Each of the five conditions stops both the publication build and a non-local production with its own message; a finished changelog passes both.
- **AC-010** (FR-011) After a stop there is no package, release directory, ledger line or staging area, and several problems appear in one report.
- **AC-011** (FR-013) The complete section is the last thing printed after a successful publication build and a successful production, and after no other command.
- **AC-012** (FR-015) A produced release and a local artifact hold the changelog, byte-identical to the source.
- **AC-013** (FR-016) With and without the changelog in the archive, the Documentation's validation result, navigation and derived pages are equal.
- **AC-014** (FR-017) Carrying forward an archive without the current changelog is refused with the reason.
- **AC-015** (FR-018) All existing releases still pass the consistency check unchanged, and the contract names the file and says that a website leaves out `Unreleased`.
- **AC-016** (FR-015, FR-018) The website's current release checks, run read-only on an artifact with the changelog, accept it.

## 10. Edge Cases

- **Forgotten version number.** The Toolkit still calls itself `3.0.0`, which has a section. The filled `Unreleased` stops the build.
- **A fix after approval.** Its entry stands under `Unreleased` and stops the build until it is moved. The Product Owner is shown only the changed lines.
- **An empty group heading under `Unreleased`** counts as text left there.
- **The publication moves to another day.** The date is corrected before the final build. The check requires a real date, not today's.
- **The presentation release of this version already exists.** It is reused as today: nothing is built, checked or printed.
- **A sentence is wrong after publication.** It is corrected in `CHANGELOG.md` and is right on GitHub at once. The website keeps the earlier text until the presentation release of the next Toolkit version, because a produced release never changes.
- **A test build and a publication build in one folder.** They have the same file name. As today, the second is refused and nothing is overwritten.

## 11. Dependencies

- **Story 005** is being implemented in the same working copy and changes `packages/presentation`. This Story does not start Implement before the Product Owner says so. Whichever closes first, no entry is lost: FR-004 covers a Story 005 that is already closed, PM-3 one that closes later.
- **The landing repository** is only read, for AC-016. If its checks refuse the archive, the way to the website returns to the Product Owner.
- **Product Owner decision of 2026-12-22** that the package has no `private` field: it now holds for publication builds only (question 1). Fundamental is corrected at Reconcile.
- **PM-1.** The changed packing and its description in Fundamental are declared sources of public pages (`getting-started/installation`, `guides/updating`, `reference/platforms` and others). No user-visible statement is expected to change. The impact check at Plan and Reconcile decides, and affected pages are verified one by one. The check was not run now, because Story 005's unfinished changes would distort it.
- **PM-2** is unchanged. No presentation release is produced by this Story.

## 12. Decisions and Open Questions

**Decided by the Product Owner on 2026-12-23**

1. A normal build is a test build that npm refuses; a publication build is requested explicitly.
2. `Unreleased` must be empty for a publication build and a non-local presentation release. For a late entry only the changed lines are shown.
3. No approval record and no fingerprint. Both builds print the complete section at the end instead.

**Chosen without a question, approved by the Product Owner with the specification**

1. **The changelog travels inside the Documentation's archive.** A loose file in the release directory would, by our records of the website's checks, be refused until the website changes.
2. **Form:** headings such as `## 3.1.0 (2026-12-30)`, and "After updating" as the name of the first group.
3. **`Unreleased` must always be present,** so that a misspelled heading cannot hide entries.
4. **The date** is the day of publication and is not compared with today.
5. **Both builds keep today's file name,** so that existing instructions work.
6. **PM-3 also covers an authorized direct change** that a user can notice, as PM-1 does. The request named only Stories and fixes.
7. **`internal` presentation releases are checked too,** because the request says "non-local".
8. **The section `3.0.0` keeps its wording.**

**Open questions:** none.

## 13. Approved entries for v3.1

```markdown
## Unreleased

### After updating

- To use Superstories in an existing project, run `rdd update` there and confirm the changes it shows. Until then the project keeps its current rules.

### New

- Superstories: split a large goal into several Stories, work on them one at a time, and see what is done and what comes next. The new commands are `/rdd-superstory` and `/rdd-sync-superstory`.
- `rdd validate` also checks the records of a Superstory.
```

If Story 005 is closed by then, its entry is proposed to the Product Owner in the same way.

## 14. Approved text of PM-3

```markdown
## PM-3 Changelog

- **Scope.** `CHANGELOG.md` in the repository root, the only place where its text is written.
- **Activation.** Active on adoption. Work underway applies it from its next stage handoff or resumption.
- **Applies when** a Story is closed, a Bug Fix is finished, or an authorized direct change is completed.
- **Entry.** The agent adds one or two lines under "Unreleased", or records in one sentence why no entry is needed. A change that a user cannot notice needs none. A correction of something never published changes the existing entry instead.
  - Story: at Reconcile, recorded in `04-reconcile.md`.
  - Documented Fix: once the fix is verified, recorded in the fix workspace; `/rdd-reconcile-fix` confirms it in its report.
  - Direct Fix and direct change: within the change, recorded in its handoff.
- **Text.** Short, plain English from the user's point of view, under New, Changed and Fixed. What a user must do after updating comes first, under "After updating". No Story or Issue numbers, tests or internal details. Links are complete `https://` addresses.
- **Before a version is published.** The text under "Unreleased" gets the version number and the publication date as its heading, and "Unreleased" stays, empty. The Product Owner approves the whole text. When only a late entry is added, the Product Owner is shown the changed lines.
- **Builds.** A publication build and a non-local presentation release stop without a finished section for their version and print it at the end. Test builds and local artifacts are not checked.
- **Knowledge versions.** `/rdd-release-version` does not change the changelog.
```

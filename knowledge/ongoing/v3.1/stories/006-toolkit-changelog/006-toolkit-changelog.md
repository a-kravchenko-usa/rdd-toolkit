# 006-toolkit-changelog

- **Name:** Changelog of the Toolkit
- **Version:** v3.1

## Relevant tags

- `+product/distribution.md`
- `+technical/distribution.md`
- `+product/public-documentation.md`
- `+technical/public-documentation.md`
- `+testing/test-infrastructure.md`

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-23, with two changes applied) | [01-spec.md](./01-spec.md), [research-notes.md](./research-notes.md) |
| 2. Plan | Completed (approved by the Product Owner on 2026-12-23) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Skipped (Product Owner, 2026-12-23) | |
| 4. Tasks | Completed (approved by the Product Owner on 2026-12-23) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (2026-12-23; 4 of 4 parent slices; Q-083 fixed as a Direct Fix, Q-080 dispositioned) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (2026-12-23) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **2026-12-23, given by the Product Owner with the request:** `CHANGELOG.md` in the repository root is the only place where the text is written; short, plain English from the user's point of view, under New, Changed and Fixed, with what a user must do after updating first; the rule PM-3; the safeguard on the package for publication and on non-local presentation releases, with local and private test builds not blocked; the file travels in the presentation release of the public Documentation as a separate file, not as a documentation page; the missing entries of v3.1 are added. Out of scope: the History page of the landing site and any change to the distributed methodology.
- **2026-12-23, question 1, publication build and test build** (Product Owner): a normal build is a test build that npm refuses to publish. Only an explicitly requested publication build checks the changelog and leaves out the mark. Two conditions: a test build still installs from its file with npm, on the Product Owner's computer and in other projects, exactly as today; the final checks before a publication run on the publication build itself, the same file that is then published. Background: [notes, section 1](./research-notes.md#1-one-command-builds-every-package).
- **2026-12-23, question 2, entries left under "Unreleased"** (Product Owner): "Unreleased" must be empty, otherwise the publication build and the non-local presentation release stop. The message names the entries that are left and says what to do. When only a late entry is added, the Product Owner is shown just the changed lines for approval, not the whole section again.
- **2026-12-23, question 3, approval of the text** (Product Owner): only the rule, with no fingerprint and no approval record for the changelog. Instead, the publication build and the non-local presentation release print the complete section of the version at the end. The Story stays small.
- **2026-12-23, specification written** and presented. The choices made without a question are listed in its [section 12](./01-spec.md#12-decisions-and-open-questions); the texts of PM-3 and of the v3.1 entries are in sections 13 and 14. Open questions: none.
- **2026-12-23, specification approved by the Product Owner**, including the eight choices of section 12, the v3.1 entries and the text of PM-3, with two changes applied: a new wording of the Superstories entry (section 13), and the contract of the releases also says that a website leaves out the section "Unreleased" when it shows the changelog (FR-018, AC-015). Plan is not started; the Product Owner starts it.
- **2026-12-23, plan written** and presented. One shared check in `tools/distribution`, used by both builds; `pack --publication` for a publication build; no browser scenarios, because nothing has a user interface. To approve with it: the option name, the new introduction of `CHANGELOG.md`, and the consequence of FR-017 that every new non-local release builds a new Documentation archive. Sandbox is not recommended; the decision is the Product Owner's.
- **2026-12-23, plan approved by the Product Owner**, including the option name `--publication`, the new introduction of `CHANGELOG.md`, and a new Documentation archive for every version.
- **2026-12-23, Sandbox skipped** by the Product Owner's decision.
- **2026-12-23, condition for Implement** (Product Owner): implementation of this Story starts only after [Story 005](../005-superstory-in-studio/005-superstory-in-studio.md) is closed, that is, when its Reconcile is `Completed`.
- **2026-12-23, tasks written** and presented: four slices (the check and the text; the two builds; presentation releases; PM-3). Two details found while splitting are recorded [there](./03-tasks.md): a path that `tools/presentation` already loads must stay reachable, and one existing evidence scenario must use publication builds.
- **2026-12-23, tasks approved by the Product Owner:** the four slices, including the two details found while splitting.
- **2026-12-23, wording of Story 005's changelog entry approved in advance** (Product Owner), so that slice 1 does not stop for it. The two lines are in [03-tasks.md](./03-tasks.md). Condition: before they are added, they are checked against what Story 005 really delivered; stop and ask only if something in them is not true.

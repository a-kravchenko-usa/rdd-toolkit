# Public Documentation check, 2026-12-21: launch-state wording (PM-1)

Record of the check made when the Product Owner had the repository prepared "as if the ownership transfer and public launch had already taken place" (2026-12-21). It is standalone documentation maintenance, not a Story. It follows [`documentation-check-2026-12-21.md`](./documentation-check-2026-12-21.md), whose statements about installation and publication it supersedes; every other statement of that record stands.

## What changed

- **Publication restriction.** The restriction for an unpublished Toolkit ended by the instruction above. Installing RDD Toolkit from npm is stated as **Available**, with the one command `npm install --global rdd-toolkit`. The guard (`public-documentation/src/availability.ts`) now refuses every other installation command and any wording that calls the Toolkit unpublished.
- **Unchanged:** the definitions of the availability terms, every other capability's term, the restriction on migrating an existing project (**Experimental**, nothing to run), all page addresses and all section identifiers.
- **Repository link.** The link to the corporate repository was removed from `introduction`. A link to the public repository can be added once its address exists.

## Limits

- **The installation statements are not true yet.** The package is not on npm, the name `rdd-toolkit` is not reserved, and the command was not run against the registry. A presentation release with these pages must be produced only after the package is published.
- The test results stated on the pages come from development builds and packages. No released package has been verified.
- This was a reading check of the listed pages and of all 40 pages for wording about publication. No real agent was run and Studio was not opened.

## Declared source that changed

`knowledge/fundamental/product/distribution.md` changed in one statement: it names the copyright holder of the package's `LICENSE`. Eight pages declare it as a source. None of them states the copyright holder.

## Pages

### introduction

Edited: the sentence that the Toolkit has not been published and the repository link were removed; the MIT license was compared with `LICENSE`.

Verdict: accurate for the launch state, under the limits above.

### getting-started

Edited: the notice that the Toolkit is not installable was removed; the path starts at Installation. Compared with `distribution.md` and `project-adoption.md` for the situations table, which is unchanged.

Verdict: accurate for the launch state, under the limits above.

### getting-started/installation

Edited: the installation command, upgrading by the same command, and the publication section. Package name compared with `tools/distribution/contract/descriptor.json`; that installing or replacing the package touches no project, runs no script and declares no dependency, with `distribution.md`. Requirements unchanged.

Verdict: accurate for the launch state, under the limits above.

### getting-started/new-project

Edited: the clause that installation is not available. The rest of the page does not rest on the changed statements.

Verdict: accurate for the launch state, under the limits above.

### getting-started/first-story

Edited: the clause that installation is not available.

Verdict: accurate for the launch state, under the limits above.

### guides/updating

Edited: the sentence that the Toolkit is unpublished now states that no real agent has been tested with the final text of methodology 3.0.0, as `reference/platforms` does.

Verdict: accurate for the launch state, under the limits above.

### reference/platforms

Edited: the opening, the installation row, the row under Not available, the publication bullet of Renaming a version and the sentence under Methodology version. Every platform, Node.js, agent and Studio statement is unchanged and was compared with `distribution.md` and `tools/distribution/contract/PLATFORMS.md`.

Verdict: accurate for the launch state, under the limits above.

### reference/glossary

Edited: two entries that said the Toolkit has not been published.

Verdict: accurate for the launch state, under the limits above.

### studio

Not edited. Read for statements about the package or its contents: none rests on the changed statements.

Verdict: accurate.

### studio/terminals

Not edited. Read for statements about the package or its contents: none rests on the changed statements.

Verdict: accurate.

### reference/project-structure

Not edited. Read for statements about the package or its contents: none rests on the changed statements.

Verdict: accurate.

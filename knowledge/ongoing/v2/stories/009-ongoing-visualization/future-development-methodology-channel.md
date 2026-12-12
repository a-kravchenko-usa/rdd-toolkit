# Future Story: Development Methodology Channel (recorded for registration)

Recorded 2026-12-11 during Story `v2/009`'s Plan, by the Product Owner's instruction. **This is not a Story and not part of Story 009's scope.** It preserves a Product Owner requirement and a proposed architectural direction so that a future `/rdd-register-story` and `/rdd-specify` can start from them. Nothing here is registered, approved as a specification or implemented.

- **Status:** not registered. **Priority (Product Owner, 2026-12-11):** a separate Story, to come **immediately after Story `v2/009`**.
- **Working title:** Development Methodology Channel.
- **Evidence and analysis:** [02-plan.md §2.4](./02-plan.md#24-fr-029-and-the-real-project-development-workflow-pd-3-revised-2026-12-11) (read-only investigation of the CLI, the methodology package, `rdd update`, `rdd adopt`, the record reader and ClutchBook, 2026-12-11). The facts there were true on that date and must be re-verified when the Story is specified.

## The Product Owner's requirement (2026-12-11)

A practical, repeatable development workflow on a **real** RDD project, such as ClutchBook, not merely a synthetic fixture:

1. Run the locally developed RDD Toolkit and Studio against the project.
2. Use Studio and the development methodology during actual project work.
3. Identify shortcomings in either Studio or the methodology.
4. Modify the Toolkit or the methodology in the development repository.
5. Apply the updated development implementation and methodology to the project.
6. Continue working and repeat this cycle until ready for an official release.

Constraints stated by the Product Owner:

- No freezing of the methodology, no npm package publication and no registration of a new official methodology version after each iteration.
- Prefer reuse of the existing CLI, local builds, methodology resources, manifest and update mechanisms, and the smallest necessary changes.
- Preserve explicit opt-in, methodology-version isolation, project knowledge integrity and the integrity of released versions.
- A synthetic fixture alone does not satisfy this requirement.

## What exists and what is missing (as found on 2026-12-11)

| Step | Status on 2026-12-11 | Owner |
|---|---|---|
| Run the local build against a project (`npm run build`; `node <repository>/apps/cli/bin/rdd.js --cwd <project> <command>`) | supported for an **initialized** project | — |
| Rebuild and reapply Toolkit changes | supported (rebuild, restart Studio) | — |
| ClutchBook becomes a Toolkit project | **not supported today**: no `.rdd/manifest.json`, and its methodology files match neither the bundled `2.1.0` nor the development copy, so `rdd studio`, `rdd init` and `rdd adopt` refuse it | Story `v2/001` (preparation procedure and `/rdd-migrate`) and the ClutchBook integration |
| Apply development methodology to a real project, repeatedly | **missing**: `rdd update` applies only the bundled, ledgered version and nothing at an equal version; copying by hand leaves the manifest's records wrong and turns the later official update into conflicts | this future Story |
| Record states in Studio on that project | **missing**: Core selects a contract set only by the declared official version | this future Story |
| Return to the official line at release | **missing** | this future Story |

**A rejected shortcut:** declaring the unfrozen `2.2.0` by hand in a real project's manifest borrows an official version's number before it exists. When the real `2.2.0` is frozen, `rdd update` would answer "Already up to date" and never apply it, and `rdd validate` would compare against the wrong resource set.

## Proposed architectural direction (for the specification to confirm or change)

- **A development bundle:** an explicit `tools/methodology` command builds it from the repository's development copy (the governing documents and Skills byte for byte, the `AGENTS.md` template built as at the acceptance of `2.0.0` and `2.1.0`). It has its own content identity and a **target version** (for example `2.2.0`). It is **never** written to the version ledger, the distributed copy or the npm package (a distribution exclusion and a guard).
- **An explicit opt-in on the project:** for example `rdd update --development`, accepted only by a Toolkit that has a development bundle. It applies the bundle through `rdd update`'s existing plan, admission, confirmation and conflict rules. The project manifest records a **development marker** naming the target version and the bundle identity, while the declared official version stays the last one actually installed, so development state can never be taken for an official version. Repeating the command after each iteration applies the changed bundle, because its identity changes even when the target version does not.
- **Isolation kept:** Core selects the target version's contract set **only** for a manifest carrying the marker; every other manifest is read exactly as before. Released Toolkits, which do not know the marker, refuse such a manifest rather than misread it (fail closed).
- **Return to the official line:** once the target is frozen and bundled, the ordinary `rdd update` treats a marked project as earlier than the target, replaces the files still equal to their development records, applies the existing rules to customized files, and removes the marker.
- **Likely affected areas:** the project-manifest schema, Core's update, validation and record selection, the CLI's `update` command, `tools/methodology`, the distribution exclusions and guards. **Studio:** at most where the `development` marking of Story `v2/009`'s `records` message comes from (Core's marker instead of the version comparison).
- **Dependencies:** none on Story `v2/009`. Using it on ClutchBook needs ClutchBook's onboarding (Story `v2/001` and the ClutchBook integration). It must stay compatible with freezing `2.2.0` in Story `v2/006` slice 5.

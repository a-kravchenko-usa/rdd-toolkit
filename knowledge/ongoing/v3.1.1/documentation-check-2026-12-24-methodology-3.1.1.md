# Public Documentation check, 2026-12-24 (PM-1, methodology 3.1.1)

`verify-page <page> --record <this file>#<anchor>` cites the section of each page.

## Method

- **What changed.** The sources declared by all 41 pages changed with methodology `3.1.1` and with the fixes of 2026-12-24. The recorded digests were those of commit `af9a187`, so its difference to `133c97d` is the complete list of source changes: the RDD Core (empty folders, deferred Issues, Story 000), nine Skills, the preparation procedure, seven Fundamental documents, the package statement, the methodology manifest and `WorldLayout.tsx`.
- **How the pages were checked.** For each page, every passage on a version number, a release, a rename, a registration, migration, adoption, customized documents, deferral, empty folders, separate sessions, archiving, routes, locks, the README scroll, the kite or the breadcrumbs was read and compared with its changed sources. Quoted outputs of `rdd init`, `rdd adopt` and `rdd update` were compared with real runs in empty test folders.
- **Terms.** No availability term, publication restriction or page or section identifier was changed. One section was added: `guides/updating#methodology-3-1-1`.
- **Limits.** One agent, not an independent reviewer. Passages on none of these subjects were not read again.

## introduction

Changed: `distributed-methodology.md`, `manifest.json`, RDD Core. Updated in `133c97d`: the described version is 3.1.1. The other passages name no changed rule.

## introduction/why-rdd

Changed: RDD Core. No passage names a version, a release, Story 000, an empty folder or a deferred Issue. Accurate; not edited.

## introduction/principles

Changed: RDD Core. "Unfinished work stays in Ongoing knowledge" agrees with the Core, also for an unfinished Story 000. Accurate; not edited.

## getting-started

Changed: `distributed-methodology.md`, `distribution.md`, `project-initialization.md`, RDD Core. The rows on adoption (at least one identical governing document) and migration agree with the procedure's route table. Accurate; not edited.

## getting-started/installation

Changed: `distribution.md`, `methodology-updates.md`, `project-initialization.md`, `studio.md`, `PLATFORMS.md`. Updated in `133c97d`: methodology 3.1.1. 16 commands counted in a real initialization. Package name, registry and installing tool agree with `distribution.md`.

## getting-started/new-project

Changed: `distribution.md`, `project-initialization.md`, `project-validation.md`, `manifest.json`, RDD Core. Updated in `133c97d`: the version in the output, and that an empty `.gitkeep` is not content. A real `rdd init --agent claude-code` in an empty folder printed the quoted last line (51 created) and left both `.gitkeep` files.

## getting-started/first-story

Changed: RDD Core, rdd-reconcile (Skill), rdd-register-story (Skill), rdd-specify (Skill). Its steps for Specify and Reconcile do not depend on the changed sentences of the Skills (`.gitkeep` only). Accurate; not edited.

## getting-started/existing-project

Changed: `preparing-an-existing-project.md`, `distributed-methodology.md`, `project-initialization.md`, RDD Core. Updated in `133c97d`: the version, that a customized governing document stays the user's own, and that Story 000 stays in its version. A real `rdd adopt` with one identical and one customized governing document reported them so and did not refuse.

## getting-started/migration

Changed: `preparing-an-existing-project.md`, `project-initialization.md`, RDD Core, rdd-migrate (Skill). Updated in `133c97d`: the route of a project with one identical governing document, with the warning, and continuing in a released version. Compared with the procedure, sections 1 to 3, and `rdd-migrate`, §7.2, §7.3.6 and §7.9.

## concepts/knowledge

Changed: RDD Core, rdd-specify (Skill). What Fundamental and Ongoing hold, and what a migration admits, is unchanged. Accurate; not edited.

## concepts/governing-documents

Changed: `distributed-methodology.md`, `methodology-updates.md`, `project-initialization.md`, `project-validation.md`, `studio.md`, `manifest.json`, RDD Core. 16 commands, the shorter Core since 3.1.0 and the rule on customized templates are unchanged. Accurate; not edited.

## concepts/roles

Changed: `studio.md`, RDD Core, rdd-migrate (Skill), rdd-reconcile-fix (Skill), rdd-reconcile (Skill), rdd-register-version (Skill), rdd-release-version (Skill). Deferring an Issue, naming a renamed version, closing a migration and taking one over stay the Product Owner's decisions. Accurate; not edited.

## concepts/versions

Changed: `project-initialization.md`, RDD Core. Updated in `133c97d`: Story 000 always stays in its version. The table of what a release does to other Stories agrees with `rdd-release-version`, section 2.

## concepts/issues-and-blockers

Changed: RDD Core. Updated in `133c97d`: how a deferred Issue is carried. Statuses and authority agree with the Core; no status was added.

## story-lifecycle

Changed: `studio.md`, RDD Core, rdd-register-story (Skill), rdd-specify (Skill). Registration, identity and the Sandbox location are unchanged; `.gitkeep` is not a subject of the page. Accurate; not edited.

## story-lifecycle/specify

Changed: RDD Core, rdd-reconcile (Skill), rdd-register-story (Skill), rdd-specify (Skill). How a new Story is registered is described without the folder's `.gitkeep`; nothing contradicts the new sentence of `rdd-specify`. Accurate; not edited.

## story-lifecycle/plan

Changed: RDD Core. Only the Core changed, in passages this page does not use. Accurate; not edited.

## story-lifecycle/sandbox

Changed: RDD Core. Only the Core changed, in passages this page does not use; the page states no route format. Accurate; not edited.

## story-lifecycle/tasks

Changed: RDD Core. Only the Core changed, in passages this page does not use. Accurate; not edited.

## story-lifecycle/implement

Changed: RDD Core, rdd-register-story (Skill). Only the Core and `rdd-register-story` changed, in passages this page does not use. Accurate; not edited.

## story-lifecycle/reconcile

Changed: RDD Core, rdd-reconcile (Skill). The Deferred outcome of a requirement is not the deferral of an Issue; its example row stays right. The changed sentence of `rdd-reconcile` is on `.gitkeep` only. Accurate; not edited.

## guides/ai-agents

Changed: `project-validation.md`, `studio.md`, RDD Core, rdd-register-story (Skill), rdd-release-version (Skill), rdd-specify (Skill). Missing commands, reading a command again and dropped images are unchanged. Accurate; not edited.

## guides/review-and-approve

Changed: RDD Core, rdd-specify (Skill). Approvals and Reconcile's reserved decisions are unchanged. Accurate; not edited.

## guides/fix-a-bug

Changed: RDD Core, rdd-reconcile-fix (Skill). Workspace removal, `fixes/` and the limits of an agent's authority agree with the Core and `rdd-reconcile-fix`. Accurate; not edited.

## guides/testing

Changed: `methodology-updates.md`, `project-initialization.md`, RDD Core, rdd-release-version (Skill). The testing document is unchanged; the version commands still run no tests. Accurate; not edited.

## guides/parallel-work

Changed: `methodology-updates.md`, `project-initialization.md`, `studio.md`, RDD Core, rdd-register-story (Skill), rdd-register-version (Skill), rdd-release-version (Skill), rdd-specify (Skill), rdd-superstory (Skill). Updated in `133c97d`: archiving finished sessions, its conditions, and that it was not tried; Superstories need 3.1.0 or later. Compared with `rdd-superstory`, section 2, step 6.

## guides/versions

Changed: `project-initialization.md`, `project-validation.md`, RDD Core, rdd-register-version (Skill), rdd-release-version (Skill). Updated in `133c97d`: Story 000 at a release, and Sandbox routes at a rename. Registration, copy or leave, and the inheritance tables agree with the Skills and the Core.

## guides/product-methodology

Changed: `methodology-updates.md`, `project-validation.md`, RDD Core. Its deferred obligations are not deferred Issues; the rule on them is unchanged. Accurate; not edited.

## guides/updating

Changed: `distribution.md`, `methodology-updates.md`, `project-validation.md`, `studio.md`. Updated in `133c97d`: versions, what was verified and a section on what 3.1.1 changes. The counts (15 replaced, 3 created, 3 current for a 2.1.0 project) are those of `update-scenarios.test.ts`. The plan identifier in the example is illustrative and was not produced again.

## studio

Changed: `distribution.md`, `studio.md`, `visual-world.md`, `PLATFORMS.md`. Only the contract sets in `studio.md`, the package statement's sentence on the methodology and the opening view changed; the page states none of them. Accurate; not edited.

## studio/visual-world

Changed: `studio.md`, `visual-world.md`, RDD Core. **Corrected in this check:** an empty `.gitkeep` is left by `rdd init` and by the agent commands, not by `rdd init` alone. The page does not describe what is in the middle of the opening view, so the changes of `Q-040`, `Q-081` and `Q-089` contradict nothing.

## studio/knowledge

Changed: `studio.md`, `visual-world.md`. The scroll's place before the fruit tree, when it is shown, and the read-only released versions are unchanged. Accurate; not edited.

## studio/terminals

Changed: `distribution.md`, `studio.md`, `visual-world.md`, RDD Core. Updated in `133c97d`: the Superstory controls need 3.1.0 or later. The rename control, the release letter and Working Tree Review are unchanged.

## reference/cli

Changed: `methodology-updates.md`, `project-initialization.md`, `project-validation.md`, `studio.md`, `manifest.json`. Updated in `133c97d`: the version in an output, which a real second `rdd init` printed word for word. Options, states and exit codes are unchanged.

## reference/skills

Changed: `distributed-methodology.md`, `project-initialization.md`, `studio.md`, `manifest.json`, RDD Core, rdd-migrate (Skill), rdd-reconcile-fix (Skill), rdd-reconcile (Skill), rdd-register-story (Skill), rdd-register-version (Skill), rdd-release-version (Skill), rdd-specify (Skill). Updated in `133c97d`: the version, Story 000 at a release, resuming a migration in a released version, routes at a rename and the `.gitkeep` of a new `stories/`. Each entry of a changed Skill was compared with it.

## reference/agent-integrations

Changed: `methodology-updates.md`, `project-initialization.md`, `project-validation.md`, `studio.md`, `manifest.json`. Updated in `133c97d`: no real Codex has run with 3.1.0 or 3.1.1. The 16 commands and the rules of `init` and `adopt` are unchanged.

## reference/project-structure

Changed: `distributed-methodology.md`, `distribution.md`, `methodology-updates.md`, `project-initialization.md`, `project-validation.md`, `studio.md`, `visual-world.md`, `manifest.json`, RDD Core, rdd-register-version (Skill). Updated in `133c97d`: the version in the manifest example and Story 000. **Corrected in this check:** the agent commands also leave and remove `.gitkeep`.

## reference/records

Changed: `project-validation.md`, `studio.md`, RDD Core, rdd-register-story (Skill), rdd-register-version (Skill). Updated in `133c97d`: the list of versions with record formats. The formats themselves are unchanged: the contract set of 3.1.1 equals that of 3.1.0.

## reference/platforms

Changed: `distributed-methodology.md`, `distribution.md`, `methodology-updates.md`, `project-initialization.md`, `project-validation.md`, `studio.md`, `visual-world.md`, `PLATFORMS.md`. Updated in `133c97d`: the version, that no recorded test with a real agent used the changes of 3.1.1, and that archiving was not tried. It agrees with the package statement. No availability term or restriction was changed.

## reference/troubleshooting

Changed: `WorldLayout.tsx`, `methodology-updates.md`, `project-initialization.md`, `project-validation.md`, `studio.md`. Updated in `133c97d`: the version in three outputs, which real runs printed word for word. `WorldLayout.tsx` changed in layout and focus only; the page describes neither.

## reference/glossary

Changed: `project-initialization.md`, `visual-world.md`. Updated in `133c97d`: the bundled version and the example of a methodology version. The entries on Story 000, adoption, deferral and versions stay right.

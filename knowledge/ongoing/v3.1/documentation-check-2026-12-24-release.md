# Public Documentation check, 2026-12-24 (PM-1, release 3.1.0)

`verify-page <page> --record <this file>#<anchor>` cites the section of each page.

## Method

- **What changed.** The pages now describe Toolkit 3.1.0 with methodology 3.1.0 as the current version, as they will be read after its publication. They reach readers only with a presentation release, which follows the publication on npm.
- **Terms.** Superstories: Available with limitations; the theme switch: Available. Decided by the Product Owner on 2026-12-24 ([record](./release-3.1.0.md#decisions)). No page and no published section identifier was removed or renamed.
- **How the pages were checked.** Each page was searched for version numbers, numbers of commands, availability terms, evidence, Codex, publication and outputs of the command line; every match was compared with the changed sources, the code or a real run. Edited passages were read in full.
- **Limits.** One agent, not an independent reviewer. Passages without a match were not read again.

## introduction

Changed: `distributed-methodology.md`, `agent-integrations.md`. Edited: the described methodology version is 3.1.0.

## introduction/why-rdd

Changed: `agent-integrations.md`. Reasons and limits of RDD; nothing in it depends on the version or the evidence statements. Accurate; not edited.

## getting-started

Changed: `distributed-methodology.md`, `agent-integrations.md`, `distribution.md`, `project-initialization.md`. Steps with links and the terms of adoption and migration. Accurate; not edited.

## getting-started/installation

Changed: `agent-integrations.md`, `distribution.md`, `project-initialization.md`, `PLATFORMS.md`. Edited: methodology 3.1.0 with 16 agent commands (counted in the bundle). The package name, the command, the licence and npm as the only verified installer agree with `distribution.md` and the statement.

## getting-started/new-project

Changed: `agent-integrations.md`, `distribution.md`, `project-initialization.md`. Edited: the output of a real `rdd init --agent claude-code` in an empty folder (51 created) and 16 commands.

## getting-started/existing-project

Changed: `distributed-methodology.md`, `agent-integrations.md`, `project-initialization.md`. Edited: the bundled version. Adoption rules and Codex limits unchanged and accurate.

## getting-started/migration

Changed: `project-initialization.md`. The registration of a first version and the preparation are unchanged. Accurate; not edited.

## concepts/governing-documents

Changed: `distributed-methodology.md`, `project-initialization.md`. Edited: 16 commands; the shorter Core is now the described state.

## concepts/roles

Changed: `agent-integrations.md`. Who decides what. The changed sentence on evidence is not used here. Accurate; not edited.

## concepts/versions

Changed: `project-initialization.md`. Edited: link repairs at a release (`rdd-release-version`, boundaries) and the handling of a Superstory are now the described state.

## guides/ai-agents

Changed: `agent-integrations.md`. Edited: reading a command again after a shortened context is the described state; one session on the final text did so.

## guides/testing

Changed: `project-initialization.md`. Edited: the rule on computer load is the described state; compared with `TEST_METHODOLOGY.md`, section 5.

## guides/parallel-work

Changed: `project-initialization.md`. Edited: shared folder for documents, dependencies between parts, the term of Superstories, and what the trial of separate sessions showed ([record](./release-3.1.0.md#agent-sessions-on-the-final-text)).

## guides/versions

Changed: `project-initialization.md`. Edited: link repairs at a release and the decision for a Superstory are the described state.

## guides/updating

Changed: `distribution.md`. Edited: the outputs come from a real update of the captured 2.1.0 project (15 replaced, 3 created, 3 current; `rdd validate` then without findings); the table for a customized `AGENTS.md` has a row for section 3, compared with the template of 3.0.0; what 3.1.0 changes is the described state.

## studio

Changed: `agent-integrations.md`, `distribution.md`, `PLATFORMS.md`. Edited: `.rdd/local.json` is no longer read or written (no use in the code of Studio, the command line or Core; 3.0.0 had one); the theme file is the described state and agrees with `apps/studio/src/server/theme/file.ts`.

## studio/terminals

Changed: `agent-integrations.md`, `distribution.md`. Edited: Studio sends twelve commands (counted in the code: the ten former ones and the two of a Superstory); the Superstory actions carry their term.

## reference/cli

Changed: `agent-integrations.md`, `project-initialization.md`. Edited: outputs of real runs (51 to create; version 3.1.0), 16 commands, the theme choice.

## reference/skills

Changed: `distributed-methodology.md`, `agent-integrations.md`, `project-initialization.md`. Edited: 16 commands, the accepted stages of `/rdd-specify --story` and the one Sandbox variant (both compared with the Skills), the terms of the Superstory commands.

## reference/agent-integrations

Changed: `agent-integrations.md`, `project-initialization.md`. Edited: 16 commands. "No real Codex has run with the rules of methodology 3.1.0" agrees with the record.

## reference/project-structure

Changed: `distributed-methodology.md`, `agent-integrations.md`, `distribution.md`, `project-initialization.md`. Edited: 16 commands; the manifest is that of a real `rdd init` with 3.1.0; a Superstory folder is the described state.

## reference/platforms

Changed: `distributed-methodology.md`, `agent-integrations.md`, `distribution.md`, `project-initialization.md`, `PLATFORMS.md`. Edited: the terms decided on 2026-12-24, a section on Superstories, no capability In development (the section identifier `in-development` stays, because the published release has it), and what was and was not tried on the final text. Compared with the statement of the package and the record.

## reference/troubleshooting

Changed: `agent-integrations.md`, `project-initialization.md`. Edited: the version in three messages. The example of a later project version is kept. Accurate.

## reference/glossary

Changed: `agent-integrations.md`, `project-initialization.md`. Edited: 16 commands, the Core, Superstory with its term, the bundled version.

## Edited pages without a changed source

- **guides/fix-a-bug:** Edited: the remark that Superstories are in development was removed.
- **reference/records:** Edited: the record of a Superstory exists since 3.1.0; 3.1.0 has a record contract set (`contracts.ts`).
- **story-lifecycle:** Edited: a Story can be a part of a Superstory.
- **story-lifecycle/reconcile:** Edited: the remark that Superstories are in development was removed.
- **story-lifecycle/sandbox:** Edited: one finished variant is enough; two or three when asked for or when the choice is open (`rdd-sandbox`, step 3); the state before approval.
- **story-lifecycle/specify:** Edited: a Story that is `Awaiting Approval` is accepted (`rdd-specify`), `--superstory`, reading inside affected modules.
- **studio/visual-world:** Edited: Superstories with their term; the theme switch is the described state.

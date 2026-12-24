# Documentation check, 2026-12-23: migration Available (slice 13, PM-1)

Record of the check of the public pages in slice 13. One agent, the builder; no real agent was run for it. The Product Owner's own run of `/rdd-migrate` is the acceptance of the Story ([log](./03-implementation-log.md)); no page describes a test of it.

## getting-started/migration

New page. Each statement was taken from these texts, none of which changed:

- **Prerequisites, invocation, decisions, resume, takeover and closure:** the bundled `rdd-migrate` Skill (§1, §2, §4, §5) and Core §7 (§7.2, §7.4, §7.6 to §7.8).
- **Preparation:** `docs/preparing-an-existing-project.md` (routing table, sections 3 to 6, reversal), which the package ships at that path.
- **Initialization and adoption:** Fundamental `product/project-initialization.md` and `product/project-adoption.md`.
- **Advice:** commit or copy first, and name the files that hold secrets (Product Owner, 2026-12-23).
- **Approved by the Product Owner on 2026-12-23 with four edits, applied:** an overview of five steps; one sentence that sends the agent to the procedure through `npm root -g`; that a larger project takes several sessions; and the wording on written rules and checking the changes before committing. No source changed.

## After the commit of the sources: the three pages that declare the platform statement

At `d1c0def`, each of these declares `tools/distribution/contract/PLATFORMS.md`, whose one change is the migration sentence: "`/rdd-migrate` is Experimental: its testing with real agents is not complete" became "`/rdd-migrate` is Available". Their other declared sources are unchanged.

## getting-started/installation

The page states nothing about migration. Its statements from the platform statement (requirements, platforms, package) read as before. No edit.

## studio

The page states nothing about migration. Its statements from the platform statement read as before. No edit.

## reference/platforms

The summary row, the section under `experimental` and the row under Not available say that migration is **Available**, as the statement now does, and keep the limits that the file rule is a written instruction and that `/rdd-migrate` was not tested with OpenAI Codex. One declared source, Fundamental `methodology/distributed-methodology.md`, still says that the migration's real-agent acceptance is unfinished. The Product Owner's decision of 2026-12-23 is newer; Fundamental is corrected at Reconcile, which checks this page again.

## After Reconcile (`d780fcb`)

The changed Fundamental sources differ only in the status of migration: it is Available and accepted by the Product Owner, and the sentences on unfinished acceptance are gone. Each page below was checked for statements on migration. None needed an edit.

## Reconcile introduction

The page does not speak of migration status. No edit.

## Reconcile getting-started

Its migration row says **Available**, as Fundamental now does. No edit.

## Reconcile getting-started/installation

The page does not speak of migration status. No edit.

## Reconcile getting-started/existing-project

It says migration is **Available**, keeps that its requirements are written instructions and that Codex is untested. No edit.

## Reconcile getting-started/migration

It gives the instructions for an **Available** migration and claims no test result. No edit.

## Reconcile concepts/governing-documents

The page does not speak of migration status. No edit.

## Reconcile guides/ai-agents

The page does not speak of migration status. No edit.

## Reconcile reference/cli

It only sends the reader from adoption to migration, without a status. No edit.

## Reconcile reference/skills

The `/rdd-migrate` entry states no unfinished acceptance. No edit.

## Reconcile reference/agent-integrations

The page does not speak of migration status. No edit.

## Reconcile reference/project-structure

It describes the Story 000 folders and links to the instructions, without a status. No edit.

## Reconcile reference/platforms

Migration is **Available** with its limits; the definition of **Experimental** still names unfinished acceptance in general, for no capability. No edit.

## Reconcile reference/troubleshooting

It only sends the reader to migration as a separate task. No edit.

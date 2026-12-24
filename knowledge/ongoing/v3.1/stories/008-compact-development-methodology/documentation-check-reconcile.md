# Public Documentation check at Reconcile, 2026-12-23 (PM-1)

`verify-page <page> --record <this file>#<anchor>` cites the section of each page. The impact check ran after Reconcile had updated Fundamental and named the 22 pages below. The first check, on the changed rules themselves, is [documentation-check.md](./documentation-check.md).

## Method

- **What changed in the sources.** Three documents. `methodology/distributed-methodology.md`: the new identity, the compact core, the three added rules, their evidence and limits. `product/methodology-updates.md`: the update from 3.0.0 to the present 3.1.0, and an own version of a command. `product/agent-integrations.md`: neither the core nor `rdd-migrate` names a path under `.claude/`; which sessions ran on which text.
- **How the pages were checked.** All 22 were searched for what these changes could contradict: version numbers, sessions and evidence, Codex, commands and their folders, projects without commands, own versions, what an update does, separate sessions, computer load. Every passage found was read and compared with the changed sources.
- **Result.** No page was edited. No availability term, restriction or section identifier changed.
- **Limits.** One agent, not an independent reviewer. The pages were not read in full again.

## introduction

Changed: `distributed-methodology.md`, `agent-integrations.md`. It introduces the methodology and the Toolkit in general and names methodology 3.0.0 as the version described, which is unchanged. Accurate; not edited.

## introduction/why-rdd

Changed: `agent-integrations.md`. It names the two supported agents and Codex as available with limitations. Unchanged. Accurate; not edited.

## getting-started

Changed: `distributed-methodology.md`, `agent-integrations.md`. A list of steps and conditions with links. It names no rule text and no agent evidence for 3.1.0. Accurate; not edited.

## getting-started/installation

Changed: `agent-integrations.md`, `methodology-updates.md`. It says that 3.0.0 is bundled, with 14 commands, and what `rdd agents` shows. This is the published Toolkit, which did not change. Accurate; not edited.

## getting-started/new-project

Changed: `agent-integrations.md`. The files that `rdd init` creates and its output. Unchanged. Accurate; not edited.

## getting-started/existing-project

Changed: `distributed-methodology.md`, `agent-integrations.md`. How adoption classifies files, and that `/rdd-migrate` was not tested with Codex. Both agree with the new text. Accurate; not edited.

## concepts/governing-documents

Changed: `distributed-methodology.md`, `methodology-updates.md`. Its paragraph on the shorter Core of 3.1.0 was compared with the new entry on the compact core. They agree. Accurate; not edited.

## concepts/roles

Changed: `agent-integrations.md`. Who decides what. No statement on integrations or evidence is affected. Accurate; not edited.

## guides/ai-agents

Changed: `agent-integrations.md`. Projects without commands, and reading a command again after a shortened context, agree with the new text. Accurate; not edited.

## guides/testing

Changed: `methodology-updates.md`. The rule *Computer load* and the testing levels. The new paragraphs on updates contradict nothing in it. Accurate; not edited.

## guides/parallel-work

Changed: `methodology-updates.md`. The shared folder for documents and the offer of separate sessions, stated as not tried with an agent, agree with the new text. Accurate; not edited.

## guides/product-methodology

Changed: `methodology-updates.md`. Obligations and their maintenance. An update still never overwrites a customized file. Accurate; not edited.

## guides/updating

Changed: `methodology-updates.md`. Its section on 3.1.0 was compared sentence by sentence with the new paragraphs: the own version of a command, projects without commands, the refusal of an edited file, the sessions ("In two of them the agent first missed a rule" is S4 and S6) and no Codex. They agree. What it says about 3.0.0 is unchanged. Accurate; not edited.

## studio

Changed: `agent-integrations.md`. Studio looks only for the presence of a command's file. Unchanged. Accurate; not edited.

## studio/terminals

Changed: `agent-integrations.md`. Which commands Studio sends, and the limits with Codex. Unchanged. Accurate; not edited.

## reference/cli

Changed: `agent-integrations.md`, `methodology-updates.md`. No command and no output of the Toolkit changed. Accurate; not edited.

## reference/skills

Changed: `distributed-methodology.md`, `agent-integrations.md`. The number of commands, where the rules are in 3.1.0, and the two decided differences it names (D-19, D-47) agree. Accurate; not edited.

## reference/agent-integrations

Changed: `agent-integrations.md`, `methodology-updates.md`. "No real Codex has run with the rules of methodology 3.1.0" and the way to add commands agree with the new text. Accurate; not edited.

## reference/project-structure

Changed: all three. The row on `DEVELOPMENT_METHODOLOGY.md` and the 14 commands of the published version agree. Accurate; not edited.

## reference/platforms

Changed: all three. The item on 3.1.0: six short sessions before the last small changes, not with Codex, in no released Toolkit. It agrees. No availability term changed. Accurate; not edited.

## reference/troubleshooting

Changed: `agent-integrations.md`, `methodology-updates.md`. Messages of `rdd init`, `rdd adopt`, `rdd validate` and `rdd update`. None changed. Accurate; not edited.

## reference/glossary

Changed: `agent-integrations.md`. The entries "RDD Core" and "Agent integration" agree with the new text. Accurate; not edited.

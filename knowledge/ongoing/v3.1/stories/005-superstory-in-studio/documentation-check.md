# Public Documentation check, 2026-12-23: Superstories in Studio (slice 6, PM-1)

Record of the check of the public pages in slice 6. `verify-page <page> --record <this file>#<anchor>` cites the sections of the four pages whose declared sources changed. Reconcile checks the pages again after it has changed Fundamental.

## Method

- **What changed in the sources.** Studio's letter, board and guidance (`PaperComposer.tsx`, `StoryBoard.tsx`, `composer.ts`, `guided.ts`) and its page layout (`WorldLayout.tsx`): what this Story adds, listed in the [implementation log](./03-implementation-log.md). Every other statement of these files keeps its text and its rule, which their unchanged tests hold.
- **How the pages were checked.** Each statement on the letter, the Story actions, the commands, the terminals' names, the release letter and what Studio shows was compared with the changed code and its tests. Every new statement was written from the code and tests of this Story.
- **Availability.** No term and no restriction changed. Everything new is marked **In development** and "in no released version yet"; statements about the published Studio stay as they were.
- **Reviewer and limits.** One agent, the builder, not an independent reviewer. No real agent was used for the new controls, and the pages say so.

## studio

Changed sources: the letter, the board and the guidance. The page says that Studio sends commands, starts the agent only when asked, approves nothing and offers no appearance setting. All of it still holds. The page was not edited.

## studio-knowledge

Changed sources: as above. The page is about documents, the README, search and read-only documents of released versions. The last also holds for a nested Story's documents (SC-005). The page was not edited.

## studio-terminals

Changed sources: as above. Edited: twelve commands in the development state beside the ten of the published Studio; the section [Superstory actions](../../../../../public-documentation/content/studio/terminals.md) (new identifier `superstories`); the release letter. Checked and unchanged: the ten controls, the steps of the letter, the guidance of the Story actions, New Story, New Version and Report a defect as published, continuing a conversation, and what Studio passes to the agent.

## reference-troubleshooting

Changed source: `WorldLayout.tsx`, which gains the Superstory's board and the parts of a New Story letter. The page's messages about terminals, commands and images do not come from the changed lines, and each still has its text. The page was not edited.

## Other pages

Their declared sources have not changed, so they need no new verification record now.

| Page | Result |
|---|---|
| `studio/visual-world` | New section `superstories`: the building and its flag, the parts list, the PAUSED banner, the neutral building, the count, and a table that is out of date |
| `guides/parallel-work` | "RDD Studio does not show them yet" was no longer true for the development state; corrected |
| `reference/platforms` | The same correction under In development, with how Studio's part was tested |
| `reference/skills`, `reference/glossary`, `story-lifecycle/specify` | One sentence each that points to Studio's part |

## Reconcile: the Fundamental changes of the Story

After Reconcile had updated Fundamental, `impact` named the 19 pages below. The changed sources are `product/studio.md` (the Superstories in the records message, when records are read, twelve commands, the section on Superstories, methodology `3.1.0` among the versions with a contract set) and `product/visual-world.md` (the section on Superstories, the same version). Each page was searched for what these changes could contradict: Superstories, the number and conditions of commands, recorded states and methodology versions, the letters, the terminals' names. **No page needed an edit**, and no term or restriction changed. Reviewer and limits as in [Method](#method).

## Reconcile: getting-started/installation

Changed: `product/studio.md`. It says that Studio is part of the package and what Studio needs (Node.js, an agent, Git). None of it changed. Accurate; not edited.

## Reconcile: concepts/governing-documents

Changed: `product/studio.md`. Its one statement on Studio, Discard Changes as the other way methodology files can change, is unaffected: Superstory commands go to the agent, and Studio writes nothing for them. Accurate; not edited.

## Reconcile: concepts/roles

Changed: `product/studio.md`. The Product Owner's decisions in its table do not name Studio's commands. Unaffected. Accurate; not edited.

## Reconcile: story-lifecycle

Changed: `product/studio.md`. Line 81 says that a part of a Superstory lies one level deeper and that Superstories are In development: agrees. Accurate; not edited.

## Reconcile: guides/ai-agents

Changed: `product/studio.md`. How Studio starts an agent and which arguments it can add did not change; the two new commands add none. Accurate; not edited.

## Reconcile: guides/parallel-work

Changed: `product/studio.md`. Line 101 says that Studio shows Superstories in the development state only: agrees. Accurate; not edited.

## Reconcile: guides/updating

Changed: `product/studio.md`. Its statement on Discard Changes is unaffected. Accurate; not edited.

## Reconcile: studio

Changed: `product/studio.md` and `product/visual-world.md`. The page speaks of the commands Studio can send without a number, and of records read as the declared methodology version defines them: both hold with Superstories. Accurate; not edited.

## Reconcile: studio/visual-world

Changed: `product/studio.md` and `product/visual-world.md`. The section on Superstories was compared with the new Fundamental section statement by statement: building, flag and its order, count, parts list and its limit of twelve, PAUSED banner, neutral building, two minutes. It agrees. Line 124 on versions without recorded states holds. Accurate; not edited.

## Reconcile: studio/knowledge

Changed: `product/studio.md` and `product/visual-world.md`. Read-only documents of released versions, saving and search did not change; a nested Story's documents follow the same rule. Accurate; not edited.

## Reconcile: studio/terminals

Changed: `product/studio.md` and `product/visual-world.md`. Ten commands in the published version and twelve in the development state, the Superstory actions, the choices of the letters, the check at Send, the names and the release letter: agrees with the new Fundamental section. Accurate; not edited.

## Reconcile: reference/cli

Changed: `product/studio.md`. `rdd studio`, its options and what it writes did not change. Accurate; not edited.

## Reconcile: reference/skills

Changed: `product/studio.md`. Lines 1, 30, 31 and 350 say that both commands are In development and that Studio can send them in the same state: agrees. Accurate; not edited.

## Reconcile: reference/agent-integrations

Changed: `product/studio.md`. The arguments Studio may add and the limits of real-agent testing are unchanged; no real agent was started from the new controls. Accurate; not edited.

## Reconcile: reference/project-structure

Changed: `product/studio.md` and `product/visual-world.md`. Line 158 describes a Superstory's folder and its status: agrees. Accurate; not edited.

## Reconcile: reference/records

Changed: `product/studio.md`. Line 10, that Studio shows the states the records give and invents none, and the Superstory record: agree. Accurate; not edited.

## Reconcile: reference/platforms

Changed: `product/studio.md` and `product/visual-world.md`. The rows and paragraphs on Superstories name Studio's part, its state and how it was tested: agree. The published Studio has none of it. Accurate; not edited.

## Reconcile: reference/troubleshooting

Changed: `product/studio.md`. Its messages do not come from the changed statements; a refused Superstory letter is described on the terminals page. Accurate; not edited.

## Reconcile: reference/glossary

Changed: `product/visual-world.md`. The entry Superstory says how Studio draws one in the development state: agrees. Accurate; not edited.

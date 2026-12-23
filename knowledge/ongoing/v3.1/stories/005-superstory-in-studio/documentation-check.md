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

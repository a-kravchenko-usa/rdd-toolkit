# Public Documentation check (PM-1, slice 14 and Reconcile)

Each heading names a page, so that `verify-page <page> --record <this file>#<anchor>` can cite it. Checked on 2026-12-31 against the working tree on `deeec6b`, whose changes of this Story were not committed then.

## Method

- **What was read.** The four Studio pages, *Platforms and limitations*, the Studio terms of the *Glossary* and the Studio entries of *Troubleshooting* in full. The other pages of the specification's list were searched for every mention of Studio, and each was compared with the changed code. In them, passages without a mention were not read again.
- **How the new statements were checked.** Against the code named for each page, against the browser tests of slices 2 to 12, and by a walk through a running Studio on a synthetic project in Chromium, which did what the pages say: the switch at 1,440 and 1,000 px, the rows, the menus of a version in development and of a released one, the pin, the second window, small terminals, the reason of a pale Run, a second command, the difference, and the parts below 960 px.
- **Terms.** The Workbench is **Available**, by the existing definition (specification, "Product obligations"). No term, definition, restriction, page or section identifier was changed or removed.
- **Development and release.** *RDD Studio* and *Platforms and limitations* say that the Workbench belongs to the development state after 3.1.1, and that the published 3.1.1 has the World only. **Both statements change when a version with the Workbench is published.**
- **Added with slice 13 (2026-12-31):** that the choice of view is remembered, and the file that holds it. "Serious Mode" appears on no page.
- **Conflict with Fundamental.** `studio.md` and `visual-world.md` do not know the Workbench yet; Reconcile updates them, and PM-1 then asks for this check again.
- **Limits.** One agent, not an independent reviewer. No step was tried in WebKit by hand; the tests of the slices ran in both engines.

### After the commit

`verify-page` takes only committed sources. The Story was committed as `258659b` on 2026-12-31. The statements of the nine pages were then compared once more with the sources at that commit, above all those that slice 13 and the correction of the latest release touch, and each page was verified by itself with its heading here. Until then the sources added to seven of them stood in `sources.json` with a digest of zeros, so that the impact check named the pages.

**Corrected in this second look:** three sentences, each named with its page below. No declared source was touched.

## studio

Changed: `PaperComposer.tsx`, `DocumentWorkspace.tsx`, `editor-config.ts`, `KiteSearch.tsx`, `SearchForm.tsx`, `ReviewWindow.tsx`, `Cloud.tsx`. They were divided so that both views use their parts; what the World says and does is the same. Added as sources: `mode.ts`, `place.ts`, `WorkbenchLayout.tsx`, `Chips.tsx`, `arrangement.ts`, `words.ts`.

**Written:** *Two views: World and Workbench* and *The Workbench*; the launcher's key. **Corrected:** Studio "does not show a file tree", "does not split terminals" and has no appearance setting but the theme. The versions in the top line are there only above 1,500 px (`workbench.css`), and the page says so; since the correction of 2026-12-31 the tree says at every width which release is the latest, and the page says that too. One picture is wanted, `VA-22`; none was made.

**With slice 13:** that the choice of view is remembered, what happens when it cannot be, and `mode.json` under *What Studio reads and writes*. Compared with `mode/service.ts`, `mode/file.ts` and `settings/word-file.ts`, which were added as sources, and with SC-005 in both engines. `PLATFORMS.md` changed: its statement `studio-documents` now names both files; the page says the same.

**At `258659b`:** "Nothing is closed, saved or sent by a change of view" was no longer exact, as the choice itself is sent and kept: it now speaks of the user's work. That only the launcher's window, menus and questions lie over the windows left out the small pad for moving: reworded. Accurate.

## studio/visual-world

No declared source changed. Added: `mode.ts`, `Chips.tsx`. The page describes the World alone, which has not changed but for the switch. **Written:** that it is one of two views, that the tree shows recorded states in the same sense, and the theme's three choices in the Workbench. Accurate.

**At `258659b`:** unchanged and accurate.

## studio/knowledge

Changed: as for `studio`. Added: `Knowledge.tsx`, `KnowledgeWindow.tsx`, `Documents.tsx`, `outline.ts`, `states.ts`, `versions.ts`. **Written:** *Knowledge as a tree* and *Documents side by side*; after the correction of 2026-12-31 the word "latest", a tie and dates that cannot be read, compared with `outline.ts`, `versions.ts` and the world's `shortcuts.ts`; the README and the search in the Workbench. Saving, conflicts, released versions, images, links and protected names are one code for both views and were compared with it: accurate.

**At `258659b`:** a tie was said of "versions with the same date"; it is the latest date that counts: corrected. Accurate.

## studio/terminals

Changed: as for `studio`. Added: `Terminals.tsx`, `whole.ts`, `Composer.tsx`, `Changes.tsx`, `Knowledge.tsx`, `actions.ts`. **Written:** *Terminals in the Workbench* and *Running a command from a row*; sessions, release, renaming and uncommitted changes in the Workbench. **Corrected:** that a refused terminal or paste shows no message holds for the World only; the Workbench says the reason for 8 seconds.

**At `258659b`:** where the commands stand and why they are pale, the small terminals, the composer and the changes were read again against `actions.ts`, `closedWords` in the World's `ongoing.ts`, `whole.ts` and `Changes.tsx`. Accurate.

## reference/platforms

Changed: `PLATFORMS.md`, the statement on what Studio remembers outside a project, which this page does not repeat. Added: `mode.ts`. **Written:** the row of the Workbench and what it was tested with.

**At `258659b`:** the Workbench is in the development state and not in the published 3.1.1; what it was tested with has not grown. Accurate.

## reference/troubleshooting

Changed: `WorldLayout.tsx`, `run.ts`, `server.ts`, `commands/studio.ts` (a sentence of the help that the page does not quote). The new reason in `run.ts`, "the page has no presentation token", falls under the entry *its page is missing from this installation (`<reason>`)*, as the same reason of the theme does. Added: `Terminals.tsx`, `Chips.tsx`, `Composer.tsx`. **Corrected:** where the reasons of a refused terminal, input or command are said in each view. Accurate otherwise.

**At `258659b`:** the launcher's key says "Needs attention" with its reason (`plateWords`), and the reasons of a refused terminal stand under **Open terminal**. Accurate.

## reference/glossary

No declared source changed. Added: `mode.ts`, `WorkbenchLayout.tsx`, `KnowledgeWindow.tsx`. **Written:** Knowledge window, Workbench, World; the composer beside the letter.

**At `258659b`:** accurate.

## reference/cli

Changed: `commands/studio.ts`. The help now names the choices of theme and of view. **Written:** the same in the row of `rdd studio` on what it writes. Accurate otherwise.

**At `258659b`:** accurate.

## getting-started/installation

Changed: `PLATFORMS.md`, the statement on what Studio remembers. The page says nothing of it. Accurate; not edited.

**At `258659b`:** accurate.

## Pages checked and not edited

Their declared sources are unchanged and their digests current, so none needs `verify-page`.

| Page | What it says of Studio |
|---|---|
| `concepts/governing-documents` | Discard Changes as the one exception, which both views have. Accurate |
| `concepts/roles` | Nothing |
| `story-lifecycle` | Nothing of a control; `story-lifecycle/specify` names New Story inside a Superstory, which both views have. Accurate |
| `guides/ai-agents` | Terminals, their states, images and what Studio passes: the same in both views. Accurate |
| `guides/parallel-work` | How the World draws a Superstory, by a link. Accurate |
| `guides/updating` | Discard Changes. Accurate |
| `reference/skills` | That Studio sends commands. Accurate |
| `reference/agent-integrations` | What Studio passes, states, images. Accurate |
| `reference/project-structure` | What Studio writes in the project: unchanged. Accurate |
| `reference/records` | That Studio shows recorded states. Accurate |

## At Reconcile

Read on 2027-01-01, after the Fundamental documents had been updated. Impact check: 22 pages, all of them for changes of `cli.md`, `distribution.md`, `studio.md` or `visual-world.md` in `knowledge/fundamental/product/`. No other declared source has changed since `ef539f1`.

**Method.** The differences of the four documents were compared with every mention of Studio, its views, its settings and the package in each page; the passages on the two views, the Workbench and what Studio writes were read in full. **No page had to be edited.** The new `product/workbench.md` is declared as a source of the five pages that describe the Workbench, with a digest of zeros until they are verified. `verify-page` takes only committed sources, so each page is verified with its heading below after the commit.

**After the commit `37f77ef`** (2027-01-01) the five pages that declare `workbench.md` were compared once more with its changed sentence, that a remembered view was tried once by hand in an installed package. None of them says anything of an installed package with the Workbench. *RDD Studio* says that every later start opens in the view chosen last, which the trial bears out. Accurate.

### At Reconcile: introduction

Changed source: `cli.md`. The page calls Studio "a local visual app for an RDD project" and says nothing of views or settings. Accurate.

### At Reconcile: getting-started

Changed source: `distribution.md` (how many files the package of the current state holds). The page names no number and nothing of Studio's page. Accurate.

### At Reconcile: getting-started/installation

Changed sources: `cli.md`, `distribution.md`, `studio.md`. What is needed, what is installed and the launcher are untouched by the second view; the page gives no count of files and does not speak of settings. Accurate.

### At Reconcile: getting-started/new-project

Changed sources: `cli.md`, `distribution.md`. The page does not mention Studio. Accurate.

### At Reconcile: concepts/governing-documents

Changed sources: `cli.md`, `studio.md`. Discard Changes as the one other way is the same in both views. Accurate.

### At Reconcile: concepts/roles

Changed source: `studio.md`. The page does not mention Studio. Accurate.

### At Reconcile: story-lifecycle

Changed source: `studio.md`. The page names no control of Studio. Accurate.

### At Reconcile: guides/ai-agents

Changed source: `studio.md`. Terminals, their states, images and what Studio passes are one code for both views. Accurate.

### At Reconcile: guides/parallel-work

Changed sources: `cli.md`, `studio.md`. The page sends the reader to the World for how a Superstory is drawn, by a link that names the Ongoing city. Accurate.

### At Reconcile: guides/updating

Changed sources: `distribution.md`, `studio.md`. Only Discard Changes is named. Accurate.

### At Reconcile: studio

Changed sources: `cli.md`, `distribution.md`, `studio.md`, `visual-world.md`. Added: `workbench.md`. *Two views*, *The Workbench*, *What Studio reads and writes* and the list of what Studio does not do were read in full beside the new Fundamental text: the switch, what it keeps and does not keep, the file, the arrangement, 1,500, 1,024 and 960 pixels and the pad say the same. Accurate.

### At Reconcile: studio/visual-world

Changed sources: `studio.md`, `visual-world.md`. The page describes the World alone and says so; the three theme choices of the Workbench agree. Accurate.

### At Reconcile: studio/knowledge

Changed sources: `studio.md`, `visual-world.md`. Added: `workbench.md`. *Knowledge as a tree* and *Documents side by side* were read in full beside it: order, rows, "latest", keys, the pin and the second window agree. Accurate.

### At Reconcile: studio/terminals

Changed sources: `distribution.md`, `studio.md`, `visual-world.md`. Added: `workbench.md`. *Terminals in the Workbench* and *Running a command from a row* were read in full beside it, with the sentences on messages that only the Workbench shows. Accurate. The Product Owner accepted those messages on 2027-01-01 ([04-reconcile.md](./04-reconcile.md#deviations), D-3).

### At Reconcile: reference/cli

Changed sources: `cli.md`, `studio.md`. The row of `rdd studio` names both choices and the folder. Accurate.

### At Reconcile: reference/skills

Changed source: `studio.md`. That Studio can send the commands holds in both views. Accurate.

### At Reconcile: reference/agent-integrations

Changed source: `studio.md`. What Studio passes, the states and images are unchanged. Accurate.

### At Reconcile: reference/project-structure

Changed sources: `cli.md`, `distribution.md`, `studio.md`, `visual-world.md`. What Studio writes in the project is unchanged; the two settings are outside it, which the page does not treat. Accurate.

### At Reconcile: reference/records

Changed source: `studio.md`. That Studio shows the recorded states and never an invented one holds in both views. Accurate.

### At Reconcile: reference/platforms

Changed sources: `cli.md`, `distribution.md`, `studio.md`, `visual-world.md`. Added: `workbench.md`. The Workbench's row and its line of what was tested agree with its verification state. The page does not speak of a remembered view in an installed package; it says that the Workbench is not in the published version. Accurate.

### At Reconcile: reference/troubleshooting

Changed sources: `cli.md`, `studio.md`. Where the reasons of a refused terminal, input or command are said in each view agrees with the new text. Accurate; the messages of the Workbench are accepted, as for *studio/terminals*.

### At Reconcile: reference/glossary

Changed source: `visual-world.md`. Added: `workbench.md`. Knowledge window, Letter, Workbench and World agree. Accurate.

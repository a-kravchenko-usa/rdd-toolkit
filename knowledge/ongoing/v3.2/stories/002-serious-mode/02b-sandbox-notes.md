# 002-serious-mode — Sandbox Notes

**Approved by the Product Owner on 2026-12-30, as shown:** «Конкретно я только визуал утверждаю, поэтому я утверждаю сэндбокс». The approval is of the look and arrangement. It covers no requirement and no part of the plan ([who approves what](./002-serious-mode.md#who-approves-what)).

## What the Product Owner has said

**Studio's own elements and palette** (2026-12-30, after a first round of three designs):

> «Так, извини, братан, но я не понял. Я, по-моему, четко объяснял. У нас есть сейчас уже студия. В студии есть цвета, цветовая палитра и на светлую, и на темную тему. И у нас есть окно просмотра MD-файла. Я заинтересован в том, чтобы вот этот Sirius Mod в своей цветовой палитре и визуально-компонентно был слеплен из тех же самых элементов, которые используются для построения окна просмотра MD-документов и терминала внутри облака. А можешь отдельно такой стиль запилить, чтобы я не хочу уже типа пренебрегать сделанной работой, просто отдельно такой же стиль можешь попросить запилить?»

This answers OQ-11: Studio's own palette, light and dark, not a neutral one.

**The look is liked, the arrangement changes** (2026-12-30, translated and condensed): "Visually this is a blast, I really like this Studio. Knowledge on the left is right, and I want it to go down to the floor. Ongoing must be on top and unfolded, Fundamental below it; Ongoing is the working part and is filled with versions. A Knowledge that has content while Ongoing is empty is impossible. The place for the terminals is brilliant, I like it a lot. The place at the top must be used entirely for viewing documents. What is now the Overview I want inside Ongoing. The Knowledge section with Ongoing and Fundamental together contains everything needed, all the progress. The separate little window below ('Ongoing', '+ New version') is not needed: New version, New Story and all of these must be inside Knowledge, inside Ongoing."

**One design only** (2026-12-30, translated): "I stress, we work only with variant D, the last one, made after Studio's own elements. All the other designs we discard altogether."

**Tried and discarded.** The first round held three designs, A Editor, B Story desk and C Two columns. The Product Owner discarded them on 2026-12-30 with the words above, because they brought a new flat look of their own instead of Studio's elements. They were removed from the case and were never committed. "D" below and in the plan's history is the one design that remains.

## The case

- **Folder:** `apps/sandbox/src/experiments/v3.2/002-serious-mode/`. **Route:** `#/v3.2/002-serious-mode`.
- **Start,** from the repository root: `npx turbo run build --filter=@rdd-toolkit/presentation`, then `npm run dev -w @rdd-toolkit/sandbox`, then open `http://127.0.0.1:5173/#/v3.2/002-serious-mode`. The build matters: the Sandbox draws from the built presentation package, and an old build shows every state as not known.
- **The black bar at the top is the Sandbox's,** not part of the design: screen, theme, project size, place of the switch, offline. "Hide" leaves the design alone.
- **Address:** `?s=<screen>&t=dark|light&p=normal|full&w=right|left&bar=0` before the `#` opens a certain view.
- **Data:** a fictional project "millrace", a job queue. Its records are written as files and read by the package's own `deriveSnapshot`, so the states on the screen are what those records say. No real project, person or run. Only the two agent integrations carry their real names, because Studio offers exactly these.

Screens: Work, Composer, Conflict (with a read-only released document), Changes, Search, Agent sessions, Launcher, Stop Studio, small window.

**Usable:** the tree by pointer and keyboard with every action on its row; document titles, keeping, moving to the other side, closing; Preview and Source with editing and autosave; the conflict's choices; shared borders; terminals with typing, minimizing with the last rows, renaming, closing with its question; all twelve commands with Studio's own guidance, texts and exact commands; search; differences and discarding; renaming a session; making and removing a launcher; stopping; both themes; World view and back.

**Imitated:** agents (scripted lines), the shell (six commands), Git, saving, launcher. Nothing is executed or written.

**Not in the case:** image drop, a deleted or moved document, held text, blocked links, images in Preview, an unreadable folder, a project without record contract, several pages, repair and reveal of a launcher, screen readers. The World view is a still picture for the switch only.

## The arrangement

Tiled windows with gaps of 12 px on one plain ground, Studio's chips at the top.

- **Left: one Knowledge window** from the chips to the lower edge. Search, Changes and Agent sessions take its place while they are open. There is no actions window and no Overview.
- **Above: documents only,** and what already opened there: a difference and the composer. With none open it says "Documents open from Knowledge: choose a document." Studio's own sentence names the world, which is not here.
- **Below: terminals,** unchanged: the open one, "Open terminal" and the minimized ones at the right.

**The tree.** Ongoing stands first and unfolded, with its versions; Fundamental follows. Ongoing is held at the window's upper edge and Fundamental at its lower edge while their own places are out of view, so both can always be seen; pressing a held one brings it into view.

| Row | Shows | Actions |
|---|---|---|
| Ongoing | Number of versions when folded | New Version, drawn |
| Version | Status with date, open Release Blockers and Issues, "1+" or "?" when not known | New Story, drawn; Report a defect, Release and Rename Version behind "…". A released version has all four behind "…", none can start, and the reason stands there |
| Superstory | Finished and proposed parts; unfolded, its parts in order, also those without a folder, and Studio's note | New Story in it, drawn as a plus; Change and Refresh behind "…". A suggested one takes the plus's place |
| Story | Six stage marks and where it stands | None on the row itself |
| Stage, in an unfolded Story | State or "3 of 5", its document | Run: filled when Studio suggests it, else a quiet word, pale when withheld |
| Other files, fixes, Issues, Release Blockers, Fundamental, README | Name, open counts, number of documents | None: Studio has no command for them today |

- **Stage and file are one row.** Pressing the row opens the document, Run opens the composer. A stage without a document keeps its row and Run. `03-implementation-log.md` stands with Implement; the hub and any other file are plain rows. The reason of a withheld or suggested stage is told under the stages while the row is pointed at or focused.
- **Keyboard:** the tree is one tab stop with arrows, Home, End and Enter. Tab goes on to the actions of the row, arrows lead back.
- **Released versions, unfolded Stories in them and unknown states** keep Studio's rules: nothing is offered that Studio would withhold.

## Real, copied and derived

**Real, from the presentation package:** `FloatingWindow`, `TitleBar`, `.world-window-body`, the move and resize pad and the document style for every window; `TerminalCloudFrame` with its head, pill, name and pencil, round keys, screen and ring; the classes of the minimized terminal; `InlineName` and the letter's rows in sessions and composer; Preview and Source; the guidance, texts and exact commands.

**Copied, with the source named in the code:** Copy and Pin and their marks (`DocumentWindows.tsx` does not export them); the markup of a minimized terminal (`TerminalCloudFrame` cannot be given in that state); from `studio.css` the chips, Stop key, theme choices, pill buttons, fields, conflict and review rules, difference lines, closing question, Stop window and launcher.

**Derived, because neither window has it:**

| Element | From |
|---|---|
| Terminal frame without the cloud | The core the cloud is drawn around (radius 24), the cloud's fill and line, the document window's shadow |
| Titles of several documents in one bar | The title and the round controls |
| One line for status, path, view and actions | Studio's status, view mode and actions, which take several lines there |
| Tree and stage rows | The corners, border and hover of the review list |
| The held rows of Ongoing and Fundamental | The tree's own rows |
| "…" and plus on a row | The title bar's round controls, smaller |
| The menu behind "…" | The document window's frame and shadow, the rows of the theme choices |
| Run as a quiet word | The small pill button without its border |
| Views and count badge in the title bar | The Pin control, pressed when open |
| Small pill buttons | The launcher's buttons at the height of the Stop key |
| "Open terminal" | The dashed placeholder, in a window's shape |
| Tiling | A shared border moves both neighbors; a window moved by its bar over a neighbor changes places with it |

**Mixed tones:** the ground (light: title bar and code background; dark: terminal background and frame shadow), the hairline inside a body (frame border and body), the row under the pointer (title bar and body). No new color value.

**Beside the real windows.** A throwaway page put the package's `DocumentWindows` and `TerminalCloudFrame` beside D in both themes and compared 21 computed properties of 27 parts, and the size of the controls. 23 parts are equal. The other four differ on purpose: the frame and body carry no text size or padding of their own, because the parts inside scroll and carry them, and a minimized terminal has less padding, because no cloud edge needs room. Two differences lie outside the comparison: radio buttons take Studio's accent instead of the browser's blue, and "Check disk" and "Save now" take the launcher's button shape, because Studio leaves them as plain browser buttons.

Studio gives its terminals neither a dot in the pill nor an effort control today, so neither is shown.

## Weak points, now visible

1. **It is warm and round everywhere.** Whether the light theme, mostly pink and cream, reads as serious to an experienced developer is still the real question. The dark theme is much quieter.
2. **The tree is long.** One unfolded Story takes about 270 px. At 1440 by 900 the small project just fails to fit with one Story unfolded; the full project always scrolls.
3. **The tree is narrow for its depth.** At 300 px a Superstory's name, "Paused · Sandbox in progress" and "Specify awaiting approval" inside deeper levels are cut; the tooltip has the whole. The window can be widened.
4. **What waits in a folded version is not seen from outside.** v2.0 has a specification awaiting approval, and only unfolding shows it. The Overview showed it on one page.
5. **A suggested stage is seen only in an unfolded Story.** A folded one shows the state, not the suggestion. A button on every Story would have made the tree restless.
6. **Run stands on every stage row,** as a quiet word. It is the most repeated element of the tree.
7. **The accent has several meanings:** selection, progress and focus are brick, and blockers, "not known" and "Your turn" are close to it.
8. **Frames cost room.** 22 terminal rows at 1440 by 900, 18 at 1280 by 800, and little height for documents, where the approved Preview style (16 px, large headings) shows few lines. Two terminals side by side at 1440 have about 50 columns each, so one is shown and the rest are minimized.
9. **Two shapes stand next to each other:** documents with radius 16 and a title bar, terminals with radius 24, a gradient and raised keys. In the world the cloud explains the difference.
10. **Several titles in one bar** are cut early when two documents or the composer stand side by side, and the composer is tight at about 350 px of height.
11. **The pad speaks of floating windows.** In a tiled arrangement "Move up" can do nothing, yet the package's pad says "Moved up". The case adds its own sentence.
12. **"Show" at a running session** stands in the case and not in production (decision of 2026-12-30): it needs a change on the server. A candidate for later.

**What the Overview told and the tree does not:** one list of everything that waits for the user across versions and terminals (a terminal's question still shows in the minimized terminals), the stages of all Stories as a table that can be compared by column, and a legend of the stage marks. Everything else has its row.

## For the specification and the plan

**Taken over into both on 2026-12-30,** after the approval. What the design asked for:

- **Settled:** whether the Overview is a new capability. It is removed.
- **Specification:** OQ-11 becomes a fixed decision with the words above; risk 3 of section 13 and the sentence about a neutral version go. Requirements are missing that the surfaces are made of the document window's and the terminal's elements, that all progress and all actions stand in one tree with Ongoing first, and where each action stands, each with a criterion that can be checked. The empty workspace needs a sentence without the world.
- **Plan, sections 1 and 4:** "frames are new" no longer holds. The frames are the package's own, tiled. The note on neutral tones goes; the three mixed tones above come in. The tree with its actions becomes a part of its own, with its keyboard and menu.
- **Plan, package changes:** the terminal frame without the cloud's outline and band (the case hides the drawing), starting minimized (already planned), Copy and Pin as exports, and a pad that offers only what a tiled window can do.
- **Plan, section 9:** its three directions become this one design. Its Overview screen, its colors switch and the author's expectation about mixing A and B go.
- **Accessibility:** the case is a `tree` with buttons inside its items. The plan replaces this by a `treegrid` ([plan, 4.3](./02-plan.md#43-accessibility)); it looks the same.
- The package's rules, guidance and composer logic worked without the world's drawing, and three live emulators were moved to the World view and back without losing their screens, in Chromium and WebKit. This is a mock and proves no acceptance criterion.

## Open questions the case helps with

| Question | What to look at |
|---|---|
| OQ-3 Names | "World view" at the top right, "View: World" in the picture. Proposals |
| OQ-5 Superstory | The amount of screens shows the size of the work |
| OQ-6 Dropped decoration | Whether anything is missed when changing to World view and back |
| OQ-7 Words | Theme choices read "Light", "Dark", "Auto" |
| OQ-8 Hidden messages | A short message appears in the middle of the top line. The terminal limit is not imitated |
| OQ-10 Side by side | Work, at two window sizes |
| OQ-11 Colors | Answered: Studio's own palette |
| OQ-12 Switch | "Switch" in the bar: at the right or beside the connection |

It does not help with OQ-1, OQ-2, OQ-4 and OQ-9.

**Suggestion:** show the case to the former colleague and two or three other experienced developers before Tasks.

## Checks

Made on 2026-12-30 on macOS with Playwright's Chromium and WebKit, by throwaway scripts outside the repository. Direct, unrecorded test runs: they are no verification evidence.

- Typecheck and lint of the Sandbox: clean. Sandbox tests: 107 passed. Studio's boundary guards: 88 passed. The presentation package's guards: 31 passed.
- 39 usage steps through the case and 33 steps for the actions passed in both engines, without a console error. Every command was started from its new place, by pointer and by keyboard, except Reconcile, which was started by pointer only.
- 80 views (nine screens and the full project, both themes, four window sizes from 1024 by 768 to 1920 by 1080): Ongoing first, unfolded and filled in each, no overlapping window, no part wider than its place, no action over a row's words.
- Contrast: 3,948 texts, terminal text not included. The measure reports two below 4.5 to 1, the words in a minimized terminal, because it cannot read the gradient behind them; calculated against the gradient's darkest tone they reach 4.55.
- **Not checked:** Safari and Chrome themselves, a real agent, a screen reader, 200 % zoom, a touchpad.

## Product obligations

PM-1 and PM-3 ask nothing of a prototype; they stay due as planned. PM-2 is not touched.

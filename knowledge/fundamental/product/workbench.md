# The Workbench (Studio's second view)

Verified current behavior of the **Workbench**: the second of RDD Studio's two views, a sober workspace of tiled windows with the project's knowledge as a tree, documents beside it and terminals below. The other view is the **World** ([visual-world.md](visual-world.md)). Both show one running instance with the same functions, rules, limits and words of state, which are described in [studio.md](studio.md) and are not repeated here; this document says what is different in the Workbench. How it is built: [../technical/studio.md](../technical/studio.md#the-two-views-layout-mode-workbench) and [../technical/visual-world.md](../technical/visual-world.md#the-internal-entry-workbench). Established by Story `v3.2/002`.

**Verification state, stated first.**

- **Automated,** on macOS arm64 with Node.js 24.22.2: unit, component and guard tests, and scenarios in the **Chromium and WebKit** engines against a real Studio on synthetic projects, with the fixture agent ([testing/test-infrastructure.md](../testing/test-infrastructure.md#the-two-views-of-studio)). A register of 48 capabilities holds that each is present in both views.
- **The look and arrangement** were approved by the Product Owner on 2026-12-30 as a Sandbox case. Built from that, they were compared with the case in pictures; the Product Owner's own trial of the built Workbench is not recorded.
- **Not verified:** a real agent started from the Workbench, Safari and Chrome themselves, any screen reader, Linux, a real touchpad or touch device. A remembered view in an installed package was tried once by hand on macOS (a test package, 2027-01-01: the Workbench chosen, Studio stopped and started, the Workbench came back); no automated installed check covers it.
- **Not published:** the published Toolkit `3.1.1` has the World only.

## The two views and the switch

- **One control in each view** changes to the other and is named for where it leads: **"Workbench view"** in the World, **"World view"** in the Workbench. It works by pointer and keyboard, at once, also without a connection and after Studio has stopped. There is no shortcut, menu or start option for it, and no question on a first start.
- **Where it stands.** In the World directly left of [the theme pill](visual-world.md#the-theme-pill-story-v31007); below 1024 px at the right edge, 144 px from the top, under the dashed clouds and the satellite. At 1280 px and more nothing else of the World changes place or size because of it; with a connection state longer than an ordinary one the project's path is cut earlier and the chips after it stand further left (accepted limit). In the Workbench it stands at the right of the top line.
- **What a switch keeps:** unsaved text, conflicts, held text, undo history, selection and reading place; every open document and which one is replaced next; every terminal with its program, screen, scrollback, name and activity; an unsent command with all its choices; a search, a review and an open question. The same place in Knowledge, document and terminal are in front afterwards. Each view keeps its own arrangement for the life of the page.
- **What a switch does not keep** (accepted): a name being typed into a pencil's field, an open menu of a row, and the World's unfolded Story Actions Board. They close as with Escape.
- **A switch saves, sends, starts, ends, closes and confirms nothing** of the user's work. It sends the choice of the view alone. It does not count as looking at a finished terminal, and its control keeps the focus, except when a command that was just sent brings its terminal.
- **The choice is remembered** for the user, for all projects and later starts ([studio.md](studio.md#the-chosen-view)). The first picture of a page is already in the chosen view. An open page never changes by a choice made elsewhere.

## The arrangement

Tiled windows with gaps of 12 px on one plain ground. Only menus, questions, the move and resize pad and the launcher's and Stop windows lie over them.

| Place | What stands there |
|---|---|
| Top line | The project's name and path, the connection with **Stop Studio**, the observation's status and activity, short messages, the versions (above 1500 px only), the launcher's key, **World view**, and the theme as three open choices: **Light**, **Dark**, **Auto** |
| Left, full height | The **Knowledge window** (300 px, movable from 264 to 480) |
| Right, above | Documents, in one window or two; there also the difference of a changed file and the composer |
| Right, below | Terminals, and beside them a column with **Open terminal** and the minimized terminals |

- **Borders** are shared: moving one changes both neighbors, by dragging, or without it through the move and resize key of a window's title bar. There an arrow exchanges a window with its neighbor and Shift with an arrow moves its border by 24 px. What a tile cannot do is pale and says "Not possible here: the windows are tiled".
- **Opening a document or the composer changes no terminal's size.** At 1280 by 800 a terminal has at least 80 columns.
- **Below 960 px** one part is shown at a time, **Knowledge**, **Documents** or **Terminals**, chosen in the top line, which may take several lines; there is no pad. What the user asks for comes into view by itself: an opened document, a composer, a started terminal, a question. Everything is reachable at 800 by 600 and at 200 % zoom of 1280 by 800, without horizontal scrolling of the page.

## Knowledge as a tree

One tree holds **Ongoing** first, unfolded, then **Fundamental**, then the project's `README.md` while it can be opened. There is no separate window of actions and no overview. The names of the two areas stay at the upper and lower edge while their own places are out of view; pressing a held name brings its place into view.

- **Order.** Versions in development first, then the released ones, the newest first; within a version its hub, registries and files, then its folders. Which entry is what, its name, kind and state are those of the World's entries' list.
- **At first** Ongoing and Fundamental are unfolded and, when exactly one version is `In Development`, that version and its Stories.

| Row | Shows | Actions |
|---|---|---|
| Ongoing | The number of versions while folded; under it, in a sentence, that the latest release may be incomplete or cannot be determined | **New Version** |
| Version | Its status; for a released one the date, with "latest" on the latest release; open Release Blockers and Issues | **New Story**; behind "…" Report a defect, Release, Rename Version |
| Superstory | Finished parts of all, and its parts in the table's order, also those without a folder | New Story in it (a plus); behind "…" change it and refresh its table. A suggested one takes the plus's place |
| Story | Six stage marks that differ in shape, and in words where it stands | None on the row itself |
| Stage of an unfolded Story | Recorded state or checked slices, and its document | **Run**: filled when suggested, pale when withheld |
| Any other file, `fixes`, registries, folders | Name, open counts, number of Markdown documents beneath | None: Studio has no command for them |

- **Recorded, never verified; not known is never zero.** A state that is missing, unreadable, invalid, ambiguous, unsupported or not read says so with its reason, in the same cases as in the World.
- **A withheld action stays** and its reason can be read by pointer and keyboard: for a stage under the Story's stages, in a menu at its foot.
- **Pressing** a folder folds or unfolds it, a document opens it, a double press keeps it open.
- **Keyboard.** The tree is a `treegrid` with one tab stop: Up, Down, Home and End move; Right unfolds and then goes to the row's actions; Left goes back, folds and then goes to the parent; Enter and Space press.
- **Changes on disk** appear without a reload and move neither what is read nor the focus. When the chosen entry is gone, its nearest existing parent is chosen and a sentence says so. A version that turns `Released` is said in one sentence, once.
- **Search, uncommitted changes and Agent sessions** take the tree's place in the window while they are open, and the tree comes back as it was. A chosen folder is unfolded in the tree; a chosen document opens and the tree stands at it. Git is asked when the key with the number of changes is in view, in place of "Ongoing's root is in view"; the other reasons and the limit of 5 s are those of [Working Tree Review](studio.md#working-tree-review-story-v2011).

## Documents

The titles of a side's documents stand in the one title bar of its window, and a document is in one place only. The document with the **pin** is the one that the next document replaces; pressing the pin keeps it. **Show on the other side** moves a document to a second window beside the first, and back. One line holds the status in words, the folder, the view and the actions; the document's kind stands there where the window is wide enough, otherwise in the path's tooltip and accessible description. In a conflict the comparison takes the height of the window and the two choices stay in view. With none open the place says "Documents open from Knowledge: choose a document."

## Terminals

- **Which stand whole:** a new terminal takes the place of the chosen one, which becomes small and keeps running at the size it had. Pressing a small one brings it beside the whole ones, as many as fit at the least width; the oldest becomes small when there is no room. A terminal that another page started is small. Nothing comes into view by itself after the last whole one is closed or minimized.
- **A small terminal** shows its name, the word and color of its [activity](studio.md#terminal-activity-story-v311003) and the last three rows of its screen.
- **What could not be done** (the limit of terminals, a failed start, a refused input or paste, an end that could not be confirmed) is said under **Open terminal** for 8 seconds. The World shows no such message.
- The header, name, keys, ring, closing question, image drop and Control+Shift+Escape are the World's.

## Commands

Every command starts from its row and opens one **composer** in a window beside the document in front: the letter's parts in two halves that scroll separately, so that the text and the exact command are in view together. It is not modal, and one is open at a time: another action gives the open one the focus and says "Another command is still open. Send or cancel it first." There is no paper and no flight: after a confirmed start the terminal is there at once and has the focus. Agent sessions lists the conversations; it offers no way to the terminal that holds one.

## Look and words

- Its windows, title bars, keys, terminal heads, screens, rings, fields and colors are the components and tokens that the World's windows use, in both themes. Three tones are mixed from two of them: the ground, a hairline inside a body and the row under the pointer. A terminal stands without the cloud's outline. Preview has its one approved style.
- It draws no planet, building, cloud, letter or other object of the World and names none, in visible or accessible text. The theme changes at once, without the sun's journey, and there is no season.
- Text reaches 4.5 to 1, and state marks, focus outlines and borders of its own controls 3 to 1, in both themes (computed). The border of a round key in a title bar is 1.7 to 1 against its bar, as in the World; its sign is 9.7 to 1. With reduced motion nothing moves.

## Limits

- What waits for the user inside a folded version is not seen from outside, and a suggested stage is seen only in an unfolded Story.
- In the tree's default width long names and states in deep levels are cut; the tooltip has the whole.
- It is no code editor: only what Studio shows at all can be opened, and no function exists in one view alone.
- The open accessibility work of Issue `Q-092` concerns the World and the contract entries of the shared package. No accessibility audit was made of the Workbench either, beyond the checks named above.
- Measured once, in both engines: a folder of 1,000 entries unfolds in 8 to 18 ms and scrolls at one frame of 17 ms, 21 ms at most. Not a guarantee.

RDD Studio draws the project's knowledge as a small world: a planet with two cities, in which buildings stand for folders and flat documents stand for files. This page explains what each object stands for, what its look tells you, and how to move around.

The World is one of Studio's [two views](/docs/studio/#views). The other, the [Workbench](/docs/studio/#workbench), shows the same knowledge and the same recorded states as [a tree](/docs/studio/knowledge/#tree), without any of the objects on this page.

RDD Studio is **Available with limitations**; see [Platforms and limitations](/docs/reference/platforms/#studio). What Studio is, and how to start it, is on [RDD Studio](/docs/studio/).

## The planet and two cities {#cities}

The planet stands in the bottom-left corner of the page, under a sky. It carries two cities, never on the screen at the same time:

- **Ongoing,** drawn from `knowledge/ongoing/`: the project's versions, their registries and their Stories.
- **Fundamental,** drawn from `knowledge/fundamental/`: the project's durable knowledge.

What the two layers of knowledge are is explained in [Fundamental and Ongoing knowledge](/docs/concepts/knowledge/).

Studio opens at the root of the Ongoing city, or at Fundamental's root when only Fundamental can be drawn. Each city's root has an entrance sign that shows its name and its folder: first at Fundamental's root, and after the fruit tree and the rocket's pad at Ongoing's, as described below. Moving from one city to the other is called the journey, and it is made from a city's root level only.

The world draws only what is on disk now. There is no sample or invented content: an object stands only while its file or folder exists. When there is nothing to draw, for example while Studio is still reading the project or when neither folder exists, the planet is shown without a city, and a caption at the bottom of the page says why.

Objects are labeled with the exact name of their file or folder. A name too long for its object is shortened with an ellipsis, and its complete text is in the object's name for the keyboard and assistive technology. Apart from the recorded states of the Ongoing city, described below, nothing from a document appears on an object: no excerpt, heading, size or date.

## The Ongoing city {#ongoing}

In the Ongoing city, Studio recognizes certain files and folders by their position and their exact name, as the methodology lays them out, and draws each as its own object. Recognition never depends on content. Anything else, including a recognized name in another letter case or at another depth, is drawn as an ordinary building for a folder or billboard for a Markdown file.

At the root of the Ongoing city stand, before the entrance sign, the fruit tree of [Working Tree Review](/docs/studio/terminals/#working-tree) and the rocket on its pad (see [Shortcuts to versions](#shortcuts)). When the project has a `README.md` at its root, a **Project README** scroll stands before the fruit tree; see [The project's README](/docs/studio/knowledge/#readme). The root also holds one action, New Version, after the versions. Report a defect stands inside each version recorded `In Development`. See [New Story, New Version and Report a defect](/docs/studio/terminals/#new).

The objects of the Ongoing city:

| Object | What it stands for | What its look shows |
|---|---|---|
| Headquarters | A version folder, `<version>/`, that holds its Version Control Hub | The same for every status |
| Permit | The version's hub, `<version>/<version>.md` | A stamp: **in development**, **released** or **not recorded**, when the status cannot be read or is another word |
| Notice board | `<version>/ISSUES.md` | The number of Issues recorded `Open`, or a dash, never zero, when they cannot be counted |
| Beacon | `<version>/RELEASE-BLOCKERS.md` | Open, with a pulsing lamp; none open, with a dark lamp; or unknown, with a dashed "?". With the number of open blockers when it is recorded exactly, such as "2 OPEN BLOCKERS" |
| Factory | `<version>/stories/` | |
| Cargo terminal | `<version>/stories/000-migration/`, Story 000 | |
| Construction site | A Story folder, `<version>/stories/<NNN>-<name>/` | Five floors, one for each mandatory stage, each built to its recorded state (below), and a crane while any floor is unfinished. With no information, a tarp-wrapped scaffold |
| Story card | The Story's hub | The Story's number and name, and six stamped boxes, one per stage. A Sandbox recorded `Skipped` is dashed. NOT RECORDED when any of the six states cannot be read |
| Target | `01-spec.md` | |
| Blueprint | `02-plan.md` | |
| Easel | `02b-sandbox-notes.md` | |
| Checklist station | `03-tasks.md` | One box per parent slice, ticked when it is checked. Above 15 slices, the first 14 have a box each and the fifteenth stands for the rest, ticked only when all of them are. NOT RECORDED, with no boxes, when the list cannot be read |
| Journal | `03-implementation-log.md` | |
| Certificate | `04-reconcile.md` | A large seal: stamped and ticked when Reconcile is recorded `Completed`, an open ring while approval is awaited, otherwise an empty dashed place |
| Shop | `<version>/fixes/` | |
| Patched house | A fix workspace inside `fixes/` | The problem's number on its wall |

A construction site's floors show the five mandatory stages, Specify, Plan, Tasks, Implement and Reconcile; the optional Sandbox appears only on the Story card. Each floor is built to its stage's recorded state:

| Recorded state | How the floor looks |
|---|---|
| `Not Started` | Exposed steel |
| `In Progress` | A slab and part-built walls |
| `Awaiting Approval` | Raw concrete with scaffolding and a blue pennant |
| `Completed` | Finished and glazed |

The files and folders these objects stand for are described in [Project structure](/docs/reference/project-structure/#version), and the meaning of the stage states in [Stage states](/docs/story-lifecycle/#states). Nothing inside Story 000, a fix workspace or a subfolder of a Story is recognized; a [Superstory](#superstories) is no Story and holds Stories of its own.

```visual
id: VA-12
kind: diagram
purpose: Legend of the Ongoing city
shows: Each object of the Ongoing city beside the file or folder it stands for
caption: What each object in the Ongoing city stands for.
alt: A legend pairing each Ongoing object (headquarters, permit, notice board, beacon, factory, cargo terminal, construction site, Story card, target, blueprint, easel, checklist station, journal, certificate, shop and patched house) with its file or folder.
```

```visual
id: VA-13
kind: screenshot
purpose: A Story in progress
shows: A Story's construction site during Implement, with its crane, and its Story card with six stamped boxes
caption: A Story during Implement.
alt: A building under construction with five floors and a crane, beside a card with six stage stamps.
```

## Superstories in the Ongoing city {#superstories}

[Superstories](/docs/guides/parallel-work/#superstories) are **Available with limitations**; see [Platforms and limitations](/docs/reference/platforms/#superstories).

In a project whose methodology version defines Superstories, Studio decides from the project's records, not from a folder's name, whether a numbered folder is a Story or a Superstory:

| Object | What it stands for | What its look shows |
|---|---|---|
| Stepped high-rise | A Superstory's folder, `<version>/stories/<NNN>-<name>/` | A flag on its roof with one sign and a count, such as "2/4". The building itself is the same for every state |
| Parts list | The Superstory's hub | The parts in the order of its table, each with a sign for its recorded status, its number and its name, with the count, such as "2/4", and whether the Superstory is closed. A removed part is struck through, and a dashed ring means that the status cannot be read. With more than twelve parts, it says how many more there are. NOT RECORDED when the table cannot be read |
| Construction site with a PAUSED banner | A part whose row in the table reads `Paused` | Its floors as for any Story; the banner comes from the table alone |
| Bare concrete block with dashed windows | A numbered folder in `stories/` that holds numbered folders and has no usable hub | That there is no information. Its words give the reason and what you can do |

- **The flag's sign** is the first of these that is true: a part waits for your decision or a stage for your approval; a part is in progress; a part is paused; nothing has started; the Superstory is closed. Without any of them the flag shows the count alone. When a needed record cannot be read, it says "no information". The words in the list of entries always give every state.
- **The count** is the finished parts of all parts that are neither `Removed` nor `Proposed`. A closed Superstory is one whose hub says so; the count never decides it.
- **Inside,** the hub stands first. Each part is an ordinary Story with the same objects, documents and [Story actions](/docs/studio/terminals/#story-actions). An approved part without a folder has no building; the parts list shows it with an empty ring, like any part not started, and the list of entries says "no folder yet".
- **A table that is out of date.** When a part's row and the part's own hub have given different statuses for two minutes, the parts list and the words say so, name the part and both statuses, and suggest `/rdd-sync-superstory`. Studio still shows the table, and never runs the command by itself. It says nothing of this in a version that is not recorded `In Development`.

## The Fundamental city {#fundamental}

The Fundamental city draws `knowledge/fundamental/` with fewer kinds of object:

- **A skyscraper** for each folder. Its height is in proportion to the number of Markdown documents beneath it, at any depth, compared with the largest folder of the same level; a folder with almost none keeps a minimum height. Its facade is chosen from the folder's path, so the same folder always looks the same.
- **A billboard** for each Markdown document.
- **A small neutral marker** for any other file or entry, such as a file that is not Markdown or a link. It opens nothing.
- **A building with a glazed lookout deck** for the folder named exactly `show-runners` directly inside `knowledge/fundamental/`, where a project keeps its [Show-Runner profiles](/docs/guides/product-methodology/#show-runners).

The order of a level is the sign at the root, then the folders, then everything else.

Two folder states are drawn in both cities:

- **Empty:** a folder that was read and holds nothing is a building of minimum height whose windows stay dark, without a door, and it cannot be entered. One exception: an empty `stories/` folder where the New Story action stands can be entered, so that a new version's first Story can be started. An empty `.gitkeep`, which `rdd init` and the agent commands leave in an otherwise empty folder, such as `knowledge/fundamental/` or `stories/`, so that Git keeps it, is not drawn, and the folder still counts as empty.
- **Unknown:** a folder whose contents are not known, because it cannot be read or a limit of what Studio reads was reached, is drawn with softened colors, a dashed outline, no door and dark windows. It is never shown as empty and cannot be entered.

```visual
id: VA-14
kind: screenshot
purpose: The Fundamental city
shows: The root of the Fundamental city, with skyscrapers of different heights and billboards
caption: The Fundamental city.
alt: Skyscrapers of different heights for folders and billboards for documents.
```

## Recorded, not verified {#recorded}

The states the world shows are what the project's records say, never a verification. The same holds for the tree of the Workbench. A built floor, a ticked box, a seal, a stamp on a permit, the rocket and the satellite each mean that the state is **recorded** in the Story's hub, the version's hub, the task list or a registry. The world shows no percentage, grade or score, and infers nothing from which documents exist or from a count of files.

- **No information is not zero.** A state that is missing, cannot be read or is not in the record format is shown as no information, distinct from `Not Started`, from "none open" and from zero. When a reading fails, objects that depend on it turn neutral; an earlier value is not kept on the screen.
- **The project's methodology version decides.** Records are read as the methodology version the project declares defines them. A project on methodology 2.0.0 or 2.1.0 shows its folders and documents, with every permit marked not recorded and no recorded states, until [`rdd update`](/docs/guides/updating/) brings it to a later version. The formats are on [Record formats](/docs/reference/records/).
- **Records change, the world follows.** When a record changes on disk, for example because the agent set a stage to `Completed`, the object changes when the world is next at rest, without a reload.
- **The world decides nothing.** It approves, closes and releases nothing. A permit shows a version's recorded status; it is not an approval. Approval stays in the conversation with the agent; see [Approval stays in the conversation](/docs/studio/terminals/#approval).

When what Studio shows may be out of date, for example because the connection was lost, the last state stays drawn and the page says so in words.

## Moving around {#navigation}

A city is laid out in levels: the root, then one level for the contents of each folder.

- **Within a level,** the objects form a carousel along the curve of the planet. Scroll with the mouse wheel or trackpad, drag, or use the arrow keys, Page Up and Page Down, Home and End; the nearest object settles in the middle. Hovering over an object selects it.
- **Entering a folder:** activate its building, and the planet turns to show that folder's level. You can go as deep as Studio reads.
- **Opening a document:** activate its billboard or document object, and the document opens in a [document window](/docs/studio/knowledge/#open). The world does not move.
- **Going back:** the breadcrumbs under the identity chips show where you are, starting with the city's name; choose one to return to that level directly. The way back, a street sign marked "BACK" at the left edge of the screen, returns to the level above.
- **The journey to the other city:** keep scrolling or dragging, with a deliberate push, past the end of Ongoing's root or past the start of Fundamental's, or press the arrow key there a second time within 1.5 seconds. The list of entries for the keyboard also offers it, as "Fundamental, the other city: go there" at the end of Ongoing's root and "Ongoing, the other city: go there" at the start of Fundamental's.

Each level remembers its scroll position while the page is open. Your position, the selection and window arrangements are not stored (a new or wrapped terminal looks for free space first, as [described for terminals](/docs/studio/terminals/#terminals), and never moves another window): reloading the page returns to the root, and reopens the document that was open in the pinned window.

When the folder you are in, or one above it, disappears or becomes unreadable, the world turns to the nearest level that still exists and a sentence says what happened. Entries that appear or disappear at the level you look at rise from or sink into the ground; the object you are looking at keeps its place on the screen.

## Shortcuts to versions {#shortcuts}

Two objects lead straight to a version, with one turn of the planet that skips the levels in between; a third control stands beside one of them:

- **The rocket on its pad** stands on the ground at the root of the Ongoing city while a version is recorded `In Development`. It leads to that version, for example "Go to v2 (in development)". With several versions in development, it shows their number and a list to choose from, with none preselected.
- **The Rename Version pencil** is a small plate in the style of the rocket's name, with a pencil on it, standing next to that name and lying along the ground the same way. It appears while exactly one version is in development; with several, each entry of the rocket's list has a pencil of its own. Its tooltip is "Rename Version". Pressing it opens a compact sheet with one field for the new name, and **Rename** and **Cancel**; see [Rename a version](/docs/studio/terminals/#rename-version). This control is [**Available with limitations**](/docs/reference/platforms/#rename-version). It needs a project on methodology 2.3.0 or later; in a project on an earlier version, the pencil says that the command is not installed.
- **The satellite** stays in the sky in both cities and at every level, while at least one version is recorded `Released`. It leads to the released version with the latest readable release date, decided by that date and never by the version's name or number. Several versions with the same date give a list. When a released version's date cannot be read, the satellite says that "latest" may be incomplete; when no date can be read, it leads to the root of the Ongoing city.

The tile that hangs at the top right of the sky is not a shortcut and belongs to neither city: it is the project's [launcher](/docs/studio/#launcher).

A shortcut opens no document. A version that is gone or cannot be entered leads to the root of the Ongoing city instead, and the page says so. When a version becomes recorded `Released`, a short sequence shows its rocket becoming a satellite; see [Recording a release](/docs/studio/terminals/#release).

## Keyboard and assistive technology {#accessibility}

The drawing of the world is hidden from assistive technology. In its place, the entries of the level in view are a list of buttons:

- The list is one tab stop. The arrow keys and Page Up and Page Down move one entry, Home and End to the first and last.
- Each entry is named by its complete name, followed by its kind and its state in words, for example "folder, empty", "document, open", or for a Story its stage states, such as "Specify completed, Plan in progress". A state that cannot be read is said as "no information" with its reason.
- Enter or Space enters a folder or opens a document. An inert entry, such as a file that is not Markdown or a link, does nothing.
- The focused entry is shown as a chip with its complete name and state and a visible outline, so the focus is never invisible.
- Actions, such as New Story or Story actions, are entries of the list as well, named as actions.

The breadcrumbs, the way back, the windows' controls, the button that opens a terminal and the [**Stop Studio**](/docs/studio/#stop-button) button in the connection chip and the [launcher](/docs/studio/#launcher) object are controls named in words, and the caption at the bottom of the page is read as text. Studio honors the reduced-motion setting: every movement then reaches its end in one step.

What was checked: the keyboard behavior and the list were exercised by hand, through the page's logic and markup, and, for the world's keys and focus, by automated tests in two browser engines (Chromium and WebKit). **No screen reader, such as VoiceOver, has been checked with Studio.** The lettering of the way back is drawn with a contrast of at least 4.5 to 1 against its sign, at every time of day and in every season.

## Time of day and seasons {#appearance}

The world follows your computer's clock and calendar:

- **Day and night.** Unless you choose a theme, the sun and the moon stand where the time puts them. The page, its windows, documents and terminals are light by day and dark by night.
- **The length of the day** follows the date, as at a fixed middle latitude in the northern hemisphere: about 15.4 hours at the summer solstice and 8.6 at the winter solstice. Your location is never asked for.
- **Seasons** follow the northern hemisphere's calendar, with snow on roofs in winter.

Trees and other scenery carry no meaning. Because the look follows the time and the season, the same project looks different at different times, and screenshots of Studio are illustrative.

A switch named **Theme** stands at the top right, beside the launcher, and shows the current choice in one word. Pressing it gives three choices. In the Workbench the same three stand open in the top line, under the words of the second column:

| Choice | Shown as | What it does |
|---|---|---|
| **Lights up** | Light | The sun stands at its highest point, as at midday, at every hour |
| **Go dark** | Dark | The moon stands at its highest point, as at midnight, at every hour |
| **Follow the sun** | Auto | Day and night follow your computer's clock, as described above. This is the default |

The city, the windows, documents, terminals and the launcher change together, without a reload; the sun or the moon travels to its new place in about a second, or is there at once with reduced motion. Seasons follow the calendar in all three choices, and show in the World only. The switch works with the keyboard, and Escape closes it without a change. The setting of your operating system has no effect.

Your choice is remembered for you on this computer, not in a project: it applies to every project, browser and later start of Studio, and Studio pages that are already open take it over within a few seconds. If it cannot be remembered, for example because the folder cannot be written, it still applies to the page you made it in, and the page says so. What Studio writes is on [What Studio reads and writes](/docs/studio/#files).

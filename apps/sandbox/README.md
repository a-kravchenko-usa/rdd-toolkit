# RDD Sandbox: visual playground

An independent playground for visual experiments on RDD Studio, using **mock data only**. It is a creative
exploration space: it is **not** a Story implementation and **not** a formal RDD Sandbox stage. It is never part of the
distribution, imports nothing from Core or any other workspace, and reads no real project data. Its only, read-only use of
Studio is the Markdown viewer and the terminal emulator in the World layout and, since Story v2/007, **the visual foundation of the Studio page** (since Story v3/005 `packages/presentation/src/foundation/`, the presentation package's internal `./foundation` entry), which every experiment draws with (see Rules).

Nothing about the visual direction is decided here: composition, orientation, typography, rendering technology, object
geometry and interaction model are all open. The playground only provides a place to try things.

## Launch it

From the repository root (Node.js `^20.19.0 || >=22.12.0`, dependencies installed once with `npm install`):

```bash
npm run dev -w @rdd-toolkit/sandbox
```

Then open <http://127.0.0.1:5173/> (Vite prints the address; if the port is taken it picks the next free one). The server
listens on the loopback address only and reloads the page when you save a file. Stop it with Ctrl-C.

Equivalent, from inside the app: `cd apps/sandbox && npm run dev`.

Other scripts (not needed to experiment): `npm run build -w @rdd-toolkit/sandbox` (a static build into `apps/sandbox/dist`),
`npm run typecheck -w @rdd-toolkit/sandbox`, `npm run lint -w @rdd-toolkit/sandbox`, `npm run test -w @rdd-toolkit/sandbox`.

## How it is organized

| Path | Purpose |
|---|---|
| `src/experiments/<name>/index.tsx` | **One experiment per folder.** It appears on the index automatically; there is no registration step. A folder starting with `_` is ignored (for drafts). |
| `src/experiments/<version>/<NNN>-<story-name>/index.tsx` | **A Story's RDD Sandbox case** (the `/rdd-sandbox` stage), version-scoped. It appears on the index as `#/<version>/<NNN>-<story-name>`, and is referenced from that Story's hub. First case: `v2/010-visual-command-integration` (Story v2/010, mock only). The consolidated release and exploration scene of Story v2/011 is `v2/011-version-release-and-archive` (mock only). Story v3/005's case is **`v3/005-shared-presentation`, a consumer case**: it draws the world, a window, the Markdown preview and the read-only source view from `@rdd-toolkit/presentation`'s contract entries alone (never `./foundation`), over a synthetic snapshot, as an external website would, and logs every call its handlers receive. A guard (`test/consumerCase.test.ts`) holds its imports, and `tests/browser` runs its scenarios (SC-001, SC-003 to SC-006) from its own build under a strict policy. `v3/005-shared-presentation-candidates` keeps the approved Sandbox S1 designs whose implementation is still open (the optional carousel control and the contained narrow-container layout), as the source those slices move into the package. |
| `src/experiments/_template.example.tsx` | The module shape as an example. Copy it to `src/experiments/<name>/index.tsx` to start one. |
| `src/mockData.ts` | The fictional project (versions, stories with stages and statuses, documents, agents). Reshape or extend it freely; it comes from no real project. |
| `src/shell/` | The tiny launcher: `#/` lists experiments, `#/<name>` shows one. It styles nothing. |
| `src/styles.css` | One rule only: the page may use the whole window. No colors, fonts or sizes are chosen. |

The app opens on **Two cities, one planet** (`#/04-two-cities`), the main workspace of the experiments (World layout stays at `#/03-world-layout`). A faint `☰ index` link in the top-left corner (in Two cities, the bottom-left) leads to the index (`#/index`), which
lists every experiment, Mock data included.

- **World layout** (`#/03-world-layout`): formerly the landing page. A structural mockup of the Studio desktop:
  a shallow planet edge on the left, **folders as buildings and Markdown files as billboards** standing on the same planet, sharing
  the carousel and the turns. Nothing here is decided. The planet and its first level of buildings are the project's
  `knowledge/fundamental/` folder (not `knowledge/`), so the root breadcrumb chip is "Fundamental". Folder names always lie along their
  building at its angle, starting at its base and running outward to use the whole length (cut with `...` only if still too long).
  Its parts:
  - **Selection**: hovering a building (or billboard) selects it and the selection stays through scrolling until another is hovered
    or the directory changes. A building's windows light up when selected, unless the folder is **empty** (no subfolders and no
    Markdown files): an empty folder's windows stay dark. Clicking is separate.
  - **Nested navigation**: `folders.ts` is a mock tree several levels deep, with folders, files, and a number of empty folders.
    Clicking a building with a door enters it by turning the planet about its vertical axis (the current level swings toward the
    viewer and out of sight, the next level comes round from behind the horizon); going back plays the turn in reverse. Breadcrumb
    chips show the path; clicking an ancestor goes straight back to it. The turn lasts a fixed 750 ms; the "Planetary turn" panel tunes its rotation, depth cue, label fade, longitude lines and easing (`transition.ts`).
  - **Building size**: a building's length is in proportion to its folder's size (`folders.ts` gives each mock folder a document volume):
    in every level the largest folder is exactly a quarter of the viewport's width and the others are the same fraction of it as their
    folders are of the largest (`buildingLength` in `geometry.ts`). The one exception is a floor of 44 px, so a folder with next to nothing
    in it is still a visible stub. A short building's name may run past its roof (at least 132 px of room) rather than shrink to `a...`.
  - **Billboards**: a pole plus a landscape panel attached to the pole by its *short* side, so the long side runs radially outward and
    carries the filename (cut with `...` when too long). Sizes are sliders (`geometry.ts` holds the structure; the skin draws it).
  - **Documents**: the roughly 120 mock Markdown files at all levels are assigned, at random once per page load, one of two real
    sample documents (`documents/short.md`, `documents/long.md`); the name on the billboard is the mock file's, the content is the
    sample's. Clicking a billboard opens one floating, non-modal window over the right-hand side (the world is never resized or
    moved, the window is above every world object, and what lies under it receives no pointer events). Clicking another billboard
    replaces the content and scrolls back to the top; the close button dismisses it. The window shows the production viewer
    (`Preview`) and its editor (`Source`, in memory only: nothing is saved).
  - **Terminal cloud**: with no terminal open, a dashed placeholder cloud with a plus sits in the sky (a button, reachable by keyboard).
    Clicked, it fills, grows and reshapes into the floating terminal window (its silhouette morphs into the window's); closing the
    terminal collapses the window back into the cloud. The window runs the production xterm adapter on a mock shell (`help`, `ls`,
    `pwd`, `echo`...; `ls` and `pwd` read the world's current folder; nothing is executed). Position, size and timing are sliders in
    the panel's "Terminal cloud" section; the shape maths is `terminal/cloudShape.ts`.
  - **Floating windows**: the Markdown window and the terminal window are both a generic `windows/FloatingWindow.tsx`: non-modal
    overlays above the world that resize from any edge or corner, never below a minimum size or out of the accessible viewport,
    scroll on their own and come to the front when pressed (`windows/rect.ts` is the pure rectangle maths, `useWindowStack.ts` the
    stacking). One of each exists; they may overlap. Opening or resizing them never changes the world. The dev panel sits bottom-left
    so it never covers the windows or the cloud.
  - **Structure vs skin**: structure (`geometry.ts`, `WorldScene.tsx`, `Breadcrumbs.tsx`, `DocumentWindow.tsx`, `index.tsx`,
    `folders.ts`) places things and decides what is selected or open; a skin (`skin.ts` is the contract, `skins/` the
    implementations) only decides how they look, including billboards and the window frame (`ChromeStyle.document`). Five skins exist:
    `pastel-isometric` (art direction #3, the default), `architectural-realism` (#5), `art-deco-gilt` (#8), `frosted-glass` (#9), and the
    neutral `wireframe` baseline. Each real skin is a folder with a palette, scenery (sky, terrain, props), structures (buildings,
    billboards) and a label. What several skins need is shared in `skins/shared/` (the extruded-box geometry, the window grid and
    door that implement "lights come on when selected, empty folders stay dark", and text measuring); a skin keeps its own look.
    To add a skin, implement `WorldSkin` and list it in `skins/index.ts`. The "Skin (dev)" selector exists only to compare them.
  - **Time of day (prototype; the World layout concept only: the two-cities concept now follows the real clock, below)**: the panel's "Time of day" slider (0 to 24, whole hours, no minutes) turns on a simple 12-hour-day /
    12-hour-night sky; moving it switches Theme to "time of day", and choosing light or dark again returns to the plain look. The sun
    and moon ride one loop around the planet, half a turn apart (rise low behind the planet, climb outward into the sky, set high
    behind the planet; hidden by it the rest of the time); the structure draws them, with stars and a warm sunrise and sunset glow
    (`sky.ts` is the model, `skins/shared/celestial.tsx` the drawing). A "daylight" value derived from the sun's height blends each
    skin's own light palette into its dark one (`skins/shared/mix.ts`, in linear light), so the sky, planet, buildings and props
    shift together; occupied buildings' windows glow softly at night (empty folders stay dark). The hour eases toward the slider, so
    the whole day can be scrubbed smoothly. No seasons, no real clock; the 24-hour cycle is just the slider.
  - **Ongoing 1 — Launch Site** (the original Ongoing concept, kept unchanged; the two Ongoing concepts are alternatives to compare): Fundamental and Ongoing 1 are two regions of the **same planet**. A small pill on the planet's surface at
    the top-left ("Ongoing 1 — Launch Site", with a rocket) rolls the planet; the same place then offers "Fundamental" to roll back. The roll is one
    continuous movement of one planet (`ongoing/roll.ts`, `ongoing/planet.ts`): the planet circle itself glides from its Fundamental place
    (a large circle at the left, seen side-on) to its Ongoing place (a smaller one in the lower-left corner, its surface turned toward
    the viewer), never leaving or being replaced; Fundamental's buildings and billboards turn backward about the planet's vertical axis and
    go behind the horizon (the longitude lines sweep with them); Ongoing's launch site comes round from behind the horizon and rises over
    the limb, the rocket settling into its diagonal. The two turns overlap, and the planet's look changes from the cut-away slab (strata)
    to a surface seen from above (grass, a pale haze on the horizon). Going back plays it in reverse. Ongoing is drawn in Pastel Isometric
    only (rolling there switches the skin to it; other skins do not draw Ongoing yet).
    The launch site is placed with real sphere maths under an orthographic camera: the **rocket** (the current version, `v1`) and its pad
    stand on the visible surface, the rocket pointing along the planet's radial direction (diagonally toward the upper-right corner),
    with a service tower and a lamp; **hangars are directories, tanks are Markdown documents**, one size each (no sizing by content), named on
    plates that stay upright and readable. Most of the planet lies off-screen and the upper right is open sky.
    The objects ride an **invisible railway**: a large oval in the pad's own plane (`trackAt`, `trackPlane`, `railPoint` in
    `ongoing/orbit.ts`), swung wide on the viewer's side and wrapped round the rocket, its ends running out toward the horizon on either
    side. Everything on it stands exactly the way the rocket does, so a car never tips or flips as it goes round; it only moves nearer or
    farther, with **natural perspective**: scale 1 / (1 - k v / ref) makes the near cars large and widely spaced and the far ones small and
    crowded toward the vanishing point, as a real eye sees a road. Nearer paints over farther. The **focus item**, the middle one,
    stands at the nearest point; the others spread to both sides, one `spacing` apart, never squeezed, and the horizon takes them: the
    planet's edge, or a set distance behind the rocket, whichever comes first. Scrolling (wheel, dragging the ring, or the arrow keys) brings
    the next item to the front, so cars glide round, in over the horizon on one side and out over it on the other, whatever the list's
    length (the list is cyclic). A list that is all in view has nothing beyond the horizon, so it does not scroll at all (`visibleReach`
    decides how many slots are in view). The panel's "Railway around the rocket" sliders shape the oval: its half-width, its half-length
    toward the viewer, how far its middle lies toward the viewer and to the side of the rocket, its turn, the perspective strength, the
    horizon distance behind the rocket, and the spacing. **Entering a directory** (click a hangar; hovering
    lights its door; an empty directory stays shut) is a *radial* transition with two overlapping movements along the surface: the old
    objects fly outward, shrinking and fading, over the horizon or off the edges; the new ones emerge at the rocket, grow and move out,
    settling on the standard orbit. **Going back** (breadcrumb chips: `Ongoing / v1 / Stories / ...`) plays it in reverse. The
    camera, orbit radius and rocket never change at any depth. Clicking a tank opens its document in the floating window. The panel's
    "Ongoing controls" tune the composition (rocket direction, camera inclination, planet radius, pad position, orbit radius, spacing),
    the object sizes, the radial transition (duration, travel, perspective scaling, incoming delay, fade reach, easing) and the planet roll
    (rotation behind the horizon, overlap of the two turns; the roll's duration is the slider at the top). Time of day and Theme apply
    here too; the sun and moon follow the planet's current place, so their path is part of the roll. The maths is `ongoing/orbit.ts`
    (carousel, surface positions, radial transition; unit-tested), the state and input `ongoing/useOngoing.ts`, the drawing
    `ongoing/LaunchSite.tsx` and `ongoing/shapes.tsx`, the mock `knowledge/ongoing/v1/` tree `ongoing/data.ts` (33 Stories, nested folders,
    an empty one). Out of scope: switching versions, released versions, satellites, cables and pipes.
  - **Ongoing 2 — Mission Control** (an alternative to Ongoing 1, in `03-world-layout/mission/`): a small round-roofed **hangar** stands on Fundamental's
    visible surface just under the Ongoing 1 pill, with a plate naming it (`mission/Entrance.tsx`). Clicking it (or Enter / Space when focused) is a **hard cut**
    into the control room: no flight, turn or zoom. The world stays mounted underneath, hidden, so **← Fundamental** (top left) returns to it exactly as it was, and
    Mission Control keeps its own state (directory, open document, terminal, proportions, unsaved edits) across visits. Time of day and theme are shared with the
    world. The hangar fades away while the planet is rolled to Ongoing 1.
    The room is three horizontal regions that always fill the window, initially **15% / 70% / 15%** of its height (the central display takes whatever the other two
    leave; each region keeps a minimum pixel height on a short window; `mission/layout.ts`):
    - **Panoramic window** (`Panorama.tsx`, `panoramaSky.ts`): the world seen from inside. The Pastel Isometric sky, a shallow arc of planet, far-off hangars and tanks,
      trees, and the launch site's pad, tower, floodlight and **rocket with the current version** (a plate, "v1"). In time-of-day mode the world's own light model
      (daylight, twilight, stars, glowing windows) applies unchanged and the sun and moon ride a low arc across the strip. Only a sill and two posts frame it: no interior.
    - **Central working display** (`Workspace.tsx`, `workspaceState.ts`): a screen set into the console wall (a bezel, not a floating window). It holds a Markdown document
      and/or a terminal: the production viewer (Preview / Source, in memory only) and the production emulator on the mock shell, the very components the floating windows use
      (their small shared pieces are exported from `DocumentWindow.tsx` and `TerminalWindow.tsx`). Opening a terminal beside a document (or the reverse) is the split, with a
      draggable splitter (double-click or Home resets it, arrow keys move it when focused); closing either returns to one pane. The terminal's `ls` and `pwd` read the ribbon's directory.
    - **Navigation and operations ribbon** (`Ribbon.tsx`, `modules.ts`): the immediate contents of the current Ongoing directory in one horizontally scrolling strip,
      directories first, then Markdown files, all the same outer size. A **directory** is a coloured cartridge with a name plate; a Story directory (a numbered folder under
      `stories`) adds five **mock** stage lights, derived from which phase documents the mock tree holds, while ordinary directories show only counts and never progress; an
      empty directory is dimmed and cannot be entered. A **Markdown** module is a sheet with a few lines of stylized text. Clicking a directory shows its contents, clicking a
      Markdown module opens it in the display, and the breadcrumbs (`ONGOING 2 / v1 / stories / ...`) return to any parent. Scrolling is plain: a trackpad scrolls it sideways,
      a mouse wheel's vertical turns become sideways, a mouse can drag it, arrow keys step between modules. At the right of the breadcrumbs: the terminal toggle and, in a split, Swap.
    - **Controls** (the gear at the top right of the window, closed at first): window height %, ribbon height %, module width, height and spacing, theme and time of day, reset.
      A module is never taller than its ribbon can hold. Pure logic (regions, modules, stages, display state, the window's sun and moon) is unit-tested in `test/missionControl.test.ts`.
    Out of scope on purpose: an entrance animation, a docking system, more than one document or terminal, a detailed room interior, final polish.
  - **Themes**: every skin supplies a light and a dark palette (and light and dark chrome for the chips and the document window); the
    panel's Theme selector chooses light, dark, or system (follows the operating system live). Nothing but the skin's palette
    changes: structure, layout and behaviour are identical in both.
- **Two cities, one planet** (`#/04-two-cities`, `src/experiments/04-two-cities/`): a separate alternative that unifies Fundamental and Ongoing on **one** planet. It reuses
  the World layout wholesale (geometry, the planetary flip for entering a folder, breadcrumbs, building lights, empty folders, the document window, the Pastel Isometric skin,
  the day and night sky); the earlier Ongoing 1 and Ongoing 2 concepts stay in World layout untouched. Pastel Isometric only, no skin selector.
  - **Story v2/011 applied (2026-12-13).** The planet stands in the bottom-left corner, as Studio's does. The rocket of the version in development, the latest-release satellite, the fruit tree and the search kite stay with you; a developing version's hub carries the release button and its letter; **Record release** (mock) launches the rocket in stages; a released version's documents open read-only; shortcuts and search results open their place in one flip; terminals are Studio's own Porthole cloud. The tree and the rocket stand on the ground before Ongoing's sign and scroll with it (`meadow.ts`), and the way back hangs from the screen's left edge on two poles (`EdgeBackSign.tsx`). The persistent layer, the sequence and the quick jump are the Story case's files (`v2/011-version-release-and-archive/persistent.tsx` and beside it), used by both.
  - **Planet texture (experiment, 2026-12-13).** Slight meadows and specks fixed on the sphere (`planetTexture.tsx`), projected as the buildings are, so the planetary flip, the scroll and the journey between the cities are seen as the planet itself moving. The panel's "Planet texture" slider sets its strength (0 is off). Sandbox only; Studio's planet is unchanged.
  - **Live changes (the main workspace's experiment, 2026-12-11).** Two buttons stay in the sky at the top right (not in the controls panel): **+ Folder** adds a random folder, with a handful of documents, at a random place among the folders in view, and **− Remove** removes a random folder or Markdown file in view (never a city's sign or a mocked action). The tree of `cities.ts` changes in place (`liveTree.ts`), and the change is *shown*, not jumped to (`liveLayout.ts`): for an addition the entries before the place move up and those after it down, opening a gap, and the building rises in it from nothing to whole, a little past it for a moment; for a removal the building sinks into the ground and the rest close the gap. Every entry has a *pose* (a slot that may be fractional, and how much of its height stands) that is a pure function of the clock, so the foundation (`apps/studio/src/page/world/`) is untouched; it is only asked to place one entry at a given slot. The trees between the buildings are named for the entry before them, so a list that changes keeps its trees. The movement ends a half slot off the carousel's rest, which the page adds to the scroll position before the carousel settles. Nothing here is a Studio behavior yet.
  - **Touchpad feel between the cities (experiment, 2026-12-11).** A touchpad's inertia keeps arriving for a second or two after the fingers lift, which a mouse wheel never does; the foundation's gesture guard (`NavigationFeel`, all optional, Studio unchanged) now has three more things the controls panel tunes: a **pause that starts a new swipe** (`gap`); a **rise** (`rise`: a new swipe made inside the tail, with no pause, is seen as events this many times larger than the weakest of the last three, so it crosses without waiting for the tail to die); and what happens **after crossing**: the scroll ignored for a short time (`lockMs`) and then the swipe that crossed goes on scrolling the city it arrived in (`tail: "pass"`), instead of being swallowed until a pause (`"swallow"`, which froze a touchpad for as long as its inertia lasted). The push needed to cross is 50 px (the slider now goes down to 10). The panel also shows what the wheel really sends: the size of each event, the time between them and how long a swipe lasts.
  - **Two cities.** `knowledge/ongoing` and `knowledge/fundamental` are the root levels of two cities on the same planet (`cities.ts`). Each begins with an **entrance
    sign** carrying its name and, small beneath, its directory; its contents follow (folders are buildings, Markdown files billboards). Studio opens in **Ongoing**,
    whose buildings are the versions (a fictional `v1`..`v3` following the real layout). Fundamental is the existing mock tree.
  - **The version document.** Real RDD convention (DEVELOPMENT_METHODOLOGY.md, "Version Control Hub"): `knowledge/ongoing/<version>/<version>.md`, the same-named hub,
    beside `ISSUES.md`, `RELEASE-BLOCKERS.md`, `stories/` and an optional `fixes/`. It stands first in its version's level, drawn as the gallery's stamped permit with the version's state; clicking it
    opens the document. The version directory itself is the headquarters. The rocket and the satellite are persistent objects (above). The mock version states are in `stages.ts`
    (`v1`, `v1.1` released; the rest in development).
  - **Symbolic layer** (`symbols.ts` recognises, `symbolMap.ts` maps, `symbolShapes.tsx` draws, `architecture/` holds the geometry). An optional, additive layer that gives reserved RDD concepts
    their own object and changes nothing else. `classifyWorldEntry` looks only at an entry's id (its position), its name and whether it is a folder or a file: no document content, no parsing,
    mock data, only the current methodology. Anything it does not recognise, including all of Fundamental but its reserved `show-runners/`, keeps the generic symbol (folder: skyscraper, Markdown
    file: billboard, any other file: a small neutral marker with its extension), and a symbol that fails to draw falls back to the generic one, so nothing is ever hidden.
    | Concept (position in `knowledge/ongoing`, unless stated) | Object |
    |---|---|
    | the two cities | big entrance signs, labelled `ONGOING` and `FUNDAMENTAL` (never on screen together; the long push carries you across). Unchanged |
    | `<v>` (a folder named like `v1`, `v2.1`) | **headquarters**: a broad podium, two low outer wings, two taller inner wings, a central tower with a recessed upper tier, a violet gabled crown, a spire and pennant, and a columned portico at the foot. Stone, gold trim, violet roofs |
    | `<v>/<v>.md`, version in development | the **rocket** on its command hall (the existing concept, unchanged) |
    | `<v>/<v>.md`, version released | a **satellite**: a squat gold-foil body, two solar wings of two gridded blue panels each, a communication dish on a boom and a whip antenna, on a small cradle. The version is on its body |
    | `<v>/stories` | the **factory**: three connected brick production halls of different heights, a sawtooth roof over each (glazed faces), two tall round brick chimneys with smoke, large gates in the outer halls, tall industrial windows, a loading dock |
    | `<v>/stories/000-<name>` (Story 000, the migration) | a **cargo terminal**: stacked corrugated containers in two rows, a low warehouse with dock doors, a portal gantry crane with girders, a trolley and a container swinging on its cables. Not an ordinary Story: no floors |
    | `<v>/stories/<NNN>-<name>` | a **skyscraper under construction** of five floors, one per mandatory stage; see below |
    | `<S>/<S>.md` | the **control console**: one cabinet with six round lamps (Specify, Plan, optional Sandbox, Tasks, Implement, Reconcile), a gold header light bar, and a mast with a dish. Each lamp shows its stage's state; an unused Sandbox is an empty dashed socket |
    | `<S>/01-spec.md` | a **target monument**: a thick disc of concentric rings on a pedestal and raking legs, an arrow in it |
    | `<S>/02-plan.md` | an architect's **drafting station**: an inclined timber table with legs, a blueprint with its drawing, a parallel rule and compass, rolled drawings on the floor, a plan tube |
    | `<S>/02b-sandbox-notes.md` | a **glass laboratory**: translucent walls on a steel frame round a workbench carrying a flask, a beaker and a glowing prototype, a vent hood and pipe on the roof. Exists only where the document does |
    | `<S>/03-tasks.md` | a **construction checklist station**: a freestanding yellow steel frame under a hard hat holding a checklist board; each parent slice (mock data in `stages.ts`) is a row, a done slice carries a physical green tick bolted in front of it, an open one an empty socket; no slice data: blank rows |
    | `<S>/03-implementation-log.md` | a **construction journal**: an open book on a timber workbench, a page stack either side of a raised spine with layered edges, entries written on both pages, a ribbon and a pencil |
    | `<S>/04-reconcile.md` | an **inspection certificate** in a gold frame on a stepped stone presentation stand with a pediment; the gold seal with a green tick appears only when the Reconcile stage is completed in the mock data, awaiting approval shows an unstamped seal ring, anything else an empty dashed seal place |
    | `<v>/ISSUES.md` | a **civic notice board**: two timber posts under a little roof, a cork board with pinned notices, a counter plate with the number of open Issues (mock data), an amber lamp. A clean registry shows 0; an unavailable one shows a dash, never 0 |
    | `<v>/RELEASE-BLOCKERS.md` | an **emergency warning beacon**: a heavy plinth and plant room, a tapering steel lattice tower, a lamp housing and lamp. Open Release Blockers (mock data): red lamp pulsing gently with two slowly turning cones. None: dark and inactive. Unavailable: a pale lens in a dashed ring. No gate, bar or barrier |
    | `@action/new-story/<v>` (end of an in-development version's `stories/`) | the **New Story** action (mock): a translucent ghost building, dashed edges and five dashed floor lines, an unbuilt foundation outline with rebar stubs, a plus across its front. Not a file or folder; clicking shows a notice, nothing is executed |
    | `@action/new-version` (end of Ongoing's root level) | the **New Version** action (mock): an empty launchpad: a launch table on braced legs, a plus-shaped flame trench with four open clamps and nothing on it, an empty red service tower. Same notice behaviour |
    | `<v>/fixes` | the **repair workshop**: a low pale-steel shed with two big roller garage doors (one shut, one open on a vehicle lift), a monitor roof with a glazed clerestory, an exhaust stack, a turbine vent, a duct and a gear on the ridge, and on the apron a workbench with a vice and tools, a tool chest and an engine hoist |
    | `<v>/fixes/<problem>` (a documented Fix workspace) | a **repair bay**: an open service bay on a platform with a yellow edge, a half-height back wall with a tool rack, a canopy on two posts with a work lamp, and a vehicle lift (two columns, carriages) holding a raised car with its wheels hanging, a tool cart |
    | `show-runners/` directly inside Fundamental | the **observation tower**: a base hall, two splayed legs, a slim shaft with slit windows, a flared skirt under a wide glazed cabin with a gold balcony, a radar mast and bar and a red beacon |
    | any other `.md` (including `research-notes.md`, decision documents and proposals) | billboard |
    | any other file | a small neutral marker showing its extension; clicking it opens nothing, because it has no document to show |
    **Geometry, not decoration.** Every object above is built from its own solids with the small kit in `architecture/kit.tsx` (boxes, extruded profiles, cylinders, discs, members), in the world's fixed
    oblique camera: an object is modelled in its own frame (x up along it, y across, z into the picture) and drawn through one transform, so it turns and foreshortens with the planet exactly like a
    building does; the extruded faces it shows follow from the world's one extrusion vector. Nothing is a generic building with an icon, a recolour or a bar added: remove the label and a factory is
    still a factory. Colours are in `architecture/palette.ts` (light and dark, blended by the time of day like every palette), the objects in `headquarters.tsx`, `satellite.tsx`, `factory.tsx`,
    `site.tsx`, `terminal.tsx`, `workshop.tsx`, `tower.tsx` and `documents.tsx`. Windows and doors light on selection by the same rule as the generic building (and stay dark for an empty folder);
    each object has an invisible hit area, so the whole of it, crane lattice included, opens, enters or selects. A **document** object shows its filename on a plaque beside it and a soft halo when
    selected or open. Specialised objects stand at least as tall as they need to be read (`*Dims` in each file), whatever their folder's size.
    **A Story's floors** (`stages.ts`, `architecture/site.tsx`). The five mandatory stages are five floors, bottom to top: Specify, Plan, Tasks, Implement, Reconcile (the optional Sandbox is never a
    floor). Each floor is built to the state of **its own stage**, taken from explicit mock data, never inferred from a later stage or from which documents exist:
    | State | The floor |
    |---|---|
    | not started | exposed steel only: four corner columns, perimeter beams and cross-bracing; no slab, no walls |
    | in progress | a slab and the steel frame, a brick wall part built in stepped courses, rebar standing out of the unfinished stretch, bricks stacked ready |
    | awaiting approval | walled in raw concrete with the openings cut but unglazed, scaffolding up the front and a blue pennant: built, awaiting the inspector |
    | completed | a finished floor: painted walls, glazed windows that light when the Story is selected, a cornice |
    The building always keeps its final height (five floors that narrow a little as they rise). While any floor is unfinished a **tower crane** stands beside it, a steel beam on its hook; a finished
    Story has no crane, no framework and a crown on its roof. A Story with **no stage information** is a neutral tarp-wrapped scaffold of five covered levels, with its crane: nothing is claimed as
    built. There is no bar, percentage, strip or badge anywhere: the building is the indicator. A Story's name lies beside it (not over it), and a repair bay's beyond its roof (`architecture/labels.ts`).
    The mock Ongoing tree gains a Story 000 in `v1`, sandbox notes in two Stories, a Story with no stage data (`v2/009`), the states and one non-monotonic Story in `stages.ts` (Tasks completed while Plan is
    back in progress), a few non-Markdown files, an `architectural-direction.md`, an unrecognised `scratch` folder and `CHANGELOG.txt` in `v2` to show the fallback; Fundamental gains `show-runners/`
    (added in `cities.ts`; the shared World-layout tree is not touched). Only this concept (`04-two-cities`) changed; the shared pieces in `03-world-layout` are imported, not modified. Tested in
    `test/symbols.test.ts` and `test/architecture.test.ts`.
    **Architecture gallery** (`#/05-architecture-gallery`, listed on the index): one flat inspection scene, no navigation. Every reserved concept, in every state it can be in (the five Story
    states, the three certificate states, the three registry states of both notice board and beacon, both actions), drawn by the same code the city uses (left) beside the generic skyscraper or
    billboard an unrecognised entry gets (right). Controls: theme, selected (lit), angle (tilts every object like the planet's curve), zoom, and a text filter.
    Thirteen objects are redrawn here and, through `05-architecture-gallery/chosen.tsx`, in Two cities and in the Story v2/011 case, but not in Studio (the current-version rocket and its launch, `rocket.tsx`, and the search sail are shared with the case in the same way): the version headquarters (`headquartersBuilding.tsx`), version hub (`versionHubBoard.tsx`), Story hub (`storyHubBoard.tsx`), plan (`planBoard.tsx`), sandbox notes (`sandboxEasel.tsx`), tasks (`tasksBoard.tsx`), implementation log (`journalBoard.tsx`), reconcile document (`certificateBoard.tsx`), Issues (`issuesBoard.tsx`), Release Blockers (`blockersBoard.tsx`), `fixes` folder (`repairShop.tsx`), one fix workspace in it (`patchedHouse.tsx`) and `show-runners` folder (`lookoutBuilding.tsx`).
  - **City-to-city travel** (`track.ts`, `index.tsx`). There is one scroll axis along the arc: Ongoing's root level, then open country, then Fundamental's. The country between them is
    longer than TWO halves of the visible arc, so the two cities are never on screen together, not even mid-journey (unit-tested for many viewports and geometries; measured per frame in
    the browser). At the end of a city, a deliberate push carries the carousel the whole way in one long, heavy movement (slow to leave, fast through the open country with trees going
    by, a long glide in; default 200 ms, adjustable), arriving at Fundamental's sign, or back at Ongoing's last item. Same 2D scrolling direction as everywhere; no horizon flip, no
    second planet, no crossfade. It happens only at a city's **root level**, never in nested directories. The guard against accidents: a push beyond an edge counts only if it belongs to a gesture that
    began after the carousel had settled there (the inertia tail of the swipe that carried it to the end is ignored, as is the tail of the swipe that started a journey); it must add up to
    a threshold (default 50 px of wheel or drag, adjustable); the edge stretches like rubber while pushed and springs back if it does not cross; after a journey the same swipe cannot scroll
    the new city; a held key never counts, a second press does; there is nothing beyond the first and last city (only a short stretch).
  - **Nested directories** use the existing flip, unchanged, in both cities; the breadcrumb's first chip is the city.
  - **The terminal is a cloud, one cloud per terminal** (the same `TerminalCloud` component Studio draws every terminal with, reached through the `studioTerminal.ts` bridge; the polish of 2026-12-11).
    The dashed placeholder cloud with a plus in the sky is **always there**, and every press of it **spawns a new mock terminal in a cloud of its own**, which swells out of the placeholder, point by
    point, into a large organic cloud, starts below the placeholder and a little down and to the right of the clouds before it, and comes to the front. There is no window: the cloud's silhouette is the
    frame and background, and **nothing stands above the terminal**. `cloudShape.ts` makes the outline: a soft core shape cut into uneven lobes that stand shallowly proud of it (fuller on top, nearly
    flat underneath, different each, seeded), so it reads as cloud and not scalloped plate; every outline has the same number of points so any two can be blended. The production emulator on its own mock
    shell (`exit` closes just that terminal) sits in the cloud's middle with a transparent background, so no rectangle shows; its top and bottom edges dissolve under a shallow gradient mask (sliders for
    both), with room kept under the last row so the line being typed and the cursor stay clear. The only control is a small close puff on the cloud's upper right; a cloud is moved by its body and resized
    from its rim, and a closed one disappears at once. The panel's sliders for the transformation, the placeholder's place and width and the text fade apply to every cloud.
  - **Time, season and light follow the real clock and calendar** (the polish of 2026-12-11; `look/sky.ts`, `look/season.ts` and `motion/useClock.ts` of the foundation, the same as Studio's). There is no theme
    selector, no time-of-day slider and no season switch: the sun and the moon stand where the user's clock puts them (renewed every minute), the **day is as long as the date makes it** (about 15.4 hours at
    the summer solstice, 8.6 at the winter solstice, centred on noon, at a fixed latitude of 45 degrees north, no location asked), the **season is the calendar's** (northern hemisphere, crossfading over the
    three days either side of the first of March, June, September and December) and the page is **light by day and dark by night**. A season changes what a season would: the sky's tint, the ground
    (snow-white in winter, fresh green in spring, golden in autumn), the trees (a third of them are a second kind: blossom, gold, or frosted), and in winter the snow lying on roofs, sign tops and trees.
    Buildings keep their own colours so the world stays itself. Every season has a light and a dark palette, so the time of day blends inside any of them. The one Sandbox-only tool is the panel's **"Clock"**,
    a date and time that overrides the real clock so that another season or hour can be looked at (Studio has no such control). The earlier concepts in World layout keep their own controls.
  - **Ground and trees** (the same polish, in the foundation, so every concept that draws the Pastel Isometric skin shares it): the planet's grass runs back, up and to the right, up to 44 px beyond its rim,
    so buildings stand on the ground and not beside its edge; and trees are planted by seeded chance in six kinds of nearly one height (none, or two to four at a spot, some in front of the buildings and some
    behind them) instead of one per gap.
  - **The theme pill (Story v3.1/007, mock)**: at the top right, left of the launcher, it keeps the city light (always midday), dark (always midnight) or with the clock (Auto, the start). Its files are in
    `theme/`: `light.ts` (which hour is shown, and the way between two), `useLight.ts` (the change), `place.ts` (where the pill stands), `ThemePill.tsx`, and `StudioTop.tsx`, stand-ins for Studio's pills and launcher.
    The panel's section "Theme switch" offers the variants, the launcher's states, window widths of 1440, 900 and 480 px, the length of the change and reduced motion. Nothing is remembered.
- **Blank canvas** (`#/00-blank-canvas`): an empty full-window surface.
- **Mock data** (`#/01-mock-data`): the fictional project as plain text.
- **Art directions** (`#/02-art-directions`): eleven unrelated visual styles shown as one skyscraper each, for comparison only
  (click a sample for full window, Esc to return). No style is chosen.

An experiment is a module with two exports:

```tsx
import type { ExperimentMeta } from "../../shell/types.js";

export const meta: ExperimentMeta = { title: "My experiment", description: "one line for the index" };
export default function MyExperiment() {
  return <div />;
}
```

Inside an experiment the window belongs entirely to it (no frame or toolbar). Go back with the corner link or the browser's Back button.

## Atmospheric Command Composer (`#/06-command-composer`)

A visual exploration, not a Story stage, and nothing in it is approved. It compares nine concepts for the composer of `/rdd-specify` around **one** mock form and
state (`form.tsx`): the Story v2/010 composer (layout A) as the baseline, and Command Cloud, Sky Pennant, Kite, Paper Airplane, Sky Lantern, Weather Panel,
Constellation and Mission Control. Each variant (`variants.tsx`) sets only its silhouette, drawing, arrangement and transition; every silhouette blends point by point
into the slim terminal cloud kept in Two cities' folder, which is used unchanged. Nothing is run. The panel switches variants and themes, dispatches, replays, resets, slows
the transition and simulates reduced motion. A separate [design note](src/experiments/06-command-composer/NOTE-markdown-viewer.md) keeps the folded-paper idea for
the Markdown viewer.

## Story actions board (`#/07-story-actions-board`)

An exploration, nothing approved: the Story-level command control as a small lamp-lit board in a mock Story level that says only "Story actions", and unfolds
into the Construction Board at a readable size: six actions, their recorded states and a Run for each, offered or not by the gates the stage Skills already
state. The board and its rules now live with the Story v2/010 case (`StoryActionsBoard.tsx`, `storyActionRules.ts`), where it stands in every Story level; this
case draws that same component. It only selects a command: Run folds the board back, then the Paper Flight composer of the Story v2/010 case comes out of it, through
the same code (`commandComposer.tsx`, `useCommandFlight.tsx`). A press outside the unfolded board or Escape folds it back. Nothing is run.

## Planet placement (`#/08-planet-placement`)

An exploration, nothing approved: one slider walks the planet's centre round all four sides of the screen, another brings it from today's distance outside
the border up to the border (the planet keeps its size), on
mock Ongoing and Fundamental levels. The world is laid out as for the left side and turned as a whole; the sky, sun and moon stay in screen coordinates.

## Rules

- **All experimental code stays inside `apps/sandbox`.** Production Studio, Core, the methodology, Story artifacts and
  Fundamental knowledge are not touched by experiments.
- **Mock data only.** Never read a real project from here.
- **The visual foundation is Studio's, not the Sandbox's (Story v2/007).** The reusable drawing and behavior (the planet and sky, the palettes and seasons, every object and its states, navigation, the windows, the cloud, the scheduler) live in the presentation package's internal foundation (`packages/presentation/src/foundation/`, entry `@rdd-toolkit/presentation/foundation`, since Story v3/005; before that `apps/studio/src/page/world/`) and are imported through ONE bridge, `src/world.ts`; no experiment imports it any other way, and nothing in production ever imports the Sandbox (a guard). The Sandbox keeps what is experiment-only: the mock tree and lifecycle data (`cities.ts`, `stages.ts`), the mock classification and its adapter (`symbols.ts`, `symbolMap.ts`, `symbolShapes.tsx`, which turn an entry and its mock state into a `WorldObject`), the tuning panels, the time-of-day slider, the mock document and shell, the "simulate a scene failure" control, and the historical concepts and skins. Change how a shared object, window or movement looks or behaves in the foundation (that is a visual decision, the Product Owner's), not here.
- **Two read-only exceptions: the Markdown viewer and the terminal emulator.** To judge production components inside the visual
  world, the World layout imports server-independent pieces of Studio, each through ONE bridge file:
  `src/experiments/03-world-layout/documents/studioViewer.ts` (Story v2/005: `renderModel`, `Preview`, `SourceEditor`, and the viewer's
  own rules from `studio.css`) and `src/experiments/03-world-layout/terminal/studioTerminal.ts` (Story v2/004: `createXtermPort`, the
  xterm.js adapter with its safe links, focus escape and ANSI palettes, plus how it learns the theme). Nothing under `apps/studio` is
  modified, and no Studio server, protocol, process or filesystem is used (the shell behind the emulator is a mock). Remove a bridge
  file's imports and only that window stops working, nothing else.
- **No rendering library is installed on purpose** (the technology is undecided). React 19 and Vite are the only
  dependencies. Adding a library (a 3D, canvas, animation or font package) is done with
  `npm install <package> -w @rdd-toolkit/sandbox`; note that this updates the repository's root `package-lock.json`,
  so decide that deliberately.

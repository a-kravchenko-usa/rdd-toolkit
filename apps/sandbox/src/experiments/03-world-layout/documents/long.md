# Studio handbook (long sample)

This is a deliberately long sample document, used to test vertical scrolling inside the floating document window. It is **mock content**: many billboards in the world share it, and only the filename shown on the billboard differs. Everything below is fictional.

The handbook has twelve sections. Each one mixes headings, paragraphs, lists, tables and code blocks, so the renderer is exercised with the same constructs real knowledge documents use.

## 1. Orientation

Studio shows a project's fundamental knowledge as a world. Folders are buildings, Markdown files are billboards, and the planet is the surface they stand on. You move through the world by scrolling along the planet's arc, and you enter a folder by clicking its building.

Three ideas carry most of the experience:

1. **Structure is separate from style.** Where things stand is decided once; how they look is decided by a skin.
2. **Navigation is spatial.** Entering a folder turns the planet; it does not swap a list for another list.
3. **Reading stays calm.** A document opens in a floating window and never moves the world underneath.

### 1.1 Vocabulary

| Term       | Meaning                                              |
| ---------- | ---------------------------------------------------- |
| Building   | a folder; windows light up when it is selected       |
| Billboard  | a Markdown file; the filename is on its panel        |
| Planet     | the surface everything stands on                     |
| Skin       | one complete visual treatment of the same structure  |
| Carousel   | scrolling buildings and billboards along the arc     |

### 1.2 What is not here

- No factory, rockets or satellites yet.
- No seasonal effects and no dark mode.
- No real filesystem: this sample is mock data.

## 2. Moving around

The carousel moves buildings and billboards along the planet's arc. The planetary turn is a different movement: it happens when you enter a folder or go back up.

### 2.1 Carousel

Use the mouse wheel, drag the world, or press the arrow keys. `Home` and `End` jump to the first and last item.

```text
wheel / drag      scroll along the arc
ArrowUp / Down    step one item
Home / End        first / last item
```

### 2.2 Entering and leaving folders

Click a building that has a door. The planet turns toward you, the current level swings out of sight, and the next level comes round from behind the horizon. Click a chip in the breadcrumb to go back; the turn plays in reverse.

- A folder with a door has subfolders, Markdown files, or both.
- A folder with no door and unlit windows is empty.
- Leaving a folder remembers where you were scrolled to.

### 2.3 Selection

The selected folder is the most recently hovered one. It stays selected while you scroll. Clicking is a separate action.

## 3. Reading documents

Click a billboard and a window opens over the right-hand part of the world. The world does not move, shrink or reflow. The window floats above everything, including long buildings that reach into its area.

### 3.1 The window

- It shows the filename in its title bar.
- It scrolls independently of the world.
- Clicking another billboard replaces the content and returns to the top.
- The close button dismisses it completely.

### 3.2 Preview and Source

The window can show the document rendered, or its Markdown source. The source view is an editor, but nothing is saved anywhere: edits live in memory for the session and are forgotten on reload.

```ts
type Mode = "preview" | "source";

function nextMode(mode: Mode): Mode {
  return mode === "preview" ? "source" : "preview";
}
```

## 4. Geometry

Everything on screen comes from one small piece of maths.

### 4.1 The planet

The planet is a very large circle whose centre lies far to the left of the screen. Only a shallow arc is visible, which is enough to read it as a planet without wasting space.

| Parameter     | Effect                              | Typical     |
| ------------- | ----------------------------------- | ----------- |
| Edge depth    | how far the planet pokes in         | 100–200 px  |
| Radius        | how flat the visible arc looks      | 1200–2500   |
| Spacing       | distance between neighbours         | 60–90 px    |

### 4.2 Buildings and billboards

A building grows outward from the surface along the radial direction. A billboard is a pole with a panel: the panel is attached to the pole by its *shorter* side, so its longer side points away from the planet and gives the filename room.

```json
{
  "kind": "file",
  "name": "architecture-overview.md",
  "pole": 36,
  "panel": { "length": 190, "thickness": 34 }
}
```

### 4.3 Depth without a 3D engine

The camera never moves. Depth comes from four cheap cues:

1. foreshortening as a level turns toward you;
2. drawing the planet between the far and near objects;
3. thickness that scales with depth;
4. labels that fade as their object turns away.

## 5. Skins

A skin decides only how placed things look. It cannot move, add or remove anything.

### 5.1 The contract

A skin provides the sky, the terrain, optional environment props, one drawing for a building, one for a billboard, and one for a label.

```ts
interface WorldSkin {
  background(ctx: SceneContext): ReactNode;
  terrain(ctx: SceneContext): ReactNode;
  building(item: Placed, ctx: SceneContext): ReactNode;
  billboard(item: Placed, ctx: SceneContext): ReactNode;
}
```

### 5.2 Adding a skin

- [x] Implement the contract.
- [x] Register it in the skin list.
- [ ] Decide whether it needs its own window frame.
- [ ] Decide how a billboard reads in it.

### 5.3 Reading comfort

Whatever the style, a name must stay readable. Dark text on a light plate, or light text on a dark plate, with plenty of contrast, beats clever lettering.

## 6. Mock data

The world is built from a mock tree. It is several levels deep and has folders of very different sizes.

### 6.1 Shape of the tree

```yaml
fundamental:
  architecture:
    components:
      - world-renderer
      - document-viewer
  design-system:
    skins:
      - pastel-isometric
```

### 6.2 Files

Markdown files appear at every level. Each one is assigned one of two sample documents when the page loads, and keeps it until you reload.

| Sample | Length  | Used to test        |
| ------ | ------- | ------------------- |
| short  | a page  | basic rendering     |
| long   | several | vertical scrolling  |

## 7. Markdown features exercised here

This section exists to give the renderer something to chew on.

### 7.1 Inline formatting

Plain text, *emphasis*, **strong emphasis**, ***both***, ~~strikethrough~~, `inline code`, and a [link to an example page](https://example.com/world). Raw HTML such as <b>this</b> is shown as text, not interpreted.

### 7.2 Lists

Unordered:

- first
- second
  - nested one
  - nested two
    - deeper still
- third

Ordered:

1. prepare
2. build
3. verify
4. release

Tasks:

- [x] write the sample
- [x] render it
- [ ] scroll it
- [ ] read it comfortably

### 7.3 Quotes

> Keep the world calm. Let the documents be the loud part.
>
> > Nested quotations are fine too.

### 7.4 Code in several languages

```bash
# start the sandbox
npm run dev -w @rdd-toolkit/sandbox
```

```json
{
  "name": "world-layout",
  "version": "0.0.0",
  "private": true
}
```

```css
.billboard-panel {
  border-radius: 6px;
  background: #fdf1e8;
  color: #3d405b;
}
```

```diff
- selected = centred
+ selected = hovered
```

### 7.5 A wider table

| Folder              | Files | Subfolders | Windows when selected |
| ------------------- | ----: | ---------: | :-------------------- |
| fundamental         |     2 |          8 | lit                   |
| ongoing             |     1 |          3 | lit                   |
| legal               |     0 |          0 | stay dark             |
| archive             |     1 |          2 | lit                   |
| internationalization|     2 |          0 | lit                   |

---

## 8. Illumination

A building is a place; windows are its pulse. When a building is selected and has something inside, its windows light up in three waves a fraction of a second apart. When the selection moves away, they go out together.

### 8.1 Empty folders

An empty folder has neither subfolders nor Markdown files. Its windows stay dark even when selected. There is no badge and no icon: the absence of light says it.

### 8.2 Doors

A door at the base of a building means "you can go in". Empty folders have no door.

## 9. The planetary turn

When you enter a folder, the planet turns about its vertical axis by a fixed angle.

### 9.1 Parameters

| Parameter     | Default | Notes                              |
| ------------- | ------- | ---------------------------------- |
| Duration      | 1600 ms | slower is easier to study          |
| Rotation      | 75°     | between two levels                 |
| Depth cue     | 0.2     | 0 = flat                           |
| Label fade    | 14°     | from the limb                      |
| Longitude     | 15°     | surface lines that sweep           |

### 9.2 Reading the turn

Watch the longitude lines on the planet: they sweep left when you go in and right when you go back. The next level rises over the horizon while the current one swings away.

## 10. Accessibility notes

- Every control has a visible label.
- Motion can be slowed or removed by changing the duration.
- Colour is never the only carrier of meaning; the door and the lit windows are shapes.

### 10.1 Keyboard

All navigation has a keyboard equivalent. The document window can be closed with its close button.

## 11. Open questions

1. How should a billboard look in skins that have no signs?
2. Should the window remember its position?
3. Should folders list their files first or last?
4. How many billboards per level before the carousel feels crowded?

### 11.1 Next steps

- Try three more levels of nesting.
- Try a folder with a hundred files.
- Try a very long filename.

## 12. Appendix

### 12.1 A long list

- alpha
- bravo
- charlie
- delta
- echo
- foxtrot
- golf
- hotel
- india
- juliet
- kilo
- lima
- mike
- november
- oscar
- papa
- quebec
- romeo
- sierra
- tango

### 12.2 Closing

That is the whole handbook. If you reached this line by scrolling inside the window, the world underneath did not move, and that was the point.

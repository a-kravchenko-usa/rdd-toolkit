# 003-markdown-rendering-and-visual-experience — Technical Plan

Revision 2, 2026-12-16. Revision 1 was approved by the Product Owner on 2026-12-16. Revision 2 is the post-Sandbox update the Product Owner directed with the approval of the visual direction: it adds the approved visual requirements ([section 4.6](#46-approved-visual-requirements)), makes section 4.3 exact and extends the verification. Architecture, scope and boundaries are unchanged. Plans [01-spec.md](./01-spec.md) Revision 3.

## 1. Summary

The Story has two deliverables, separated by a Product Owner decision:

1. **The Sandbox: a visual laboratory** ([section 3](#3-sandbox-architecture)). One HTML file inside this Story's directory, opened by double-click. It shows the current rendering and an adjustable candidate side by side, on real and synthetic documents, in light and dark, at any window width. Its output is one approved set of visual values.
2. **The production change** ([section 4](#4-production-design)), made later. Five small changes to Studio's own render model and Preview component, plus the Preview stylesheet with the approved values. No new dependency, no server change, no protocol change, no persisted state.

**State on 2026-12-16: the Sandbox is completed and a visual direction is approved** ([Sandbox notes](./02b-sandbox-notes.md)).

Nothing in this plan is executed before its gate: the Sandbox needs this plan approved, Tasks need the Sandbox approved, and Implement additionally needs [v3/002](../002-openai-codex-integration/002-openai-codex-integration.md) complete and this Story revalidated against the result.

## 2. Feasibility evidence

Checked on 2026-12-16 with throwaway scripts outside the repository. No file of the project was created or changed by these checks.

| Question | Check | Result |
|---|---|---|
| Can a self-contained Sandbox render with the real production code (OQ-P1)? | Built one HTML file with the Vite already installed for Studio, importing the unmodified `markdown.ts`, `Preview.tsx`, `studio.css`, `palette.ts` and `tokens.ts`. Opened it from `file://` in headless Chrome with [v2/012's Tasks document](../../../v2/stories/012-studio-integration-and-verification/03-tasks.md) | **Yes.** 845 KB, no server. Two iframes rendered it at 300 px light and 640 px dark, with the production colors and 15 px text, all 46 checkboxes and the current bullet-beside-checkbox defect. Rendering took under 40 ms per pane |
| Can tight and loose lists be told apart correctly (OQ-P2)? | For every Markdown file under `knowledge/`, compared the paragraph count produced by the rule in [section 4.1](#41-render-model-tight-lists) with the paragraph count in `micromark`'s own HTML output | **Exact agreement on all 249 files** (3,365 lists). 95.8% of those lists are tight, and Studio draws every one of them loose today |
| Is anything in the delivery environment going to constrain the design? | Read the page's [response headers](../../../../../apps/studio/src/server/headers.ts) and the existing Preview guards | **Yes, three things.** The CSP is `style-src 'self'; img-src 'self'`, so there can be no inline style attributes and no `data:` images. The guards forbid `<svg>` in Preview output. A custom checkbox must therefore be drawn with plain CSS |

Safari was not part of these checks. See risk R-2.

## 3. Sandbox architecture

### 3.1 Principle

The left pane must be what Studio does today, and the right pane must be what Studio *could* do tomorrow. So the two panes differ in exactly three inputs and share everything else.

```text
                      the same document text
                                |
              +-----------------+------------------+
              |                                    |
        BASELINE PANE                        CANDIDATE PANE
   production markdown.ts               Story-local copy of markdown.ts
   production Preview.tsx               Story-local copy of Preview.tsx
   production studio.css                production studio.css
   (imported from apps/studio,            + candidate.css
    unmodified)                           + current control values
              |                                    |
              +-----------------+------------------+
                                |
                shared by both, from production:
          color tokens (palette.ts, tokens.ts), syntax highlighting,
          window body styles, width, light or dark
```

- The **baseline** imports the production files directly. It is not a recreation, so it cannot flatter or misrepresent the current state.
- The **candidate** uses copies of the two files that will change in production, carrying only the structural changes of [section 4](#4-production-design). What is approved here is therefore already shaped like the production change.
- Each pane is its own **iframe**, so Studio's global styles apply as they do in the real page and the laboratory's own controls cannot leak into the document.

### 3.2 Directory layout

Everything is under this Story, per the approved exception to `apps/sandbox/`.

```text
003-markdown-rendering-and-visual-experience/
  sandbox/
    index.html            the built laboratory; double-click to open
    build.mjs             rebuilds it: node sandbox/build.mjs
    README.md             how to open, use and rebuild it
    src/
      lab/                controls, panes, presets
      candidate/          markdown.ts, Preview.tsx, candidate.css
    fixtures/
      real/               copies of real documents, with source path and SHA-256
      synthetic/          edge-case documents
  02b-sandbox-notes.md    decisions, iterations, the approved values
```

The build uses the Vite and React already installed for Studio. It installs nothing, edits no configuration and writes only inside `sandbox/`. No production package imports anything from it, and it is not part of the distributed Toolkit.

### 3.3 Exploration capabilities

```text
+------------------------------------------------------------------------------+
|  Document: [Tasks: v2/012 ▾]   Width: [300] [Default] [Wide]  ◀━━●━━▶  572px |
|  Appearance: [Light] [Dark]    View: [Side by side] [Candidate] [Flip]       |
+---------------------+---------------------+----------------------------------+
|  CURRENT            |  CANDIDATE          |  Start from                      |
|                     |                     |  [GitHub] [VS Code] [Notion]     |
|  •  ☐               |  ☑ 1. Codex in a    |  [Studio]    modified: 3 values  |
|                     |     new project     |                                  |
|     1. Codex in a   |  │ Scope: A regis-  |  ▸ Density and spacing           |
|     new project     |  │ tered integr...  |  ▸ Typography                    |
|                     |  │ ☑ 1.1 Close the  |  ▾ Lists and nesting             |
|     ◦  Scope: A     |  │   test environ-  |     Indentation   ━━●━━  1.6em   |
|     registered ...  |  │   ment           |     Guides        [Line ▾]       |
|                     |  │ ☐ 1.2 Capture    |     Parent weight [Semibold ▾]   |
|     ◦  ☐            |  │   the baseline   |  ▸ Checkboxes                    |
|                     |                     |  ▸ Completed tasks               |
|        1.1 Close    |  ☐ 2. Add and       |  ▸ Headings                      |
|        the test ... |     complete        |  ▸ Line length                   |
|                     |                     |  ▸ Links, code, tables           |
|                     |                     |  [Save as…] [Copy settings]      |
+---------------------+---------------------+----------------------------------+
```

The sketch shows the arrangement and what the controls do. It does not propose a look.

#### Adjustable parameters

Every parameter is independent, applies instantly, shows its current value and can be reset on its own.

| Group | Parameter | Range or choices | Settles |
|---|---|---|---|
| **Density and vertical spacing** | Line height | 1.3 to 1.9 | OQ-S5 |
| | Space between list items | 0 to 0.75 em | |
| | Space between paragraphs and blocks | 0.4 to 1.5 em | |
| | Space above a section heading | 0.8 to 3 em | |
| **Typography** | Body font size | 13 to 19 px | OQ-S5 |
| | Body typeface | System sans, Studio rounded, Serif | |
| | Heading typeface | Same as body, Studio rounded | |
| **List indentation** | Indent per level | 1 to 2.5 em | OQ-S4 |
| | Bullet style | Disc, small dot, dash; same or different per level | |
| **Nesting guides** | Guide | None, hairline, soft rail, tinted block | OQ-S4 |
| | Guide applies to | All nested lists, or only under task items | |
| | Guide strength | 0 to 100% | |
| | Emphasis of a parent item with children | None, semibold, semibold with space above, separator | |
| **Checkbox appearance** | Shape | Native, square, rounded square, circle | OQ-S2 |
| | Size | 12 to 20 px | |
| | Checked fill | Studio accent, sage green, text color, outline only | |
| | Unchecked outline strength | Light to strong, with a live contrast reading | |
| **Completed-task presentation** | Text of a done item | Unchanged, muted, struck through, muted and struck through | OQ-S3 |
| | Muting strength | 0 to 60%, with a live contrast reading | |
| | Applies to | The item's own line only, or its children too | |
| **Heading hierarchy** | Scale between levels | 1.05 to 1.35 | OQ-S1 |
| | Weight | 500 to 800 | |
| | Rule under headings | None, H1, H1 and H2 | |
| | Heading color | Text color, Studio indigo, Studio accent | |
| **Maximum readable line length** | Text measure | 55 to 120 characters, or unlimited | OQ-S6 |
| | Tables and code | Held to the measure, or free to use the full width | |
| | Position in a wide window | Left, centered | |
| **Links, code, tables** | Link outcome words | As today, smaller and muted, small pill | OQ-S7 |
| | Inline code | Plain, tinted, tinted with border | |
| | Code blocks | Tinted, bordered, both | |
| | Tables | Full grid, horizontal rules, zebra rows; cell padding | |
| | Blockquote | Bar, tinted, bar and tinted | |

Every parameter responds to Markdown structure only (BR-004). There is no control for "Scope lines" or "Verify lines", because no such style can ship.

#### Starting directions

A direction is a named set of values for all the parameters above. Choosing one fills in every control, and refining continues from there.

| Direction | Starting character |
|---|---|
| **GitHub-inspired** | 16 px, compact lists, rules under H1 and H2, bordered tables with zebra rows, no nesting guides |
| **VS Code-inspired** | 14 px, utilitarian and dense, horizontal table rules, plain inline code, square checkboxes |
| **Notion-inspired** | Airy, no heading rules, larger rounded checkboxes, muted struck-through completed items, tinted inline code |
| **Studio** | Our own: rounded headings, accent checkboxes, soft nesting rails, parent tasks set apart, a moderate measure, the pastel palette used deliberately |

All four use Studio's existing color tokens, so each is compared as it would actually appear inside Studio.

#### Working with it

- **Compare.** Side by side with synchronized scrolling; candidate alone at full width; or *Flip*, which swaps current and candidate in place with one key, the easiest way to see a small difference.
- **Window width.** Presets for the 300 px minimum, the default document window and a wide window, plus a slider. Both panes always share the width.
- **Appearance.** Light and dark switch both panes. A direction is not ready for approval until both have been looked at.
- **Grayscale.** One toggle, to check that task state does not depend on color (AC-005).
- **Keep a combination.** *Save as* stores a named set of values to return to. *Copy settings* produces a short text block that reproduces the view exactly; it is how an approved choice is handed over and recorded.
- **Reset.** Any single value, any group, or everything back to the starting direction.

### 3.4 Documents in the laboratory

Real documents are **copies**, taken from released V2 Stories because those no longer change. Each copy records its source path and SHA-256. The originals are only read.

| Document | Source | Why this one |
|---|---|---|
| Tasks | `v2/012` `03-tasks.md` | 46 task items, parent slices with nested sub-slices, tables |
| Specification | `v2/011` `01-spec.md` | Long requirements prose with many tables |
| Plan | `v2/013` `02-plan.md` | Table-heavy, with fenced code |

Synthetic documents cover what real ones do not show reliably:

| Fixture | Contents |
|---|---|
| Lists | Tight and loose, a loose list in a tight one and the reverse, five levels deep, ordered from 0, 8 and 120 |
| Tasks | Checked and unchecked, ordered task items, an empty task, a task starting with a code block, a task with several paragraphs |
| Mixed blocks | A blockquote in a list, a list in a blockquote, a heading and a table inside an item |
| Width stress | One-column and twelve-column tables, a long path in a cell, an unbroken URL, a 300-character code line |
| Typography | Headings H1 to H6, emphasis, strong, strikethrough, rules, a paragraph with eight inline code paths |
| Links and markers | Every link outcome (opens, broken, blocked, not checked, unsupported, inert, external), links in a heading, a cell and a done task, raw HTML, an image marker |

### 3.5 What "faithful" means here

| Aspect | In the laboratory |
|---|---|
| Parsing and element structure | Production code (baseline) or a copy of it with the planned changes (candidate) |
| Colors, light and dark | Production tokens, imported |
| Global page styles and window body padding | Production `studio.css`, applied inside each pane |
| Width behavior | Real: the pane is that many pixels wide |
| Syntax highlighting | Production highlighter |
| Link outcomes | **Simulated.** There is no server, so each link's outcome is assigned by the fixture |
| Window frame, title bar, status line, buttons | **Not shown.** They are out of the Story's scope |
| Saving, navigation, live file changes | **Not exercised.** Verified in production tests and SC-001 |

The laboratory displays the SHA-256 of the production files it was built from, and the build fails with a message if `markdown.ts` or `Preview.tsx` no longer match the versions the candidate copies were taken from. Drift is visible instead of silent.

### 3.6 Sandbox-only boundary

The controls, presets, saved combinations and both extra views exist only in the laboratory. Production receives the **approved values as fixed styles**. It gains no settings, no panel, no stored preference and no theme switch (FR-016).

### 3.7 Exit from the Sandbox

The Sandbox stage is complete when `02b-sandbox-notes.md` records:

1. The approved value of every parameter, in light and dark where they differ.
2. The *Copy settings* text that reproduces the approved view.
3. The Product Owner's explicit approval and its date (AC-017).
4. Anything the exploration showed should change in this plan or the specification, routed through the existing Plan–Sandbox loop.

## 4. Production design

For later implementation. Files are under `apps/studio/src/page/`.

### 4.1 Render model: tight lists

`documents/markdown.ts`. The `list` block gains `tight: boolean`, computed as CommonMark defines it: a list is tight unless the list itself is `spread` or any of its items is `spread`. Nested lists are computed independently. Nothing else in the model changes. (FR-003)

### 4.2 Preview structure

`documents/Preview.tsx`.

| Change | Design | Serves |
|---|---|---|
| Tight items | In a tight list, an item's paragraph children render their inline content without a `<p>`. Loose lists keep `<p>` | FR-002, FR-003 |
| Task items | A task `<li>` carries a class and its checked state as a data attribute, and lays out as checkbox plus content column. The item keeps `display: list-item` so an ordered task keeps its number. Only unordered task items drop their marker. A list containing task items carries `role="list"`, because Safari drops list semantics when markers are removed | FR-001, FR-002, FR-005, FR-007 |
| Ordered gutter | An `<ol>` carries the digit count of its largest number as a data attribute, from which the stylesheet sizes its gutter | FR-006 |
| Tables | A `<table>` is wrapped in a horizontally scrolling region, keyboard-focusable and labelled | FR-010 |
| Internal links | An operable internal link changes from `<button>`, which browsers always lay out as a box, to an inline element with `role="link"`, `tabindex="0"` and Enter activation. It calls the same `activate` callback and renders the same words and icon. External links are unchanged | FR-012, BR-003 |

### 4.3 Styles

`studio.css`. The stylesheet to ship already exists: [sandbox/approved/preview.css](./sandbox/approved/preview.css).

- It is added **verbatim, directly after the existing `.preview` rules**, which stay as they are. The approved appearance is the two together: some existing declarations (for example `overflow-wrap`, the link color and underline, the code block background) are part of it.
- It is not rewritten, reordered or tidied. Some selectors contain `:root` where a Sandbox switch stood, at the same specificity; removing them changes which rules win.
- Every rule is scoped under `.preview`, colors derive from the existing document tokens, and it contains no `url()`, `@import`, `@font-face`, SVG or `data:` URL. (FR-008, FR-015, NFR-001 to NFR-003)
- The checkbox is the existing disabled `<input>`, kept for assistive technology with its `aria-label` of `done` or `not done`, and drawn over in plain CSS. (BR-005)

#### Markup contract

The stylesheet depends on the following output from [section 4.2](#42-preview-structure). The reference for exact markup is the Sandbox's [candidate Preview.tsx](./sandbox/src/candidate/Preview.tsx) and [candidate markdown.ts](./sandbox/src/candidate/markdown.ts).

| Output | On |
|---|---|
| `data-loose` | Every loose list |
| `data-tasks` and `role="list"` | Every list that contains a task item |
| `data-digits="1"` to `"4"` | Every ordered list: digits of its largest number, capped at 4 |
| `class="task"`, `data-checked="true"` or `"false"` | Every task `<li>` |
| `.task-row` > `.task-mark` (holding the `<input>`) + `.task-body` | Inside every task `<li>` |
| `class="item-text"` | An item's first paragraph: a `<span>` in a tight list, the `<p>` in a loose one. Later paragraphs of a tight item are a `<div>` |
| `.table-scroll` with `role="region"`, `aria-label="Table"`, `tabindex="0"` | Wrapper of every table |
| `role="link"`, `tabindex="0"` on a `<span class="link …">` | Every operable internal link |

### 4.4 Unchanged

The parser and its four extensions, heading anchors and `data-heading`, the link classification, the document controller and session, Source mode, the window chrome, the server, the wire protocol and the CSP. No new module is planned, so the distribution contract's inventory does not change.

### 4.5 Data, persistence and API

None. No schema, storage, message or setting is added or changed.

### 4.6 Approved visual requirements

The production requirements that follow from the approved configuration, in readable form. **The normative source is [preview.css](./sandbox/approved/preview.css); this table explains it and does not replace it.** All of them hold in light and dark, with colors taken from the existing tokens. "Line" means the text color mixed 16% into the background, and "strong line" the same at 30%.

| ID | Element | Requirement |
|---|---|---|
| VR-01 | Body text | System sans, 16 px, line height 1.65 |
| VR-02 | Text column | At most 720 px wide, centered in the window. Tables and code blocks are held to the same width |
| VR-03 | Headings | Body typeface and text color, weight 650, line height 1.25, no rules. H1 to H5: 32.1, 27.0, 22.7, 19.0 and 16 px (scale 1.19). H6: 14.4 px with 0.02 em tracking. 32 px above a heading that follows other content; 0.63 em between a heading and the block after it |
| VR-04 | Blocks | 0.9 em above a paragraph, list, code block, blockquote or table that follows other content |
| VR-05 | List rhythm | 0.4 em between items of a tight list, 0.9 em between items of a loose list. A nested list that follows its parent's text starts 0.9 em below it: this is what was approved, although the Sandbox's item-spacing control reads 0.4 em |
| VR-06 | Indentation | 1.7 em per level, plus 0.75 em on nested lists for the guide. Ordered lists widen to at least 2.1, 2.7 or 3.3 em for 2, 3 or 4 digits, with tabular numerals |
| VR-07 | Bullets | `•`, then `◦` on the second level and `▪` from the third; markers at 0.85 em in the muted color |
| VR-08 | Nesting guide | Hairline on every list nested in a list item: 1 px, accent mixed 25% into the background, 0.15 em from the list's left edge and inset 0.15 em top and bottom |
| VR-09 | Item with children | Its first line is weight 600, whether it is a bullet, a number or a task |
| VR-10 | Checkbox | 17 px rounded square (32% radius), centered on the first line of text, 0.5 em before it. Unchecked: 1.5 px outline, text color mixed 60% into the background. Checked: filled with the accent, with a 2 px check mark in the background color. On an unordered item it takes the bullet's place; on an ordered item it follows the number |
| VR-11 | Completed task | Its own first line is in the text color mixed 75% into the background and struck through at 1 px. Its children are not affected |
| VR-12 | Links | Color and underline as today. Outcome words stay visible, at 0.75 em in the muted color. A link wraps with its sentence |
| VR-13 | Inline code | Monospace at 0.88 em on the code background, padding 0.1 em 0.35 em, radius 0.35 em, no border |
| VR-14 | Code blocks | Code background, no visible border, radius 0.55 em, padding 0.75 em 0.9 em, line height 1.5, existing highlighting, own horizontal scroll |
| VR-15 | Tables | Full 1 px grid in the line color, cell padding 0.45 em 0.72 em, header weight 600, line height 1.4, columns at least 4.5 em, horizontal scroll in their own area |
| VR-16 | Blockquotes | 0.2 em bar in the strong line color, 1 em before the text, no tint |
| VR-17 | Thematic break | 1 px in the line color |
| VR-18 | Raw HTML and image markers | 1 px dashed border in the strong line color, rounded |
| VR-19 | Narrow windows | The same styles at every width down to 300 px. Only tables and code blocks scroll sideways; the document never does |

Not part of the production change: the laboratory's controls, presets, variants, export and import, comparison views and grayscale toggle. Production gains no setting and no theme selector.

## 5. Cross-cutting requirements

| Obligation | How it is met |
|---|---|
| Methodology authority | Styling is keyed to Markdown structure only (BR-004), verified by AC-019 |
| Filesystem truth, knowledge integrity | Preview remains a pure view. Fixtures are copies; no original document is written |
| Project isolation and document security | No new read, request or element type from document text; existing hostile-document tests and guards stay unweakened |
| Local-first | No network resource of any kind, in production or in the laboratory |
| Sandbox isolation | Laboratory confined to this Story's directory (recorded Story-scoped exception to `apps/sandbox/`); production imports nothing from it |
| Version control independence | Not affected |
| Distribution integrity | Laboratory is not packaged. The production change alters bytes of the built page only |
| Data classifications | None affected |
| Product Methodology obligations | None. `PRODUCT_METHODOLOGY.md` is empty |
| Show-Runners | None configured |
| Issue records | [Q-007](../../ISSUES.md) (real-browser verification incomplete) is related. SC-001 adds evidence for this Story's surface and does not resolve it |

## 6. Verification

### 6.1 Classification

**UI Component / Isolated Visual Polish** under the [Test Pyramid Gate](../../../../../TEST_METHODOLOGY.md#1-the-test-pyramid-gate-surface-area-classification): typecheck, unit and component tests, and at most one E2E scenario. One is justified, because link activation and table scrolling change how the reader interacts with Preview and both depend on real browser layout.

The repository has no browser test runner, and this plan does not introduce one. SC-001 is performed by hand in Safari and recorded in `tests/status/TEST-STATUS-by-hand.md`.

### 6.2 Automated checks

| ID | Layer | File | Asserts |
|---|---|---|---|
| T-1 | Unit | `apps/studio/test/page/markdown.test.ts` | `tight` for: no blank lines, blank lines between items, a blank line inside one item, loose in tight, tight in loose, ordered and task lists |
| T-2 | Component | `apps/studio/test/page/documents-render.test.tsx` | No `<p>` in tight items and `<p>` in loose ones; task class, state and label; disabled checkbox; ordered task keeps `<ol>` and its start; digit count for starts 0, 8 and 120; `role="list"` |
| T-3 | Component | same | Table inside a focusable labelled region, alignment attributes preserved |
| T-4 | Component | same | For each link outcome: words and icon present; operable internal links have `role="link"` and `tabindex="0"`, activate on click and Enter and on nothing else; non-operable ones are not focusable |
| T-5 | Guard | same, plus `boundary.test.ts` as is | Existing hostile-document assertions unchanged; no `style` attribute, `svg` or `id` in output |
| T-6 | Guard | `documents-render.test.tsx` | Text content of Preview for a fixture covering all constructs equals the text content recorded from the renderer before the change |
| T-7 | Guard | `documents-render.test.tsx` | The same structure with different words (`Scope:` replaced) yields identical markup apart from the text |
| T-8 | Guard | new `apps/studio/test/page/preview-styles.test.ts` | New Preview rules are scoped under `.preview`; the section contains no `url(`, `@import` or `@font-face`; contrast of approved text, outline and mark colors against both body backgrounds meets NFR-003 |
| T-9 | Performance | `apps/studio/test/page/documents-performance.test.ts`, as is | Existing limits on the 135 KB reference document |

| T-10 | Guard | `apps/studio/test/page/preview-styles.test.ts` | `studio.css` contains the approved stylesheet byte for byte, after the existing `.preview` rules. The test compares against a copy of `preview.css` kept with the tests |

Tests are run through `npm test`. Implement's first parent slice records T-6's reference output **before** any renderer change.

### 6.3 Comparison with the approved rendering

AC-023 is verified once, at the gate of the slice that applies the styles, in Safari and in Chrome: render the nine reference documents with the implemented Preview and with the approved rendering, in both appearances at 300, 560 and 1400 px, and compare position, size and computed style element by element. It is a throwaway script whose result is recorded in the implementation log, and adds no browser test runner.

This method was tried when the direction was approved, with the unmodified `studio.css` plus `preview.css` against the Sandbox: **no differences in 22,428 elements over all 54 combinations, in Safari 27.2 and in Chrome 159.**

### 6.4 Scenario

### SC-001: Reading and navigating a real Tasks document [Happy Path]
- **Target Surface:** RDD Studio's document window, Safari on macOS, built from the implemented change
- **Precondition:** Studio is running on a fixture project whose `knowledge/` contains the Sandbox's Tasks copy, a second document it links to, and a six-column table. The document is open in Preview in the pinned window, unmodified on disk.
- **Steps:**
  1. Read the slice list at the default width, then drag the window to its minimum width and to a wide width.
  2. Scroll to the six-column table at minimum width, move focus to it with Tab and press the Right Arrow key.
  3. Move focus with Tab to a link to the second document that wraps across two lines, and press Enter.
  4. Go back with the browser's Back, switch to Source and back to Preview.
  5. Click a task checkbox.
  6. Unpin the window, then let Studio change between light and dark.
- **Expected Result (Pass/Fail Oracle):** Passes only if all hold. Task items show one checkbox on the line of their title, and the document looks as it does in [sandbox/approved/index.html](./sandbox/approved/index.html) at all three widths, with no clipped or overlapping text. The table scrolls inside its own area and the document does not scroll sideways. The link wrapped with its sentence, showed a visible focus ring and opened the second document. Back returned to the Tasks document, and the mode switch kept the reader's place. The checkbox did not change. The unpinned window looks the same, and both appearances match the approved ones. The file on disk has its original SHA-256.

### 6.5 Traceability

| Requirement | Acceptance | Verified by |
|---|---|---|
| FR-001 One marker, unordered; number kept, ordered | AC-001 | T-2, SC-001 |
| FR-002 Checkbox attached | AC-002 | T-2, SC-001 |
| FR-003 Spacing follows source | AC-003 | T-1, T-2, visual review |
| FR-004 Hierarchy | AC-004 | Visual review on the five-level fixture |
| FR-005 Distinguishable kinds | AC-005 | T-2, visual review in grayscale |
| FR-006 Ordered numbering | AC-006 | T-2, visual review |
| FR-007 Block content in items | AC-007 | T-2, visual review |
| FR-008 Typography | AC-008 | T-8, visual review |
| FR-009 Code | AC-009 | Visual review on the width-stress fixture |
| FR-010 Tables | AC-010 | T-3, SC-001 |
| FR-011 Blockquotes | AC-011 | Visual review |
| FR-012 Links in running text | AC-012 | T-4, SC-001 |
| FR-013 Non-rendered content | AC-013 | T-5, visual review |
| FR-014 Narrow and wide | AC-014 | SC-001, visual review |
| FR-015 Light and dark | AC-015 | T-8, SC-001 |
| FR-016 One style everywhere | AC-016 | SC-001, inspection that no style control exists |
| BR-001 Design chosen first | AC-017 | Approval recorded in `02b-sandbox-notes.md` |
| BR-002, BR-006, NFR-004 | AC-018 | T-6, existing document test suites, SC-001 |
| BR-004 Structure decides | AC-019 | T-7 |
| BR-003, BR-005 | AC-020 | T-2, T-4, SC-001 |
| NFR-001, NFR-002 | AC-021 | T-5, T-8, existing boundary tests |
| NFR-005, NFR-006 | AC-022 | T-9, inspection of `package.json` and the lockfile |
| NFR-003 Accessibility | AC-005, AC-015, AC-020 | T-2, T-4, T-8, SC-001 |
| BR-007 Ships as approved | AC-023 | T-10, the comparison in section 6.3, SC-001 |

"Visual review" is the Product Owner's comparison of the implemented Preview with [the approved rendering](./sandbox/approved/index.html), using the laboratory's fixture documents, in both appearances. It is recorded with the by-hand results.

## 7. Delivery boundaries and dependencies

| Order | Work | May start when | Touches |
|---|---|---|---|
| 1 | Build the laboratory and explore | This plan is approved | This Story's directory only |
| 2 | Task breakdown | The Sandbox is approved and the plan is current | This Story's directory only |
| 3 | Implementation | Tasks are approved, **v3/002 is complete**, and this Story has been revalidated against the resulting code and Fundamental | `markdown.ts`, `Preview.tsx`, `studio.css`, the tests named above |

Within implementation, structure (section 4.1 and 4.2, with T-1 to T-7) comes before styling (4.3, with T-8), so the visual values are applied to final markup. Slicing is left to `/rdd-tasks`.

## 8. Risks and mitigations

| ID | Risk | Mitigation |
|---|---|---|
| R-1 | An approved look cannot be reproduced in production | The laboratory renders with production code and styles, and its controls offer only what the CSP and the guards allow |
| R-2 | The laboratory was proven in Chrome; the Product Owner uses Safari, and `ui-rounded` and control rendering differ between them | The first Sandbox checkpoint is opening it in Safari, before presets are polished. If `file://` iframes misbehave there, the fallback is the same page served on loopback by one command, with no change to its design |
| R-3 | Removing list markers silently removes list semantics for VoiceOver in Safari | `role="list"` on affected lists (section 4.2), asserted by T-2 |
| R-4 | Replacing the link `<button>` loses keyboard behavior a button gave for free | Explicit role, tab stop and Enter activation, asserted by T-4 and exercised by SC-001 |
| R-5 | Too many controls make exploration slower than choosing | Groups start collapsed and every direction is a complete starting point. A decision can be made without opening a single group |
| R-6 | `markdown.ts`, `Preview.tsx` or `studio.css` change before implementation | The laboratory build detects drift in the copied files, and revalidation after v3/002 is a precondition of Implement. v3/002 does not touch these files today |
| R-7 | Very large documents render twice in the laboratory and feel slow | Measured under 40 ms per pane for a 42 KB document. Parameter changes only update CSS values and do not re-render |

## 9. Planning questions from the specification

| Question | Answer |
|---|---|
| OQ-P1 Sandbox fidelity | Self-contained build importing production code: [section 3](#3-sandbox-architecture), proven in [section 2](#2-feasibility-evidence) |
| OQ-P2 Structure versus styling | [Section 4.2](#42-preview-structure) lists every structural change; everything else is styling |
| OQ-P3 Table scroll and link wrapping | Focusable labelled region; inline `role="link"` element: [section 4.2](#42-preview-structure), risks R-3 and R-4 |
| OQ-P4 Automated versus manual | [Section 6](#6-verification): ten automated checks, one scripted comparison with the approved rendering, one by-hand scenario, and visual review |

## 10. Sandbox recommendation

**Sandbox was required (BR-001) and is completed.** The Product Owner approved the Notion direction with the Hairline nesting guide on 2026-12-16, which resolves OQ-S1 to OQ-S7. No further visual exploration is required.

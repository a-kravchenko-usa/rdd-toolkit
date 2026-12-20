# 003: Research notes for the specification

Evidence gathered on 2026-12-16 for [01-spec.md](./01-spec.md). These notes describe what exists and why it looks the way it does. They select no design and no technical solution; Plan and Sandbox do that.

Code was read from the working tree on 2026-12-16, while Story [v3/002](../002-openai-codex-integration/002-openai-codex-integration.md) was in implementation. No file under `apps/studio/src/page/documents/`, and not `apps/studio/src/page/studio.css`, had uncommitted changes at that time.

## 1. The current stack

| Concern | What Studio uses | Where |
|---|---|---|
| Parsing | `micromark` 4.0.3 and `mdast-util-from-markdown` 2.1.0, with exactly four GFM extensions: tables, task lists, strikethrough, literal autolinks | [markdown.ts](../../../../../apps/studio/src/page/documents/markdown.ts) |
| Render model | Studio's own closed model of blocks and inlines. It holds text and structure and no markup | [markdown.ts](../../../../../apps/studio/src/page/documents/markdown.ts) |
| Rendering | Studio's own React component, about 150 lines. No HTML-string API | [Preview.tsx](../../../../../apps/studio/src/page/documents/Preview.tsx) |
| Styling | About ten rules under `.preview` in the page stylesheet, under a section commented as "provisional, minimal and functional" | [studio.css](../../../../../apps/studio/src/page/studio.css) |
| Colors | The pastel skin's document tokens, one light set and one dark set, injected as CSS custom properties on the window body | [palette.ts](../../../../../apps/studio/src/page/world/look/pastel/palette.ts), [tokens.ts](../../../../../apps/studio/src/page/world/chrome/tokens.ts) |
| Code highlighting in Preview | Studio's existing highlighter with `--tok-*` colors | [highlight.ts](../../../../../apps/studio/src/page/documents/highlight.ts) |
| Editing | CodeMirror 6, Source mode only. Preview is not editable | [source-editor.tsx](../../../../../apps/studio/src/page/documents/source-editor.tsx) |

## 2. Built-in themes and customization

- **micromark and mdast have no visual theme.** They produce a syntax tree. Nothing about the current look comes from them.
- **Studio owns the renderer.** Every element and class in Preview is emitted by `Preview.tsx`, so markup and styling are both fully customizable without a new library.
- **CodeMirror themes affect Source mode only** and have no influence on Preview.
- **Conclusion: no library replacement is indicated.** A library such as `react-markdown` would replace Studio's own renderer (and the security properties built into it) without supplying a design. A published stylesheet such as `github-markdown-css` could serve as a reference for values, but it assumes class names and color variables Studio does not have and would cover one of the candidate directions only.

## 3. Method of root-cause verification

The DOM that `Preview.tsx` builds for a short Tasks-shaped document was reproduced from the same parser packages, styled with the unmodified production `studio.css`, and measured in headless Chrome at a 640 px window and 15 px text. It was a reproduction of the renderer's mapping, not a run of Studio itself, and Safari was not used.

![Reproduction of the current rendering of a short Tasks document](./01-research-current-rendering.png)

## 4. Root causes of the observed problems

| Observed problem | Root cause | Evidence | Kind of change |
|---|---|---|---|
| Bullet shown beside each checkbox | A task item is rendered as an ordinary `<li>` in an ordinary `<ul>`. Nothing removes the list marker, and the item carries no class that says it is a task | Computed `list-style-type` of a task item: `disc` | Styling, more robust with a small markup change (a class) |
| Checkbox disconnected from its title | The checkbox is inline, but the item's first line is always wrapped in a block-level `<p>`, so the title starts on the next line | Title text begins 23 px **below** the bottom of its checkbox | **Rendering component** |
| Excessive vertical spacing | CommonMark distinguishes *tight* lists (no blank lines between items, no paragraph spacing) from *loose* ones. The parser reports this as `spread`; the render model discards it, so **every** list renders loose, each item with a 15 px paragraph margin | All 5 lists in the sample were tight in the source (12 of 12 items); all rendered loose. With tight rendering and no marker on task items, and nothing else changed, the sample shrank from 824 px to 509 px (38% shorter) and the title aligned with its checkbox | **Render model and component**. CSS alone would also flatten lists that are meant to be loose |
| Unclear nested hierarchy | Browser defaults only: default indent, disc and circle markers, no guides, no difference in weight or spacing between levels. The paragraph margins above add equal gaps inside and between parents | Screenshot above | Styling |
| Bullet and task lists hard to distinguish | A consequence of the first row: both show the same bullet. A disabled native checkbox is also small and low in contrast, and checked and unchecked differ little | Screenshot above | Styling; a custom checkbox drawing would be a small component change |
| Tasks documents hard to scan | The combination of the rows above. Parent slices, their metadata bullets (`Scope`, `Verify`) and their sub-slices all render with the same visual weight | Screenshot above | Styling for most of it. Anything that treats a particular RDD label specially would be a product decision (see the specification, BR-004) |

## 5. Further problems found while investigating

These were not in the Product Owner's list and fall inside the requested capabilities.

1. **Wide tables are crushed in narrow windows.** `.preview` sets `overflow-wrap: anywhere` and tables have no horizontal scrolling. Measured: a five-column table in a 300 px window got columns of 47 to 66 px and broke words mid-word ("Dep / ends / on / slice / s"). Tables appear in 225 of the 251 Markdown files under this repository's `knowledge/`.
2. **A long link to another document breaks out of its sentence.** Internal links are `<button>` elements, which lay out as `inline-block`. Measured: a link that should have wrapped with its sentence was drawn as a centered two-line box on lines of its own. This needs a markup or display change that keeps it keyboard-operable.
3. **The link outcome label is visually heavy.** Every link is followed by words such as "(Opens in Studio)". The words are established behavior (see the specification, BR-003); how prominently they are drawn is open to design.
4. **Inline code has no styling** of its own: no background, padding or size adjustment. RDD documents use it densely for paths and commands.
5. **No typographic system.** Headings and paragraphs take browser defaults, except that a global `h1` rule of the Studio page (`margin: 0 0 0.25rem; font-size: 1.75rem`) leaks into Preview. There is no limit on line length, so a wide window gives very long lines.

## 6. What this repository's own documents contain

Counted on 2026-12-16 over `knowledge/**/*.md`, by pattern matching, so approximate.

| Fact | Count |
|---|---|
| Markdown files | 251 |
| Files containing task items | 24 |
| Task items | 802, of which 616 (77%) are indented |
| Files containing a table | 225 |
| Files containing fenced code | 35 |
| Files containing a blockquote | 35 |
| Ordered-list lines | 2,041 |

This argues for Sandbox content that is nested by default and always includes tables, rather than flat demonstration text.

## 7. How established tools present the same content

Values were read on 2026-12-16 from the linked sources.

| Topic | GitHub ([CSS extraction](https://github.com/sindresorhus/github-markdown-css)) | VS Code preview ([markdown.css](https://github.com/microsoft/vscode/blob/main/extensions/markdown-language-features/media/markdown.css)) | Notion ([help](https://www.notion.com/help/writing-and-editing-basics)) | Obsidian ([docs](https://docs.obsidian.md/Reference/CSS+variables/Components/Checkbox)) |
|---|---|---|---|---|
| Body text | 16 px, line height 1.5 | 14 px, line height 22 px | "Small text" option; Default, Serif or Mono | Theme-defined |
| Headings | 2 / 1.5 / 1.25 / 1 em; rule under h1 and h2 | Same scale; rule under h1 and h2 | Not published | Theme-defined |
| List rhythm | 2 em indent; 0.25 em between items | Browser indent; 0.7 em under paragraphs in items | Not published | `--list-indent`, `--list-spacing` |
| Task item | No bullet; checkbox hangs into the indent; 4 px between items | No task-specific rules in its stylesheet | To-do blocks, nestable; checked appearance not documented | Own checkbox size, radius and colors; `--checklist-done-color` and `--checklist-done-decoration` |
| Tables | Scroll horizontally in their own box; bordered; zebra rows | Horizontal rules only; no overflow rule | Not published | Theme-defined |
| Inline code | 85% size, padded, tinted, rounded | No background or padding in its stylesheet | Not published | Theme-defined |
| Line length | No cap on body text | No cap; 26 px side padding | User toggle "Full width" | "Readable line length" is a user setting |

Patterns that transfer to Studio:

- A task item has **one** marker, the checkbox, in the position a bullet would take, on the same line as its text, with wrapped text aligned under the text and not under the checkbox.
- Items of a list sit **closer to each other than to surrounding blocks**. This is what makes a list read as one group.
- **Completed items are de-emphasized** in some tools (Obsidian exposes color and decoration for this). Whether RDD wants that is a Sandbox question, since completed slices remain reference material.
- **Wide content scrolls inside its own box** (tables, code) and never forces the document to scroll sideways or crush columns.

What the references do not settle: none of them is designed for the RDD shape of a parent task with a bold title, several labelled metadata bullets and checkable children. That is the main reason for a custom direction among the Sandbox candidates.

GitHub's values come from a third-party extraction of its stylesheet. Notion publishes no measurements, so a "Notion-inspired" direction can only follow its visible character.

## 8. Feasibility

Everything in the requested scope appears achievable with the existing stack and no new dependency. Three levels of change are involved:

1. **Styling only:** typography, spacing scale, indentation, markers, nesting guides, inline code, blockquotes, headings, table appearance, line length, light and dark variants.
2. **Small changes to Studio's own render model or component:** tight versus loose lists, marking task items, a scroll container for tables, inline wrapping of internal links, possibly a custom-drawn checkbox.
3. **New product behavior, not needed for this Story:** clickable checkboxes, folding, a table of contents, progress summaries, image loading, further Markdown extensions, user-selectable themes.

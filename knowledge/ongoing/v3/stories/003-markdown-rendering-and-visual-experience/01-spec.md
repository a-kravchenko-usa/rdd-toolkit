# 003-markdown-rendering-and-visual-experience — Specification

Revision 3, 2026-12-16. Approved by the Product Owner on 2026-12-16. Revision 2 applied the clarification directed with that approval (FR-001). Revision 3 records, on the Product Owner's instruction, the visual direction approved in the Sandbox: BR-007, AC-023 and the resolution of OQ-S1 to OQ-S7. No functional requirement changed. Evidence: [01-research-markdown-rendering.md](./01-research-markdown-rendering.md).

## 1. Overview

RDD Studio shows Markdown documents in a Preview. This Story makes that Preview a good place to read RDD documentation: one consistent, polished rendering style in which lists, task lists, nesting and document structure are clear at a glance.

The work is presentation. It changes how an open document looks in Preview and nothing about what the document says, how it is edited or what Studio is allowed to do with it. The visual direction is chosen by the Product Owner in an interactive Sandbox before anything is built.

## 2. Problem Statement

Today a short excerpt of an ordinary RDD Tasks document renders like this:

![Current rendering of a short Tasks document](./01-research-current-rendering.png)

- Every task item shows a bullet **and** a checkbox.
- The checkbox sits alone on its line. The task's title starts on the line below.
- Every item is separated by a full paragraph gap, although the source list has no blank lines, so it is hard to see which lines belong together.
- A parent slice, its metadata bullets and its sub-slices carry the same visual weight.
- Task lists and ordinary bullet lists look nearly the same.

Investigation found two further problems of the same kind: wide tables are squeezed until words break mid-word, and a long link to another document is drawn as a separate box that breaks its sentence apart.

The causes are in Studio's own renderer and its roughly ten lines of Preview styling. They do not come from a limitation of the parsing libraries ([research, sections 2 and 4](./01-research-markdown-rendering.md#4-root-causes-of-the-observed-problems)).

## 3. Goals

1. A reader can tell, without reading the text, what is a task, whether it is done, and what belongs under what.
2. A long Tasks document can be scanned for its parent slices and their state.
3. Specifications and plans read like professional documentation: clear headings, comfortable text, legible tables and code.
4. The result belongs to Studio: it fits the pastel visual identity, by day and by night.

## 4. Scope & Out of Scope

### In scope

- The Preview of every Markdown document Studio can render: Knowledge documents (editable and read-only, including those of released versions) and linked Markdown project files, in pinned and unpinned document windows.
- Presentation of: unordered, ordered and task lists, nested and mixed lists, multi-paragraph items, headings, paragraphs, emphasis and strikethrough, thematic breaks, tables, links, blockquotes, inline code, code blocks, raw-HTML text and image markers.
- Changes to Studio's own render model and Preview component where styling alone cannot produce correct output.
- An interactive Sandbox comparison of visual directions, and the Product Owner's selection and refinement of one.

### Out of scope

- Clickable or otherwise editable checkboxes in Preview.
- New reading features: folding, a table of contents, progress counters or bars, copy buttons, image loading, zoom or font-size controls.
- User-selectable themes or styles.
- Markdown syntax Studio does not render today (footnotes, math, front matter, definition lists, wiki links, emoji shortcodes).
- Source mode and its editor, the comparison view of a save conflict, Working Tree Review, Knowledge Search results and terminals.
- The document window around the Preview: its frame, title bar, path heading, status line, buttons and view-mode switch.
- Replacing the Markdown parsing or editing libraries.
- Changing any Markdown file's content to make it render better.

## 5. User Stories

- **US-1.** As a developer following an implementation, I want to open `03-tasks.md` and see which slices are done and which sub-slices remain, so that I know where the work stands without reading every line.
- **US-2.** As a Product Owner reviewing a specification, I want headings, requirements and nested conditions to be visually distinct, so that I can review and approve it with confidence.
- **US-3.** As a reader of a plan, I want tables and code paths to stay legible in a narrow window beside the world, so that I do not have to widen the window or switch to Source.
- **US-4.** As the Product Owner, I want to compare several real rendering styles on the same document before any is built, so that the choice is made by looking and not by description.

## 6. Functional Requirements

### Lists and tasks

- **FR-001. Task item markers.** The one-marker rule applies to unordered task items: an unordered task item shows its checkbox as its only marker, with no bullet beside it. An ordered task item preserves both its number and its checkbox.
- **FR-002. Checkbox attached to its text.** The checkbox is on the same line as the first line of the item's text and visually aligned with it. Wrapped lines align with the text, not under the checkbox.
- **FR-003. Spacing follows the source.** A tight list (no blank lines between its items) renders without paragraph spacing between or inside its items. A loose list renders with visibly more space. Each list is decided independently, including a nested one.
- **FR-004. Legible hierarchy.** Each nesting level is visually subordinate to its parent, consistently for unordered, ordered, task and mixed lists, so that a reader can tell which parent any item belongs to.
- **FR-005. Distinguishable kinds.** Unordered items, ordered items, unchecked tasks and checked tasks are each recognizable as what they are. Checked and unchecked differ in shape or symbol, not by color alone.
- **FR-006. Ordered numbering.** An ordered list shows the start number its source gives, and item text stays aligned when numbers have different digit counts.
- **FR-007. Block content stays in its item.** Further paragraphs, code blocks, blockquotes and nested lists inside an item align with that item's text and read as part of it.

### Other document content

- **FR-008. Typography.** Headings of levels 1 to 6, paragraphs, emphasis, strong text, strikethrough and thematic breaks follow one deliberate type and spacing scale, including a comfortable line length in a wide window. Styles of the surrounding Studio page do not leak into document content.
- **FR-009. Code.** Inline code is distinguishable from prose and remains comfortable where a sentence contains many paths or commands. Code blocks are clearly bounded, keep their existing highlighting, and scroll horizontally on their own when a line is too long.
- **FR-010. Tables.** A table keeps readable columns. When it is wider than the window it scrolls horizontally inside its own area, reachable by keyboard, without breaking ordinary words mid-word and without making the rest of the document scroll sideways. Column alignment from the source is preserved.
- **FR-011. Blockquotes.** A blockquote is visually set apart, including when it contains lists or code and when it is inside a list item.
- **FR-012. Links in running text.** A link of any kind wraps with the sentence that contains it. Its outcome (for example *Opens in Studio*, *Broken*) remains visible in words with its icon.
- **FR-013. Non-rendered content.** Raw HTML shown as text and the marker for an image that is not loaded fit the selected style and remain clearly distinguishable from the document's own prose.

### Across the product

- **FR-014. Narrow and wide windows.** The rendering is usable from the narrowest width a document window allows (300 px today) to the full width of the screen, and adjusts while the window is resized.
- **FR-015. Light and dark.** The style has a light and a dark form drawn from Studio's existing visual identity, and follows Studio's existing switch between them without a reload.
- **FR-016. One style everywhere.** The same approved style applies to every Preview in scope. Exactly one style ships; the alternatives compared in the Sandbox are not product features.

## 7. Business Rules

- **BR-001. The design is chosen before it is built.** No production implementation begins until the Product Owner has compared the directions in the interactive Sandbox and explicitly approved one, including its light and dark forms.
- **BR-002. Presentation only.** Rendering never changes a document's bytes, and Preview shows all of the content it shows today. No text is hidden, truncated, reordered or summarized by the style.
- **BR-003. Link outcomes stay stated.** That every Preview link has one visible outcome in words and an icon is established behavior. The Sandbox may explore how prominently the words are drawn. Removing them, or showing them only on hover, would be a separate Product Owner decision.
- **BR-004. Structure decides the styling.** Styles respond to Markdown structure (a task item, a nested list, a table). They do not recognize RDD vocabulary or file names such as `Scope:`, `Verify` or `03-tasks.md`. This keeps methodology knowledge out of application code and makes any project's documents render equally well.
- **BR-005. Checkboxes remain inert.** A checkbox shows recorded state and cannot be changed from Preview, and it must not look like a control that invites clicking.
- **BR-006. The dialect is unchanged.** Studio recognizes exactly the Markdown it recognizes today.

- **BR-007. The approved style ships as approved.** The one style that ships is the configuration the Product Owner approved on 2026-12-16 and that is frozen in [sandbox/approved/](./sandbox/approved/): the Notion direction with the Hairline nesting guide. Implementation reproduces that appearance. It does not reinterpret, restyle or tidy it, and a visible departure from it needs a Product Owner decision.

## 8. Non-Functional Requirements

- **NFR-001. Security unchanged.** Raw HTML stays literal text, images are never loaded, links with a scheme other than `http` or `https` stay inert, and no markup, attribute or identifier is taken from document text.
- **NFR-002. Local only.** The style loads nothing from the network, including fonts and icons, and works offline.
- **NFR-003. Accessibility.** Text meets a contrast ratio of at least 4.5:1 and checkbox outlines and marks at least 3:1, in both forms. Task state remains available to assistive technology in words. Every link and scrollable area remains operable by keyboard with visible focus.
- **NFR-004. Behavior unchanged.** Link activation and history, heading anchors, keeping the reader's place when switching between Preview and Source, editing, saving, conflict handling and read-only rules work as they do today.
- **NFR-005. Performance.** Opening and re-rendering a large document is not noticeably slower than today, and the existing document performance checks continue to pass.
- **NFR-006. Existing stack.** Research indicates no new dependency is needed. Adding one, or replacing a library, would require the Product Owner's explicit approval at the Plan gate.

## 9. Acceptance Criteria

Criteria about appearance are verified against the style approved in the Sandbox, in a real browser. Plan decides which of the others are automated.

- **AC-001** (FR-001). Given `- [ ] A` and `- [x] B`, each item shows one checkbox and no bullet. Given `1. [ ] C`, the item shows its number and one checkbox.
- **AC-002** (FR-002). Given a task item whose text wraps to three lines in a 360 px window, the checkbox is level with the first line and all three lines share one left edge to the right of the checkbox.
- **AC-003** (FR-003). Given the same three items written once without and once with blank lines between them, the first renders with no paragraph spacing and the second with visibly more space. A loose list nested in a tight one renders loose while its parent stays tight.
- **AC-004** (FR-004). Given four levels of mixed unordered, ordered and task items, every item's level is apparent and no child is drawn at or left of its parent's level.
- **AC-005** (FR-005). In a grayscale view of a document containing all four kinds, each kind and each task state can still be identified.
- **AC-006** (FR-006). Given an ordered list starting at 8 and running to 12, the numbers shown are 8 to 12 and the text of all five items shares one left edge.
- **AC-007** (FR-007). Given an item containing a second paragraph, a code block, a blockquote and a nested list, all four align with the item's text and the next sibling item is clearly outside them.
- **AC-008** (FR-008). A fixture with headings of all six levels, paragraphs, emphasis, strong text, strikethrough and a thematic break matches the approved style in both forms, including its line length in a 1400 px window; a level-1 heading takes its size and spacing from the document style and not from the page's global heading rule.
- **AC-009** (FR-009). A paragraph with eight inline code paths matches the approved style, and a code block with a 300-character line scrolls inside its own box with highlighting intact while the document does not scroll sideways.
- **AC-010** (FR-010). Given a six-column table with alignment markers in a 300 px window, no ordinary word is broken mid-word, the table scrolls inside its own area by pointer and by keyboard, the document does not scroll sideways, and each column keeps its source alignment.
- **AC-011** (FR-011). A blockquote containing a list, and a blockquote inside a list item, are each visibly bounded and correctly indented.
- **AC-012** (FR-012). Given a sentence with a link whose text is long enough to wrap, the link begins on the line where the sentence reaches it and continues onto the next. For each outcome state, the words and icon are visible, and an operable link can be activated by keyboard.
- **AC-013** (FR-013). A raw HTML block and an image reference render as text in the approved style, are distinguishable from prose, create no HTML element from the source and cause no request for the image.
- **AC-014** (FR-014). The complete Sandbox reference Tasks document is readable at 300 px, at the default window width and at 1400 px, with no overlapping or clipped text, including while the window is resized.
- **AC-015** (FR-015). With a document open, Studio's change between light and dark updates the whole Preview without a reload, and both forms meet the contrast minimums of NFR-003.
- **AC-016** (FR-016). The same file opened in a pinned window, in an unpinned window and as a read-only document of a released version renders identically, and Studio offers no control for choosing a rendering style.
- **AC-017** (BR-001, US-4). The Story records the Product Owner's approval of one direction, compared in the Sandbox against the unchanged current rendering on identical content, before Implement begins.
- **AC-018** (BR-002, BR-006, NFR-004). For the reference documents, the text content of Preview is the same before and after the change; opening and previewing them modifies no file; existing tests of links, anchors, mode switching, editing and saving pass.
- **AC-019** (BR-004). Renaming a Tasks fixture to an unrelated file name, and replacing its `Scope:` and `Verify:` labels with other words, produces the same styling.
- **AC-020** (BR-003, BR-005). Link outcome words are visible without hovering, and a task checkbox cannot be toggled by pointer or keyboard.
- **AC-021** (NFR-001, NFR-002). The existing security tests of Preview pass without being weakened, and rendering the reference documents issues no network request.
- **AC-022** (NFR-005, NFR-006). The existing document performance checks pass, and no dependency was added or replaced without recorded Product Owner approval.

- **AC-023** (BR-007, FR-008, FR-014, FR-015, FR-016). For each of the nine Sandbox reference documents, in light and dark, at 300 px, 560 px and 1400 px, the implemented Preview has the same computed layout and styling as the approved rendering in [sandbox/approved/](./sandbox/approved/), when both are rendered in the same browser. A difference is either corrected or approved by the Product Owner.

## 10. Edge Cases

- A task item with no text, or whose first content is a code block or a nested list.
- A task item with several paragraphs; a checked item containing struck-through text.
- A tight parent with a loose child, and the reverse.
- Nesting five or more levels deep in a 300 px window.
- Ordered lists starting at 0 or at a three-digit number.
- A heading or a table inside a list item; a list inside a blockquote inside a list.
- A path, URL or inline code span longer than the window, with no spaces. It must wrap or scroll and never push the document sideways.
- A one-column table, a twelve-column table, and a table cell holding a long path.
- A link inside a heading, inside a table cell and inside a checked task.
- A broken, blocked or not-yet-checked link whose outcome arrives after the document is drawn.
- An empty document, and a document at Studio's size limit.
- A file that changes on disk while its Preview is open.

## 11. Dependencies

- **Existing behavior that this Story must preserve:** the document workspace and Preview of Story `v2/005`, the visual world and document windows of Story `v2/007` and after, as recorded in `+product/studio.md` and `+product/visual-world.md`.
- **Story [v3/002 OpenAI Codex Integration](../002-openai-codex-integration/002-openai-codex-integration.md), in implementation.** Its uncommitted Studio changes do not currently touch the Preview renderer or `studio.css`, so the overlap is expected to be small. **Before this Story's implementation begins, it is reviewed against the Fundamental Knowledge and codebase as they stand after Codex Integration is complete**, and Plan or Tasks are revised through their gates if anything material has changed.
- **Working boundaries until then** (Product Owner, 2026-12-16): Specify, Plan, Sandbox and Tasks may proceed in parallel with v3/002. No production source, component, stylesheet, dependency or configuration is modified, v3/002 is not touched, Fundamental and distributed methodology resources are not touched, and all working and Sandbox artifacts stay inside this Story's directory.
- **Sandbox location.** The constitution names `apps/sandbox/` as the project's Sandbox root. For this Story the Product Owner has directed that Sandbox artifacts live inside the Story's directory. This is recorded as a Story-scoped decision and changes no standing rule.
- **Issue [Q-007](../../ISSUES.md)** (real-browser verification of Studio is incomplete) is related. This Story's visual criteria need a real browser, but the Story does not take on or resolve that Issue.
- **Product obligations:** none. `PRODUCT_METHODOLOGY.md` is empty. No Show-Runner profiles are configured. No classified data is affected.

## 12. Open Questions

No open question blocks approval of this specification. The following are deliberately left to later stages.

### Decided by the Product Owner in the Sandbox

OQ-S1 to OQ-S7 were resolved on 2026-12-16 by the approval of one complete configuration. Every value is recorded in the [Sandbox notes](./02b-sandbox-notes.md#approved-configuration).

| Question | Approved |
|---|---|
| **OQ-S1.** Base direction | Notion |
| **OQ-S2.** Checkbox | Rounded square, 17 px, filled with the Studio accent when checked |
| **OQ-S3.** Completed task | Its own line muted and struck through; its children unaffected |
| **OQ-S4.** Nesting | 1.7 em indent with a hairline guide on all nested lists; an item with children is semibold |
| **OQ-S5.** Density | 16 px text, line height 1.65, 0.4 em between list items, 0.9 em between blocks |
| **OQ-S6.** Line length | About 90 characters (720 px), centered; tables and code held to the same width |
| **OQ-S7.** Link outcome words | Visible, smaller and muted |

### To be resolved in Plan

- **OQ-P1.** How a self-contained Sandbox inside the Story directory renders with enough fidelity to production (same parser behavior, window sizes and colors) that an approved look is reproducible.
- **OQ-P2.** Which requirements need render-model or component changes and which are styling only. The research's classification is the starting point.
- **OQ-P3.** How tables scroll and internal links wrap without losing keyboard operability or assistive-technology semantics.
- **OQ-P4.** Which criteria are verified by automated tests, which by measurement in a browser and which by the Product Owner's visual review.

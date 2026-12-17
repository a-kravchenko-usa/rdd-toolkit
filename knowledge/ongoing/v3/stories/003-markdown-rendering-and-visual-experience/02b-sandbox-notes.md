# 003-markdown-rendering-and-visual-experience — Sandbox notes

**Status: completed. The Product Owner approved the visual direction on 2026-12-16: the Notion preset with the Hairline nesting guide. No further visual exploration is required.**

## Case

- **Location:** [sandbox/index.html](./sandbox/index.html), inside this Story's directory by the Product Owner's Story-scoped exception to `apps/sandbox/`.
- **How to open and use it:** [sandbox/README.md](./sandbox/README.md).
- **Design:** [plan section 3](./02-plan.md#3-sandbox-architecture).

![The laboratory: current rendering, Studio direction and controls](./02b-sandbox-overview.png)

## Iteration 1 (2026-12-16): first reviewable laboratory

Built from the approved plan, with the additions given at its approval.

| Requested | Delivered |
|---|---|
| Comparison with an unchanged baseline | Left pane imports production `markdown.ts`, `Preview.tsx` and `studio.css` directly |
| Production-realistic candidate | Copies of the two renderer files with the planned structural changes, plus styles that use no `url()`, `@import`, `@font-face`, SVG or inline style attributes. The build refuses the first three and refuses to run if the copied production files have changed |
| Adjustable parameters | 34 controls in 8 groups |
| Starting directions | GitHub, VS Code, Notion, Studio |
| Comparison modes | Side by side with synchronized scrolling, Candidate only, Flip (key F), Grayscale |
| Named variants | Save, restore, replace, delete with confirmation; kept in the browser's local storage |
| Export and import | One JSON file with the complete current configuration and all saved variants; also copy and paste |
| Reset | To any original preset, per group or per value; Undo for resets, restores and imports |
| Documents | Copies of V2 012 Tasks, V2 011 Specification, V2 013 Plan; six synthetic edge-case documents |

### Verification

Run on 2026-12-16 against the built `index.html`, opened from `file://`, with a throwaway script injected into a temporary copy. These are checks of the prototype. They are not evidence that any production acceptance criterion has passed.

| Browser | Result |
|---|---|
| Safari 27.2, macOS | 152 of 152 checks passed |
| Chrome 159, headless | 152 of 152 checks passed |

The checks covered:

- Early checkpoint, before the laboratory was built out: a minimal version opened from disk in Safari, rendered the real Tasks document and kept a stored value across two opens. The local-server fallback was not needed.
- Both panes show the same words for all nine documents.
- Every one of the 34 controls changes the candidate and leaves the current pane's rendering unchanged.
- Task items: no bullet on unordered ones, number and checkbox on ordered ones, checkbox level with the first line, wrapped lines aligned with the text.
- Tight and loose lists follow the source; items 8 to 12 share one left edge.
- A long internal link wraps with its sentence and activates on Enter; every outcome label is visible.
- At 300 px no direction makes the document scroll sideways; wide tables scroll in their own area.
- All four directions meet the outline (3:1) and muted text (4.5:1) contrast minimums in light and dark, at their original values.
- Variants, export, import (including a broken and a foreign file, which change nothing), undo, the three views, grayscale and synchronized scrolling.
- No network request was made.

Not exercised by the script: the browser's own download and file-picker dialogs, and writing to the system clipboard.

### Known limitations

- Link outcomes are simulated, and activating a link only says what Studio would do.
- Only the document area is shown, without the window frame, title bar or status line.
- One set of values serves light and dark. Colors follow the appearance automatically.
- Saved variants belong to one browser on this Mac and are lost if its website data is cleared. Export is the durable copy.
- "Studio rounded" is Apple's system rounded typeface. It appears in Safari and falls back to the system sans in Chrome.
- The line-length control counts characters approximately.
- Synchronized scrolling aligns at headings and is approximate between them.

### Notes for Tasks

The candidate needed three small markup details within the plan's structural changes: a `data-loose` attribute on loose lists, an `item-text` class on an item's first line (so a completed task can be styled without its children), and a wrapper around the checkbox (so it can be drawn in plain CSS). None changes a requirement or the plan's design.

## Approval

The Product Owner completed the exploration and gave final approval on 2026-12-16, in their words:

> - Visual preset: Notion.
> - Nesting guide: Hairline.
> - All other settings: Unchanged from the original Notion preset.
>
> This is my final approved visual configuration. No further visual exploration is required.

This is the only visual style that will ship in RDD Studio. The laboratory's controls and functions do not ship.

## Approved configuration

All 34 parameters, resolved. One value differs from the original Notion preset (the nesting guide, originally *None*); every other value is inherited from it. The same values serve light and dark.

| Group | Parameter | Key | Approved value |
|---|---|---|---|
| Density and spacing | Line height | `line-height` | 1.65 |
|  | Space between list items | `item-gap` | 0.4 em |
|  | Space between paragraphs and blocks | `block-gap` | 0.9 em |
|  | Space above a heading | `section-gap` | 2 em |
| Typography | Body font size | `font-size` | 16 px |
|  | Body typeface | `body-font` | System sans |
|  | Heading typeface | `heading-font` | Same as body |
| Lists and nesting | Indent per level | `indent` | 1.7 em |
|  | Bullet | `bullet` | Soft dot |
|  | Bullets on deeper levels | `bullet-levels` | Different |
|  | **Nesting guide** (changed) | `guide` | Hairline |
|  | Guide applies to | `guide-scope` | All nested lists |
|  | Guide strength | `guide-strength` | 25% |
|  | An item that has children | `parent` | Semibold |
| Checkboxes | Shape | `check-shape` | Rounded square |
|  | Size | `check-size` | 17 px |
|  | Checked fill | `check-fill` | Studio accent |
|  | Unchecked outline strength | `outline-strength` | 60% |
| Completed tasks | Text of a completed task | `done` | Muted and struck through |
|  | Muting strength | `mute` | 25% |
|  | Applies to | `done-scope` | The task's own line |
| Headings | Scale between levels | `heading-scale` | 1.19 |
|  | Weight | `heading-weight` | 650 |
|  | Rule under headings | `heading-rule` | None |
|  | Color | `heading-color` | Text color |
| Line length | Text measure (approx. characters) | `measure` | 90 (720 px) |
|  | Tables and code | `wide` | Held to the measure |
|  | Position in a wide window | `position` | Centered |
| Links, code, tables | Link outcome words | `link-label` | Smaller and muted |
|  | Inline code | `inline-code` | Tinted |
|  | Code blocks | `code-block` | Tinted |
|  | Tables | `table` | Full grid |
|  | Table cell padding | `cell-pad` | 0.45 em |
|  | Blockquote | `quote` | Bar |

Text for the laboratory's **Import** box, which reproduces this configuration:

```json
{"format":"rdd-studio-markdown-lab","version":1,"current":{"from":"Notion","config":{"line-height":1.65,"item-gap":0.4,"block-gap":0.9,"section-gap":2,"font-size":16,"body-font":"system","heading-font":"same","indent":1.7,"bullet":"dot","bullet-levels":"vary","guide":"hairline","guide-scope":"all","guide-strength":25,"parent":"semibold","check-shape":"rounded","check-size":17,"check-fill":"accent","outline-strength":60,"done":"muted-strike","mute":25,"done-scope":"line","heading-scale":1.19,"heading-weight":650,"heading-rule":"none","heading-color":"text","measure":90,"wide":"held","position":"center","link-label":"quiet","inline-code":"tinted","code-block":"tinted","table":"grid","cell-pad":0.45,"quote":"bar"}}}
```

## Frozen artifacts

| Artifact | What it is | SHA-256 |
|---|---|---|
| [sandbox/approved/settings.json](./sandbox/approved/settings.json) | The complete configuration, importable into the laboratory | `69467649eefdab8cee1aa1560c4e664ddb271ddb9c08e1b8878ec144d04c6f06` |
| [sandbox/approved/preview.css](./sandbox/approved/preview.css) | The configuration as a fixed stylesheet, with no switches. **Normative for production** | `c5f2221683b2a317a313994ab2d441af70d8bf43a05a36007013dadf5738a9c7` |
| [sandbox/approved/index.html](./sandbox/approved/index.html) | A copy of the laboratory that opens on the approved configuration. Double-click to see what was approved. It uses browser storage of its own and does not touch saved variants | `92680d31a6580735f761e81453e293739a958a46ecb590c36bac9c85dfe04954` |

They were derived from the laboratory's own sources as they stood at approval: `candidate.css` `cc415ec60be615c1b5f44fae23481eb66b704006c4c878e048432a5f6c54fc12`, `config.ts` `f300004f31fc832704e408fcd18aef011cb719fd7d1eab42b19eb527e2121231`, `Preview.tsx` `f0977f5a7fe4740d38852e203835e12143eb8604bd28286ade20118f289363f3`, `markdown.ts` `fc4f616599e8839eb09954367033b6d77c84b9a18b2498a7c3c79a5225a4eabd`.

### Verification of the frozen stylesheet

Run on 2026-12-16. All nine laboratory documents, light and dark, at 300, 560 and 1400 px (54 combinations). Each was rendered twice: in the laboratory in the approved configuration, and in a frame holding only the unmodified production `studio.css` and `preview.css`. Position, size, 37 computed style properties, list markers, checkbox drawings and nesting guides were compared element by element.

| Check | Safari 27.2 | Chrome 159, headless |
|---|---|---|
| Differences, over 22,428 elements | 0 | 0 |
| Text elements below the contrast minimum, of 4,636 checked in light and dark at 560 px (4.5:1, or 3:1 for large text) | 0 | 0 |
| Reference documents that scroll sideways at 300 px | 0 | 0 |

This establishes that the frozen stylesheet reproduces the approved appearance. It is not evidence that production has been implemented or that any production acceptance criterion has passed.

The explicit production requirements are in [plan section 4.6](./02-plan.md#46-approved-visual-requirements), and the acceptance criterion is [AC-023](./01-spec.md#9-acceptance-criteria).

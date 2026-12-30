# 006-agent-context-usage-indicator — Sandbox notes

Scope (approved with the plan on 2026-12-17): the bar's dimensions, placement, colors, narrow-header behavior and tooltip wording. The reporting side is not prototyped.

## Iteration 1 (2026-12-17): first prototype, approved

**Case:** `apps/sandbox/src/experiments/v2.2/003-agent-context-usage-indicator/` (`index.tsx`, `case.css`), route `#/v2.2/003-agent-context-usage-indicator`. Mock only, in-memory. Run: `npm run dev -w @rdd-toolkit/sandbox`.

The header is drawn with the presentation package's real header rules (`.ct-head`, `.ct-pill`, `.ct-name`, `.ct-effort`, `.ct-keys`), so the bar stands among its real neighbours. The bar itself is this case's sketch of the future `ContextBar`; no package file was changed.

### What the case offers

| Control | Options |
|---|---|
| Look | **A** plain bar 44 × 6 px (the plan's initial size); **B** 56 × 8 px with faint marks at 60 % and 80 %; **C** ten cells, 50 × 8 px |
| Place | After the name (before the effort control); next to the keys |
| Value | none yet, 5, 38, 59, 60, 79, 80, 95, 100+ %, a slider, and with or without tokens and window |
| Header width | 720 down to 320 px, a slider, effort control on or off, long command name |
| Bar gives way below | 22 rem (the plan), 27 rem, 33 rem |
| Theme | light, dark |

### Candidate colors and contrast (computed in the page)

| | Light | Dark |
|---|---|---|
| Normal / elevated / high fill | `#2f8a55` / `#a86a00` / `#c0392b` | `#5fcf8a` / `#e0a93a` / `#ff8a7a` |
| Track | `#fffefd` | `#1f1c34` |
| Outline | `#93786f` (4.01 : 1 against the header) | `#a39dd4` (4.50 : 1) |
| Fill against track | 4.27, 4.41, 5.40 : 1 | 8.46, 7.78, 7.20 : 1 |

All pass the 3 : 1 of AC-004. The final values are fixed by the contract test at implementation.

### Observations

- The tooltip wording of the plan reads clearly; at three lines it is long for a native tooltip. Unchanged so far.
- **Narrow header:** with Claude Code's effort control present, the name shrinks to about 55 px at a 392 px window while the bar still shows (the plan's 22 rem step is 388 px). A later step (27 or 33 rem) keeps the name readable. Needs the Product Owner's choice.
- The header's height (34 px) does not change with or without the bar.

### Decisions

None yet. Open for the Product Owner: the look (A, B or C), the place, the colors, the step below which the bar gives way, and the tooltip wording.

### Impact on requirements and plan

None identified. A step other than 22 rem would change one sentence of the plan's section 4 (and FR-004's wording stays valid). To be confirmed after the Product Owner's choice.

### Not covered

Real tooltip delay and wrapping in both browser engines, dragging by the header over the bar, and the screen reader's reading are implementation checks (VC-08, VC-09), not part of this prototype.

### Approval (Product Owner, 2026-12-17)

Quoted: "I approve the Sandbox design of the Agent Context Usage Indicator exactly as presented. Please preserve the approved dimensions, placement, colors, thresholds, tooltip behavior, and narrow-header behavior without any further visual changes."

**Reading of "exactly as presented":** the design the case opened on, which is the plan's own initial design. Nothing else was chosen.

| Point | Approved |
|---|---|
| Look and size | **A**, the plain bar, 44 × 6 px, rounded, faint outline, no text, no motion |
| Place | After the terminal's name, before the keys |
| Colors | Normal, elevated and high as in the table above, for both themes; thresholds 60 % and 80 % (AC-003); the final values still pass the contrast test at implementation |
| Tooltip | The plan's wording, unchanged (section 4); percentage-only form shows the first line |
| Narrow header | The bar is hidden below the header's existing 22 rem step; state, name and keys keep their space |

**Not chosen and removed from the case** (looks B and C, the "next to the keys" place, the 27 and 33 rem steps), as the Product Owner's decision leaves them without use.

### Effort control: not part of the design

The prototype header drew the **Change effort** control. Production Studio removed it on 2026-12-17 (`product/studio.md`, "No effort control in a running terminal"; commit 57412b5), and the Product Owner states that its presence in the prototype is **no approval to restore it**. It was removed from the case. Production's header holds the state, the name (with its rename pencil) and the keys, and **Studio passes no `effort` to the frame**; the shared frame's optional `effort` part is not touched by this Story and Studio does not use it. The Iteration 1 observation about a squeezed name was caused by that control and does not apply to production: the 22 rem step stands.

### Integration obligation

The bar is integrated into the **current production header**: all existing controls (state, name and rename, wrap and close keys) and every approved earlier change stay as they are; the bar's slot is the only addition.

### Impact on requirements and plan

None on `FR-*`, `AC-*`, `SC-*`, dependencies or constitutional obligations. The plan is aligned: section 8 records the completed Sandbox and section 4 the confirmed narrow-header rule and the absence of the effort control.

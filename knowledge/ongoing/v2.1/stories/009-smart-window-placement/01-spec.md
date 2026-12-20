# 009-smart-window-placement — Specification

## 1. Overview

Studio places windows on the page by fixed defaults: the pinned document window stands at the right, an unpinned one in the middle, and each new terminal cloud starts at one place under the terminal placeholder, **a step lower and to the right of the one before it**. A terminal that is wrapped (the Product Owner's "minimized") stays where it is, drawn at the top-right corner of its whole cloud.

This Story adds **lightweight, opportunistic placement** for two window operations only: a terminal cloud that appears **expanded**, and a terminal cloud that is **minimized**. Studio looks at where the windows actually are and, if a convenient free place exists, uses it; if none exists, it does exactly what it does today. It never moves, resizes or minimizes another window, reserves no region and takes nothing from the user's freedom to place and overlap windows.

**Terms.** *Expanded* is the whole terminal cloud; *minimized* is its wrapped state (a small cloud, 340 by 116 px, with the name, the state and the last rows). *Existing placement* is the behavior described above, which is the fallback. *Occupied bounds* are the actual rectangles of what is on the page now (FR-003).

**Smallest practical extension (from inspection, not a design).** The two default places are pure functions in the presentation package (`cloudPlace` for an expanded cloud, the wrapped box anchored at the whole cloud's top-right corner for a minimized one). The pages already hold the rectangles of the document, review and session windows, and the terminal cloud reports every place it is dragged, resized or brought to. The Story needs one more pure choice in front of these places and the page knowing the current rectangle of each terminal cloud. No server, protocol or Core change is expected (a technical decision for `/rdd-plan`).

## 2. Problem Statement

A person who works with several terminals and documents arranges them by hand each time. New terminals pile up a step apart over each other and over what the person already arranged; a minimized terminal sits wherever its large window happened to be, often in the middle of the work. The person wants convenient default places, but not a layout that is imposed, reserved or enforced.

## 3. Goals

- A new expanded terminal lands in free central space, stacked below the terminals already there, when such space exists.
- A minimized terminal lands in the upper-left area, stacked below the minimized ones already there, when such space exists.
- When no suitable place exists, the result is exactly today's behavior.
- The feature stays small, deterministic and cheap: simple rectangle checks, computed only when the operation happens.

## 4. Scope & Out of Scope

**In scope:** the place of a terminal cloud when it first appears expanded (opened by hand from the placeholder, started through the command form, or found already running when the page connects); the place of a terminal cloud when it is minimized, and where it returns on unminimizing; the reading of actual window bounds for those two choices; the fallback; the Product Owner's visual approval in the mandatory Sandbox.

**Out of scope:** the place of document windows (the pinned window's right-side opening and the unpinned window's middle place are unchanged); the review and sessions windows' own default places; any automatic move, resize, minimize, tiling, snapping, cascading, grouping or rearrangement of any window; reserved regions; continuous layout, observation of the viewport, timers or polling; recomputing places when the browser window is resized, when a window is dragged or closed, or when another window opens; persisting any position; new settings, keys or controls; changes to drag, resize, focus, the move-and-resize pad, the terminal's behavior, the cloud's animations or the wrap and unwrap motion; any server, protocol, Core or CLI change; the Sandbox's own unrelated prototypes; new dependencies.

## 5. User Stories

- As a developer running several agents, I want each new terminal to open in free central space below the one before, so that I can see all of them without arranging them by hand.
- As a developer who minimizes a terminal to get it out of the way, I want it to go to a tidy place in the upper left, so that the middle stays free for work.
- As a developer who has stretched a document over the whole page, I want a new terminal to open as it always did, so that nothing is squeezed or moved under me.
- As a developer who arranges windows my own way, I want Studio never to move or resize my windows, so that my arrangement stays mine.

## 6. Functional Requirements

- **FR-001 Two operations only.** Studio chooses a place only (a) when a terminal cloud first appears expanded and (b) when a terminal cloud is minimized (and when it returns, FR-008). No other operation chooses or changes any place.
- **FR-002 Documents unchanged.** The pinned document window still opens at the right and the unpinned window in the middle, as today, at their current widths; a document window occupies only its actual bounds and nothing is reserved for it, with or without an open document.
- **FR-003 Actual bounds.** The choice reads the current rectangle of every window and object that can be in the way: each document window, the review window and the sessions window when open, each expanded terminal cloud (its whole rectangle), each minimized terminal cloud (its small cloud's box), the terminal and archive placeholders with the words under them while those words are shown, and the chips at the page's top left. Two rectangles that intersect (touching edges do not) are in each other's way, with a gap of a few pixels kept between stacked windows (the value is chosen in Plan and approved in the Sandbox).
- **FR-004 Expanded place: central, stacked.** A terminal cloud that appears expanded takes the **first suitable place** in this order: the central place under the terminal placeholder (starting higher than the existing start line when the placeholder's caption is not shown, FR-003), then places directly below the terminals already stacked there, top to bottom. A place is suitable only if the cloud fits entirely inside the usable viewport (the existing margins and top limit) and intersects none of the occupied bounds.
- **FR-005 Every way a terminal appears.** FR-004 applies equally to a terminal opened by pressing the terminal placeholder, one started through the command form (it still grows out of where the paper airplane vanished; only its destination is chosen by FR-004), and one found already running when the page connects (in list order, each seeing the rectangles of those placed before it; OQ-4).
- **FR-006 Size.** A smart-placed expanded cloud has the default size the existing placement gives it. When the free place is shorter than the default, **only the newly opened terminal** may take a smaller height, never below the cloud's existing minimum size (380 by 240 px); if even the minimum does not fit, the place is not suitable. No existing window is ever resized or rearranged to make room. The final dimensions are approved in the Sandbox.
- **FR-007 Minimized place: upper left, stacked.** A terminal cloud that is minimized takes the **first suitable place** in a column at the upper left, directly below the page's top-left chips, top to bottom, one small cloud per place. A place is suitable only if the small cloud fits entirely inside the viewport and intersects none of the occupied bounds. A place freed by closing or unminimizing a terminal is a place like any other and is found by the same top-to-bottom order; nothing is shifted to close a gap.
- **FR-008 Unminimizing.** When a minimized terminal is unminimized, it returns to the expanded rectangle it had when it was minimized, unless the user moved the minimized cloud by hand since, in which case it opens as today (OQ-3).
- **FR-009 Fallback is immediate and exact.** When no suitable place exists, the terminal takes the existing placement: an expanded cloud the step-lower, step-right place under the placeholder; a minimized cloud stays at the top-right corner of its whole cloud. No partial result, no second attempt, no waiting.
- **FR-010 Never disturb others.** Placing a window never moves, resizes, minimizes, closes, raises or reorders any other window, and never changes the user's own arrangement. The placed window comes to the front and takes the focus exactly as an opened or minimized terminal does today.
- **FR-011 Nothing reserved or enforced.** No region is reserved. The user can still move, resize and overlap every window freely, including onto a smart-placed one and onto the upper-left column; the existing limits (minimum sizes, margins, the viewport) are the only limits.
- **FR-012 Only when the operation happens.** A place is computed once, at the operation, from the rectangles at that moment. There is no layout pass, observer, timer, polling or recomputation on resize of the browser window, on drag, on close or on another window's operation, and no stored state beyond the rectangles the page already holds in memory plus, at most, the one rectangle kept for FR-008.
- **FR-013 Deterministic.** The same set of rectangles, the same viewport and the same operation always give the same place.
- **FR-014 Existing behavior preserved.** Dragging, resizing from any edge or corner, the move-and-resize pad, raising, terminal focus and keyboard escape, renaming, closing and its confirmation, the ink-in-water close, the arrival and opening animations, reduced motion, and both themes behave as before. Narrow viewports (below 900 CSS pixels) are handled by the same rules; where the documents take the whole width, FR-009 applies.
- **FR-015 Approval gate.** The behavior is demonstrated in the Sandbox (section 9, AC-012) and the Product Owner approves it explicitly before any production implementation.

## 7. Business Rules

- **BR-1 Opportunistic, not enforcing.** A suitable place is used if it exists; otherwise nothing is forced and the exact existing placement applies. Insufficient space is never resolved by moving, resizing, minimizing or covering an existing window to make room. The only size that may differ from today is the initial height of the newly opened terminal (FR-006); existing windows are never automatically resized or rearranged.
- **BR-2 The user's arrangement outranks the default.** A window the user has placed is an obstacle to be respected, never an object to be adjusted.
- **BR-3 First free place, top to bottom.** Of the suitable places, the earliest in the stated order is taken; there is no search for a best fit and no packing.
- **BR-4 Page memory only.** Positions remain page memory: reloading the page forgets them, as today (`product/visual-world.md`: "Window rectangles … and the cloud's state are page memory only: nothing about them is stored").
- **BR-5 No new capability.** The feature gives the page no new access and the presentation interfaces no new capability; it adds no server message.

## 8. Non-Functional Requirements

- **Performance.** One placement is a pass over the open windows (a handful) with rectangle intersection tests: no measurable cost and no work between operations.
- **Complexity.** A small pure function and its call at two operations, reusing the existing rectangles, limits and the existing default places; no dependency and no new subsystem.
- **Privacy and security.** No data leaves the page, nothing is stored, nothing new is observed. No data classification applies beyond page memory.
- **Accessibility.** Focus, keyboard and the move-and-resize pad are unchanged, and the pad's moves are still reported as before; the placement changes no name, role or live announcement.
- **Product obligations.** **PM-1 (Public Documentation currency)** applies: product behavior changes. Impact check at Specify: pages `studio/terminals` (the cloud's start place, wrap and unwrap) and `studio/visual-world` (the windows paragraph) are affected; `studio/knowledge` (the pinned window) and `reference/glossary` (the "Terminal cloud" and "Document window" entries) are checked and expected unchanged. The sources are `product/visual-world.md` and `product/studio.md`. Plan maps the page updates, Implement runs the Documentation validator, and Reconcile re-runs the impact check after updating Fundamental. **PM-2** does not apply (no presentation release is produced by this Story). The Documentation's `verify-page` digests stay with Issue `Q-036` as in Story `v3/008`.
- **Fundamental amendments proposed for Reconcile.** `product/visual-world.md` (where terminal clouds start, where a minimized one goes, the fallback; "each new one starts below … and to the right of the clouds before it" becomes the fallback statement), `technical/visual-world.md` and `technical/studio.md` (the placement choice and where it is called), and `testing/test-infrastructure.md` (its tests). No `AGENTS.md` change is needed: the Story adds no invariant.

## 9. Acceptance Criteria

All geometry criteria are checked as deterministic rectangle scenarios on stated viewport sizes (Plan defines them) and, for appearance, by the Product Owner in the Sandbox.

- **AC-001 (FR-001, FR-002, FR-012).** Opening a document, unpinning it, closing a window, dragging, resizing the browser window or minimizing no terminal does not change any terminal's place. Opening and unpinning a document place the windows exactly as before this Story.
- **AC-002 (FR-003, FR-004, FR-006, FR-013).** With the pinned document at the right and no terminals, a new terminal takes the central place under the placeholder, intersects no occupied bounds (not the document, not the placeholders, not the chips) and lies inside the usable viewport; repeating the scenario gives the identical rectangle.
- **AC-003 (FR-004, FR-006, FR-010).** With the pinned document at the right and one to three expanded terminals stacked in the center, each new terminal is directly below the lowest of them, as far left as the stack, with the gap, intersecting no other window, and **no other window's rectangle changed**; a terminal whose free place is shorter than the default takes a smaller height, never below 380 by 240 px; the first terminal that does not fit even at that minimum takes the fallback (AC-006).
- **AC-004 (FR-005).** The same place is chosen for a terminal opened from the placeholder and for one started through the command form in the same configuration; the command form's terminal still grows out of the vanishing point of the paper airplane and ends in that place.
- **AC-005 (FR-007, FR-009).** Minimizing a terminal places its small cloud at the top of the upper-left column, below the chips; the next minimized one goes directly below it; a third likewise; a place freed by closing the first is used by the next minimized terminal; no minimized cloud is moved to close a gap.
- **AC-006 (FR-009).** With a document the user stretched over the whole usable viewport, a new terminal takes exactly the existing placement (the step-lower, step-right place under the placeholder, clamped as today). In a configuration where the stack is full, the result is the same existing placement. With the upper-left column full, or blocked by a window the user put there, a minimizing terminal stays at the top-right corner of its whole cloud as today. The document is never moved or resized.
- **AC-007 (FR-003, FR-011).** A window the user dragged into the central place or the upper-left column is treated as an obstacle: the next placement avoids it or, if nothing fits, falls back; it is never moved.
- **AC-008 (FR-008).** Unminimizing a terminal that has not been moved since it was minimized returns its whole cloud to the rectangle it had before; one the user dragged while minimized opens as today.
- **AC-009 (FR-011, FR-014).** After any smart placement the user can drag it, resize it from every edge and corner, overlap it and use the pad, with the same limits as before; terminal focus, keyboard escape, rename and the close confirmation are unchanged; reduced motion and both themes show no regression.
- **AC-010 (FR-012, BR-5).** No timer, observer, polling or message to the server is added by the feature (checked by inspection and by a test that no recomputation occurs between operations).
- **AC-011 (FR-014).** At viewport widths below 900 CSS pixels, where the pinned document takes the width, a new terminal falls back or finds a free place by the same rules; no window leaves the viewport.
- **AC-012 (FR-015).** The Sandbox demonstrates: a document at the right with several expanded terminals stacked in the center; several minimized terminals in the upper-left column; a manually enlarged document covering most or all of the space; a workspace where no place is suitable and the fallback is used; and at least a small (about 800 by 600), a laptop-height and a large viewport. The Product Owner's explicit approval is recorded before Tasks.
- **AC-013 (FR-001 to FR-015).** `product/visual-world.md` and the affected Documentation pages state the behavior and the fallback truthfully at Reconcile, and the Documentation validator passes (PM-1).

Coverage: FR-001 → AC-001; FR-002 → AC-001, AC-002; FR-003 → AC-002, AC-003, AC-007; FR-004 → AC-002, AC-003; FR-005 → AC-004; FR-006 → AC-002, AC-003; FR-007 → AC-005; FR-008 → AC-008; FR-009 → AC-005, AC-006; FR-010 → AC-003; FR-011 → AC-007, AC-009; FR-012 → AC-001, AC-010; FR-013 → AC-002; FR-014 → AC-009, AC-011; FR-015 → AC-012.

## 10. Edge Cases

- A very small viewport (about 800 by 600, or less): the whole cloud's minimum size may not fit in any free place; the fallback applies, and the existing clamp keeps the window inside the viewport.
- Many terminals: the central stack fills; later terminals take the existing step-lower, step-right placement and overlap, as today.
- The terminal limit of the server: unchanged; a refused terminal has no place.
- A terminal closing while its place is being chosen, or a window closing between two placements: the choice reads the rectangles at its own moment only.
- A minimized terminal the user dragged out of the column: its place is an obstacle like any other; the column's free places stay free for the next one.
- A terminal opened while the confirmation of another's close is shown: placement is unaffected; the confirmation's rule (a wrapped cloud unwraps to show its question) is unchanged and, unwrapping for the question uses the same return rule.
- A terminal whose window was resized by hand before it is minimized: its rectangle at that moment is the one kept.
- The placeholder's words (the restart and unavailable notices) appear after a terminal is placed: they may overlap a window; the existing behavior of the words is unchanged and nothing is moved.
- A narrow viewport where the pinned document takes the whole width: FR-009.
- The browser window shrinks after placement: existing clamping only; nothing is recomputed.

## 11. Dependencies

- **Existing behavior this builds on:** `product/visual-world.md` (the terminal clouds, the wrapped cloud of 340 by 116 px, the windows paragraph) and `product/studio.md`; `technical/visual-world.md` and `technical/studio.md` (the page's windows and clouds); the presentation package's window arrangement rules (`cloudPlace`, `pinnedPlace`, `unpinnedPlace`, the limits `documentLimits` and `cloudLimits`, the wrapped box) and the cloud's rectangle reporting.
- **Constitution:** `AGENTS.md` §6 (local-first, project isolation, shared presentation: no real machine capability for presentation consumers). The change is page-only, bundled in Studio; the shared presentation package may carry the pure choice (a Plan decision) without any capability.
- **Public Documentation:** PM-1 (section 8).
- **Sandbox:** mandatory, in the project-defined root `apps/sandbox/`, with no production dependency on it (`AGENTS.md` §6).
- **Registries:** no Known Behavior decision applies; no Issue is registered by this Story. Issue `Q-022` (the search kite over objects in a small window) and `Q-019` (the narrowest cloud's header) concern other overlaps and are untouched.

## 12. Open Questions

None open. The Product Owner decided the four questions raised at Specify on **2026-12-19**; the decisions bind this specification:

- **OQ-1, approved (option C).** The stack starts higher when the placeholder's caption is absent. The newly opened terminal may take a smaller height when necessary, within the existing minimum dimensions. Existing windows are never resized to accommodate it. Final dimensions are approved in the Sandbox (FR-004, FR-006, BR-1).
- **OQ-2, approved.** An 8 px gap between stacked windows, subject to Sandbox review (FR-003).
- **OQ-3, approved (option A).** An unminimized terminal returns to its previous expanded rectangle unless the minimized cloud was moved by hand (FR-008).
- **OQ-4, approved (option A).** The same algorithm places existing terminals when the page reconnects, in list order (FR-005).

**Standing constraints from the Product Owner:** the algorithm stays extremely lightweight, deterministic and opportunistic; the exact existing placement is the fallback; no settings, persistent layout storage, continuous layout calculation, complex packing or new infrastructure. The Sandbox is mandatory and needs the Product Owner's explicit approval before production implementation.

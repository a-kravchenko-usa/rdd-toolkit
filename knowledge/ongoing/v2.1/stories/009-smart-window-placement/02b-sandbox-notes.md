# 009-smart-window-placement — Sandbox notes

## Case

- **Case:** `apps/sandbox/src/experiments/v2.1/009-smart-window-placement/` (`index.tsx`, `placement.ts`, `case.css`).
- **Route:** `#/v2.1/009-smart-window-placement`; with the Sandbox's development server on its default address: **http://127.0.0.1:5173/#/v2.1/009-smart-window-placement** (started with `npm run dev -w @rdd-toolkit/sandbox`, loopback only).
- **Mock only:** nothing is read, stored or sent. The existing places (`cloudPlace`, `cloudsTop`, `placeholderPlace`, `archivePlace`, `pinnedPlace`, the limits, `clampRect`, `moveRect`, `resizeRect`, `moveWrapped`) are the production presentation functions, so **the fallback is exactly today's placement**. The choice itself (`placeExpanded`, `placeMinimized`) is the case's own prototype (`placement.ts`), written to the approved plan (sections 1.2 to 1.4); it also returns a reason with each answer, which production will not. Production gets a fresh port after approval.

## What it shows

A stage of any size (presets 800 × 600, 1280 × 800, 1440 × 900, 1920 × 1080, or typed width and height), drawn at real size and scaled to fit the window ("Fit"; "100%" for scrolling). On it: the top-left chips, the terminal placeholder (a press opens a terminal) and the archive placeholder, optional placeholder words, a document at the right (its existing place), a review window, and terminal clouds drawn with the real cloud outline.

- **Open:** *Open terminal*, *Open from command form* (the same rule, as FR-005), or the placeholder. Each cloud carries a tag: green (the new rule: *first row*, *below the stack*, *column*, *restored*) or red (*fallback*, exactly today's placement); hover for the reason, and read the list under the stage ("What was decided").
- **Minimize / restore:** the **–** key minimizes (the small cloud goes to the upper-left column if a place is free); **Restore** unminimizes (back to the earlier rectangle, unless the small cloud was dragged).
- **Drag and resize:** every window and cloud (title bar or body; any edge or corner), by the production rectangle rules and limits. A window moved or resized by hand counts as an obstacle at the next operation.
- **Fallback:** *Stretch document*, a full stack, a blocked column, an unreadable window ("a window's bounds cannot be read", the reliability rule) and a viewport too small each show the red tag. An unmoved fallback cloud is redrawn from its list position, so closing one shifts the others, as today (plan P-5).
- **What Studio sees:** draws the rectangles the choice reads, to check why a place was refused.
- **Scenarios** (buttons A to E, re-run at each viewport): A document at the right with terminals stacked; B three minimized in the upper left; C document stretched over everything; D upper-left column blocked by a window; E no room left, the fallback. *Empty*, *Reset* and *dark* are also offered.

## Checked by the agent (2026-12-19), not an approval

Typecheck and lint of the case pass. In the in-app browser (Chromium, 1440 × 900 and 1920 × 1080): scenario A at 1440 × 900 stacks two terminals (660 × 420, then 660 × 333 directly below) and falls back for the third; the third at 1920 × 1080 has 67 px below the stack, so it falls back by the rule; scenario B puts three small clouds in the column; C and the 800 × 600 case give the fallback; Restore returned a minimized cloud to its earlier rectangle, and to today's rule after a drag. Dark theme, WebKit, touch and keyboard were not looked at; the real Studio page is not involved.

## Notes for the Product Owner's review

- **The stack depends on the height.** With the 8 px gap, the default 660 × 420 cloud and the 240 px minimum, a viewport of 900 px or less holds one full-size terminal and one shortened one (333 px at 1440 × 900); 800 × 600 with a document holds none (the narrow layout makes the document take the width). Three stacked terminals need a viewport about 1100 px tall or more. This is geometry, not a defect; it is the thing to judge.
- **Open for the review:** the 8 px gap; whether a shortened terminal is acceptable (it is the only size change); where the column sits beside a document (the free band to its left); the minimized column's start (just below the chips).
- No effect on `FR-*`, `AC-*`, `SC-*` or the plan has been found so far; any change the Product Owner asks for that does would go through the refinement gate.

## Product Owner decisions

**2026-12-19, the Product Owner: "Approve".** The prototype's behavior is approved as shown: opening (placeholder and command form), the central stack that is extended first, the shortened new terminal within the 240 px minimum, the 8 px gap, the free band beside a document, the minimized column starting below the chips, restore unless dragged, drag, resize, and the exact fallback (including the unreadable-bounds fallback and the index-based shift of an unmoved fallback cloud). No change to any `FR-*`, `AC-*`, `SC-*` or to the plan was asked for or found: the prototype is aligned with the approved plan, so no refinement is pending. The tunables of plan 1.3 stay as prototyped (`GAP` 8, single pass).

# 008-project-readme-scroll — Sandbox notes

## Case

- **Case:** the existing Architecture gallery, extended at the top (the Product Owner's instruction, 2026-12-18): `apps/sandbox/src/experiments/05-architecture-gallery/` (new `ScrollDemo.tsx`, mounted in `index.tsx`).
- **Route:** `#/05-architecture-gallery` (the filter accepts "scroll", "readme").
- **Mock only:** nothing is read or opened; a press only says what it would do.

## Iteration 1: four candidate drawings (2026-12-18)

Four drawings (standing roll, lectern, plinth, hanging scroll) were shown at the top of the gallery, in the empty ground place beside the fruit tree and the pad rocket (the plan's variant A).

**Product Owner's choice: D, the hanging scroll**, with one correction: "the bottom circle part must be removed, it must look like the other documents, staying on the sticks". Applied: the bottom rod with its two round knobs is gone; the sheet is fixed to both posts under the crossbar like the other documents' sheets. A second correction followed ("the bottom circle under the scroll"): the stone bed under it is also gone, so only the two posts touch the ground, as only the sticks of the other documents do. Options A to C and their code were removed.

## Iteration 2: the scroll in the document family; terminal close animations (2026-12-18)

- **Scroll, third correction:** the upright posts drawing was dropped. The Product Owner asked that the scroll be laid out like the other document objects of the catalog, at their default angle, on stays only. It is now `readmeScroll.tsx` in the document family (the same kit, the two short stays, the sheet at the row's place and angle): a parchment sheet with a roll at each end, writing and the name "README.md". Catalog group "Documents outside knowledge". How this reads next to the fruit tree and the rocket in the world is still to be shown (placement variant A).
- **Not part of this Story's requirements:** the terminal close animation. At the Product Owner's request the case also tried candidate animations for closing a terminal, because the current puff is disliked. The Product Owner chose **"Ink in water"** (the cloud blurs and loosens, its colours bloom outward in soft patches until the water is clear, 1100 ms); the other candidates and their gallery section were removed. This concerns existing terminal behavior, outside `FR-001` to `FR-013`; making it real is a separate decision (Story or Bug Fix, the Product Owner's call) and enters this Story's plan only if the Product Owner says so. In the case the live cloud dissolves itself, so the page would have to keep the cloud mounted for the animation.

## Iteration 3: both brought into the two-cities case, then corrected (2026-12-18)

- **Case:** `apps/sandbox/src/experiments/04-two-cities/` (route `#/04-two-cities`).
- **Scroll:** drawn in the document family (`readmeScroll.tsx`, shared with the gallery). First placed in the empty place after the rocket; **corrected at the Product Owner's request to stand "to the left of the Git tree"**, i.e. on a place of its own *before* the fruit tree on Ongoing's root (placement variant B of the plan: the place exists only while the project has a README.md, so without one nothing is drawn and no space is reserved, and the opening view stays the same). With a README the opening view centres the rocket so the scroll, the tree and the rocket are all in view. A native button "Project README" (tooltip, accessible name) opens the mock README.md read-only in the ordinary document window. A checkbox in "Two cities controls" switches the mock README off and on. **Impact on the plan:** the plan preferred variant A (the empty place); this choice is variant B, which shifts the level's indices and the opening place when a README exists, a risk the plan named. If the Product Owner approves it, `/rdd-plan` must be refined (plan section 1.3) before Tasks.
- **Ink in water on terminal close:** corrected after the first try, which removed the cloud at once and played the dissolve behind it (and, in development, also played it as a terminal opened, because the frame's "gone" callback also fires when React simulates an unmount). Now the **live terminal window itself** blurs and fades (`inkDissolve.tsx`, a CSS animation on the cloud, which stays mounted and is then removed); no "gone" callback is used. Later corrections at the Product Owner's request: the soft patches were dropped (they did not match gallery option 4), and the animation was made twice as fast (550 ms) along one ease-in-out curve. Reduced motion: over at once.
- Mock only: the README text is one of the case's two sample documents; no file is read.
- Not yet shown: light and dark themes side by side, small windows, keyboard use of the scroll's button, toggling the README while the world is scrolled.

Checked in a browser on 2026-12-18: the new catalog row (light theme) and scrubbed frames of the close tiles. Not yet looked at: the dark theme of the new pieces, small windows, the world as a whole.

## Approved UX decisions (2026-12-18, the Product Owner: "I can call the sandbox step closed")

Case: `04-two-cities` (route `#/04-two-cities`), with the document-family drawing `05-architecture-gallery/readmeScroll.tsx` (catalog row there).

1. **Appearance:** the scroll is drawn in the document family: a parchment sheet with a roll at each end, writing and the name "README.md", lying along the ground on two short stays, at the row's default angle and size, in both themes. No stone bed, no upright posts.
2. **Placement:** on Ongoing's root, on a place of its own **before the fruit tree** ("to the left of the Git tree"), existing only while the project has a root README.md. The opening view centres the rocket so the scroll, tree and rocket are all in view; without a README nothing is drawn, no space is reserved and the opening is as before.
3. **Interaction:** a native button "Project README" over the drawing (tooltip and accessible name); pressing opens the README in the ordinary document window, read-only; the scroll lights while pointed at or focused, as the tree and the rocket do.
4. **Outside this Story's requirements:** the terminal close ("Ink in water": the live window blurs and fades in place, 550 ms, one ease-in-out curve) and the terminal opening twice as fast (400 ms) are in the same case. They change existing terminal behavior and are not part of `FR-001` to `FR-013`; making them real is a separate decision.

## Pending refinement (the refinement gate)

The approved prototype differs from the approved plan, so Sandbox was not marked Completed until `/rdd-plan` refined `02-plan.md` within this Story first. Affected items:

- **Plan 1.3 (placement):** variant B (a place of its own, before the tree, existing only with a README) is approved in place of variant A (the empty place). It adds a level entry that shifts the level's indices and the opening place when a README exists; the plan listed this as a risk to be shown in the Sandbox: it was (the journey, the opening and the way back work in the case; selection memory with a toggled README was only lightly exercised).
- **Plan 1.2 (parts):** the drawing is a document-family board on the place's `Placed` geometry (as `journalBoard`, `tasksBoard`), not a new upright `Scroll` object on the ground; its button lies along the place; the object is a level entry's drawing, so the presentation world's handler carries the README part (the place appears only when the part is supplied).
- **Plan 4 (interface) and SC-001/SC-002:** hover and focus light the scroll; with a README the opening view differs from today's by one slot, without a README it is unchanged (SC-002's oracle must compare the no-README world, not the world with a README).
- **No change to `FR-*` or `AC-*`:** `FR-002` (near the tree and the rocket, scrolls and turns with the level), `FR-003` (no space reserved) and the rest hold; the correction is to the plan only. **No change to `SC-*` identifiers.**

## Status

Prototype approved by the Product Owner on 2026-12-18. The refined plan was approved the same day, so the prototype is aligned with it and Sandbox is **Completed**. No impact on the specification.

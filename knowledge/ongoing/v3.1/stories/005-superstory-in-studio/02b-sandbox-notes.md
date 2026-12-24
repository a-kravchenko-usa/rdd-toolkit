# 005-superstory-in-studio — Sandbox notes

**Case:** `apps/sandbox/src/experiments/v3.1/005-superstory-in-studio/`, route `#/v3.1/005-superstory-in-studio`. Mock data only; no production file is changed.
**Start:** `npm run dev -w @rdd-toolkit/sandbox`, then <http://127.0.0.1:5173/#/v3.1/005-superstory-in-studio>.

## Order (Product Owner, 2026-12-23)

1. **The building and its flag.** Approved.
2. **What was left:** the hub object, the neutral building, the board and the letters are approved. So is the "paused" banner.

## Step 1: the chosen shape (Product Owner, 2026-12-23)

None of the variants A, B and C is used. The Superstory's building is a **stepped high-rise, three towers grown into one**. This is the shape only, without any state.

| | Decided by the Product Owner | As drawn |
|---|---|---|
| Whole width | 1.5 of a finished Story | 1.5 |
| Central tower | The tallest, one storey higher than a finished Story; a little under half of the width; in front | 6 storeys (a Story has 5); 0.46 of the width |
| Left tower | About two thirds of the central one; slightly behind, slightly darker walls | 4 storeys |
| Right tower | About one third of the central one; slightly behind, slightly darker walls | 2 storeys |
| Walls, windows, lines between storeys, flat roofs | A Story's, so that it reads as its relative | A Story's measures and materials |
| Door | One, in the central tower, a little larger than a Story's | 1.25 of a Story's |

- Calm: no pictures, badges, charts or extra colors on the walls.
- The three towers are a fixed silhouette. They do not stand for parts, and their number never changes.
- The Product Owner's sketch did not reach the session; the shape follows the written description. **Shape and style approved by the Product Owner on 2026-12-23.**

**Decided while drawing, open to change**

- The towers are straight. A Story narrows toward the top; here that would open gaps between the towers.
- The roofs are bare. The gold roof and the mast of a finished Story say "finished", which is a state.
- The height follows the amount of documents, as a Story's does. "One storey higher" holds for a Story of the same size; a small Superstory is lower than a large Story.
- The name lies beside the building, as a Story's does, 5 px further out, so that the left tower stays visible.
- Pointing at it lights the windows and the door. At night two of three windows glow in columns, as on a Story.

**For the decision about the state** (answered by the banner below)

- Whole walls without a crane look finished. Without a sign of its state, a Superstory in which nothing has begun looks like a finished building.
- FR-004 and FR-005 ask the building to show progress, in progress, paused, waiting, closed and "no information". With calm walls, the roofs, the ground, the place beside the building and its name remain for that.

**Differences from the specification, reported to the Product Owner, nothing changed**

- FR-032 and AC-002 say that the building is chosen from two or three variants in all listed states. The chosen shape is none of the variants and has not been shown in any state.

## The building and its flag (Product Owner, 2026-12-23)

**The building is approved** as drawn above. The side towers keep their light walls and the building its width of 1.5; colored side towers and a width of 1.8 are dropped.

**The flag, in the Product Owner's words:** a plain flat rectangle with four straight edges; one even green, the soft green of the flag before; one thin straight cream stripe near each end; no waves, folds, bends, darker bands, cut edges or shadows on the cloth, and no movement at all. The icon and the count stand straight. It only becomes longer with the number; the text size, the stripes and the margins stay the same.

**Approved on 2026-12-23** with the page "What is left", on which it stands. (The picture sent with the description showed the flag before it; the flag follows the words.)

**Why a flag:** among ordinary Stories one had to look closely to notice a Superstory. It must be recognized at a glance, without reading.

**Measures (`flag.tsx`), in px at rest:** 30 from the mast to the free edge; 50 long for "2/4", 55 for "7/12", 82 for "999/999", 98 for "no information"; stripes 2.2 from the ends; text 11. Green `#4f7c66`, at night `#4d7865`; stripes and print in cream. It begins 17 above the roof, 4 more than before, so that it covers nothing of its own roof. Measured in the row and in the city while scrolling: the print keeps at least 6.4 px from every edge, and the flag covers no building, name or neighbor.

**One icon only, the first that is true:** waits for the user's decision, in progress, paused, not started, finished (closed). Records that cannot be read: "no information". Everything else is said in words and on the hub object.

**Icons:** a ring in one line weight, and in it a dot (waits for your decision), a half (in progress), two bars (paused), nothing (not started) or a tick (finished). The dot, the half, the empty ring and the tick mean the same on a Story's board.

**Cases that fit none of the five** (approved with the text of FR-004):

| Case | The flag |
|---|---|
| Some parts finished, none in progress or paused, the next not begun | The count without an icon, "2/4" |
| All approved parts finished, but not closed | The count without an icon, "4/4"; the tick stays for closed |
| No part listed, or all removed | "no parts" |
| Only proposed parts | The icon "waits for your decision" without a count (FR-005 forbids "0 of 0") |
| One row or the closure cannot be read, the rest can | "no information", although a part may be known to wait or to be in progress |

## The other objects (Product Owner, 2026-12-23)

All on the page "What is left" of the case, by day and by night. Flat, still, in the city's own colors. **All four are approved.**

1. **The hub object** (`hub.tsx`). A list on the framed paper of a Story's card, 102 px high instead of 62 and as wide as it needs. Number, name, count and closure stand at its head; below, the parts in the table's order, each with mark, number, name and status. Up to 12 parts in two columns; beyond that the last place says "and 19 more". An approved part without a folder reads "no folder yet" instead of "not started". A table out of date adds two quiet amber lines, which name the part, both statuses and `/rdd-sync-superstory`, and take two places in each column. An unreadable table shows the city's dashed "NOT RECORDED". At real size its text is 7.6 px, like that of a Story's card (7.5); the entries' list says everything in words.
2. **The neutral building** (`neutral.tsx`). A closed block of bare concrete with a flat roof and a door. Its windows are only dashed outlines, the city's sign for "no information". No storeys, crane, towers or flag.
3. **The "paused" banner** (`paused.tsx`), in the Product Owner's words: it hangs from a thin bar at the top of the building or its scaffolding and runs down along the middle of the front, over about 70 % of the height and 60 to 65 % of the width, so that the floors stay recognizable on both sides; it may cover the middle of the floors. Flat, straight and still; slate blue, a thin cream stripe near each end, a cream outline at night. The word "PAUSED" runs in the direction of the name label. The crane stays as it always was; a finished Story gets none, and the banner hangs on its front. It covers no name label and no neighboring building.
   - **Approved** for the case that it matches this description. It does. No picture arrived.
   - **As drawn:** slate blue `#4c5b7e`, 70 % of the height, 62 % of the ground floor's width, the word at 16 px.
   - **Measured** on 88 banners: all eight stage pictures by day and by night, the lowest and the tallest building, four pairs of neighbors, tilts from -45 to -10 degrees, long names. Least free distance: 4.7 px to a name, 49 px to the hub object, 57 px to a neighbor. A control with banners pushed aside was reported. Page "Checks of the banner".
4. **The board and the letters** (`panels.tsx`). The board of a Story with two rows, "Change this Superstory" (`/rdd-superstory`) and "Refresh the parts table" (`/rdd-sync-superstory`), the second suggested only while the table is out of date. In a version, the New Story letter begins with "Story" or "Superstory", "Story" selected; inside a Superstory, with the approved parts that have no folder yet and "Another Story", nothing selected.

## Corrections of the specification and the plan (approved and applied on 2026-12-23)

- **Specification:** section 5 (first user story), FR-003, FR-004, FR-005, FR-014, FR-031, FR-032, FR-033, AC-002, AC-003, AC-004 and section 12 (a paused part inside; the building and its flag).
- **Plan:** sections 1, 3.3, 4.2, 7.1 (UT-3, UT-7), 8 (points 1 and 4) and 9 (R-3).

The Product Owner approved the text as shown, with the places about the "paused" sign replaced by the rules of point 3 above.

## Rejected on 2026-12-23: other kinds of banner, other flags and other "paused" signs

- A hanging cloth on a crossbar (A), a vertical sign on brackets (B) and a built-in panel (D). Kept under "Rejected" in the case (`banners.tsx`).
- A waving flag: its text moved with the cloth and out of rhythm with it, which looked cheap.
- A redrawn still flag in a darker green, with two folds, without stripes.
- The first flag standing still, with its waves, fold and cut edge.
- As the "paused" sign: a square slate-blue plate with two bars on the crane's arm; and a banner on two ropes from a longer crane arm, beside the building and outside its name.
- A flag of one size whose text becomes smaller with the number: at "999/999" only 7.5 px.

These flags and signs are not kept in the case.

## Rejected on 2026-12-23: the raspberry banner

A cloth as wide as the central tower over its upper storeys, in raspberry, with an exclamation mark for "waits for your decision". The Product Owner: the color is foreign to the city, it covers the tower like a discount sticker, and the exclamation mark shouts. What worked: a Superstory was noticed at once.

## Rejected on 2026-12-23: variants A, B and C

| Variant | Idea | With many parts |
|---|---|---|
| A. One house | One window for each part, under one roof | Up to 15 windows, then "+N" |
| B. Hillside | One small house for each part, on shared terraces | Up to 15 houses, then "+N" |
| C. Hall with a round window | One pane of the round window for each part, the count in its middle | Up to 24 panes, then "+N" |

**The same in all three**

- The count of FR-005, a dash when it cannot be given, "new" when only proposed parts exist.
- A part's mark differs by shape and color: a tick (finished), a half-filled pane (in progress), two bars (paused), an empty pane (not started), a dashed outline (proposed), a dash (cannot be read). Removed parts are not drawn.
- Signs on the roof: the mark for in progress, the mark for paused, and a round blue sign with an exclamation mark (waiting for you). A gold star stands for closed, and nothing for "all finished, not closed".
- A table that is out of date is a small sand-colored sign with two arrows beside the count, unlike "waiting for you".

**Views:** kept under "Rejected variants" in the case, side by side and in every state (`rejected.tsx`, `variants.tsx`, `parts.tsx`). Their marks and signs are not approved either.

**Found while building it**

- Trees are drawn in front of the buildings and covered a count placed near the ground. The count must stand high on the building.
- A Story has a crane while it is unfinished. No variant uses one, so that the two are not confused.

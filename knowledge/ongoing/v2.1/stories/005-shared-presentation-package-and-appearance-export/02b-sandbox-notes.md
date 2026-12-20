# 005-shared-presentation-package-and-appearance-export — Sandbox notes

- **Iteration:** S1, 2026-12-17, under the Product Owner's instruction "T-2 — Sandbox S1", against spec Revision 3 and plan Revision 2 (plan §9).
- **State:** approved by the Product Owner on 2026-12-17, with the way-back offset change recorded in §7. Sandbox S2 is not authorized.
- **Case:** `apps/sandbox/src/experiments/v2.1/005-shared-presentation/` (the path approved in plan §9), route `#/v2.1/005-shared-presentation`.

## 1. Opening the experiment

From the repository root:

```bash
npm run dev -w @rdd-toolkit/sandbox
```

Then open <http://127.0.0.1:5173/#/v2.1/005-shared-presentation> (if Vite prints another port, use that one). Four tabs, one per review area. Mock data only; nothing is saved or run.

## 2. Approved design

One design per area, as approved on 2026-12-17 (§7).

### 2.1 Way-back colours (`Q-020`, FR-046)

Cream lettering on a deep sage board, in both themes.

| Value | Today, day | Today, night | Proposed, day | Proposed, night | Where the proposed value comes from |
|---|---|---|---|---|---|
| Face | `#6f9d7e` | `#5f8f72` | `#47705a` | `#2f4f3f` | the same sage tone's existing `dim` |
| Lettering, arrow, inner border | `#fdf1e8` | `#3b3758` | `#fdf1e8` | `#f3e6dc` | existing `label.plate` by day, existing `label.text` by night |
| Rim / drop | `#58856a` / `#47705a` | `#46705a` / `#2f4f3f` | `#365746` / `#2b4638` | `#233c30` / `#1a2e24` | new: darker steps of the face, so the bevel stays |
| "BACK" opacity | 0.9 | 0.9 | 1 | 1 | |
| Hover, white over the face | 0.10 | 0.10 | 0.05 | 0.05 | the 3 px nudge is unchanged |

Shape, size, place, poles, motion and behaviour are unchanged.

### 2.2 Move and resize without dragging (FR-030)

- One **four-arrow key** among the frame's existing controls: beside close (and pin) on a floating window, before wrap and close on the terminal cloud, and beside the unwrap mark on a wrapped cloud.
- It opens one small **pad**: four move buttons, width − and +, height − and +, Done, and a line that says what happened or that a limit is reached.
- **Single pointer:** one press is one step of 24 px. The pad stays where it opened while the frame moves.
- **Keyboard:** Tab to the key, Enter opens the pad with the focus inside; arrows move, Shift + arrows resize, Escape or Done closes and returns the focus to the key.
- Every result goes through the frames' existing `moveRect`, `resizeRect` and `clampRect`. Growing takes the far edge first and then the near one, so a window standing against the right edge can still widen. A wrapped cloud has a move-only pad with the bounds of its own drag.
- Dragging is unchanged.

Of the two forms plan §9 named (title-bar Arrange menu, inline handles with buttons), this is the first. Inline handles were not built: they would add permanent chrome to every frame.

### 2.3 Optional carousel control (FR-064)

- Two round chips, **‹** and **›**, bottom right of the world's region, drawn with the world's existing chip tokens. One press is one entry.
- At a city's root, the chip that points past the city's edge becomes the journey in words: **Go to Fundamental ›**, **‹ Go to Ongoing**. Inside a folder there is no journey; a chip with nowhere to go is dimmed.
- It calls only the existing `center` and `travelTo`: no new movement or timing.
- **Off by default. Studio renders nothing of it.** Studio's recorded SC 2.5.7 carousel limitation (plan §4) is unchanged and is not resolved by this option.

### 2.4 The world in a contained region (FR-033, FR-066)

- The world, way back, breadcrumbs, windows and pad lay themselves out against the measured region and are clipped by it.
- **At 640 px of region width and wider, nothing changes. Below 640 px, the world's picture is laid out at 640 px and scaled down as one** (to 50 % at 320 px). Breadcrumbs, the way back, the carousel chips, windows and the pad are not scaled.
- Why: without this, at 320 px the planet's grass fills the region and the buildings are almost entirely off its right edge (the "Without the proposal" switch shows it).
- In a region narrower than 900 px with the carousel chips shown, the way back's board stands **58 px** above the region's bottom border (Product Owner's feedback, §7). Without chips, and from 900 px, it keeps Studio's 72 px.
- Known cost: the names painted on buildings and billboards are small at 320 px. The breadcrumbs, the entries list and the drawing's accessible names are unaffected.

## 3. Findings

- **`Q-020` is wider than recorded.** The Issue records 2.8:1 (light) and 3.0:1 (dark), the two end states. Because the palette is blended by daylight and `label.plate` turns from cream to plum, today's lettering reaches **1.00:1 at twilight** (about 18:30 with a 6–18 day): it is invisible for a while every evening and morning. This is the same finding with new evidence, so no new Issue is registered and the Issue's status is unchanged. FR-046 already requires 4.5:1 at every reference instant, so no requirement changes.
- **The proposed colours measure at least 4.54:1** over the whole day in two-minute steps, in all four seasons, for the folder name, "BACK" and the hovered state (5.06:1 or more without hover).

## 4. Impact on the specification and plan

None found. FR-030, FR-046, FR-064, FR-066, their acceptance criteria, the dependencies and the constitutional obligations are unchanged. The values and forms above are the choices plan §9 assigned to S1. If the Product Owner asks for something outside them, the Plan–Sandbox loop applies.

## 5. For Tasks and Implement

Package-ready modules, in the case's `candidate/`. They move into the package at M10 (the region measurement with M3/M7); only their foundation import path changes.

| Module | Holds | What Implement adds |
|---|---|---|
| `wayBack.ts` | the sign's tokens, hover amount, "BACK" opacity | `BackSign` reads them. The case lays them over the real sign with review-only CSS, which is not carried over |
| `arrange.ts`, `ArrangeControl.tsx`, `arrange.css` | step maths, the pad, the two keys | the key in `DocumentLayer`'s title bar; a keys slot in `Cloud`, including its wrapped form (the case places the key from outside); the wrapped move rule, today inline in `Cloud.tsx`, shared with the pad instead of restated |
| `CarouselControls.tsx`, `carousel.css` | the optional chips | the `carouselControls` option of `World`, default `false` |
| `region.tsx` | measured region, `worldFit`, `wayBackHeight` | part of `Region`; `worldFit` applies to `layout="contained"` only, so Studio in a narrow browser window is unchanged |

One Sandbox-only change outside the case: `apps/sandbox/src/world.ts` re-exports `resizeRect`, which the foundation's entry does not list yet (plan-contracts §2 exports it from `./windows`).

## 6. Verification of the prototype

- Sandbox typecheck and lint clean; its existing tests pass (9 files, 95 tests); its build succeeds. No test was added or changed.
- Checked in the in-app Chromium pane: both way-back renderings and their readouts; the pad by clicks and by keys on the window, the open cloud and the wrapped cloud, with Escape returning the focus to the key; carousel steps, the journey to Fundamental and nothing rendered when off; a 320 px region with a level entered, the way back, and, at 200 % text, an open document and the pad inside the region.
- **Not checked:** WebKit or Safari, touch, VoiceOver or other assistive technology, reduced motion, and Studio itself (no production code was touched). These stay with M10, M11 and plan §8.6. The case is not evidence that any acceptance criterion has passed.

## 7. Product Owner decisions

- **2026-12-17, first review of S1.** "Amazing! I do like it. One thing to improve: at the World in a container back sign is not proportionally high and almost touches the scrolling list, can we move it closer to the bottom screen border, make the offset half of the current one."
  - Applied: at 320 px the board's distance from the bottom border went from 116 px to 58 px, measured in the in-app browser. It stays clear of the carousel chips. Sandbox typecheck, lint and tests pass.
- **2026-12-17, approval.** "Approve S1". All four areas of §2 are approved as shown, including the offset change above. Aligned with plan Revision 2; no Plan–Sandbox loop is needed.

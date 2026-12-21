# 005-project-launcher — Sandbox notes

Scope (specification `FR-029`, plan section 12): the launcher object in the world's top-right area, its states, the creation, management and Remove interfaces, the built-in icon set and the default icon, and the Stop control with its confirmation (decision `P-3`). Mock data only; nothing is read, written or started.

## Iteration 1 (2026-12-20): first prototype, awaiting the Product Owner's review

**Case.** There is **no separate case folder**: by `FR-029` the candidates sit at **the very top of the existing Architecture Gallery case**, so that section *is* this Story's Sandbox case.

| | |
|---|---|
| Route | `#/05-architecture-gallery` (the first section, titled "Project launcher (Story v2.2/005)") |
| Code | `apps/sandbox/src/experiments/05-architecture-gallery/launcher/` (`LauncherDemo.tsx`, `candidates.tsx`, `faces.tsx`, `interfaces.tsx`, `stop.tsx`, `launcher.css`); one import and one line in `05-architecture-gallery/index.tsx` |
| Run | `npm run dev -w @rdd-toolkit/sandbox`, then open `http://127.0.0.1:5173/#/05-architecture-gallery` (the filter box in the gallery's corner also finds it with "launcher") |
| Real | The world's own sky, planet, satellite, kite, clouds, title bar and window tokens; Studio's own placement rules (`placeholderPlace`, `archivePlace`, `pinnedPlace`) |
| Mock | The chips' widths (measured in the real page at implementation), every operation (a timer), the upload samples (drawn into canvases) |

### What the case offers

1. **Five candidates, each in five states, side by side** (a matrix), in light and dark, with the pointer states (hover, focus, pressed) pinnable for inspection.
2. **A simulated Studio page** at 1,440 × 900, 1,024 × 768 and 800 × 600, with a pinned document window that can be opened, and the measured rectangles that can be shown.
3. **Press the object**: creation (name, icon, Create; one informational sentence names the fixed location; there is no location control) with the transition after creation; management (change icon, rename, reveal, repair, create again, forget, remove with its confirmation); the reason when *unavailable*.
4. **The icon set**: the default RDD Studio icon and eight built-ins, large and at 48, 32, 24 and 16 px; an upload with nine samples (valid, not square, too small, too large, too heavy, not a PNG, cut short, animated) and a real file chooser.
5. **Stop**, in three placements and two confirmation guards, with no terminal, two idle shells, and an agent plus a busy shell; plus the "a terminal changed while this was open" case.
6. **Computed tables**: what each candidate hides or is hidden by, and the contrast of the words and outlines.

### The candidates

| | Candidate | Class | Face size | What it says |
|---|---|---|---|---|
| **A** | Hanging tile | top band (y 4 to 50) | 34 px | The app icon itself, hung by two cords from the top edge. Nothing to learn: what hangs there is what the Dock will show. |
| **B** | Project flag | top band | 26 px | A flagpole at the corner of the sky; the icon flies on the cloth. A flag marks a place: the project's identifier. Bare pole before a launcher exists. |
| **C** | Pinned marker | top band | 26 px | A map marker whose head is the icon: this project, kept at hand. Risk: it may read as a *location* feature. |
| **D** | Balloon | sky (y 58 to 208) | 34 px | The icon on a patch of a small hot-air balloon. The most charming, the most recognisable before creation, the largest footprint. |
| **E** | Parcel | sky | 26 px | The package fallback the specification allows: a taped parcel whose label carries the icon. |

None is a rocket, satellite, kite, tree, scroll, cloud or window; none carries a religious, ritual or political symbol. Every state says what is true **in words on an opaque plate**; a badge (an exclamation mark or a bar) accompanies *needs attention* and *unavailable*, so no state rests on colour. The words: *Make a launcher* (none), the launcher's name (present), *Needs attention: missing / altered / outdated / unfinished / unreadable*, *Working*, *Launcher unavailable*. The object is one native button whose accessible name starts with those visible words.

### Measured facts (computed in the page; the harness repeats them at implementation)

**Overlaps at rest, widest state of each candidate** (Stop in the connection chip):

| | 1,440 × 900 | 1,024 × 768 | 800 × 600 (recorded, `Q-022`) |
|---|---|---|---|
| A, B, C (top band) | clear | clear | overlap the chips |
| D, E (sky) | clear | clear | overlap the satellite |
| **Any of D or E with a document window pinned** | **covered** | **covered** | covered |
| A, B, C with a document window pinned | clear | clear | overlap the chips |

- **A pinned document window starts at y = 52 and takes the right 42 % of the page, or the whole width below 900 px.** It covers everything under y = 52 on the right, as it already covers the satellite. The three band candidates live above it; the two sky candidates do not.
- Stop in the **top-right corner** takes 84 px of the right edge: D and E then also overlap the satellite at 1,024 × 768, and B touches the terminal cloud at 800.
- Stop in the **connection chip** makes the chip 124 px longer (the row of chips then ends at 682 px).

**Contrast** (words on the plate, against `#fffaf5` / `#2d2a45`): 9.7 : 1 light, 11.2 : 1 dark (needs 4.5); *unavailable* words 6.0 and 8.5; the attention mark 5.4 and 4.8 (needs 3); the ghost and plate outlines against the sky **3.04 : 1 light**, 5.7 dark (needs 3; light is at the limit, a darker stroke is available if the harness measures lower on the real sky).

**Checked by script in Chromium** (not recorded in `tests/status/`, not a test of this Story): no console error; every button, input and select has an accessible name; creation closes, the tile flies to the object and lands, focus returns to the object, and the page announces the result; with reduced motion no animation runs and creation reaches *present* at once; Stop's initial focus is **Cancel** with any terminal and **Stop Studio** with none; Escape cancels; Enter on Cancel cancels; a click on the backdrop does nothing; Tab stays inside the dialog; a terminal replaced by another while it is open shows an alert and asks again (the ending of one terminal is coded the same way but was not exercised). The Sandbox's own suite (105 tests) still passes. **Not checked:** WebKit, a screen reader, a real touchpad, the real page (the case is a sketch).

### Behaviors this prototype proposes that the specification and plan do not state

For the Product Owner to accept or change; none is implemented anywhere.

0. **The one fixed location** (Product Owner direction of 2026-12-20, below): the creation interface has no "Where" section on either platform; it says in one sentence where the launcher will be made (`~/Applications`, or `~/.local/share/applications` on Linux); the management interface shows it as "Made in". A helper checkbox shows what creation says when that standard folder does not exist (open question O-1).
1. **In *needs attention*, Change icon and Rename are disabled** (there is nothing to change); Reveal is disabled only for *missing*; Repair appears only for *outdated*; **Create again** and **Forget** appear for the other reasons; **Remove stays available** and, for *altered*, says that the changed item is left where it is (`FR-012`).
2. **The creation window stays open while it works** (its button reads "Working…"), then closes and the chosen icon flies to the object, which shows an empty slot until the icon lands. Under reduced motion the object is *present* at once.
3. **No refusal is shown on the untouched default name**; a refused name or image names its reason in words with a mark, and the earlier valid choice stays.
4. **The Stop key is visible words** ("Stop Studio", or "Stop" in the corner), never an icon alone.
5. **The object's plate is always visible**, as the satellite's is.

### Questions for the Product Owner

| # | Question | Recommendation |
|---|---|---|
| S-1 | Which candidate, or which combination (for example the flag's pole with the tile on its cloth)? | **A (Hanging tile)**, with **B (Project flag)** as the runner-up. A shows the icon largest (34 px) in the smallest footprint, needs no metaphor, and stays above the pinned window. B has more character but a smaller face. D is the most charming, but it is hidden whenever a document is open and needs `FR-001` read as "at rest" (see Impact). |
| S-2 | Where does Stop stand? | **In the connection chip**: the chip already says "Connected", Stop is the action on that state, and it is far from the launcher object (no mis-press between them). The corner key costs the right edge; the bottom plate is far from where the user looks. |
| S-3 | The Stop confirmation with running terminals: a separate, named destructive button (the plan), or the same plus an acknowledgement that enables it? | **The separate named button** (initial focus Cancel, Enter and the backdrop do nothing, the button says "End 3 terminals and stop Studio"). The acknowledgement is available if you want the stricter reading of `FR-022`. |
| S-4 | The icon set: nine (the default and eight), these artworks? | Nine is enough; the set reads at 16 px except the default's two buildings, which blur (the planet and sky carry it). Change any artwork you dislike. |
| S-5 | Narrow windows (800 × 600 is recorded, not asserted): leave as recorded, or stack the plate under the art below a width? | Leave as recorded; stacking is a later polish. |
| S-6 | O-1: when the one standard folder is absent (`~/Applications` on a Mac that never used it), refuse, or let Studio make exactly that folder? | **Let Studio make exactly that one folder** (plan P-8); otherwise many Macs cannot create a launcher at all. The prototype currently shows the refusal. |

### Impact on requirements and plan

**None identified for A, B or C.** Two points to settle before approval:

- **`FR-001` and plan section 6 say the object must hide and be hidden by no window "at the sizes in NFR-6".** Studio's pinned document window already covers the satellite and everything else on the right under y = 52, and any window or cloud can be dragged over any object. For **D or E** the sentence can hold only "at rest, with no window open"; the same wording is also the honest reading for A to C. *If you choose D or E, or want the wording made exact, this returns to `/rdd-plan` within this Story* (`FR-001`, `AC-001`, the layout assertion of plan section 6) before the Sandbox can be marked `Completed`.
- The proposals above are interaction details inside the plan's `PD-5`, `PD-9` and `PD-10`; they change no requirement unless you ask for it.

### Not covered

The real page's z-order with the arrange keys, real window dragging of these interfaces (inherited from the world's floating window), text size and zoom, the exact widths of the real chips, high-contrast mode, how the operating system will display the launcher itself (that is the macOS spike and the hand verification, not the Sandbox).

### Change at the Product Owner's direction (2026-12-20): installation location removed

While this iteration was under review the Product Owner directed: "Remove installation location selection entirely, regardless of the operating system. Use exactly one standard per-user installation location per platform: macOS `~/Applications`; Linux `${XDG_DATA_HOME:-~/.local/share}/applications`. Remove the entire "Where" section from the creation interface. … Keep a simple informational statement about where the launcher will be created." The prototype was changed first: the "Where" section, the Desktop option, the location state and the "Desktop folder not writable" helper are gone; the creation interface asks only for the name and the icon, then says where. The specification (`FR-003`, `FR-006` rewritten, `FR-007`, `FR-009`, `FR-013`, `FR-025`, `FR-027`, `FR-028`, `FR-030`, `AC-002`, `AC-005` rewritten, `AC-006`, `AC-008`, `AC-026`, D-1's text, D-3) and the plan (`PD-16` new, `PD-6`, `PD-8`, `PD-13`, `PD-14`, the messages, `SC-001`, `SC-004`, `SC-006`, the spike, the risks, P-8) were aligned in the same change. This is a Product Owner amendment of approved artifacts, recorded in both; it does not by itself complete or approve anything.

### Approval (Product Owner, 2026-12-20)

Quoted: "Approve O-1 / P-8 as recommended. Studio may create exactly the fixed per-user launcher installation directory if it does not exist, using a single non-recursive operation, provided its parent exists and the operation does not follow symbolic links. No privilege escalation, permission changes, or fallback locations. Approve the revised D-1 constitutional wording. Ensure it explicitly accommodates the narrowly authorized directory creation under P-8. Approve candidate A — Hanging Tile — as the final launcher object design. Approve the current creation and management interfaces, visual states, and overall Sandbox design. Remove the remaining unselected design alternatives from the final implementation scope. Preserve the approved Sandbox as the visual reference."

| Point | Decision |
|---|---|
| S-1 candidate | **A, the Hanging Tile** (34 px face, top band y 4 to 50, above the pinned document window) |
| S-6 / O-1 | **Approved as recommended**: Studio makes exactly the one standard folder (parent present, one non-recursive creation, no link followed, no permission change, no fallback). Spec `FR-006`, `AC-005`; plan `PD-16`, P-8 |
| D-1 wording | **Revised wording approved**, now naming that directory creation (spec section 12, plan 2.2) |
| Interfaces, states, design | **Approved** as the Sandbox shows them: creation (name, icon, informational location sentence), management (change icon, rename, reveal, repair, create again, forget, remove with confirmation), the five states in words, the nine icons, the upload refusals, the transition and its reduced-motion form |
| S-2 / S-3 / S-4 / S-5 | Not answered separately; **read as approved with "the current ... overall Sandbox design"**: Stop in the connection chip with the separate named destructive button (initial focus Cancel with any terminal), nine icons, 800 × 600 recorded and not asserted. **If any of these reading is wrong, say so and it returns here.** |

**Removed from the implementation scope** and from the Sandbox code: candidates B (flag), C (marker), D (balloon) and E (parcel); the corner and bottom-right Stop placements and the acknowledge-first guard; the candidate, Stop-placement and guard switchers. The tables above describing B to E remain as the record of what was compared. **The approved Sandbox** (`#/05-architecture-gallery`, `launcher/`) **is the visual reference** for `/rdd-tasks` and `/rdd-implement`; the absent-folder helpers show the folder being made and the refusal when its parent is absent.

**Impact on requirements and plan:** the location amendment and P-8 are already aligned in `01-spec.md` and `02-plan.md` (section 15 of the plan). The tile lives above the pinned window, so `FR-001`'s wording stands and **no return to `/rdd-plan` is needed**. Sandbox **Completed**; Tasks not started.

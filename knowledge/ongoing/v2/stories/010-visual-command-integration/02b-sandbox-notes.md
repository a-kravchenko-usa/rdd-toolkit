# 010-visual-command-integration — Sandbox Notes

- **Stage:** Sandbox, **`Completed`** (2026-12-12). Approved by the Product Owner on 2026-12-12 as the visual and behavioral reference for production Studio ("Final approval"); the alignment with the plan was finalized by plan revision 4, which the Product Owner approved on 2026-12-12, and the stage is recorded `Completed` ("Final alignment", the last section).
- **Input:** the approved [01-spec.md](./01-spec.md) (revision 3) and [02-plan.md](./02-plan.md) (revision 2), plan decision PD-8 (the four visual items). Aligned by plan revision 3.
- **Case:** `apps/sandbox/src/experiments/v2/010-visual-command-integration/`. Route: `#/v2/010-visual-command-integration` on the Sandbox dev server (`npm run dev -w @rdd-toolkit/sandbox`, then <http://127.0.0.1:5173/#/v2/010-visual-command-integration>).
- **Mock only:** nothing is run, no agent is started, and no project is read. Nothing in the case is evidence of production integration.
- **Reading order:** the sections below are the history of iterations 1 to 4. The **final approved experience is "Final approval"**, as corrected by **"Final alignment"**; where an earlier section differs, those hold.
## What the case shows

**The world.** A mock Ongoing city is drawn with the visual foundation, through the Sandbox's one bridge `src/world.ts`. A row of pills at the top left visits seven places:

| Place | What it shows |
|---|---|
| **Ongoing** | v1, v2 and v3 headquarters; the **New Version** launchpad; the **unbuilt repair workshop**, labelled "Report a defect". |
| **v2** | The rocket, the stories factory, a **real repair workshop** of `fixes/` carrying the Repair Workshop action, and the notice board. |
| **v2 / stories** | Four construction sites and the **New Story** ghost building. v2 is recorded `In Development`. |
| **Story 003** | The hub's control console, the specification and the plan. Specify is `Completed` and Plan `Not Started`, so **Plan is suggested**. |
| **Story 002** | Specify is `Awaiting Approval`, so **no command is suggested**, and the words say why. |
| **v1 / stories** | **No ghost building**, with the caption "No New Story action: v1 is recorded Released" (FR-005). |
| **v3 / stories** | **No ghost building**, with the caption "…v3's status cannot be read". |

**Interaction.**
- **Entries' list:** a list at the bottom right holds every entry as a native button, the actions marked "(action)".
- **Focused-entry chip:** at the bottom middle.
- **Results:** a polite status line at the top shows the mock "Started …" or "Continued …" sentence. Every sentence is marked "(mock: nothing was run)".

**Mock state.**
- **Conversations:** Terminal 2 (`/rdd-specify`, ended by itself), Terminal 4 (`/rdd-plan`, **running**: cannot be continued, with its reason) and Terminal 5 (`/rdd-tasks`, **ended forcibly**, with its caveat).
- **Declared choices:** the models Opus, Sonnet and Haiku, and the efforts low, medium, high and max, plus "the agent's default" (PD-2).
- **Availability:** a toggle makes `/rdd-sandbox` "not installed", to show the unavailable state.

## Variants to choose (the "variants" panel, top right)

1. **Console controls** (FR-006):
   - **A · chip and list only:** the six commands appear in the focused-entry chip, as a row of pills, with the reason line below. This is the plan's baseline accessible surface.
   - **B · on the object:** a small "Console" panel stands beside the console in the world, holding the six commands in a column. The chip and list remain.
   - **C · console opens a deck:** activating the console opens a small "Story controls" floating window, holding the commands and "Open the hub document".
2. **Suggestion mark** (FR-004; never color alone, and the words are always in the accessible name and the reason line):
   - **A:** a halo plus a small "SUGGESTED" tag on the pill;
   - **B:** the suggested pill filled, the others outlined;
   - **C:** a pennant ⚑ before the label.
3. **Composer** (FR-010 to FR-014):
   - **A · one column:** "Where it runs" first (a new session with model and effort, or the conversation list with state words), then the text, the exact command sent, Send and Cancel.
   - **B · text, then where:** the text and preview first, with a one-line summary ("New session · Opus · high"). "Next: where it runs" reveals the destination choices before Send.
   - **C · side by side:** a wider window, the text and preview on the left, the destination on the right.

   **In all three:**
   - Enter adds a line, and only Send sends.
   - The preview updates per text revision, through a mock of the server's adapter answer (PD-4). Send stays disabled until the current revision's preview has arrived.
   - Hidden direction characters are shown as `⟨U+…⟩`.
   - A blank text is refused for the Ghost Building, the Repair Workshop and the Launchpad.
   - Model and effort are offered only for a new session.
   - Escape and Cancel close it without sending.
4. **Unbuilt repair workshop** (FR-007):
   - **A · ghost shed:** the real workshop's silhouette (a low shed, monitor roof, two door openings, the gear on the ridge) drawn in the ghost building's translucent, dashed idiom, with an unbuilt plot outline and a plus.
   - **B · outlined plot:** only a poured slab, the shed's dashed footprint, a crate of parts and the gear lying ready, with a plus.
5. **Theme:** light or dark.

## Questions for the Product Owner

- Which console-controls variant: A, B or C? Variant A is the plan's baseline, and B and C add to it.
- Which suggestion mark?
- Which composer layout?
- Which unbuilt-workshop drawing?
- Is anything else to change: wording, placement, or the composer's position at the right?

## Impact on requirements and plan

None identified. Every variant stays within FR-004, FR-006, FR-007, FR-009, FR-010 to FR-014, FR-023, FR-024 and plan sections 2.5 and 2.6. The chosen variants will be recorded here. If a choice needs a requirement or plan change, it goes back to `/rdd-plan` under the refinement gate.

## Notes

- **Sandbox shell change.** The shell's registry (`src/shell/registry.ts`) now also discovers version-scoped Story cases (`src/experiments/v<N>/<NNN>-<name>/index.tsx`, id `v<N>/<NNN>-<name>`), and the Sandbox README names the convention. This is the first version-scoped case.
- **Checks.** The case typechecks and lints clean. It was looked at in the in-app browser: the places, the composer's blank-text refusal, the running and forcibly ended conversations, the placement caption and console variant B.
- **Test run.** `npm run test -w @rdd-toolkit/sandbox` was run once, as a development check only. It is not recorded by the reporter, so it is not verification evidence (`tests/README.md`).
- **Not production.** The unbuilt workshop drawing here is a prototype in the Sandbox. The production drawing goes into the foundation at Implement (plan section 2.6).

## Iteration 2 (2026-12-12): the Kite composer

**Product Owner direction.** After comparing nine concepts in a separate exploration (`#/06-command-composer`), "the Product Owner reviewed the explored variants and wants to continue only with the Kite direction for now". Kite is the preferred candidate for command forms, not a final approval.

**What changed in the case.**
- **Kite is the default composer** for every command of the case. The three layouts of iteration 1 stay selectable in the panel, unchanged.
- **Content and behaviour** are iteration 1's (text, where it runs, model and effort, conversations, exact command, Send, Cancel, refusals). The order on the sail is text, where it runs, exact command.
- **The case opens at v2 / stories**, where the New Story action stands: the representative launch source. New Version, both Repair Workshop actions and the console commands launch the same kite from their own object or control.
- **A mock terminal cloud** now receives a sent command: the slim cloud of the Two cities exploration, on the mock shell.

**The three movements** (one kite throughout; `kite.ts`):

| Movement | What happens | Length |
|---|---|---|
| Open | A small kite lifts off from the action on a string, trails its tail, climbs into the sky and opens out into the composer. | 850 ms |
| Cancel or Escape | The form fades, the sail folds back into the kite, which leaves over the top of the scene. Cancelled while still opening, it returns to its action. | 700 ms |
| Send | The form fades, the tension is released (the sail billows, lifts and tilts), the tail slips away and the sail becomes the terminal cloud. | 950 ms |

- Under reduced motion each movement ends in one step (NFR-5). The text field takes focus as soon as the composer is asked for, so typing does not wait for the flight. Focus returns to the opener on Cancel and moves into the terminal after Send (FR-019, FR-023).
- In windows under 820 px tall the form tightens and the tail may run off the bottom edge, so that Send needs no scrolling.
- The panel can slow the movements four times, to study them.

**Impact on requirements and plan.** No `FR-*`, `AC-*` or `SC-*` is contradicted by what was built. The plan is affected, so **adopting the Kite needs a `/rdd-plan` refinement** before this stage can complete:
- plan section 2 describes `Composer.tsx` as "a floating window in the existing window language": the Kite is a new drawing, not a window (no title bar; it is not moved or resized);
- it adds three movements, and a send transition that ends where the terminal cloud opens, in place of the cloud growing from its placeholder;
- in Studio the send movement can only start once the server has answered `started`: a refusal keeps the composer open with its text (FR-018). The case has no refusal from a server to show this;
- the time it takes counts against NFR-4's bound from Send to the terminal's appearance.

**Open for the Product Owner.** The Kite at rest and its three movements; their lengths; whether the tail stays at rest; whether the composer should be movable; and the other three choices of iteration 1.

**Checks.** The Sandbox typechecks and lints clean. In the in-app browser: the three movements from New Story (slowed, by screenshots); Escape while opening; blank-text refusal, Cancel and focus return, continuation of an ended conversation and focus in the terminal; the other launch sources; no scrolling at 1024 × 700; light and dark; no console error. Reduced motion was simulated in the page, not set in the system. Smoothness was not judged, and no screen reader was used. No automated test was run.

## Iteration 3 (2026-12-12): Paper Flight beside the Kite

**Product Owner direction.** The Kite of iteration 2 rates "5 out of 5" for visual quality and animations and is preserved exactly. A second concept, **Paper Flight**, is explored for a stronger link between writing a message, sending it and starting a process: a sheet is an intention being written, crumpled paper a discarded one, an airplane a dispatched message, the cloud a running process. Neither concept is approved for production.

**Comparing.** Two buttons at the top of the panel switch between **Kite** (still the default) and **Paper Flight**; the text and choices stay. Both use the one composer's content and behaviour. `kite.ts`, `KiteFrame.tsx` and `kite.css` are unchanged.

**Paper Flight** (`paper.ts`, `PaperFrame.tsx`, `paper.css`): a letter (To, Re, At; ruled writing lines; a turned corner; faint creases) on a floating sheet.

| Movement | What happens | Length |
|---|---|---|
| Open | A small folded sheet leaves the action object, climbs into the sky, grows and unfolds. | 230 ms |
| Cancel or Escape | The form fades; the sheet buckles and crumples into a ball (about 210 ms), which is tossed and falls out of the scene. | 380 ms |
| Send | The form fades; the sheet folds its top corners to the middle, folds the new edges to the middle, halves into a keel and turns its wings out (about 130 ms each); the airplane flies up and away, shrinking until it is gone. | 850 ms |
| Then | The unchanged terminal cloud comes out of the point of the sky where the airplane vanished and grows into its place. | 450 ms (was 180 ms before 2026-12-12) |

- **Real folds, not a swap.** The sheet is cut along a classic dart's creases and each piece is turned in space about its crease, so the airplane is made of the sheet's own parts, showing front and back.
- **Send is longer than the 300 to 450 ms target,** so that four folds can be read. The panel offers 450 ms for comparison.
- Reduced motion ends every movement in one step. Focus, refusal and Cancel behave as in the Kite.
- The 350 ms mock round trip before either send movement is iteration 1's and is not part of the lengths above.

**Impact on requirements and plan.** As iteration 2: no `FR-*`, `AC-*` or `SC-*` is contradicted by what was built, and adopting either concept needs a `/rdd-plan` refinement (the composer is planned as a window). For Paper Flight the cloud also appears on its own after the airplane, not from the placeholder.

**Open for the Product Owner.** Kite, Paper Flight or neither; the send length; how far the crumpled ball and the airplane should travel; and the three other choices of iteration 1.

**Checks.** The Sandbox typechecks and lints clean. In the in-app browser, at chosen moments of each movement: the four folds, the airplane and its retreat, the crumpled ball, the unfolding. Also: switching concepts keeps the text; Cancel, blank-text refusal, focus, Cancel disabled while sending; the Kite's open, send and cancel as before; reduced motion simulated in the page; 1024 × 700; dark theme; no console error. Smoothness at real speed was not judged, and no screen reader was used. No automated test was run.

**Tuning (2026-12-12).** The Product Owner finds every part of the paper animation too fast and asked for sliders rather than a fixed slowdown. With Paper Flight selected, the panel now sets each part's length (`paperTiming.ts`), replays Open, Cancel and Send without sending anything, and shows the values to copy. The folds now follow one another, so the built send is 880 ms. The sliders replace the 450 ms option. The values are held in the page only and are not yet chosen.

## Iteration 3, Product Owner decision (2026-12-12): Paper Flight is the default

After tuning the animation, the Product Owner wrote "Good job" and asked to "make the paper airplane as the default for the form of the command", with the values of their screenshot as the animation's defaults. **Paper Flight is now the case's default composer;** the Kite stays selectable and unchanged. This replaces "Kite (still the default)" above. It is not an approval for production, and the plan refinement noted above is still needed.

| Part | Default (ms) |
|---|---|
| Open | sheet flies in 540, unfolds 370, form fades in 60 (586 in all) |
| Cancel | crumpling 200, pause on the ball 0, throwing away 180 (380 in all) |
| Send | pause on "Sending…" 350; then form fades out 60, folds 120, 130, 120, 130 with 50 between them, pause on the airplane 50, flying away 500 (1260 in all) |
| Cloud appears | 550 |

The lengths in the Paper Flight table above are those first built. The open, send and cloud lengths are longer than the targets first set; the Product Owner chose them by eye.

## Exploration (2026-12-12): the expandable Story actions board

In a separate case, `#/07-story-actions-board`; not approved for production. The Product Owner is "very satisfied" with the board's design, lamp, proportions and expansion. Unfolded, it is the Construction Board at a readable size (six actions, recorded states, a Run each); it only selects a command. Run folds it back, then the Paper Flight composer of this Story's case comes out of it through the same code, which moved unchanged into `commandComposer.tsx` and `useCommandFlight.tsx`.

**A proposed change, not adopted:** the board blocks some actions. Story `v2/010` today keeps every command available with a suggestion only (FR-004, BR-12); adopting this needs a specification correction. The terminal is never restricted.

**Gates taken from the methodology and the stage Skills** (`availability.ts`): Specify is closed once approved; Tasks needs Sandbox Completed or Skipped; Implement needs approved tasks and is paused during an iteration; Reconcile needs Implement Completed; after implementation began, Plan and Sandbox need the Product Owner's direction, and Tasks only returns through an iteration.

**Conflict found:** FR-004 and `guidance.ts` suggest Tasks together with Sandbox while Sandbox is `Not Started`, but `/rdd-tasks` stops until Sandbox is `Completed` or `Skipped`. The exploration suggests Sandbox alone there.

**Not settled by any document** (the board leaves these available and says so): re-running Plan, Sandbox or Reconcile on a reconciled Story; running Sandbox before implementation after it was recorded `Skipped`.

## Iteration 4 (2026-12-12): the consolidated case

**Product Owner decision.** The Product Owner "has reviewed and explicitly approved the latest Story Actions Board Sandbox implementation, including its visual design, lighting, expanded content, action availability presentation, and interaction animations", and asked for it in this case, to be "the consolidated Sandbox case used for the final Product Owner review". This "does not yet constitute approval to begin production implementation of Story 010".

**Integrated.**
- The board stands in every Story level, between the hub's console and the specification (`StoryActionsBoard.tsx`, `storyActionRules.ts`, `storyActionsBoard.css`). The exploration case `07-story-actions-board` stays and now draws the same component.
- Its states come from each mock Story's six recorded rows (`storyBoardRecords.ts`). In a Released version every action is unavailable, since the stage Skills require a version In Development. A Skill marked not installed is unavailable.
- Run folds the board back, then the same composer as New Story and New Version comes out of it, with the command and the Story's path.
- A panel menu, "This Story's records (review)", shows the level's Story with other recorded rows: Sandbox completed, a second Sandbox round, Tasks again, completed.
- Everything already in the case is kept, including the hub console, its command controls and the hub document link.

**For the final review.**
- **Two behaviours side by side.** The console's controls keep every command available (FR-004, BR-12), while the board does not. After Plan, the console suggests Sandbox and Tasks and the board suggests Sandbox with Tasks unavailable. One of the two has to win before planning.
- **Records do not show every step of a return.** A return from Implement is recognized while Sandbox or Tasks is under way. Between a completed Sandbox and the start of its Tasks, the six rows look like ordinary implementation, so the board offers no Tasks there.
- During a return the board suggests the open round; FR-004 gives no suggestion for rows out of order.

**Impact on requirements and plan.** Adopting the board needs a specification correction (FR-004, BR-12 and the console's controls, FR-006) and a `/rdd-plan` refinement (the board, its availability rules, the Paper Flight composer and the terminal's arrival). Until then this stage stays `Awaiting Approval`.

**Still open from earlier iterations:** the unbuilt workshop; whether the Kite and the three layouts are dropped. (The console controls and the suggestion mark were settled below and removed.)

**Checks.** Typecheck and lint are clean. In the in-app browser: the board in each mock Story and each review state; no plaque under the board; Run, Cancel, Send with model and effort, outside click, Escape, focus; New Story, New Version and console commands; the standalone case. Motion at real speed was not judged and no screen reader was used. No automated test was run.

**Fixed after the Product Owner's report (2026-12-12).** Run only folded the board and it could not be opened again: with a real click, a focus change asked the board to fold a second time, which dropped what was to happen at the end of the folding. The iteration 4 check of Run, Send and Cancel had clicked by script in an unfocused window, where that focus change does not happen, so it passed wrongly. Run now opens the composer; checked with real clicks and the keyboard.

**Product Owner decision (2026-12-12): no command panel beside the board.** "If we have story actions on board, we don't need this bottom panel." In the case, the hub console's panel and its controls are now off by default; a click on the console says the hub document would open. This settles iteration 1's console-controls question (none of A, B, C). The Product Owner then asked to delete them: the three console-control variants and the suggestion marks are gone from the case, so iteration 1's descriptions of them are history only. Other entries keep their panel, including a real repair workshop's defect command.

For the specification and plan: FR-006's console commands give way to the board; the board must also answer FR-023, which lists every action object in the entries' list (the case's board is reachable by Tab, not listed).

**Planet placement in the case (2026-12-12).** The Product Owner tried the placement experiment (`#/08-planet-placement`) and asked for this case's planet "to have configuration like" their screenshot: the bottom-left corner, the centre 1140 px outside the border (ground reaches 360 px), turned about 14° upward, the planet's size unchanged. Applied in `planetCorner.ts`, anchored to the corner, with the all-grass ground and trees as in the screenshot (not the ground Studio draws today, see below); each level's entries are centred on the visible arc.

This changes the placement of the visual world, which is Story `v2/007`'s approved foundation, not Story `v2/010`'s scope. Adopting it in Studio needs its own Product Owner decision on where it belongs (a Story or a specification correction) before planning.

**Floating trees (2026-12-12).** The Product Owner found trees hanging in the air and asked that this not move into the main project. Cause: the experiment and this case drew the ground with `surface` 1 (grass all over), which Studio does not use (`CityWorld.tsx` passes none, so 0). The foundation plants trees up to 44 px back, on the ground strip that `surface` 1 does not draw, so all of them stood off the planet (14 of 14 per level). Fixed in the case and the experiment by `rootedTrees.ts`; with `surface` 0 it changes nothing. A panel menu, "Ground", compares both.

For production: with today's ground there is nothing to fix. If the all-grass ground is adopted, `look/pastel/environment.tsx` needs the same rule, with its tests and `+product/visual-world.md`'s tree rule.


## Final approval (2026-12-12)

**Product Owner decision.** The Product Owner "has completed the visual and interaction review of the consolidated Sandbox case and explicitly approves its current implementation as the visual and behavioral reference for production Studio". They "personally experimented with the Sandbox, requested multiple refinements, and [are] satisfied with the final result. No further visual exploration is required." The latest refinements are kept and are not reverted to earlier variants. The approval is of the case as it stands on 2026-12-12; production implementation follows plan revision 3 once it is approved.

### The approved experience

**Entry points and creation placeholders** (every one opens the same composer):

| Entry point | Where | Command | Drawing |
|---|---|---|---|
| New Story | the `stories/` level of a version recorded `In Development`, at the end of the level | `/rdd-specify` | the foundation's ghost building |
| New Version | Ongoing's root, after the versions | `/rdd-register-version` | the foundation's launchpad |
| Report a defect | Ongoing's root, beside the launchpad | `/rdd-fix` | the **unbuilt repair workshop**, variant **A, the ghost shed** (the case's default; variant B is not carried) |
| Report a defect | a real repair workshop of a version's `fixes/` | `/rdd-fix` | the real workshop; its command is a button in its focused-entry chip |
| Story actions | every Story level, between the hub's console and the specification | the six Story commands | the **Story Actions Board** |

- No New Story action stands in a `Released` version or one whose status cannot be read, and the level says why.
- The hub's **console has no command panel**: a click on it opens the hub document, as today.

**The Story Actions Board** (`StoryActionsBoard.tsx`, `storyActionsBoard.css`).
- **Compact:** a small framed board on two posts with the words "Story actions", lit by a long narrow lamp on two arms whose light falls on its face. The light breathes slowly (6 s); under reduced motion it is still. Hovered, the board lifts by 3 px and its light brightens.
- **Expanding:** activated, it rises and turns level, widens, then opens downward and upward like a folded sheet of boards, its creases fading, into a board of at most 520 × 500 px. It takes 620 ms; folding back takes three quarters of that. The words fade out early and the content fades in over the last 18 %.
- **Expanded content:** the kicker "Story", the Story's number and name, and one row per stage in lifecycle order: Specify, Plan, Sandbox, Tasks, Implement, Reconcile. Each row has the stage's state mark and recorded state in words, a "suggested" tag and highlight when suggested, a reason line when the command is not simply offered, and a **Run** button. A note at the foot says the suggestion, an approval awaited, "Story completed", or why nothing is suggested.
- **Availability presentation:** an offered command's Run is filled; a command that needs the Product Owner's direction keeps an outlined Run with a warning-coloured reason ("Needs you: …"); a withheld command's Run is dashed and disabled, with its reason. A command whose Skill is not installed is withheld. In a `Released` version every command is withheld. Stages that cannot be read withhold nothing and say so. The rules themselves are plan revision 3's matrix (section 2.7), which differs from the case's prototype rules in five places listed there.
- **Dismissal:** while it is expanded, the rest of the page lies under a light veil. The first press outside only folds the board back: it never activates a world object or control beneath. Escape, and moving the keyboard focus out of it, fold it back too. Focus enters the expanded board and returns to the board when it folds.
- **Run:** the board folds back to compact first; only when the folding has finished does the composer come out of it, carrying the command and the Story's path. Nothing opens the board while a composer is out, and a second Run while it folds does nothing.

**The Paper Flight composer** (`commandComposer.tsx`, `PaperFrame.tsx`, `paper.ts`, `paperTiming.ts`, `useCommandFlight.tsx`). One composer for every entry point, by one code path.
- **The sheet:** a letter: "To" the agent, "Re" the command, "At" the target path when there is one; ruled writing lines with a margin rule; a turned corner; faint creases. In order: "Your text" (a multi-line field; "Enter adds a line; only Send sends."), "Where it runs" (a new session with model and reasoning effort selects, each with "the agent's default", or one of the conversations Studio started, with its state in words; a running one cannot be chosen; a forcibly ended one says its caveat; a continued conversation offers no model or effort and says why), "Exact command sent" (the server's answer for the current text; "…composing" until it arrives), a refusal line, Cancel and Send.
- **Behaviour:** the text field has focus at once. Send is enabled only when the preview is for the current text and the text is acceptable. A refusal keeps the sheet, the text and the choices. Cancel is disabled while sending. Activating the same entry point again while its composer is out keeps what was typed.
- **The movements and their lengths** (the Product Owner's values; production replaces the mock's fixed pause on "Sending…" with the real wait for the server's answer):

| Movement | What happens | Length |
|---|---|---|
| Open | a small folded sheet leaves its entry point, climbs, grows and unfolds; the form fades in | 586 ms (flies in 540, unfolds 370 from 40 % of the flight, form 60) |
| Cancel or Escape | the form fades; the sheet buckles and crumples into a ball, which is tossed and falls out of the scene | 380 ms (crumple 200, throw 180) |
| Send, after the server's answer | the form fades out (60 ms); four real folds (corners, edges, keel, wings: 120, 130, 120, 130 ms, 50 ms between them); a pause on the airplane (50 ms); the airplane flies up and away, shrinking until it is gone (500 ms) | 1,260 ms (corrected from 910 ms; see "Final alignment") |
| The terminal appears | the terminal cloud comes out of the point of the sky where the airplane vanished, and grows into its place | 550 ms |

- **The terminal cloud** is the arrival: focus moves into its terminal. In the case it is the slim cloud frame of the Two cities exploration, on the mock shell; production adopts that frame for every terminal cloud (UD-7, decided; "Final alignment").
- **Under reduced motion** every movement, the board's included, ends in one step.

**Accessibility.** Every entry point and the board are reachable by keyboard and named in words with their command. The case shows an entries' list at the bottom right as a mock tool; in production the entries' list stays **visually hidden except for the focused entry**, as Studio's list already is (Story `v2/009`): available to the keyboard and assistive technology, never a permanently visible duplicate of the world.

### Not carried into production

These are Sandbox tooling or exploration, not part of the approved experience:
- the Kite composer and the three window layouts A, B and C;
- the unbuilt workshop's variant B;
- the variants panel, the timing sliders and replay buttons, the "slow transitions" toggle, the mock places, the review menu of records, and the visible entries' list;
- ~~the planet's bottom-left placement, the all-grass ground and `rootedTrees.ts`~~: **carried after all** by the Product Owner's decision UD-8 ("Final alignment");
- the mock round trip of 350 ms, the mock conversations and every "(mock: nothing was run)" sentence.

### Impact on requirements and plan

Recorded in plan revision 3 (section 0) and finalized in plan revision 4 (section 0.1), with specification revision 4 applied under the Product Owner's decisions ("Final alignment").

## Final alignment (2026-12-12)

**Product Owner decisions.** The Product Owner resolved all eight decisions outstanding on plan revision 3 ([02-plan.md](./02-plan.md), section 0.1) and asked for Sandbox to be marked `Completed` once the alignment is finalized. For this case:
- **UD-1:** the board's disabled Run buttons stay, as graphical interface guidance, not methodological enforcement; `AGENTS.md`, the Development Methodology and the record contracts are unchanged; no dispatch is refused because a shortcut is unavailable.
- **UD-2 to UD-6:** production's availability follows the plan's matrix (section 2.7.2), not the case's prototype `storyActionRules.ts`, in five places: Specify `Awaiting Approval` withheld; Tasks after implementation began needs direction; Implement `Completed` offered; a reconciled Story all withheld; Sandbox after `Skipped` offered. Plan revision 4 adds that rows not in a recognizable order withhold nothing.
- **UD-7:** the slim terminal cloud (`04-two-cities/slimCloud/`) is adopted for **every** terminal cloud in production, keeping its terminal behavior. The Product Owner refined it deliberately because the earlier frame used too much of the terminal's space.
- **UD-8:** the planet's placement, orientation and visible arc (`planetCorner.ts`: 1,140 px from the bottom-left corner, turned 13.6° upward, the size unchanged, the level centred on the visible arc), the grass-covered ground (`surface` 1) and the rooting of trees (`rootedTrees.ts`) are adopted in production, from this case's code, as targeted amendments to the visual foundation within this Story. The Product Owner chose this configuration deliberately for the overall composition. The "Ground" comparison menu is tooling and is not carried.

**Timing correction (verified against the code).** "Final approval" gave the send movement as 910 ms. The case's own code (`paperTiming.ts`, `sendSchedule`) plays **1,260 ms** after the answer: form out 60, folds 120 + 130 + 120 + 130 with three 50 ms gaps, 50 ms on the airplane, and the 500 ms flight. The 350 ms pause on "Sending…" is a separate mock wait (`commandComposer.tsx`) that was never part of that total; the iteration 3 table's "(1260 in all)" listed it beside the parts but did not add it, and 910 subtracted it again. The Product Owner's configuration in the code is authoritative, and the table above is corrected. Every other length matches the code: open 586, cancel 380, cloud 550, board 620 (unfold) and 465 (fold), lamp 6 s, hover 3 px.

**Not carried (unchanged otherwise):** the Kite, the three window layouts, the unbuilt workshop's variant B, the variants panel, the timing sliders, replay and "slow" toggle, the mock places, the review menu of records, the "Ground" menu, the visible entries' list, the placement experiment's other positions, the mock round trip and the mock sentences.

**No further visual exploration** was done for this alignment. **Stage: `Completed`.**

**Approval (2026-12-12).** The Product Owner approved plan revision 4 and specification revision 4, accepting UD-1 to UD-8 and the timing correction above. No further visual exploration is required.

# 011-version-release-and-archive — Sandbox Notes

- **Stage:** Sandbox, **`Completed`** (2026-12-13). Every concept's decision is recorded below, individually, from the Product Owner's approval of 2026-12-13. Two cities is the authoritative visual reference where it differs from this case.
- **Input:** the approved [01-spec.md](./01-spec.md) (revision 3) and [02-plan.md](./02-plan.md) (revision 2), in particular plan section 2.9 and FR-021 to FR-026.
- **Case:** `apps/sandbox/src/experiments/v2/011-version-release-and-archive/`. Route: `#/v2/011-version-release-and-archive` on the Sandbox dev server (`npm run dev -w @rdd-toolkit/sandbox`, then <http://127.0.0.1:5173/#/v2/011-version-release-and-archive>).
- **Mock only:** no command is run, no agent is started, no file is read, written or discarded, and there is no Git anywhere. Nothing in the case is evidence of production behavior. No production source, test suite or Fundamental knowledge was changed.

## What the case shows

One scene, built on Studio's own visual foundation through the Sandbox's one bridge, with today's planet, trees, navigation and Porthole cloud.

| Element | Where to see it |
|---|---|
| Version folders (the gallery's headquarters) | Ongoing's root (`v2`, `v1`, `v0`) |
| Release button and the letter | inside `v2`, on the right edge of the hub document, or the entries' list |
| Terminal cloud | press **Send** in the letter |
| Confirmed release sequence | panel, **1 · Confirm a release** |
| Rocket and satellite shortcuts | on every level of both cities |
| Read-only archive and held text | any `v1` document; panel section 3 for the held states |
| Fruit tree and review window | press the tree |
| Search kite and search window | press the kite |

The **⤷** pills at the top left move the planet to deep places, so that the shortcuts can be tried from far away. The right-hand panel switches variants and mock records (each version's status, date, gone or unreadable folder; no record contract; clock; reduced motion; a failing sequence drawing).

## Product Owner feedback

### 2026-12-13: the search window grows out of the kite

The Product Owner asked for the look of the Story v2/010 Kite composer: "when user hits the searching kit it scales up to the searching window but with the kite background".

**Applied** (`KiteSearch.tsx`); it replaces the separate floating search window:
- Pressing the kite makes that same kite fly to the middle of the sky and grow into the search window. It is gone from its place while it is open.
- Its four coloured panels, spars, magnifying glass and tail stay behind the search field and results. The sail outline is the approved v2/010 Kite's; the colours are those of the small kite, softened so that the words stay readable.
- The close button or Escape folds it back and flies it home, and the focus returns to the kite. Choosing a result moves the planet and leaves the window open.

**For a later decision:** FR-024 says "a conventional search window". The field and results are conventional and the frame is the kite. This affects nothing now (Part B is mock only); if the search is authorized under BR-7, the amendment should describe the kite frame.

### 2026-12-13: placement of the persistent objects

The Product Owner's words:
- "the kite must flight at the same level but closer to the left side of the screen, in anologue to the typical placement of such functionality in IDEs";
- "the satelight must be closer to the upper bound of the screen";
- "you must turn the tree and the rocket of the current version vertically like we have the back sign";
- "the tree and the rocket of the current version must be strictly connected to the root folder (ongoing and fundamental are visible), when user goes anywhere inside that make the planet to flip - the rocket of the current version flip away, the logical reverse order happens when user returns to the root folder - they flip back".

**Applied:**
- The kite flies at its former height, at the left edge of the screen. The search window it grows into still opens in the middle.
- The satellite stands just under the top of the screen.
- The tree and the rocket stand upright on the meadow, down the left side under the kite.
- The tree and the rocket show only at the root level of Ongoing and of Fundamental. Entering a folder flips them away with the planet (their foot rides the sphere, they stay upright and narrow); returning brings them back the same way reversed. Inside a folder they have no button. During the journey between the two cities they stay.
- The placement variants B (rim) and C (sky) are removed, as these directions replace them.

**Pending refinement of the specification and plan.** The root-only rocket changes approved behavior. Nothing in [01-spec.md](./01-spec.md) or [02-plan.md](./02-plan.md) has been edited; `/rdd-plan` in this Story is needed once the Sandbox is approved.

| Item | Says today | Becomes |
|---|---|---|
| FR-012 | a **persistent** shortcut for versions in development | a shortcut on the root level of either city |
| FR-014, AC-013, AC-011 | from either city and **any level** | unchanged for the satellite; from a root level for the rocket |
| EC-10, AC-016 | shortcuts stay reachable by keyboard | the rocket only where it stands |
| Plan 2.6 and 2.5 | one persistent layer for both shortcuts | the satellite persistent, the rocket part of the root level (needs the foundation to let a consumer ride the turn) |
| Plan SC-001 steps 3 and 4, SC-006 | the rocket is pressed from deep levels | return to a root level first |

**One question for that refinement:** a release confirmed while the user is inside a folder. In the case the rocket still lifts off from its place on the meadow, so the sequence stays visible from anywhere (PD-4).

### 2026-12-13: pause; the overall visual language comes first

The Product Owner's concern, verbatim:

> My main concern is that, in pursuit of individual symbolism, we have lost the coherence of Studio's overall visual language.
>
> The original simple buildings created a consistent visual rhythm, allowing the eye to move naturally through the environment without unnecessary cognitive effort. Now, too many objects attempt to express their individual meanings through overly elaborate geometry, inconsistent perspectives, and pseudo-3D illustrations. Instead of complementing each other, they compete for attention and create visual noise and disharmony.
>
> The overall design language must take precedence over individual symbolism, not the other way around. Every object should feel like a natural part of the same stylized, cartoon-like world rather than an independent illustration.
>
> Symbolism should be subtle, intuitive, and visually subordinate to the harmony of the entire composition. Simplicity, consistency, and visual rhythm are more important than how literally an object represents its purpose.

**Direction:** "keep everything as it is and switch to the Architecture Gallery case. There I will ask you to improve the objects I don't like one by one." This case stays unchanged meanwhile; its concept decisions stay pending.

### 2026-12-13: redrawing the world's objects in the Architecture Gallery

`#/05-architecture-gallery`, one object at a time.

- **Construction board leftovers removed** at the Product Owner's direction ("the decision is made"): the concept's three designs in six states and their comparison row. The adopted Story Actions Board is unchanged; only the marks and colours it uses stay in `constructionBoard.tsx`.
- **Version headquarters, the options explored.** First round, each the plain building plus one roof detail: A pennant, B stepped top, C pitched roof, D small dome. They stand upright between plain neighbours, beside the current headquarters and a plain street.
- **Second round, the same day.** The Product Owner likes C and D best, "but I don't make a decision to stop on them", and asked to replace A and B with buildings that symbolize well-known headquarters: BMW in Munich and the AT&T Building in New York. Now: **A** the BMW four-cylinder tower (round towers about a core, recessed floor, hung above the ground), **B** the AT&T Building (rose granite slab, arched entrance, notched pediment). No company logos. The pennant and the stepped top are gone.
- **Decision (Product Owner, 2026-12-13): "I make my final decision we go with AT&T Building as the headquarter building"**, and "you can get rid of the res[t] of the example". The gallery's Versions row now draws the AT&T Building (`headquartersBuilding.tsx`); the options and their section are removed. No company logo. Not yet seen in the city on the planet, and Studio still draws the earlier building.
- **Direction (Product Owner, 2026-12-13): folders are buildings, files are billboards.** In the Product Owner's words, that originally "created concistency, but right now we started making files look like some strange objects. Let's slowly roll back to the original direction."
- **Version hub: a version board instead of the rocket and satellite, four variants, no choice yet** (`VersionBoards.tsx`), each the plain billboard with little added and shown in three states (In Development, Released, state not recorded): A site sign with a header, B hazard stripe, C timber site board, D billboard with a status plate. To reconcile with the approved specification if adopted: FR-003 keeps the hub as rocket, satellite or ordinary billboard. The persistent rocket shortcut and sky satellite (FR-012, FR-013) and the release sequence are separate objects and unchanged by these drawings.
- **Version board, second round.** The first four were rejected: "I don't like any of your options, since they are tooooo much close to the existing elements", asking for four that "look like much flat, closer to a paper in a frame". The billboard-based boards are gone. Now: A framed print on an easel, B pinned notice, C slim notice case, D stamped permit; no extruded faces, same 112 by 62 paper, three states each. No choice yet. Each frame is taller than a billboard (about 62 to 76 against 34), so the city's layout would have to give it room.
- **Decision (Product Owner, 2026-12-13): the stamped permit (D) is the version hub file.** "I like this option but can you make the proportion of the seal and the document coherent, so that the seal don't go out of bounds of the document, and I select it as the main variant for version hub file". The stamp is now measured round its words and stays inside the paper's inner rule; the gallery's version hub rows draw it (`versionHubBoard.tsx`) and the other variants are removed. It replaces the rocket and satellite **of the hub document**, so FR-003 needs a correction before it can reach Studio. The city and Studio still draw the rocket and satellite; the persistent rocket shortcut, the sky satellite and the release sequence are unchanged.
- **Story hub: four variants in place of the control console, no choice yet** (`StoryHubVariants.tsx`), on the same framed paper as the version board (`paper.tsx`): A inspection card (six stamped boxes), B one stamp (the stage awaiting approval, else the one under way, else completed or how many of five are done), C checklist sheet (six named rows), D progress slip (one line and a six-part bar). Each shown for a Story under way, one awaiting approval, a finished one and one with no readable stages. The six stages are also on the Story Actions Board at the same level.
- **Decision (Product Owner, 2026-12-13): the inspection card (A) is the Story hub file.** "I like the this varian but want that it extends own height so that the name of the story is always readable is it doesn't reach some limit, let's say 50 characters. Keep it as the main variant". In `storyHubBoard.tsx`: the Story's name (without its number) is shown in full up to 50 characters and cut with an ellipsis beyond; the name stands beside the number in at most two lines and the card gets wider, never taller, to hold them (112 wide for short names, about 170 at the longest, inside a billboard's 196 panel; 62 across always). Corrected the same day: the first build grew the height, but the Product Owner meant width: "since the object is slightly flipped in the space due to the position of the planet, then I meant not height but width". The gallery's Story hub rows draw it, with a finished, an unreadable and two long-name examples; the other variants are removed. It replaces the control console, which the approved specification counts among the existing recognized objects (FR-003). The card is taller than a billboard (62 against 34), so the city's layout must give it room. The city and Studio still draw the console.
- **Story hub widening confirmed:** "Yes, that's it" (Product Owner, 2026-12-13).
- **Plan document: four blueprints in place of the drafting station, no choice yet** (`PlanVariants.tsx`). Asked for: "I like the idea of the blueprint but I don't like the 3d depth of the current object, give me 4 variants of it with much flat objects but not exactly 2d". A drawing sheet with a title block, B clipped to a thin board, C sheet with a rolled end, D folded plan; each carries the full file name and is shown under the chosen Story hub between two plain documents.
- **Decision (Product Owner, 2026-12-13): the drawing sheet with a title block (A) is the plan file.** "we go with this like main variant". The gallery's plan row draws it (`planBoard.tsx`) and the other blueprints are removed. Its file name sits in the title block, set smaller than a billboard's label. The city and Studio still draw the drafting station.
- **Sandbox notes: four easels in place of the glass laboratory, no choice yet** (`EaselVariants.tsx`). Asked for: "for the base I want to use the image of easel, give me 4 variants of it". A sketch on a wooden easel, B flip chart with sticky notes, C chalkboard, D three screen options with one ringed. The feet are on the ground side, so the easel rises along the object; each carries the full file name and is shown among the Story's chosen documents. The legs spread to about 92 across, against a billboard's 34.
- **Decision (Product Owner, 2026-12-13): the sketch on a wooden easel (A) is the sandbox notes file.** "I like this option, we go with it". The gallery's sandbox notes row draws it (`sandboxEasel.tsx`) and the other easels are removed. Its legs spread to about 92 across, so the city's layout must give it room. The city and Studio still draw the glass laboratory.
- **Tasks file: four flat checklists in place of the checklist station, no choice yet** (`TaskVariants.tsx`). Asked for: "I like the idea of the tasks file object, but want to make it much flatter, closer to 2d object, 4 options". One box for each parent slice as today: A the station flattened, B clipboard list, C big count with a strip of boxes, D ring notepad. A 1.5 px edge; each shown with some done, all done, fourteen slices and no slice data. More than fifteen slices merge into the last row, as today (not shown).
- **Decision (Product Owner, 2026-12-13): the flat station (A) is the tasks file.** "I like how it looks, we go with it a s the main variant". The gallery's tasks rows draw it (`tasksBoard.tsx`), with a fourteen-slice row added, and the other checklists are removed. No slice data now reads "Not recorded". The city and Studio still draw the deep station.
- **Implementation log: four flat journals in place of the construction journal, no choice yet** (`JournalVariants.tsx`). Asked for: "I like the current idea but want to look 4 options flattened". A open book, B closed journal, C logbook page, D timeline of entries; each carries the full file name, widening to fit it.
- **Decision (Product Owner, 2026-12-13): the open book (A) is the implementation log.** "I attached the main variant". The gallery's implementation log row draws it (`journalBoard.tsx`) and the other journals are removed. The city and Studio still draw the journal on its workbench.
- **Reconcile document: four flat certificates in place of the deep one, no choice yet** (`ReconcileVariants.tsx`). Asked for: "I like the current object it's tooo much 3d, give me 4 more flattened options". A the certificate flattened, B stamped certificate, C sealed ribbon, D large seal; each in the three things a certificate says today: accepted, awaiting approval, and nothing yet (no claim of rejection).
- **Decision (Product Owner, 2026-12-13): the large seal (D) is the reconcile document.** "I attached the main variant". The gallery's three reconcile rows draw it (`certificateBoard.tsx`) and the other certificates are removed. It is 140 wide, wider than the other framed documents and inside a billboard's 196 panel. The city and Studio still draw the deep certificate.
- **Issues registry: four flat boards in place of the notice board, no choice yet** (`IssueVariants.tsx`). Asked for: "I like the idea of the board but again, just want to see 4 flattened options". A the board flattened, B one sticky per Issue, C one big note, D list board; each with some open, none, twenty-three, and a registry that cannot be read (never shown as none). Unlike today's board, the notes on the new ones follow the count.
- **Decision (Product Owner, 2026-12-13): the flat board (A) is the Issues registry.** "I attached the main variant for issues file". The gallery's Issues rows draw it (`issuesBoard.tsx`), with a row of twenty-three added, and the other boards are removed. The city and Studio still draw the deep board.
- **Release Blockers registry: four flat ideas in place of the beacon tower, no choice yet** (`BlockerVariants.tsx`). Asked for: "I have no idea, wait from you 4 options". A the beacon flattened, B road barrier, C warning sign, D taped sheet; each in open, none open and unreadable. None open stays quiet, not green: an empty registry is not a release approval.
- **Decision (Product Owner, 2026-12-13): the flat beacon (A) is the Release Blockers registry,** with two changes: "I want you to make it accurate so that the beacon don't cross the text and show the number of open blockers if they present". The words now begin clear of the lamp's rays, and the open state reads "2 OPEN BLOCKERS" (singular for one; without a number if none is known). The gallery's blocker rows draw it (`blockersBoard.tsx`) and the other ideas are removed. **The number is new information:** Studio's drawing is told only open, clear or unknown, so reaching Studio needs the count to be read and passed on; in the Sandbox it comes from the mock table (`openBlockersOf`).
- **Fixes folder: four flatter repair shops in place of the repair workshop, no choice yet** (`RepairShopVariants.tsx`). Asked for: "I like the object of the repair shop but give me 4 flattened options". A folder is a building, so all four are built like the plain building: A roller door garage, B gear on the roof, C shop with an awning, D great wrench; shown upright beside the AT&T headquarters and plain neighbours.
- **Decision (Product Owner, 2026-12-13): the shop with an awning (C) is the `fixes` folder.** "I like this option but just want to make sure that the fixes folder building will carry the folder name like other buildings". `repairShop.tsx` draws the shop and lays the city's own building label on it, above the awning and below the sign; the shop is never built so short that the name would run over the sign. In the city, the label's place for this object (`labelSpot`) has to be set the same way. The other shops are removed; the city and Studio still draw the deep workshop.
- **`show-runners` folder: four options in place of the observation tower, no choice yet** (`ShowRunnerVariants.tsx`). Asked for: "I have no idea you are welcome to suggest me 4 options". All are the plain building plus one thing, each with its name: A lookout deck, B magnifying glass, C theatre marquee, D clapperboard roof. Noticed while naming the neighbours: the city's default label covers part of the AT&T Building's arched door.
- **Decision (Product Owner, 2026-12-13): the lookout deck (A) is the `show-runners` folder.** "we go with this option at the main one". Drawn by `lookoutBuilding.tsx`; the other options are removed.
- **The gallery applied to two cases (Product Owner, 2026-12-13):** "Now I want you to update the next cases to apply the updated architecture gallery": this Story's case and Two cities, one planet. `05-architecture-gallery/chosen.tsx` draws the twelve chosen objects in both. In the cities the framed documents are raised to where a billboard's panel begins, clear of the trees; the headquarters, repair shop and lookout carry the folder name above or below what is drawn. Not redrawn, so unchanged: the spec file, the stories factory, Story construction sites, the Story 000 terminal, repair bays and the action objects.
  - **In this case, version folders now draw the gallery's headquarters.** The bureau and museum stay behind a new panel choice, "Version folders". With the headquarters, a released and a developing version look the same from the city's root; the status is stamped on the hub permit inside, and the release no longer turns a building into a museum. That conflicts with FR-010, so keeping it needs `/rdd-plan`.
- **Decision (Product Owner, 2026-12-13): version folders stay the AT&T Building, and the Release action is a button.** "Should Story 011 version folders stay as the AT&T Building - Yes", and "right now there is a strange building is used to call the form of release version command, I want we get rid of it and instead, right above the version hub we add a some sort of siluete button with the wording \"release\" that calls the release command form". In the case: the bureau, the museum, the release desk and console and their panel choices are removed; the button (`ReleaseButton.tsx`) is a dashed pill saying "release" and the letter opens from it. Corrected the same day, after the first build stood it as its own object above the hub: "I meant: turn the current button by 90 degrees and attach from the right side of the version hub doc". It is now turned upright, floating 16 px off the permit's right edge ("yes, like that but give the space, some offset so it doesn't stick to it") and 82 long, for room around its word ("make the button a bit wider so there is more space between the left side and the \"r\" letter and the right side and the \"e\" letter"), a control of its own inside the hub document with no place of its own on the planet; the entries' list still names the action.
  - **Pending refinement:** FR-001, FR-002, FR-010, FR-018, FR-021, AC-001, AC-002, AC-008, AC-009, AC-030, EC-1 to EC-5 and OQ-3 speak of bureaus or museums; plan 2.3, 2.4, 2.6, VC-05 and VC-07 describe their drawings and the release control. FR-004 to FR-007 (what the Release action does and when it is offered) still hold.
- **One flip from the sky (Product Owner, 2026-12-13):** "when user taps on the release version in the sky, make the right folder open at one flip, without showing the complete path of navigation to the right place". In the case, the satellite (and the rocket) now turns the planet once, straight into the version's folder; from the other city the planet is first set on Ongoing's root at once. A version that cannot be entered still selects it on the root, as before.
- **The opened search kite: four designs beside today's, no choice yet** (`KiteWindowVariants.tsx`, in the gallery). Asked for: "add the kite to architecture gallery case, and show me 4 different design options for it so I can choose (I mean the unwrapped state)". A square sail, B paper pinned on the kite, C delta wing with a banner, D search bar flown by a kite; each with the same mock form and results.
- **The square sail folds and unfolds in the gallery** (Product Owner, 2026-12-13: "can you please make exactly this example foldable/unfoldable so I can check the animation"; not a choice of design). Design A in the gallery folds into the sky's small kite and back, with the case's own lengths (850 ms open, 650 ms closed) and curve: the kite flies to the middle and grows, its four colours staying on the edge until they rest in the corners, and the form fades in at the end. A "Fold / Unfold" button and a "Slow (4×)" one stand above it.
- **Decision (Product Owner, 2026-12-13): the square sail is the opened search kite.** "I like exactly this example, get rid of all others, but I want to make it 25% higher when unfolded and please draw the 3 possible options of search results found: fold, file, text in file". The diamond and the other designs are removed. The sail is a quarter taller than wide, and each result says what it is, in the world's own shapes: a folder as a building, a file as a billboard, words found in a file as the billboard with a line marked, with the matched letters marked and the words found quoted. Applied in the gallery (`squareSail.tsx`, `resultIcons.tsx`, `KiteDemo.tsx`) and in this case, where the sail flies from the kite of the sky with the working search form.
- **Accepted (Product Owner, 2026-12-13): "I like how it looks, I accept it as the main option, integrate it into the case".** In this case the working form now matches the accepted one: the same field, checkbox, count, ruled rows, kind tags, marked letters, type and colours; the mock's "Try: …" hint line is gone.
- **One rule for quick transitions (Product Owner, 2026-12-13):** "make the unified rule for quick transition: when quick action, or search result is clicked - open the target location in the one flip". In the case, the satellite, the rocket, the search results and the mock starting places all turn the planet once, straight to the target; the levels between are never shown, and from the other city the planet is set on that city's root at once first. A folder result opens the folder; an empty or unreadable one, and a file, open the level where it stands with the entry brought to the middle. A result outside both cities still opens in a document window. This replaces the earlier note that search results walk the path.
  - **For the plan:** plan 2.6 and VC-09 describe the arrival as a route made of the existing movements, one after another (`routeTo`, `arrive`); one direct flip replaces that. FR-014 (arriving inside the version folder) still holds.
- **Next to polish: the current version's rocket and its launch (Product Owner, 2026-12-13):** "the only thing that is left is the rocket object of the current version and the launch animation, can you place it inside the architecture gallery case at the very top, I want to polish it exactly there". At the top of the gallery (`RocketDemo.tsx`): the rocket on its pad, the latest-release satellite, Launch, Slow, the two ways to the horizon and a slider that holds any moment. The drawing and the sequence moved to `rocket.tsx`, which the case uses too, so polishing changes both. As the case does today, the next version's rocket takes the pad the moment the launch begins, while the released one is still flying.
- **The pad rocket made alive** (Product Owner, 2026-12-13: "I'm interested to make it \"alive\" so it feels like it's a current developing version"): a service arm on the gantry that moves between three places on the hull and welds, fuel venting at the foot, a blinking beacon and a porthole whose light breathes (`rocket.tsx`, `rocket.css`). Each can be switched off beside the gallery demo, which now has a close-up. With less motion asked for, all stand still and there are no sparks or steam. Waiting for review.
- **Launch trail fixed** (Product Owner, 2026-12-13: "there is a visual defect of the trace curve that is shown above the rocket at the very beginning of the launching animation, polish it"; "I generally like almost everything" of the living rocket). The trail used the whole flight's control point, so it rose far above a rocket that had hardly left the pad. It is now the part of the curve already flown.
- **The launch in three stages** (Product Owner, 2026-12-13: "I don't like that moment when the v2 rocket takes off the v3 rocket is already in place there, it looks cheap"). (1) Everything alive on the pad stops and the service arm draws back. (2) The rocket leaves and the pad stands empty, with no name; it vanishes into the sky and the satellite comes out of that point. The previous latest-release satellite stays until the new one closes in. (3) Only then the next rocket rises out of the pad, and the signs of life return. About 0.9 s, 3.6 s and 1.2 s, 5.7 s in all (was 3.6 s). With less motion asked for, the end state should show at once as before (same animator; not re-checked). Checked in the gallery and the case; waiting for review.
  - **Pending refinement (plan 2.5):** the plan has FR-009's four phases only, without the quiet and rising stages, and says the persistent satellite's drawing is hidden while a joining sequence plays. The prototype keeps the previous one visible, so for those seconds its words name the previous release while its button already leads to the new one. The pad's drawing lags its button in the same way. Keeping the old satellite was the agent's choice, not asked for.
- **Prototype approved** (Product Owner, 2026-12-13: "I LOVE THAT! Abro, I like everything in the sandbox case 011-version-release-and-archive"), the old satellite staying until the new one arrives included. Sandbox is not `Completed`: the pending refinement of the plan comes first.
- **Moved into Two cities** (same message: "now can you move all that we introduced here (with the improved rocket launch) to the main case \"two cities\" and also don't forget to adjust the position of the Earth there so it has the same position like in the current case"). The planet stands in the corner there too, with the persistent objects, the release button and letter, the staged launch, the read-only released documents with the held text, the review and search windows and the one-flip rule. The shared parts are `persistent.tsx` in this case, used by both. Two cities keeps its own tree: with several versions in development the pad names their count, **Record release** takes the first of them, and releasing the last one adds its successor. Left out: this case's record-by-record panel (late, undated and tied releases, unreadable and removed folders, a failing sequence), its list of entries and its starting-place chips.
- **One fix workspace folder** (`fixes/<problem-id>-<short-name>/`), Product Owner, 2026-12-13: "we almost forgot about the fix folder, you need to put a 4 suggestion for me at the top of architecture gallery case". At the top of the gallery (`FixOptions.tsx`): A service bay, B patched house, C work tent, D bug house. All four put the problem's number on a sign of its own and the rest of the folder's name in the world's label, so that the name is no longer cut short. **Chosen: B, the patched house** ("I like this one, it's very creative, make it the main option and apply to the two-cities case"). It is `patchedHouse.tsx`, applied through `chosen.tsx` like the others (the thirteenth redrawn object, Sandbox only); the other three suggestions are removed.
- **The terminal in Two cities** (Product Owner, 2026-12-13: "you forgotten about the terminal, the case has the old version of it"). Its terminals are now Studio's own Porthole cloud (header, wrap and close keys, wrapped form), for shells and for the command the release letter starts alike; the exploratory slim frame and its switch are gone from that case. A wrapped mock terminal repeats a fixed line. The command composer case and the Story v2/010 case still show the slim frame.
- **Tree and rocket on the ground, the way back on the screen's edge** (Product Owner, 2026-12-13, on Two cities: "the scrolling with when we have the static objects on the planet (changes with the rocket or the back sign) looks veeeeeery pity and cheap"; "you place the git tree and current versions rocket object inside the scrollable area of the planer - to the left of the ongoing sigh but with space twice further from the ongoing sign then the closer version building to the right of the sign"; "you make the back sign not statically placed to the planet, but rather stick it to the left side of the screen (like the ongoing side is placed on the planet with 2 sticks) and keep appear/disappear animation"). Applied in Two cities: the tree and the rocket have places of their own before Ongoing's sign (tree, rocket, an empty place, sign), stand on the ground at its lean, and scroll, flip and travel with it; the case opens on the empty place. They are Ongoing's alone: Fundamental has none. The kite flies higher. The way back hangs from the left edge on two poles and slides out and in with the planet's turn. The Story v2/011 case is unchanged (fixed tree and rocket, sign on the planet). This changes the placement this Story's refinement has to write down.
- **Their names lie on the planet** (Product Owner, 2026-12-13: "their names right now moving with scrolling, make them fixed like other names on the planet"). The level plates slid against the tree and the rocket as the planet turned. In Two cities their names are now the world's own label, as every building's, lying along the way each object stands and ending at its foot.

The redrawn objects belong to Studio's visual foundation, which this stage does not change: they are drawn in the Sandbox only. How a chosen one reaches Studio, and under which Story, is not decided.

### 2026-12-14: the search window opens where the kite flies

After trying Studio the Product Owner asked: "unwrap the search kite at the area where ther wrapped kite is located, don't move it to the middle of the screen". This replaces the flight to the middle of the sky described above; the sail is the same, and in production Studio it now lies over the kite's own place. The Sandbox gallery keeps its own drawing, unchanged.

## Variants chosen

All decided by the Product Owner on 2026-12-13 ("All visual concepts finalized in the Architecture gallery and Two cities are approved").

| # | Question | Decision |
|---|---|---|
| 1 | Where the persistent objects stand | Two cities: the fruit tree, the rocket and an empty place on Ongoing's root ground before the sign; the satellite under the top edge; the kite in the top-left corner |
| 2 | Design bureau | None: version folders are the headquarters |
| 3 | Museum | None |
| 4 | Release action | The silhouette "release" pill on the right edge of the version hub |
| 5 | Rocket's way to the horizon | **A**, into the far sky |
| 6 | Bureau to museum | No longer asked |
| 7 | The letter's two sentences | **A**, a notice at the head |
| 8 | Fruit and volume of change | **A**, one fruit each up to 18, then a basket |
| 9 | Review window | **A**, the list beside the difference (stacked where there is no width) |
| 10 | Search | Names, and Markdown contents through the checkbox "Also search inside Markdown documents" |

## Concept decisions (FR-026)

Recorded individually from the Product Owner's decisions of 2026-12-13. **Production:** Part A as before; **Part B authorized for production within this Story** under BR-7 (Working Tree Review subject to the approval of the `AGENTS.md` §6 amendment proposed in plan section 0.4).

| Concept | Part | Decision |
|---|---|---|
| Design bureau | A | **Do not build**: version folders are the headquarters |
| Museum | A | **Do not build** |
| Version headquarters (AT&T Building) | A | **Adopt** |
| Version hub as the stamped permit | A | **Adopt** |
| Release action and letter | A | **Change, then adopt**: the "release" pill on the hub; the letter with its notice at the head |
| Release sequence | A | **Adopt**: the three stages, the far sky, the previous satellite staying until the new one arrives (production adds the shortcuts' consistency rule, plan PD-17) |
| Rocket shortcut | A | **Adopt**: on its pad on Ongoing's root ground, alive |
| Satellite shortcut | A | **Adopt**: persistent, under the top edge |
| One flip for quick transitions | A | **Adopt** |
| Archive words and held state | A | **Adopt** |
| The redrawn objects (Story hub, plan, sandbox notes, tasks, implementation log, reconcile, Issues, Release Blockers with the count, `fixes`, fix workspace, `show-runners`) | A | **Adopt**, each as chosen above |
| The way back on the screen's edge | A | **Adopt** |
| The planet's texture (Two cities) | A | **Adopt** |
| Fruit tree | B | **Adopt**, for production |
| Review window | B | **Adopt**, for production (variant A) |
| Search kite | B | **Adopt**, for production |
| Search window (square sail; names and contents) | B | **Adopt**, for production |

## Observations from building it

- **The grown kite covers the middle of the sky** (about 440 px wide), more than a plain window of the same content, and part of the satellite.
- **The kite has no string.** A string to the meadow crossed the buildings, so it was removed; the tail carries the idea.
- **The navigation rocket is drawn differently from a version's hub rocket** (short, round, on a gantry, with a name plate), as FR-015 asks.
- **Impact on requirements and the plan:** the root-only rocket (see "Pending refinement" above). Placement, geometry, scale, stacking and motion were left to this stage by the plan.

## Where the case differs from production

- The letter uses the approved Story v2/010 sheet, with a shorter "Where it runs" (no conversation list).
- The cloud's header words are copied from Studio's styles; the terminal inside is the Sandbox's mock shell.
- There is no Studio title bar or document workspace; the document and review windows are stand-ins in the foundation's floating window. The grown kite cannot be moved or resized.
- A shortcut's route is run by the case from the foundation's existing movements; production adds `arrive` to the foundation (plan 2.6).
- "Two together" treats the added second version as already seen in development, so that both are confirmed.

## Checked, and not checked

- **Checked (2026-12-13):** Sandbox typecheck and lint pass; the existing Sandbox tests pass (92). In the built-in browser at 1440x860: the root scene, the release sequence and its ending, the satellite shortcut from Fundamental, the rocket shortcut, the release action, letter and cloud, the review window, a search result choosing its object, a held document, the three placements, both building variants, summer noon and winter night, the recorded-late, undated, tied and two-together captions, the several-versions list, an unreadable shortcut target, an undetermined latest release, reduced motion and a failing sequence drawing. No console errors.
- **Checked after the kite change:** typecheck, lint and the 92 tests; at 1440x860 the growth, the fold back with focus returning, a chosen result and Escape, in light and dark. Not checked: the grown kite in a narrow window or with reduced motion.
- **Not checked:** a full keyboard-only pass, the operating system's reduced-motion setting, spring and autumn, wrapping the cloud, a shortcut pressed while the planet moves, and narrow windows beyond one look at 800x700 (there the Sandbox panel covers the satellite until it is hidden).
- **Left for Tasks:** the Sandbox unit tests of VC-17. This stage changes no test suite.

## Product Owner decision of 2026-12-13: approval and production

The Product Owner approved every visual concept of the Architecture gallery and Two cities, with Two cities as the reference where it differs from this case; the planet texture, the navigation, the placement, the animations and the composition preserved. Working Tree Review and Knowledge Search are authorized for production within Story 011. The shortcuts' identity, name and destination must stay consistent during the release animation, which is preserved. Each concept's decision is recorded above; the Sandbox stage is `Completed`. The plan's refinement is [02-plan.md](./02-plan.md) revision 4.

## Iteration 2 (2026-12-14): ground, Story actions, stapled documents

**Authorization** (Product Owner, 2026-12-14, after Implement had completed): "next things I want you to first fix inside the sandbox case two-cities for me to check". Reconcile is held back for polishing.

**Asked for**, in the Product Owner's words:

1. "some building placed not on the ground completely but partially in the air, I want you to make all objects look like they are placed completely on the ground independently from the scrolling position".
2. "the story actions need to be connected with the story hub doc, get rid of the story actions board object and instead add a button like \"release\" on on version hub with the wording \"actions\" that calls to show the actions board (without the connnected stick to the gound just unwrap and wrap animation)".
3. A staple (pin) button beside the document window's close button (the behavior is stated in the first review below).

**Built in Two cities** (`#/04-two-cities`), for the Product Owner to check:

- **Ground.** Cause: the ground is drawn from above, without depth, and every object's foot stood exactly on its edge, so the back half of each solid building (drawn up and to the right of its foot) hung in the sky, more or less with the scroll position. The planet is now drawn 52 px past the circle the objects stand on; nothing is moved.
- **Actions.** A Story's hub carries an `actions` button in the release button's dashed capsule. The approved Story actions board comes out of the button and folds back into it (Escape, or a press outside), with no posts or footing. Run shows a mock notice: nothing is composed in this case.
- **Pin** (as corrected below). One pinned window on the right.

**First review (Product Owner, 2026-12-14), and what was corrected:**

- "you just move the objects feather from the horizon so that they became closer to the screen bounds and there less space for scrolling area, please then move the planet center on the same distance closer to the screen bounds to compensate the shift". The planet's centre, and everything on it, is now 52 px further into the screen.
- "By default it has the selected state, that means the the window is pinned when we show all docs in the same window, when user clicks the pin button - it goes to the center as a separate window and the pin button disappears forever, since now we can only close that window, the rest of the docs keeps opening in the standard pinned window until user clicks the pin button again to unpin it". This replaces the staple built first: the window all documents open in carries a **pressed pin**; pressing it takes the document into a window of its own in the middle, which has **no pin** and can only be closed; the next document opens pinned.

**Choices made while building, open to the Product Owner:**

- Choosing a document that already has a window of its own brings that window to the front and opens no second one.
- The detached windows are as wide as the pinned one, so on a 1440 px screen the middle and right windows overlap.

**The specification's target (Product Owner, 2026-12-14):** "I forgot about the spec doc object, I want to keep the \"target\" upper part, but the bottom part (the \"legs\") I want to make the same like the other docs have (tiny sticks), also make the target object more flattened". In Two cities `01-spec.md` is now the target alone, on the two thin sticks every document stands on. "Flattened" was first read as also meaning shorter along the way it stands than across; the Product Owner rejected that: "the implementation of the target sign is really bad, it looks ugly, like disproportionally jammed, it looks like oval rather than circle". It is a flat **round** disc (66 px across), with an arrow in the bullseye and two feathers at its tail.

**Impact if approved** (not yet in the specification, plan or tasks):

- Items 2 and 3 change approved behavior or add to it: the Story actions board of Story v2/010 (its standing object and its entry in the entries' list), and the single document window. Production needs a `/rdd-plan` revision of this Story, then `/rdd-tasks`.
- Item 1 applies to production Studio too, which draws Ongoing the same way; it has not been changed. So does the new target: production still draws the target monument.

### 2026-12-14: iteration 2 accepted

The Product Owner: "yes, look right! I accept the changes you've made for my requirements in the sandbox case, please move, let's run /rdd-tasks to plan the gradual applying of the sandbox changes to the studio project".

**Refinement gate:** the accepted changes are not covered by the approved specification (revision 5) or plan (revision 5), so Tasks cannot be revised yet. Items for `/rdd-plan`:

1. Ground: the planet drawn 52 px past the line objects stand on, its centre 52 px further into the screen (Ongoing; Fundamental to be settled).
2. Story actions: the `actions` button on a Story's hub and the board unfolding from it, replacing the Story Actions Board's standing object and its entry in the entries' list (approved in Story v2/010).
3. Documents: one pinned window plus detached windows that keep their document, replacing the single document window. The mock has no saving; production has unsaved text, saving, refusals and released read-only documents for every open window.
4. The specification's flat round target on two sticks, replacing the target monument.


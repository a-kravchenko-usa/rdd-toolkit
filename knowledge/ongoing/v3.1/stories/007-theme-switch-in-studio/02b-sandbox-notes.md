# 007-theme-switch-in-studio — Sandbox notes

**Case:** Two cities, `apps/sandbox/src/experiments/04-two-cities/` (new files in `theme/`), route `#/04-two-cities`. The Product Owner asked on 2026-12-23 to add the switcher to this existing case; [plan section 8](./02-plan.md#8-sandbox-required) had named a case of its own.
**Start:** `npm run dev -w @rdd-toolkit/sandbox`, then <http://127.0.0.1:5173/#/04-two-cities>. Mock data only; no production file is changed. A reload begins with Auto.
**State:** approved by the Product Owner on 2026-12-23: the switch exactly as it is in the case, and all six proposals below. The case stays as it is.

## What was added to the case

- The theme pill, working: three choices, folded and open, with the movement of the light.
- Stand-ins for its neighbors: Studio's identity and connection pills with "Stop Studio", and the launcher in its approved drawing, in all states. Kite and satellite now stand where Studio has them.
- "Record release", "+ Folder" and "− Remove" moved to the bottom right, because the launcher and the pill need their place.
- In "Two cities controls", the section "Theme switch (Story v3.1/007, mock)" with everything listed below, window widths and seasons.
- The Rename Version case (`v2.1/010`), which reuses Two cities, looks as before.

## Decisions

| | Choices in the case | Approved (Product Owner, 2026-12-23) |
|---|---|---|
| 1. The open pill | **A** opens downward; **B** opens in its own line, and downward when there is no room | A: the same at every width, and it never needs the room of Studio's pills |
| 2. Icons | lines; in color | lines, like the icon of "Stop Studio" |
| 3. 900 px and less | **A** beside the launcher, without the word "Theme"; **B** under the launcher | A: at 480 px, B covers a part of the satellite, which FR-010 does not allow |
| 4. Change of light | length, curve, shorter ways faster | 1,000 ms, `in-out-sine`; 14:00 to midday takes about 400 ms |
| 5. Reduced motion | on, off | the new light at once |
| 6. "Not remembered" | **A** the sentence leaves after 8 s and can be read again in the open pill; **B** it stays | A: with B it lies permanently on the title bar of a pinned document and hides "Preview" |

## Chosen while drawing, open to change

- The pill's button carries the icon of the current choice beside the word, and keeps its width when the word changes.
- The current choice is marked by a filled button and a check mark.
- Opening puts the focus on the current choice.
- Studio's pills always leave the width of the open choices free, so they do not move when the pill opens. At 640 px and less they begin one line lower, under the launcher and the pill.
- The open pill may lie over the satellite until it is folded. FR-010 asks for a free satellite only while the pill is folded.
- From midday to midnight the sun goes down and the moon comes up, and the other way round.

## Effect on specification and plan

The approved prototype needs a revision of the plan, still to be made with `/rdd-plan`:

- **Open pill and windows.** A pinned document begins 52 px from the top, right under the pill. An open pill below the windows would be hidden by it. In the case it lies above the windows while it is open or shows its sentence, and with Studio's pills, under the windows, otherwise. The [plan](./02-plan.md#3-the-pill) does not say this, and the edge case in the [specification](./01-spec.md#10-edge-cases) says only "above the city".
- **The sentence** (decision 6, A). The plan lets it stay until a later choice is remembered.
- **Focus on opening**, and the room that Studio's pills keep free: additions to plan section 3.

No requirement or criterion changes. No product obligation applies to the Sandbox itself: PM-1 begins with the first changed source.

## What was checked

With Playwright's Chromium and WebKit, on 2026-12-23, by throwaway scripts. This shows that the prototype behaves, not that acceptance criteria are met.

- **Overlaps** at 1440, 900 and 480 px, with short, usual and long names, all launcher states and none, folded and open: with proposal A of decision 3, the pill covers nothing that FR-010 names, and every button of the pill can be pressed. With B, the folded pill reaches into the satellite's area at 480 px in 14 of 14 cases with a launcher.
- **Light** at 09:00, 13:00, 18:00 and 02:00 (Chromium and WebKit): midday and midnight are always at the same place, and Light does not move in ten minutes.
- **Folding and keyboard:** Escape, a press outside and Tab fold without a change; Escape leaves an open document open; after a choice the focus is on the pill's button.
- **During the change:** 40 characters typed into the mock terminal all arrived. A second choice on the way ends in the second choice.
- **Smoothness** (plan risk R-1), whole case redrawn for each frame: Chromium 52 to 61 frames, longest 26 to 48 ms; WebKit 61 frames, longest 17 to 19 ms. The mock city is small. A large project was not measured.
- **Contrast** of the words, folded over the worst backdrop and open: 7.7 to 1 or better in both themes.
- **Not checked:** Safari and Chrome themselves, a screen reader, a large project, and Studio's third pill about the observation of files, which the case does not show.

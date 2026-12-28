# 003-terminal-activity-colors — Sandbox notes

**State: approved (2026-12-25) and taken into the revised [specification](./01-spec.md) and [plan](./02-plan.md).** Sandbox is completed: on 2026-12-25 the Product Owner approved the revised plan and closing Sandbox. Where the case differs from the plan (old announcement words, a command's minimized word in bold, no name there without a state), the plan holds.

## Case

- **Code:** `apps/sandbox/src/experiments/v3.1.1/003-terminal-activity-colors/`
- **Route:** `#/v3.1.1/003-terminal-activity-colors` (`npm run dev -w @rdd-toolkit/sandbox`)
- **What is real:** the terminal cloud is the presentation package's own frame, open and minimized.
- **What is a sketch:** the color, the words and the timing, laid over that frame. The terminal screen is mock text. Its "commands" are timers.
- **Not sketched:** several pages and reload (FR-021), a lost connection beyond its word, and anything the server does.

## Approved appearance

Approved by the Product Owner on 2026-12-25, as configured in the case: "I configured the appearance how I like it and what I approve" (with a screenshot of the minimized terminals, light theme).

| Question | Approved |
|---|---|
| Element | **A: ring round the terminal screen**, also round the minimized cloud's preview |
| Mapping | **2: yellow is working, red is waiting for you**; green is finished |
| Shade | **softer**, at 55 %: light `#dd6b5c` `#dfa62a` `#48a46b`, dark `#e07b7f` `#d9ab4f` `#63bd8a` |
| Words | **"Working", "Your turn", "Done", "Done, with error"** |
| Word's pill | tinted with the state's color (20 % with the softer shade) |
| Pulse | one breath **1.5 s**, faintest **25 %**, stops after **120 s** |
| No color under (FR-004) | **3 s** |
| Green stays when in front (FR-014) | **4 s** |
| Focus ring | **today's, unchanged** |
| Minimized terminal of a command | the state's word stands where "Terminal 2" stands today, after the command, as the case shows it |

The other words of FR-017 ("Reconnecting…", "Ending…", "Exited · 0") are unchanged.

## Side fix: the minimized header (approved)

Taken as approved: the Product Owner ran `/rdd-plan` "according to the sandbox decisions" after being asked to do so once happy with the header.

- **Asked by the Product Owner:** the header's buttons of a minimized terminal must not intersect the terminal's frame and need more room.
- **Cause:** the move key's lower edge already reaches 2 px into the screen today. The new ring begins 5 px outside the screen, so the overlap grows.
- **Sketch:** the small cloud keeps its size (340 × 116 px). Its screen starts 10 px lower (from 38 to 48 px) and is 10 px shorter (55 px, still three lines). Both keys move up 2 px. The words move up 2 px. The case's switch "Roomier minimized header" compares it with today.
- **Measured** in Chromium and WebKit: the keys end at 34 and 35 px, the ring begins at 43 px, three preview lines fit.
- It applies to every minimized terminal, also one without a state.

### Changed by the Product Owner during Implement (2026-12-25)

> I approve: keep the minimized terminal's buttons and words where they are today, and only start its screen lower (48 px, 55 px high). The 6 px gap between the move button and the ring is fine. Record this as my change to the approved Sandbox look.

- **Replaces** "Both keys move up 2 px. The words move up 2 px" above. The screen is as sketched: it starts at 48 px and is 55 px high. The keys end at 36 and 37 px, so the move key stands 6 px above the ring.
- **Why:** 2 px higher, the move key left the small cloud's curved outline, which the case had not been checked against ([log](./03-implementation-log.md)).
- The case's switch still shows the earlier sketch.

## Taken to `/rdd-plan`

FR-001 and the words; FR-022 for the minimized header. D-7's sentence ("It shows only whether something is running, waiting for you or finished.") is unchanged.

## Checked by the agent

Sandbox typecheck and lint of the case pass. In headless Chromium: no color at 2 s; "Working" after 3 s; green ends by itself when the terminal is in front, stays when it is not and ends on focus; a minimized green terminal stays green until unwrapped; no console errors. The pulse's movement and reduced motion were not checked. WebKit was checked only for the minimized header.

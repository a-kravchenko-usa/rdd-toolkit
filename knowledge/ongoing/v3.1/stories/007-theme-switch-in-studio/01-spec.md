# 007-theme-switch-in-studio — Specification

**Approved by the Product Owner on 2026-12-23**, including the six choices of section 12 and the exact text of section 13.

## 1. Overview

Studio gets a small control, the **theme pill**, with which a user chooses a light Studio, a dark Studio, or one that follows the clock as today. The choice is remembered for the user on this computer and applies to all projects.

## 2. Problem Statement

Studio is light by day and dark by night, by the computer's clock, and offers no way to change that. Someone who prefers a dark screen gets a light one all day, and someone who works in the evening cannot have a light one. Users asked for a choice.

**What exists today** (read from the code and from Fundamental on 2026-12-23):

- Both themes are complete: city, windows, documents, highlighting and terminals. The page derives the theme from the clock and applies it without a reload.
- An earlier theme control was removed on 2026-12-11. Its remains are still there: the server reads and can write `studio.theme` (`light`, `dark` or `system`) in the project's own file `.rdd/local.json`, and serves the page with that word already in it, so that the first picture has the right theme. The page neither uses nor changes this setting.
- That setting cannot serve this Story as it is: it belongs to one project, and `system` means the operating system's setting, which Studio does not follow.

## 3. Goals

- A user can have a light or a dark Studio at any time of day, with two presses.
- The choice is made once, not once per project or browser.
- Changing the light feels like a part of the city, and never gets in the way of work.
- Nothing changes for a user who chooses nothing.

## 4. Scope & Out of Scope

**In scope:** the three choices; the pill, folded and open; the moment of change; remembering the choice for the user; other open Studio pages following it; the first picture in the right theme; removing the old setting for each project; the corrected public Documentation and disclosures; the exception in the constitution ([section 13](#13-approved-text-for-the-constitution)).

**Out of scope:**

- following the operating system's light or dark setting;
- other color themes, or any new look of Studio;
- a control for the season or for a free time of day;
- a different theme for one project, window or document;
- the colors that a program chooses for itself inside a terminal (see [Edge Cases](#10-edge-cases));
- synchronizing the choice between computers.

## 5. User Stories

- **US-1.** As a user who prefers dark screens, I choose Dark once and every project opens dark, also at noon.
- **US-2.** As a user who works in the evening, I switch to Light and keep working in the same terminal and document.
- **US-3.** As a user who likes the living city, I leave the pill alone, or return to Auto, and Studio follows the sun as before.
- **US-4.** As a keyboard user, I find, open and use the pill without a mouse and am told what is chosen.

## 6. Functional Requirements

### The three choices

- **FR-001.** There are exactly three choices: **Light**, **Dark** and **Auto**. **Auto** is the default when nothing is remembered.
- **FR-002.** **Light:** the sun stands at its highest point, as at midday, at every hour. **Dark:** the moon stands at its highest point, as at midnight, at every hour. The passing of time moves neither.
- **FR-003.** **Auto:** sun, moon, length of the day and the change between light and dark follow the computer's clock and calendar exactly as before this Story.
- **FR-004.** The season follows the calendar in all three choices, including its gradual change.
- **FR-005.** City, chips, windows, documents (Preview, Source, comparison and pictures with a light and a dark variant), terminals and the launcher's object always show the same theme and change together, without a reload.

### The pill

- **FR-006.** The pill stands at the top right, directly to the left of the launcher's object with its project name. Its style is that of the existing pill with "Connected" and "Stop Studio": the word "Theme" on the left, and on the right a button with the current choice in one word: "Light", "Dark" or "Auto".
- **FR-007.** Pressing the button opens the pill into three choices, each with a small icon and exactly these words: **"Lights up"** (Light), **"Go dark"** (Dark), **"Follow the sun"** (Auto). The current choice is marked, not by color alone.
- **FR-008.** After a choice the pill folds back and shows only the one word. Choosing the current choice again folds it back and changes nothing else.
- **FR-009.** Escape, a press outside the pill, or moving the keyboard focus out of it folds it back without a change. Such an Escape does nothing else in Studio.
- **FR-010.** The pill never covers the launcher's object, the identity and connection pills, or the breadcrumbs, folded or open, and none of them covers the pill. Folded, it also leaves every object that can be pressed in the sky, such as the satellite and the search kite, usable. This holds with the longest project name the launcher shows, in every state of the launcher, and when the launcher's object is absent; the pill then takes the place at the right edge.
- **FR-011.** On a narrow window the pill may take another place near the launcher or a more compact form. The current choice stays readable as a word, and all three choices stay reachable with their full words. The Sandbox decides the form.
- **FR-012.** The pill works fully with the keyboard. It has a visible focus. Its name, whether it is open, the choices and the current one are available to assistive technology in words. After a choice or Escape the focus is on the pill's button.

### The moment of change

- **FR-013.** When a choice changes the light, the sun or the moon travels quickly to its new place and the windows of the city light up or go out. The whole takes about one second.
- **FR-014.** With reduced motion, the new state is there at once, with nothing in between.
- **FR-015.** The change never blocks the work. During it the user can type, scroll, press and choose again; a new choice takes over from where the light is. Text in documents and terminals, unsaved changes, selection, scroll positions, window places and running programs stay as they are. Except in the pill itself, the focus stays where it is.

### Remembering

- **FR-016.** The choice is remembered for the user on this computer, outside every project, in one small settings file of Studio in the per-user folder that already holds the launcher records (macOS `~/Library/Application Support/RDD Toolkit`; on Linux the corresponding folder in use today). It applies to every project, browser and later start of Studio. The file holds the theme only.
- **FR-017.** Studio writes the file only after an explicit choice in the pill. Starting, opening a page and following another page write nothing.
- **FR-018.** Studio opens in the remembered choice. The first picture already has the right theme, in all three choices; no other theme is visible before it, whatever the operating system's setting is.
- **FR-019.** Studio pages that are already open, of the same or another project, take over a new choice by themselves, without a reload: a visible page within 5 seconds, a page in the background at the latest 5 seconds after the user returns to it. Their pill shows the new word.
- **FR-020.** If the choice cannot be remembered, it still applies to the page in which it was made until that page is closed or reloaded, and the page says so in one calm sentence, for example "Studio could not remember this theme. It applies until you close this page." A later change elsewhere does not silently replace it.
- **FR-021.** A missing file means Auto. So does a file that is unreadable, damaged, too large, a link or holds an unknown value. Studio never repairs, replaces or deletes a file that it does not recognize as its own; a choice made then is handled by FR-020.

### What is removed

- **FR-022.** The theme setting for each project goes: Studio no longer reads or writes `.rdd/local.json`, and `system` as a theme disappears. An existing `.rdd/local.json` stays in its project untouched, and a theme in it has no effect. `rdd validate`, `rdd update`, `rdd init` and `rdd adopt` treat such a file as before.
- **FR-023.** Nothing in Studio's appearance depends on the operating system's light or dark setting any more.

### Constitution and Documentation

- **FR-024.** Before Studio keeps the file of FR-016, `AGENTS.md` §6 contains the exception in the exact words that the Product Owner approved ([section 13](#13-approved-text-for-the-constitution)).
- **FR-025.** The public Documentation (PM-1), the package's disclosures and the platform statement say what is true after this Story: that Studio has a theme control, what the three choices do, where the choice is kept, and that `.rdd/local.json` is no longer used. Affected pages: [section 11](#11-dependencies).

## 7. Business Rules

- **BR-1.** One choice per user and computer. The last choice wins, whichever page or project it was made in.
- **BR-2.** The words of FR-006 and FR-007 are fixed by the Product Owner and are not varied, also in names for assistive technology.
- **BR-3.** Light and Dark fix the time of day only. They change no other rule of the city.

## 8. Non-Functional Requirements

- **NFR-1 Security and privacy.** The file holds no credential, project name, path or personal content. No new way into Studio opens: a program or web page that cannot change a document through Studio cannot change the theme either.
- **NFR-2 Failure.** A problem with the theme or its file never prevents Studio from starting or a page from working.
- **NFR-3 Contrast.** The pill, folded and open, meets Studio's existing contrast rules in both themes and all seasons: words at least 4.5 to 1.
- **NFR-4 Calm.** At rest the pill schedules nothing visible and has no movement of its own.
- **NFR-5 Other users of the shared presentation.** The Landing website and other consumers see no change in their appearance or contracts, and the shared presentation gains no access to storage or to the computer.
- **NFR-6 Platforms.** Same behavior on macOS and on Linux (Beta), in the browsers Studio supports today.
- **Data.** One preference word per user. No project-defined data classification applies.

## 9. Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| **AC-001** | With nothing remembered, the pill reads "Auto", and for the same date and time the city, its light and the theme equal those before this Story. | FR-001, FR-003 |
| **AC-002** | At 09:00, 13:00, 18:00 and 02:00, Light shows the sun at its highest point and Dark the moon at its highest point; neither moves as time passes. | FR-002, BR-3 |
| **AC-003** | On a date in each season, and on a day between two seasons, all three choices show the same season. | FR-004 |
| **AC-004** | With a document in Preview, one in Source and a running terminal open, a choice changes all of them, the chips, the launcher's object and the city, without a reload. No part keeps the old theme. | FR-005 |
| **AC-005** | The pill's place, style and words, folded and open, match the Sandbox that the Product Owner approved. The words are exactly those of FR-006 and FR-007, and the current choice can be told without color. | FR-006, FR-007, BR-2 |
| **AC-006** | A choice folds the pill and shows its word. The current choice, Escape, a press outside and leaving with Tab fold it without a change; Escape then closes nothing else. | FR-008, FR-009 |
| **AC-007** | At window widths of 1440, 900 and 480 px, with the shortest and longest project name, in every state of the launcher and without it, nothing named in FR-010 is covered, and every control there can be pressed. | FR-010, FR-011 |
| **AC-008** | With the keyboard alone, a user reaches the pill, opens it, chooses each of the three, and ends on the pill's button. Name, open state, choices and current choice are exposed in words. | FR-012 |
| **AC-009** | Between Light and Dark, the sun or moon travels and the windows light up or go out, in about one second. With reduced motion, the first picture after the choice is the final one. | FR-013, FR-014 |
| **AC-010** | Typing in a terminal and in a document during the change loses no character. Unsaved text, selection, scroll positions, window places and running programs are unchanged. A second choice during the change ends in the second choice. | FR-015 |
| **AC-011** | Dark chosen in project A in one browser: after Studio is stopped, project B opens dark in another browser. The file holds the theme and nothing else, and neither project has a changed or new file because of it. | FR-016, BR-1, NFR-1 |
| **AC-012** | Starting Studio, opening pages and following a change made elsewhere leave the settings file untouched, or absent when it was absent. | FR-017 |
| **AC-013** | For each choice, by day and by night and with the operating system set to light and to dark, the first visible picture of the page has the right theme. | FR-018, FR-023 |
| **AC-014** | With pages of projects A and B open, a choice in A reaches B, visible or on return, within the time of FR-019 and without a reload; B's pill shows the new word. The same holds for two pages of one project. | FR-019 |
| **AC-015** | With a folder that cannot be written, a damaged file, an unknown value, a file that is too large and a link in its place: Studio starts in Auto, a choice applies to that page with the sentence of FR-020, and what was there is byte for byte unchanged. | FR-020, FR-021, NFR-2 |
| **AC-016** | A project whose `.rdd/local.json` says `dark` opens in the remembered choice, or in Auto. The file is unchanged after a session with several choices. The four commands behave as before with and without it. | FR-022 |
| **AC-017** | `AGENTS.md` §6 contains the approved text before the first version of the code that writes the file is accepted. | FR-024 |
| **AC-018** | The Documentation validator passes, and no public page, disclosure or platform statement still says that Studio has no theme setting or uses `.rdd/local.json`. | FR-025 |
| **AC-019** | A connection that may not change documents cannot change the theme setting. | NFR-1 |
| **AC-020** | The pill's words meet 4.5 to 1 in both themes and all seasons, folded and open, and nothing about it moves or is redrawn repeatedly at rest. | NFR-3, NFR-4 |
| **AC-021** | The existing checks of the shared presentation's contracts and appearance for other consumers pass unchanged. | NFR-5 |
| **AC-022** | The automated checks of this Story pass on macOS and in the Linux environment used today. | NFR-6 |

## 10. Edge Cases

- **Auto chosen when the light is already right,** for example at 14:00 while Light is chosen: the sun moves a little to its place of 14:00, the pill reads "Auto", and nothing else changes.
- **Several choices in quick succession,** or in two pages at once: the last one remains, in every page.
- **Studio stopped, connection lost, or a page that may no longer change anything:** the pill still changes that page, as in FR-020. The other pages do not learn of it.
- **A program in a terminal with colors of its own,** for example an agent that decided at its start that the background is dark: the terminal's background and basic colors change, but the program's own colors may stay until it is told or started again. Studio does not send anything to the program.
- **A terminal, document or dialog open under the pill's place:** windows keep their rules of today. The open pill lies above the city and the document windows, and Studio's modal questions, such as Stop Studio, lie above the pill.
- **The settings file deleted by hand:** open pages keep their light until the next start or choice at the latest; after that Auto applies.
- **An older Toolkit beside this one:** it ignores the new file and follows the clock.

## 11. Dependencies

- **Story [005](../005-superstory-in-studio/005-superstory-in-studio.md)** is being implemented and changes the same page files (`WorldLayout.tsx`, the shared world). Implementation of this Story starts only after 005 is closed (Product Owner, 2026-12-23). Its Sandbox lives in a folder of its own and can be made earlier, if it touches nothing of 005.
- **Story [003](../003-agent-context-usage-indicator/003-agent-context-usage-indicator.md)** (suspended) adds a bar to terminals. No conflict is known; whichever comes second must show it in all three choices.
- **Story [006](../006-toolkit-changelog/006-toolkit-changelog.md)** (planned): once its rule PM-3 is active, this Story proposes a changelog entry at Reconcile.
- **Fundamental to correct at Reconcile:** [visual-world.md](../../../../fundamental/product/visual-world.md) ("No controls for the time or the season") and [studio.md](../../../../fundamental/product/studio.md) ("The theme setting, not offered by the page"), with their technical counterparts. This Story changes these rules on purpose, by the Product Owner's decision.
- **PM-1, impact check of 2026-12-23** (`tools/presentation impact`): it reports four pages, all because of Story 005's work; this Story has changed no source yet. Pages with statements that this Story makes untrue: `studio` (no theme setting; `.rdd/local.json` in two places), `studio/visual-world` (section "Time of day and seasons") and `reference/platforms` (through the platform statement). Pages to check for the new file outside the project: `reference/cli`, `reference/project-structure`. The new text in `AGENTS.md` also makes every page that names it as a source due for a check; most will need no change. The section identifier `appearance` stays.
- **PM-2:** no work. No Story stage produces a presentation release.
- **Open Issue `Q-022`** (the search kite covers objects in a small window) is a neighbor of FR-010 and is not solved here.

## 12. Decisions and Open Questions

**Decided by the Product Owner:** the points of the request (2026-12-23), and

1. The choice is kept in one small file per user, with a narrow exception in the constitution, and not in the browser.
2. Studio pages that are already open follow by themselves.

**Chosen without a question; approved by the Product Owner with this specification (2026-12-23):**

1. "No flash" also holds for Auto. Read from the code, not observed: today the page can begin with the operating system's theme for a moment.
2. An old theme in `.rdd/local.json` is ignored, not taken over, and the file is not deleted.
3. If the choice cannot be remembered, it applies to that page only, and Studio says so.
4. Open pages follow within 5 seconds.
5. The widths checked are 1440, 900 and 480 px.
6. Programs in terminals are not told about the change.

**For the Sandbox, which is required:** the pill folded and open, in both themes; its three icons; its form on a narrow window and beside short, long and absent project names; the way of the sun and moon and the exact length of the change, with reduced motion too. Nothing is built before the Product Owner has approved them.

**Open questions:** none.

## 13. Approved text for the constitution

To be added to `AGENTS.md` §6, at the end of **Project isolation**. The Product Owner approved this exact text on 2026-12-23. It is added as the first step of Implement, not before.

> **Exception: Studio's per-user theme setting.** Studio may keep one small settings file of its own for the current user, outside every project, in the per-user data folder that also holds its launcher records, and may create that folder, without following a link, when it does not exist, for a capability that is named in the Fundamental Knowledge together with the file, how it is read and written, and the guards that hold it. The file holds only the user's choice of theme, and no credential, project name, path or content. Studio writes it only on the user's explicit choice in Studio, never overwrites or removes a file that it does not recognize as its own, and never uses elevated privileges. This gives Studio no right to read or change anything else outside the project boundary, and weakens no other rule of this section.

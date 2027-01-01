# 002-serious-mode — Specification

**Approved on 2026-12-30 by the orchestrating agent under the Product Owner's delegation of the same day** ([hub](./002-serious-mode.md#who-approves-what)). The Product Owner has not approved its content himself. Written on 2026-12-30 and revised the same day after the Product Owner approved the Sandbox. What the Product Owner decided himself stands in [section 5](#5-fixed-decisions-of-the-product-owner), what the orchestrating agent decided under the delegation in [section 6](#6-decisions-under-the-delegation).

## 1. Overview

RDD Studio gets a second presentation: a restrained, professional workspace that an experienced developer feels at home in. The current visual world stays as the other presentation. It is the same Studio with the same functions; only layout and look differ.

"Serious Mode" and "Funny Mode" are working names. This document says **Serious Mode** for the new presentation and **the world** for the current one.

## 2. Problem Statement

A very experienced programmer liked the methodology and rejected Studio at first sight: it looked childish to him and he said he could not work in it. The planet, buildings, clouds and paper letters can cost RDD exactly the developers its methodology appeals to.

**Strength of the evidence:** one strong reaction from one person. It justifies trying a second presentation. It does not show how many developers think so, nor that an editor-like layout would have convinced him ([section 13](#13-points-where-the-author-disagrees-or-warns)).

**What exists today** (Fundamental Knowledge and page code, read on 2026-12-30):

- Studio's functions are already separate from the world in most places. The page creates one controller for each function and hands their state to one layout.
- The document text area, Preview, terminal screen, sessions list, review of changes, search form, launcher window and Stop question do not depend on the world's drawing.
- Some information and behavior exists **only inside** the world's code: which folder is a version or a Story, the state words, the reasons why an action is missing, the moment a release is confirmed, when Git is asked, and the end of the letter's flight, which is what shows a started terminal. Serious Mode needs these without the drawing.

## 3. Goals

- An experienced developer can open Studio and work in it without meeting a planet, a building or a paper letter.
- Nothing that Studio can do or tell is missing, weaker or less safe there.
- A user can move between the presentations at any moment without losing work.
- Studio's rules exist once, so that the presentations cannot drift apart in what they allow.

## 4. Scope & Out of Scope

**In scope:** Serious Mode with every capability of the [parity inventory](#7-parity-inventory); a simple switch; what is kept on a switch; the public Documentation and changelog of the change.

**Out of scope:**

- any new product capability: no browser of the whole project, source code editing, extensions, document creation or renaming, history, or source control beyond today's Working Tree Review;
- changes to the world's look or behavior, except the switch itself;
- changes to what Studio's server may read, write or start, except the one per-user file that remembers the mode (FR-059);
- a question on the first start ([OQ-1](#oq-1-which-mode-does-a-new-user-see-first));
- a third presentation, themes or user-defined layouts;
- a page or mark that gathers what waits for the user across versions ([section 13](#13-points-where-the-author-disagrees-or-warns));
- the public website's drawings of Studio.

## 5. Fixed Decisions of the Product Owner

From the request (D-1 to D-7) and from the review of the Sandbox and after it (D-8 to D-13), all of 2026-12-30:

| ID | Decision |
|---|---|
| D-1 | **Functional parity.** Everything a user can do or learn in Studio today is available in Serious Mode, with the same rules, confirmations, refusals and safety limits. No new product capability is added. |
| D-2 | **Visual starting point:** the document window (Markdown Preview and Source) and the terminal window, without the cloud shape. The rest is derived from their surfaces, typography, controls and light and dark colors. |
| D-3 | **Familiar conventions** of popular editors such as VS Code or Atom, as references. No product is cloned and no asset copied. |
| D-4 | **It remains RDD Studio,** not a general code editor. Its subject is Ongoing and Fundamental, plus the few other things Studio shows today. |
| D-5 | **The current mode keeps its look and behavior.** |
| D-6 | The switch is not the focus. A user needs a simple way to move between the modes, and switching must not lose unsaved text, open documents, running terminals or an unsent command. |
| D-7 | Both modes rest on the same underlying state and behavior, not on two copies of the logic. |
| D-8 | **Studio's own elements and palette.** Serious Mode is put together, in color and component by component, from the elements that the document window and the terminal inside the cloud are built from, in both themes. This answers OQ-11. |
| D-9 | **One Knowledge window** from the top to the lower edge holds Ongoing, first and unfolded, and Fundamental below it, with all progress and all actions. No separate window for actions and no overview page. |
| D-10 | **Above: documents only. Below: the terminals,** with the minimized ones and "Open terminal" beside them. |
| D-11 | **The look and arrangement of the Sandbox case are approved** as shown: «Конкретно я только визуал утверждаю, поэтому я утверждаю сэндбокс». |
| D-12 | The Story is received and closed as a first version. Corrections follow from use, as fixes or later Stories. |
| D-13 | **The chosen mode is remembered** across Studio starts: «все-таки мы режим должны запоминать ... у меня, например, бывший коллега, он не переваривает просто на нюх вот это, как выглядит сейчас студия. И ему будет неприятно, если он захочет переключиться на Serious Mode, выключит, включит, а потом опять нужно будет переключаться. Поэтому мы запоминаем.» |

## 6. Decisions under the Delegation

Made on 2026-12-30 by the orchestrating agent, to whom the Product Owner delegated the approval of specification, plan and tasks. They are not the Product Owner's own words. The questions are in [section 14](#14-open-questions).

| ID | Decision | Question |
|---|---|---|
| A-1 | Without a remembered choice Studio opens in the world, as today. No question is asked on the first start. | OQ-1 |
| A-2 | How the choice is remembered (D-13): in a second small per-user file beside the theme's, for all of the user's projects. | OQ-2 |
| A-3 | The interface calls the presentations **World** and **Workbench**. The names stand in one place. | OQ-3 |
| A-4 | Everything is one ordinary Story. | OQ-5 |
| A-5 | The decoration of [section 8](#8-what-is-dropped) is dropped, and nothing else. | OQ-6 |
| A-6 | Words that name a metaphor are replaced by plain ones in Serious Mode only. The world keeps its words. | OQ-7 |
| A-7 | Messages that the Product Owner removed from the page stay removed in both modes. **Replaced by the Product Owner on 2027-01-01 ("Да, закрывай"): they stay removed in the world; Serious Mode shows them** ([OQ-8](#oq-8-may-serious-mode-show-terminal-messages-that-the-world-hides)). | OQ-8 |
| A-8 | No new keyboard shortcuts. | OQ-9 |
| A-9 | At least two documents side by side; as many terminals side by side as fit at their minimum size. | OQ-10 |
| A-10 | In Serious Mode the switch stands at the right of the top line. | OQ-12 |

## 7. Parity Inventory

What the user must be able to **see** and **do** in Serious Mode. The rules themselves stay in Fundamental and are not repeated: [studio.md](../../../../fundamental/product/studio.md), [visual-world.md](../../../../fundamental/product/visual-world.md). No visual design is prescribed here.

### Navigation and recorded states

| ID | Capability today | See | Do | FR |
|---|---|---|---|---|
| P-01 | Two cities, folders, documents | Both `knowledge/ongoing` and `knowledge/fundamental`, every entry with exact name, kind and state in words | Reach every folder and open every Markdown document | FR-013 |
| P-02 | Recognized objects | Versions, version hub, `stories`, Stories, their documents, Story 000, `fixes` and fix workspaces, Issues, Release Blockers, each told apart by kind | Open their documents | FR-014 |
| P-03 | Superstories | Parts in table order with number, name and status, finished count, closure, paused, waiting for the user, removed, approved part without a folder, table out of date | Enter its parts | FR-015 |
| P-04 | Folder without a usable hub | The reason and the one sentence of advice | Browse its folders | FR-015 |
| P-05 | Version status | In development, released with date, or not known with the reason | — | FR-016 |
| P-06 | Story stages | All six stages with their recorded state; Sandbox `Skipped` | — | FR-016 |
| P-07 | Parent slices | Checked and total, or no information | — | FR-016 |
| P-08 | Issues and Release Blockers | Open count, "at least", or unknown with the reason | Open the registry | FR-016 |
| P-09 | No record contract, failed reading | That status and progress cannot be shown, and why | — | FR-017 |
| P-10 | Empty, unreadable, unread and partly known folders; names that cannot be shown; limit reached | Each in words, never as empty or zero | — | FR-017 |
| P-11 | Size of a building | How many Markdown documents a folder holds, "at least" when not all was read | — | FR-018 |
| P-12 | Live changes | Entries appear, go and change without a reload | Keep one's place; be told when it vanished | FR-019 |
| P-13 | Rocket and satellite | Versions in development; latest release with date, or that it cannot be determined | Go to them | FR-020 |
| P-14 | Confirmed release | One sentence when a version turns `Released` | — | FR-021 |

### Documents

| ID | Capability today | See | Do | FR |
|---|---|---|---|---|
| P-15 | Opening | The document with kind, path and one status in words | Open from navigation, a link, a search result, history or reload | FR-022 |
| P-16 | Pinned and own windows | Which document the next one will replace | Keep a document open beside the next ones; close it | FR-023 |
| P-17 | Several windows | Several documents open, at least two visible together | Arrange them | FR-023 |
| P-18 | Preview and Source | Both views, same place kept | Switch, find in Source | FR-024 |
| P-19 | Editing and saving | Saved, Unsaved changes, Saving, Conflict, Cannot save, Read-only, No longer on disk, Studio has stopped | Edit, Save now, Check disk | FR-024 |
| P-20 | Conflict | Line comparison of both texts | Keep my version, use the disk version, keep editing, copy discarded text | FR-025 |
| P-21 | File gone | Previous content, marked as not current | Recreate with my version | FR-025 |
| P-22 | Released versions | Read-only with the reason; held text with what is known of it | Discard my text, Discard and close | FR-025 |
| P-23 | Links and images | Each link's outcome in words; images or their reason | Follow, open outside on a click | FR-026 |
| P-24 | Copy file content | Confirmation, or that it failed | Copy | FR-026 |
| P-25 | Project README | Whether it can be opened | Open it | FR-027 |

### Terminals

| ID | Capability today | See | Do | FR |
|---|---|---|---|---|
| P-26 | Open a terminal | Why none can be opened, or that Studio must be restarted | Open up to 16 | FR-028 |
| P-27 | Several terminals | Several at once and visible together, also beside a document | Arrange, choose | FR-029 |
| P-28 | Header | Command, target, name | Rename, with the same rules | FR-030 |
| P-29 | Activity | Working, Your turn, Done, Done with error, ended and how, ending, reconnecting | End "Done" by looking at it, by the same rules | FR-031 |
| P-30 | Minimize | Name, state and last three rows of a terminal that is out of view | Put out of view, bring back | FR-032 |
| P-31 | Close | The question when a program may still run; that the end could not be confirmed keeps it open | Close, keep open | FR-033 |
| P-32 | Dropped output | That earlier output was dropped | — | FR-033 |
| P-33 | Image drop | Whether a terminal takes it; one line when it failed | Drop images | FR-034 |
| P-34 | Keyboard | How to leave a terminal | Leave it with Control+Shift+Escape | FR-035 |

### Commands

| ID | Capability today | See | Do | FR |
|---|---|---|---|---|
| P-35 | Story actions: Specify, Plan, Sandbox, Tasks, Implement, Reconcile | Recorded state, suggestion, needs direction, withheld with reason, foot note, paused | Run each | FR-036, FR-037 |
| P-36 | New Version, New Story, Report a defect, Release, Rename Version | Where they are offered; why not elsewhere | Start each | FR-036 |
| P-37 | Superstory: change it, refresh its table, New Story in it, new Superstory | Same guidance and part list | Start each | FR-036, FR-037 |
| P-38 | Composer | Agent, command, target, text, exact command, warnings, reminder, release facts | Edit, choose agent, model, effort, destination, Send, Cancel | FR-038 |
| P-39 | After Send | Refused, not known, started or typed into a running terminal | Go on in that terminal | FR-039 |

### Tools, project and page

| ID | Capability today | See | Do | FR |
|---|---|---|---|---|
| P-40 | Agent sessions | Conversations, state, agent, suggested; sentence for agents without sessions | Rename an ended one | FR-040 |
| P-41 | Knowledge Search | Results with kind, path, match, lines, total, partial | Search names, search inside documents, go to a result | FR-041 |
| P-42 | Working Tree Review | Number of changes, clean, unknown, no repository, no Git, when read; files and differences | Open, Refresh, choose a file, Discard Changes after its question | FR-042 |
| P-43 | Launcher | Its state in words | Create, change icon, rename, reveal, repair, create again, forget, remove | FR-043 |
| P-44 | Stop Studio | What would end | Stop, cancel | FR-044 |
| P-45 | Theme | Light, Dark or Auto; that it could not be remembered | Choose | FR-045 |
| P-46 | Identity, connection, observation, activity | Project name and path; each state in words; possibly out of date and why | — | FR-046 |
| P-47 | Move and resize without dragging | — | Change every movable or resizable part by keyboard and by single presses | FR-048 |
| P-48 | Entries' list, names, focus, announcements | — | Do everything by keyboard | FR-047 to FR-050 |

## 8. What Is Dropped

Decided under the delegation ([OQ-6](#oq-6-is-this-the-right-list-of-dropped-things)). The middle column is kept.

| In the world | Information or action that is kept | Decoration that is dropped |
|---|---|---|
| Planet, sky, sun, moon, stars, seasons, ground, trees | Light, Dark and Auto | All of the drawing; the season |
| Buildings, signs, flat documents, their materials | Name, kind, state, number of documents beneath a folder | Shapes, facades, height, windows, doors, smoke, crane, scaffolding |
| Planet turn, carousel, journey between cities, way back, road | Entering, leaving, both areas, path of the place | Movements, rubber band, touchpad feel |
| Live rise and sink of buildings | The entry appears or goes; one's place is kept | The movement |
| Rocket on its pad | Versions in development, Rename Version | Drawing, steam, beacon |
| Satellite | Latest release and its date | Drawing |
| Release sequence | The sentence that a version is recorded `Released` | Rocket flight, flash, moving the view to the root |
| Fruit tree, basket, cloud with "?" | Number of uncommitted changes and every other state in words | Drawing |
| Kite and sail | Knowledge Search | Drawing, 850 and 650 ms movement |
| README scroll | Opening the README | Drawing |
| Paper letter, crumpling, airplane | The composer with everything in it | Paper and all flight |
| Terminal clouds, growing, ink close, dashed placeholders, archive cabinet | Open terminal, Agent sessions, minimize, close | Shapes and movement |
| Smart placement of clouds and windows | Terminals and documents never cover each other unless the user arranges it so | Free floating over a picture |
| Hanging launcher tile | Launcher state and window; the chosen icon | Cords and tile |

Kept although colored or moving: the yellow, red and green of Terminal activity with their words, and its slow pulse under today's limits.

## 9. User Stories

- **US-1** As an experienced developer who sees Studio for the first time, I want a sober workspace, so that I judge the methodology and not the drawing.
- **US-2** As a developer working on several Stories, I want to see each Story's recorded stage, its documents and its agents' terminals together, so that I know where my attention is needed.
- **US-3** As a user of the world, I want nothing to change for me.
- **US-4** As a user in the middle of work, I want to change the presentation without losing anything.
- **US-5** As a keyboard user, I want to reach everything without a pointer.
- **US-6** As the maintainer, I want one implementation of every rule, so that a fix reaches both presentations.

## 10. Functional Requirements

### The two presentations and the switch

- **FR-001** Studio has two presentations of one running instance. Both offer every capability of the parity inventory.
- **FR-002** Every rule, state, message, limit, confirmation and refusal has one implementation that both presentations use. A presentation holds only arrangement, focus and appearance.
- **FR-003** Each presentation has one control that changes to the other, usable by pointer and keyboard and named in words. It works without a connection.
- **FR-004** A switch keeps: unsaved text, conflicts, held text and undo history; every open document, which one is replaced next, and its view; every terminal, its screen, scrollback, name and activity; an unsent command with all its choices; a search, a review and an open question.
- **FR-005** A switch saves, sends, starts, ends, closes and confirms nothing. It never counts as looking at a finished terminal, except where the terminal then has the focus under today's rules.
- **FR-006** After a switch the user is at the same place in Knowledge, with the same document in front and the same terminal chosen. Each presentation keeps its own arrangement for the life of the page.
- **FR-007** The world looks and behaves as before, except for its switch control. At a width of 1280 px and more, with a project name, path and states of ordinary length, nothing that stands in it today changes its place or size because of the control. In narrower windows its chips may take another line as they do today. No existing chip is restyled.
- **FR-008** A page opens in the mode that the user chose last, also after a new start of Studio and in another project; without a remembered choice, in the world. The first picture is already that mode, and the other one is not drawn before it. A choice does not rearrange a page that is already open.

### Appearance

- **FR-009** Serious Mode shows Knowledge navigation, a document, a terminal and the project's state **at the same time** in a window of 1280 by 800 CSS pixels, without overlap.
- **FR-010** Its surfaces, typography, controls and colors are those of the document window and the terminal window, in light and dark, taken from the same components and the same palette and not imitated beside them. A tone that neither window has is mixed from two of theirs. The approved Preview style is unchanged. The approved Sandbox case is the visual reference.
- **FR-011** It uses arrangements and controls familiar from popular editors, and no other product's name, icons, assets or exact look.
- **FR-012** It shows no world drawing, metaphor or decorative movement, and no words that name one (planet, city, building, cloud, kite, tree, rocket, satellite, letter), in visible text or accessible names. Where a sentence of today names one, Serious Mode has a plain sentence for the same condition, also for a place with no document open. File names and document text are never changed.

### Navigation and states

- **FR-013** The user can reach every entry the observation holds beneath both areas, each with exact name, kind and state in words, as in the world's list; the order is the approved case's (corrected on 2026-12-30). Entries that open nothing today open nothing here. The empty `.gitkeep` is not shown.
- **FR-014** Versions, Stories, Story documents, Story 000, `fixes`, fix workspaces and both registries are recognized by today's one set of rules and shown as what they are.
- **FR-015** Superstories, their parts and folders without a usable hub are shown with all information of P-03 and P-04, under today's one counting rule.
- **FR-016** Recorded states are shown for versions, all six stages, parent slices, Issues and Release Blockers, as recorded and never as verified. There is no percentage, score or grade.
- **FR-017** A state that is missing, unreadable, invalid, ambiguous, unsupported, stale or not yet read is shown as exactly that. It never appears as zero, `Not Started`, empty, clean or completed, also not by color, icon or absence.
- **FR-018** The number of Markdown documents beneath a folder is available, with "at least" when not everything was read.
- **FR-019** Changes on disk appear without a reload and never move what the user is reading or the focus. When the user's place vanishes, the nearest existing parent takes over and a sentence says so.
- **FR-020** The versions in development and the latest release can be reached directly, with today's words for several, tied and undeterminable ones.
- **FR-021** When a version the page read as `In Development` reads `Released`, one sentence says so, once. Nothing else confirms a release.

### Documents

- **FR-022** A document opens from exactly the addresses that open it today. Kind, full project-relative path and status are always available, the status always in visible words. The kind takes no line of its own: it stands in the status line where there is room, else as tooltip and accessible description of the path (adapted on 2026-12-30). The browser's back, forward and reload work as today.
- **FR-023** Several documents can be open. One is the replaceable one, visibly so, and can be kept with one action. A document is open at most once, and choosing it again brings it forward. At least two are visible side by side. There is no limit on their number. The titles of the documents of one side stand in the one title bar, and the title in front is always readable.
- **FR-024** Preview, Source, editing, find, autosave, Save now and Check disk work under today's rules, with today's status words.
- **FR-025** Conflict, comparison, a file that is gone, recreation, read-only reasons, released versions and held text offer today's choices with today's words. A document that cannot be saved stays open and says why.
- **FR-026** Links, images and Copy file content behave as today.
- **FR-027** The Project README can be opened while it exists under today's check, and no control for it is shown otherwise.

### Terminals

- **FR-028** A terminal starts only on the user's action. When none can be opened, the reason is said in words.
- **FR-029** Several terminals can be open and visible together, also beside a document. No terminal is resized below today's limits of the terminal protocol.
- **FR-030** Each terminal shows its command, target and name, and can be renamed under today's rules.
- **FR-031** Each terminal shows today's activity states with word and color, in view or not. "Done" ends by today's rules, where bringing a terminal into view counts as unwrapping it.
- **FR-032** A terminal can be put out of view and brought back. While out of view its name, state and last three rows are available. The rows are read for this display only, as today.
- **FR-033** Closing, its question, an ended terminal, a failed end and dropped output behave and are said as today.
- **FR-034** Images can be dropped on a terminal under today's rules, with today's cue and notice, never resizing the terminal.
- **FR-035** Every key typed in a terminal reaches its program, except Control+Shift+Escape, which leaves it. Serious Mode takes no other key there.

### Commands

- **FR-036** All twelve methodology commands can be started, at the same targets and under the same availability as today. Where an action is not offered, today's reason is said.
- **FR-037** Story and Superstory actions show recorded states, suggestion, needed direction, reasons and notes from the one existing guidance.
- **FR-038** The composer offers everything of P-38 with the same preselection rules: nothing is suggested or chosen that is not today. Enter never sends. Only Send dispatches.
- **FR-039** One composer is open at a time. Cancel and Escape send nothing. A refusal keeps it and says why, an unknown outcome is said and never resent. After a confirmed start the terminal is there at once and has the focus, in the page that sent it only. Studio never says that a command succeeded.

### Tools, project and page

- **FR-040** Agent sessions: P-40 under today's rules.
- **FR-041** Knowledge Search: P-41 under today's limits. A chosen folder or document is shown in the navigation; one outside both areas opens or is explained as today.
- **FR-042** Working Tree Review: P-42 under today's rules, including the question that names every file. Git runs only for today's reasons, where "Ongoing's root is in view" becomes "the place that shows the number of changes is in view". Nothing polls.
- **FR-043** Project launcher: P-43 under today's rules.
- **FR-044** Stop Studio: P-44 under today's rules, including the initial focus and the changed counts.
- **FR-045** Light, Dark and Auto apply to both presentations as one choice, under today's rules for remembering and following it.
- **FR-046** Project name and path, connection, observation status, activity, a lost or stopped connection and a state that may be out of date are said in words. The last known state stays visible and is marked. A page without the capability says what it cannot do.

### Keyboard, assistive technology and size

- **FR-047** Everything can be done by keyboard, in a sensible order, with a visible focus that is never hidden behind another part. Closing a part returns the focus to what opened it. Escape answers the innermost question first and closes at most one thing.
- **FR-048** Every part that can be moved or resized by dragging can also be changed by keyboard and by single presses.
- **FR-049** Every control has an accessible name, every state is said in words and never by color alone, and announcements are those of today: status changes politely and once.
- **FR-050** Text reaches a contrast of at least 4.5 to 1, and state marks, focus outlines and control borders at least 3 to 1, in both themes. With reduced motion nothing moves.
- **FR-051** At 800 by 600 CSS pixels, and at 200 % zoom of a 1280 by 800 window, every capability is reachable without horizontal scrolling of the page. Parts may then be shown one at a time.

### The arrangement of the approved design

- **FR-054** One Knowledge window stands at the left from the top line to the lower edge. It holds one tree: Ongoing first, unfolded when the page first shows it, with its versions; Fundamental below it; then the Project README. Both areas can be reached at any scroll position. Search, uncommitted changes and Agent sessions take the window's place while they are open.
- **FR-055** Everything recorded about progress is read in the tree: a version's status with its open Release Blockers and Issues, a Story's six stages with the words for where it stands, slices, Superstories with their parts. There is no other page that gathers it.
- **FR-056** Every action stands on the row of the thing it concerns: New Version on Ongoing; New Story, Report a defect, Release and Rename Version on a version; New Story in it, the change and the refresh on a Superstory; the six stage commands on the stages of a Story. A row shows at most one action with a word or sign of its own, the others behind one control. The suggested one is marked. A withheld one stays, and its reason can be read by pointer and keyboard. There is no separate place for actions.
- **FR-057** An unfolded Story shows its six stages as rows, each with its recorded state, its document and its command. A stage without a document keeps its row and says so to assistive technology. A file that is no stage's document has a row of its own. No file is hidden or made up.
- **FR-058** Documents, a difference and the composer stand above, terminals below, the minimized terminals and the control that opens one beside them. Opening the composer or a document does not change the size of a terminal. Windows are tiled: a border between two of them is moved for both.

### Remembering the mode

- **FR-059** The choice is kept in one small file for the current user, beside the theme's file and outside every project. It holds the mode and nothing else. It is written only when the user switches. A file that is missing, unreadable or not recognized as Studio's own means the world; it is never repaired, overwritten or removed, and Studio starts and serves as usual. No link is followed. When the choice cannot be saved, the switch works all the same, the running Studio keeps it for its pages, and one sentence says that it was not remembered.
- **FR-060** With several Studios of one user the last choice counts. The others use it for each page they open or reload; pages that are open there stay as they are.

### Product

- **FR-052** The public Documentation describes both presentations, and the changelog names the change.
- **FR-053** A maintained check compares the two presentations against the parity inventory, so that a capability present in only one is noticed.

## 11. Business Rules

- **BR-1** Parity is judged by what a user can do and learn, not by the number of clicks or by similar controls.
- **BR-2** Serious Mode is a presentation. It enforces no methodology rule and approves, closes and releases nothing.
- **BR-3** The world's information is never reduced to match Serious Mode.
- **BR-4** Where today's behavior is an accepted Known Behavior of the world's drawing (Q-021, Q-022, Q-041), Serious Mode does not reproduce it. Accepted behavior of shared functions (Q-009, Q-032) applies to both.
- **BR-5** The mode is a presentation choice. It is not part of a document's address and no link carries it.

## 12. Non-Functional Requirements

- **NFR-1 Security and boundaries.** Same server rights, content security policy, capability checks and protected names. No new HTTP route, network access, outside asset or font.
- **NFR-2 Constitution.** Outside the project Studio creates and changes for the mode only the file of FR-059, in the per-user data folder that already holds the theme and the launcher records, under the exception that the Product Owner approves for it. The theme's file keeps holding the theme only. Nothing is stored in the browser.
- **NFR-3 Performance.** Serious Mode does not draw or animate the world. Terminal echo and flow stay within today's tested bounds. At rest it schedules nothing beyond today's timers.
- **NFR-4 Scale.** Navigation stays usable with 1,000 entries in one folder and with the observation's 20,000 entries.
- **NFR-5 Data.** No new data is collected or stored. Project classifications: none are defined, none apply.
- **NFR-6 Platforms.** macOS, and Linux as Beta, as today. No new browser support is claimed.
- **NFR-7 Language.** English.

**Product obligations.** **PM-1** applies: pages, user-visible statements and declared sources change. Impact check at Specify (2026-12-30): `tools/presentation impact` reports no drift, as nothing has changed yet. Pages affected by content: `studio`, `studio/visual-world`, `studio/knowledge`, `studio/terminals`, `reference/glossary`, `reference/troubleshooting`, `reference/platforms`; to be checked because they declare the same Fundamental sources: `getting-started/installation`, `concepts/governing-documents`, `concepts/roles`, `story-lifecycle`, `guides/ai-agents`, `guides/parallel-work`, `guides/updating`, `reference/cli`, `reference/skills`, `reference/agent-integrations`, `reference/project-structure`, `reference/records`. `studio` says today that Studio shows no file tree, does not split terminals and has no appearance setting but the theme. **Availability:** the existing definition is applied to newly implemented functionality, which makes Serious Mode **Available**. No term, definition or restriction is changed. The Product Owner is told about it before Reconcile. The pages keep the distinction between the reconciled development state and a released product. **PM-2** is not triggered: this Story produces no presentation release. **PM-3** applies at Reconcile.

## 13. Points Where the Author Disagrees or Warns

1. **"Only the layout and the look change" is true for the user, not for the code.** Recognition of Stories, state words, reasons and the end of a sent command live in the world's code today and must be moved to a shared place first, without changing the world. That is a real part of the work and its main risk.
2. **Looking like an editor raises editor expectations.** A developer who sees a file tree and titles expects to open any file, press Cmd+P and edit code. Studio will do none of it (D-4). The approved design answers this by putting recorded Story state and running agents first, which no editor shows.
3. **The palette is warm.** Cream and plum across a full screen may still look playful, above all in the light theme. The Product Owner has seen it and approved it (D-8, D-11). Whether it convinces developers who disliked the world is not known.
4. **One reaction is thin evidence for two permanent interfaces.** Showing the result to the same colleague and two or three other experienced developers costs little.
5. **What waits in a folded version is not seen from outside.** A Story awaiting approval in a folded version shows only when the version is unfolded. The Product Owner approved the look without a mark for it; it is a candidate for a later Story, with the other weak points of the [Sandbox notes](./02b-sandbox-notes.md#weak-points-now-visible).

## 14. Open Questions

**All are decided for this Story,** OQ-2 and OQ-11 by the Product Owner and the others by the orchestrating agent under the delegation of 2026-12-30. The questions and their consequences stay here for the decisions that remain the Product Owner's later.

### OQ-1 Which mode does a new user see first?

**Decided:** (a), the world, when nothing is remembered. (b) and (c) remain future decisions of the Product Owner.

- **Example.** The colleague runs `rdd studio` for the first time. Today he sees the planet and closes the page. A switch in a corner does not help someone who has already left.
- **Options.** (a) the world, as today; (b) Serious Mode; (c) a question on the first start with a small picture of each.
- **Consequences.** (a) does not solve the original problem. (b) hides from everyone what makes Studio recognizable, on the evidence of one reaction. (c) costs one press, once, and needs a remembered choice (OQ-2).
- **The author's view:** once the choice is remembered, (c) becomes possible. It stays the honest answer to the original problem.

### OQ-2 Is the choice remembered, and where?

**Decided** by the Product Owner on 2026-12-30: it is remembered (D-13). As option (b), a second file: with (c) an older Studio would no longer recognize the theme's file and lose the theme. He approved the constitutional wording on 2026-12-31.

- **Example.** A developer chooses Serious Mode, stops Studio in the evening and starts it the next morning.
- **Fact.** Studio gets another port at each start, and browser storage belongs to one port, so storage of the page cannot remember it. `AGENTS.md` section 6 lets the per-user file hold only the theme.

| Option | Next morning | Cost |
|---|---|---|
| (a) Memory of the running Studio | The world again | None; no constitutional change |
| (b) A second small per-user file beside `theme.json` | Serious Mode, in every project | **Constitutional change by the Product Owner** |
| (c) The mode inside `theme.json` | Serious Mode | Constitutional change; an older Studio then no longer recognizes the file and loses the theme |
| (d) A lasting browser cookie | Serious Mode in that browser only | No constitutional change, but reverses the rule that the page stores only its key, and any program on a local port that the browser contacts receives it |
| (e) A start option of `rdd studio` | Whatever is typed; a launcher cannot pass it | New CLI surface |


### OQ-3 What are the public names?

**Decided:** World and Workbench, kept in one place in the code.

- **Example.** A menu that reads "Funny / Serious" tells every user that the present Studio is a joke, on the page and in the Documentation.
- **Options.** Serious and Funny; Classic and Professional (implies that the other is not); **World and Workbench**, which name what one sees and judge neither.
- **Provisional and recommended:** World and Workbench.

### OQ-4 Must every future feature ship in both modes?

**Decided:** no obligation is written now. It is an open proposal to the Product Owner ([hub](./002-serious-mode.md#open-proposals-to-the-product-owner)).

- **Example.** Story v3.2/001 adds a bar to the terminal header. Without a rule it exists only in clouds.
- **Consequences.** With a rule every user-facing Story designs, tests and documents two surfaces. Shared rules and window bodies keep the second one smaller, but it is a permanent cost. Without a rule Serious Mode falls behind and D-1 breaks quietly.
- **Provisional and recommended:** every feature is usable in both when it ships; decoration is never owed to the other mode. To be binding it needs a Product Methodology obligation, which only the Product Owner approves. If the cost proves too high, the honest alternative is to freeze one mode, not to let it decay.

### OQ-5 One Story or a Superstory?

**Decided:** one ordinary Story. The Product Owner wants to receive and close it as a whole (D-12).

- **Example.** Done as one Story, nothing can be accepted until 48 capabilities exist.
- **Recommended:** a Superstory after the Sandbox decision:

| Part | Content | Depends on |
|---|---|---|
| 1 | Shared base, switch, navigation, recorded states, documents, terminals. **First useful part:** the two windows of D-2 in a working whole | — |
| 2 | Commands, Story and Superstory actions, composer, Agent sessions | 1 |
| 3 | Search, Working Tree Review, launcher, small windows, full parity check, Documentation | 2 |
| 4 | Remembering the mode and the question on the first start | 1, OQ-1, OQ-2 |

- **Consequence.** Parts 1 and 2 leave an incomplete mode in the code. It must not be offered in a published version before part 3, or must be marked as a preview: the Product Owner's choice.
- **Provisional:** one ordinary Story, as instructed.

### OQ-6 Is this the right list of dropped things?

**Decided:** the list as it stands.

- **Example.** A building's height tells roughly how many documents a folder holds, and nothing says it in words today. The author counted it as information and kept it as a number (P-11). The season was counted as decoration and dropped.
- **Provisional and recommended:** [section 8](#8-what-is-dropped) as it stands.

### OQ-7 May fixed words differ in Serious Mode?

**Decided:** yes, in Serious Mode only: "Light", "Dark", "Auto", and "Documents open from Knowledge: choose a document."

- **Example.** The theme buttons read "Lights up", "Go dark" and "Follow the sun", fixed by the Product Owner on 2026-12-23. An empty document area says "Documents open from the world".
- **Provisional and recommended:** in Serious Mode only, plain words: "Light", "Dark", "Auto"; "Choose a document". The world keeps its words.

### OQ-8 May Serious Mode show terminal messages that the world hides?

**Decided on 2027-01-01 by the Product Owner:** yes. Asked whether to close the Story with these messages staying in the Workbench, and told that they depart from his decision of 2026-12-18 for the page, he answered: «Да, закрывай». The world stays without them.

**Decided before, on 2026-12-30, under the delegation:** no; the messages removed on 2026-12-18 stay removed in both modes. The implementation had departed from this; [Reconcile](./04-reconcile.md#deviations) found it (D-3).

- **Example.** With 16 terminals open, pressing "Open terminal" does nothing visible. The sentence exists, but on 2026-12-18 the Product Owner removed the strip that showed it.
- **Provisional:** the decision of 2026-12-18 holds in both modes. **Recommended:** show it in Serious Mode, where a quiet place for messages covers nothing. This changes an earlier decision, so it was not assumed.

### OQ-9 Keyboard shortcuts?

**Decided:** none are added.

- **Example.** An experienced developer presses Cmd+P for search and Ctrl+` for the terminal. The browser takes the first one for printing unless Studio intercepts it.
- **Provisional:** none added: strictly, a shortcut is new, and D-1 excludes new capability. **Recommended:** decide after the Sandbox on two or three that never act inside a terminal.

### OQ-10 How much may stand side by side?

**Decided:** as recommended: two documents side by side and as many terminals as fit.

- **Example.** In the world a user can place any number of windows freely. Fixed areas cannot match that literally.
- **Provisional and recommended:** two documents side by side and as many terminals as fit; the rest one press away. Free floating windows are not rebuilt.

### OQ-11 Exact window colors or more neutral ones?

**Decided:** by the Product Owner: Studio's own palette (D-8).

- **Example.** `#fffaf5` and `#fdf1e8` in light, `#25223a` and `#2d2a45` in dark: cream and plum across a full screen.
- **Provisional:** the exact colors (D-2). **Recommended:** judge both in the Sandbox.

### OQ-12 Is the switch a separate Story?

**Decided:** no separate Story. The control, keeping work across a switch and, since D-13, remembering the choice all belong to this one. The control stands at the right of the top line in Serious Mode.

- **Answer proposed:** no for the control and for keeping work across a switch: without them Serious Mode can be neither used nor tested, and they shape the shared base. Yes for the question on the first start (OQ-1).

## 15. Acceptance Criteria

Unless stated otherwise, each holds in Serious Mode, in light and dark.

- **AC-001** (FR-001, FR-053) Every row P-01 to P-48 can be carried out in both presentations, and the maintained check fails when one row's control is removed from either.
- **AC-002** (FR-002) No rule, protocol message, limit or guidance exists twice; a guard fails on a planted copy.
- **AC-003** (FR-003) The switch works by pointer and by keyboard in both directions, connected and disconnected, and has a name in words.
- **AC-004** (FR-004) With unsaved text, an open conflict, two documents, a terminal that keeps printing, an unsent command with chosen agent, model and text, a search and an open question, a switch there and back leaves each of them unchanged, and undo still undoes the last edit.
- **AC-005** (FR-005) During that switch the page sends no save, dispatch, create, close, discard or stop message, the terminal's process identifier is the same, and a green terminal without focus stays green.
- **AC-006** (FR-006) After a switch from a Story's folder with a document in front and a chosen terminal, the other presentation shows that folder, document and terminal; switching back restores the first arrangement.
- **AC-007** (FR-007) The world's existing layout, contrast and interaction checks pass unchanged except for the added control. At 1440 and 1280 px every measured element of the world has the same box as before, with a name of 12 and a path of 48 characters and each connection and observation state of ordinary length.
- **AC-008** (FR-008, FR-060) After a switch, a reload, a new start of the same project and a start of another project of the same user open in the chosen mode, and nothing of the other mode is drawn first. A second page that is already open, in this Studio or another, does not change. Without a file Studio opens in the world. No browser storage entry changes.
- **AC-009** (FR-009) At 1280 by 800 navigation, a readable document, a terminal of at least 80 columns and the project's state are visible together without overlap.
- **AC-010** (FR-010, FR-011) Title bar, controls, frame, body, terminal head, keys, state word, screen and ring are drawn by the components that the world's windows use, and their computed styles are equal in both themes; every other color is a shared token or one of the listed mixes; Preview renders as approved; no foreign name or asset is present. The look was accepted by the Product Owner in the Sandbox; he tries the result himself before Reconcile.
- **AC-011** (FR-012) No scene drawing is in the page and none of the listed words is in its interface text or accessible names, in every state.
- **AC-012** (FR-013) For a project with every entry type, the set, names, kinds and state words equal those of the world's list; the order is the approved case's; inert entries open nothing; an empty `.gitkeep` is absent.
- **AC-013** (FR-014, FR-015) Each kind of P-02 to P-04 is shown as that kind, with the Superstory facts of P-03 and the same count as in the world.
- **AC-014** (FR-016) A version's status and date, six stages, slices, Issues and Release Blockers equal the project's records.
- **AC-015** (FR-017) For each of: missing, unreadable, invalid and ambiguous record, unsupported methodology version, failed reading, unread or unreadable folder, stale state, the user sees that it is not known and why, and nowhere a zero, an empty state or a completed mark.
- **AC-016** (FR-018) The document count of a folder is right, and says "at least" when part was not read.
- **AC-017** (FR-019) Creating, renaming and deleting entries on disk changes the view without a reload; scroll position and focus stay; deleting the current folder leads to its nearest parent with a sentence.
- **AC-018** (FR-020) One and several versions in development, a latest release, a tie and an undeterminable one are each reachable or explained.
- **AC-019** (FR-021) Recording a release shows the sentence once; a reload does not repeat it; an unreadable status shows none.
- **AC-020** (FR-022) A document opens from navigation, link, search, back, forward and reload, and from no other address; the status is visible in words, kind and full path are available.
- **AC-021** (FR-023) Opening a second document replaces the replaceable one; a kept one stays; choosing an open one brings it forward; two are visible side by side.
- **AC-022** (FR-024) Edit, autosave, Save now, find, view change and every status work, and the existing document rules' tests pass unchanged.
- **AC-023** (FR-025) A conflict, a deleted file, a read-only file and a version released during an edit each offer exactly today's choices, and nothing typed is lost without the user's choice.
- **AC-024** (FR-026) Each link outcome, an image, a refused image and Copy behave as in the world.
- **AC-025** (FR-027) The README control is present only while the file can be opened.
- **AC-026** (FR-028) A terminal starts on a press only; each reason for unavailability is said.
- **AC-027** (FR-029) Three terminals can be open, and at least two are visible beside a document at 1440 by 900; each keeps its own size and screen.
- **AC-028** (FR-030) A rename is accepted and refused by today's rules and seen in another page.
- **AC-029** (FR-031) Working, Your turn, Done, Done with error, ended, ending and reconnecting show their word in view and out of view; Done ends by a press, by bringing into view and by focus as today.
- **AC-030** (FR-032) A terminal out of view keeps running and shows its last three rows; brought back, its screen is complete.
- **AC-031** (FR-033) A busy terminal asks before closing, an idle one does not, and a cancelled question changes nothing.
- **AC-032** (FR-034) An accepted image reaches the program and a refused one is explained, with the terminal's size unchanged.
- **AC-033** (FR-035) Every key, Tab, Escape and the arrows included, reaches the program; Control+Shift+Escape leaves the terminal.
- **AC-034** (FR-036, FR-037) Each of the twelve commands can be started at its target, and each refused situation shows the same reason as in the world.
- **AC-035** (FR-038) Every choice of the composer works, the exact command equals the one the world shows for the same input, and Enter sends nothing.
- **AC-036** (FR-039) Cancel, a refusal, a lost connection, a new session and a running conversation each end as specified, and the terminal has the focus without a movement to wait for.
- **AC-037** (FR-040) Sessions are listed, an ended one can be renamed, a running one cannot.
- **AC-038** (FR-041) A name search, a search inside documents, a partial result and a result that is gone behave as today, and a chosen result is shown in the navigation.
- **AC-039** (FR-042) The number of changes, every other state and the differences are shown; Discard Changes acts only after its question and refuses when something changed; Git is run only for the named reasons.
- **AC-040** (FR-043, FR-044, FR-045) Launcher, Stop Studio and theme offer every state, question and choice of today.
- **AC-041** (FR-046) Connecting, connected, disconnected, gave up, stopped, scanning, not current, unavailable and no capability are each said in words, with the last known state marked.
- **AC-042** (FR-047, FR-048) A journey through navigation, document, terminal, composer, review and dialogs is completed by keyboard alone, with visible focus and focus return, and every resizable part is changed by keyboard and by single presses.
- **AC-043** (FR-049, FR-050) Every control has a name, states have words, contrast values are met in both themes, and with reduced motion nothing moves.
- **AC-044** (FR-051) At 800 by 600 and at 200 % zoom every row of the inventory can be reached.
- **AC-045** (FR-052) The affected pages are updated and verified, the Documentation validator passes and the changelog has its entry.
- **AC-046** (FR-054) On the first drawing Ongoing stands first and unfolded with its versions, and Fundamental below it; both names are in view at every scroll position of a project of 1,000 entries, and pressing one that is held at an edge brings its place into view. Search, changes and sessions replace the tree in the same window and give it back as it was.
- **AC-047** (FR-055) Every fact of P-05 to P-08 and P-03 is found in the tree of a project that has them, and no other page gathers them.
- **AC-048** (FR-056) Each of the twelve commands is started from its row by pointer and by keyboard; no row draws more than one action and one further control; a withheld command stays and tells its reason to a pointer and to a focus.
- **AC-049** (FR-057) For Stories with all, some and none of the six documents, with a malformed stage and with further files and folders, the six stage rows and one row for every other entry are there, and the set of files equals the folder's.
- **AC-050** (FR-058) With a running terminal, opening and closing the composer, a second document and a difference sends no new terminal size; moving a shared border changes both neighbors and leaves no gap or overlap.
- **AC-051** (FR-059) The file holds exactly the mode, is private to the user and appears only after a switch: a start, a page, a reload and a change of theme write nothing. For each of: a file with other content, a larger one, a link, a folder or a pipe in its place, a folder that is a link or cannot be written, Studio opens in the world, leaves it as it was, and a switch works for the running Studio and says that it was not remembered. The theme's file is not touched.

## 16. Edge Cases

- **Switch while a command is being sent, or just after it started.** The answer is not lost; the started terminal appears in the new presentation.
- **Switch while an image is transferred or a session renamed.** The operation goes on and its result is shown.
- **Switch with a modal question open** (Stop Studio, discard, close). The question is still open and still unanswered.
- **Switch while disconnected or after Studio stopped.** It works; unsaved text stays copyable. The choice then holds for this page only and the sentence of FR-059 says so.
- **Another Studio chooses at the same moment:** the last writer counts, and neither changes a file that is not Studio's.
- **An older Studio** knows nothing of the file, opens as it always does and leaves it alone.
- **Two pages in different modes** show the same terminals; input, naming and closing follow today's rules for several pages.
- **A Superstory table out of date:** the two minutes before this is said may start again after a switch, as after a reload.
- **Only Fundamental or only Ongoing exists, or neither:** the missing area says why, never "empty".
- **Very long names, deep paths, control characters in names:** cut or replaced as today, complete name available.
- **A project without a record contract:** the structure is complete, states are not known, no release action.
- **16 terminals and many documents open:** all stay reachable by name.

## 17. Dependencies

- **Story [v3.2/001](../001-agent-context-usage-indicator/001-agent-context-usage-indicator.md)** (suspended, 3 of 7 slices). The three finished slices are in the code, and the reporting they add is switched off in the shipped command: it runs only when a test asks for it (`server/run.ts`, the Product Owner's decision of 2026-12-21). **No bar is shown today, in either presentation,** so parity does not need one now. Its slice 4 adds the bar to the terminal's header.
  - This Story gives both presentations one shared header, so that slice 4 adds the bar once. The header keeps room for it.
  - This Story adds no bar and changes none of 001's records.
  - Both change the same page modules and are never implemented at the same time in one working copy. 001 is suspended, so nothing competes now.
- **Fundamental** to be reconciled: [product/studio.md](../../../../fundamental/product/studio.md) and [product/visual-world.md](../../../../fundamental/product/visual-world.md) describe one presentation and state "There is no Knowledge window", "there is no file tree" and "no split panes"; `product/studio.md` also says what Studio keeps outside the project. These describe today's Studio; no conflict with a product rule was found.
- **Accepted behavior** that applies: Q-009 (what a reattached terminal does not restore), Q-032 (Preview's fixed text size). **Open and related:** Q-091 (two pages and one terminal), Q-092 (accessibility gaps of the world; Serious Mode neither closes nor inherits them).
- **Constitution.** Remembering the mode (D-13, FR-008, FR-059) needs a further exception in `AGENTS.md` section 6, beside the one for the theme. Its exact wording was approved by the Product Owner on 2026-12-31 («Да, на оба»). **Until then FR-059 was not implemented,** and nothing else depends on it.

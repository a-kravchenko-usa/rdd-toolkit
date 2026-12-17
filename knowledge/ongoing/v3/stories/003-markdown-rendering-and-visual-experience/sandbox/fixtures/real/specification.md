# 011-version-release-and-archive — Specification

Revision 6, 2026-12-14, **approved by the Product Owner** ("Approve both"): FR-030 to FR-033, what Sandbox iteration 2 accepted (section 13). Before it, **approved by the Product Owner:** revision 4 (2026-12-13 for its visual amendments, 2026-12-14 for its Part B production requirements), with the safeguards the Product Owner directed on 2026-12-14 written into this revision (section 13). The `AGENTS.md` §6 amendment that Working Tree Review needs was approved and applied on 2026-12-14 (BR-4). Revisions 2 and 3 were approved by the Product Owner on 2026-12-13. Roadmap Story 018 ("Version Release & Archive"), expanded by the Product Owner on 2026-12-13.

## 1. Overview

This Story makes a version's lifecycle visible in Studio's world, gives the world one coherent visual language, and brings change review and knowledge search into Studio.

| Part | Contents | Outcome |
|---|---|---|
| **A. Version lifecycle and visual language** | the world's redrawn objects, the version's status on its hub document, the release action, a truthful release animation, version shortcuts, a read-only archive, the way back on the screen's edge | production Studio |
| **B. Working tree and search** | Working Tree Review (fruit tree and review window), Knowledge Search (kite and square-sail search window) | explored in the Sandbox (done), then production Studio, authorized by the Product Owner on 2026-12-13 (BR-7) |

The consolidated Sandbox scene showed both parts together; Two cities is the authoritative visual reference.

## 2. Problem Statement

- Studio knows whether a version is `In Development` or `Released`, but nothing in the world shows it where the user looks for it.
- A release can be started only by typing `/rdd-release-version`, and nothing in the world shows that it happened.
- Reaching the current version or the latest release takes several navigation steps.
- Released history can be edited in Studio like current work.
- To see what changed in the project, or to find a document, the user leaves Studio.
- Many objects express their meaning through elaborate, inconsistent geometry, which breaks the world's visual rhythm.

## 3. Goals

1. A version's lifecycle state is readable from its hub document and in words.
2. The user can start the recording of a release from the world and sees it celebrated only when the project's records confirm it.
3. The versions that matter every day are one action away.
4. Released history is visibly finished and protected from accidental editing in Studio.
5. The user can review the project's uncommitted changes and search its knowledge without leaving Studio.
6. Every object belongs to one stylized world: folders are buildings, files are flat documents, and symbolism stays subordinate to the whole.

## 4. Scope & Out of Scope

### In scope

- Part A in production Studio: FR-001 to FR-020, FR-027, FR-028 and FR-030 to FR-033. Not in it: remembering document windows between sessions, tabs, arranging or tiling windows.
- Part B in production Studio: FR-022 to FR-025 and FR-029, authorized under BR-7. The Sandbox work (FR-021, FR-026) is done.

### Out of scope

- Releasing, deploying, publishing or verifying a product. `/rdd-release-version` records a release that the human team has already performed.
- Commit, push, pull, fetch, branches, merge, rebase, stash, tags, history, remotes, Git configuration and every other Git operation not named in FR-029, in any part.
- Search outside `knowledge/`, and any search index.
- Watching or polling Git.
- A separate archive list window.
- Changes to the methodology, the record contracts or existing architectural contracts without explicit Product Owner authorization. The one constitutional change this Story needs (BR-4) was approved by the Product Owner and applied on 2026-12-14.
- Story v2/006 and the freeze of methodology `2.2.0`, which remain separate work.
- Studio executing or enforcing any part of the methodology.
- Unrelated fixes. All open Issues and Release Blockers stay as they are.

## 5. User Stories

- As a Product Owner, I want to see which versions are being built and which are history.
- As a Product Owner, I want to record a release from Studio and see the world confirm it.
- As a developer, I want to jump to the current version or the latest release from anywhere.
- As a developer, I want to browse released history without changing it by accident.
- As a developer, I want to see what changed in my project, look at each difference, and throw changes away when I choose to.
- As a developer, I want to find a document or folder in the knowledge by its name or its words, and be taken to it.

## 6. Functional Requirements

### Part A — Version lifecycle and visual language

**Appearance**

- **FR-001** Every version folder is drawn as the **version headquarters**, whatever its status. A version's recorded status is shown by its **hub document, drawn as a stamped permit**: in development or released. The version folder says its status in words.
- **FR-002** A version whose status is not known (missing, unreadable, invalid, ambiguous, unsupported or not yet read) has a hub permit marked **not recorded**, never in development or released, and its state is said in words.
- **FR-003** Which folders and files are recognized, and what each means, are unchanged; which folders count as versions does not change. The drawings change only as FR-001 and FR-027 say.

**Release action**

- **FR-004** Each version recorded `In Development` offers a Release action: a button saying "release" on the right edge of its hub document, also named in the level's list of entries. It opens the existing command composer for `/rdd-release-version`, with the version's name already in the editable text, and dispatches through the same path as the other commands. Story dispositions and other questions are answered by the user in the terminal.
- **FR-005** Command availability follows the existing rule for commands. The action is absent, with the reason in words, for a version recorded `Released` or with an unknown status.
- **FR-006** The action and the composer say that the command **records a release already performed** and that Studio releases nothing.
- **FR-007** The composer states what the records say about the version (Stories not completed, open Release Blockers, open Issues), with "unknown" never shown as zero. These facts inform and never disable the action (OQ-1).

**Confirmed release**

- **FR-008** A release is confirmed only when the version's recorded status reads `Released`. Dispatch, terminal or agent ending, agent output and the appearance of a new version do not confirm it.
- **FR-009** When the page sees a version that it last knew as `In Development` become `Released`, it plays the release sequence in three stages: the version's rocket goes quiet on its pad; it launches, travels to the distant horizon, disappears with a small flash, and a satellite emerges; then the next version's rocket, if there is one, rises on the pad. The satellite that led to the previous latest release stays until the new one arrives.
- **FR-010** As part of the same change, the version's hub permit is stamped released.
- **FR-011** Each confirmation reaches the correct final appearance. A single confirmation plays the sequence once in a page, whether the release was started from Studio or elsewhere. Confirmations seen together need no separate sequences, and sequences never overlap. No sequence plays for a version that is already `Released` when the page first reads it, after a reload, or for any other change.

**Version shortcuts**

- **FR-012** Versions recorded `In Development` are reachable through **the rocket on its pad**, which stands on the ground of Ongoing's root level before the entrance sign and moves with that level. With several, every one is reachable through the approved list and none is preferred by its name or number. With none, there is no rocket.
- **FR-013** The latest released version is reachable through one persistent satellite in the sky. "Latest" is the version recorded `Released` with the latest readable release date; version names and numbers are never used to decide it.
  - Versions that share that date are all reachable.
  - If some released versions have no readable date, the satellite leads to the latest of the readable ones and says that "latest" may be incomplete.
  - If released versions exist and none has a readable date, the satellite says that the latest release cannot be determined, names no version and takes the planet to Ongoing's root.
  - With no released version, there is no satellite.
- **FR-014** Choosing a shortcut opens the folder of exactly the version it represents (the satellite: that released version; the rocket: that version in development), **in one flip** of the planet, without showing the levels between; from the other city the planet is first set on Ongoing's root at once. The satellite works from either city and any level; the rocket from where it stands. A shortcut never opens the version's hub document.
- **FR-015** The shortcuts are distinguishable from the hub documents: they look and stand differently, carry the version name and are named as navigation ("Go to v2"), not as documents. **A shortcut's drawn name, accessible name and destination always name the same version or versions, including during the release sequence:** while the sequence changes what a shortcut's drawing shows, that shortcut cannot be activated, and it becomes available again, with its new name, when its drawing shows the version it leads to. Every other way of navigating stays available meanwhile.
- **FR-016** Shortcuts are derived from the project's records each time, so they are the same after Studio restarts. Studio stores nothing for them.
- **FR-017** Each shortcut is usable by keyboard and has an accessible name.

**Archive**

- **FR-018** A released version remains fully browsable through its version folder: its Stories and documents, with the existing navigation.
- **FR-019** Every document beneath a version recorded `Released` opens read-only in Studio, with the reason in words. From the moment Studio reads that status it saves nothing there: no autosave, manual save or recreation. An open document with unsaved text keeps it, visible and copyable; the text is never saved into the released version without the user knowing, including later if the status changes again, and is discarded only by the user's explicit choice. Terminals, external editors and other programs are not restricted.
- **FR-020** Studio changes no file as part of showing, releasing or archiving a version.

**Visual language**

- **FR-027** The world's objects follow one visual language: folders are buildings and files are billboards or flat documents. The Sandbox's chosen designs replace the earlier drawings of the version folder, the version hub, the Story hub, the plan, the sandbox notes, the tasks file, the implementation log, the reconcile document, the Issues and Release Blockers registries, the `fixes` folder, a fix workspace folder and Fundamental's `show-runners` folder, and the earlier drawings are removed. Each object keeps its recorded state and its words; a folder's name stays readable on its building. The Release Blockers registry also shows how many blockers are open when that number is recorded exactly. The planet carries the approved surface texture, which moves with every turn, scroll and journey. Every other object is unchanged.
- **FR-028** The way back to the parent level hangs from the screen's left edge on two poles and slides out and in with the planet's turn, instead of standing on the planet. It works by pointer and keyboard as before.

- **FR-030** The ground of both cities reaches past the line the objects stand on far enough that every object's foot and depth lie on it, at every scroll position and during a flip. The planet's centre is placed so that the objects keep their room on screen.
- **FR-031** A Story's specification (`01-spec.md`) is drawn as a flat round target with an arrow, standing on the two sticks other documents stand on, named by its file name.
- **FR-032** A Story that has a Story Actions Board today offers an `actions` button on its hub document (on its first document when it has no hub) in place of the standing board. Choosing it unfolds the board out of the button; it folds back into it. The board's rows, rules, words and Run are unchanged. The button is usable by keyboard and its name says which Story and what is suggested.
- **FR-033** The document window is **pinned**: every chosen document opens in it, and it carries a pressed pin beside its close button. Unpinning takes its document into a window of its own in the middle of the screen, which keeps that document until closed and has no pin. The next chosen document opens in a new pinned window. A document is in at most one window: choosing one that has its own window brings that window forward. A link followed inside a detached window to another document opens it in the pinned window. Every window keeps all of today's document rules (saving, conflict, refusal, read-only, the release of its version, closing).

FR-032 replaces the standing Story Actions Board of Story `v2/010`; FR-033 replaces the single document window of Stories `v2/005` and `v2/007`.

### Part B — Working tree and search

**Consolidated scene (done)**

- **FR-021** One Sandbox case showed all the visual concepts together: the redrawn objects, the release sequence, the rocket on its pad, the latest-release satellite, the fruit tree, the search kite, the terminal clouds and the command interactions, with mock controls for every state. The Product Owner evaluated them as one composition, and Two cities now holds the approved composition.

**Working Tree Review**

- **FR-022** A fruit tree stands on the ground of Ongoing's root level, before the rocket, and shows the state of the project's working tree as Git reports it: no fruit when clean, one fruit per changed file up to eighteen and a basket for the rest, a separate appearance when the state is unknown, and words when the project is not in a Git repository or Git is not available. It is clearly different from the scenery trees, which carry no meaning. The state shown says when it was read.
- **FR-023** Choosing the tree opens the review window: the project's changed, added and deleted files, and the difference of the file the user selects. **Discard Changes** acts only after an explicit confirmation that names **every file it will affect** and what happens to each (restored to its last commit, or deleted), names the listed files it will keep and why, and says that Studio keeps no copy. It affects exactly the files the confirmation named, and never:
  - a file the window did not display, or a protected file;
  - a staged change: a file with any change staged in Git's index is kept whole, and nothing staged in the index ever changes;
  - a file whose content, status or Git attributes changed after the window's reading: the whole discard is then refused with nothing changed, and the list is read again;
  - a path that is not safely within the project: a path through or to a link, or any path Studio's containment refuses, is kept.
- **FR-029** Studio's use of Git is limited to Working Tree Review: reading the status and the differences of the paths within the project, and restoring or deleting exactly the listed files after a confirmed Discard Changes. Studio never commits, stages for a commit, pushes, pulls, fetches, creates or switches branches, merges, rebases, stashes, tags, rewrites history or changes Git configuration, and never runs Git except for these reads and that confirmed discard. Studio's Git runs execute no program other than Git itself: no program that the repository's, the user's or the system's Git configuration names (content filters, hooks, file-system monitors, external difference or text-conversion drivers) and no Git found inside the project. Every other part of Studio and of the CLI works identically without Git or a repository: Git being unavailable, the project not being a Git repository, or a Git operation failing never impairs any other Studio function.

**Knowledge Search**

- **FR-024** A persistent flying kite with a recognizable search symbol opens the search window by growing into it (the square sail) and folds back into the kite when closed. The planet does not turn into a list of results.
- **FR-025** Search covers the project's `knowledge/` folder only: folder names, document names and, when the user asks for it, the words inside Markdown documents. Results say what each one is (folder, document, or words in a document), its path, and the matched letters; words in a document show the line they were found in. Choosing a result takes the planet directly to it in one flip: into a folder that holds something, otherwise to the level where the entry stands with the entry in the middle and selected. A document outside both cities opens in the document window. Search never reads or shows a protected name, never passes through a link and never reaches outside `knowledge/`.

**Decisions**

- **FR-026** For each explored concept (and each Part A appearance), the Product Owner's decision is recorded in the Story's Sandbox notes: adopt, change, or do not build.

## 7. Business Rules

- **BR-1** Studio is a visual interface. It enforces no methodology step, and every command stays usable in a terminal.
- **BR-2** Every state drawn is what the project **recorded**, or what Git reported for the working tree, not something Studio verified.
- **BR-3** Version names and numbers never decide which version is current or latest.
- **BR-4** `AGENTS.md` §6 forbade the product to detect or use Git. The Product Owner approved, and on 2026-12-14 applied, an amendment of that invariant that permits exactly the use of FR-029 and nothing more, and requires that Git's absence or failure impair no other function. Working Tree Review stays within it.
- **BR-5** The release decision and the release belong to the human team.
- **BR-6** Unknown is never drawn as clean, zero, released or in development.
- **BR-7** After evaluating the Sandbox, the Product Owner may authorize production implementation of Working Tree Review, Knowledge Search or both within this Story; a separate Story is not required. It never happens automatically. **The Product Owner authorized both on 2026-12-13**; this revision states their requirements and acceptance criteria.

## 8. Non-Functional Requirements

- **NFR-1** With reduced motion, every movement, including the release sequence and the kite's growth, reaches its end state in one step, and ambient animations stand still.
- **NFR-2** No state is told by color or motion alone; each new object has words and, where it acts, keyboard operation.
- **NFR-3** New and redrawn drawings work in light and dark and in the four seasons.
- **NFR-4** Local only: no network request, database, account or new stored state. Git is run locally and never asked to contact a remote.
- **NFR-5** New animations never delay or block navigation, documents or terminals, and a failure to draw them affects nothing else. Reading the working tree or searching never blocks the world; each is bounded in time and size and says when it stopped early. Git missing, a project outside any repository, or any Git run that fails, is refused or times out affects only the tree and the review window.
- **NFR-6** The Sandbox stays isolated: mock data only, no real project, no Git, excluded from the package. Production code never imports it.
- **NFR-7** Studio's help and the package disclosures stay truthful about the new command, the read-only archive, the use of Git and the reading of Markdown contents for search.

## 9. Acceptance Criteria

| AC | Criterion | Requirements |
|---|---|---|
| AC-001 | In a project with one `In Development` and one `Released` version, both folders are the headquarters; the first hub permit reads in development and the second released, told apart in words, not by colour alone. | FR-001, NFR-2 |
| AC-002 | A version with a missing, invalid or unsupported status has a hub permit that reads not recorded, and the words say why. | FR-002, BR-6 |
| AC-003 | Recognition, meanings, states and words of every object are as before; only the drawings of FR-001 and FR-027 change. | FR-003 |
| AC-004 | The "release" button and the list entry of an `In Development` version open the composer with `/rdd-release-version` and the version name; only Send dispatches, in a terminal. | FR-004 |
| AC-005 | For a `Released` or unknown version there is no Release action and the reason is said; without the Skill the action is unavailable as other commands are. | FR-005 |
| AC-006 | The action and composer state that the release is only recorded, and nothing else is claimed. | FR-006, BR-5 |
| AC-007 | With unclosed Stories or open blockers the composer says so and Send stays available; an uncountable registry reads as unknown. | FR-007, BR-1 |
| AC-008 | Sending the command, and the agent ending without the status changing, leave the hub permit in development and play nothing. | FR-008 |
| AC-009 | Changing a shown version's recorded status to `Released` plays the three stages of FR-009, and the hub permit is stamped released. | FR-009, FR-010 |
| AC-010 | A single change made outside Studio plays it once; reload and first reading of an already released version play nothing; a brief unreadable state in between does not lose or repeat it. | FR-011 |
| AC-011 | With two versions in development both are reachable from the rocket on Ongoing's root, which names their count; with none there is no rocket. | FR-012 |
| AC-012 | The satellite leads to the version with the latest readable release date, including when a lower-numbered version was released later; ties and partly unreadable dates behave as FR-013 states; with no readable date it names no version, says why and leads to Ongoing's root; with no released version it is absent. | FR-013, BR-3 |
| AC-013 | From a deep level of either city the satellite, and from Ongoing's root the rocket, open the folder of exactly the version they show, in one flip, without showing the levels between or opening its hub document. | FR-014 |
| AC-014 | A shortcut never opens a document and its name says it navigates; the hub documents still open documents. During a release sequence no shortcut can be activated while its drawing shows another version than its destination. | FR-015 |
| AC-015 | After restarting Studio the same shortcuts appear, and no file or browser entry was written for them. | FR-016, FR-020, NFR-4 |
| AC-016 | The satellite, the rocket where it stands, the Release action, the way back, the tree and the kite work by keyboard with meaningful names. | FR-017, FR-022, FR-024, NFR-2 |
| AC-017 | All Stories and documents of a released version are reachable through its version folder. | FR-018 |
| AC-018 | A document of a released version opens read-only with a reason and cannot be saved through Studio; the same file can still be changed from a terminal. | FR-019 |
| AC-019 | Showing states, navigating, releasing through Studio, browsing the archive, reviewing changes without discarding and searching leave the project's files, and its Git repository, unchanged by Studio itself. | FR-020, FR-029 |
| AC-020 | The Sandbox case showed all listed elements together, every mock state could be reached, and the Product Owner evaluated the composition as a whole. | FR-021 |
| AC-021 | In a real project the tree shows clean, several volumes of change (with the basket beyond eighteen), unknown, and "not a Git repository" or "Git not available", says when it was read, and is not mistaken for scenery. | FR-022, BR-6 |
| AC-022 | The review window lists changed, added and deleted files with their differences (binary and very large files said, not shown). Discard Changes changes nothing until confirmed; its confirmation names every file it will restore or delete and every listed file it will keep, with the reason. After confirmation exactly the named files are restored or deleted, and nothing else changes: not a staged change or anything else staged in the index, an undisplayed or protected file, or a file outside the project. If any named file's content, status or attributes changed after the reading, the discard is refused, nothing changes, and the list is read again. | FR-023 |
| AC-023 | The kite grows into the square-sail search window over the unchanged world and folds back when closed, the focus returning to the kite. | FR-024 |
| AC-024 | Name and content searches return folders, documents and words in documents with kind, path and the matched letters; choosing one opens its place in one flip; a protected name, a link and anything outside `knowledge/` are never found or read. | FR-025 |
| AC-025 | The Sandbox notes hold a Product Owner decision for each concept. | FR-026, NFR-6 |
| AC-026 | With reduced motion all transitions are instant and ambient animations still; all new and redrawn drawings are legible in both themes and four seasons. | NFR-1, NFR-3 |
| AC-027 | A failing new drawing or animation, a failed Git reading or a failed search leaves navigation, documents and terminals working. | NFR-5 |
| AC-028 | Help and disclosures name the ninth command, the read-only archive, Studio's use of Git and its reading of Markdown contents for search truthfully. | NFR-7 |
| AC-029 | A release confirmed while a document of that version has unsaved text writes nothing into the released version; the text stays visible and copyable, is lost only by an explicit choice, and a document the release moved away is not recreated there. | FR-019 |
| AC-030 | Two versions confirmed together both reach a released hub permit, with no overlapping sequences and correct shortcuts. | FR-010, FR-011 |
| AC-031 | Each object named in FR-027 is drawn in its chosen design in every state it has, in both themes and four seasons, with its folder name readable and its words unchanged; the Release Blockers registry shows "2 OPEN BLOCKERS" for two recorded open, and no number when the count is not exact; the planet's texture moves with the planet. | FR-027, NFR-2, NFR-3 |
| AC-032 | Entering a folder slides the way back out of the left edge, returning slides it in; it is reachable by keyboard and named "Back to <level>". | FR-028, NFR-1, NFR-2 |
| AC-033 | Studio runs Git only for the reads and the confirmed discard of FR-029; no commit, branch, reference, configuration, stash or remote of the repository changes; Studio and the CLI behave the same in a project without Git. | FR-029, BR-4 |
| AC-034 | In a repository whose configuration names a content filter, a hook, a file-system monitor and external difference and text-conversion drivers, and with a `git` program placed inside the project, reading, showing a difference and discarding run none of them. A changed file reached through a link, or a link itself, is listed and never discarded. | FR-023, FR-029 |
| AC-035 | With Git missing, in a project outside any repository, and with a Git run that fails or times out (including a failed discard), navigation, documents, records, terminals, the release action and search work as before; only the tree and the review window say what happened. | FR-029, NFR-5, BR-4 |
| AC-036 | At any scroll position, in both cities, no building's foot or side hangs past the ground; nothing peeks over the ground's edge during a flip. | FR-030 |
| AC-037 | The specification is a round, flat target on two sticks and opens its document. | FR-031 |
| AC-038 | A Story's level holds no standing actions board; the `actions` button unfolds the same board out of itself and Run opens the same letter. | FR-032 |
| AC-039 | The button and the board work by keyboard; folding returns the focus to what opened it. | FR-032 |
| AC-040 | Unpinning keeps the document's text, mode, status and unsaved edits, and the next document opens in a pinned window. | FR-033 |
| AC-041 | No document is open in two windows; a link from a detached window opens in the pinned one. | FR-033 |
| AC-042 | Unsaved text in any window blocks closing the tab; closing a window saves first and stays open if it cannot; a release makes every window of that version read-only. | FR-033, FR-019 |
| AC-043 | Several open windows never cause Studio to drop the connection. | FR-033 |

## 10. Edge Cases

- **EC-1 No record contract** (including every project on the bundled methodology `2.1.0` today): hub permits read not recorded, and there is no Release action, rocket, satellite or release sequence; words say why. The tree and the kite still work.
- **EC-2** A release with no other active version creates a successor: the source's permit reads released, the successor appears and its rocket rises on the pad.
- **EC-3** An interrupted release that moved Stories but did not mark the source `Released`: still in development, nothing plays.
- **EC-4** A status that returns from `Released` to `In Development` is redrawn with no sequence.
- **EC-5** A release recorded while Studio was not running: released at start, no sequence.
- **EC-6** A release confirmed while one of that version's documents has unsaved text or a save under way: FR-019 applies. If the release moved the document away, Studio does not recreate it beneath the released version. Plan defines this transition explicitly, including the save already under way and how the window can be closed.
- **EC-7** A shortcut's target is renamed or removed, or cannot be entered (its contents are not known): the planet goes to Ongoing's root, the nearest existing place, and the user is told.
- **EC-8** A shortcut or a search result chosen while the planet moves, or when already there, causes no broken or repeated movement.
- **EC-9** Several versions confirmed together: all end in the correct state without separate overlapping sequences (FR-011).
- **EC-10** A narrow window or terminal clouds over the sky: the satellite and the kite stay reachable by keyboard; the rocket and the tree where they stand.
- **EC-11** Hundreds or thousands of changes: the fruit stays bounded, the window holds the list, and a list too long to read completely says so.
- **EC-12** Search with no result, very many, equal names in different folders, a result outside both cities, or a result that has since gone.
- **EC-13** Binary or very large files, a file Git cannot show, or a protected file among the changes: no difference is shown for the first three, with words; a protected file is neither listed nor counted.
- **EC-14** No Git installed, a project that is not in a Git repository, a repository Git refuses to read, a repository with no commit yet, or a Git that takes too long: the tree and the window say which, and nothing else in Studio changes.
- **EC-15** Files change between the review window's list and the confirmation of Discard Changes, or a change is staged or a file's Git attributes change in that time: the discard is refused, nothing changes, and the list is read again.
- **EC-16** A merge or a conflict in progress: the conflicted files are listed as such and Discard Changes is not offered while one is listed.
- **EC-17** Knowledge too large to search completely within the bounds, or Studio's view of `knowledge/` not current: the results say they are partial.
- **EC-18** Files with staged changes (including a file both staged and changed again, and a file marked as intended to be added): they are listed with a "staged" mark, kept whole by Discard Changes, and the confirmation names them as kept.
- **EC-19** A changed path that is a link, passes through a link, or is not a regular file; a file too large for Studio to verify; a file whose difference or restoration depends on a program that Git's configuration names (for example a large-file storage filter): each is listed with the reason, and never discarded. Changes inside submodules are not reviewed, and the window says so.
- **EC-20** A detached window's document is deleted or changed on disk: that window alone shows it, by today's rules.
- **EC-21** A reload restores the pinned window's document only; detached windows are not restored.
- **EC-22** A narrow window: a detached window takes the document window's place, offset so that both can be reached.
- **EC-23** Without terminals the `actions` button is offered as the board always was: each row says why its command cannot run, and nothing can be sent.

## 11. Dependencies

- Story v2/009 (version objects, record reading) and Story v2/010 (composer, dispatch, terminals, actions).
- The record contracts for version status (C2) and release date (C6). Core already reads both; the page is sent the status only, so the date must be added to what it receives.
- **The contract set `2.2.0` is not frozen.** Production Part A shows real states only for a project that declares it; development uses synthetic projects, as in Stories v2/009 and v2/010.
- **Prerequisite for the future real-project experiment:** Story v2/006 finished and methodology `2.2.0` frozen and adopted by that project. It is separate work and does not block this Story.
- The installed `/rdd-release-version` Skill and the existing command availability rule.
- The document workspace's existing read-only presentation and its contained reading of Knowledge documents.
- The shared visual foundation, used by the Sandbox through its one bridge.
- **For Working Tree Review:** the `AGENTS.md` §6 amendment (BR-4, applied 2026-12-14), and a Git executable on the user's machine (without one, the tree says so).
- **For Knowledge Search:** Studio's existing observation of `knowledge/` (names) and a new, read-only, contained reading of Markdown contents for search.

## 12. Open Questions

None for revision 3. Product Owner decisions of 2026-12-13:

| ID | Decision |
|---|---|
| OQ-1 | Release is offered for every `In Development` version, whatever its unfinished Stories, open Issues or Release Blockers. Recorded facts inform and never enforce (FR-004, FR-007). |
| OQ-2 | Documents of a released version are read-only in Studio; terminals and external editors are unrestricted. Plan addresses unsaved text at the transition (FR-019, EC-6). |
| OQ-3 | One sky satellite for the latest release, every released version browsable through its folder, no archive list window (FR-013, FR-018). |
| OQ-4 | Story v2/006 and the `2.2.0` freeze stay separate work (Section 11). |

None at the specification level for revision 5. The Part B production wording and the `AGENTS.md` §6 amendment were approved on 2026-12-14. How Studio's Git runs keep FR-029's "no other program" rule is a plan decision (plan PD-16, option A approved 2026-12-14). Revision 5 received the Product Owner's final approval on 2026-12-14.

## 13. Revision History

| Revision | Date | Change |
|---|---|---|
| 3 | 2026-12-13 | FR-014, AC-013 and EC-7: a shortcut arrives **inside** its version folder, never opening the hub document; the fallback to Ongoing's root is kept for a target that is gone or cannot be entered. Directed by the Product Owner in the review of plan revision 1; no other requirement changed. |
| 4 | 2026-12-13 | After the Sandbox, at the Product Owner's direction. **Visual amendments (approved):** no bureau or museum; the version's status on its hub permit (FR-001 to FR-003, FR-010, FR-018, OQ-3); the Release action as a button on the hub (FR-004); the three-stage release sequence (FR-009); the rocket on Ongoing's root ground and the one-flip arrival (FR-012 to FR-014); FR-027 (the redrawn objects, the planet's texture) and FR-028 (the way back on the edge); their ACs and ECs (AC-001 to AC-004, AC-008, AC-009, AC-011, AC-013, AC-017, AC-030 to AC-032; EC-1 to EC-3, EC-5, EC-10). **Shortcut consistency (directed):** a shortcut's drawn name, accessible name and destination name the same version at every moment (FR-014, FR-015, AC-014). **Part B in production (authorized; wording awaiting approval):** Part B becomes production work; FR-021 to FR-026 rewritten, FR-029 added; BR-2, BR-4, BR-7, NFR-1, NFR-4, NFR-5, NFR-6, NFR-7 amended; AC-016, AC-019 to AC-025, AC-027, AC-028 amended, AC-033 added; EC-1, EC-8, EC-10 to EC-13 amended, EC-14 to EC-17 added; goals, user stories, scope and dependencies updated. |
| 5 | 2026-12-14 | **The Product Owner's safeguards (directed, approved):** FR-023 (the confirmation names every affected and kept file; never an undisplayed, protected or staged file, the index, a changed file or an unsafe path), FR-029 (no program other than Git runs; Git's absence or failure impairs nothing else), BR-4 (the amendment approved and applied), NFR-5; AC-022 amended, AC-034 and AC-035 added; EC-15 amended, EC-18 and EC-19 added; dependencies and open questions updated. Revision 4 approved. |
| 6 | 2026-12-14 | **After Sandbox iteration 2 (approved):** FR-030 (every object wholly on the ground), FR-031 (the specification's flat round target), FR-032 (the `actions` button on a Story's hub, replacing the standing board), FR-033 (a pinned document window and detached windows); AC-036 to AC-043 and EC-20 to EC-23; scope updated. |
| 6, corrected | 2026-12-14 | At Reconcile, approved by the Product Owner: EC-23 said no `actions` button is offered without terminals. The standing board was always offered then, with each row saying why its command cannot run, and the button keeps that behavior. |

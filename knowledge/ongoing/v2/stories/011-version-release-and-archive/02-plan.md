# 011-version-release-and-archive — Technical Plan

Revision 5, 2026-12-14, **approved by the Product Owner on 2026-12-14, with PD-16 option A** (section 0.1, E-6). It applies the Product Owner's decisions on revision 4 (section 0.1): the `AGENTS.md` §6 amendment approved and applied, PD-14, PD-15 and PD-17 to PD-19 approved with Discard Changes' safeguards, the investigation of what Git can run (0.2), and R-19 settled without a Core change (0.3). It goes with [01-spec.md](./01-spec.md) **revision 5**, approved. Everything revision 4 decided and section 0.1 does not change stands; revisions 1 to 4 are summarized in section 0.8.

- **Input:** [01-spec.md](./01-spec.md) revision 5; the Sandbox outcome in [02b-sandbox-notes.md](./02b-sandbox-notes.md), with Two cities as the authoritative visual reference.
- **Sources read:**
  - for revision 3: the Sandbox cases `05-architecture-gallery` (`chosen.tsx`, every chosen drawing, `paper.tsx`, `rocket.tsx`, `rocket.css`) and `04-two-cities` (`index.tsx`, `meadow.ts`, `EdgeBackSign.tsx`, `ReleasedNotice.tsx`, `releases.ts`, `stages.ts`), the Story case's shared parts (`persistent.tsx`, `sky.tsx`, `ReleaseButton.tsx`, `mock.ts`, `Panel.tsx`), and production's `world/objects/catalog.tsx`, `labels.ts`, `useNavigation.ts`, `Scene.tsx`, `CityWorld.tsx`, `ongoing.ts`, `facts.ts`;
  - for revision 4: `AGENTS.md` §6 and every other statement about Git in the governing documents and Fundamental (`product/studio.md` and `technical/studio.md`: Studio "neither detects nor uses Git", "uses no version control", the protected names, the process-execution guard), the required disclosures (`studio-observation`, `studio-records`, `studio-documents`), the Sandbox's review and search windows (`windows.tsx`, `KiteSearch.tsx`), the fruit tree and kite drawings (`sky.tsx`), the square sail (`squareSail.tsx`, `resultIcons.tsx`), Two cities' planet texture (`planetTexture.tsx`, absent from production), and the CLI and Studio test suites that use a `git` tripwire.
  - for revision 5: Core's `documents/access.ts` (`readExact`, its SHA-256 identity and `O_NOFOLLOW_ANY` containment), and real Git 2.54.0 in throwaway repositories outside the project (0.2).
  - Outside this Story's folder, only `AGENTS.md` changed: the approved amendment (0.7).
- **Not configured:** no Show-Runner profile exists, so no brief is presented and no independent review is planned. No Product Methodology obligation applies.

## 0. Revision 6 (2026-12-14): what Sandbox iteration 2 accepted

**Approved by the Product Owner on 2026-12-14** ("Approve both"), together with the specification correction in 0.2, now written into `01-spec.md` as revision 6. Revision 5 below stands wherever this section does not change it; slices 1 to 9, their evidence and their scenarios are unaffected except where 0.5 names them. The Product Owner accepted the iteration ([notes](./02b-sandbox-notes.md)) and asked for this plan ("Yes, run /rdd-plan").

### 0.1 The four accepted changes

| # | In Two cities (accepted) | In Studio today |
|---|---|---|
| 1 | The ground reaches 52 px past the line objects stand on, and the planet's centre is 52 px further into the screen | The ground ends at that line, so the back half of a solid building hangs in the sky |
| 2 | `01-spec.md` is a flat round target on two thin sticks | The target monument on a pedestal |
| 3 | A Story's hub carries an `actions` button; the actions board unfolds out of it | The Story Actions Board stands on two posts in the Story's level |
| 4 | One pinned window shows the chosen document; unpinning takes it to the middle as a window of its own | One document window |

### 0.2 The specification correction (specification revision 6, approved)

Written into `01-spec.md`. Identifiers continue the existing ones. It changes approved behavior of Story `v2/010` (the Story Actions Board's standing object) and of Stories `v2/005` and `v2/007` (one document at a time).

**Functional requirements**

- **FR-030** The ground of both cities reaches past the line the objects stand on far enough that every object's foot and depth lie on it, at every scroll position and during a flip. The planet's centre is placed so that the objects keep their room on screen.
- **FR-031** A Story's specification (`01-spec.md`) is drawn as a flat round target with an arrow, standing on the two sticks other documents stand on, named by its file name.
- **FR-032** A Story that has a Story Actions Board today offers an `actions` button on its hub document (on its first document when it has no hub) in place of the standing board. Choosing it unfolds the board out of the button; it folds back into it. The board's rows, rules, words and Run are unchanged. The button is usable by keyboard and its name says which Story and what is suggested.
- **FR-033** The document window is **pinned**: every chosen document opens in it, and it carries a pressed pin beside its close button. Unpinning takes its document into a window of its own in the middle of the screen, which keeps that document until closed and has no pin. The next chosen document opens in a new pinned window. A document is in at most one window: choosing one that has its own window brings that window forward. A link followed inside a detached window to another document opens it in the pinned window. Every window keeps all of today's document rules (saving, conflict, refusal, read-only, the release of its version, closing).

**Acceptance criteria**

| AC | Criterion | FR |
|---|---|---|
| AC-036 | At any scroll position, in both cities, no building's foot or side hangs past the ground; nothing peeks over the ground's edge during a flip. | FR-030 |
| AC-037 | The specification is a round, flat target on two sticks and opens its document. | FR-031 |
| AC-038 | A Story's level holds no standing actions board; the `actions` button unfolds the same board out of itself and Run opens the same letter. | FR-032 |
| AC-039 | The button and the board work by keyboard; folding returns the focus to what opened it. | FR-032 |
| AC-040 | Unpinning keeps the document's text, mode, status and unsaved edits, and the next document opens in a pinned window. | FR-033 |
| AC-041 | No document is open in two windows; a link from a detached window opens in the pinned one. | FR-033 |
| AC-042 | Unsaved text in any window blocks closing the tab; closing a window saves first and stays open if it cannot; a release makes every window of that version read-only. | FR-033, FR-019 |
| AC-043 | Several open windows never cause Studio to drop the connection. | FR-033 |

**Edge cases**

- **EC-20** A detached window's document is deleted or changed on disk: that window alone shows it, by today's rules.
- **EC-21** A reload restores the pinned window's document only; detached windows are not restored.
- **EC-22** A narrow window: a detached window takes the document window's place, offset so that both can be reached.
- **EC-23** Without terminals no `actions` button is offered, as no board is today. (Corrected at Reconcile: it is offered, as the board always was; `01-spec.md` holds the requirement.)

**Scope:** FR-030 to FR-033 are added to Part A (production Studio). **Not in it:** remembering windows between sessions, tabs, arranging or tiling windows.

### 0.3 Technical design

**A. Ground and centre** (FR-030)

- `world/layout/corner.ts`: `CORNER_DISTANCE` 1140 → 1088 (the centre 52 px into the screen), and a new `GROUND_MARGIN = 52`. Object placing is otherwise unchanged.
- The planet is **drawn** at `radius + GROUND_MARGIN` everywhere its edge is visible: `look/pastel/terrain.tsx` (the terrain **and** `cover`, the mask that hides what is behind the planet, or things would peek over the new ground during a flip), the surface texture, and the sun's and moon's horizon in `look/sky.ts`. The Sandbox did not have the mask or horizon cases to solve; both are checked by eye.
- The Sandbox must drop its own wrapper (`04-two-cities/layout.ts`), or the margin would apply twice.

**B. The specification's target** (FR-031)

- `world/objects/documents.tsx`: `targetMonument` draws the disc (radius 33, five rings, an arrow with two feathers) on the flat documents' sticks, with the name beyond it. The object kind and recognition are unchanged. The Sandbox's `targetBoard.tsx` override is removed so that one drawing exists.

**C. The Story actions button** (FR-032)

- `ongoing.ts` / `city.ts`: the board's slot entry is removed from a Story's level (`addBoards`, `slot`); in its place a specification like the Release action's: which document carries it (hub, else first), its name, its Story.
- `world/objects`: the release pill is generalized to a word and a document width (`storyCard` exports its width).
- `world/objects/storyBoard.tsx`: the board is drawn from a box (the button) and is nothing while folded; the posts and footing are removed.
- `commands/StoryBoard.tsx`, `CityWorld.tsx`: no compact drawing; the board unfolds when the button or the entries'-list row is activated; Run's letter starts from the button; focus returns to what opened it. Guidance, rows, veil, Escape and timing are unchanged.

**D. Document windows** (FR-033). The server and the protocol do not change.

- New `page/documents/windows.ts`: a small holder of **one controller per window**: the pinned one and the detached ones, each with a stable key. `DocumentController` keeps its one-document logic. Unpinning hands the pinned controller, with its live session, to the detached list (no reload, no save needed, nothing typed is moved) and makes a new pinned controller. Rewriting the controller to hold many sessions is rejected: it would reopen every rule of Story `v2/005`.
- `DocumentController` gains three injected things: the request identifier counter (shared, so replies find their window), a navigation that can be made inert (a detached window writes no history), and where a followed link opens.
- **Request gate.** The server **refuses and closes the connection** above 4 document requests in flight (`inFlightPerConnection`). Today one window re-checks on every observed change; five windows would do so at once. All windows send through one gate that keeps at most 4 in flight, saves first, released by each reply and reset when the channel closes.
- `App.tsx`: the workspace state becomes the list of windows; channel messages, observation re-checks, focus, `lifecycle` (release), `capabilityLost` and `beforeunload` go to every window. History and the address hold the pinned window only; going back to a document that has its own window brings that window forward.
- `WorldLayout.tsx`: one floating window per entry, stacked by the existing window stack; the pin is a `TitleBar` control with `aria-pressed`; unpinning glides the window to the middle (320 ms, at once under reduced motion), each further one 30 px lower and right, and moves the focus to its close button. The pin is disabled until a document is open.
- `DocumentWorkspace.tsx`: the Preview/Source radio group takes a name of its own per window (today's fixed `doc-mode` would make all windows one group), and each region is labelled with its path.
- The world shows as open the pinned window's document, as today.

**E. Cross-cutting.** Local only, no new stored data or setting; no Git or protocol change; no new dependency. Protected names, containment and the conditional save are untouched. Data declaration: unchanged (document text already held in page memory, now for several documents). Product Methodology: no obligation. Show-Runners: none configured. Disclosures and help are reread at closing; none is known to become untrue.

### 0.4 Verification

| VC | What it shows | FR / AC |
|---|---|---|
| VC-25 | Planet geometry: centre and margin; every object kind's foot and 44 px depth inside the drawn disc at sampled scroll positions; `cover` and horizon use the drawn radius | FR-030; AC-036 |
| VC-26 | The target's markup: circles, two sticks, no pedestal | FR-031; AC-037 |
| VC-27 | Levels and names: no board slot; button on hub, else first document; none for the migration Story or without terminals; suggestion in the name | FR-032; AC-038, AC-039 |
| VC-28 | The board from a box: nothing folded, finite shapes at every progress, same rows and controller sequencing | FR-032; AC-038 |
| VC-29 | Window holder: unpin keeps session and unsaved text; new pinned; one window per path; links; history | FR-033; AC-040, AC-041 |
| VC-30 | Gate and routing: never more than 4 in flight with 6 windows, replies reach their window, reset on reconnect; a server test shows the refusal it prevents | FR-033; AC-043 |
| VC-31 | Safety: leaving blocked by any window; close saves first; release read-only everywhere; a conflict stays in its window | FR-033, FR-019; AC-042 |
| VC-32 | Markup: pressed pin on the pinned window only; unique radio names; labelled regions | FR-033; AC-039, AC-040 |

**Existing assertions that must change** (each recorded, none weakened): `corner.test.tsx` (1140 → 1088), `board.test.tsx` (the standing drawing is gone), `world-layout.test.tsx` (documents as a list), the page source list in `boundary.test.ts`.

**Gate after every slice:** build, typecheck, lint, and `npm test -- --workspace` for `apps/studio`, `apps/sandbox`, `apps/cli`, `tools/distribution` and `tools/methodology` (leaving the last out let a guard failure through in slice 8). The full `npm test` needs the Product Owner's authorization.

**By-hand scenarios** (synthetic project, no model call):

#### SC-009: Keep documents side by side [Happy Path, Edge Case]
- **Surface:** the document windows.
- **Precondition:** a project with a version in development, a Story with a specification that links to its plan, and a released version.
- **Steps:** (1) open the specification and type one line; (2) unpin it; (3) open the tasks document; (4) follow the specification's link to the plan; (5) choose the specification in the world again; (6) change the plan's file on disk; (7) reload the tab.
- **Pass:** after 2 the typed line is there, the window is in the middle with no pin; after 3 and 4 the pinned window shows each, the specification window unchanged; after 5 no new window, the specification's comes forward; after 6 only the window showing the plan says so; after 7 only the pinned document returns and the typed line is on disk. **Fail:** anything else, or Studio says it lost the connection.

#### SC-010: Run a Story's action from its hub [Happy Path, Guard]
- **Surface:** the Story's level.
- **Precondition:** as SC-009, terminals available.
- **Steps:** (1) open the Story; (2) press `actions`; (3) press Escape; (4) reach the button by keyboard and open the board; (5) press Run on the suggested row, then Cancel on the letter.
- **Pass:** no standing board; the board comes out of the button and returns into it; Escape changes nothing else; Run opens today's letter with the Story's path; nothing is sent; focus returns. **Fail:** anything else.

**Changed scenarios:** SC-001 adds: scroll through both cities and a Story's level; every building is wholly on the ground and the specification is a round target. SC-004 adds: a second, detached window with unsaved text is open at the release.

**Traceability:** AC-036: VC-25, SC-001. AC-037: VC-26, SC-001. AC-038, AC-039: VC-27, VC-28, VC-32, SC-010. AC-040, AC-041: VC-29, VC-32, SC-009. AC-042: VC-31, SC-004, SC-009. AC-043: VC-30, SC-009.

### 0.5 Delivery order (for `/rdd-tasks`, continuing after slice 9)

| Slice | Delivers | Depends on | You can see |
|---|---|---|---|
| 10 | A and B: ground, centre, target | none | The world: everything stands on the ground; the new target |
| 11 | C: the actions button | 10 | A Story's level without the standing board |
| 12 | D underneath: holder, gate, shared identifiers; still one window | none | Nothing changes: today's document scenarios still pass |
| 13 | D on screen: pin and detached windows | 12 | The sandbox's pin behavior with real saving |
| 14 | Closing: disclosures and help reread, Sandbox duplicates removed, SC-009 and SC-010, full checks | 10 to 13 | |

A by-hand look after slices 10, 11 and 13. Slice 12 is deliberately invisible so that the risky change is proven before anything new is offered.

### 0.6 Risks

| Risk | Mitigation |
|---|---|
| Several windows exceed the server's in-flight bound and the connection is closed | The gate; VC-30 |
| Unsaved text in a window hidden behind others is lost | Tab-closing is blocked for any window; closing saves first; VC-31 |
| Two windows on one document write over each other | Never two windows per path; the conditional save remains |
| Things peek over the new ground during a flip, or the sun sets 52 px inside it | `cover` and the horizon use the drawn radius; checked by eye at slice 10 |
| Every scrolled object stands 52 px further in, and other windows or clouds cover more of them | Looked at in slice 10 at a narrow and a wide size |
| Many windows use much memory | Up to 2 MiB of text each; no limit is set (PD-21) |

### 0.7 Plan decisions (each a recommendation the approval accepts unless changed)

- **PD-20** Detached windows live in page memory only: a reload brings back the pinned window alone. Remembering them would need new stored state.
- **PD-21** No limit on the number of detached windows: the gate makes any number safe for the connection.
- **PD-22** A link followed in a detached window opens in the pinned window, so that a detached window "holds exactly the opened doc".
- **PD-23** A document is never in two windows; choosing it again brings its window forward (accepted in the Sandbox).
- **PD-24** A Story without a hub document carries its button on its first document, so that its actions stay reachable by pointer.
- **PD-25** Two more by-hand scenarios (ten in the Story), above the usual budget, as the Story grew by two features.

**Sandbox:** no further round is recommended. The accepted case already shows every new appearance; what it lacks (saving) is production behavior covered by tests.

**Sources read for this revision:** `page/documents/` (controller, session, navigation, workspace), `App.tsx`, `WorldLayout.tsx`, `CityWorld.tsx`, `city.ts`, `ongoing.ts`, `commands/StoryBoard.tsx`, `server/documents/` (connection, limits, service), `world/` (corner layout, terrain, surface texture, sky, release pill, board, documents), the affected tests, and Fundamental's document and board statements.

## 0A. Revision 5

### 0.1 The Product Owner's decisions on revision 4 (2026-12-14)

| # | Decision | Effect on this plan |
|---|---|---|
| E-1 | **The `AGENTS.md` §6 amendment is approved**, with one added requirement: Git being unavailable, the project not being a Git repository, or a Git operation failing must not impair any other Studio function. Apply it narrowly; update the affected architectural statements and disclosures through their RDD stages; keep every unrelated restriction. | **Applied on 2026-12-14** (0.7), the added requirement as the bullet's last sentence. Spec revision 5: FR-029, BR-4, NFR-5, AC-035. 2.12's failure isolation. The disclosures change in slice 8 (6.4) and Fundamental at Reconcile (section 11). |
| E-2 | **PD-14, PD-15, PD-17, PD-18 and PD-19 approved.** Discard Changes names the exact files it affects before confirmation; never affects undisplayed or protected files, staged changes, or files changed since the review; containment is verified and unsafe paths and links refused; nothing is discarded silently outside the confirmed scope. | Spec FR-023, AC-022, EC-15, EC-18, EC-19. 2.12: which files a discard may touch, the snapshot, the exact path list, the confirmation's words. `restore` no longer touches the index. VC-19 to VC-21, SC-007. |
| E-3 | **PD-16: investigate** what can make Git run external programs (content filters, external diff drivers and other mechanisms); establish safe behaviour with the smallest necessary measures; do not rely on disclosure alone or silently extend Studio's execution authority. If a new architectural or security decision is needed, present it before completing Plan. | 0.2 (the evidence and the proposed behaviour), 2.12, R-15, R-21. PD-16 option A approved (E-6). |
| E-4 | **R-19:** a minimal Core addition only if Core is demonstrably insufficient for safe discard verification; size and times are no proof of unchanged content; reuse existing content identity and containment. | 0.3: Core already suffices; **no Core change**. R-19 closed. |
| E-5 | **The nine parent slices, the added verification contracts and the eight by-hand scenarios are approved.** Approved visual designs and navigation are preserved. No search index, no Git polling, no general Git management, no unnecessary layers or unrelated work. | Section 8 unchanged in shape; VC-19 to VC-24 sharpened (7.1); SC-007 updated. |
| E-6 | **Final approval (2026-12-14).** PD-16 option A approved with its safeguards: configured programs neutralized for Studio's runs without modifying the user's Git configuration; fail closed when safe execution cannot be established; filtered files listed with their explanation, never diffed or discarded; staged changes, protected files, containment and every discard safeguard preserved; complete failure isolation; the safeguards verified against the installed Git by the approved contracts. The residual race between the discard's last check and Git's write, and partial completion of a failed multi-file discard, are accepted, and the UI and disclosures must state them. R-19 settled without a Core change. Spec revision 5 and plan revision 5 approved, with the nine parent slices, the Sandbox outcome and the verification. | Section 10 (PD-16); 2.12 (fail closed, the confirmation's and the result's words); 6.4; R-15, R-16. **Plan `Completed`.** |

### 0.2 PD-16: what Git can run, and the proposed safe behaviour

**How it was checked.** Real Git 2.54.0 (Apple Git-157, the Xcode Command Line Tools' Git on this machine), in throwaway repositories under the session's scratch folder, with a `HOME` and Git configuration of their own. Each configurable program was a marker script that writes its name to a log. Nothing in the project was touched. These results are evidence for this Git version; other versions are covered by VC-20, which repeats the same checks against the installed Git (R-21).

| Mechanism | What the test showed | Measure in revision 5 |
|---|---|---|
| **Content filters** (`filter.<driver>.clean`, `smudge`, `process`, chosen per path by `.gitattributes`) | With revision 4's hardening, `status` ran the `clean` program, `diff` ran it twice and `restore` ran `smudge`. Overriding the driver's three commands with an empty value and `required=false` on the command line stopped every one, including a `process` driver and a `required=true` driver. | **Neutralized by name** for every configured driver; a file carrying a filter attribute is shown without a difference and never discarded (`filtered`). |
| **Hooks in the hooks folder** (`post-checkout`, `post-index-change`) | `restore` ran both. With `core.hooksPath` pointing to an empty folder, none ran. | As revision 4: `core.hooksPath` set to an empty folder. |
| **Hooks defined in configuration** (`hook.<name>.command` with `hook.<name>.event`) | `restore` ran both **although `core.hooksPath` was overridden**. `hook.<name>.enabled=false` stopped them; an empty `hook.<name>.command` made `restore` fail instead. | **New:** `hook.<name>.enabled=false` for every configured hook name. |
| **File-system monitor** (`core.fsmonitor`) | An unhardened Git run started the configured program, which then waited on its input. With `core.fsmonitor=false`, none ran in `status`, `diff` or `restore`. | As revision 4: `core.fsmonitor=false`. Standard input is also closed for every run. |
| **External difference and text conversion drivers** (`diff.external`, `diff.<driver>.command`, `diff.<driver>.textconv`) | `diff` without the two options ran the external driver; with `--no-ext-diff --no-textconv` none ran. | As revision 4. |
| **Submodules** | `status` looked into a submodule's working tree (it reported the submodule's untracked content). A submodule has its own configuration, which the list of configured names does not cover. | **New:** `--ignore-submodules=all`. Changes inside submodules are not reviewed, and the window says so. |
| **The `-c` form** | A driver name holding `=` is parsed as a different key (`-c filter.a=b.clean=` sets `filter.a`), so its neutralization would silently fail. | **New:** such a name, a control character, or more than 64 names make the state `unknown` (`refused`); Git runs nothing further. |
| **Finding the repository** (`rev-parse --show-toplevel`), **reading the configured names** (`config --name-only --get-regexp`) and **filter attributes** (`check-attr`) | None ran any program, with a filter, a file-system monitor and hooks configured. | Used as runs 1, 2 and 4 of 2.12; read only. Run 1 is the only run before the names are known. |
| **Pathspecs** | With `--literal-pathspecs`, `clean` given `k*.txt` removed only the file of that name and kept `kx.txt`. `restore` refused a path through a linked folder. | **New:** `--literal-pathspecs` on every run (revision 4 named literal pathspecs without the means). |

**From Git's documentation, not tested here:**
- A **partial clone** fetches missing content from its remote during `diff` or `restore`, running network helpers. Measure: Studio refuses such a repository (`unknown`, `refused`).
- A **`git` found inside the project** would be run instead of the user's Git (for example in `node_modules/.bin`, which `npx` puts first on the `PATH`). Measure: Studio refuses it.
- A **repository that Git's ownership check refuses** (`safe.directory`). Measure: kept, and its refusal is said.
- **Not used by Studio's commands:** pagers (Git's output goes to a pipe), signing programs, credential helpers, SSH and other network commands, and automatic garbage collection.

**What this means.** Revision 4's hardening was not enough: content filters and configuration-defined hooks would run programs that the repository's or the user's configuration names. Running Git without a shell changes nothing about that. Disclosure alone is not acceptable (E-3).

**Safe behaviour: PD-16, option A (approved 2026-12-14, E-6).**
- Before Git reads anything, Studio lists only the **names** of the configured filter drivers and hooks (run 2), and switches each one off by name for its own runs.
- A file that Git would convert with a filter program is **listed with words, without a difference, and never discarded**. A typical case is a large-file storage (Git LFS) file. "Review it in a terminal" is the advice.
- Everything else works as in a terminal.
- The consequence the Product Owner decides:
  - for repositories that use filters, Studio's list may include a filtered file that is in fact unchanged (Git cannot compare it without the filter);
  - such files must be reviewed and discarded in a terminal;
  - Studio's view then differs from `git status` for those files only, and says so.

**Option B: the narrower alternative.** If any filter driver or configuration hook is configured in any scope, Working Tree Review refuses the whole repository (`unknown`, "this repository's Git configuration runs programs"). Simpler, with no per-file marks. But `git lfs install` sets a filter in the user's global configuration, so for many developers the tree would never work in any repository.

**Not proposed:**
- revision 4's "apply the configuration as in a terminal and disclose" was rejected by E-3;
- running Git with only the system's configuration is not possible, because a repository's own configuration cannot be skipped.

### 0.3 R-19: content identity without a Core addition

**Core already provides it.** `ProjectDocuments.readExact` (`packages/core/src/documents/access.ts`, Story v2/005) does the following:
- It reads a project-relative path from the held project root with `O_NOFOLLOW_ANY`: the kernel refuses a link in any component.
- It refuses unsafe path forms and Studio's control files.
- It reports `absent`, `symbolic`, `not-regular`, `too-large` and `changed`.
- It returns the **SHA-256 of the exact bytes** as the version identity. Its header states: "metadata never decides a match". This is the identity the document save already uses for its conflict check.

**Use in 2.12.** The discard's snapshot records that SHA-256 (or `absent` for a deletion) for every file it may touch, and compares it again before Git acts. Size and modification times are not recorded at all. A file `readExact` will not read as a regular file within the project is kept, not discarded. The bounds are 16 MiB per file and 256 MiB per reading; a file beyond them is kept as `too-large`. Nothing in Core changes; slice 8 calls the existing port.

### 0.4 The Product Owner's decisions on revision 3 (2026-12-13)

| # | Decision | Effect on this plan |
|---|---|---|
| D-1 | **Every visual concept of the Architecture gallery and Two cities is approved.** The thirteen drawings are replaced and the superseded drawings removed. Two cities is the authoritative reference wherever it differs from the Story case. The planet texture, the spatial navigation, the placement, the animations and the composition are preserved. Principles: folders are buildings; files are billboards or flat documents; symbolism is subordinate to the whole. | 2.3, 2.10, 2.11 as revision 3. **New:** the planet's texture (2.10). |
| D-2 | **PD-9 replaced: Working Tree Review and Knowledge Search are authorized for production within Story 011.** Working Tree Review keeps the fruit tree, its place, its states and the review window; shows the real working tree with each file's difference; discards with explicit confirmation; adds no other Git function. Knowledge Search keeps the kite, its animation and the square sail; searches `knowledge/` only (names and Markdown content); a result goes straight to its place; containment and the filesystem boundaries are preserved. | New 2.12 and 2.13, new protocol (4), disclosures (6.4), VC-19 to VC-24, SC-007 and SC-008, slices 8 and 9. The constitutional amendment of 0.7. |
| D-3 | **Shortcuts:** the satellite opens exactly the released version it represents; the rocket the version in development; several: the approved list, none preferred; both inside the version in one flip; never the hub. **The drawn identity, the accessible name and the destination stay consistent at every moment, including during the release animation.** The animation is preserved. | 2.5 and 2.6: the "drawing lags its button" design of revision 3 is replaced by PD-17. Spec FR-014, FR-015, AC-014. |
| D-4 | PD-10, PD-11, PD-12 and PD-13 approved. Spec revision 4's visual amendments approved. R-11 and R-12 accepted for targeted verification in production Studio during Implement. Every finalized Sandbox concept's approval recorded individually; Sandbox `Completed`. | Section 10; section 9; [02b-sandbox-notes.md](./02b-sandbox-notes.md); the hub. |
| D-5 | Preserve completed work and history; extend the delivery plan only where necessary; no new layers or unrelated scope; one Story. | Slices 1 to 7 kept; slices 8 and 9 added (section 8). |

### 0.5 What the Sandbox decided (revision 3, approved)

| # | Sandbox decision ([notes](./02b-sandbox-notes.md)) | Where in this plan |
|---|---|---|
| S-1 | No design bureau and no museum: every version folder is the AT&T-like headquarters, whatever its status. | 2.3 |
| S-2 | A version's status is on its hub document, the stamped permit: in development, released, not recorded. | 2.3 |
| S-3 | Eleven more objects redrawn, flatter: inspection card, blueprint drawing sheet, sketch on an easel, flat checklist station, open book, large seal, flat notice board, flat beacon with the open count, shop with an awning, patched house, building with a lookout deck. | 2.10 |
| S-4 | The Release action is a dashed "release" pill on the permit's right edge; the entries' list still names it. | 2.4 |
| S-5 | The rocket of the version in development stands on Ongoing's root ground before the entrance sign, alive on its pad, and moves with that level. | 2.6 |
| S-6 | The latest-release satellite is persistent, just under the top of the screen. | 2.6 |
| S-7 | One flip for every quick transition (shortcuts and search results). | 2.6 |
| S-8 | The release sequence in three stages, 5.7 s; the previous satellite stays until the new one arrives. | 2.5 |
| S-9 | The way back hangs from the screen's left edge. | 2.11 |
| S-10 | The letter's notice at its head; the rocket into the far sky; the archive's words of Two cities. | 2.4, 2.5, 2.7 |
| S-11 | The fruit tree stands first on Ongoing's root ground (tree, rocket, an empty place, the sign); the kite flies high in the top-left corner and grows into the square sail; the review window lists the files beside the selected difference (variant A); one fruit per change up to 18, then a basket (variant A); search over names, with "Also search inside Markdown documents" as a checkbox. | 2.12, 2.13 |

### 0.6 Specification revisions 4 and 5

**Revision 5 (2026-12-14, approved):** the Product Owner's safeguards. FR-023, FR-029, BR-4 and NFR-5 amended; AC-022 amended; AC-034 and AC-035 added; EC-15 amended; EC-18 and EC-19 added; "any search index" and "watching or polling Git" added to the out-of-scope list.

**Revision 4 (approved 2026-12-13 for its visual amendments and 2026-12-14 for Part B):**

Applied to [01-spec.md](./01-spec.md), section 13 recording every change. The visual amendments are those proposed in plan revision 3 and approved. Added at the Product Owner's direction:
- **Shortcut consistency** (FR-014, FR-015, AC-014).
- **Part B in production:** FR-022 to FR-025 rewritten as production requirements, **FR-029** (Studio's use of Git, and its limits), BR-2, BR-4, BR-7, NFR-1, NFR-4, NFR-5, NFR-6, NFR-7, AC-016, AC-019 to AC-025, AC-027, AC-028, **AC-033**, and EC-10 to EC-13 amended, **EC-14 to EC-17** added.

### 0.7 The `AGENTS.md` §6 amendment (approved and applied 2026-12-14)

**The restriction** was `AGENTS.md` §6, *Global Project Invariants*, the bullet **Version control independence**: "The product must not detect, depend on, integrate with or execute operations against Git or any other version control system." Working Tree Review could not be built under it. The other mentions of Git in `AGENTS.md` (§5) govern agents' work on this repository, not the product.

**Applied text.** The bullet keeps its first sentence and gains the approved exception. The Product Owner's added requirement (E-1) is its last sentence:

> Sole exception: RDD Studio's Working Tree Review may run the user's locally installed Git to read the status and differences of paths within the project and, after the user's explicit confirmation, to restore or delete exactly the changed files it has shown; it never commits, pushes, pulls, fetches, branches, merges, rebases, stashes, tags, rewrites history or changes Git configuration. Every other function of the product works identically without version control: Git being unavailable, the project not being a Git repository, or a Git operation failing never impairs any other Studio functionality.

**What it keeps:**
- The CLI, Core, the agent integrations, the methodology resources and every other part of Studio stay independent of version control.
- No part of the product depends on Git being present.
- No remote is ever contacted.
- Every other constitutional rule is unchanged.

**Consequences, applied by the stages that own them:**
- The disclosures that say Studio uses no version control are changed in slice 8 (6.4).
- Fundamental's statements that Studio "neither detects nor uses Git" and "uses no version control" (`product/studio.md`, `technical/studio.md`, `README.md`) are reconciled at Reconcile (section 11).

### 0.8 History

- **Revision 1** planned Part A in production and Part B in the Sandbox, with eight plan decisions.
- **Revision 2** applied the Product Owner's review: PD-1 to PD-8 decided, the reader measured before any Core change, the residual race disclosed without a bound, the held state's outcome words, a deterministic SC-004, the final Porthole cloud as the Sandbox's baseline. Approved.
- **Revision 3** took in the Sandbox (S-1 to S-11), dropped the route planner and `arrive`, proposed spec revision 4's visual amendments and PD-9 to PD-13. Its direction was approved with the amendments of 0.4.
- **Revision 5** applied the Product Owner's decisions on revision 4 (0.1), the amendment (0.7), the Git investigation and PD-16 (0.2), and R-19 without a Core change (0.3). Approved on 2026-12-14 with PD-16 option A (E-6).
- **Revision 4** planned Working Tree Review and Knowledge Search in production (slices 8 and 9), the shortcuts' consistency rule (PD-17), PD-14 to PD-19 and the constitutional amendment. Its direction was approved with the decisions of 0.1.

## 1. Summary and classification

| Part | What this plan delivers |
|---|---|
| **A. Version lifecycle and visual language** (FR-001 to FR-020, FR-027, FR-028) | Production Studio, as the Sandbox decided it. |
| **B. Working tree and search** (FR-022 to FR-025, FR-029) | Production Studio, as the Sandbox decided it, within the constitutional amendment of 0.7. The Sandbox work (FR-021, FR-026) is done. |

**Surface area:** three User-Facing Features in one Story (the version lifecycle with the visual language, Working Tree Review, Knowledge Search). Required layers: typecheck, unit, component (static markup), integration (real instance, raw channel clients, **real Git on temporary repositories**), guards, and **8 by-hand scenarios**: the six of revisions 2 and 3, plus one for each authorized feature (PD-19). The repository has no browser driver; the scenarios are run by the Product Owner on a synthetic project. Persistence is touched (the document save path, and the discard of working-tree files), so SC-004 and SC-007 cover the Offline / Cross-Cutting bucket.

**Sandbox:** `Completed`: every concept's decision is recorded in the notes (D-4).

**The shape of the work, in one example.** A project in a Git repository has `v1` (recorded `Released`, released on 2026-11-02) and `v2` (recorded `In Development`); three files are modified and one is new.
1. Ongoing's root, from left to right: the fruit tree with four fruit, labelled "4 changes"; the rocket on its pad labelled `v2`, alive; an empty place; the entrance sign; `v1` and `v2`, both the headquarters. The satellite under the top edge reads `v1 · latest release`; the kite flies in the top-left corner.
2. The user presses the tree. The review window lists the four files beside the difference of the first. Discard Changes names every file first: three restored to the last commit, one deleted, and any staged file kept. It says Studio keeps no copy. Only **Discard** acts, and only on those named files, if none changed since.
3. The user presses the kite. It flies to the middle and grows into the square sail. Typing `export` with "Also search inside Markdown documents" ticked lists `export-reports/` (a folder), `export.md` (a document) and words found in `02-plan.md`. Choosing `02-plan.md`'s words turns the planet once, straight to its Story's level with the plan in the middle; the sail stays open.
4. Inside `v2`, its permit has the "release" pill. The release is recorded as in revision 3. While the sequence plays, the pad and the satellite cannot be pressed; when the satellite has arrived it reads `v2 · latest release` and leads to `v2`; when `v3`'s rocket has risen it reads `v3` and leads to `v3`.
5. A reload shows the same world and plays nothing.

## 2. Architectural and domain changes

No new layer, registry, plug-in mechanism or workspace is introduced. The work extends the existing modules along their existing boundaries: the server's records delivery and command dispatch, Core-only reading, the page's pure mapping modules, the foundation's state-taking objects, and the one Sandbox bridge. **Revision 3 removed one planned foundation addition** (`arrive`) and replaces several foundation drawings instead of adding new ones beside them. **Revision 4 adds two server features** (2.12, 2.13), each in one new server module beside the existing ones, behind the existing channel and capability, with page controllers in the existing pattern.

**How Sandbox code reaches production.** The chosen drawings are written in the Sandbox against the foundation's own types (`Placed`, `SceneContext`, the palette and kit), so they move into `apps/studio/src/page/world/objects/` with their geometry unchanged. They are copied and adapted, never imported: production never names the Sandbox (the existing guard). Where a Sandbox drawing took data the foundation does not take today (the Story's name, the blockers' count), the object's state gains it (2.10).

### 2.1 Records: the release date reaches the page (FR-013, BR-3)

Unchanged from revision 2.

- **`server/records.ts`:** `VersionFact` gains `released: string | null | { no: ReasonClass }`: `string` is the `YYYY-MM-DD` date (Core drops any annotation), `null` is the none mark `—`, `{ no }` the reason class. `messageOf` fills it through the existing `termOf` pattern. Never on the wire: the annotation, `Created` and `Base Version`.
- **`page/facts.ts`:** `VersionFacts` gains `released`, validated strictly (`^\d{4}-\d{2}-\d{2}$`); otherwise the message does not fit and is not adopted.
- **Disclosure:** `studio-records` gains "and the date a version records as its release" (6.4).

The number of open Release Blockers is **already** on the wire (`VersionFacts.blockers`); FR-027's count needs no protocol change.

### 2.2 The page's version lifecycle module (new, pure): `page/versions.ts`

**One pure, total module that never throws.** It reads only `Facts` and the city's observed version folders.

| Function | Rule |
|---|---|
| `lifecycleOf(facts, versionPath)` | `"in-development"`, `"released"`, or `undefined` for every non-value, a missing fact, `pending`, `unsupported` or `failed` (FR-001, FR-002, BR-6). It feeds the hub permit, the words, the Release button and the archive. |
| `activeVersions(facts, observed)` | The observed version folders recorded `In Development`, in observation order, nothing preferred (FR-012, BR-3). |
| `latestRelease(facts, observed)` | `{ kind: "none" }`; `{ kind: "versions", paths, date, incomplete }`; `{ kind: "undetermined" }`. As revision 2 (FR-013, BR-3). |
| `releaseFacts(facts, versionPath)` | For the letter (FR-007), as revision 2: known, at-least-with-unknown or unknown counts, never a default zero. |
| `versionOfPath(path)` | In `shared/targets.ts`, as revision 2. |
| `ConfirmationTracker`, `sequenceEnd` | 2.5. |

**Dropped in revision 3:** `routeTo` (the one-flip rule needs no planner, 2.6).

**The one-place-names guard is kept.** `ongoing.ts` stays the one page source that names `knowledge/ongoing` and Ongoing's reserved names; `versions.ts` takes the observed version paths from `ongoing.ts`'s recognition and the shape from `shared/targets.ts`.

### 2.3 Version folders and the hub permit (FR-001 to FR-003, S-1, S-2)

- **The version folder** (`headquarters`): the foundation's `headquarters.tsx` is **replaced** by the chosen headquarters (`05-architecture-gallery/headquartersBuilding.tsx`): the slab, the arched entrance and the notched pediment, sized by the folder like every building. It takes **no state**: in development and released look the same (S-1). Its name lies on the slab between the arch and the crown (2.10, labels).
- **The version hub** (`version-craft`, state `"in-development" | "released" | undefined`): the hub rocket and satellite drawings (`rocket.tsx`, `satellite.tsx`) are **replaced** by the stamped permit (`versionHubBoard.tsx` on `paper.tsx`): the framed paper with the version's name and a stamp kept inside the paper's inner rule, reading in development, released or not recorded. It is drawn raised on two stays like every framed document (2.10).
- **A hub whose status cannot be read** gets the permit **not recorded** instead of an ordinary billboard (PD-11): `hubOf` returns `{ kind: "version-craft", state: undefined }` with today's words and note. The catalogue's comment that the craft has no neutral drawing no longer holds and is corrected.
- **Words (`ongoing.ts`):**
  - the version folder: "version folder: in development (recorded)", "version folder: released on 2026-11-02 (recorded)" (or "released (recorded)" without a readable date), "version folder, status not known: <reason words>";
  - the hub: unchanged words ("in development (recorded)", "released (recorded)", "status: no information, <reason>").
- **Unchanged (FR-003):** recognition (`isVersionFolder`, `kindOf`), the hub's opening of the hub document, the factory and every object not named in 2.10. The existing `ongoing.test.ts` rows stay; the `version` and `hub` rows' words and the hub's unknown object change.
- **`rocketUnit`** (the hub rocket's size, a `Scene` parameter) has no user left once the hub rocket is gone. It is removed with it; the Sandbox call sites that pass it are adjusted so the Sandbox still compiles (no behavior change there).

### 2.4 The Release action (FR-004 to FR-007, S-4)

**Command contract, availability and dispatch: unchanged from revision 2.**
- `COMMAND_IDS` gains `rdd-release-version`, the ninth command; `TargetKind` gains `"version"` (3 segments under `ONGOING_SEGMENTS`); `COMMAND_TARGETS["rdd-release-version"] = ["version"]`; `needsText("version")` is true (PD-1).
- Availability follows the existing rule (FR-005).
- The server's dispatch re-reads the version's status from disk and refuses anything but `In Development` with the existing classes (PD-2). The prompt is the adapter's `commandPrompt("rdd-release-version", text)`.

**Placement (rewritten).** There is no place on the planet for the action and no `release-control` object.
- **The pill:** a foundation drawing `releaseTab(hub: Placed, ctx)` draws the dashed pill (the terminal placeholder's dashed outline and fill), upright, 16 px beyond the permit's right edge, 30 deep and 82 long, with the word "release" turned along it, lit when hovered or focused (`ReleaseButton.tsx`). It is `aria-hidden` and takes no pointer itself.
- **The button:** `CityWorld` lays a **native button** over the pill, positioned from the hub's placed rectangle in the frame the scene draws it, as it already positions the Story Actions Board from its slot. Pressing it opens the letter from the pill's middle; it never opens the hub document behind it. It is drawn only while the level is at rest (no turn or journey), like the board.
- **When:** only in the level of a version recorded `In Development` (`lifecycleOf`), on that version's hub. For `Released` or a status that is not a value there is no pill, and the level's caption says why: "No release action: v1 is recorded Released." or "No release action: v1's status cannot be read." (FR-005, as revision 2).
- **The entries' list** keeps a row for the action after the hub's row: "Release v2: action, starts /rdd-release-version, records a release already performed". It activates the same request. This is the keyboard path, as for every other action.
- The request is `{ command: "rdd-release-version", target: { kind: "version", path: "knowledge/ongoing/<v>" } }`. The action never changes its look for a pending, running or finished release (the Story v2/010 rule).

**The letter (`page/commands/composer.ts`, `PaperComposer.tsx`), as revision 2, with the variant decided:**
- `prefillOf` gives the version name (`v2`) for the `version` target, with the cursor after it.
- The two fixed lines stand **as a notice at the letter's head**, above the text (variant A):
  1. "This command records a release your team has already performed. Studio releases, deploys and publishes nothing." (FR-006);
  2. "Recorded for v2: 2 Stories not completed, 1 Release Blocker open, 4 Issues open." from `releaseFacts`, unknown said as unknown, never disabling Send (FR-007, OQ-1).

**The Story Actions Board** is unchanged.

### 2.5 Confirmed release and the release sequence (FR-008 to FR-011, S-8)

**Unchanged from revision 2:**
- A release is confirmed only by **adopted facts** (the state `CityWorld` adopts at rest); a dispatch, a terminal or agent ending, agent output or a new version folder never confirms it (FR-008).
- `ConfirmationTracker` (pure, in `versions.ts`): `lastKnown` updated only by value readings; the first reading only seeds; a new page starts empty. Its table:

| Sequence of readings for one version | Plays |
|---|---|
| first reading `Released` (EC-5, reload) | nothing |
| `In Development` → `Released` | once |
| `In Development` → unreadable → `Released` | once |
| `Released` → unreadable → `Released` | nothing |
| `Released` → `In Development` (EC-4) | nothing, redrawn as in development |
| `In Development` → folder moved away (EC-3) | nothing |

- **Batching:** the versions confirmed in one adoption form one batch and play one sequence; a batch that arrives while a sequence plays waits; waiting batches merge and are judged again when they play. Sequences never overlap. Every confirmation's final state is taken at its adoption: the permit, the words and the buttons change at once; only the pad's and the satellite's drawings follow the sequence (below).
**How the sequence ends: the persistent satellite is never misrepresented.** The persistent satellite stands for exactly one thing: what `latestRelease` gives (FR-013). The emerging satellite stands for the release just confirmed. The sequence therefore ends in one of two ways, decided by one rule, computed at the adoption from `latestRelease` before and after it:

> **The emerging satellite becomes the persistent satellite only if, after the adoption, the persistent satellite leads to a version of the batch.** Otherwise it **does not join** the persistent satellite: it fades into the distance, and the persistent satellite is redrawn in its new state without any movement that links the two. Its words always say where it leads.

| Case (`v1` released 2026-11-02 already; one batch) | `latestRelease` after | Sequence ends | Persistent satellite and words |
|---|---|---|---|
| `v2` confirmed, released 2026-12-13 | `v2` | the satellite becomes the persistent satellite | leads to `v2`. Caption: "v2 is recorded Released. The latest release is v2." |
| `v2` confirmed, released 2026-12-13, and `v3` already released 2026-12-20 (a release recorded late) | `v3` | the satellite fades into the distance | unchanged, leads to `v3`. Caption: "v2 is recorded Released. The latest release is still v3." |
| `v2` confirmed with the same date as the latest | `v1` and `v2` (a tie) | the satellite becomes the persistent satellite | its list now holds `v1` and `v2` (PD-8). |
| `v2` confirmed with no readable date (`Released: —` or invalid), `v1` dated | `v1`, `incomplete` | the satellite fades | leads to `v1`, with the words that "latest" may be incomplete. Caption: "v2 is recorded Released. Its release date cannot be read: the satellite leads to v1, the latest readable release date." |
| `v2` confirmed with no readable date, and no released version has one | `undetermined` | the satellite fades | the undetermined satellite (no version named; Ongoing's root). It is drawn appearing in place if it was absent, never as the emerging satellite. Caption: "v2 is recorded Released. The latest release cannot be determined." |
| `v4` (2026-12-10) and `v5` (2026-12-12) confirmed together | `v5` | **one** sequence; the satellite becomes the persistent satellite | leads to `v5`. Caption: "v4 and v5 are recorded Released. The latest release is v5." |
| `v4` and `v5` confirmed together, both older than `v6` (2026-12-20) | `v6` | one sequence; the satellite fades | unchanged, leads to `v6`, with the batch named in the caption. |

- **Batches that waited and were merged** (above) are judged again **when they play**, against the persistent satellite then. A sequence never shows a destination that the records no longer give.
- **No sequence plays for a change of the satellite that is not a confirmation** (a date edited by hand, a version folder removed): the satellite is simply redrawn (FR-011).
- The rule is pure (`versions.ts`, `sequenceEnd(after, batch)`), so every row above is a unit test (VC-04). The Sandbox played every row (its record panel: late, undated, tie, two together).

**The three stages (rewritten, S-8).** One tween of `SEQUENCE_MS` = 5,700 ms through the foundation's animator. `launchAt(t)` (pure, from `rocket.tsx`) gives, for each moment, the pad's state, the flight's progress, the previous satellite's opacity and whether the new satellite has arrived:

| Stage | Time | Pad | Sky |
|---|---|---|---|
| 1. Quiet | 0 to 0.9 s | the released version's rocket, its life stopped, the service arm drawing back; its label still names it | the persistent satellite as it was |
| 2. Flight | 0.9 to 4.5 s | empty, with no name | the rocket rises along a curve into the far sky (variant A), its trail only the part already flown; it vanishes with a small flash; the satellite emerges from that point and, if it joins, closes in on the persistent satellite's place while the previous one fades; if it fades, it fades into the distance |
| 3. Rise | 4.5 to 5.7 s | the next version's rocket rises out of the pad and its life returns; with no version in development the pad stays empty and no rocket is drawn | the new persistent satellite as the records give it |

- **A shortcut never shows one version and leads to another (D-3, PD-17).** The approved animation is kept; what changes is when the two shortcuts can be pressed. Each shortcut's button is **bound to what its drawing shows**: its accessible name and destination are those of the drawn version, and while the sequence is changing the drawing, the button is unavailable (`aria-disabled`, no pointer, its name followed by "(release being shown)"), with every other way of navigating still available (breadcrumbs, the entries' list, the way back, the city's journey).

| Stage | Pad drawing | Rocket's button | Satellite drawing (joining) | Satellite's button |
|---|---|---|---|---|
| before | `v2`, alive | "Go to v2 (in development)" | `v1 · latest release` | "Go to v1, the latest release…" |
| 1. Quiet | `v2`, still | unavailable | `v1 · latest release` | unavailable |
| 2. Flight | empty | none (nothing is drawn) | `v1` fading, the new satellite closing in | unavailable |
| arrival | empty | none | `v2 · latest release` | "Go to v2, the latest release…" |
| 3. Rise | `v3` rising | "Go to v3 (in development)" | `v2 · latest release` | as at arrival |
| with no version left in development | empty from stage 2 on | none | as above | as above |

  - **When the satellite does not join** (the fade endings of the table above), the persistent satellite is redrawn at the adoption in its new state, so its button stays available and changes at once with its drawing.
  - **A list already open** (several versions, or a tie) closes when the sequence starts and reopens nothing.
  - **Under reduced motion** the end state is drawn at once, so nothing is ever unavailable.
  - The longest unavailability is 4.5 s for the pad and the time until the new satellite arrives (at most 4.5 s from the start) for the satellite. Navigation itself is never delayed (NFR-5): only these two buttons wait for their drawings.
  - The rule is pure (`shortcutState(launch, records)`, in `versions.ts`): every row is a unit test (VC-08).
- **Where it plays: visible from anywhere (PD-4).** The sequence is drawn in a **persistent layer** over the world and under the windows and clouds, at the pad's place on the screen when the pad is in view (Ongoing's root), otherwise from a fixed lift-off place at the bottom left above the planet's rim, where the pad stands when the root faces the user. It takes no input and is `aria-hidden`; its words are said once in the caption's polite live region ("v2 is recorded Released. The latest release is v2.").
- **Under reduced motion** the tween calls its frame once with 1: the end state at once (NFR-1).
- **Failure:** the layer sits in its own `WorldBoundary` whose fallback is nothing. A thrown drawing ends the sequence and leaves the final state (NFR-5, AC-027).
- **Foundation, data-agnostic:** `world/objects/releaseSequence.tsx` (the flying rocket, trail, flash, emerging satellite, `launchAt`) and the pad and sky drawings of 2.6. They take phases and positions and name no version.

### 2.6 Version shortcuts (FR-012 to FR-017, S-5 to S-7)

**The rocket on its pad (rewritten).**
- **Where:** three places precede Ongoing's entrance sign in Ongoing's root level, as in Two cities: the fruit tree's (2.12), the rocket's, and one empty place, which makes the rocket stand twice as far from the sign as the first version on its other side (S-5, S-11). They are layout places only: the scene draws nothing for them, they take no pointer, they are not rows of the entries' list, and no scenery tree grows within 96 px of the tree's or the rocket's foot. `ongoing.ts` adds them to the root level's entries (ids `@ground/tree`, `@ground/rocket`, `@ground/space`, which no path can have, like `@action/`). So the tree and the rocket scroll, flip and travel with the root level, and Fundamental has neither.
- **Opening place:** Ongoing's root opens with the empty place in the middle (the rocket to its left, the sign and the versions to its right), as Two cities opens; a remembered position wins, as today.
- **Drawing:** a foundation drawing `padRocket(spot, names, pad, life)` (from `rocket.tsx`): a short, round rocket with a red nose on a pad with a gantry, upright along the ground's lean, shortened by the planet's turn like a building. Its label is the world's own label, lying along it and ending at its foot (`meadow.ts`'s `groundName`).
  - one version: its name (`v2`);
  - several: their count ("2 versions");
  - none: no rocket (the pad's place stays empty).
- **Alive (PD-13):** the service arm moving between three places on the hull, venting at the foot, a blinking beacon and a breathing porthole, as **declarative CSS animations** (`rocket.css`), stilled under reduced motion and not drawn while the pad is out of view. This is a new ambient animation of the kind Fundamental already allows (the factory's smoke, the beacon's lamp): it schedules no script frame.
- **Button:** `CityWorld` lays a native button over the drawn rocket while the root level is at rest and the pad is in view: "Go to v2 (in development)", or "Versions in development" opening a small list of "Go to v2", "Go to v3" with nothing preselected (PD-8). A wheel turned over it still scrolls the level. During a release sequence it follows 2.5's consistency table.

**The satellite (placement changed, rules unchanged).**
- Persistent: a layer over the world, not an entry; the same from either city and every level.
- Placed just under the top of the screen, at 70 % of the width (at most 90 px from the right edge). **Against Studio's title bar** (absent from the Sandbox) it stands below the bar's bottom edge, keeping its place relative to the sky (R-11).
- Content and words as revision 2: absent with no release; "Go to v1, the latest release (released on 2026-11-02, recorded)"; a tie opens a list; `incomplete` adds its words; `undetermined` names no version and goes to Ongoing's root. Its drawing carries a plate ("v1 · latest release", "latest release unknown").
- A native button over its drawing, in the tab order after the breadcrumbs, with Enter and Space; a Porthole cloud over it does not take it out of the tab order. During a release sequence it follows 2.5's consistency table.

**Distinct from the hub documents (FR-015, AC-014):** the hub is now a permit, so neither shortcut can be mistaken for it; their names begin "Go to"; they never open a document.

**Nothing is stored (FR-016, NFR-4):** both are derived from the adopted facts and the observed tree at each render.

**Where a shortcut takes the planet: one flip (rewritten, S-7).** A page hook `useQuickJump(nav, levelOf)` in `CityWorld` replaces revision 2's `routeTo` and `arrive`. Search results use the same hook (2.13); its target is a city, a path and, optionally, an entry to bring to the middle and select. **The foundation is not changed for it:** `useNavigation.go(path)` already turns from any level to any level of the same city in one flip (its direction from the paths' depths), and `reset(city)` already sets the planet on a city's root at once.
- A request is held until the planet is at rest (`atRest`, no turn, no journey). A new request replaces a waiting one; the latest wins, and nothing runs twice (EC-8).
- At rest, it is checked against the state then drawn:
  - the target's level is gone (renamed, removed, no longer a version): `go([])` to Ongoing's root, with "v3 is no longer there." (EC-7);
  - the target's contents are not known: Ongoing's root, the version folder centred and selected, with "v3 cannot be entered: contents not readable." (EC-7);
  - `undetermined`: Ongoing's root, nothing selected, "The latest release cannot be determined.";
  - in the other city: `reset("ongoing")` at once, then `go([v])`, one flip;
  - in Ongoing, elsewhere: `go([v])`, one flip; already there: nothing moves.
- The level opens at the scroll position that entering it gives (remembered for the page's life, otherwise its start), and no document opens (FR-014).

### 2.7 The read-only archive (FR-018 to FR-020, EC-6)

Unchanged from revision 2; Two cities reproduced its words (`ReleasedNotice.tsx`). The discard question's words are those of Two cities (last bullet of B).

The rule is **"from the moment Studio reads that status it saves nothing there"** (FR-019). Studio reads the status in two places, and each enforces the rule for what it does:

**A. The server: the authority on writes (PD-6).**
- `DocumentService` takes an optional injected check, `releasedVersion(path): Promise<boolean>`, wired in `run.ts` from `records.ts`'s `readVersionStatus` through `versionOfPath`. The `documents/` modules keep importing no filesystem or records module (the existing guard).
- **Open:** a Knowledge document beneath a version whose status reads `Released` **now** opens read-only with a new `ReadOnlyReason`, `"released-version"`. It is checked before the other read-only reasons.
- **Save and Recreate:**
  - inside the path's write queue, **immediately before** Core's `replaceIfUnchanged` or `createIfAbsent`, the status is read again from disk;
  - `Released` answers a new `CannotSaveReason`, `"released-version"`, and **nothing is written**;
  - so a save already under way when the release lands, but not yet at its check, is refused (EC-6).
- **Unknown is not `Released`** (BR-6). A status that cannot be read leaves today's behavior (editable), so current work is never blocked by an unreadable hub. A project with no record contract has no archive (EC-1).
- **Residual race (stated, not hidden; amendment 4).** The status check and the write are not one atomic step. A save or recreation that read `In Development` and then completed its write **after** the agent wrote `Released` lands in the released version.
  - The window runs from the status reading to the end of Core's conditional write: its re-read and comparison, the temporary file, the final check (repeated at most three times), the `rename` and the folder's flush. How long it lasts depends on the document's size, the disk and the machine's load.
  - **Its maximum is not known and is not claimed.** The earlier measurement of about 0.4 ms covered only the interval between Core's final check and its `rename`, which is one part of this window; it does not bound it. VC-14 reports the window's observed duration on the verification machine as a measurement, never as a bound.
  - The page is truthful about it: such a save is answered `saved`, and the page says the text was saved (2.7 B).
  - It is disclosed in `studio-documents` in these terms (section 6.4).
- **Test seam:** the existing document hold points (`DocumentHooks.control`) gain two named points, **before the archive check** and **after the archive check, before Core's write**, so that tests put a save exactly on either side of a release (VC-12). The shipped command never sets them.
- **Cost (amendment 4: measure first).** `readVersionStatus` reads the project's records through `readProjectRecords` (Story v2/009 measured a whole reading at 74 to 99 ms for 200 Stories). This adds one reading to each open, save and recreation. VC-14 measures it with the existing reader **before** any optimization is considered. Only if the measurement shows a cost the Product Owner finds unacceptable would a narrower Core reader be proposed, as a separate decision (R-3). No Core change is planned.
- **Fundamental and everything outside `knowledge/ongoing/<v>/` are untouched.** Terminals, external editors and other programs are not restricted (FR-019).

**B. The page: the transition for an open document (EC-6, AC-029).**
- `App.tsx` passes the adopted facts' `lifecycleOf(versionOfPath(openPath))` to the document controller. When it becomes `"released"`:

| Session state at the transition | What happens |
|---|---|
| clean, no edit | The document is reopened (`doc-open`) and the server's header now says read-only, `released-version`. The status reads "Read-only: v2 is recorded Released. Studio does not change released history; a terminal or another editor can." |
| unsaved text, no save in flight | The session enters **held** (below), as **unsaved**. |
| a save in flight | No new save is sent. The status says "Saving… v2 is now recorded Released." The page **waits for that save's answer** (bounded by the existing 15 s watchdog), then decides by the rows below. |
| the in-flight save answered `saved`, and the page's text is exactly the saved text | Nothing is held: the text **was saved**. The document is reopened read-only. Its status says "Read-only: v2 is recorded Released. Your last edits were saved." |
| the in-flight save answered `saved`, and the page has edits made after it | Held, as **partly unsaved**: "Your edits up to the last save were saved; the text after it was not saved." |
| the in-flight save answered `released-version` (or any refusal that wrote nothing) | Held, as **unsaved**. |
| the in-flight save answered `written-unconfirmed`, or no answer came (watchdog, connection lost, Studio stopped) | Held, as **outcome unknown**: "Whether your last save was written is not known." It is **never** said to be unsaved. The existing "written, not confirmed" words are kept for `written-unconfirmed`. |
| gone (No longer on disk) beneath a released version | **Recreate with my version** is not offered. The server refuses it too, so a document the release moved away is never recreated there. |

**The held state (PD-7, clarified by amendment 5):**
- Autosave, Save now and the retry schedule stop for good. A save answer that arrives later is still applied to what the page knows, as today.
- The editor becomes read-only, so the text stays **visible, selectable and copyable** (no clipboard access is added).
- The status says "Read-only: v2 is recorded Released." and then exactly one of the three statements above:
  - **unsaved**: "Your edits were not saved. They are kept here until you discard them."
  - **partly unsaved**: the sentence of its row;
  - **outcome unknown**: the sentence of its row.
- **What decides the words.** The session already holds three facts: the text last **confirmed** saved (the base of its last `saved` answer), the text on the page, and the outcome of each save. "Not saved" is said only of text that differs from the last confirmed saved text after a known outcome. Text that a `saved` answer confirmed is never called unsaved.
- One explicit action, **Discard my text**, asks for confirmation and then reopens the disk version.

- **Held is permanent for that session (PD-7, approved).** If the status later returns to `In Development` (EC-4), the held text is **still never saved automatically**: it waits for the user to copy it and discard it. A clean document reopens editable.
- **How the window closes when text is held (EC-6).** The close control and navigation to another document no longer "stay open" with no way out. They ask "Discard your unsaved text and close?" with **Discard and close** and **Keep it open**. Only the first discards. Closing the tab keeps the browser's existing confirmation. Studio stopping keeps the held text visible, as today.
- **Unchanged:** reading, Preview, Source, links and navigation of every document of a released version (FR-018, AC-017), and the existing words of the other read-only reasons.
- **The discard question** (Two cities): **Discard my text** asks "Discard your unsaved text and show the file as it is on disk?" with **Discard my text** and **Keep it**.

### 2.8 What Studio writes (FR-020)

**Nothing new is written.** The shortcuts, the tracker, the held text and the sequence are page memory only. The release is written by the agent in its terminal. The server's archive guard only refuses writes.

### 2.9 The Sandbox case (FR-021, FR-026)

Done: iteration 1, approved, every concept's decision recorded (Sandbox `Completed`). The case stays at `apps/sandbox/src/experiments/v2/011-version-release-and-archive/` and Two cities keeps its copy of the scenario; both stay mock-only (NFR-6). **Neither is production work and neither is changed by Implement**, except for the compile-only adjustments of 2.3 (`rocketUnit`) and 2.10 (removed drawings), which keep the Sandbox's typecheck and tests passing. Production copies the approved drawings and logic and never imports the Sandbox. Once production draws the chosen objects, the gallery's `chosen.tsx` override is redundant; removing it is Sandbox housekeeping for the Product Owner to ask for, not part of this Story.

### 2.10 The redrawn objects (FR-027, S-3)

**The direction:** folders are buildings and files are flat documents; symbolism stays subtle and subordinate to the whole (the Product Owner's words in the notes). Each chosen drawing **replaces** the foundation's earlier drawing of the same kind; the earlier drawings are **deleted**, not kept as alternatives.

| Object (recognition unchanged) | Kind (identifier kept, PD-10) | Earlier drawing, removed | Chosen drawing (Sandbox file) | State it shows |
|---|---|---|---|---|
| version folder | `headquarters` | the earlier headquarters | AT&T-like headquarters (`headquartersBuilding.tsx`) | none |
| version hub | `version-craft` | hub rocket, hub satellite | stamped permit (`versionHubBoard.tsx`) | in development, released, not recorded |
| Story hub | `control-console` | control console | inspection card, six stamped boxes (`storyHubBoard.tsx`) | the six stages; not recorded |
| plan | `drafting-station` | drafting station | blueprint drawing sheet with a title block (`planBoard.tsx`) | none |
| sandbox notes | `glass-laboratory` | glass laboratory | sketch on a wooden easel (`sandboxEasel.tsx`) | none |
| tasks | `tasks-station` | deep checklist station | flat checklist station (`tasksBoard.tsx`) | one box per parent slice, at most 15 rows (the 15th stands for the rest, as today); "Not recorded" |
| implementation log | `implementation-journal` | journal on a workbench | open book (`journalBoard.tsx`) | none |
| reconcile document | `acceptance-certificate` | deep certificate | large seal (`certificateBoard.tsx`) | accepted, awaiting approval, nothing yet |
| Issues registry | `notice-board` | deep notice board | flat board, notes following the count (`issuesBoard.tsx`) | the open count, or a dash |
| Release Blockers registry | `warning-beacon` | beacon tower | flat beacon (`blockersBoard.tsx`) | open with "2 OPEN BLOCKERS" (singular for one), none open (quiet, never green), unknown |
| `fixes` folder | `repair-workshop` | repair workshop | shop with an awning (`repairShop.tsx`) | none |
| a fix workspace folder | `repair-bay` | repair bay | patched house, the problem's number on the plaster (`patchedHouse.tsx`) | none |
| Fundamental's `show-runners` | `observation-tower` | observation tower | building with a lookout deck (`lookoutBuilding.tsx`) | none |

**Unchanged:** the entrance signs, the Stories factory, Story construction sites, the spec's target monument, Story 000's cargo terminal, the actions (launchpad, ghost building, unbuilt workshop), the generic building and billboard, the file marker.

**What the foundation's objects need:**
- **Framed documents are raised.** Every redrawn file except the easel stands raised by 40 px (in the object's frame) on two stays, where a billboard's panel begins, clear of the scenery trees (`chosen.tsx`'s `raised`). The easel stands on its own legs. The shared framed paper (`paper.tsx`: 112 by 62, its inner rule) moves with them.
- **States the objects gain** (the catalogue validates each, a malformed value counting as no information, as today):
  - `control-console` gains `story?: string`, the Story's name without its number, taken from the hub's file name by `ongoing.ts`. The card shows it up to 50 characters and cuts it with an ellipsis beyond, the complete name staying in the title and the accessible name; the card widens (112 to about 170), never taller.
  - `warning-beacon` gains `open?: number`, passed by `beaconOf` **only when the count is exact** (a valid registry with no unknown rows). With unknown rows and at least one open, the beacon is open with no number, and the words keep saying "open: at least 2 (recorded)" (PD-12).
- **Labels (`labels.ts`).** `labelSpot` gains an optional length, so that a label can lie between two heights of its building:
  - headquarters: between the arch's top and the crown;
  - lookout: between 22 px and the deck;
  - repair shop: above the awning and below the sign; the shop is never built so short that the name would run over its sign;
  - patched house: the folder's name without the problem's number, which is on the plaster.
  - The construction site keeps its spot beside the building. The earlier spots for the tower and the bay go with their drawings.
- **Layout:** none. The Sandbox drew every chosen object in today's slots, with today's layout values; the taller frames (62 to 76 px against a billboard's 34) and the easel's legs (about 92 px across) were accepted there as drawn (R-12).
- **Ambient animations:** the flat beacon keeps a declarative lamp pulse when open, drawn only when reduced motion is off, as today's beacon.

**The planet's texture (D-1).** Two cities draws faint meadows and specks fixed on the sphere (`planetTexture.tsx`), so that a flip, a scroll and the journey are seen as the planet moving. Production has none today; it is added to the foundation's look:
- `world/look/planetTexture.tsx`: the features and their orthographic projection, drawn inside the terrain layer, tilted with the corner planet (`CORNER_TURN`), with the approved strength (1) and the daylight's tint.
- `world/motion/useOrientation.ts`: the sphere's orientation, advanced by each change of the navigation's `spin` (a flip) and `parallax` (a scroll or the journey), with the frame key that tells a flip, a live change and a level apart, as in Two cities. It is pure arithmetic on what the navigation already gives; it schedules nothing and stores nothing.
- Under reduced motion the texture simply follows the planet's end positions.

### 2.11 The way back on the screen's edge (FR-028, S-9)

- The foundation's `BackSigns` (in `world/scene/BackRoad.tsx`) stands each level's way back on the planet. It is **replaced** by the edge-mounted sign of `EdgeBackSign.tsx`: a sage street-sign board with "BACK" and the parent level's name, held by two poles coming out of the screen's left edge, 128 px above the bottom.
- It moves with the turn: the sign of the level being left slides back into the edge and the new one slides out, each out of sight by the middle of the flip (`out = 1 − |az| / (flip/2)`, smoothed). Under reduced motion the turn is one step, so the sign is simply there or not.
- Accessibility is kept: a button named "Back to <level>", reachable by keyboard, disabled while the planet moves; hovering lightens the face only, keeping the lettering's contrast.
- The road (`BackRoads`) is unchanged.
- It applies to both cities and every level, Fundamental included (it is the foundation's sign).

### 2.12 Working Tree Review (FR-022, FR-023, FR-029, BR-4)

**Prerequisites, met:** the `AGENTS.md` §6 amendment (0.7, applied 2026-12-14) and PD-16 option A (approved 2026-12-14).

**What the user sees (Two cities, S-11).** The fruit tree stands first on Ongoing's root ground: a tended tree in its own stone bed, one red fruit per changed file up to eighteen and a basket for the rest, a cloud with "?" when the state is unknown. Its label is the world's own label: "clean", "4 changes", "changes unknown", "no Git repository" or "Git not available". Pressing it opens the review window (variant A): the summary line ("4 files: 3 changed, 1 added, 0 deleted") with **Discard Changes…**, the list (M, A, D marks; a deleted file struck through) beside the difference of the selected file. The window is the foundation's `FloatingWindow` with its title bar, like the document window.

**Server: one module, `server/workingTree/`, the only place Studio runs Git.**
- **The executable.** Studio uses the user's own Git:
  - it is found on the `PATH` Studio was started with, resolved to its real absolute path, and run directly, never through a shell;
  - **a Git that lies inside the project is refused** (`unknown`, `refused`): a `git` in the project's `node_modules/.bin`, which `npx` puts first on the `PATH`, is never run;
  - on macOS, when the one found is the system's `/usr/bin/git` stub and the Command Line Tools are not installed, Git counts as **not available**. This is checked by the presence of their directory, without running anything, because running the stub would open the system's installation dialog.
- **Seven fixed argument vectors.** The project's root is the working directory. Every path is passed after `--`, relative to the project, as a literal pathspec (`--literal-pathspecs` on every run). No other subcommand exists in the code (guard VC-24).
  1. **Repository:** `rev-parse --show-toplevel`. The top level's real path must be the project's root or one of its ancestors; a `core.worktree` elsewhere gives `refused`.
  2. **The names of configured programs:** `config -z --name-only --get-regexp <one fixed pattern>`. It lists the names of every `filter.*` and `hook.*` key and of `extensions.partialClone` and `remote.*.promisor`, from every configuration scope. Only names are read, never values.
  3. **Status:** `status --porcelain=v2 -z --untracked-files=all --no-renames --ignore-submodules=all -- .`, so only the project's paths are read, even when the repository is larger.
  4. **Filter attributes:** `check-attr -z --stdin filter`, with the listed paths on its input. It runs only when a filter driver is configured.
  5. **Difference of a tracked file:** `diff --no-color --no-ext-diff --no-textconv --ignore-submodules=all HEAD -- <path>`. In a repository without a commit, `--cached` takes the place of `HEAD`.
  6. **Discard of tracked files:** `restore --source=HEAD --worktree -- <paths>`. Only the working tree is written; the index is not an operand.
  7. **Discard of added (untracked) files:** `clean -f -q -- <paths>`, never with `-d`, `-x` or `-X`.
- **No program other than Git runs** (PD-16, FR-029; the evidence is in 0.2).
  - **Every run:**
    - **Environment:** no `GIT_*` variable inherited from Studio's own; `GIT_TERMINAL_PROMPT=0`, `GIT_OPTIONAL_LOCKS=0` and `LC_ALL=C` set; standard input closed.
    - **Options:** `-c core.fsmonitor=false -c core.hooksPath=<an empty directory of Studio's own> -c core.quotepath=false`.
    - **Configured programs switched off by name,** using run 2's list. Command-line configuration overrides every other scope:
      - each filter driver: `-c filter.<name>.clean= -c filter.<name>.smudge= -c filter.<name>.process= -c filter.<name>.required=false`;
      - each configuration-defined hook: `-c hook.<name>.enabled=false`.
    - **Limits:** the run is ended after 10 s or 8 MiB of output, with the result `unknown`.
  - **The user's Git configuration is never modified:** the switching off exists only in the arguments of Studio's own runs.
  - **Fail closed:** if run 1, 2 or 4 fails, times out or gives output Studio cannot parse, the reading is `unknown` and no status, difference or discard follows on it; a discard whose re-check (step 2 below) cannot complete is refused with nothing changed.
  - **A configuration Studio cannot switch off exactly is refused** (`unknown`, `refused`), and nothing runs after run 2:
    - a name the `-c` form cannot carry (one holding `=` or a control character);
    - more than 64 names;
    - a partial clone (`extensions.partialClone` or a promisor remote), whose reads can fetch from a remote.
  - **Changes inside submodules are not looked into** (`--ignore-submodules=all`), and the window says so.
- **Status reading** (`status.ts`, pure parsing of the `-z` records):
  - **Kinds:** each entry becomes `changed` (modified or type changed), `added` (untracked, or added to the index), `deleted`, or `changed` with `conflicted: true` (unmerged). Each entry also carries `staged: true` when anything of it is staged in the index (EC-18).
  - **Protected names are dropped** before anything leaves the module. A changed `.env` is neither listed nor counted, following Studio's existing rule: never reveal a protected file's existence.
  - **Cap:** at most 2,000 entries are listed. The total is still counted, and the window says how many are not listed (EC-11).
- **Which files a discard may touch** (`eligibility.ts`, pure; decided for every window reading). A listed file is **discardable** only if all three hold:
  - it is one of these two kinds:
    - an untracked file, which run 7 deletes;
    - a tracked file whose index equals `HEAD` (status `X` is `.`, the same mode and object in both, not marked as intended to be added), whose `HEAD` mode is a regular file (`100644` or `100755`), and whose working-tree change is a modification or a deletion. Run 6 restores it;
  - it has no `filter` attribute naming a configured driver (run 4);
  - Core's `readExact` reads it as a regular file within the project, within the bounds, or reports it `absent` for a deletion.

  Every other listed file is **kept**, with its reason: `staged` (anything staged, including a file staged and then changed again), `conflicted`, `link` (a link, or a path through one), `not-regular`, `filtered`, `too-large` or `unreadable`.
- **The snapshot.** Each window reading gets an identifier. For every discardable file it records:
  - the status record (codes, modes and object names);
  - the filter attribute;
  - the **content identity**: the SHA-256 of the exact bytes read by Core's `readExact` (0.3), or `absent`.

  It also records run 2's list of names. Size and times are not recorded. The tree's own readings, for the root's label, read the status only and no content.
- **States:**
  - `clean`;
  - `changes`, with the entries, the total, the snapshot and the time read;
  - `unknown`, with a reason: `no-git`, `not-a-repository`, `refused` (Git's ownership check, a Git inside the project, a repository outside the project's ancestors, a configuration Studio cannot switch off, a partial clone), `timeout` or `failed`.

  A repository with no commit yet is read normally: every file counts as added (EC-14).
- **Differences** (`diff.ts`):
  - **A tracked file:** Git's unified difference, sent as lines.
  - **An added file:** its content, read through Core's contained reader (the document workspace's text rules: UTF-8, no link, at most 1 MiB) and shown as added lines.
  - **Said in words, never shown:** a binary file (Git's binary marker, a NUL byte or invalid UTF-8), a difference over 256 KiB or 4,000 lines, a file gone since the reading (EC-13), a `link`, and a `filtered` file ("Git converts this file with a filter program that Studio does not run. Review it in a terminal.").
- **Discard** (`discard.ts`). It acts only on a `tree-discard` that names the snapshot and **the exact list of paths the confirmation showed**:
  1. **Refused at once** if the snapshot is not the latest window reading given to this page, if the paths are not exactly its discardable files, if a conflicted file is listed (EC-16), or if nothing is discardable.
  2. **Checked again:** runs 2, 3 and 4 and the `readExact` reads are repeated. **Any difference refuses the whole discard, with nothing changed** (EC-15), and the page shows the new reading. A difference means, for a named file, a change in its status record, staged state, filter attribute, content identity or presence, or any change in the configured names.
  3. **Discarded:** the tracked files are restored (run 6), then the added files deleted (run 7), in batches of at most 100 paths.
  4. **Read again:** the new state is returned. If a batch failed, the answer names the files that are already discarded and those that may be, and shows the new reading (partial completion, accepted in E-6; never "nothing changed").
  - **Never touched:** a file not displayed (beyond the 2,000), a protected name, a kept file, anything staged in the index, or a path outside the project. Git's own checks add a second barrier: `restore` refuses a path beyond a link, and `clean` never removes a tracked or ignored file.
  - **Not closed:** the instant between step 2's last check and Git's own write. A file written by another program in that instant is discarded. This is stated and disclosed like the document save's instant (6.4, R-16).
- **When Git runs** (PD-14). Only when the page asks, and the page asks only:
  - (a) when Ongoing's root comes to rest in view, at most once every 5 s;
  - (b) when the review window opens;
  - (c) when the review window's **Refresh** is pressed;
  - (d) when the page becomes visible again while the root or the window is shown;
  - (e) when a terminal's program ends while the root or the window is shown;
  - (f) when a discard is confirmed.

  There is no polling, and nothing runs at Studio's start. The tree's label and the window say when the state was read ("read 14:02").
- **Authorization:** every `tree-*` message needs the terminal capability, as every document operation does. A page of another origin, or a program that only holds the session cookie, cannot read differences or discard.
- **Failure isolation (BR-4, E-1, AC-035):** every failure of Git ends as a state of the tree and the window, and nothing else. This covers Git missing, refused, timed out or failed, and a failed discard. Only `tree-*` messages call the Git runner. Studio's start, the observation, records, documents, terminals, commands, releases and search never wait for it or use its result.
- **Nothing else changes:**
  - No index entry is staged or unstaged. No reference, configuration, stash, hook or remote is touched.
  - VC-20 compares, before and after every operation: `.git`'s references, `HEAD`, configuration, stash and logs; and the index's entries (`ls-files --stage`). Git may refresh the index's cached file times.
  - No network is used: Git is never asked to contact a remote, and partial clones are refused.

**Page:**
- `page/workingTree/controller.ts`: the requests and answers, the latest-wins sequence numbers, the snapshot shown, the confirm state; pure state, tested with a fake channel.
- `page/workingTree/ReviewWindow.tsx`: the window of Two cities (variant A: list beside the difference; stacked below 720 px). Each row carries its marks in words: M, A or D; "staged"; "conflicted"; "link"; "filtered". When Studio does not look into submodules, a standing line says "Changes inside submodules are not reviewed."
  - **Discard Changes…** opens the confirmation in the window. It **names every file** before anything happens:
    - the heading: "Discard 3 changes? Studio keeps no copy.";
    - "Restored to the last commit:" with each path;
    - "Deleted:" with each path;
    - "Kept, not discarded:" with each path and its reason (for example "staged", "filtered", "link");
    - "N changes not listed are kept", when more than 2,000 exist.

    The list scrolls and is never shortened. **Discard** sends exactly the named paths; **Keep my changes** has the focus.
  - When nothing is discardable, **Discard Changes…** is unavailable, with the reason in words.
  - The confirmation also says, in one line: "If another program changes one of these files while it is being discarded, that change is discarded too." (the accepted race, E-6).
  - A refused discard is said in words. A partial discard says "Some files were discarded before an error stopped Discard Changes", names them as the new reading shows them, and the list becomes the new reading.
- The tree's drawing (foundation, data-agnostic): `fruitTree(spot, { fruit, more, unknown }, theme, lit)` from `sky.tsx`, upright on the ground, shortened by the turn, its label the world's label. A native button over it: "Review changes: 4 changes (read 14:02)", "Review changes: working tree clean", "Review changes: no Git repository here", "Review changes: working tree cannot be read (<reason>)".
- Without a record contract (EC-1) the tree still stands and works: it does not depend on the records.

### 2.13 Knowledge Search (FR-024, FR-025)

**What the user sees (Two cities and the gallery, S-11).** A kite with four coloured panels, a magnifying glass and a tail flies high in the top-left corner, in every city and level. Pressing it makes that kite fly to the middle of the sky and grow into the **square sail**, a quarter taller than wide (850 ms open, 650 ms closed, the case's curve), its colours staying in the corners; the form fades in at the end. The form: the search field, the checkbox "Also search inside Markdown documents", a count line, and ruled result rows, each with its icon in the world's own shapes (a building for a folder, a billboard for a document, a billboard with a marked line for words in a document), the name with the matched letters marked, a kind tag (FOLDER, DOCUMENT, TEXT), the path, and for words the line they were found in. Escape or the close button folds the sail back into the kite and returns the focus to it. Choosing a result moves the planet and leaves the sail open.

**Server: `server/search.ts`, read-only.**
- `search` (page to server): `{ seq, query, contents }`. The query is 1 to 200 characters, matched **literally and without regard to letter case** (no pattern syntax); a blank query is not sent.
- **Names** come from the observation's current model of `knowledge/` (folders and documents, never content), which already applies Studio's containment and protected-name rules. Every folder name and every Markdown document name that contains the query is a result.
- **Contents**, only when `contents` is true: each Markdown document of the model beneath `knowledge/` is read through Core's contained reader with the document workspace's rules (never through a link, never a protected name, never outside `knowledge/`, valid UTF-8, at most 1 MiB). A document with a matching line gives one `text` result: its first matching line (cut to 200 characters around the match) and how many lines match.
- **Bounds (PD-18):** at most 5,000 documents and 64 MiB read and 2 s per search, at most 200 results returned with the total counted; a newer `seq` from the same page cancels the older search. A search stopped by a bound, or run while the observation is not current, answers `partial` with the reason, and the window says so (EC-17).
- **Nothing is written, stored or indexed:** each search reads afresh; no cache outlives the request.
- **Authorization:** the terminal capability, as documents (contents are document content).
- The observation itself is unchanged and still reads no content: the content reading belongs to search alone, and is disclosed as such (6.4).

**Page:**
- `page/search/controller.ts`: debounced requests (250 ms after the last keystroke), latest-wins, results and their words, pure state.
- **Where a result goes** (`targetOf`, pure, with `useQuickJump`):
  - a folder of either city that holds something: inside it, in one flip;
  - an empty or unreadable folder, a document, or words in a document: the level where it stands, in one flip, the entry brought to the middle and selected;
  - a document outside both cities (for example `knowledge/GLOSSARY.md`): it opens in the document window and the planet stays;
  - a folder outside both cities: the words "It stands in neither city." and the planet stays;
  - a result that has gone since: "<name> is no longer there." (EC-12).
- **Drawings and motion (foundation, data-agnostic):** the kite (`searchKite`), the square sail (`squareSail`, from the gallery's `squareSail.tsx`) with its open and fold tween through the animator (reduced motion: one step), and the three result icons (`resultIcons.tsx`). The sail is a frame; the page puts its form inside. It is not resized or moved by the user (as approved), and is bounded by the viewport.
- The kite's native button: "Search knowledge". It stays in the tab order under the clouds.

## 3. Database and persistence

**None.** There is no database, account, browser storage, index or new file of Studio's. The document save path gains a refusal (it writes less, never more). The only new change Studio can make to the project is the confirmed **Discard Changes** of 2.12, which restores or deletes exactly the files it showed, through Git. `.rdd/local.json` is unchanged.

## 4. Protocol changes

All changes travel on the existing authenticated channel. No HTTP route is added. The new messages need the terminal capability, as document messages do.

| Message | Change |
|---|---|
| `records` (server to page) | each version gains `released`: a date, `null` or `{ no }` (2.1) |
| `commands` | lists `rdd-release-version` with its availability (the existing shape) |
| `preview` and `dispatch` (page to server) | accept `rdd-release-version` with a `version` target (exact keys, a 3-segment path) |
| `dispatch-result` | no new class: `version-not-in-development` and `version-unreadable` are reused |
| `doc-content` header | `readOnly` may be `"released-version"` |
| `doc-cannot-save` | `reason` may be `"released-version"` (save and recreate) |
| **`tree-read`** (page to server), new | `{ seq, window }`: a window reading also decides which files a discard may touch and records the snapshot; the tree's own reading reads the status only |
| **`tree-state`** (server to page), new | `{ seq, at, state }`: `clean`; `changes` with `{ snapshot?, total, files: [{ path, change: "changed" \| "added" \| "deleted", conflicted, staged, discard?: "restore" \| "delete" \| { keep: "staged" \| "conflicted" \| "link" \| "not-regular" \| "filtered" \| "too-large" \| "unreadable" } }] }` (at most 2,000 files; `snapshot` and `discard` on window readings only); or `unknown` with `reason: "no-git" \| "not-a-repository" \| "refused" \| "timeout" \| "failed"` |
| **`tree-diff`** / **`tree-diff-result`**, new | `{ seq, snapshot, path }` / `{ seq, path, diff }` with `lines`, or `binary`, `too-large`, `gone`, `link`, `filtered`, `failed` |
| **`tree-discard`** / **`tree-discard-result`**, new | `{ snapshot, paths }` (exactly the confirmation's named paths) / `discarded` with `{ restored, deleted }`; `refused` with `reason: "changed-since" \| "conflicted" \| "not-latest" \| "not-exact" \| "nothing" \| "unknown"`; `failed` with `partial: true`; each followed by a new `tree-state` |
| **`search`** / **`search-result`**, new | `{ seq, query, contents }` / `{ seq, results: [{ path, kind: "folder" \| "document" \| "text", match: [start, end], line?, lines? }], total, partial?: "bounds" \| "not-current" }` |

The page's validators are extended in the same slice as the server, so neither side ever meets an unknown term; an unknown term stays "does not fit, not adopted". Paths are project-relative, validated like document paths (no `..`, no control character, no protected name).

## 5. User interface

| Surface | Change |
|---|---|
| Ongoing root | the fruit tree, the rocket on its pad and an empty place before the sign; every version folder the headquarters, with its status in its words; the caption keeps "In development: v2." |
| A version's level | the stamped permit; for In Development, the "release" pill on its right edge and its list row; otherwise the caption's reason |
| Every level | the redrawn objects of 2.10; the planet's texture; the way back on the screen's left edge |
| The sky | the persistent satellite under the top edge; the kite in the top-left corner; the release sequence over the world |
| The letter | for `rdd-release-version`: the version name pre-filled, the notice at its head with the two lines |
| The document window | the `released-version` read-only words; the held state with **Discard my text**; the close and navigation question while text is held |
| The review window (new) | the summary, the list beside the difference, Refresh, **Discard Changes…** and its confirmation |
| The square sail (new) | the search form and its results |
| The caption | "v2 is recorded Released. The latest release is v2." once per batch; the quick jump's fallback sentences |

**Accessibility (NFR-2):** every new control is a native button, field, checkbox or list row with a name in words; every state is said in words; nothing is told by colour or motion alone. The review window and the sail keep the focus inside while open and return it to the tree or the kite when closed.

**Reduced motion (NFR-1):** the sequence, the one-flip arrival, the way back, the permit's change and the sail's growth reach their end in one step; the living pad, the beacon's pulse and every other ambient animation stand still.

**Themes and seasons (NFR-3):** every new and redrawn drawing, the review window and the sail are rendered in both themes and four seasons by static-markup tests, with contrast computed from the foundation's tokens (VC-07, VC-21, VC-23).

## 6. Cross-cutting requirements

### 6.1 Constitutional invariants (`AGENTS.md` §6)

| Invariant | How it is satisfied |
|---|---|
| Local-first | No network request, service or account (NFR-4). Git is never asked to contact a remote (no `fetch`, `pull` or `push` exists in the code). |
| Version control independence | **Amended 2026-12-14 (0.7).** Only `server/workingTree/` runs Git, only the seven fixed commands, only on request (2.12), and no program other than Git runs (PD-16); Git's absence or any Git failure affects only the tree and the review window (AC-035); every other part of Studio, the CLI and Core uses none and behaves the same without it (VC-24, AC-033). The existing `git` tripwires of the CLI and Studio suites stay and keep passing, since no other operation calls Git. |
| Methodology authority | Studio does not enforce the release; the read-only archive is a Studio editing policy (OQ-2); recorded facts inform and never disable Send (OQ-1). The working tree's state is Git's report, not a methodology state. |
| Filesystem truth | Every drawn state is recorded or reported, never inferred; unknown is never drawn as released, in development, clean or zero (BR-2, BR-6); the blockers' number is drawn only when exact; the tree says when it was read; a partial search says it is partial. |
| Knowledge integrity | The archive guard only prevents writes. Held text is never discarded silently (FR-019). **Discard Changes** changes the user's files only after a confirmation that names every file it affects and keeps; never a staged change, an undisplayed or protected file, or an unsafe path; and refuses if anything it names changed since, by content identity (FR-023). |
| Agent independence | The agent is started through the existing adapter. |
| Shared Core | Records, document contents for search, added files' contents and the discard's content identities are read only through Core's contained readers (`readExact`, 0.3). Git is a Studio-only capability: neither the CLI nor Core uses it, so nothing is duplicated. |
| Project isolation | Git's status and discard are limited to paths within the project (`-- .` from the project's root, `--literal-pathspecs`, the top level checked, every discarded path read by `readExact` under `O_NOFOLLOW_ANY`, submodules not looked into); search is limited to `knowledge/`; protected names are never listed, read or shown by either. |
| Sandbox isolation | Drawings and logic are copied into production, never imported; production names no Sandbox path (existing guard). |
| Distribution integrity | The package gains only production page and server code. No Git library is added: Studio runs the user's own Git. |

### 6.2 Data declaration

| Data | Classification and rationale |
|---|---|
| version status and release date (C2, C6) | Project records already read by Studio; the date is newly sent to the page. No personal data. |
| the open Release Blockers count, the Story's name | Already on the page; now also drawn. |
| the letter's text for `rdd-release-version` | As every command text (Story v2/010): memory and the agent's process arguments only. |
| held document text | Page memory only. |
| **the working tree's file list and differences** | **New:** project file names and content (of any project file, not only Knowledge, except protected names) sent to the page of the same session over the authenticated channel, in memory only, never stored. They may contain anything the project holds; protected names are excluded by name only (the content of other files is not scanned), as for documents. |
| **search queries and results** | **New:** the query (memory and the channel only) and lines of Knowledge Markdown documents, as for documents. |

### 6.3 Obligations that do not apply

- **Product Methodology:** empty. **Show-Runners:** not configured. **Known Behavior:** none applies.
- **Issues and Release Blockers:** none is registered or changed. `RB-001` (and `RB-002`, which the new windows also fall under: no browser verification beyond the by-hand scenarios) and every open Issue stay as they are. `Q-015` is adjacent and unchanged.
- **Mobile, simulator, offline sync:** not applicable.

### 6.4 Registries, distribution and records

- **Required disclosures** (`tools/distribution/contract/required-disclosures.json`, with their statement tests), changed in the implementing slices (NFR-7, AC-028):
  - `studio-records` (slice 1): adds the release date, and says that the number of open Release Blockers (not only whether one is open) is shown;
  - `studio-documents` (slice 6): adds the read-only archive and the residual race without a bound; (slice 8) its sentence "Studio keeps no copy of earlier versions and uses no version control" becomes true of documents only: "the document workspace keeps no copy of earlier versions and uses no version control";
  - **`studio-working-tree`, new** (slice 8): Studio runs your installed Git, on your request, to list the changes of the project's paths and show their differences. Before Discard Changes it names every file it will restore or delete and every listed file it keeps. It never discards a staged change, a file it did not display, a protected name, a link or a file changed since it was shown (checked by content), but it does not close the instant between its last check and Git's action: a change another program makes in that instant is discarded too. If Git fails during a discard of several files, some may already be discarded; Studio says which. Studio keeps no copy, and a deleted added file cannot be recovered through Studio. Studio switches off, for its own Git runs, every program that Git's configuration names (content filters, hooks, file-system monitors, external difference and text-conversion drivers), so a file that needs a filter is shown without a difference and never discarded. It refuses a Git found inside the project and a partial clone, and does not look into submodules. It never commits, pushes, pulls, fetches, branches, merges, rebases, stashes, tags or changes configuration. Protected names are neither listed nor shown. Without Git, outside a repository, or when Git fails, the tree says so and nothing else changes;
  - **`studio-search`, new** (slice 9): search reads the names Studio already observes beneath `knowledge/` and, only when you ask, the content of its Markdown documents, read-only, never through a link, never a protected name, never outside `knowledge/`, each at most 1 MiB, within the stated bounds; nothing is stored or indexed; a stopped search says it is partial;
  - `studio-observation` and `studio-terminal`: re-read; the observation itself still reads no content, and its statement stays true.
- **Help:** `rdd studio --help` lists no commands; re-read at implementation.
- **Inventory:** new page and server modules are bundled; no inventory entry. **Distribution guard:** the package's check for executed programs, if it lists them, gains the user's `git` (to be found at implementation; none is shipped).
- **Record contracts, methodology, Skills:** unchanged. **`AGENTS.md`:** the amendment of 0.7, applied on 2026-12-14; nothing else.
- **`tests/status/TEST-STATUS-by-hand.md`:** the by-hand results are recorded there at Implement.
- **Page size:** measured at Reconcile.
- **Fundamental** is updated only at Reconcile (section 11).

## 7. Verification

### 7.1 Automated verification contracts

| VC | Layer | Contract |
|---|---|---|
| **VC-01** | Unit (server `records`) | As revision 2: `released` as the date, `null` for `—`, the reason class for missing, invalid and ambiguous; no annotation on the wire. |
| **VC-02** | Unit (page `facts`) | As revision 2: `released` accepted only as a valid date string, `null` or `{ no }`. |
| **VC-03** | Unit (page `versions`) | `lifecycleOf` for every status, reason, `pending`, `unsupported` and `failed`. `activeVersions` with zero, one or several. `latestRelease`: none; one; a lower-numbered version released later; ties; some undated; none dated; dates only from observed version folders. `releaseFacts`: known, at-least and unknown, never 0 for unknown. |
| **VC-04** | Unit (page `ConfirmationTracker` and `sequenceEnd`) | As revision 2: every row of 2.5's tracker table and of the ending table; batches, waiting, merging and judging at play; a reload plays nothing; a new folder alone plays nothing; a satellite change that is not a confirmation plays nothing. |
| **VC-05** | Unit (page `ongoing`) | The `version` row gives `headquarters` with **no state** and the three sets of words (with and without a readable date). The `hub` row gives `version-craft` with `in-development`, `released`, or **no state for an unreadable status** (permit not recorded), with today's words. The beacon's object carries `open` only when the count is exact; at-least counts carry none and keep their words. The Story hub's object carries the Story's name without its number. The two ground places precede Ongoing's sign at the root and nowhere else, and are not list rows. The Release action's row stands after an `In Development` hub only; for `Released`, another word, unreadable, no contract and not read it is absent with the caption's reason. Every other recognition row is unchanged (AC-003). |
| **VC-06** | Unit and integration (command contract and server) | As revision 2: the ninth command and the `version` target's shape; availability; `/rdd-release-version v2` composed by the adapter; the status re-read refusing `Released` and unreadable; a blank text refused; a gone version `target-gone`; nothing written. |
| **VC-07** | Component (foundation static markup) | **Every redrawn object of 2.10** in every state it has (permit three states; card for a Story under way, awaiting approval, finished, not recorded, a 50- and a 60-character name; tasks some done, all done, fourteen slices, more than fifteen, not recorded; seal three states; board some, none, twenty-three, unavailable; beacon two open, one open, none open, unknown, open with no exact count), in light and dark, four seasons, selected or not, under reduced motion. The raised documents stand 40 px out on two stays; the easel does not. Each label lies at its spot and length, clear of the drawing. The earlier drawings and their exports are gone. Also: the release pill (lit and not); the pad rocket alive, quiet, empty and rising, with one name and a count, and its life absent under reduced motion; the sky satellite for one, several, incomplete and undetermined; the sequence's frames at each stage's start and end. Contrast of every new text and plate at least 4.5 to 1, outlines at least 3 to 1. A malformed state draws the object's no-information state. |
| **VC-08** | Unit (foundation hook with a fake animator) | `useReleaseSequence`: one batch plays 5,700 ms through `launchAt`'s three stages in order; a second batch waits and plays next; both endings reach their final frame; during a joining flight the previous satellite's opacity falls to 0 as the new one arrives, while the button's name is already the new one; the pad is quiet, then empty, then rising; with no version in development it stays empty. Reduced motion reaches the end in one frame. Nothing is scheduled at rest afterwards. A throw inside its `WorldBoundary` leaves the rest of the scene and the final state (AC-027). **Consistency (PD-17):** `shortcutState` for every row of 2.5's consistency table: during the quiet and flight stages the pad's button is unavailable or absent, during a joining flight the satellite's button is unavailable until arrival, then each names and leads to the drawn version; a fading ending leaves the satellite's button available with its new name at once; an open list closes at the start; under reduced motion nothing is ever unavailable; at no frame does a button's name or destination differ from its drawing's version. |
| **VC-09** | Unit (page `useQuickJump` with a fake navigation) | A request made while busy waits and the latest wins. From the other city: `reset("ongoing")` then exactly one `go([v])`. In Ongoing from any depth: exactly one `go([v])`, never a `go` to an intermediate level. Already there: no call. Gone: `go([])` with its words. Not enterable: root, centred and selected, with its words. `undetermined`: root with its words. A target that disappears while waiting is not entered. No document opens. |
| **VC-10** | Component (page static markup) | The pad's button on Ongoing's root only (absent elsewhere, absent with no version, a list with several) and the satellite's button in every case, with the names of 2.6. They are native buttons, not entries of the list, never a document link; the hub still opens the hub (AC-014). The release button over the pill only on an `In Development` hub, and its list row. The letter for `rdd-release-version`: the version name, the notice's two lines, unknown said as unknown, Send enabled with open blockers and unclosed Stories (AC-007). During a sequence the unavailable buttons carry `aria-disabled` and "(release being shown)" and take no pointer. |
| **VC-11** | Integration (server `documents-service`) | As revision 2: read-only open, refused save and recreate beneath `Released` with the file unchanged; the status re-read at save; unknown, `In Development` and no contract unchanged; both sides of the race at the two hold points. |
| **VC-12** | Integration (CLI `document-wire` client against the built `rdd studio`) | As revision 2: (a) unsaved held; (b) refused save held as unsaved; (c) saved, not held, words say saved; (d) partly unsaved. No `git` tripwire fired, `.git` untouched, project files changed only by the test. |
| **VC-13** | Unit (page `documents-session` and `controller`, fake clock) | As revision 2: every row of 2.7 B's table and the held state's rules. |
| **VC-14** | Measurement | As revision 2: `readVersionStatus` and the open and save latency with and without the check on the 200-Story fixture, and the race window for a small and a 2 MiB document, printed as `ARCHIVE-MEASUREMENT`, never a bound. |
| **VC-15** | Guards (`apps/studio/test/boundary.test.ts`) | `ongoing.ts` still the one page source of Ongoing's names (`versions.ts` and the ground ids included). The foundation's new and redrawn files import only React and the foundation, and schedule only through the animator; their ambient animations are declarative and gated by reduced motion. `documents/` imports no records module. **Production imports nothing from `apps/sandbox`** (the existing guard, extended to the new page and server modules), with a planted sample. Production names no Sandbox path. Nothing new reads storage, location or network. |
| **VC-16** | Distribution | The two changed disclosures: present once, wording canonical, statement tests pass. |
| **VC-17** | Sandbox unit tests (`apps/sandbox/test`) | As revision 2 (the mock fruit bound, the mock search, the mock Discard's confirmation), in the Sandbox's own suite. |
| **VC-18** (new) | Component and unit (foundation) | The edge back sign: named "Back to <level>", a keyboard-reachable button, disabled while moving; its slide (`out`) is 1 facing, 0 by the middle of the flip, symmetric for leaving and arriving; its face's contrast holds when hovered; no sign is drawn on the planet any more. |
| **VC-19** (new) | Unit (server `workingTree`, fake Git executables) | **Runs.** Every run's argument vector is exactly one of the seven of 2.12, with `--literal-pathspecs` and `--` before the paths. There is no shell, and standard input is closed. The environment holds no inherited `GIT_*` variable and holds the three set ones. The three `-c` options are present, plus, for every name of run 2, the filter (four) or hook (one) neutralizing options. **Refusals:** a name holding `=` or a control character, more than 64 names, and a partial clone each give `refused`, with no run after run 2. A Git resolved inside the project gives `refused` without being run. The macOS stub without the Command Line Tools gives `no-git` without being run. The timeout and the output cap end the run and give `unknown`. **Failure isolation (AC-035):** while a fake Git hangs, fails or is missing, `records`, document open and save, terminals and `search` are answered as without it. **Parsing** of `-z` status records: names with spaces, newlines, quotes, non-ASCII and leading dashes; every porcelain code; `staged`; intended-to-add; unmerged entries; the 2,000-entry cap with the total; protected names dropped and not counted. **`eligibility.ts`:** every row of 2.12's discardable and kept rules. |
| **VC-20** (new) | Integration (server `workingTree`, **real Git** on temporary repositories under the test's own directory, with a `HOME` and Git configuration of the test's own) | **Readings:** clean; each change kind; staged and unstaged; a binary file; a 2 MiB file; a large difference; an added folder of files; a conflict (discard refused); no commit yet; a project in a subfolder of the repository (only its paths); not a repository; Git missing from `PATH` (`no-git`). **No other program runs (AC-034):** a repository whose configuration names a `clean`, `smudge` and `process` filter (one `required`), a hook in the hooks folder, a configuration-defined hook, a file-system monitor, an external difference driver and a text-conversion driver, each a marker script; a submodule with its own filter; and a `git` marker placed first on `PATH` inside the project. After a reading, a difference and a discard, no marker exists; the filtered file is listed as `filtered`, without a difference, and kept. **Discard:** restores modified and deleted files to `HEAD` and deletes added files. It touches nothing else: files outside the project, ignored files, kept files, files beyond the 2,000 displayed, `knowledge/.env`. It **keeps** a staged file, a file staged and changed again, an intended-to-add file, a link, a file through a linked folder, and a filtered file, and leaves **the index's entries (`ls-files --stage`) identical**. **Refused with nothing changed:** after the reading, a named file's content rewritten with its size and modification time restored; a file created or removed; a change staged; a filter attribute added; a configured name added; a path list that is not exactly the snapshot's; a snapshot that is not the latest. **No other Git change:** references, `HEAD`, configuration, the stash, hooks and logs of `.git` are byte-identical before and after every operation. Without a discard, the project's files are byte-identical (AC-019). No network is used. |
| **VC-21** (new) | Unit and component (page `workingTree` controller, review window, fruit tree drawing) | **The controller:** latest-wins; a discard sends the snapshot shown and exactly the confirmation's paths; a refused or partial answer shows the new reading; the confirm state. **The window's static markup:** clean; changes (split and stacked) with each row's marks (staged, conflicted, link, filtered); each difference state (lines, binary, too large, gone, link, filtered, failed); unknown with each reason; more than 2,000; a conflict (no Discard); nothing discardable (Discard unavailable, with its reason); the submodules line. **The confirmation:** it names every restored, deleted and kept file with its reason, and the not-listed count; it scrolls, never shortened; its default focus is on **Keep my changes**. **The tree:** no fruit, 4, 18, 19 (basket with one more), 312, unknown, no repository, in both themes, four seasons, lit and not; its accessible names. **When Git is read:** the rules of PD-14, with a fake clock: no reading more often than every 5 s, none without a trigger. |
| **VC-22** (new) | Integration (server `search`, real Core, synthetic projects) | Folder and document names; contents only when asked; literal, case-insensitive matching (a query with `.*` finds only those characters); one `text` result per document with its first matching line and count; equal names in different folders told apart by path; **never**: a protected name (`knowledge/.env`, `knowledge/x/id_rsa.md`), a file behind a link, a document over 1 MiB or invalid UTF-8 read, anything outside `knowledge/`; the bounds (5,000 documents, 64 MiB, 2 s, 200 results) end with `partial`; an observation not current gives `partial`; a newer `seq` cancels the older; nothing is written to the project. |
| **VC-23** (new) | Unit and component (page `search` controller, `targetOf`, the kite and the sail) | Debounce and latest-wins. `targetOf` for a folder with entries, an empty or unreadable folder, a document, words in a document, a document and a folder outside both cities, a result gone. The kite and the sail at rest, opening and folding frames through a fake animator; reduced motion in one frame; focus returns to the kite; the result rows' markup (icon, marked letters, kind tag, path, line); the count line's words (none, some, first 200 of N, partial). |
| **VC-24** (new) | Guards (`apps/studio/test/boundary.test.ts`, `apps/cli/test/boundary.test.ts`) | **Where Git runs:** only in `server/workingTree/git.ts`, through one `execFile`-style call without a shell, its argument vectors built only from the seven declared ones. No other Studio, Core, Agents or CLI source names a Git subcommand or `git` as a program. **Forbidden subcommands** appear in no Git argument vector of the production sources, checked with a planted sample: `commit`, `push`, `pull`, `fetch`, `checkout`, `switch`, `branch`, `merge`, `rebase`, `reset`, `stash`, `tag`, `remote`, `gc`, `add`, `rm`, `submodule`. **Limited forms:** `config` only in run 2's read form; `restore` never with `--staged`; `clean` never with `-d`, `-x` or `-X`. **Content reads:** `server/search.ts` and the discard's identity reads go only through Core's contained reader. The existing guards (process execution, file writes, records) are extended, not weakened. |

### 7.2 Commands and gates

**Affected workspaces:** `apps/studio` (server, shared, page, foundation) and `apps/sandbox` (compile-only adjustments, its existing suite). Dependents: `apps/cli` (VC-12 and the help check) and `tools/distribution` (VC-16). Core and Agents are not changed (R-19 settled: 0.3).

**Per parent slice:** `npm run typecheck` and `npm run lint`; `npm test -- --workspace <ws> -- <files>` for the slice's VCs; the Onion of `tests/README.md` before each commit (Ring 0: `npm test -- --affected`). **The full `npm test`** runs only on the Product Owner's explicit authorization.

**Git in tests:** VC-20 creates temporary repositories with the real `git` of the test machine, with a `HOME`, `GIT_CONFIG_GLOBAL` and `GIT_CONFIG_NOSYSTEM` of the test's own, so that the user's configuration never enters; the suite reports itself skipped with the reason when no `git` is installed (never passed). Its marker programs (AC-034) run the same checks as 0.2 against whatever Git the test machine has, so a Git version that behaves differently fails the suite (R-21). The existing `git` tripwires of the CLI and Studio suites stay, and assert that no other operation runs Git.

**Search in tests:** `ongoing-fixture.mjs` gains the search shape of SC-008 (a document outside both cities, equal names in different folders, a protected name and a link containing the query, a document over 1 MiB).

**Fixtures:** `apps/studio/test/fixtures/ongoing-fixture.mjs` gains the release shape of revision 2 (two or three versions, a tie, an undated release, a lower-numbered later release), plus a `fixes` folder with one fix workspace, a Story with a 60-character name, a tasks file with fourteen slices and a Release Blockers registry with two open, so that every redrawn object can be seen by hand. It declares the unfrozen `2.2.0` as before. The Story v2/010 fixture agent and its isolation rules apply unchanged. A release is performed in the scenarios by editing the hub in a Studio terminal or a shell.

### 7.3 By-hand scenarios (Product Owner, synthetic project, fixture agent, no model call; eight, PD-19)

"A Studio terminal" below means a terminal opened from Studio's own terminal cloud, at the project's root.

#### SC-001: Read the world and arrive inside a version in one flip [Happy Path]
- **Target Surface:** Studio page in the Product Owner's browser; synthetic project from `ongoing-fixture.mjs` (release shape).
- **Precondition:** `v1` recorded `Released` on 2026-11-02; `v9` recorded `Released` on 2026-12-01; `v10` recorded `Released` on 2026-11-20; `v11` recorded `In Development`, with a Story `001-a`, a `fixes` folder holding `P-007-breadcrumb-overflow`, and the fixture's long-named Story, fourteen-slice tasks file and two open Release Blockers. Studio is started fresh; the page is at Ongoing's root.
- **Steps:**
  1. Look at Ongoing's root, then read each version folder's row in the entries' list by keyboard.
  2. Enter `v11`, then `stories`, then one Story; enter `fixes`. Travel to Fundamental and find `show-runners`.
  3. Go two levels deep in Fundamental and press the satellite.
  4. Go to `v1/stories` and press the satellite again.
  5. Go back to Ongoing's root, scroll left to the rocket, and press it by keyboard only (Tab to it, Enter).
  6. Inside `v11`, open `v11/v11.md` from its permit.
  7. Restart Studio and reload.
- **Expected Result (Pass/Fail Oracle):**
  - Step 1: the fruit tree, the rocket on its pad (labelled `v11`, alive) and an empty place stand before the sign, and the kite flies in the top-left corner; all four version folders are the headquarters; the satellite under the top edge reads `v9 · latest release`. The rows say each status in words (AC-001).
  - Step 2: `v11`'s hub is a permit reading in development, with the "release" pill on its right edge; the Story hub is an inspection card with the Story's name (the long one cut with an ellipsis, complete in its title); the plan is a drawing sheet, the sandbox notes an easel, the tasks a flat station with fourteen boxes, the log an open book, the reconcile a large seal; the registries a flat board and a flat beacon reading "2 OPEN BLOCKERS"; `fixes` is the shop with an awning and its name readable; the fix workspace is the patched house with `P-007` on its plaster; `show-runners` has its lookout deck. Every name is readable. Each time a folder is entered, the way back slides out of the screen's left edge (AC-031, AC-032).
  - Step 3: the satellite is named "Go to v9, the latest release…", not `v10` or `v11`. The planet is set on Ongoing's root at once and turns **once**, straight into `v9`: its level shows (its permit reads released), no other level is shown on the way, and no document opens.
  - Step 4: one flip from `v1/stories` straight into `v9`.
  - Step 5: the rocket is named "Go to v11 (in development)"; one flip into `v11`; no document opens (AC-013).
  - Step 6: the permit opens `v11.md` (AC-014).
  - Step 7: the same world appears. Nothing is in the browser's storage, and `.rdd/` and `knowledge/` are unchanged (AC-003, AC-011, AC-012, AC-015, AC-016).
  - The fallbacks for a target that is gone or cannot be entered arise only in a race between a press and a change on disk; they are verified by VC-09, and the undetermined fallback by SC-005.

#### SC-002: Record a release from Studio and see it confirmed only by the records [Happy Path]
- **Target Surface:** Studio page; synthetic project; the fixture agent.
- **Precondition:** `v2` is the only version and is recorded `In Development`. It has one Story not completed, one open Release Blocker and an Issues registry with one unreadable row. The integration lists `rdd-release-version`. Snapshot the project's files.
- **Steps:**
  1. Enter `v2`, press the "release" pill on its permit, and read the letter.
  2. Press Send, and wait until the fixture agent has ended.
  3. Travel to the Fundamental city. In a Studio terminal, edit `v2.md` to `Status: Released`, `Released: 2026-12-13`, and create `v3` as an `In Development` version.
  4. Watch the page; then press the satellite. Then go to Ongoing's root and look at the pad; press the rocket.
  5. Reload the page.
- **Expected Result (Pass/Fail Oracle):**
  - The letter holds `/rdd-release-version`, the text `v2`, and at its head the sentence that it records a release already performed and that Studio releases nothing, "1 Story not completed", "1 Release Blocker open", and Issues "at least N open, some rows unreadable" (never 0). Send is enabled (AC-004, AC-006, AC-007).
  - After step 2 the permit, the pad and the satellite are unchanged, and nothing played (AC-008).
  - After step 3, **seen from the Fundamental city**, the sequence plays **once**: a rocket lifts off at the bottom left, flies into the far sky, vanishes with a flash, and a satellite comes out and joins the top one; the previous satellite stays until it arrives. The caption says "v2 is recorded Released. The latest release is v2." (AC-009, PD-4).
  - Step 4: the satellite opens `v2` in one flip; its permit reads released and has no pill; the pad holds `v3`'s rocket, which opens `v3` (AC-009, EC-2).
  - After the reload nothing plays (AC-010).
  - The project's files differ from the snapshot only by the step 3 edits (AC-019).

#### SC-003: Interruptions, simultaneous and late confirmations, and reversals [Edge Case]
- **Target Surface:** Studio page; synthetic project with `v3` recorded `Released` on 2026-12-20, and `v4` and `v5` recorded `In Development`.
- **Precondition:** The page is at Ongoing's root, at rest, with the pad in view. The satellite leads to `v3`; the pad reads "2 versions".
- **Steps:**
  1. In a Studio terminal, edit `v4.md`'s `Status` cell to `Releasd` (invalid), wait for the page, then correct it to `Released` with `Released: 2026-12-25`.
  2. Revert `v4.md` to `In Development` and `Released: —`, and wait.
  3. Write `Released` into `v4.md` (2026-12-10) and `v5.md` (2026-12-12) in **one** command (`sed -i '' … v4/v4.md v5/v5.md`).
  4. Revert both to `In Development`. While the planet turns (enter a folder and press the way back), write `Released` into `v4.md` (2026-12-26); then stop moving.
- **Expected Result (Pass/Fail Oracle):**
  - Step 1: while invalid, `v4`'s permit reads not recorded with its words, and nothing plays. At `Released` the sequence plays once from the pad and its satellite **joins**: the satellite now leads to `v4` (AC-010, AC-002).
  - Step 2: `v4`'s permit reads in development again and nothing plays; the satellite leads to `v3` again, redrawn without a sequence (EC-4, FR-011).
  - Step 3: **one** sequence; its satellite **fades and does not join**; the satellite still leads to `v3`. The caption names `v4` and `v5` and says the latest release is still `v3`. After it, the pad is empty and has no rocket (AC-030, EC-9).
  - Step 4: the change is adopted only at rest, plays once, ends by joining (`v4` is the latest), and the turn is not interrupted (NFR-5).

#### SC-004: An open document when its version is released, deterministically, and Studio stopped [Offline]

- **Target Surface:** Studio page document window; synthetic project; a Studio terminal at the project's root.
- **Precondition:** `v6` and `v7` are `In Development`. `v6/stories/001-x/01-spec.md` is open in Source.
- **Steps:**
  1. In the terminal, remove write permission from the Story's folder: `chmod a-w knowledge/ongoing/v6/stories/001-x`. (Studio still reads it, but a save cannot create its temporary file there. This keeps the typed text unsaved for as long as needed, with no race.)
  2. Type a line in the document. Wait until the status says **Cannot save** (no permission).
  3. In the terminal, mark `v6` `Released` (`v6/v6.md` is outside the locked folder). Wait 5 s.
  4. Try Save now. Select the typed line and copy it.
  5. Restore the permission (`chmod u+w knowledge/ongoing/v6/stories/001-x`) and wait 30 s, longer than the retry schedule.
  6. Mark `v6` `In Development` again and wait 30 s.
  7. Press the document window's close control and choose **Keep it open**. Press it again and choose **Discard and close**.
  8. Open `v7/stories/…/01-spec.md` (any document of `v7`), type a line and wait until the status says **Saved**. Then mark `v7` `Released` in the terminal.
  9. Mark `v6` `Released` again and open its spec. Append a line to the same file from the terminal (`echo … >> …`).
  10. Stop Studio (Ctrl-C) and look at the page; relaunch Studio, open the spec again.
- **Expected Result (Pass/Fail Oracle):**
  - Steps 3 and 4: the typed line is visible and copyable. The status says read-only, `v6` recorded Released, and that **the edits were not saved**. Save now sends nothing. The file does not contain the line (AC-029, EC-6).
  - Steps 5 and 6: still held; **no save is made**, even with the permission restored and `v6` back in development; the file still lacks the line (PD-7).
  - Step 7: the question offers Discard and close or Keep it open. Keep it open keeps the text; Discard and close closes the window. The file still lacks the line.
  - Step 8: the `v7` document becomes read-only and its status says **the last edits were saved**, never that they were not; nothing is held; the file contains the line (amendment 5).
  - Step 9: the spec opens read-only with the `released-version` reason; the terminal's edit succeeds and the page shows it as updated from disk (AC-018).
  - Step 10: after Ctrl-C the page says Studio has stopped and keeps showing the document; after the relaunch it opens read-only with the reason; the file holds the terminal's line and not the typed one.
  - The in-flight cases (a save just before or just after the status check) are verified deterministically at hold points by VC-11 and VC-12, not by hand.
  - Unchanged from revision 2, except that `v6`'s release is also seen on its hub permit ("released").

#### SC-005: Unknown states, no contract and refusals [Guard]
- **Target Surface:** Studio page and dispatch; synthetic projects.
- **Precondition:** (a) a project whose `v7.md` has no `Status` field and `v8.md` has `Status: Released` with `Released: —`; (b) a project built **without** the `2.2.0` declaration; (c) `v9` `In Development` with its Release letter open.
- **Steps:**
  1. In (a), look at the root, the `v7` level and the satellite.
  2. In (b), look at the root, a version level and the sky, and open a version's document and type.
  3. In (c), with the letter open, mark `v9` `Released` from a Studio terminal, then press Send before the page adopts it. Then clear the text and press Send.
  4. Remove the `rdd-release-version` Skill file and look at a version level.
- **Expected Result (Pass/Fail Oracle):**
  - Step 1: `v7`'s permit reads not recorded with "status not known", it has no pill, and the caption gives the reason. The satellite says the latest release cannot be determined, names no version, and leads to Ongoing's root (AC-002, AC-005, AC-012).
  - Step 2: every permit reads not recorded, there is no pill, no rocket on the pad and no satellite, the caption says why (EC-1), and the document saves normally.
  - Step 3: the dispatch is refused with the version-not-in-development words and nothing starts; a blank text is refused.
  - Step 4: the action is unavailable with "not installed", as other commands are (AC-005).

#### SC-006: Keyboard, reduced motion, narrow window, themes and seasons [Edge Case]
- **Target Surface:** Studio page with the operating system's reduced-motion setting on, a narrow window (800 px) and a Porthole terminal cloud covering the satellite.
- **Precondition:** The SC-002 project before step 3.
- **Steps:**
  1. By keyboard only: reach the satellite, the rocket at Ongoing's root, the release pill's row, and the way back in a folder; read their names.
  2. Look at the pad at Ongoing's root and at a beacon with open blockers.
  3. Perform SC-002's step 3.
  4. With the computer's clock set to a winter night and a summer day (or the fixture's substituted clock), look at the root, a version level, a Story level and `fixes`.
- **Expected Result (Pass/Fail Oracle):**
  - Step 1: each is reachable with a meaningful name, the satellite even under the cloud; the satellite stands clear of Studio's title bar (AC-016, EC-10, R-11).
  - Step 2: the pad and the beacon stand still (NFR-1).
  - Step 3: the sequence and the permit's change reach their end at once, and the caption's words are said (AC-026).
  - Step 4: every redrawn and new drawing is legible in dark and light, winter and summer (AC-026, AC-031).

#### SC-007: Review and discard the project's changes [Happy Path, Offline / Cross-Cutting, Guard]
- **Target Surface:** Studio page; a synthetic project made a Git repository with one commit (`git init`, `git add -A`, `git commit` in macOS Terminal, outside Studio); a Studio terminal.
- **Precondition:** In macOS Terminal: edit `knowledge/fundamental/a.md`, delete `knowledge/fundamental/b.md`, edit `knowledge/fundamental/c.md` and stage it (`git add knowledge/fundamental/c.md`), create `notes/new.txt` and `knowledge/.env` (a protected name), and add one binary file `logo.png`. Copy `.git/HEAD`, `.git/config` and `.git/refs` aside for comparison. Studio is started and the page is at Ongoing's root.
- **Steps:**
  1. Look at the fruit tree and read its name by keyboard.
  2. Press the tree. Select each file in the list.
  3. Press **Discard Changes…**, read the question, and press **Keep my changes**.
  4. In the Studio terminal, append a line to `knowledge/fundamental/a.md`. Without pressing Refresh, press **Discard Changes…** and then **Discard**.
  5. Press **Discard Changes…** again and **Discard**.
  6. In the Studio terminal, run `git status` and compare `.git/HEAD`, `.git/config` and `.git/refs` with the copies.
  7. Stop Studio (Ctrl-C in the macOS Terminal window that runs it). In that window, start it again with a `PATH` that holds no Git: `PATH=/bin:/usr/sbin:/sbin "$(command -v node)" "$(command -v rdd)" studio`. Press the tree.
- **Expected Result (Pass/Fail Oracle):**
  - Step 1: five fruit and "5 changes (read …)"; `knowledge/.env` is not counted (AC-021).
  - Step 2: `a.md` shows its difference; `b.md` is struck through and shows its removed lines; `c.md` is marked staged and shows its difference; `notes/new.txt` shows its content as added lines; `logo.png` says it is binary; `knowledge/.env` is not listed (AC-022, EC-13).
  - Step 3: the confirmation names `a.md` and `b.md` as restored, `notes/new.txt` and `logo.png` as deleted, and `c.md` as kept (staged), and says that Studio keeps no copy; **Keep my changes** changes nothing (AC-022, EC-18).
  - Step 4: the discard is refused because a file changed since it was shown; nothing is changed; the list is read again (EC-15).
  - Step 5: `a.md` and `b.md` are as committed, `notes/new.txt` and `logo.png` are gone, `c.md` and `knowledge/.env` are untouched; the tree shows one change, `c.md`, staged.
  - Step 6: `git status` shows `c.md` staged with its change and only `knowledge/.env` untracked; the three copies are identical (AC-033).
  - Step 7: the tree says Git is not available; documents, terminals, the release action and search work as before (EC-14, AC-035).

#### SC-008: Search the knowledge and go to the result [Happy Path, Guard]
- **Target Surface:** Studio page; synthetic project from `ongoing-fixture.mjs` with a Knowledge document `knowledge/GLOSSARY.md` outside both cities, a Story folder `export-reports`, a document `export.md` in Fundamental, the word "export" inside `02-plan.md` of a Story, a file `knowledge/.env` containing "export", and a link `knowledge/fundamental/outside.md` pointing outside the project to a file containing "export".
- **Precondition:** Studio is started; the page is two levels deep in Fundamental.
- **Steps:**
  1. Press the kite by keyboard. Type `export`.
  2. Tick "Also search inside Markdown documents".
  3. Choose the folder `export-reports`. Then choose `02-plan.md`'s words. Then `GLOSSARY.md` (search `glossary`).
  4. Press Escape.
  5. Search `.*`.
- **Expected Result (Pass/Fail Oracle):**
  - Step 1: the kite flies to the middle and grows into the square sail; results list `export-reports` (FOLDER) and `export.md` (DOCUMENT) with the letters marked and their paths (AC-023, AC-024).
  - Step 2: `02-plan.md` appears as TEXT with its line; nothing from `.env` or from the link's target appears (AC-024).
  - Step 3: the planet is set on Ongoing's root at once and turns once into `export-reports`; then turns once to the Story's level with `02-plan.md` in the middle and selected; `GLOSSARY.md` opens in the document window and the planet stays; the sail stays open each time (FR-025).
  - Step 4: the sail folds back into the kite, which has the focus.
  - Step 5: only names containing the characters `.*` are found (none), said as "Nothing in knowledge/ matches".
  - The project's files are unchanged (AC-019).

**The Sandbox evaluation (AC-020, AC-025) is not an SC.** It is recorded in `02b-sandbox-notes.md` (FR-026), with VC-17 for the mock logic.

### 7.4 Traceability

| Requirement | Verification |
|---|---|
| FR-001, AC-001 | VC-05, VC-07, SC-001 |
| FR-002, BR-6, AC-002 | VC-03, VC-05, VC-07, SC-003, SC-005 |
| FR-003, AC-003 | VC-05 (unchanged rows), SC-001 |
| FR-004, AC-004 | VC-05, VC-06, VC-10, SC-002 |
| FR-005, AC-005 | VC-05, VC-06, SC-005 |
| FR-006, BR-5, AC-006 | VC-10, SC-002 |
| FR-007, BR-1, AC-007 | VC-03, VC-10, SC-002 |
| FR-008, AC-008 | VC-04, SC-002 |
| FR-009, FR-010, AC-009 | VC-04, VC-07, VC-08, SC-002 |
| FR-011, AC-010, AC-030 | VC-04, VC-08, SC-002, SC-003 |
| FR-012, AC-011 | VC-03, VC-05, VC-10, SC-001, SC-003 |
| FR-013, BR-3, AC-012 | VC-01, VC-02, VC-03, VC-10, SC-001, SC-005 |
| FR-014, AC-013 | VC-09, SC-001, SC-002 |
| FR-015, AC-014 | VC-08, VC-10, SC-001, SC-002 |
| FR-016, NFR-4, AC-015 | VC-15 (no storage), SC-001 |
| FR-017, AC-016 | VC-10, VC-18, VC-21, VC-23, SC-001, SC-006 |
| FR-018, AC-017 | VC-11, SC-004 |
| FR-019, AC-018, AC-029 | VC-11, VC-12, VC-13, SC-004 |
| FR-020, AC-019 | VC-06, VC-11, VC-12, VC-20, VC-22, SC-002, SC-007, SC-008 |
| FR-021, FR-026, AC-020, AC-025, NFR-6 | the Sandbox case and `02b-sandbox-notes.md` (Sandbox `Completed`), VC-15, VC-17 |
| FR-022, AC-021 | VC-19, VC-20, VC-21, SC-007 |
| FR-023, AC-022 | VC-19, VC-20, VC-21, SC-007 |
| FR-024, AC-023 | VC-23, SC-008 |
| FR-025, AC-024 | VC-22, VC-23, SC-008 |
| FR-027, AC-031 | VC-05, VC-07, SC-001, SC-006 |
| FR-028, AC-032 | VC-18, SC-001, SC-006 |
| FR-029, BR-4, AC-033 | VC-19, VC-20, VC-24, SC-007; the `AGENTS.md` amendment (0.7) |
| FR-023, FR-029, AC-034 | VC-19, VC-20 (marker programs, links), VC-24 |
| FR-029, NFR-5, BR-4, AC-035 | VC-19 (failure isolation), VC-20 (`no-git`, not a repository), SC-007 step 7 |
| BR-2 | VC-05, VC-21 |
| NFR-1, NFR-3, AC-026 | VC-07, VC-08, VC-18, VC-21, VC-23, SC-006 |
| NFR-2 | VC-07, VC-10, VC-18, VC-21, VC-23, SC-001, SC-006 |
| NFR-5, AC-027 | VC-08, VC-19 (timeouts), VC-22 (bounds), SC-003 |
| NFR-7, AC-028 | VC-16, help re-read |
| EC-1 | SC-005 · EC-2 SC-002 · EC-3 VC-04 · EC-4 VC-04, SC-003, SC-004 · EC-5 VC-04 · EC-6 VC-11 to VC-13, SC-004 · EC-7 VC-09 · EC-8 VC-09, VC-23 · EC-9 VC-04, SC-003 · EC-10 SC-006 · EC-11 VC-19, VC-21 · EC-12 VC-22, VC-23, SC-008 · EC-13 VC-20, VC-21, SC-007 · EC-14 VC-19, VC-20, SC-007 · EC-15 VC-20, SC-007 · EC-16 VC-20, VC-21 · EC-17 VC-22, VC-23 · EC-18 VC-19, VC-20, SC-007 · EC-19 VC-19, VC-20, VC-21 |

## 8. Delivery boundaries (for `/rdd-tasks`)

**Order:** the Sandbox is done. Slices 1 to 7 are those of revision 3 (no work of this Story is implemented yet, so nothing completed is repeated). Slices 8 and 9 are added for the two authorized features (D-5, approved with E-5); each is demoable on the synthetic project. Their decomposition belongs to `/rdd-tasks`.

| Parent slice | Scope | VCs | SC unlocked |
|---|---|---|---|
| 1. Records and lifecycle logic | 2.1, 2.2: the release date on the wire, the facts, `versions.ts` without the tracker, `versionOfPath`; `studio-records` | VC-01 to VC-03 | — |
| 2. The world's redrawn objects | 2.3, 2.10, 2.11: the thirteen chosen drawings replacing the earlier ones, the objects' new states, the labels, `rocketUnit` removed, the planet's texture, the edge back sign, the words in `ongoing.ts` | VC-05, VC-07, VC-18 | SC-001 (steps 1, 2), SC-006 (step 4) |
| 3. Release action and letter | 2.4: contract, target, dispatch re-check, the pill and its button, the list row, the letter's notice | VC-05, VC-06, VC-10 | SC-005 (steps 3, 4) |
| 4. Shortcuts and one-flip arrival | 2.6: the three ground places, the pad rocket with its life, the sky satellite, their buttons and lists, `useQuickJump` | VC-05, VC-07, VC-09, VC-10 | SC-001 |
| 5. Confirmed release | 2.5: tracker, `sequenceEnd`, the three-stage sequence and its layer, **the shortcuts' consistency rule**, the boundary, the caption | VC-04, VC-07, VC-08 | SC-002, SC-003, SC-006 |
| 6. Read-only archive | 2.7: server guard and hold points, page transition, held state, measurement; `studio-documents` (archive) | VC-11 to VC-14 | SC-004, SC-005 (step 2) |
| 7. Disclosures and guards | 6.4 (what slices 1, 6, 8 and 9 leave), VC-15, VC-16; the final help re-read | VC-15, VC-16 | — |
| **8. Working Tree Review** (new) | 2.12: the Git runner, its neutralizing options and its guard, status, which files a discard may touch, differences, discard with its content-identity snapshot, the protocol, the controller, the tree's drawing and button on its ground place, the review window; `studio-working-tree` and the `studio-documents` sentence | VC-19, VC-20, VC-21, VC-24 | SC-007 |
| **9. Knowledge Search** (new) | 2.13: the server search, the protocol, the controller and `targetOf`, the kite, the square sail and its motion, the result icons; `studio-search` | VC-22, VC-23 | SC-008 |

**Dependencies.** Slices 2 to 6 depend on 1. Slice 3 depends on 2 (the permit the pill stands on). Slice 5 depends on 2 and 4. Slice 6 is independent of 2 to 5. **Slice 8 depends on 4** (its ground place), and on the `AGENTS.md` §6 amendment (0.7, applied) and PD-16 (approved), both met. **Slice 9 depends on 4** (`useQuickJump`) and is independent of 8. Slice 7 closes after the others. Slice 2 is the largest; `/rdd-tasks` may split it into child slices without changing the parent.

## 9. Risks and mitigations

| # | Risk | Mitigation |
|---|---|---|
| R-1 | **No real project shows any of the records' states** until `2.2.0` is frozen and adopted (EC-1). | Stated in the words and in Fundamental at Reconcile; synthetic projects for development. The tree and the kite work without records. |
| R-2 | The race between the archive check and a write already past it; its maximum is unknown. | As revision 2: checked immediately before the write, both sides tested at hold points, reported truthfully, disclosed without a bound. |
| R-3 | A full records reading per open, save and recreation. | Measured first (VC-14); a narrower reader only by a separate decision. |
| R-4 | The one-flip arrival cannot be browser-tested automatically. | A pure hook tested with a fake navigation (VC-09), built only on the existing `go` and `reset`; SC-001, SC-002 and SC-008 by hand. |
| R-5 | The held state traps the user, loses text, or misstates what was saved. | As revision 2. |
| R-6 | Read-only archive mistaken for methodology enforcement. | As revision 2. |
| R-7 | Production imports the Sandbox, or the mock logic leaks into production. | The existing guard (production names no Sandbox path); the drawings are copied and tested in production (VC-07, VC-21, VC-23). |
| R-8 | Page size and the layers' cost. | Static scene at rest except declared ambient animations; one tween at a time; size measured at Reconcile. |
| R-9 | No automated browser test of hooks (the quick jump's timing, the tracker's adoption, the held transition's focus, the sail's focus). | Pure logic tests and the eight by-hand scenarios; the limit stated at Reconcile. |
| R-10 | The release date's annotation or a date written by hand in another form. | Core's reader alone decides. |
| R-11 | The Sandbox has no Studio title bar, document workspace or connection chips: the satellite, the kite in the top-left corner (beside the breadcrumbs), the release pill and the way back may meet Studio's chrome. | **Accepted by the Product Owner for targeted verification in production Studio during Implement** (D-4): SC-006 at 800 px and full width; a collision is adjusted within the decided placement (offsets only), never by a new placement without the Product Owner. |
| R-12 | Taller frames and the easel's legs in today's slots may touch their neighbours in a crowded level. | **Accepted by the Product Owner for targeted verification in production Studio during Implement** (D-4): SC-001 step 2 on a full Story level; a change of layout values would need the Product Owner. |
| R-13 | A continuous ambient animation at Ongoing's root (the living pad) repaints while the root is in view. | Declarative CSS only, not drawn out of view or under reduced motion (PD-13). |
| R-14 | Replacing thirteen drawings at once changes what every existing object test asserts. | Kinds, states and recognition stay (PD-10); the drawing assertions are rewritten in slice 2 against VC-07's matrix. |
| R-15 (new) | **Git runs programs named by configuration.** Content filters, configuration-defined hooks, hook folders, file-system monitors and difference drivers would run when Studio reads or restores a file (0.2). | Each is switched off for Studio's runs (2.12, PD-16); a configuration that cannot be switched off exactly is refused; Git runs only on the triggers of PD-14, never at Studio's start; Git's ownership check (`safe.directory`) is kept and its refusal said; VC-20 proves it against the installed Git. **Residual:** a program that changes the Git configuration between run 2 and a later run of the same reading (a same-user process, outside the threat model, as for document saves). |
| R-16 (new) | **Discard Changes loses work** (an added file is deleted for good; Studio keeps no copy). | The confirmation names every file it restores, deletes and keeps; the focus is on **Keep my changes**; staged changes, undisplayed, protected, linked and filtered files are never touched; the discard applies only to the exact paths of the snapshot shown and is refused if any changed since, by content identity (VC-20, SC-007). **Accepted by the Product Owner (E-6):** the remaining instant before Git's action, and partial completion of a failed multi-file discard; both are said in the confirmation, the result's words and `studio-working-tree`. |
| R-17 (new) | **Search cost** on a large knowledge folder (reading every Markdown document). | Contents only when asked; the bounds of PD-18; cancellation by the next keystroke; `partial` said; no index or cache. |
| R-18 (new) | **macOS's Git stub** opens the system's installation dialog when run without the Command Line Tools. | It is detected without running it and counted as Git not available (2.12, VC-19). |
| R-19 | **Core may offer no contained reading for the discard's check.** | **Settled (E-4, 0.3):** Core's `readExact` gives the SHA-256 identity under `O_NOFOLLOW_ANY`; no Core change. |
| R-20 | **The constitutional amendment is not approved.** | **Settled:** approved and applied on 2026-12-14 (0.7). |
| R-21 (new) | **Another Git version behaves differently.** An older Git may lack `hook.<name>.enabled`; a newer one may add a way to run programs. Only Git 2.54.0 was tested by hand (0.2). | VC-20's marker programs run on every backbone against the test machine's Git, and fail on any marker. A new mechanism is handled by a plan revision, never by widening what Studio runs. The installed version's behaviour on the Product Owner's machine is confirmed in SC-007. |

**Sandbox: `Completed`** (D-4). Every concept's decision is recorded in [02b-sandbox-notes.md](./02b-sandbox-notes.md).

## 10. Plan decisions

PD-1 to PD-8 were approved with revision 2; PD-10 to PD-13 with revision 3's review (D-4). PD-9 was replaced by the Product Owner's authorization (D-2). PD-14, PD-15 and PD-17 to PD-19 were approved on 2026-12-14 (E-2); PD-16 option A on 2026-12-14 (E-6). No decision is open.

| # | Decision | Status, recommendation and consequence |
|---|---|---|
| **PD-1** | The Release letter's text is the version name and a blank text is refused. | **Approved** (2026-12-13). |
| **PD-2** | The dispatch re-reads the version's status from disk and refuses unless `In Development`. | **Approved** (2026-12-13). |
| **PD-3** | The page receives the C6 release date; `Created` and `Base Version` stay off the wire. | **Approved** (2026-12-13). |
| **PD-4** | The release sequence is visible from any city or level, in a persistent layer, and ends by 2.5's rule; three stages, the far sky, the previous satellite staying until the new one arrives. | **Approved** (2026-12-13; the Sandbox decided its form). |
| **PD-5** | Both shortcuts open their version's folder in one flip, opening no document; Ongoing's root is the fallback. | **Approved** (2026-12-13, as amended by the Sandbox and confirmed in D-3). |
| **PD-6** | The server refuses opening for edit, saving and recreating beneath a `Released` version; unknown stays editable. | **Approved** (2026-12-13). |
| **PD-7** | Held text is never saved by Studio afterwards; only copied or discarded by an explicit, confirmed choice. | **Approved** (2026-12-13). |
| **PD-8** | Several versions in development (or tied releases) are reached through one shortcut that opens a list with nothing preselected. | **Approved** (2026-12-13). |
| **PD-9** | Part B in production. | **Replaced by the Product Owner's authorization** (D-2, 2026-12-13): both features are built in this Story (2.12, 2.13). |
| **PD-10** | The objects' kind identifiers stay; only their drawings are replaced and the earlier drawings deleted. | **Approved** (2026-12-13). |
| **PD-11** | A hub whose status cannot be read draws the permit marked not recorded. | **Approved** (2026-12-13). |
| **PD-12** | The beacon shows the number of open blockers only when the count is exact. | **Approved** (2026-12-13). |
| **PD-13** | The rocket on its pad is alive: a declarative ambient animation, stilled under reduced motion and not drawn out of view. | **Approved** (2026-12-13). |
| **PD-14** | **When Git runs:** only on the page's request, at the six triggers of 2.12 (root at rest at most every 5 s, window opened, Refresh, page visible again, a terminal's program ended, after a discard); never by polling, never at Studio's start; the state says when it was read. | **Approved** (2026-12-14). |
| **PD-15** | **One Discard Changes for every discardable listed change** (the approved window has one action), with the Product Owner's safeguards: the confirmation names every file it restores, deletes and keeps; tracked files are restored to the last commit in the working tree only, and added files deleted; staged changes, undisplayed, protected, linked and filtered files are kept; only the exact paths of the snapshot shown; refused if any changed since, by content identity; no discard while a conflict is listed. | **Approved** (2026-12-14), the safeguards as directed (E-2). |
| **PD-16** | **What Studio's Git runs may execute.** Option A: before reading, Studio lists the names of every configured filter driver and hook and switches each off for its own runs, alongside the file-system monitor, the hook folder, external difference and text conversion; it refuses a configuration it cannot switch off exactly, a Git inside the project and a partial clone, and does not look into submodules. A file Git would convert with a filter (for example Git LFS) is listed with words, without a difference, and never discarded. Option B: Working Tree Review refuses any repository where a filter driver or configuration hook is configured in any scope. | **Approved: option A** (2026-12-14, E-6), with its safeguards: no change to the user's Git configuration, fail closed, filtered files listed with their explanation and never diffed or discarded. No program other than Git ever runs, as E-3 requires, and the evidence is in 0.2. Option A keeps the feature for every repository, at the cost of per-file marks for filtered files, which must be reviewed in a terminal. Option B is simpler but disables the tree for anyone with Git LFS installed globally, in every repository. Revision 4's "configuration as in a terminal, disclosed" is withdrawn. |
| **PD-17** | **Shortcut consistency during the release sequence:** each shortcut's button follows its drawing; while the sequence changes the drawing, the button is unavailable (the pad during the quiet and flight stages, at most 4.5 s; the satellite until the new one arrives when it joins); the animation is unchanged. | **Approved** (2026-12-14). |
| **PD-18** | **Search runs on the server** over the observation's names and, when asked, Markdown contents read through Core's contained reader; literal, case-insensitive; bounded (5,000 documents, 64 MiB, 2 s, 200 results); no index, no cache; debounced 250 ms on the page. | **Approved** (2026-12-14). |
| **PD-19** | **Eight by-hand scenarios** instead of six: one for each authorized feature (SC-007, SC-008), each covering its happy path and its refusals, with the remaining edge cases verified deterministically at the integration level (VC-20, VC-22). | **Approved** (2026-12-14). |

## 11. Fundamental knowledge to update at Reconcile

- `product/visual-world.md` and `technical/visual-world.md`: the visual language (folders as buildings, files as flat documents); each redrawn object and the kind it is drawn for; the version's status on its hub permit; the release pill; the ground places (tree, rocket, empty place) and the living pad; the sky satellite and the kite; the one-flip rule; the release sequence's stages, layer and the shortcuts' consistency rule; the planet's texture; the way back on the screen's edge; the removed drawings and `rocketUnit`; the Sandbox case's outcome.
- `product/studio.md` and `technical/studio.md`: the ninth command and its `version` target; the release date on the `records` message; the read-only archive (`released-version`), the held state and the server guard with its residual race; **Working Tree Review** (Git's use and limits, the programs switched off, which files a discard may touch, the protocol, the content-identity snapshot, the disclosure), replacing the statements that Studio "neither detects nor uses Git" and "uses no version control" with their amended truth; **Knowledge Search** (the content reading it adds, its bounds); the extended process-execution guard.
- `product/distribution.md`: the changed and new disclosures.
- `testing/test-infrastructure.md`: the new suites, the real-Git temporary repositories, the fixture's release and search shapes.
- `README.md` (Fundamental): the invariants line that names version control independence.
- `AGENTS.md` is the constitution, not Fundamental: its amendment was applied on 2026-12-14 (0.7). Reconcile checks that Fundamental agrees with it, including the added requirement on Git's absence or failure.

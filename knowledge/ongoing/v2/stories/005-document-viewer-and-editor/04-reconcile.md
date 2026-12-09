# 005-document-viewer-and-editor: Reconciliation report

**Reconciled and closed 2026-12-09.** Audit of the implemented Story against the approved Specification (revision 2 and its amendments), Plan (revision 3) and Tasks, over the implementation log, the development candidate `059a81316b075cd2b23b5af7076340087201545ba5716563ea77f52f27a31595` and its tracked evidence. Local verification only: nothing here is release readiness.

## 1. Entry gate and verdict

- Specification, Plan and Tasks approved by the Product Owner; Sandbox **Skipped** (Product Owner, 2026-12-08); Implement **Completed** (12 of 12 parent slices, 2026-12-09); no implementation iteration open; every parent-slice checkbox is backed by a verification table in [03-implementation-log.md](./03-implementation-log.md). **Show-Runners: none** (`knowledge/fundamental/show-runners/` does not exist); no independent review was due and none was substituted.
- Verdict: **every FR, AC and SC is Implemented or Changed with an approval**; the only qualifications are verification scope, all disclosed and approved: **[B]** marks behavior that a real browser, an input method or a screen reader would show and that was not verified (outstanding under `Q-007`/`RB-002`, which the Product Owner decided at Specify and Plan is optional for this Story and never a completion gate), and FR-020's physical power loss, which is not tested and not claimed. **No unresolved audit finding blocks closure.**
- **`npm test` gate: FAILED, with Product Owner-approved deferral (2026-12-09); not passed.** Two attempts (3733 executed): attempt 1, 3729 passed: SC-002's latency assertion (50.07 ms against 50 ms; Issue `Q-014`) and three `tools/methodology` guards that my fixtures tripped (fixed, no guard changed); attempt 2, 3732 passed: `observation-watch` (Issue `Q-012`, recurrence appended). No third attempt (circuit breaker). Every other gate passed on the candidate (build, pack, lint, typecheck, `multi-node` for Node.js 24.22.2, `studio` with 48 checks, safeguard, consistency); Node.js 20 and 22 and Linux were not run.

## 2. Requirement audit

Outcomes: **Implemented**, **Changed** (delivered differently, approved), Partial, Deferred / Dropped. No requirement is Partial, Deferred or Dropped. Evidence: the slices named, their verification tables in the log, and scenarios SC-001 to SC-006.

### 2.1 Functional requirements

| ID | Title | Outcome | Evidence |
|---|---|---|---|
| FR-001 | Document kinds and labels | Implemented | slices 4, 6 |
| FR-002 | Previewable files and reasons | Implemented | slices 2, 4, 6, 8 |
| FR-003 | Opening | Implemented | slices 4, 6, 8 |
| FR-004 | Containment of reads | Implemented | slices 2, 4 |
| FR-005 | No links, exact names | Implemented | slices 2, 4 |
| FR-006 | Protected files (explicit, name-based) | Implemented | slices 4, 8 |
| FR-007 | Confinement of writes | Implemented | slices 3, 5 |
| FR-008 | Rendering | Implemented | slices 6 |
| FR-009 | Nothing runs and nothing is loaded | Implemented, by construction and tested on the renderer's output (plan PD-6f); no browser was used [B] | slices 6, 8 |
| FR-010 | Code highlighting | Implemented | slices 6 |
| FR-011 | Heading anchors | Implemented | slices 6, 8 |
| FR-012 | Preview is read-only and current | Implemented | slices 6, 7 |
| FR-013 | Source and the editing set | Implemented [B] (the editing set is tested at the editor-state level) | slices 6, 7 |
| FR-014 | Modes | Implemented [B] | slices 6, 7 |
| FR-015 | Non-Markdown files | Implemented | slices 6 |
| FR-016 | Byte fidelity and read-only conditions | Implemented | slices 3, 4, 5, 6, 7 |
| FR-017 | Autosave | Implemented | slices 5, 7 |
| FR-018 | Status | Implemented | slices 6, 7, 9 |
| FR-019 | No silent loss on leaving | Implemented | slices 7, 8, 9 |
| FR-020 | Atomic save | Implemented. A save is a flush of the temporary, one `rename`, a flush of the folder; the file is entirely the previous or entirely the new text under every injected failure and every tested kill (SC-004, three hold points). **Physical power loss and an operating-system crash were not tested and are not claimed** (Product Owner correction at Gate PA-1; the statement says so) | slices 2, 3, 5, 9 |
| FR-021 | Save failures | Implemented | slices 3, 5, 7 |
| FR-022 | Ordered saves | Implemented | slices 5, 7 |
| FR-023 | Version identity | Implemented | slices 3, 5, 7 |
| FR-024 | Conditional save | Implemented | slices 3, 5, 7, 9 |
| FR-025 | External change, no unsaved edits | Implemented | slices 9 |
| FR-026 | External change, unsaved edits: conflict | Implemented | slices 9 |
| FR-027 | Disappearance and replacement | Implemented | slices 3, 5, 9 |
| FR-028 | Safety does not depend on observation | Implemented | slices 9 |
| FR-029 | Own saves, convergence | Implemented | slices 3, 5, 7, 9 |
| FR-030 | Several pages | Implemented | slices 9 |
| FR-031 | Typing is not interrupted | Implemented [B] (composition and typing are simulated at the editor-state level; real input methods unverified) | slices 7, 9 |
| FR-032 | Link resolution | Implemented | slices 8 |
| FR-033 | Link outcomes | Implemented | slices 8 |
| FR-034 | Navigation and history | Implemented | slices 8 |
| FR-035 | Read-only files stay truthful | Implemented | slices 9 |
| FR-036 | Theme | Implemented | slices 10 |
| FR-037 | The only setting | Implemented | slices 10 |
| FR-038 | Settings storage | Implemented | slices 10 |
| FR-039 | Gate and mutating requests | Implemented | slices 4, 5, 10 |
| FR-040 | No disclosure, no retention | Implemented | slices 4, 5 |
| FR-041 | Hardening unchanged | Implemented: policy headers byte-equal to Story 002, no `unsafe-inline`/`unsafe-eval`, the one `createElement("style")` site transformed by an asserted build step; whether every supported browser applies the policy to the constructed stylesheets is unverified [B] (R-1) | slices 1, 6 |
| FR-042 | Bounded | Implemented | slices 4, 5, 8, 12 |
| FR-043 | Lifecycle | Implemented | slices 4, 5, 9 |
| FR-044 | Project integrity | Implemented; AC-056 test and the installed check | slices 4, 5, 10, 12 |
| FR-045 | Distribution and CLI contract | **Changed**, approved: one sentence of the `rdd studio --help` text is amended (Product Owner, Gate PA-1, 2026-12-09); no other command, option, exit code or line changed. Every added package recorded, bundled, noticed and reviewed | slices 1, 11, 12 |
| FR-046 | Stated guarantees and limits | Implemented: `studio-documents` and the corrected `studio-terminal`, `studio-observation` and `third-party-code` disclosures; the consistency gate passed on the candidate | slices 11 |
| FR-047 | Content authorization boundary (Story 004) | Implemented | slices 4, 5, 6, 8, 9, 10 |

### 2.2 Acceptance criteria

| ID | Subject | Outcome | Evidence |
|---|---|---|---|
| AC-001 | The open document always shows its kind and project-relative path | Implemented | slices 4, 6 |
| AC-002 | A file that is valid UTF-8 without NUL, regular, unprotected and within the limi | Implemented | slices 2, 4, 6 |
| AC-003 | The sentence for a path that is outside the project is identical whether or not  | Implemented | slices 2, 4 |
| AC-004 | There is no path field, directory listing, tree, search, open dialog, create, re | Implemented | slices 4, 6, 8 |
| AC-005 | Reads of ` | Implemented | slices 2, 4 |
| AC-006 | A symbolic link as the file, as any parent directory, or as `knowledge/` itself  | Implemented | slices 2, 4 |
| AC-007 | Each rule of FR-006 is exercised by its own cases, in several letter cases, at s | Implemented | slices 4, 8 |
| AC-008 | Over a sequence of every operation of the Story (open, read, link check, mode sw | Implemented | slices 5 |
| AC-009 | A fixture document containing headings, nested lists, block quotes, tables with  | Implemented | slices 6 |
| AC-010 | A fixture with `<script>`, `<img onerror=…>`, `<iframe>`, `<object>`, `<embed>`, | Implemented within the approved scope (PD-6f): no element, handler or load is created from the hostile fixture, asserted on the renderer's output; the network part holds by construction and is not observed in a browser [B] | slices 6, 8 |
| AC-011 | A fenced block tagged with a recognized language is highlighted and one with an  | Implemented | slices 6 |
| AC-012 | The anchors of the fixture follow the GitHub rule, including duplicate headings  | Implemented | slices 6 |
| AC-013 | In Preview nothing can be typed or changed; task boxes do not toggle; after an u | Implemented [B] | slices 6, 7 |
| AC-014 | In Source the text is exactly the document's text with Markdown highlighting; fi | Implemented [B] (find and movement at the editor-state level) | slices 6, 7 |
| AC-015 | No text is changed that the user did not type: pressing Enter keeps only the cur | Implemented [B] | slices 7 |
| AC-016 | A Markdown document opens in Preview; the mode control works by keyboard; switch | Implemented [B] (mode control by automated component tests) | slices 6, 7 |
| AC-017 | A ` | Implemented | slices 6 |
| AC-018 | A fixture set (a byte-order mark; CRLF throughout; no final newline; trailing sp | Implemented | slices 5, 7 |
| AC-019 | A file that is invalid UTF-8, contains NUL, has mixed line endings or a lone car | Implemented | slices 3, 4, 5 |
| AC-020 | After an edit and the idle delay the file on disk equals the edited text; during | Implemented | slices 7 |
| AC-021 | Opening, scrolling, selecting, switching modes, following a link, and an edit th | Implemented | slices 7 |
| AC-022 | The status goes through **Unsaved changes**, **Saving** and **Saved** as the edi | Implemented | slices 7, 9 |
| AC-023 | With an unsaved edit pending, following a link or opening another document saves | Implemented | slices 7, 9 |
| AC-024 | A failure injected at each step of a save (before the temporary content is compl | Implemented (failures at each step and kills at three hold points; physical power loss not tested, see FR-020) | slices 3, 5, 9 |
| AC-025 | A save that cannot be atomic (the injected replacement fails for a cross-filesys | Implemented | slices 3, 5 |
| AC-026 | With no permission, no space, a removed directory and an input or output error i | Implemented | slices 7 |
| AC-027 | With a save in flight and further edits made, exactly one save is in flight, the | Implemented | slices 7 |
| AC-028 | Touching a file, rewriting it with identical content through a new file, and cha | Implemented | slices 3, 5, 7 |
| AC-029 | A write by another writer injected between the page's load and its save, **with* | Implemented | slices 3, 5, 9 |
| AC-030 | With no unsaved edits, an external edit, replacement through a new file, or an a | Implemented | slices 9 |
| AC-031 | With unsaved edits, an external change puts the document in **Conflict**: autosa | Implemented | slices 9 |
| AC-032 | **Keep my version** writes the page's text only if the disk still has the versio | Implemented | slices 9 |
| AC-033 | Compare shows, read-only and in words and not only color, which lines differ bet | Implemented | slices 9 |
| AC-034 | A deleted file, a renamed or moved file, a removed parent, a path replaced by a  | Implemented | slices 9 |
| AC-035 | With observation disabled, injected as `not current`, and with its notifications | Implemented | slices 9 |
| AC-036 | The page's own saves, one after another, are never reported as external changes, | Implemented | slices 7, 9 |
| AC-037 | Two pages open on one document: the page that saves second gets a conflict; a pa | Implemented | slices 9 |
| AC-038 | Simulated at the editor-state level, with an input-method composition and with t | Implemented [B] (simulated at the editor-state level, as the criterion states) | slices 7, 9 |
| AC-039 | Relative targets resolve against the containing document's directory; a target b | Implemented | slices 8 |
| AC-040 | `http` and `https` targets are external; `javascript:`, `data:`, `file:`, `vbscr | Implemented | slices 8 |
| AC-041 | In one document each link shows its own outcome: **Opens in Studio**, **Broken** | Implemented | slices 8 |
| AC-042 | Following an internal link keeps the page, opens Markdown in Preview, scrolls to | Implemented | slices 8 |
| AC-043 | Following a link from a document with unsaved edits first saves them, or stays w | Implemented | slices 8 |
| AC-044 | A previewed read-only file is re-read on open, focus or visibility return, reque | Implemented | slices 9 |
| AC-045 | Light, Dark and System apply at once to the whole page including Preview, Source | Implemented [B] (applied and contrast computed; the appearance in browsers unchecked) | slices 10 |
| AC-046 | The choice persists across two launches of Studio on the same project, on differ | Implemented | slices 10 |
| AC-047 | No control or stored value other than the theme exists for any aspect of Studio' | Implemented | slices 10 |
| AC-048 | A missing settings file means System; an unreadable, invalid or unwritable one l | Implemented | slices 10 |
| AC-049 | `rdd validate`, `rdd init`, `rdd adopt` and `rdd update` give the same results o | Implemented | slices 10 |
| AC-050 | Every new route refuses, with the generic response, a request with a wrong Host, | Implemented | slices 4 |
| AC-051 | A write request (save, recreation, settings) without an `Origin`, with a foreign | Implemented | slices 5, 10 |
| AC-052 | Across a run that opens, edits, saves and conflicts, the terminal output, every  | Implemented | slices 4, 5, 11 |
| AC-053 | The foundation's policy headers on the page that contains the editor and the ren | Implemented by automated means as the criterion states (headers byte-equal; the guard on the real page); real-browser confirmation outstanding under `RB-002`/`Q-007` [B] | slices 1, 6 |
| AC-054 | Boundary-value cases (a document at and over the size limit, a request and a bod | Implemented | slices 4, 5, 8, 12 |
| AC-055 | A shutdown by SIGINT, SIGTERM and SIGHUP during a save completes or abandons it  | Implemented | slices 5, 9 |
| AC-056 | A snapshot of the project (names, types, bytes, modes, modification times) diffe | Implemented | slices 5, 12 |
| AC-057 | From the installed package on macOS (one Node version; the complete matrix is de | Implemented on macOS with Node.js 24.22.2 only, from the installed package (48 checks of `verify-studio`, 13 of them document checks inside the network block; consistency passed). The complete platform matrix and a complete passing `npm test` are **not** claimed | slices 11, 12 |
| AC-058 | No command, option or exit code differs from before this Story, and no line of t | **Changed**, approved (see FR-045): the golden assertion of the help text was updated and registered | slices 11, 12 |
| AC-059 | The product knowledge and package statement reconciled from this Story list the  | Implemented | slices 11 |
| AC-060 | Every control (modes, links, status actions, conflict choices, theme) is operabl | Implemented by automated component tests, computed contrast and the page's styles, as the criterion states; real screen-reader, zoom and browser confirmation not performed [B] | slices 6, 7, 9, 10 |
| AC-061 | One recorded measurement of the candidates of NFR-3 and NFR-4 on the reference d | Implemented: one recorded measurement (log, slice 12); every value of plan §7 holds; the browser's layout and paint are excluded from the figures | slices 12 |
| AC-062 | With the check of the base version failing to complete (a read failure injected  | Implemented | slices 3, 5, 7 |
| AC-063 | With a valid session cookie and the instance's Host and Origin **but without the | Implemented | slices 4, 5, 8, 9, 10 |

### 2.3 Scenarios (all six executed against their approved oracles, at process level, without a browser)

| Scenario | Outcome | Evidence |
|---|---|---|
| SC-001 Open, edit with byte fidelity, autosave and a remembered theme | Implemented | `apps/cli/test/studio-document-scenarios.test.ts` (slice 10); the settings file is written as two-space JSON with a final line feed (Product Owner accepted, 2026-12-09; the plan's compact oracle layout was an inconsistency, resolved in slice 10); re-run in the slice 12 full run |
| SC-002 Following links to documents, sections and read-only files | Implemented | same file (slice 8): the 13 outcomes, history, a recording listener received nothing |
| SC-003 Another writer: follow, conflict, compare and explicit choices | Implemented | same file (slice 9), with a hold point for the changed-again case |
| SC-004 Failed saves, interrupted saves, disappearance and recreation | Implemented | same file (slice 9): injected failures, SIGKILL at `prepared`, `before-rename`, `after-rename` |
| SC-005 Unreliable observation, Studio stopping and a lost capability | Implemented | same file (slice 9) and the installed variant in `verify-studio` (slice 11: `documents-lost-capability-refused` and its neighbours, inside the network block) |
| SC-006 Authorization, containment, protected names and inert content | Implemented | same file (slice 10); the static-markup step is asserted on the renderer's output in `documents-render.test.tsx` |

### 2.4 Non-functional requirements

| ID | Outcome | Evidence |
|---|---|---|
| NFR-1 Local-first and private | Implemented | no non-loopback connection: the installed document checks ran inside the block with its positive control; the guards |
| NFR-2 Security posture | Implemented | slices 1, 4; capability-only channel, no HTTP route, unchanged policy |
| NFR-3 Bounded resource use | Implemented | every bound of plan §7 has a case at the bound and one beyond; four gaps found and closed in slice 12 |
| NFR-4 Responsiveness | Implemented, measured (DOM-free scope) | slice 12: channel read 13.4 ms and render 104 ms against 1 s; mode switch 15.1 and 73.5 ms against 300 ms; external change 249.7 ms against 3 s; save visible at 1,042.6 ms (idle) and 5,220.5 ms (continuous); typing 1.4 ms recorded |
| NFR-5 Platforms | Implemented | macOS only, Node.js 24.22.2; the complete matrix not re-run, stated |
| NFR-6 Accessibility | Implemented within the criterion's scope [B] | AC-060 |
| NFR-7 Test isolation and proportion | Implemented, with one disclosed deviation | seams and hold points, no sleeps as oracles; the circuit-breaker deviation at the slice 11 gate is recorded in the log and was not authorized for future Stories |
| NFR-8 Licensing | Implemented | all 64 added bundled packages MIT, each license reproduced in `THIRD-PARTY-NOTICES.md` |
| NFR-9 Separation | Implemented | Core owns every file fact and write; guards |

### 2.5 Business rules, plan decisions, safeguards and risks

BR-1 to BR-11: Implemented (slices as in the Tasks coverage table). **BR-10 (guarantees and limits):** the tested guarantees are asserted by the slice tests and the limits are stated in `studio-documents`. PD-1 to PD-6, FS-1 to FS-5 (FS-2 Option A), SG-1 to SG-4, E-1 to E-8: Implemented as approved; the disclosed refinements (the second Core port module, the working directory resting at the launch-time root, the return by `..` first) are recorded in the log. **Accepted residuals, approved by the Product Owner in the Plan:** the check-to-replace window (measured once at 395 µs) and `createIfAbsent`'s concurrency residual (conditional creation, never called exclusive). R-1 (the stylesheet transform under the policy in real browsers) and R-8 (editor behavior only a real browser shows): recorded unverified, under `Q-007`/`RB-002`. R-2 to R-7, R-9: mitigated and verified as the Tasks table states.

## 3. Registries

- **Registered:** `Q-014` (SC-002 latency, deferred by the Product Owner) and `Q-015` (Recreate ignored while a save is in flight; a small presentation gap, no data risk).
- **Appended, no new Issue:** `Q-012` (the `observation-watch` recurrence, deferred by the Product Owner); `Q-007` and `RB-002` (pointers: the document workspace was not checked in any browser; this candidate settles none of their parts); `Q-013` (the statement correction the Product Owner required was made in this candidate; **the Issue stays Open**, a mandatory pre-release obligation linked to `RB-002`).
- **Unchanged:** `Q-003`, `Q-006`, `Q-008` to `Q-011`, `RB-001`, and every other entry; nothing resolved, renumbered, deleted or downgraded. No Release Blocker was designated or withdrawn; only the Product Owner does.
- **Release blockers for the version that remain:** `RB-001` and `RB-002` (and so `Q-007` and `Q-013`'s obligations).

## 4. Verification, review and obligations

- **Local verification on macOS 27.2.1 (arm64), Node.js 24.22.2 only.** Slice gates: `tools/distribution` 583 of 583, then 2143 of 2143 for the distribution, Studio and CLI workspaces through the reporter. Candidate gates and the failed `npm test` gate: section 1 and the log, slice 12. Tracked evidence: [`evidence/059a8131…1595/`](./evidence/059a81316b075cd2b23b5af7076340087201545ba5716563ea77f52f27a31595/) (50 files); raw evidence outside the repository at `~/rdd-toolkit-evidence/005-document-viewer-and-editor/` until now.
- **Independent review:** none due (no Show-Runner profile exists). **Product Methodology obligations:** none.
- **Not verified, and stated as such everywhere the package describes the feature:** the editor and the rendering in any browser, input methods, screen readers, zoom, Safari and Chrome (`Q-007`/`RB-002`); hostile terminal output (`Q-013`); physical power loss or an operating-system crash during a save; Node.js 20 and 22 and Linux; a complete passing `npm test`.
- **Deviations the Product Owner approved or accepted (2026-12-09):** the narrow amendment of FR-045 and AC-058; two-space JSON for the settings file; the per-connection raise of the message limit through a private field of the pinned `ws` 8.23.1 (fail-closed, documented, guarded, regression-tested); the 64th bundled package `escape-string-regexp@5.0.0`, the optional `installedAt` descriptor field and the corrected `checkPageOrigins` expression; the slice 11 gate's circuit-breaker deviation, accepted **without precedent for future Stories**.

## 5. Fundamental knowledge updated

Verified current behavior was promoted from this Story to the canonical sources below (agents drafted, each statement checked against the source, the tests and the implementation log; **where the plan and the code differed, the code and the log were followed**). History, plans, the PA-1 proposal and Story-specific narrative stay in Ongoing.

| File | Change |
|---|---|
| [`product/studio.md`](../../../../fundamental/product/studio.md) | New section **Documents**: what opens and what is refused, protected names (name-based, no secret detection), containment, Preview rendering rules, Source and byte fidelity, autosave, status words, the conditional save, external change and conflict, links and navigation, the theme and its one setting, authorization, bounds, lifecycle, project integrity, the leftover temporary, guarantees and non-guarantees aligned with the shipped `studio-documents` disclosure, limitations; corrected every sentence made false (Studio read-only toward the project, no content read, the lock as the only write, no setting, message bound, the page description, limitations); verification state names the candidate and the failed-with-deferral `npm test` |
| [`product/cli.md`](../../../../fundamental/product/cli.md) | The amended `rdd studio --help` sentence (narrow amendment of FR-045 and AC-058) and the corrected statement of what Studio writes |
| [`product/project-validation.md`](../../../../fundamental/product/project-validation.md) | One sentence: Studio's save temporary and the settings file are not findings |
| [`product/distribution.md`](../../../../fundamental/product/distribution.md) and [`technical/distribution.md`](../../../../fundamental/technical/distribution.md) | 185 entries; 71 bundled packages and 75 policy tokens; the optional `installedAt` field; the origin-scan rule; `document-run.ts` and the 48-check `verify-studio`; the new and corrected disclosures; the candidate `059a8131…1595` and its gates, with the `npm test` gate stated as failed with approved deferral |
| [`technical/studio.md`](../../../../fundamental/technical/studio.md) | Server and page modules, the document protocol and service, first paint, the page libraries, guards, seams and suites; stale guard descriptions corrected |
| [`technical/project-initialization.md`](../../../../fundamental/technical/project-initialization.md) and [`technical/workspace-architecture.md`](../../../../fundamental/technical/workspace-architecture.md) | Core's second port module (anchored section, exact reads, conditional replacement and creation), the single `process.chdir`, SG-1, the changed guard rule, the Studio-to-Core boundary |
| [`technical/build-and-tooling.md`](../../../../fundamental/technical/build-and-tooling.md) | The page's libraries (24 pinned direct packages), the transforms, the one-chunk rule, the page-origin scan |
| [`technical/project-observation.md`](../../../../fundamental/technical/project-observation.md) | Three minimal edits: the port is no longer the only Core file that touches the filesystem; a cross-reference to document access; the residual's acceptance still does not extend to content |
| [`testing/test-infrastructure.md`](../../../../fundamental/testing/test-infrastructure.md) and [`tests/README.md`](../../../../../tests/README.md) | Document suites, the test page client, fixture seams, scenarios, bounds, integrity and measurement tests, the new guards, the cross-workspace lesson (the `tools/methodology` guard is not run by per-workspace gates), the failed-with-deferral gate state, and the section for Studio's document checks |
| [`README.md`](../../../../fundamental/README.md) | Index rows, the verification line, and the "not yet established" statements (Studio now includes documents; the settings file is persisted data) |

**Corrections made while reconciling (not changes of behavior):** (1) the log's "22 direct packages" is a miscount: `apps/studio/package.json` pins **24** (the 22 listed plus `@types/mdast`, types only, and the log's list itself counts 24); Fundamental says 24. (2) The Story v2/004 candidate's installed Studio run holds **34** checks (24 inside the block and 10 terminals), not 35; Fundamental now says 34 (Story v2/004's own closing records are history and were not edited). (3) The log's "13 document checks" are 14 records, the first being the block's own effective-control record; the run is 13 + 11 + 14 + 10 = 48. (4) `documents-statement.test.ts` has 9 tests, not 12. (5) The packaged page script is 1,294,305 bytes (the slice 6 figure of 1,284,643 was the first measurement). (6) The document module is disposed after both the terminals and the observation, not before the observation. None changes an outcome of the audit.

**Not promoted (unverified or not current):** case-sensitive volumes (only case-insensitive APFS was tested), the exact exit message of the working-directory latch, and any real-browser behavior.


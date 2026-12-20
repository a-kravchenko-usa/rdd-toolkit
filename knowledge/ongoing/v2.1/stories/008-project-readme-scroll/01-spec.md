# 008-project-readme-scroll — Specification

## 1. Overview

Studio's Visual World gains one small object: a **scroll** that opens the project's root `README.md` in the existing document window, read-only. It stands near the fruit tree (the Git tree) and the version rocket on Ongoing's root, appears only when the project has a root `README.md`, and gives access to that one file without widening what Studio may read.

## 2. Problem Statement

Studio shows the project's `knowledge/` and nothing else of the project. The root `README.md` is usually the first document a person writes about a project, but it lies outside `knowledge/`. Today it can be reached only through a link written inside a Knowledge document, which is not a dependable entry point.

## 3. Goals

- One obvious, in-world way to read the project's root `README.md`.
- No new kind of file access: the README is read through what Studio already allows, as a read-only linked project file.
- An object that looks and behaves like its neighbors, in both themes.

## 4. Scope & Out of Scope

**In scope:** the scroll object (appearance, placement, tooltip, activation, keyboard and assistive access); knowing whether the root `README.md` is there; opening it in the existing document window as a read-only Markdown document; the Product Owner's visual approval of the object in the Sandbox before implementation.

**Out of scope:** any other root file (`CHANGELOG.md`, `LICENSE`, `readme.md` in another spelling, a `README` in a subfolder); a file browser or a list of project files; editing, saving or recreating the README; new document windows, a new renderer or any new document infrastructure; search of the README's words (Knowledge Search stays `knowledge/` only); changes to Studio's protected names, containment or size and text limits; creating a README when none exists; a README of Fundamental's city or of any folder of the world.

## 5. User Stories

- As a developer who opened Studio on my project, I want to open the project's README from the world, so that I can read what the project says about itself without leaving Studio.
- As a developer whose project has no README, I want the world to show nothing for it, so that the world does not suggest something that is not there.

## 6. Functional Requirements

- **FR-001 Object.** The Visual World has one new interactive object, drawn as a **scroll**, in the world's existing artistic style, proportions and interaction conventions, as its own drawing (never a generic icon).
- **FR-002 Placement.** The scroll stands on the ground of Ongoing's root, **near the fruit tree and the version rocket**, and scrolls and turns with that level as they do. Its exact place and size are settled in the Sandbox and approved by the Product Owner.
- **FR-003 Presence.** The scroll is shown **only while the project's root `README.md` is available** (BR-1). When it is not, **nothing is drawn and no space is reserved**: the world looks and is laid out exactly as it was before this Story, for every existing object.
- **FR-004 Truthful presence.** Whether the scroll is shown follows the project as it actually is (the constitution's *Filesystem truth*), and never claims a README that is not there. When Studio opens the README and finds it gone or no longer openable, the existing fixed refusal sentence is shown (OQ-2 settles when the scroll itself is updated).
- **FR-005 Opening.** Activating the scroll opens the project's root `README.md` in the **existing document window** (the pinned window; unpin, close, Preview and Source, the theme and the refusal sentences are those of every document). No new window kind, renderer or viewer is introduced.
- **FR-006 Read-only.** The README opens as a **read-only linked project file**: Preview (the existing Markdown rendering, unchanged) and Source, no editing, no save, no recreation, and the existing statement that the document is read-only and why. Studio never writes to it.
- **FR-007 Access limited to this file.** The Story grants **no general access** to files outside `knowledge/`. The scroll names exactly the file `README.md` at the project root, with that exact spelling; no page-supplied path other than that one is gained by it. Every existing guard applies to the README unchanged: the canonical project-relative path rules, the no-link containment, exact names, the protected names, the 2 MiB, UTF-8 and regular-file limits, the authenticated channel and the terminal capability.
- **FR-008 Links inside the README.** Links in the README behave as they do in any linked project file today (inside-Studio links, outside web links by the user's own click, blocked or broken classes); this Story changes none of them.
- **FR-009 Tooltip and name.** The scroll's tooltip, and its accessible name, identify it as **"Project README"**.
- **FR-010 Interaction conventions.** The scroll is reachable and activatable by pointer and by keyboard, has a visible focus and hover state like its neighbors, is available to assistive technology (including the entries list the world keeps for the keyboard, if its neighbors are there), and follows the reduced-motion preference (a still drawing; any ambient motion declarative, as the neighbors').
- **FR-011 Themes.** The scroll is drawn for both the light and the dark theme, and its words meet the world's existing contrast rule.
- **FR-012 Sandbox approval.** Before implementation, the scroll's **appearance, placement and interaction** are shown to the Product Owner in the Sandbox (both themes, with and without the README, with its neighbors) and approved explicitly. The Sandbox is mandatory for this Story and is not skipped.
- **FR-013 Presentation boundary.** The object, as part of the shared presentation implementation, exposes no machine capability to its consumer: it works only on the presence and the activation handler its consumer supplies. Studio's real file access stays in Studio.

## 7. Business Rules

- **BR-1 Available.** The README is *available* when the project root holds a file named exactly `README.md` that Studio's existing rules allow it to open as a previewable file (a regular file reached without a link, not protected, within the size and text limits). A `README.md` that is a link, too large, not text or unreadable is **not available**: the scroll is not shown (OQ-1). "Not text" is judged on the bounded prefix that the existing link check reads; that prefix does not guarantee that the whole file is valid text. A `README.md` whose later bytes are not valid text can show a scroll whose opening then gives the existing *not text* sentence, and the scroll is hidden at the next check. No additional validation is introduced for this edge case.
- **BR-2** The README is a **linked project file**, never a Knowledge document: it is never editable, never subject to the read-only archive rules, and never part of Observation's `knowledge/` area.
- **BR-3** The scroll never opens anything but the root `README.md`.
- **BR-4** Absence is silent: no placeholder, no empty place, no message about a missing README.

## 8. Non-Functional Requirements

- **Security and privacy.** No HTTP route is added; the gate and the capability model are unchanged. Content and names appear only in authenticated responses to the page, as for every document. Whether the one fixed name is available is the only new fact Studio learns about the project outside `knowledge/`. To classify it, Studio reads, inside the server only, the bounded prefix that the existing link check reads, sends none of that content to the page, keeps none of it and learns nothing about any other file. As for every link check, the exact-name verification reads the project root directory's names inside the server to confirm the exact spelling `README.md`; that listing is cached for the request, never sent to the page, and no directory listing is shown or returned. (Wording corrected on 2026-12-18 with the Product Owner's approval of the plan.) Affected data: the existence and the text of the project's root `README.md` (user-owned, read-only to Studio); no new data is stored, cached or indexed, and nothing is sent anywhere.
- **Local-first and version-control independence.** No cloud service, no Git use and no dependency on the project being a Git repository.
- **Performance.** The check for the README adds no scan of the project, no recurring timer of its own and no delay of readiness, the browser opening or shutdown.
- **Product obligation PM-1 (Public Documentation currency)** applies: product behavior and a user-visible statement change. The pages that declare `studio.md` or `visual-world.md` as sources and describe this behavior are **`studio/visual-world`** and **`studio/knowledge`**; `reference/glossary` and `studio` are to be checked by Plan's impact mapping. Plan maps the updates, Implement makes and validates them, Reconcile re-runs the impact check after updating Fundamental. No availability term or publication restriction is affected. PM-2 (presentation releases) is not triggered by this Story unless the presentation package changes require a release, which Plan assesses.

## 9. Acceptance Criteria

- **AC-001** In a project with a regular, readable `README.md` at its root, Ongoing's root shows a scroll near the fruit tree and the rocket. *(FR-001, FR-002, FR-003)*
- **AC-002** In a project with no root `README.md`, no scroll is in the world, and the positions and sizes of the other objects equal those of the same world before this Story. *(FR-003, BR-4)*
- **AC-003** A `README.md` that is a symbolic link, a file over 2 MiB, a non-text file or a directory, or a spelling such as `readme.md` or `Readme.md`, gives no scroll. *(FR-003, BR-1, FR-007)*
- **AC-004** Activating the scroll by pointer, and separately by keyboard, opens the root `README.md` in the existing pinned document window, in Preview, rendered by the existing Markdown renderer. *(FR-005, FR-010)*
- **AC-005** The opened README offers Preview and Source only, no editing and no save; it states that it is read-only and why; the file on disk is byte-for-byte unchanged after any interaction. *(FR-006, BR-2)*
- **AC-006** No request that the scroll causes can read any path other than `README.md` at the root: a page message naming another path through the scroll's entry is refused as before, and every existing refusal class (outside the project, link, protected, too large, not text, not found) still applies to the README. The existing containment, protected-name and capability tests pass unchanged. *(FR-007, BR-3)*
- **AC-007** When the README is removed or replaced by a link while the page is open and the scroll is activated, the existing fixed refusal sentence is shown and nothing else is read; when the page next follows the project as OQ-2 decides, the scroll is not shown. *(FR-004)*
- **AC-008** Links inside the opened README behave exactly as in other linked project files. *(FR-008)*
- **AC-009** Hovering or focusing the scroll shows "Project README", and its accessible name is "Project README". *(FR-009, FR-010)*
- **AC-010** The scroll has focus and hover states like its neighbors, is drawn still under reduced motion, and is drawn in the light and the dark theme with every word meeting the world's contrast rule. *(FR-010, FR-011)*
- **AC-011** A Sandbox case shows the scroll with its neighbors in both themes, with and without a README, and the Product Owner has recorded an explicit approval of its appearance, placement and interaction before any implementation work begins. *(FR-012)*
- **AC-012** The object receives its presence and its activation handler from its consumer and holds no server, filesystem, network, storage, shell, terminal or agent access; the presentation package's boundary checks pass. *(FR-013)*
- **AC-013** Studio makes no write to the project, adds no HTTP route, sends or shows no directory listing to the page (the existing exact-name verification reads the root directory's names inside the server only, as for every link check) and starts no process because of the scroll; the affected public Documentation pages are updated and their validation passes. *(FR-007, NFR security, PM-1)*

## 10. Edge Cases

- The project root has no `README.md`, or only `readme.md`/`README.markdown`: no scroll (BR-1, BR-4).
- `README.md` is empty: it is available; the existing "This file is empty" behavior of a document applies.
- `README.md` is created or deleted while Studio runs (FR-004, OQ-2).
- `README.md` is a symbolic link, including one pointing inside the project: not available (BR-1).
- The README is already open in a document window (for example reached by a link): activating the scroll follows the existing rule for opening a document that is already open.
- The pinned window holds a document with unsaved text: the existing question about held text applies; the scroll adds none of its own.
- The page has lost the terminal capability: the scroll behaves like every document entry (cannot read; the existing restart sentence).
- Small windows: the scroll must not hide or be hidden by its neighbors or the search kite more than the existing objects do; the Sandbox shows it.
- Fundamental's city and non-root levels: no scroll (FR-002).
- A project whose README is large Markdown with many links or tables: rendered by the existing renderer, within its limits.

## 11. Dependencies

- `knowledge/fundamental/product/studio.md`: *What can be opened* (linked project files), *Protected names*, *Containment*, *Authorization, on the channel only*, *Preview*; and `technical/studio.md`.
- `knowledge/fundamental/product/visual-world.md`: the rocket, the fruit tree, the objects' conventions, reduced motion, contrast; and `technical/visual-world.md`; the shared presentation package (Story `v3/005`).
- **Statements this Story changes at Reconcile (with the Product Owner's approval of this specification):** `visual-world.md` "*Studio draws the two knowledge cities and nothing else of the project*" gains the scroll as the one object about the project outside `knowledge/`; `studio.md` gains that the root `README.md` has a dedicated entry point and that Studio now learns whether that one file is there. No existing statement of containment, protected names or read-only linked files changes.
- PM-1: the Documentation pages named in section 8. No Issue or Known Behavior decision of v3 applies to this scope (the nearest records, `Q-022` on the search kite over objects in small windows, only inform the Sandbox's small-window check).

## 12. Open Questions

**All three were resolved by the Product Owner on 2026-12-18 as recommended** (BR-1 and FR-003 hide an unavailable README; OQ-2 reuses the existing connection and focus/visibility refresh with no new watcher or timer; the scroll is on Ongoing's root only). Plan resolves how "available" (BR-1, which includes text eligibility) is established without the presence check reading content, reusing existing validation.

- **OQ-1 Unopenable README.** The specification hides the scroll when `README.md` exists but could not be opened (a link, too large, not text). The alternative is to show the scroll and let the document window say why it cannot open. *Recommendation:* hide it; the scroll then never leads to a refusal on first press.
- **OQ-2 Following changes while Studio runs.** Observation covers only `knowledge/`. *Recommendation:* no new watcher or timer: the scroll's presence is read when the page connects and again on the occasions on which the page already re-checks open documents (regaining focus or visibility), and activation always tells the truth. The alternative (reading only at connection) can leave a stale scroll until reload.
- **OQ-3 Other levels.** *Recommendation:* the scroll stands on Ongoing's root only, like the tree and the rocket; Fundamental's city has none. The Sandbox can show the alternative if the Product Owner wants the scroll in both cities.

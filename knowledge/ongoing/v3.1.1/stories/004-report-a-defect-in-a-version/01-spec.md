# 004-report-a-defect-in-a-version — Specification

**Approved by the Product Owner on 2026-12-25.**

Marks such as **(D-1)** show where a detail of [section 10](#10-small-details-decided) applies.

## 1. Overview

In Studio, "Report a defect" moves from the root of Ongoing into the version it concerns, and its letter names that version. The letter of New Story names its version too.

## 2. Problem Statement

"Report a defect" stands at the root of Ongoing and sends `/rdd-fix` without a version. With several versions in development, nobody can tell which one the defect belongs to. New Story stands inside a version, but its command does not name it either.

This Story replaces the placement approved in Story [v2/010](../../../v2/stories/010-visual-command-integration/01-spec.md) (FR-007, AC-007).

## 3. Scope & Out of Scope

**In scope:** where "Report a defect" stands, what the letters of "Report a defect" and New Story carry, the server's check, and the texts that describe them: public Documentation, Fundamental and the contract of the shared presentation package.

**Out of scope**

- Any new drawing, and any change to the letter's design.
- The methodology and its Skills: 3.1.1 is frozen.
- New Story inside a Superstory, New Version, and the commands of Stories and Superstories.

## 4. User Stories

- **US-1.** As a developer with several versions in development, I report a defect inside the version it belongs to and only describe it.
- **US-2.** As the same developer, I start a New Story and the agent knows its version without asking.

## 5. Functional Requirements

**Placement**

- **FR-001.** The root of Ongoing no longer offers "Report a defect". New Version stays.
- **FR-002.** The level of a version recorded `In Development` offers "Report a defect", with the existing drawing of the unbuilt workshop, after the version's own entries **(D-1)**.
- **FR-003.** In any other version, also one whose status cannot be read, the action is absent and the level says why **(D-2)**.
- **FR-004.** The "Report a defect" button on a real `fixes` folder follows the same rule: present only in a version recorded `In Development`.

**The letters**

- **FR-005.** Both "Report a defect" controls open the letter with the version's path already in the text, for example `knowledge/ongoing/v3.1.1`, and the cursor on the next line, as in the letters of Plan and Tasks. The command sent begins `/rdd-fix knowledge/ongoing/v3.1.1`.
- **FR-006.** The letter of New Story at a version's `stories/` level carries the version's path in the same way: `/rdd-specify knowledge/ongoing/v3.1.1`, then the description **(D-3)**.
- **FR-007.** A text that is empty, or holds nothing but the version's path, counts as an empty description. The letter does not send it and says so with today's words, and the server refuses it too **(D-4)**.

**The server**

- **FR-008.** Before it starts the agent for "Report a defect", the server reads the version's status from the disk. If it is not `In Development` or cannot be read, nothing starts and the letter keeps the text, as for Release and Rename Version. The existing check for New Story stays.

**Descriptions**

- **FR-009.** The contract of the shared presentation package (`CONTRACTS.md`) says where "Report a defect" stands, that its request names a version, and what the two letters carry. It stays at major 1 **(D-5)**.
- **FR-010.** The affected public pages and Fundamental describe the new behavior ([section 9](#9-dependencies)).

## 6. Business Rules & Non-Functional Requirements

- **BR-1.** With no version `In Development`, "Report a defect" is offered nowhere. This is intended.
- **BR-2.** An action stays an action: named as one in the list of entries, never entered or counted, and its look never says that something runs or is done.
- **NFR-1.** The controls stay reachable by keyboard and through the list of entries, as today.
- **NFR-2.** Both supported agents, Claude Code and OpenAI Codex, get the same text.

## 7. Acceptance Criteria

- **AC-001 (FR-001).** The root of Ongoing offers New Version and no "Report a defect", in the world and in the list of entries.
- **AC-002 (FR-002, BR-2, NFR-1).** With two versions `In Development`, each one's level offers "Report a defect" with the existing drawing, and each opens a letter for its own version, by pointer and by keyboard.
- **AC-003 (FR-003, BR-1).** In a version recorded `Released`, and in one whose status cannot be read, the action is absent and the level gives the reason. With no version `In Development`, no level offers it.
- **AC-004 (FR-004, FR-005).** A focused `fixes` folder has the button in a version `In Development`, and its letter carries that version's path. In a `Released` version it has no button.
- **AC-005 (FR-005, NFR-2).** After the user describes a defect, the exact command shown and sent is `/rdd-fix`, the version's path and the description, for each agent in its own command form.
- **AC-006 (FR-006, NFR-2).** The same holds for New Story with `/rdd-specify`. New Story inside a Superstory sends exactly what it sends today.
- **AC-007 (FR-007).** With only the pre-filled path, or an empty text, Send does not send and the letter says "Describe the defect first" or "Describe the Story first". The server refuses such a request as well.
- **AC-008 (FR-008).** If the version becomes `Released` or its status unreadable while the letter is open, Send starts nothing, gives the reason and keeps the text.
- **AC-009 (FR-009).** `CONTRACTS.md` describes the placement, the request and the two letters; no exported name is removed or renamed.
- **AC-010 (FR-010).** No public page and no Fundamental document still says that "Report a defect" stands at the root, or that New Story's letter does not add the version. The Documentation validator passes.

## 8. Edge Cases

- **A version with a real `fixes` folder** shows both the workshop and the folder's button. Both do the same.
- **The version's folder disappears** while the letter is open: refused as gone, and the text is kept.
- **The user changes or deletes the path in the text:** see **(D-6)**.
- **A project without readable records:** no version is known to be `In Development`, so the action is absent, as New Story is today.

## 9. Dependencies

- **Skills, checked on 2026-12-25.** They need no change, and the installed and the distributed copies are identical.
  - `rdd-fix`: "use the explicit active version, otherwise the sole `In Development` version; if several are active, ask".
  - `rdd-specify` takes the version rules of `rdd-register-story`: "Use the explicitly requested existing version only if its Version Control Hub records `In Development`".
  - Neither defines a special form for a path. A path such as `knowledge/ongoing/v3.1.1` names exactly one existing version, so it meets both rules. This was read, not tried with a real agent.
- **PM-1, public Documentation.** The impact check was run: it already lists 24 pages because of earlier work in this version, so the pages were also searched by content. By content, this Story affects:
  - `studio/terminals`: the section "New Story, New Version and Report a defect", with its opening sentence about an empty text and its paragraph that New Story does not add the version, and step 2 of the letter;
  - `studio/visual-world`: the paragraph about the root of Ongoing.
  - `reference/glossary` names the controls only and stays true. Page digests wait for the one check before the release, as the Product Owner directed for this version.
- **PM-2:** no presentation release is produced. **PM-3:** a changelog entry at Reconcile.
- **Fundamental, at Reconcile:** `product/studio.md`, `product/visual-world.md`, and `technical/studio.md`, `technical/visual-world.md` or `testing/test-infrastructure.md` where they describe the changed parts.
- **Known Behavior, Issues:** none applies.

## 10. Small details decided

- **D-1.** The workshop stands last in the version's level, as New Story stands last in `stories/`.
- **D-2.** The version's level already explains a missing Release action. One sentence covers both, for example "No release or defect action: v3.1 is recorded Released."
- **D-3.** Where the New Story letter offers "Superstory" instead of "Story", the version's path stays in the text. `/rdd-superstory` resolves its version by the same rule.
- **D-4.** Today's words stay: "Describe the defect first" and "Describe the Story first".
- **D-5.** No name of the package changes, but a consumer that handles the "Report a defect" request now receives a version with it instead of no target. The contract says so.
- **D-6.** The text stays editable, as in the letters of Plan and Tasks, and is sent as the user leaves it. The letter's head always names the version, and the server checks that one.
- **D-7.** The terminal that a defect report opens is labeled with its version ("Version v3.1.1") instead of "Defect". The command `/rdd-fix` stays in its title.

## 11. Open Questions

None.

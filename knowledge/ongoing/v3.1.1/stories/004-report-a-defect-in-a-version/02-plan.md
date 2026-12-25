# 004-report-a-defect-in-a-version — Technical Plan

**Approved by the Product Owner on 2026-12-25.**

For the approved [specification](./01-spec.md).

## 1. Outcome in short

- Small change in four places: where the world puts the action, what the letters open with, which target `/rdd-fix` takes, and what counts as an empty text.
- **The server's status check already exists.** Every command whose target is a version is checked from the disk. `/rdd-fix` joins it by taking a version as its target.
- No new drawing, message type, file format or dependency. Nothing is stored.

## 2. Surface and verification class

User-facing feature: typecheck, lint, unit, component and integration tests, and four browser scenarios ([section 6](#6-verification)). No Show-Runner profile is configured, so no review is required.

## 3. Changes

### 3.1 Shared rules

| File | Change |
|---|---|
| `packages/agents/src/command-contract.ts` | `COMMAND_TARGETS["rdd-fix"]` becomes `["version"]`. The channel then refuses a defect report without a version as a malformed message, as it does for Release |
| `packages/core/src/shared/targets.ts` | New pure function `carriedVersion(command, kind, path)`: the version's path that a letter carries, for `/rdd-fix` in a version and for `/rdd-specify` and `/rdd-superstory` at a `stories/` folder; otherwise nothing. Exported from `packages/core/src/index.ts` for the server. The page already imports this module directly |

One function gives both sides the same path, so the pre-filled text and the refusal of an empty one cannot drift apart.

### 3.2 The world (`packages/presentation/src/world/`)

- **`ongoing.ts`, `ongoingActions`:** the root keeps New Version only. A version's own level gets "Report a defect" (`@action/fix/<version>`, the same `unbuilt-workshop` object) as its last entry, when the version is recorded `In Development`. Its request is `rdd-fix` with that version as the target.
- **`ongoing.ts`, `entryAction`:** also takes the recorded facts and the folder's place, and answers for a `fixes` folder only in a version `In Development`. `city.ts` passes them through the city's configuration, beside `actions` and `release`.
- **`ongoing.ts`, `releaseWords`:** the sentence becomes "No release or defect action: v3.1 is recorded Released." or "…: v3.1's status cannot be read." **(D-2)**

The drawing, the list of entries, the keyboard and the flight of the letter need no change: they work for any action in any level.

### 3.3 The letters (`packages/presentation/src/commands/composer.ts`)

- **`prefillOf`** answers `carriedVersion(…)` for these letters. `openingText` already adds the line break, so the cursor stands on the next line. Release and Rename Version keep their texts, and so does New Story inside a Superstory.
- **`textWords`:** a text that, trimmed, is only the carried path is an empty description, with today's words. Choosing "Superstory" keeps the text **(D-3)**.

### 3.4 Studio

- **`apps/studio/src/server/commands.ts`:** the check for an empty text also refuses a text that is only the carried path (`blank`). The status check needs only its comment corrected.
- **`apps/studio/src/page/terminal/TerminalCloud.tsx`:** the word "Defect" goes, because a defect report always has a target. The header then reads "Version v3.1.1" by the existing rule **(D-7)**.

### 3.5 Texts

- **`packages/presentation/CONTRACTS.md`:** in the `handlers` row, where "Report a defect" stands and that `action` receives `{ command: "rdd-fix", target: { kind: "version", path } }`; in the row of the draft functions, what the two letters open with. The lists of names stay as they are, and `components` stays at major 1 **(D-5)**.
- **`public-documentation/content/studio/terminals.md`:** step 2 of the letter, and the section `{#new}`: its opening sentence, the row "Report a defect" and the paragraph about New Story and the version. The section's name and identifier stay.
- **`public-documentation/content/studio/visual-world.md`:** the root holds one action; "Report a defect" stands in a version.
- **At Reconcile:** Fundamental (`product/studio.md`, `product/visual-world.md`, `technical/studio.md`, `technical/visual-world.md`, `testing/test-infrastructure.md`) and the changelog.

## 4. Cross-cutting requirements

- **Data and classifications:** none. The path was already visible in the letter's head.
- **Registries, storage, migrations, dependencies:** none.
- **Constitution:** no project file is written, no Git is used, and Studio enforces no methodology rule; the status check decides only whether Studio starts the agent. The methodology and its Skills are not touched.
- **PM-1:** the two pages above, with the Documentation validator at the slice that changes them. The impact check is repeated at Reconcile. Page digests wait for the one check before the release.
- **PM-2:** no presentation release. **PM-3:** a changelog entry at Reconcile.

## 5. Order of work

Two parent slices are enough:

1. **"Report a defect" in a version:** the target, the placement, the letter, the refusals, its part of `CONTRACTS.md` and of the public pages.
2. **New Story names its version:** the letter with "Story" and "Superstory", the refusal of an empty description, and its part of the texts.

## 6. Verification

### 6.1 Unit, component and integration tests

Existing tests that state the old placement, the empty letter or a defect report without a target are updated: the approved specification makes them out of date. No other assertion is changed.

| Check | Where | Covers |
|---|---|---|
| **VC-1** Placement: root without the action; last in each version `In Development`; absent with the sentence for `Released`, another word, unreadable, not read and no records; two versions each get their own | `packages/presentation/test/world/actions.test.ts`, `ongoing.test.ts` | FR-001 to FR-003, BR-1, BR-2; AC-001 to AC-003 |
| **VC-2** The button of a `fixes` folder: present with its version, absent in the other states | `actions.test.ts` | FR-004; AC-004 |
| **VC-3** `carriedVersion`: each command and kind that carries a path, and those that do not | `packages/core/test/targets.test.ts` | FR-005, FR-006 |
| **VC-4** The letters: opening text; path only, path with blanks, empty text are refused with today's words; a description is accepted; "Superstory" keeps the path; a New Story inside a Superstory, Release and Rename Version are unchanged | `packages/presentation/test/commands/superstory-letter.test.tsx`, `commands.test.tsx`, `apps/studio/test/page/commands/composer.test.ts` | FR-005 to FR-007; AC-005 to AC-007 |
| **VC-5** The server: a started defect report has exactly the expected argument; `Released` and unreadable are refused; path only and empty are refused as `blank` for both commands; a target of another kind closes the connection; nothing starts in any refusal | `apps/studio/test/commands-dispatch.test.ts` | FR-007, FR-008, NFR-2; AC-005 to AC-008 |
| **VC-6** Each agent's own command form | `apps/studio/test/commands-agents.test.ts` | NFR-2; AC-005, AC-006 |
| **VC-7** The page: the list of entries, the terminal's header | `apps/studio/test/page/commands/layout.test.tsx`, `page/porthole.test.ts` | NFR-1; AC-001 |
| **VC-8** The package's names equal its contract; command targets | `packages/presentation/test/contract-document.test.ts`, `packages/agents/test/rename-version-command.test.ts` | FR-009; AC-009 |
| **VC-9** Documentation validator, and a search of the pages for the old statements | `public-documentation` | FR-010; AC-010 (Fundamental's part at Reconcile) |
| **VC-10** Existing browser checks that look at these levels: readable words in every level, and Studio's layout baseline | `tests/browser/test/world-contrast.test.ts`, `bc-01.test.ts` | FR-002 |

Other test files that send a defect report without a target only as sample input (such as `commands-continue.test.ts`) get the new target.

The layout baseline is expected to stay equal, because it does not measure single buildings. If it differs, that is a finding to report, not a reason to rewrite the baseline.

### 6.2 Scenarios

One new file, `tests/browser/test/version-actions.test.ts`, with the fixture agent, in Chromium and WebKit.

### SC-001: A defect is reported in its own version [Happy Path]
- **Target Surface:** Studio in the browser
- **Precondition:** A synthetic project with `v1` and `v2`, both `In Development`; one agent integration with the fixture agent.
- **Steps:**
  1. Open Studio and read the root's list of entries.
  2. Enter `v2` and activate "Report a defect" by the keyboard.
  3. Type "The title overlaps" and press Send.
- **Expected Result (Pass/Fail Oracle):** The root lists New Version and no "Report a defect". The letter opens with `knowledge/ongoing/v2` and the cursor on the next line. The agent starts once, and its last argument is exactly `/rdd-fix knowledge/ongoing/v2`, a line break and the typed text. The terminal's header names "Version v2".

### SC-002: A New Story names its version [Happy Path]
- **Target Surface:** Studio in the browser
- **Precondition:** As SC-001, with `/rdd-superstory` installed.
- **Steps:**
  1. Enter `v1`, then `stories`, and activate New Story.
  2. Type a description, choose "Superstory", then "Story" again, and press Send.
- **Expected Result (Pass/Fail Oracle):** The version's path and the description stay in the text through both choices. The agent starts once with exactly `/rdd-specify knowledge/ongoing/v1`, a line break and the description.

### SC-003: Only versions in development offer it [Edge Case]
- **Target Surface:** Studio in the browser
- **Precondition:** `v0` `Released`, `v1` with a status that cannot be read, `v2` `In Development`; `v0` and `v2` each have a `fixes` folder with one workspace.
- **Steps:**
  1. Enter `v0`; read the entries and the caption; focus `fixes`.
  2. Enter `v1`; read the entries and the caption.
  3. Enter `v2`; focus `fixes` and activate the button beside it.
- **Expected Result (Pass/Fail Oracle):** `v0` and `v1` have no "Report a defect" and no button, and their captions read "No release or defect action: v0 is recorded Released." and "No release or defect action: v1's status cannot be read." In `v2` the button opens a letter with `knowledge/ongoing/v2`.

### SC-004: What must not start does not start [Guard]
- **Target Surface:** Studio in the browser and its server
- **Precondition:** `v2` `In Development`, the letter of "Report a defect" open in it.
- **Steps:**
  1. Leave the text as it opened and try to send.
  2. Type a description. Change `v2`'s recorded status to `Released` on the disk and press Send at once.
- **Expected Result (Pass/Fail Oracle):** After step 1 nothing is sent and the letter says "Describe the defect first". After step 2 the letter says that `v2` is not recorded `In Development` and keeps the whole text. The agent never started.

An offline scenario is not required: no mobile surface and no stored data is touched. SC-004 covers the change of state during the action.

### 6.3 What runs when

- **Slice checks:** only the files named above that the slice changes or affects, with typecheck and lint of `core`, `agents`, `presentation`, `studio` and `tests/browser`. Expected well below ten minutes for each slice; the slowest are the browser files, run alone.
- **After both slices:** Full Tests once. **Commit, push and release checks** are separate and only on the Product Owner's order.
- **Not verified by tests:** that a real agent takes the path as the explicitly named version. The Product Owner sees it at the first real use, or orders a separate check.

## 7. Risks

- **The shared text rule.** Release also has a version as its target, but its text is the version's name. `carriedVersion` therefore depends on the command, not on the target alone (VC-3, VC-4).
- **Consumers of the package.** Landing now receives a version with this request where it received no target. Major 1 stays, and the contract says it. It reaches Landing only with a later presentation release.
- **An old page after an update.** A page still open from an earlier Studio could send a defect report without a version. The new server refuses the message and starts nothing.
- **Story 002** is suspended and changes the terminal's header too. This Story touches one line there; the two are not implemented at the same time.

**Sandbox:** not needed, and skipped by the Product Owner's decision of 2026-12-25.

## 8. Open decisions

None.

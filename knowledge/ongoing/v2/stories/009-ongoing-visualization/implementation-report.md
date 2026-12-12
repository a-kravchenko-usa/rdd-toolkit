# 009-ongoing-visualization — Consolidated implementation report

Written 2026-12-11 by `/rdd-implement`. Local verified implementation only: **not a release or release-readiness statement, and not a Reconcile.** Nothing is committed, pushed or published; the working tree holds all of this Story's changes (and the earlier, unrelated uncommitted documents). Detail and evidence per slice: [03-implementation-log.md](./03-implementation-log.md). What to run by hand: [manual-verification.md](./manual-verification.md).

## State

**(As prepared; Implement is now `Completed`, see below.) Implement was `Awaiting Approval`: 6 of 6 parent slices are implemented and their automated gates passed; the six manual scenarios (SC-001 to SC-006) were deferred by the Product Owner when this report was written; since then (2026-12-11) the Product Owner ran all six and reported each passed (see `tests/status/TEST-STATUS-by-hand.md`).** Implement was then marked `Completed` (2026-12-11) after the Product Owner's approval; see [04-implementation-amendments.md](./04-implementation-amendments.md) for the four approved amendments and the final full run (4,249 executed, 2 failed, both `Q-017`). Reconcile has not been started.

## What was built (against the approved scope)

1. **Core** exposes each parent slice's recorded state, additively (`TasksReading.slices`, `ParentSlice`); `rdd validate` and every other reading are unchanged.
2. **Studio's server** delivers the contracted records to the page as one message type, `records` (`server/records.ts`: read through Core only, coalesced, only when changed, `failed` as a fact, `unsupported` when Core says so, `development` marked against the bundled version, no `Name`, annotation, version string, path or error text). The page holds them (`facts.ts`). The distribution contract grew by that one module (192 entries, 17 disclosures).
3. **The Ongoing city** on the same planet as Fundamental, drawn with the existing approved objects by position and exact name: headquarters, rocket and satellite, factory, construction site, cargo terminal, console and the six document objects, notice board, warning beacon, repair workshop and bays; everything else the generic city. One implementation of navigation, continuity, the entries' list and document opening serves both cities; the approved journey, and a control for it in the list; Studio opens in Ongoing (or Fundamental when only it can be drawn).
4. **Recorded states** on those objects, truthfully: a hub is the rocket (recorded `In Development`), the satellite (`Released`) or a plain billboard; a Story's floors, console and certificate from its own hub's rows (any unreadable mandatory row means no information); Issue count and Release Blocker state from the registries (a dash or unknown, never zero); every failed reading turns the dependent objects neutral and keeps no earlier value; the words for each state and reason; the captions for the version in development, no record contract, unreadable records and the unfrozen development contract.
5. **The checklist station** draws up to 15 rows from the real parent slices (the 15th stands for slices 15 to N, ticked only when all are), keeps its identity, and is neutral with no rows when its record cannot be read.
6. **The Knowledge window is gone** (`tree.tsx` and its rules and sentences); the observation is untouched; its status (with "current") and any reported activity stand in words; the arrangement is settled.
Plus the disposable fixture `apps/studio/test/fixtures/ongoing-fixture.mjs` (FR-029: the project declares the unfrozen 2.2.0 itself, only in a new empty directory; nothing frozen or released).

## Verification actually run (through `npm test`, recorded in `tests/status/TEST-STATUS.md`)

Baseline before any change: 2,638 executed, 1 failed (an intermittent PTY terminal test, unrelated). Per slice: Core and CLI 1,689 passed; slice 2's two attempts (11 failures from the new message and the contract, all corrected, then 114, 112 and 29 passed); slices 3 to 6 each ended at 100 % of their targeted gates. **The authorized single full `npm test`: 4,209 executed, 4,207 passed, 2 failed, both the registered Issue `Q-017`** (the Sandbox's `cities.ts` named by a `tools/methodology` guard, untouched here). Measured on one machine: a 200-Story reading 99 ms, its message 32 KiB, a hub edit reaching a connected page in 0.32 s. `studio.js` 1,432,036 bytes, `studio.css` 16,073 bytes. Circuit breakers: every failing test passed on its second run; none reached a stop.

## What was NOT verified

- As written when the report was prepared (before the Product Owner ran the six scenarios, all reported passed on 2026-12-11; the browser and per-step detail were not stated): every scenario had no browser, no assistive technology, no eyes on any drawing. The 15-row station's legibility, the journey, the opening-city decision and the live adoption at rest are verified only by pure logic, static markup and the server integration. `Q-007`, `RB-002` and `Q-013` stay open.
- `rdd validate`: not available for this checkout (it is not an initialized RDD project); the record forms were checked by hand.
- Nothing was run against a real project (ClutchBook included); the real-project development loop is a separate, unregistered Story.

## Decisions and deviations to know

- **Changed assertions** of existing tests are listed with old and new values and reasons in the log's register (all approved behavior changes: the one-city statements, the Knowledge window's presentation, the neutral station, the distribution counts and the narrowed observation disclosure, the `records` message in the channel's first messages, the guard that forbade any use of the record reader). One harness default was added so the suites that count channel messages keep testing what they test (`records: { disabled: true }` in `clients.ts`).
- **One departure beyond the written plan, to confirm at Reconcile:** `contract/PLATFORMS.md` (the distribution's statement) was edited minimally, because the existing `*-statement` tests require the real statement to carry the new `studio-records` disclosure and the narrowed `studio-observation` sentence in their canonical form; its fingerprint and evidence are a release matter. `EMPTY_WORKSPACE_TEXT` was reworded because it named the removed window.
- No Issue or Release Blocker was registered. Nothing under `packages/methodology/`, the update path or `knowledge/fundamental/` was changed.
- `node_modules` was absent; `npm ci` (lockfile, no manifest change) was run once.

## Next

You verify the scenarios by hand ([manual-verification.md](./manual-verification.md)) and record the results in `tests/status/TEST-STATUS-by-hand.md`; on your approval Implement is marked `Completed` and `/rdd-reconcile` can run (Fundamental updates are listed in plan section 11). Nothing here commits, pushes or publishes.

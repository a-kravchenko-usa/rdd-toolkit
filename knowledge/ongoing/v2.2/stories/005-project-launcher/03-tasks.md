# 005-project-launcher — Tasks (Vertical Slices)

**Inputs:** [01-spec.md](./01-spec.md) (approved, with the amendments of 2026-12-20), [02-plan.md](./02-plan.md) (approved; `PD-n`, sections and `H-n` below refer to it), [02b-sandbox-notes.md](./02b-sandbox-notes.md) (approved: candidate A, the Hanging Tile; Stop in the connection chip).

**Order:** 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8. Slice 2 does not depend on slice 1 and may run while slice 1 waits for the Product Owner.

## Rules for every slice

- **Gate commands:** `npm run typecheck`, `npm run lint`, then `npm test -- --workspace <each workspace named in the slice's Verify>`. Only reporter-recorded runs are evidence. "Linux" means `npm run test:linux -- --variant linux-arm64 --workspace apps/studio`.
- **Distribution contract:** a slice that adds compiled modules or assets adds their inventory entries and boundary admissions in the same slice (`PD-15`).
- **Guards:** each change of plan section 10.6 is made in the slice that causes it, additively, with its diff reported.
- **Documentation (PM-1):** a slice that changes user-visible behavior updates the pages named under *Cross-Cutting*, checks them against the sources, refreshes them with `tools/presentation verify-page`, and runs the `public-documentation` suite. No availability term or publication restriction changes. `PM-2` does not apply.
- **Data:** no launcher operation writes in the project. No schema migration, account or `knowledge/` change. No Show-Runner profile exists.
- **Scenarios:** an `SC-*` named in parts is complete only when its last part has passed. The budget stays at six.

## Slice List

- [x] **1. Authority and the macOS spike**
  - **Scope:** apply the exact approved D-1 text (plan 2.2, the amended wording) to `AGENTS.md` §6; then the disposable spike of plan 10.4 (without the Desktop item) and the choice of bundle form by the rule of `PD-7`.
  - **Dependencies:** None. The spike needs the Product Owner at their Mac and their choice of the protected directory to read.
  - **Requirements:** FR-025, FR-026 (authority), AC-032; the `PD-7` decision.
  - **Data & Classifications:** throwaway items named `RDD Spike …` in `~/Applications`, removed afterwards; no project or Toolkit write by them. If neither form passes S-1 to S-3, stop for the Product Owner.
  - **Cross-Cutting:** constitutional change limited to the approved text. Documentation: N/A (no behavior yet).
  - [x] **1.1 D-1 text in `AGENTS.md`**
  - [x] **1.2 Spike, cleanup, and the recorded form (S-1 to S-6)**
  - **Verify (after full parent slice):** the appended text equals plan 2.2 character for character and nothing else in `AGENTS.md` changed; the execution record holds S-1 to S-6, the chosen form and the confirmed removal of every spike item. No scenarios (no product code).
  - **Show-Runners (after tests pass):** None (no profiles configured; not user-facing).

- [x] **2. Stop Studio from the page**
  - **Scope:** `server/launcher/stop.ts` and the `studio-stop-*` messages, the `stopRequested` race in `run.ts`, `page/stop/`, the Stop control in the connection chip with its confirmation (approved Sandbox). `PD-5`; `studio.ts` not edited.
  - **Dependencies:** None.
  - **Requirements:** FR-017, FR-021, FR-022; AC-015, AC-019, AC-020, AC-031 (Stop).
  - **Data & Classifications:** None persisted; the ticket holds terminal session identities in memory.
  - **Cross-Cutting:** capability required; keyboard, focus, reduced motion; BC-01 re-recorded for the chip. Documentation: `studio`, `studio/terminals` (including `Q-027`), `studio/visual-world`, `reference/glossary`; the Stop sentence of the `studio-terminal` disclosure.
  - [x] **2.1 Server: counts, ticket, identity race, orderly shutdown**
  - [x] **2.2 Page: control, confirmation, "Studio has stopped"**
  - [x] **2.3 Guards, layout baseline, documentation**
  - **Verify (after full parent slice):** unit (counts, tickets), integration (race, cookie-only refused, exit 0, lock and port released), component (focus, Enter, backdrop, Escape); `apps/studio`, `apps/cli` (unchanged tests pass), `tests/browser`, `tools/distribution`, `public-documentation`; Linux; **SC-003** (Chromium, WebKit).
  - **Show-Runners (after tests pass):** None (no profiles configured).

- [x] **3. A launch starts Studio, or re-enters the running one**
  - **Scope:** the record codec and reader (`shared/launcher.ts`, `server/launcher/record.ts`), additive credential, session and capability sets, `server/launcher/reentry.ts`, `src/launch/` (entry, main, host, messages), the second package root. `PD-1` to `PD-4`, `PD-6` (format), `PD-11`, `PD-12`. Exercised with a fixture record; no user can create a launcher yet.
  - **Dependencies:** 1.
  - **Requirements:** FR-014 to FR-020, FR-023, FR-024 (a to d), FR-025 (record shape); AC-012 to AC-018, AC-021 to AC-024.
  - **Data & Classifications:** read of the per-user record; re-entry socket (private temporary resource); Linux log; `.rdd/studio.lock` as today. No credential at rest, in arguments or in logs.
  - **Cross-Cutting:** threat bounds of `PD-3`; Linux peer check for entry keys; channel open only with a record (P-4). Documentation: N/A (not reachable by a user until slice 4).
  - [x] **3.1 Record codec and reader**
  - [x] **3.2 Additive credentials, sessions, tickets and capabilities (existing assertions unchanged)**
  - [x] **3.3 Re-entry channel: bounds, stale socket, watchdog, disposal**
  - [x] **3.4 Launch entry and headless host**
  - [x] **3.5 Failure classes and native messages**
  - **Verify (after full parent slice):** unit (codec, sets), integration (real socket, real detached host, recording opener and dialog, replay, cookie-only, wrong project, flood, stale lock, silent holder, minimal environment), guards (10.6: temporary directory, listen, standard streams, no signal to a process not started); `apps/studio`, `apps/cli`, `tools/distribution`; Linux; **SC-002**, **SC-005 steps 2 and 3**.
  - **Show-Runners (after tests pass):** None (no profiles configured; no new interface).

- [x] **4. Create a launcher from Studio and open the project with it**
  - **Scope:** name rule, built-in icons, `launcherFolder` (`PD-16`), macOS and Linux writers, `shim.ts`, `tools.ts`, state reading, create, platform gating, the `launcher-state` and `launcher-create` messages; the Hanging Tile and the creation interface as approved, with their transition. `PD-6` to `PD-9`, `PD-13`, `PD-14`, `PD-16`. The channel opens when a launcher is created in a running Studio.
  - **Dependencies:** 1, 2, 3.
  - **Requirements:** FR-001 to FR-008, FR-013 (state), FR-018, FR-019, FR-020 (shim messages), FR-025 to FR-030; AC-001 to AC-007, AC-012, AC-016 to AC-018, AC-024 ("none" at a new location), AC-025 to AC-029, AC-031.
  - **Data & Classifications:** per-user record folder and icon copy (local, no credential); one native item in the fixed folder; possibly that one folder (P-8). Automated writes go only to a temporary stand-in home.
  - **Cross-Cutting:** atomic creation, hostile input, no overwrite, no link followed, no elevation; drawing is presentational only; BC-01 re-recorded for the tile; layout at 1,440×900 and 1,024×768, 800×600 recorded. Documentation: `studio`, `studio/visual-world`, `studio/terminals`, `guides/ai-agents`, `getting-started/installation`, `reference/cli`, `reference/platforms`, `reference/troubleshooting`, `reference/glossary`; the `studio-launcher` disclosure, `rdd studio --help`, `PLATFORMS.md`.
  - [x] **4.1 Names, built-in icons, record writing, fixed folder**
  - [x] **4.2 Native writers, shim, tool runner, state, atomic create**
  - [x] **4.3 The object, creation interface and transition**
  - [x] **4.4 Guards, layout, statements, documentation**
  - **Verify (after full parent slice):** unit (names, encoders against independent parsers and `plutil -lint`, folder resolution), integration (create on the stand-in with real `sips` and `iconutil`, failure injected at each step, collision, second launcher, gating, project bytes and `rdd validate` unchanged), component (states, creation, reduced motion), guards (10.6: programs, environment, writers, credential words; the gallery shows the launcher case at the top with no separate gallery); `apps/studio`, `apps/cli`, `tests/browser`, `tools/distribution`, `public-documentation`; Linux; **SC-001**, **SC-005 step 1** (failure injection and kill), **SC-006 steps 1 and 3**.
  - **Show-Runners (after tests pass):** None (no profiles configured).

- [x] **5. Use my own PNG as the icon**
  - **Scope:** `server/launcher/png.ts`, the piecewise transfer (frame kinds 19 and 4), the upload choice and its refusals, the face drawn from the image. `PD-10`.
  - **Dependencies:** 4.
  - **Requirements:** FR-002, FR-003, FR-005, FR-026; AC-004, AC-026, AC-031.
  - **Data & Classifications:** uploaded bytes in memory until validated; stored only as `icon.png` on success.
  - **Cross-Cutting:** validation before any system tool; existing message bounds and content security policy unchanged. Documentation: `studio`, `reference/troubleshooting`.
  - **Verify (after full parent slice):** unit (every refusal reason; every built-in asset passes), integration (transfer, cancel, one at a time), component, browser test of the page's picture in Chromium and WebKit; `apps/studio`, `tests/browser`, `tools/distribution`, `public-documentation`; **SC-006 step 2**.
  - **Show-Runners (after tests pass):** None (no profiles configured).

- [x] **6. Manage, repair and remove the launcher**
  - **Scope:** management interface and Remove confirmation; rename, change icon, reveal, repair, create again, forget, remove, and their messages; recovery from `creating` and `.old`; closing the channel when the launcher goes. `PD-9`.
  - **Dependencies:** 4, 5.
  - **Requirements:** FR-009 to FR-013, FR-018, FR-024 (e), FR-025 to FR-027; AC-008 to AC-011, AC-025 to AC-027, AC-031.
  - **Data & Classifications:** the record and item of slice 4, rewritten or deleted only after marker and identity match.
  - **Cross-Cutting:** atomic by rebuilding; a foreign or altered item is left and reported. Documentation: `studio`, `reference/troubleshooting`, `reference/glossary`; the `studio-launcher` disclosure if a sentence changes.
  - [x] **6.1 Rename, change icon and reveal**
  - [x] **6.2 Attention states: repair, create again, forget, unfinished**
  - [x] **6.3 Remove with confirmation**
  - **Verify (after full parent slice):** integration (atomicity, collisions, every state reading, byte comparison of project, Toolkit and a decoy), component; `apps/studio`, `tools/distribution`, `public-documentation`; Linux; **SC-004**, **SC-005 complete**, **SC-006 step 4 and complete**.
  - **Show-Runners (after tests pass):** None (no profiles configured).

- [x] **7. The installed package and its statements agree**
  - **Scope:** checks from a packed and installed Toolkit (launch root, icons, no test seam reachable); a consistency pass over the disclosure, help, `PLATFORMS.md` and the public Documentation. `PD-15`.
  - **Dependencies:** 2 to 6.
  - **Requirements:** FR-018, FR-030; AC-016, AC-030.
  - **Data & Classifications:** None.
  - **Cross-Cutting:** no dependency or script added; `Q-053` not widened; evidence tiers not overstated. Documentation: verify `studio/knowledge`, `concepts/roles`, `reference/project-structure` (expected unchanged) and run the impact check, recording which pages this Story left drifted and why (`Q-054` pages are not refreshed).
  - **Verify (after full parent slice):** full `npm test`; the three Linux variants `linux-arm64`, `linux-ubuntu-arm64`, `linux-x64-emulated` for `apps/studio` (ask first if estimated over ten minutes); the existing disclosure-agreement and help tests; `tools/presentation impact`. All six scenarios pass in the full run.
  - **Show-Runners (after tests pass):** None (no profiles configured).

- [x] **8. Verification by hand on the Product Owner's computers**
  - **Scope:** plan 10.5: H-1 to H-4, H-6, H-7 on the Mac; H-5 on the Ubuntu 24.04 desktop VM; recorded in `tests/status/TEST-STATUS-by-hand.md`. Findings return to the slice that owns them, under the two-attempt limit.
  - **Dependencies:** 7; an Ubuntu 24.04 desktop VM recreated by the Product Owner for H-5 (the one used for the earlier Linux acceptance has been deleted).
  - **Requirements:** FR-006 to FR-008, FR-011, FR-014 to FR-020, FR-028, FR-030; AC-006, AC-009, AC-012, AC-013, AC-016 to AC-018.
  - **Data & Classifications:** real launchers and records on the Product Owner's computers, for a disposable project; removed afterwards unless they want to keep them.
  - **Cross-Cutting:** claims limited to the versions and desktops run; launch and creation times recorded, not asserted. Documentation: correct any statement the hand checks contradict.
  - [x] **8.1 macOS: H-1 to H-4, H-6, H-7** (all passed, both H-7 recovery scenarios included; Product Owner, 2026-12-21; [results](../../../../../tests/status/TEST-STATUS-by-hand.md))
  - [x] **8.2 Ubuntu desktop: H-5** (**waived by the Product Owner on 2026-12-21, not performed**; no Linux desktop behavior is verified)
  - **Verify (after full parent slice):** H-1 to H-7 each with outcome, environment and tested revision; `public-documentation` again if a page changed. No new scenarios.
  - **Show-Runners (after tests pass):** None (no profiles configured).

## Coverage

| Slice | Acceptance criteria | Scenarios |
|---|---|---|
| 1 | AC-032 | — |
| 2 | AC-015, 019, 020, 031 | SC-003 |
| 3 | AC-012 to 018, 021 to 024 | SC-002, SC-005 (2, 3) |
| 4 | AC-001 to 007, 012, 016 to 018, 024 to 029, 031 | SC-001, SC-005 (1), SC-006 (1, 3) |
| 5 | AC-004, 026, 031 | SC-006 (2) |
| 6 | AC-008 to 011, 025 to 027, 031 | SC-004, SC-005, SC-006 (4) |
| 7 | AC-016, 030 | all six |
| 8 | AC-006, 009, 012, 013, 016 to 018 | — |

`FR-001` to `FR-030` and `AC-001` to `AC-032` each appear in at least one slice; `FR-029` and `AC-029` were met by the approved Sandbox and are guarded in slice 4.

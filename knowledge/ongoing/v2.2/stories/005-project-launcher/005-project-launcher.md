# 005-project-launcher

- **Name:** Project Launcher for RDD Studio
- **Version:** v2.2

## Relevant tags

- `+product/studio.md`
- `+technical/studio.md`
- `+product/visual-world.md`
- `+technical/visual-world.md`
- `+product/cli.md`
- `+product/distribution.md`
- `+technical/distribution.md`
- `+product/agent-integrations.md`
- `+product/public-documentation.md`
- `+testing/test-infrastructure.md`

No explicit `+tag` was passed. All were discovered as affected.

## Stages

| Stage | Status | Artifact |
|---|---|---|
| 1. Specify | Completed (approved by the Product Owner on 2026-12-20) | [01-spec.md](./01-spec.md), [01a-research.md](./01a-research.md) |
| 2. Plan | Completed (approved by the Product Owner on 2026-12-20) | [02-plan.md](./02-plan.md) |
| 3. Sandbox | Completed (approved by the Product Owner on 2026-12-20; case: Architecture Gallery `#/05-architecture-gallery`, `launcher/`) | [02b-sandbox-notes.md](./02b-sandbox-notes.md) |
| 4. Tasks | Completed (approved by the Product Owner on 2026-12-20) | [03-tasks.md](./03-tasks.md) |
| 5. Implement | Completed (8 of 8 parent slices; full Product Owner acceptance on 2026-12-21; H-5 waived, not performed; next action: /rdd-reconcile, in a new session) | [03-implementation-log.md](./03-implementation-log.md) |
| 6. Reconcile | Completed (closed on 2026-12-21 by the Product Owner's decision, with partially fulfilled requirements and open Issues) | [04-reconcile.md](./04-reconcile.md) |

## Key Decisions / Open Questions

- **Specified and approved 2026-12-20:** 30 functional requirements (`FR-001` to `FR-030`), 32 acceptance criteria. Native launcher on macOS (Apple silicon) and Linux (Beta scope); creation and management from a new top-right object; reuse of a running Studio; explicit Stop; no change to `rdd studio`.
- **Sandbox is mandatory** (Product Owner direction): four or five candidates at the very top of the existing Architecture Gallery case (`05-architecture-gallery`), no separate gallery; explicit Product Owner approval of the Sandbox is required before Tasks. The visual design is not decided by Specify or Plan.
- **Findings that shaped the scope** ([01a-research.md](./01a-research.md)): a running Studio cannot be re-entered once the browser session is lost (single-use launch credential, capability delivered once); `rdd studio` is foreground-only by contract; a desktop launch lacks the shell's `PATH`; the constitution confines file access to the project; the project's `.rdd/` is not private by default, so the launcher record lives in a per-user location.
- **Decisions approved by the Product Owner on 2026-12-20, all as recommended (option A)** (spec sections 12 and 13): **D-1** a narrow constitutional exception for Studio-created launchers (required); **D-2** re-entry to a running Studio through a user-private local channel yielding a fresh single-use launch exchange; **D-3** a fixed per-OS list of installation locations; **D-4** environment recorded at creation, no shell at launch; **D-5** Stop offered by every Studio with protection of active sessions.
- **Product Methodology:** PM-1 applies; the pages named by the impact check are in spec section 11. PM-2 does not apply. No Show-Runner profiles exist.
- **Issue pointers:** none registered. Related: `Q-027`, `Q-053`, `Q-022`. No `Known Behavior` decision applies.
- **Pending after approval:** `AGENTS.md` is **not** amended yet; its exact text for D-1 (quoted in [02-plan.md](./02-plan.md) section 2.2) is applied as the first act of Implement, before any code that writes outside the project or opens the re-entry channel is built (AC-032).
- **Plan approved 2026-12-20 with clarifications** (see the decision record below; plan section 15) — drafted 2026-12-20 ([02-plan.md](./02-plan.md)): seven parts (launcher service, native launcher, launch entry, headless host, re-entry channel, Stop, page); **6 scenarios** (`SC-001` to `SC-006`, the full budget); user-facing feature with a security boundary. Technical decisions `PD-1` to `PD-15`; the threat analysis of D-2's channel is in `PD-3`. Key choices: the launch entry is an **internal module, not a command** (`rdd studio` is not edited); the re-entry channel is a user-private Unix socket in the temporary directory, open **only while a launcher exists**; credentials, sessions and the terminal capability become **additive bounded sets**, so every existing assertion stays; Stop is a two-step, server-verified request with a recomputed count; macOS bundle form A (script bundle) with form B (osacompile applet) as the fallback by a fixed decision rule; PM-1 maps 11 public pages.
- **Decisions at the Plan gate** (plan section 14), **P-1 to P-7 all approved as recommended on 2026-12-20**: **P-1** the exact D-1 text; **P-2** authorize the macOS spike (not authorized; nothing was installed or created); **P-3** include Stop's placement and confirmation in the Sandbox; **P-4** open the re-entry channel only while a launcher exists; **P-5** keep earlier capabilities on re-entry; **P-6** no public command, a second declared root in the package; **P-7** the additive assertion and guard changes (plan 10.6).
- **Plan clarifications (2026-12-20):** native naming restrictions are accepted (the chosen name is kept inside Studio, the native file name is sanitized, exact display of unusual characters in Finder or Launchpad is not a release blocker; `FR-004`, `AC-003`, `AC-006` aligned); Stop confirmation tracks terminal session identities, so a changed set with an unchanged total asks again (`FR-022`, `AC-020`, `SC-003` aligned). **P-2** authorizes the disposable macOS spike **during Implement only**; it has not been run. Scenario budget unchanged (6).
- **Sandbox:** mandatory; brief in plan section 12; the Product Owner's explicit approval is required before Tasks. **Iteration 1 (2026-12-20), awaiting review:** five candidates (A hanging tile, B project flag, C pinned marker, D balloon, E parcel) at the very top of the Architecture Gallery case, route `#/05-architecture-gallery`, code `apps/sandbox/src/experiments/05-architecture-gallery/launcher/` (no separate case folder, by `FR-029`); creation, management and Remove interfaces, nine icons, Stop in three placements. Recommended: **A** (runner-up **B**), Stop **in the connection chip**, the plan's separate named confirm button. Questions S-1 to S-5 and one possible return to `/rdd-plan` (`FR-001`'s "hides no window" wording, if a sky candidate D or E is chosen) are in [02b-sandbox-notes.md](./02b-sandbox-notes.md). No decision recorded.
- **Amended by the Product Owner on 2026-12-20 (one fixed installation location):** no location choice on either platform; macOS `~/Applications`, Linux `${XDG_DATA_HOME:-~/.local/share}/applications`; no Desktop installation, location state or Desktop trust handling. Applied to the specification (`FR-003`, `FR-006`, `FR-007`, `FR-009`, `FR-013`, `FR-025`, `FR-027`, `FR-028`, `FR-030`, `AC-002`, `AC-005`, `AC-006`, `AC-008`, `AC-026`, D-3), the plan (new `PD-16`; messages, record, tools, `SC-001`, `SC-004`, `SC-006`, spike, risks) and the Sandbox. **Open for the Product Owner:** O-1 / plan `P-8` (may Studio make the one standard folder when it is absent; recommended yes; until decided, creation refuses) and confirmation of D-1's narrowed wording under `P-1`. Security guarantees, the six-scenario budget and the Sandbox approval gate are unchanged.
- **Sandbox approved 2026-12-20:** candidate **A, the Hanging Tile**, is the final object; creation and management interfaces, states and the Sandbox design approved as the visual reference ([02b-sandbox-notes.md](./02b-sandbox-notes.md)). **O-1 / P-8 approved:** Studio may create exactly the fixed launcher folder (parent present, one non-recursive operation, no link followed, no permission change, no fallback). **Revised D-1 wording approved** (names that directory creation); `AGENTS.md` is still not amended (first act of Implement, AC-032). Unselected candidates B to E, the other Stop placements and the acknowledge guard are out of scope. No return to `/rdd-plan` is needed. **Next: `/rdd-tasks` (not started).**
- **Tasks drafted 2026-12-20, awaiting approval** ([03-tasks.md](./03-tasks.md)): eight parent slices (authority and spike; Stop; launch and re-entry; create; uploaded icon; management; installed package and statements; hand verification). One point to approve with it: the BC-01 layout baseline is re-recorded twice (slice 2 for Stop, slice 4 for the tile), where plan 10.6 says once.
- **Tasks approved 2026-12-20** (Product Owner: "I approve 03-tasks.md, including the eight-slice decomposition and the two separate layout baseline re-recordings"). BC-01 is therefore re-recorded in slice 2 and again in slice 4. **Implement not started.**
- **Gallery cases restored 2026-12-20** (Product Owner direction: their removal was not requested): `CloseDemo.tsx`, `KiteDemo.tsx`, `RocketDemo.tsx` and their Architecture Gallery entries; the launcher section stays at the very top.
- **Linux hand verification (slice 8):** the Ubuntu VM used for the earlier Linux acceptance has been deleted (Product Owner, 2026-12-20) and must be recreated before H-5.
- **Implement started 2026-12-20** ([log](./03-implementation-log.md)): D-1 is now in `AGENTS.md`; Stop (slice 2) is built and verified, with older failures outside it (`Q-044`, `Q-056`) and `verify-page` still due (needs a commit). Slice 1 stays open until the spike has run; slices 3 to 8 depend on it.
- **Spike completed 2026-12-20** ([log](./03-implementation-log.md)): **form A, the unsigned script bundle**, by the rule of PD-7; no signing. Under it the macOS privacy prompt names "node" and the permission is Node's, shared by launchers that start the same Node.js; it survives a rebuild. This is to be disclosed (slice 4). Spike items removed.
- **Amendment approved 2026-12-20** (plan PD-17): for a Homebrew Node.js the launcher records the stable `opt` path and the major version, so it survives upgrades and never switches major silently.
- **Paused 2026-12-20** (Product Owner): `RB-006` is fixed first, as an independent Bug Fix by another session. No macOS test runs meanwhile. Resume steps: [log](./03-implementation-log.md#paused-at-the-slice-5-gate-product-owner-2026-12-20).
- **Ready for acceptance 2026-12-20:** slices 1 to 7 built and verified automatically; [hand checks](./03-hand-checks.md) are the Product Owner's. Known failures outside this Story and verification gaps: [log](./03-implementation-log.md).
- **macOS acceptance, 2026-12-21** (Product Owner: "Everything works as expected"): H-1 to H-4, H-6, H-7 [recorded](../../../../../tests/status/TEST-STATUS-by-hand.md). **H-5 (Ubuntu desktop) pending, not performed.** Reconcile not started, by the Product Owner's direction.
- **Full acceptance, 2026-12-21** (Product Owner): all macOS checks passed, both H-7 recovery scenarios included; **H-5 (Ubuntu desktop) explicitly waived, not performed** ([record](../../../../../tests/status/TEST-STATUS-by-hand.md)). Acceptance items cleaned up. Reconcile is for a new session.
- **Closed 2026-12-21** (Product Owner: the remaining findings do not justify returning to Implement; register the defects and close). Partial: `FR-013`, `FR-018`, `FR-020`, `FR-027`, `FR-030`; `AC-011`, `AC-016`, `AC-018`, `AC-030`; `NFR-2` not met for Create again. Open Issues `Q-062` to `Q-068`; H-5 (Ubuntu desktop) waived, not performed. Details: [04-reconcile.md](./04-reconcile.md). Closure is not release approval.

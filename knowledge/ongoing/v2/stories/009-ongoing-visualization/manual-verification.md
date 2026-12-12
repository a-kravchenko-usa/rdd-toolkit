# 009-ongoing-visualization — Manual verification (for the Product Owner)

Prepared by `/rdd-implement` on 2026-12-11 while the Product Owner was unavailable. **Status (updated 2026-12-11): all six scenarios, SC-001 to SC-006, were run by the Product Owner and passed (reported in conversation; recorded in `tests/status/TEST-STATUS-by-hand.md`).** When this file was prepared, none of the six scenarios had been run by anyone. Each scenario's contract is in [02-plan.md](./02-plan.md) section 7.3 (SC-001 to SC-006; steps and pass/fail oracles); this file gives the setup, the launch commands and a short checklist per scenario. Record each result, with the browser used, in `tests/status/TEST-STATUS-by-hand.md` (the browser is the one verification limit: Release Blocker `RB-002`, Issue `Q-007`).

## 1. Setup (once)

From the repository root (`/Users/you/Desktop/rdd_toolkit`), with dependencies installed (`npm ci`, already done in this checkout):

```bash
npm run build
```

Make the disposable synthetic projects in **new** directories (the script refuses a directory that is not empty, so it can never touch a real project):

```bash
node apps/studio/test/fixtures/ongoing-fixture.mjs ~/rdd-fixtures/ongoing-2-2-0
```

```bash
node apps/studio/test/fixtures/ongoing-fixture.mjs ~/rdd-fixtures/ongoing-no-contract --no-contract
```

The first project **declares the unfrozen methodology 2.2.0 in its own manifest, for development only** (FR-029): never do this in a real project. The second keeps the bundled methodology and has no record contract (SC-006 a). For SC-006 b, make a third project without Ongoing:

```bash
cp -R ~/rdd-fixtures/ongoing-no-contract ~/rdd-fixtures/no-ongoing && rm -rf ~/rdd-fixtures/no-ongoing/knowledge/ongoing
```

## 2. Launch (one Studio per project; stop it with Ctrl-C before starting another)

```bash
node apps/cli/bin/rdd.js --cwd ~/rdd-fixtures/ongoing-2-2-0 studio
```

Studio prints a launch address (it works once); open it in your browser. Use `--no-open` if you prefer to open it yourself. To edit the project while Studio runs (SC-003, SC-004), use another terminal and edit the files under `~/rdd-fixtures/ongoing-2-2-0/knowledge/ongoing/`.

## 3. What the fixture holds

- `knowledge/ongoing/`: `v1` (Released; `ISSUES.md` with one open of three; `RELEASE-BLOCKERS.md` with none open; two finished Stories), `v2` (In Development; five Issue rows with two `Open`; two Release Blocker rows with one `Open`), a stray file `CHANGELOG.txt`.
- `v2/stories/`: `000-migration`; `001-finished` (all stages completed); `002-planning`; `003-non-monotonic` (Plan In Progress, Tasks Completed); `004-awaiting` (Reconcile Awaiting Approval); `005-five-slices` (task list: parent slices 1, 2 and 4 checked of five, with sub-slices that never count; has `02b-sandbox-notes.md`); `006-twenty-slices` (20 parent slices: 1 to 19 checked, 20 not); `007-broken-hub` (its `## Stages` section appears twice: ambiguous); `008-broken-tasks` (a plain item in the slice list: invalid); `009-no-hub` (no hub document); `scratch/` and `NOTES.txt` (not Stories).
- `v2/fixes/` with two repair bays, `v2/scratch/` (a stray folder), and a small Fundamental city (`knowledge/fundamental/`).

## 4. The scenarios (checklists; the oracles are in plan 7.3)

**SC-001 Two cities and the journey** (**passed**, Product Owner, 2026-12-11) (project `ongoing-2-2-0`). Studio opens at Ongoing's root with the "ONGOING" sign and `knowledge/ongoing`. `v1` and `v2` are headquarters; inside each, the hub comes first (`v2.md` a **rocket**, `v1.md` a **satellite**); `stories` is a factory, Stories are construction sites, their documents the symbolic objects; `scratch` a plain skyscraper. Open `01-spec.md` and a hub (they open in the document window). Push past the end of the root with the wheel (or press the arrow key twice) to cross to Fundamental; the first breadcrumb chip changes; try it with the keyboard only (Tab to the list, the control "Fundamental, the other city: go there", Enter); reload and confirm Studio is at Ongoing's root with the open document restored. The caption says "In development: v2." and that records are read under an unfrozen development record contract.

**SC-002 Recorded states, truthfully** (**passed**, Product Owner, 2026-12-11) (same project). In `v2/stories` focus each Story (Tab into the entries list, arrows) and read its chip; look at the sites, consoles and certificates; open `005-five-slices` (checklist station: rows 1, 2 and 4 ticked, chip "3 of 5 parent slices checked (recorded)") and `006-twenty-slices` (**15 legible rows**; the 15th stands for slices 15 to 20 and is not ticked because slice 20 is open; check slice 20 in its `03-tasks.md` to see it tick). Notice boards: `v2` shows 2, `v1` shows 1; beacons: `v2` open, `v1` clear. No chip says "verified" or "approved". **Please judge the 15-row station's legibility by eye: it was verified only by static markup (no overlap), never seen.**

**SC-003 Live changes with the user in place** (**passed**, Product Owner, 2026-12-11). With Studio open inside `v2/stories`: set a Story hub's `4. Tasks` row to `Completed`; add a Story folder with a hub; delete another; change `v2/v2.md`'s `Status` to `Released` and back (rocket becomes satellite and back at rest, no animation); add an `Open` row to `ISSUES.md`; set the open Release Blocker to `Resolved`; make one more edit while a turn runs; delete the Story folder you are inside (you are turned to `stories` with a sentence).

**SC-004 A record that cannot be read** (**passed**, Product Owner, 2026-12-11). Look at `007-broken-hub` (tarp-wrapped scaffold, neutral console, reasons in words) and `008-broken-tasks` (the checklist board has **no rows**, never unchecked rows). Break a working Story's hub (duplicate its `## Stages` section), set `v2.md`'s `Status` to `Shipping` (the hub becomes an ordinary billboard), add a row with an invalid status to `RELEASE-BLOCKERS.md` after resolving every blocker (the beacon turns unknown); repair each edit and confirm every object takes its state again.

**SC-005 Interrupted view and recovery** (**passed**, Product Owner, 2026-12-11). Stop Studio (Ctrl-C) with a Story open; the connection chip says Studio has stopped, the caption says the view is the last reported state and not live, and every object keeps its last state (record states included). Start Studio again; the status chip says current. With the system's reduced-motion setting on, enter and leave a folder and make the journey: each ends in one step; the factory's smoke and the beacon's lamp stay still.

**SC-006 No record contract, no Ongoing, no window** (**passed**, Product Owner, 2026-12-11). (a) Launch `ongoing-no-contract`: the whole structure stands (headquarters, factory, tarp-wrapped sites, document objects, stations without rows, dashes on the boards, unknown beacons, every hub an ordinary billboard), the caption says status and progress cannot be shown because the project's methodology version has no record contract, and no rocket, satellite, ghost building, launchpad or **Knowledge window** exists anywhere. (b) Launch `no-ongoing`: Studio opens at Fundamental's root; the journey reaches open country with "No Ongoing city: knowledge/ongoing is absent."

## 5. Also worth a look (not scenarios)

The status chip beside the connection chip (top left) says the observation's status in words, "current" included; documents open only from the world (no Knowledge window); the default arrangement leaves the planet uncovered; Studio's other capabilities (terminals, the document window) are unchanged.

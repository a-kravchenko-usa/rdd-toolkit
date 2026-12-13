# 010-visual-command-integration — Implementation Report and By-Hand Scenarios

2026-12-13. Implement is **Awaiting Approval**. SC-002 to SC-006 passed by hand; SC-001 was run and led to corrections, and its pass is not yet confirmed. The full test suite has not run since those corrections.

## 1. What you can do now that you could not before

- **In the world:** a Ghost Building ("New Story") in the `stories/` folder of a version In Development; a launchpad ("New Version") and an unbuilt repair workshop ("Report a defect") at Ongoing's root; the defect command beside a real repair workshop; a Story Actions Board in every Story.
- **The composer:** the Paper Flight letter, with the exact command before you send it, a choice of new session (model, effort) or an ended conversation.
- **Sending:** the project's recorded agent starts in a new slim terminal cloud, which grows out of where the airplane vanished.

## 2. Slices

| Slice | Code | Automated verification | By hand | Checked in `03-tasks.md` |
|---|---|---|---|---|
| 1. Slim cloud and corner planet | done | passed | your visual approval | yes |
| 2. Dispatch of a new session | done | passed | none required | yes |
| 3. Composer and placeholders | done | passed | none required | yes |
| 4. Continue a conversation | done | passed | SC-004 passed | **no** (the final test run) |
| 5. Story Actions Board | done | passed | SC-002, 003, 005, 006 passed; SC-001 run, pass not confirmed | **no** |

## 3. Final automated run

After the last code change: `npm run build`, `typecheck`, `lint` exit 0; full `npm test` exit 0, **4,413 executed, 4,413 passed, 0 failed**, and 7 skipped by `tools/methodology`'s `record-contracts.test.ts` itself.

**After that run**, your empty-folder decision was applied (section 5, item 1). Only targeted checks ran, on your instruction: the Studio suites for the city, the Ongoing records, the actions, the layout, the boundary guards, dispatch, continuation, sessions and availability, all passing; `build`, `lint` and, for the page and server change, `typecheck` exit 0. The full suite, the CLI and the distribution tests were **not** run again.

| Measure (one machine, fixture agent) | Value |
|---|---|
| Send to terminal listed, new session | 43 to 47 ms |
| Same, continued conversation | 58 ms |
| `studio.js` | 1,437.55 kB before the Story, 1,497.31 kB after (gzip 456.34 to 477.09) |

## 4. What the automated tests do not cover

- **No browser ran.** The page's tests are pure logic and static markup, so no movement, focus move, press, layering or effect has executed. An independent read of that wiring found six defects, fixed before the final run (log, slice 5).
- **No real agent or model** was used; RA-1 (your run of 2026-12-12) remains the only real-agent evidence.

## 5. For your decision

1. **Decided and applied (2026-12-13): an empty `stories/` folder is enterable** where the New Story action stands, that is, in a version recorded `In Development`. It still looks and reads as empty. Every other empty folder, and an empty `stories/` of any other version, stays closed as before (Story `v2/008`).
2. **A real repair workshop's "Report a defect"** appears only on its keyboard-focused entry, as the plan says. A pointer press still enters `fixes/`; with a pointer, use the unbuilt workshop at Ongoing's root.
3. **Issue `Q-018`** (registered, not fixed): each run of the CLI tests leaves one `rdd studio` process running. It began before this Story's server code.

Smaller choices are listed per slice in [03-implementation-log.md](./03-implementation-log.md).

## 6. By-hand scenarios

Use a **fresh project for each scenario**. None reaches a real agent if the check in step 6.0 passes.

### 6.0 Setup (run each line on its own, in a new terminal, in the repository's root)

```bash
npm run build
```

```bash
export PROJECT="$(mktemp -d)"
```

```bash
node apps/studio/test/fixtures/ongoing-fixture.mjs "$PROJECT" --commands | tee "$PROJECT.log"
```

```bash
export FIXBIN="$(grep -E '/rdd-fixture-agent-.*/bin$' "$PROJECT.log" | tr -d ' ')"
```

```bash
export NODE_BIN="$(command -v node)" REPO="$PWD"
```

```bash
export PATH="$FIXBIN:/usr/bin:/bin:/usr/sbin:/sbin"
```

```bash
test "$(command -v claude)" = "$FIXBIN/claude" && echo SAFE || echo STOP
```

**Go on only if this prints `SAFE`.** In the scenarios below, `<fixture-bin>` is the directory that `echo "$FIXBIN"` prints.

```bash
"$NODE_BIN" "$REPO/apps/cli/bin/rdd.js" --cwd "$PROJECT" studio
```

**A fresh project in the same terminal** (for each later scenario): stop Studio with Ctrl-C, run `export PROJECT="$(mktemp -d)"`, then `"$NODE_BIN" "$REPO/apps/studio/test/fixtures/ongoing-fixture.mjs" "$PROJECT" --commands | tee "$PROJECT.log"`, then the `FIXBIN`, `PATH`, check and launch lines above. The build is not repeated.

In the world, press the **v2** building, then **stories**, then a Story. The breadcrumbs lead back. The fixture agent obeys typed words: `plan`, `story <name>`, `say <words>`, `/exit`.

### SC-001: plan a Story from its board [happy path]

1. Go to `003-export-reports` and press the "Story actions" board.
2. Read it, then press **Run** on Plan.
3. Choose New session, model **Opus**, effort **high**. Type ` focus on tests` after the path, press Enter once, then press **Send**.
4. In the new terminal type `plan` and press Enter.

**Expected**
- 1: it unfolds; the page behind is veiled.
- 2: six rows in order. Plan is suggested ("Specify is recorded Completed and Plan Not Started" is its button's spoken name). Specify says "approved: corrections go through Plan"; Sandbox, Tasks, Implement and Reconcile are disabled with a reason. The board folds first, then the letter comes out of it: "Re /rdd-plan", "At knowledge/ongoing/v2/stories/003-export-reports", cursor in the text.
- 3: Enter only adds a line. "Sending…", then the letter folds into an airplane and one slim cloud comes out of where it vanished, in front, with the keyboard in it. It shows the fixture's arguments: `--session-id <uuid> --model opus --effort high -- "/rdd-plan knowledge/…/003-export-reports focus on tests\n"` (the trailing line break is the one you typed). The top of the page says "Started Claude Code with /rdd-plan in Terminal 1 (model requested: Opus, effort requested: high)".
- 4: the console's Plan lamp shows in progress; the board suggests "continue Plan".

### SC-002: a new Story, then continue its conversation [happy path]

Drag a terminal cloud aside by its rim to reach the world; do not close it with its cross, which ends the agent.

0. *(Added for the empty-folder decision.)* At Ongoing's root press the launchpad (**New Version**), type `v4 from v2` and Send. In the new terminal type `version v4`, then `/exit`. Enter **v4**, then its empty **stories** building, press **New Story**, and then Cancel.
1. Go to `v2/stories`, press the **New Story** ghost building, type `Export to CSV`, keep New session and the agent's defaults, and Send.
2. In that terminal type `story 004-export-csv`.
3. Open Story 004's board, Run Plan, and try to choose "Terminal 2: started with /rdd-specify". Then Cancel.
4. In Terminal 2 type `/exit`. Run Plan again, choose that conversation, and Send.

**Expected**
- 0: the v4 building rises; its `stories` building is dark, shows the pointer and opens; the ghost building stands there alone, and the letter reads "At knowledge/ongoing/v4/stories".
- 1: Terminal 2's arguments are `--session-id <uuid> -- "/rdd-specify Export to CSV"`, with no model or effort.
- 2: a construction site for 004 rises; the ghost building never changed its look.
- 3: the conversation cannot be chosen: "Terminal 2 is still running Claude Code: end it first (for example with /exit)…". Cancel crumples the letter.
- 4: one new terminal, focused: `--resume <the same uuid> -- "/rdd-plan knowledge/ongoing/v2/stories/004-export-csv"`, and "Continued Terminal 2's conversation in Terminal 3 with /rdd-plan".

### SC-003: placement and guidance follow the records; nothing else is restricted [edge case]

**Names used.** A **plus cloud** is a terminal you open yourself with the dashed `+` cloud in the sky. A **command cloud** appears by itself after you press Send (its top says "Started with /rdd-…"). The **launch tab** is the tab of the Terminal panel where you started Studio. Nothing needs to be typed into a command cloud here.

1. Open **Ongoing → v1 → stories**, then **v2 → stories**, then **v3 → stories**. New Story stands only in v2. v1 says "v1 is recorded Released", v3 "v3's status cannot be read".
2. Open each Story's **Story actions** board and close it with Escape:

   | Board | Expected |
   |---|---|
   | v2 `005-awaiting-approval` | nothing suggested; all six disabled (Specify "awaits your approval", Plan "needs an approved specification") |
   | v2 `006-out-of-order` | all six enabled; "not in a recognizable order: no guidance" |
   | v2 `007-implementing` | Plan, Sandbox and Tasks say "Needs you: …"; Implement suggested ("continue Implement"); Reconcile disabled |
   | v1 `001-first` | all six disabled: "v1 is recorded Released" |

3. On `007-implementing`'s board press **Run** on Plan, then **Send** without changing anything. A command cloud appears, with no extra confirmation. Drag it aside.
4. On `003-export-reports`'s board press **Run** on Plan. **Do not press Send.** Now mark that Story's specification as awaiting approval, behind Studio's back (the agent can do it for you; or run this in a second tab of the Terminal panel, with the project's path in place of `<project>`):

   ```bash
   sed -i '' 's/| 1. Specify | Completed |/| 1. Specify | Awaiting Approval |/' "<project>/knowledge/ongoing/v2/stories/003-export-reports/003-export-reports.md"
   ```

   Then press **Send** in the letter that is still open. It starts anyway. Open 003's board again: Plan is now disabled, "needs an approved specification".
5. Click the dashed `+` cloud to open a plus cloud, and paste into it, then press Enter (the fixture's full path, never just `claude`):

   ```bash
   <fixture-bin>/claude /rdd-tasks knowledge/ongoing/v2/stories/005-awaiting-approval
   ```

   The fake agent starts in that cloud; Studio neither blocks it nor comments on it.

### SC-004: interruption and reload [offline]

**Part A: Studio is stopped with a letter open.**
1. Press the launchpad (**New Version**), type `v4 from v2`, and do not press Send.
2. In the launch tab press Ctrl-C, then start Studio again with the same command.

Expected: nothing was sent; the new page has no draft and no terminal.

**Part B: Studio freezes right after Send.**
1. Open the launchpad again and type `v4 from v2`; do not press Send.
2. Ask the agent to arrange the freeze ("ready"): it makes the fixture slow to answer, pauses Studio when Send arrives, and resumes it 40 seconds later.
3. Press **Send** and wait.
4. When the page has reconnected (reload only if it stopped trying), look at the terminals.
5. Press **Send** once more.

Expected: in 3 the letter stays with your text and says whether the terminal started is **not known**, never "refused" or "failed"; no airplane, no cloud. In 4 there is either exactly one new terminal, "Started with /rdd-register-version", which did not take the keyboard, or none; nothing was sent again. In 5 exactly one more terminal appears. The launch tab will say Studio was "suspended": type `fg` there to bring it back.

### SC-005: hostile input and refusals [guard]

Setup, one line in the launch tab (Studio starts only if the safety check passes):

```bash
export PROJECT="$(mktemp -d)" && "$NODE_BIN" "$REPO/apps/studio/test/fixtures/ongoing-fixture.mjs" "$PROJECT" --commands > "$PROJECT.log" && export FIXBIN="$(grep -E '/rdd-fixture-agent-.*/bin$' "$PROJECT.log" | tr -d ' ')" && export PATH="$FIXBIN:/usr/bin:/bin:/usr/sbin:/sbin" && test "$(command -v claude)" = "$FIXBIN/claude" && "$NODE_BIN" "$REPO/apps/cli/bin/rdd.js" --cwd "$PROJECT" studio
```

1. At Ongoing's top level press **Report a defect**, then **Send** with nothing typed. Expected: "Describe the defect first"; nothing starts.
2. In the same letter type `$(touch pwned); y`, press Enter, type `--dangerously-skip-permissions`, and **Send**. Expected: one command cloud whose arguments hold your two lines unchanged, after `/rdd-fix `, as one argument; no file `pwned` in the project.
3. Without Claude: in the launch tab press Ctrl-C, then run the line below (it starts Studio only if no `claude` is found). Press **New Version**, type `v9 from v2`, **Send**. Expected: "Nothing was started: Claude Code is not available: not found on the search path."

   ```bash
   export PATH="/usr/bin:/bin:/usr/sbin:/sbin"; command -v claude || "$NODE_BIN" "$REPO/apps/cli/bin/rdd.js" --cwd "$PROJECT" studio
   ```

4. A missing Skill: the agent moves `.claude/skills/rdd-sandbox/SKILL.md` aside at your word ("ready"). Wait half a minute and open `v2 → stories → 003` → **Story actions**. Expected: Sandbox says "/rdd-sandbox is not installed in this project"; the other rows are unchanged.

### SC-006: keyboard, dismissal and reduced motion [edge case]

Turn on **Reduce motion** first (System Settings → Accessibility → Motion, or Display). Set up a fresh project with SC-005's one line. In Safari, use Option+Tab if Tab skips buttons.

1. Keyboard only. Press Tab until a small label (the focused entry) appears; move with the up and down arrows, open with Enter.
   - At the top level, reach **New Version** and **Report a defect**.
   - Open **v2**; arrow to **fixes**, then press Tab: a "Report a defect" button appears beside it.
   - Open **stories**; arrow to **New Story**.
   - Open **003-export-reports**; arrow to **Story actions**, press Enter, Tab through the rows, press Escape.

   Expected: only the focused entry shows its label; each Run is named with its reason; Escape folds the board and returns to its entry.
2. Open **New Version** with Enter, Tab through every field, **Cancel**. Open it again, type `v4 from v2`, Tab to **Send**, press Enter. Expected: the keyboard goes into the letter and back on Cancel; after Send it is in the new command cloud. Nothing animates.
3. With the mouse, open 003's **Story actions** board and click on the console (`003-export-reports.md`) showing behind it. Expected: the board only folds; the document does not open.

Turn Reduce motion off afterwards.

### Also worth watching (not scenarios)

The movements and the cloud's arrival without reduced motion; the board and the composer with four or more terminals open; where the keyboard is after a refused Send; a narrow window; the two things the slice 1 checkpoint noted.

When you have run them, say which passed; results are recorded in `tests/status/TEST-STATUS-by-hand.md` only then.

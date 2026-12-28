# 003-terminal-activity-colors — Implementation log

## Start: 2026-12-25

Revision `aac80c6` on branch `v3.1.1`. The working tree held only this Story's documents, its Sandbox case and the version hub's Story row. No other slice is implemented at the same time.

## Slice 1

**State (2026-12-25): code of 1.1 to 1.4 written; the parent gate is not passed.** Stopped by the 2-Strike Circuit Breaker on `arrange-interface`.

### What differs from the plan or the mapping

- **Deviation from the plan, accepted by the Product Owner on 2026-12-25:** the message is named `terminal-activity`, not `activity`: that name is already the project observation's message.
- `arrange-interface` was added to the browser run: it measures the minimized cloud's keys, which this slice moves.
- The terminal process guard of `boundary.test.ts` now skips `activity/foreground.ts`, which has its own, narrower guard in the same file.
- `launchStudio` of the browser suite takes an optional real `shell`: the stand-in only echoes and runs no command.

### Verification

Typecheck and lint of `apps/studio`, `packages/presentation` and `tests/browser`: passed. All runs on revision `aac80c6`, uncommitted tree.

| Run (`npm test -- --workspace …`) | Outcome | Time |
|---|---|---|
| `apps/studio`, the filters of `Verify` | 252 passed | 44 s |
| `packages/presentation`, the filters of `Verify` | 131 passed | 2 s |
| `tests/browser`, `Verify` and `arrange-interface` | 52 passed, **4 failed** | 65 s |
| `tools/distribution -- inventory` | 32 passed, **2 failed** | 2 s |
| `tests/browser -- terminal-activity arrange-interface`, after fixes | 18 passed, **2 failed** | 48 s |
| `tools/distribution -- inventory`, after fixes | 34 passed | 2 s |

Before the recorded runs, one direct `vitest` run of the new Studio files (not evidence) failed on the new guard, which matched a regular expression's `.exec(`; the guard was corrected and passed in the recorded run.

- `terminal-activity`, pulse check (first failure): the suite's pages ask for reduced motion. The test now sets the preference itself. Passed on the rerun.
- `inventory-delta` (first failure): the three new modules were not declared as later declarations. Declared. Passed on the rerun.
- **`arrange-interface`, "moves a wrapped cloud only …" (AC-027 of Story v3/005), Chromium and WebKit: failed twice.**
  - Attempt 1, keys 2 px up as the plan says (move key at 11 px): `points of the key outside the drawn cloud: expected 2 to be +0`.
  - Attempt 2, keys 1 px up (12 px): `expected 1 to be +0`.
  - Cause: the small cloud's outline curves in near its top, so a move key above today's place (13 px) leaves it. The Sandbox measured the keys against the screen and the ring, not against this outline.
  - Afterwards the plan's values were restored (move key 11 px, unwrap mark 12 px), the state of attempt 1. No further attempt without the Product Owner's direction.

**Proposed, not applied:** keep the keys and the words where they are today (move key 13 px, unwrap mark 14 px, top padding 17 px) and put 0.625rem instead of 0.75rem above the screen. The screen starts at 48 px and is 55 px high, as approved. The move key then ends 6 px above the ring (3 px below its shadow) instead of 8 px.

### Slice 1 passed (2026-12-25)

The Product Owner approved the proposal above, as a [change to the approved Sandbox look](./02b-sandbox-notes.md#changed-by-the-product-owner-during-implement-2026-12-25), and allowed the move button test to be rerun. It was not changed.

| Run (`npm test -- --workspace …`) | Outcome | Time |
|---|---|---|
| `tests/browser -- terminal-activity windows-interface terminal-rename smart-placement arrange-interface` | 56 passed | 71 s |
| `packages/presentation`, the filters of `Verify` | 131 passed | 2 s |

`terminal-activity` now also asserts that the minimized screen starts at 48 px and is 55 px high, with and without a state. The Studio and distribution results above stand: nothing they cover changed since.

## Slice 2

**State (2026-12-25): code of 2.1 to 2.3 written; the parent gate is not passed.** Stopped by the 2-Strike Circuit Breaker on four new tests. The words "Your turn" and "Done, with error" and the waiting ring came with Slice 1, so 2.3 needed no page or presentation change.

### What differs from the plan or the mapping

- `boundary.test.ts` was added to the run: it guards `session.ts` and the activity modules, which this slice changes.

### Failed attempts: four tests of `terminal-activity-real` ("a program that reports its state")

Both runs were direct `vitest` runs while the tests were being written (not evidence, but they count). The second changed nothing: it was run to read the full traces. That was the agent's mistake, and it used the second attempt.

| Test | Trace | Cause, found by reading | Fixed in the test, **not rerun** |
|---|---|---|---|
| States in a terminal the user opened (AC-006, AC-008) | `readFileSync is not defined` | Missing import. It also waited for "ready", which the set-up had already printed | Import added; the program prints "armed" |
| States in a command-started terminal | `reading 'onOutput'` of undefined | Read `.id` where the result has `.session` | Reads `.session` |
| Killed program (AC-009) | `timed out waiting for "working"` | The same "ready": the key was sent before the program listened | The program prints "armed" |
| Hostile reports (SC-006) | `expected ['working'] to deeply equal []` | A report listed as bad is valid: a malformed pair is skipped and the rest counts | A really bad text instead |

No cause found is in product code.

### Other failures, fixed

- `terminal-activity-reports`, limits (one failed attempt, direct run): wrong expectation for a byte outside the value set. Corrected; passed in the recorded run.
- Lint, `no-control-regex` in `reports.ts`: the pattern is now `\p{Cc}`, the same characters. Its tests were rerun.

### Verification so far

Typecheck and lint of `apps/studio` and `tests/browser`: passed. Recorded runs, revision `aac80c6`, uncommitted tree:

| Run (`npm test -- --workspace …`) | Outcome | Time |
|---|---|---|
| `apps/studio`, the filters of `Verify` without `terminal-activity-real`, and `boundary.test` | 216 passed | 8 s |
| `apps/studio -- terminal-activity-real -t "an ordinary command in a real shell"` | 6 passed, the 4 above left out | 38 s |
| `tools/distribution -- inventory` | 34 passed | 2 s |
| `tests/browser -- terminal-activity` (now with SC-002) | 10 passed | 32 s |
| `apps/studio -- terminal-activity-reports boundary.test`, after the lint fix | 107 passed | |

SC-002 passed in Chromium and WebKit for a terminal the user opened. Its command-started half is one of the four tests not rerun.

### Slice 2 passed (2026-12-25)

**The Product Owner's rule for the rest of this Story (2026-12-25):** a new test of this Story that fails only because of a mistake in its own code may be fixed and rerun alone, at most two extra times per slice, without asking; each attempt is recorded. A fault in product code or an existing test still stops after two failed attempts, as does any doubt which it is. No check is weakened. A failing run's full output is saved.

| Attempt | Allowed by | Run | Outcome |
|---|---|---|---|
| Third, the four tests | The Product Owner, asked | `apps/studio -- terminal-activity-real -t "a program that reports its state"` | 2 passed, 2 failed |
| Extra rerun 1 of 2 for Slice 2, the two tests | The rule above | the same, `-t "gives the states it reports\|leaves neither working nor waiting"` | 2 passed |

- **Cause of the two failures (test code):** they waited for `\r\narmed\r\n`. The terminal turns each newline a program writes into return plus newline, so it arrives as `\r\r\narmed\r\r\n`. The third test waits for `armed` with the same program and passed. The wait changed; no check did.
- **The report the hostile test wrongly listed as bad:** `state=working:msg=!`. The protocol accepts it: `!` is outside the value set, so `msg=!` is a malformed pair, and "a malformed pair is skipped and the rest of the report is still processed". What remains, `state=working`, is valid. The test lists `msg=ab=c` instead, whose characters are allowed and which does not decode, so the whole report is discarded. The unit test's `msg=!!!!` is the same rule, and is now asserted as accepted.

All checks of `Verify` have passed: the runs of the table above and these.


## Slice 3

**Stopped on 2026-12-25 under the 2-Strike Circuit Breaker:** SC-005 failed twice in WebKit. Everything else of the slice passed. The parent slice is not ticked.

Built: `page/terminal/seen.ts` and `useSeen.ts` (when a green terminal was seen), the message `activity-seen` from page to server, the server's ending of that "finished" for every page, and a `display: contents` wrapper that says which cloud is which terminal. Focus counts as a visit only when the keyboard moved it: focus that the page places itself (after a reload, at a new terminal) or that a returning window gives back is the 4-second case (FR-013, FR-014, D-5). A screen reader that moves focus without a key press therefore gets the 4-second case too.

| Run | Command | Result |
|---|---|---|
| First | `npm test -- --workspace apps/studio -- terminal-activity terminal-channel terminal-protocol terminal-pages page/terminal-connection page/terminals boundary.test page/world-layout page/terminal-render` (`boundary`, `world-layout` and `terminal-render` added to the mapped checks: new page files and a wrapper in the layout) | 300 passed, 1 failed |
| First | `npm test -- --workspace tests/browser -- terminal-activity` | 12 passed, 4 failed |
| Second | `npm test -- --workspace apps/studio -- boundary.test` | 94 passed |
| Second | `npm test -- --workspace tests/browser -- terminal-activity -t "SC-004\|SC-005\|shows Working while it runs"` | 5 passed, 1 failed |

`typecheck` and `lint` for `apps/studio` and `tests/browser` passed before each.

Causes of the failures that are fixed (none used the extra reruns of the Product Owner's rule: each rerun was the ordinary second attempt):

- **Boundary guard (existing test):** it lists the page's files by name. `seen.ts` and `useSeen.ts` were added to the list; nothing was removed.
- **"Working while it runs and Done after it", WebKit (test of Slice 1):** it pressed Minimize on a green terminal and expected green in the small cloud. A press on the terminal ends its green, as the approved prototype does. It now minimizes a second command while that one works, and checks the same things.
- **SC-004, both engines:** the test typed into page A after page B had opened, and nothing ran (`Q-091`). It now types into page B; SC-004 does not say which page types.

**Open: SC-005, WebKit.** The test waits for green after `sleep 5` in the focused terminal and it never came, in both runs. The first run recorded no messages, so only the second shows why: the page was told `working` at 6981 ms and `null` at 8002 ms, one question later, never `finished`, and the page sent no `activity-seen`. The shell was back at its prompt. SC-005 passed in Chromium.

Likely cause, in the product code and not yet proved: the server asks twice for one answer, `ps` for what is in the foreground and then `stty` for whether the keyboard is taken. A command that ends between the two is reported as "a command is in front and has taken the keyboard", because the shell's line editor already took it. `state.ts` then forgets the command, so no "Done" follows. By the code, the only other way from `working` to nothing in one answer is a stopped process in the command's group, and nothing was suspended.

Proposed correction: "taken" for a command counts only when the next answer says it again for the same group, with a state test for both cases. Then rerun SC-005. A program that takes the keyboard after its work showed would stop showing "Working" one second later than now.

### Product Owner direction for the rest of the implementation (2026-12-25)

> Yes, apply the fix and go on. From now on, finish this Story's implementation on your own: Slices 3 to 6, then Full Tests. Do not stop to ask me in between.
>
> This is my direction for the rest of this Story's implementation, and it replaces the earlier stops:
>
> - If a test fails, find the cause, fix it and rerun that test, whether the fault is in the product code or in the test. The limit of two failed attempts no longer stops you. Never delete, skip or weaken a test to make it pass.
> - If the same problem is still there after five attempts, write it down, leave it and go on with everything that does not depend on it.
> - Decide small technical and visual details yourself, as close as possible to the look I approved, and record them.
> - Register problems in older code as Issues and go on. Do not fix them here.
> - In each slice run only the tests of what it changes. Run Full Tests once at the end without asking me; I approve its duration. Leave at least two processor cores free.
>
> Stop before the end only if you would have to delete my data, change the approved behavior in a way I would notice, or work outside this Story.
>
> Do not commit or push. When everything is finished, send me one short report: what works, what does not, and what I should look at.

### Slice 3 passed (2026-12-25)

The correction of SC-005 is applied: "taken" for a command counts only when the next answer says it again of the same group (`activity/state.ts`; deviation from the plan's 3.2, approved with the fix). The state test that expected "Working" to go at the first such answer now expects it at the second; a new test covers the command that ends between the two questions.

| Run | Command | Result |
|---|---|---|
| Third | `npm test -- --workspace apps/studio -- terminal-activity` | 63 passed |
| Third | `npm test -- --workspace tests/browser -- terminal-activity` | 16 passed (SC-001 to SC-005 in both engines) |

The other checks of `Verify` passed in the first run and nothing they read has changed since. `typecheck` and `lint` pass.

## Slice 4 passed (2026-12-25)

Built: a process that ends while a state is shown becomes *finished* once its last output has been read (`onOutputRead` in `session.ts`, `ended` in `state.ts`); the ended terminal keeps "Exited · …" with green until seen; the state's word is the description of the terminal's region; one polite, invisible live region (`announce.ts`, `TerminalAnnouncer.tsx`). The word at 380 px needed no code: Slice 1 had removed the rule that shrank it.

Decided by me:

- A state sent to a page that connects carries `there: true` in `terminal-activity`, so that it is shown and not announced (a new field, not in the plan).
- An ended terminal is announced in its header's words ("Terminal 1: exited · 1"), by P-4.
- A process that ends with a status other than 0 or by a signal counts as failed.

| Run | Command | Result |
|---|---|---|
| First | `npm test -- --workspace apps/studio -- terminal-activity page/terminal-render page/porthole page/terminals terminal-channel terminal-protocol terminal-ending terminal-lifecycle slim-cloud boundary.test page/world-layout` | 370 passed, 1 failed |
| First | `npm test -- --workspace packages/presentation -- test/windows` | 73 passed |
| First | `npm test -- --workspace tests/browser -- terminal-activity terminal-rename terminal-close-question` | 32 passed |
| Second | `npm test -- --workspace apps/studio -- boundary.test` | 94 passed |

The one failure was the boundary guard's list of the page's files, to which `announce.ts` and `TerminalAnnouncer.tsx` were added. A watcher test of this Story that expected nothing to be told of an ended terminal now expects "finished", as FR-017 says. `typecheck` and `lint` pass for `apps/studio`, `packages/presentation` and `tests/browser`.

## Slice 5 passed (2026-12-25)

| Run | Command | Result |
|---|---|---|
| Performance | `npm test -- --workspace apps/studio -- terminal-performance` | 4 passed; echo with 16 working terminals p95 0.6 ms over 200 keystrokes and 5 rounds of questions (limit 50 ms). The interval stays 1 s |
| Linux, first | `npm run test:linux -- --variant linux-arm64 --workspace apps/studio -- terminal-activity` | 57 passed, 12 failed |
| Linux, second and third | the same | 67 passed, 2 failed; then 69 passed |
| After the ordering fix | `npm test -- --workspace apps/studio -- terminal-activity terminal-session terminal-channel hostile-output automatic-responses terminal-restore terminal-performance boundary.test` | 229 passed |
| Linux, after the fix | as above | 70 passed |

- **The Linux failures (test code):** the real-shell tests waited for a line beginning right after a newline; Linux's bash writes a control sequence before a command's output. They now wait for the word and the newline after it. No check changed.
- **A race found by the real-program check, in this Story's product code, fixed:** Claude Code once sent no report at all. A program may ask whether reports are understood and, right after, what the terminal is, and gives up if the second answer comes first (planning evidence, section 5). The page answered the second while the server's emulator had not yet read the first. `session.ts` now answers the question as the output arrives, before it is passed on; the emulator's handler only takes reports. A new real-shell test asks both questions and answers the second the moment the output arrives: it failed before the fix with the answers in the wrong order, and passes now.
- **Manual evidence** (`git push` with the real check, Claude Code 2.1.358 with a fake model): [TEST-STATUS-by-hand.md](../../../../../tests/status/TEST-STATUS-by-hand.md), the section of this Story. The push went only to a throwaway repository on this Mac; this is the check the approved task names, and nothing was pushed to `origin`.

## Slice 6 passed (2026-12-25)

The sentence of D-7 stands in the notice, the package statement, the required disclosure and the two public pages that carry the statement. Public pages: `studio/terminals` (new section "Colors and states", the header, the minimized terminal, what Studio reads, `VA-18`'s text and the asset record), `studio`, `guides/ai-agents`, `reference/agent-integrations`. Page digests are not refreshed (direction for v3.1.1). The pages say that Claude Code's reports were checked with a stand-in for the model, and that Linux claims nothing new.

| Command | Result |
|---|---|
| `npm test -- --workspace apps/cli -- studio.test` (its expected statement gained the sentence) | 55 passed |
| `npm test -- --workspace apps/studio -- page/terminal-render page/world-layout` | 43 passed |
| `npm test -- --workspace tools/distribution -- terminal-statement studio-statement` | 37 passed |
| `npm test -- --workspace public-documentation` | 120 passed |

`typecheck` and `lint` for `apps/studio` pass.

**Changelog lines, drafted for Reconcile (PM-3):**

- New: Studio: a soft color and a word show whether something runs in a terminal ("Working"), waits for you ("Your turn") or has finished ("Done"). A command is recognized after 3 seconds; Claude Code says its state itself.
- Changed: Studio: a terminal's header no longer says "Running" and has no dot; a word appears only when there is something to say.
- Fixed: Studio: in a minimized terminal, the header's buttons no longer touch the screen.

## Full Tests (2026-12-25)

- **Command:** `npm test -- --ordinary`. Duration 1,336 s (about 22 minutes).
- **Tested state:** `aac80c61e5a4` with uncommitted changes (`dirty:f0e0818583b8`); nothing in the working tree was changed during the run. The 32 listed complex infrastructure test files were excluded (`tests/complex-tests.json`).
- **Outcome:** 7,998 executed, 7,997 passed, 1 failed; 122 not executed (skipped, todo or filtered out).
- **The failure:** `tests/browser` > `image-attachments` > SC-005, the refused drop's notice, in Chromium: one `resize` message more than before the drop (`expected 3 to be 2`). The file alone, `-t "not accepting a paste"`, three runs with no code change: 2 of 2 passed each time. Confirmed flaky and entered in [FLAKY.md](../../../../../tests/status/FLAKY.md); the test is unchanged. Full Tests counts as passed with this disposition under `TEST_METHODOLOGY.md` §6.

Implement is complete.

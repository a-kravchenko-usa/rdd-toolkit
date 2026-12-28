# 003-terminal-activity-colors — Technical Plan

**Revised on 2026-12-25 after Sandbox and approved by the Product Owner the same day.** The first version was approved the same day, with P-1 and P-2 as recommended, P-3 changed and a waiver for this Story's commits ([section 10](#10-decisions)). The revision changes sections 4 to 9: the approved look, the words and the minimized header (FR-022). Server, reports and messages are unchanged. Specification: [01-spec.md](./01-spec.md). Probes: [02a-planning-evidence.md](./02a-planning-evidence.md). Look: [02b-sandbox-notes.md](./02b-sandbox-notes.md).

## 1. Outcome in short

- **The main case works.** `git push` with this repository's real check was tried twice, once with every tool really running. Nothing in it takes the keyboard, so the terminal would show working (yellow) from the 3rd or 4th second to the end, then green ([evidence](./02a-planning-evidence.md#1-the-main-case-git-push-with-this-repositorys-real-pre-push-check)).
- The state is worked out once, in Studio's server. Pages only draw it, so all pages agree and a reload loses nothing.
- Two sources: a short question to the system once a second, and the program's own reports.
- The Product Owner's decisions are in [section 10](#10-decisions).

## 2. Surface and verification class

User-facing feature with several steps: typecheck, unit, component, integration and guard tests, and six scenarios ([section 8](#8-verification)). No Show-Runner profile is configured, so no review is required.

## 3. Server

New folder `apps/studio/src/server/terminal/activity/`. It has nothing to do with the existing `observation/activity.ts`.

| Module | Task |
|---|---|
| `foreground.ts` | Asks the system. Runs `/bin/ps` and `/bin/stty` only |
| `reports.ts` | Reads OSC 7501 reports and holds a terminal's records. Pure |
| `state.ts` | Works out the state from observations, reports and a given clock. Pure |
| `watcher.ts` | Decides when to ask, for which terminals, and tells the registry of changes |

### 3.1 Asking the system

- **One `ps` for all terminals that need an answer**, columns `pid pgid tpgid stat` (Linux also `sid`, keeping only the shell's own session, as `processes.ts` does). No name, argument or environment is asked for (NFR-4).
- **`stty` only where needed:** for a terminal with a command in the foreground, or whose shell has just come back. At most four at a time.
- Fixed literal paths, no shell, the existing time limit (1 s) and bounded output. The device name must match the existing pattern.
- **When it asks:** once a second, only for shells that are not known to be free. A free shell is asked again after input was sent to it. So 16 idle terminals cost nothing, and with no running terminal there is no timer (NFR-2). The next question starts only after the last was answered.
- An answer counts only if the terminal's own shell still runs when it arrives (a freed terminal name can be given to another terminal at once, `RB-006`).
- **No answer** twice in a row, or an unreadable one: no state (FR-020).
- Not asked for a terminal started by a command: its process is the program itself, not a shell. Only its reports count.

### 3.2 What an answer means

| Shell or command in front | Keyboard | Meaning |
|---|---|---|
| Command | not taken | A command runs. *Working* once 3 s have passed since it was first seen |
| Command | taken | No state; the 3 s start again afterwards (FR-006) |
| Shell | taken (its line editor) | **Free** |
| Shell | not taken | The shell is busy between two commands of one line: the state stays as it is. A shell that never had a line editor (`dash`) is free after two such answers in a row |

- **Finished:** the shell is free after *working* was shown. If a process of that command is **stopped**, it was suspended: no state (FR-007).
- **Nothing counts before the shell was free for the first time**, so slow start-up files color nothing (AC-001).
- The 3 s run from the first answer that shows the command, never earlier than it began. A shorter command can therefore not show (AC-003), and a longer one shows within about 4 s (NFR-1).

### 3.3 Reports

- `session.ts` registers two handlers on the emulator it already has: OSC 7501 and full reset. It alone may use the emulator (existing guard). The text goes to `reports.ts`; nothing else is read.
- `reports.ts` applies the protocol's grammar and limits ([evidence](./02a-planning-evidence.md#5-the-protocol)), with 64 records for a terminal. It keeps only `id` and state. `msg`, `title` and `app` are checked for validity and thrown away.
- **Several records:** any `blocked` is *waiting*; otherwise any `working` is *working*; otherwise an unseen `done` or `error` is *finished*, unless the root record is `idle`. The root's result decides between done and error, otherwise the latest.
- **Precedence:** once a program has reported, the rules of 3.2 are off until the shell is free again (FR-008).
- **End of a report (FR-010):** `working` and `blocked` are dropped when a question asked after the report finds the shell free, when the terminal's process ends, and when the system gives no answer. `done` and `error` stay until seen. A program that was killed leaves no color, also no green.
- **The answer to a program's question comes from the server**, so it also comes when no page is open, once however many pages are open, and before the page's answer to `CSI c`. It is the protocol's fixed text, at most 8 at once and then 4 a second.

### 3.4 Drawing rules kept on the server

- *Working* carries `pulse`: true for 2 minutes, then false. New work sets it again. Every page and a reloaded one agree.
- Each *finished* has a number. A page says "seen" with that number, so a late message never clears a newer green.
- When the process ends while a state was shown, the state becomes *finished* after the last output was read (FR-017). Otherwise there is none.
- Changes of one terminal are sent at most every 250 ms, the last one always.
- Everything is in memory. Nothing is logged.

### 3.5 Messages

| Direction | Message | Rule |
|---|---|---|
| Server to page | `{type:"activity", session, activity: null \| {state:"working", pulse} \| {state:"waiting"} \| {state:"finished", failed, id}}` | Apart from the list of terminals, like the existing `context`. All current states follow the list after a connection |
| Page to server | `{type:"activity-seen", session, id}` | Exact shape, authenticated, the small message budget. Ends only that *finished*. Reaches no program |

The state goes nowhere else: `idle()`, closing, Stop Studio, dispatch and image drops do not use it (BR-2).

## 4. Shared presentation (`packages/presentation/src`)

**The prop.** `TerminalCloudFrame` gets the optional `activity?: { state: "working" | "waiting" | "finished"; pulse?: boolean }`, new exported type `TerminalActivity`. The color is only there when it is given. `Heading.word` and `Heading.dot` become optional; without `dot` no dot is drawn. The package draws the color; the words are the consumer's.

**The ring** (approved, element A):

- 4 px wide, 1 px outside the terminal's screen, open (`.ct-body`) and minimized (`.ct-peek`). It takes no room and no pointer and never lies over text (NFR-6).
- It is an element of its own over the screen's box, so that the pulse animates only its opacity. `foundation/chrome/cloud/Cloud.tsx` draws it for the open cloud, the frame for the minimized one. Neither change adds a public name.
- It fits: beside the screen there are 16 px, and above it the header's keys end about 4 px before the ring begins.

**Colors**, drawn at 55 % opacity:

| State | Color | Light | Dark |
|---|---|---|---|
| Working | yellow | `#dfa62a` | `#d9ab4f` |
| Waiting | red | `#dd6b5c` | `#e07b7f` |
| Finished | green | `#48a46b` | `#63bd8a` |

- **Word's pill:** tinted with 20 % of the state's color over the pill's own surface; the text stays the ink color.
- **Pulse:** the ring only. One breath in 1.5 s, ease-in-out, from 55 % down to 25 % of the color. A CSS animation, off under `prefers-reduced-motion` and `ReducedMotionContext`. No script, so it draws no terminal again and rests in a hidden page.
- **Focus ring:** unchanged.
- **Narrow header:** the word stays visible; the rule that shrinks the pill to its dot goes.
- **Minimized word:** with a `word` and no `dot`, the small line shows the word, also where it showed the terminal's name (a command's terminal). Without a word it shows what it shows today. A consumer that passes `dot` sees today's (NFR-7). The line is drawn in today's muted style for every terminal.
- **Minimized header (FR-022),** for every minimized cloud: the keys and the words stay where they are; 0.625rem above the screen ([changed by the Product Owner during Implement](./02b-sandbox-notes.md#changed-by-the-product-owner-during-implement-2026-12-25), 2026-12-25). The screen starts at 48 px instead of 38 and is 55 px high instead of 65 and still holds the three rows Studio sends (`TAIL_ROWS`). The cloud stays 340 by 116 px, so placement does not change. A consumer of the package gets this too: a change of look, not of its interface.
- `CONTRACTS.md`: the added names, a compatible change of `components` 1.

## 5. Studio's page

- `protocol.ts`, `terminals.ts`: the message and a map of states. It is emptied when the connection is lost (FR-020).
- `TerminalCloud.tsx` (`headingOf`): the word is "Reconnecting…", "Ending…" or "Exited · …" as today, otherwise "Working", "Your turn", "Done" or "Done, with error", otherwise none. "Running" and all dots go. Color only while running or after an exit that is still unseen.
- **New `terminal/seen.ts`**, pure, with a given clock, decides when green was seen:

| What happens | Result |
|---|---|
| Unwrapped, pressed, or focus moves into the open terminal | Seen at once |
| The browser window becomes active and gives the focus back by itself | Not a visit: the few seconds start |
| It has the focus when work finishes | Seen after 4 s, counted only while the window is visible and active; leaving pauses the count |
| Minimized | Only unwrapping counts. The focus that rests on the small cloud after minimizing does not, otherwise green would vanish by itself (AC-012) |

- **Assistive technology:** the state is the description of the terminal's region and part of the small cloud's name, in the same words. One polite, invisible live region says "Terminal 1: your turn", "Terminal 1: done" or "Terminal 1: done, with error" once per change ([P-4](#10-decisions)). States that were already there after a reload or reconnection are not announced.

## 6. Texts

- `apps/studio/src/shared/terminal-notice.ts` gains the sentence of D-7 directly after the sentence that contains "monitor". The same words go to `tools/distribution/contract/PLATFORMS.md`, `required-disclosures.json` and the quote in `public-documentation/content/studio/terminals.md`. `rdd studio --help` follows by itself. `product/studio.md` follows at Reconcile.
- Public pages by content: `studio/terminals` (header with its colors and words, the minimized terminal, "does not read what a terminal prints", quote, screenshot `VA-18` with its text), `studio` (its short statement about terminals), `reference/agent-integrations` and `guides/ai-agents` (who reports: Claude Code does, for Codex no support was found; the rules of section 9).
- Changelog: an entry under New, and a line under Fixed for the minimized terminal's keys.

## 7. Cross-cutting requirements

| Obligation | How |
|---|---|
| Local-first, no version control, no agent names | No network, no Git. A guard fails on any program or agent name in the new code (AC-022) |
| Shared Core | Not affected: terminals belong to Studio alone |
| Data | The state of a terminal and record ids, in memory. No classification scheme exists for it; nothing is stored |
| Distribution | New compiled files enter `tools/distribution/contract/inventory.json`. No new dependency |
| Existing guard changes | `boundary.test.ts` allows child processes in `terminal/` only in `processes.ts`. It is extended by exactly `foreground.ts` with the two literal paths, and never signalling. Tests that expect "Running" and the dot in Studio change with the approved behavior |
| **PM-1** | Pages of section 6, validated by the Documentation validator in their slice. Page digests are not refreshed for each change: by the standing direction for v3.1.1 they are checked once, for all affected pages, before the release. Reconcile runs the impact check after changing Fundamental |
| **PM-2** | Requires nothing: no release is produced |
| **PM-3** | Changelog entry, recorded at Reconcile |
| Fundamental | W-1 to W-6 as approved; in `product/studio.md` and `product/visual-world.md` the header's words, the ring and the minimized cloud. At Reconcile |

**Story 002** changes the same header. The two are not implemented at the same time.

## 8. Verification

### 8.1 Scenarios

### SC-001: A long command in a minimized terminal [Happy Path]
- **Target Surface:** Studio in a real browser, with a real shell.
- **Precondition:** One open terminal at its prompt, no state word.
- **Steps:**
  1. Start a script that runs for 6 seconds and spends most of it in a child script.
  2. Minimize the terminal.
  3. Wait for the end, then 5 more seconds. Unwrap the terminal.
- **Expected Result (Pass/Fail Oracle):** "Working" with the yellow ring appears between second 3 and 5 and stays until the end, with no "Done" in between. Then "Done" and green, still there after 5 seconds. While minimized, the move and unwrap keys and their edges touch neither the screen nor the ring, and the screen shows three rows. After unwrapping: no word and no color. The columns and rows never changed.

### SC-002: A program that reports its state [Happy Path]
- **Target Surface:** Studio in a real browser, in a terminal the user opened and in one started by a command.
- **Precondition:** A test program that first asks for support and reports only after the fixed answer.
- **Steps:**
  1. It reports working, then blocked, then working.
  2. Focus the terminal while it is blocked.
  3. It reports error and ends.
- **Expected Result (Pass/Fail Oracle):** Each state shows within 1 second: "Working" (yellow), "Your turn" (still red after the focus), "Working", "Done, with error" (green). The program received exactly the fixed answer and nothing else.

### SC-003: Suspended work and an editor [Edge Case]
- **Target Surface:** A real Studio instance with a real shell, seen through the channel.
- **Precondition:** A terminal at its prompt.
- **Steps:**
  1. Start a 12-second command, press Ctrl+Z after 5 seconds, wait 3 seconds, type `fg`.
  2. After its end, open a pager for 5 seconds and close it.
- **Expected Result (Pass/Fail Oracle):** Working, none, working, finished. During and after the pager no new state; the old green ended only by a "seen" message.

### SC-004: Two pages, a reload and a lost connection [Offline]
- **Target Surface:** Studio in a real browser, two pages of one instance.
- **Precondition:** A command is shown as working in both.
- **Steps:**
  1. Cut the connection of page A, then restore it. Reload page B.
  2. Let the command finish. Focus the terminal in page A.
- **Expected Result (Pass/Fail Oracle):** While cut off, page A shows "Reconnecting…" and no color; afterwards both show the same state. After the focus in A, green ends in both within 1 second.

### SC-005: Work finishes in the terminal the user is in [Edge Case]
- **Target Surface:** Studio in a real browser.
- **Precondition:** An open terminal has the focus and shows working.
- **Steps:**
  1. Let the work finish while the browser window is active.
  2. Repeat, with the browser window inactive at the end. Make it active 6 seconds later.
- **Expected Result (Pass/Fail Oracle):** In 1, green ends by itself after about 4 seconds. In 2, green is still there on return and ends about 4 seconds after it.

### SC-006: Hostile reports and mere words [Guard]
- **Target Surface:** A real Studio instance with raw clients.
- **Precondition:** Two terminals.
- **Steps:**
  1. In one, print malformed, oversized and 100,000 repeated reports, a report with a marked text, 1,000 questions for support, and the words "Waiting for permission" and "Done".
  2. Make the system's answer fail.
- **Expected Result (Pass/Fail Oracle):** Malformed and oversized reports and the words change nothing. The other terminal is unaffected and answers normally. The marked text is in no `activity` message. Answers to questions stay within the limit. Without the system's answer there is no state and the terminal works.

### 8.2 Coverage

| Checks | What they prove | Covers |
|---|---|---|
| `terminal-activity-state` (unit, fake clock) | All rules of 3.2 to 3.4, accepted and refused: 3 s, 2 minutes, gaps, suspension, start-up, no line editor, failed answers, precedence, records, "seen" with an old number, exit | FR-001 to 010, 011, 015, 017, 019, 020; AC-003, 005, 008, 009, 010, 014, 017, 018; BR-3 |
| `terminal-activity-reports` (unit) | Grammar and every limit, clear, reset, no text kept | FR-008; AC-021 |
| `terminal-activity-foreground` (unit) | Reading macOS and Linux answers; unreadable is "no answer" | FR-006, 020; NFR-8 |
| `terminal-activity-real` (real shell) | SC-003, SC-006, editor, pager, prompt, password question, killed program, words only, no question asked when idle | AC-004, 005, 009, 018, 020 to 023 |
| Channel and protocol tests (existing files, extended) | Both messages, wrong shapes refused, state after a connection | FR-021; AC-019 |
| `seen` (page unit, fake clock) | The table of section 5, 10 minutes minimized | FR-013, 014; AC-012, 013 |
| Page and frame component tests (existing files, extended) | Words, no dot, reduced motion, description, announcements once, unchanged look without a state, a consumer without `activity` | FR-012, 016 to 018; AC-001, 011, 015, 016, 025 |
| `porthole-contrast` (extended) | Words at least 4.5 to 1, on the tinted pill too, in every state and both themes | NFR-6; AC-024 |
| Frame component tests: the minimized word | With a word and no dot it replaces the name; without a word, or with a dot, today's line | FR-016; NFR-7; AC-025 |
| `terminal-performance` (extended, runs alone) | Echo p95 within 50 ms with 16 terminals, all working | AC-023 |
| Browser tests | SC-001, 002, 004, 005; same columns and rows in each state; smallest size; the minimized keys measured against screen and ring, with and without a state; in Chromium and WebKit | FR-022; AC-002, 006, 012 to 015, 019, 024, 027 |
| `boundary.test.ts`, contract, statement and inventory tests | No names, no storage or log, the two paths, the added names, the sentence everywhere | AC-022, 025, 026 |
| Documentation validator | The changed pages | AC-026 |

**Real programs, once, recorded as manual evidence:**

- `git push` to a throwaway local repository with this repository's real check, in Studio, by the agent (AC-002).
- The installed Claude Code against a local fake model, by the agent (AC-007): [P-3](#10-decisions).
- Linux: the unit tests cover its answers. A run of the real-shell file in the existing Linux container is proposed with its slice. Real programs on Linux are stated as not verified.

### 8.3 When it runs

- **Each slice:** typecheck and lint of the changed workspaces, and only the files above that belong to the slice's behavior. No whole workspace. The 2 and 10 minutes use a fake clock.
- **Any run estimated over ten minutes, Full Tests included, is put to the Product Owner first** with its reason and estimate, as directed. That is stricter than `TEST_METHODOLOGY.md`.
- **Commits of this Story:** only the tests of the changed files and behavior, reusing the slice's results where nothing relevant changed since. No whole workspaces and no regression sample: the Product Owner waived that part of the Commit Gate for this Story.
- **The broad checks run once, at the end, after asking the Product Owner.**
- **Nothing is pushed.** Release checks stay separate.

### 8.4 Delivery boundaries for `/rdd-tasks`

1. An ordinary command from end to end: questions to the system, state, message, ring, word; with the minimized header (FR-022).
2. Programs that report.
3. When green ends, several pages, reload.
4. Remaining words, exits, announcements, smallest size.
5. Load, Linux, statement, public pages, changelog, real programs.

1 comes first. 2 and 3 need 1; 4 needs 1 to 3; 5 is last.

## 9. Risks and known limits

| Risk or limit | Handling |
|---|---|
| A program reports *working* inside a longer command and is killed, and the longer command goes on | Accepted and documented: [P-1](#10-decisions) |
| Another shell opened inside the shell | Its commands turn yellow, but there is no green after them: the outer shell is not free. A missing color, never a wrong one. Documented |
| A shell or program that asks without a line editor inside another command (a plain Python prompt without one) | Shown as *working*, like every command that waits for input (specification, section 10). Documented |
| A command ends and another starts between two questions | The state goes on as *working*. Harmless |
| The protocol changes | Unknown states are ignored; no state is shown |
| Asking costs too much under load | Bounded by 3.1. If the echo limit fails, the interval grows to 1.5 s at most, which still meets NFR-1 |
| `stty` or `ps` missing (small Linux containers) | No state, terminals work |
| Today's focus ring is reddish, and red now means *waiting*: an idle focused terminal can look as if it waits | Accepted by the Product Owner in Sandbox. The word tells |
| The softer ring is faint, below 3 to 1 against its surroundings in the light theme | The word says the same (FR-016), and it holds 4.5 to 1 |

**Sandbox:** completed; its decisions are in this revision. The case still says the old announcement words, draws a command's minimized word bold and shows no name there without a state; the plan's text holds.

## 10. Decisions

Decided by the Product Owner on 2026-12-25:

- **P-1. One gap in FR-010: accepted and documented.** The system tells Studio which command line is running, not which program inside it wrote a report. If a program reports *working* or *waiting* inside a longer command (for example a script) and is killed, the color stays until the whole command ends. When the program itself is the command, as Claude Code is, the color goes with it.
- **P-2. One more sentence in Fundamental (W-6): approved.** In `product/studio.md`, "What a terminal is", after "the emulator's replies to terminal queries": "(and Studio's one fixed answer to a program that asks whether Studio understands its state reports, see Terminal activity)". Applied at Reconcile.
- **P-3. Claude Code (AC-007): changed.** The agent first checks AC-007 itself, with the installed Claude Code against a **local fake model** and with a **temporary config folder of its own**, so that none of the Product Owner's Claude allowance is used. According to the Product Owner this already worked on 2026-12-25 with Claude Code 2.1.358: working, working during a background command and a subagent, blocked for a permission, done. The Product Owner then looks at the colors during ordinary work. No separate session is prepared for them.
- **Commits: part of the Commit Gate waived for this Story** ([section 8.3](#83-when-it-runs)).
- **No push.**

Decided in Sandbox on 2026-12-25 ([notes](./02b-sandbox-notes.md#approved-appearance), specification D-9 to D-11): the ring round the screen; yellow working, red waiting; the softer shade; "Working", "Your turn", "Done", "Done, with error"; 1.5 s, 25 %, 2 minutes, 3 s and 4 s; today's focus ring; the minimized header.

Decided with the approval of the revision:

- **P-4. Words for assistive technology:** the same as on the screen ("your turn", "done"). D-7's sentence stays as approved.

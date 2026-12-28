# 003-terminal-activity-colors — Specification

**Approved by the Product Owner on 2026-12-25**, with W-1 to W-5 and the recommendations for OQ-1 and OQ-2 (now D-7 and D-8). The directions for the next stages are in the [Story hub](./003-terminal-activity-colors.md#2026-12-25-specification-approved).

**Corrected on 2026-12-25 after Sandbox**, by the Product Owner's decisions D-9 to D-11: the colors and words (FR-001, FR-011, FR-016, AC-014, AC-017, section 10) and the minimized header (FR-022, AC-027). Identifiers are unchanged.

Evidence: [01a-evidence.md](./01a-evidence.md). Marks such as **(D-1)** show where a decision of [section 12](#12-decisions) applies.

## 1. Overview

A terminal in Studio shows by a soft color, and in words, whether something runs in it, waits for the user or has finished. It works on the principle of a traffic light.

## 2. Problem Statement

The user starts something long in a terminal, for example a `git push` with a pre-push check, and minimizes it. To learn whether it still runs, waits or has finished, they must read its text. The state Studio shows today does not help: "Running" with a green dot only means that the terminal is alive, also at an empty prompt.

## 3. Goals

- See the state at a glance, also of a minimized terminal.
- Never annoy: soft colors, gentle movement, no color for trifles.
- Never show a guess.

## 4. Scope & Out of Scope

**In scope**

- Terminals the user opens and terminals started by a command; open and minimized; light and dark theme.
- The state's color, its words and its availability to assistive technology.
- Removing the state dot from the terminal's header and its minimized form **(D-6)**.
- Room between the keys of a minimized terminal and its screen **(D-11)**.
- The change of the rule in Fundamental that conflicts with this ([section 11](#11-dependencies)).

**Out of scope**

- Today's focus ring, which stays as it is **(D-10)**.
- Context usage (Story 002), which stays separate.
- Notifications, sounds, a list of terminals by state, history, settings for the colors.
- Finding out why a command failed, or that an ordinary command waits for input (a password, a yes/no question).
- Making an agent report that does not do so itself.
- The dots in the lists of conversations and sessions **(D-8)**.

## 5. User Stories

- **US-1.** As a user with a long command in a minimized terminal, I want to see from the corner of my eye whether it still runs or has finished.
- **US-2.** As a user with an agent at work, I want to notice at once that it waits for my answer.
- **US-3.** As a user who works in the terminal all day, I want short commands, editors and servers not to disturb me.
- **US-4.** As a user who does not distinguish these colors, or uses a screen reader, I want the same information in words.

## 6. Functional Requirements

### The states

- **FR-001.** A terminal shows exactly one of these states:

| State | Color | Word |
|---|---|---|
| None: nothing started, nothing known, or already seen | Today's look | No state word |
| Working | Soft yellow, gently pulsing | "Working" |
| Waiting | Soft red, still | "Your turn" |
| Finished | Soft green, still | "Done", or "Done, with error" when a failure is known |

- **FR-002.** If several things are true in one terminal, waiting wins over working, and working over finished.
- **FR-003.** Work that a program starts inside itself counts as working until all of it has ended: a hook of `git push`, or an agent's subagents and background commands after it has already answered, as far as the program reports them.

### Ordinary commands

- **FR-004.** A command in a shell becomes *working* once it has run for 3 seconds **(D-2)**. A command that ends earlier shows no color at all, neither red nor green.
- **FR-005.** When a command that was shown as *working* ends and the shell is free again, the terminal is *finished*.
- **FR-006.** A program that takes the keyboard for itself (an editor, `ssh`, an agent that does not report) shows no state **(D-3)**. Studio decides this by what the system says, never by a program's name. When such a program ends, the terminal does not turn green.
- **FR-007.** A command that the user suspended is not finished. The terminal shows no state.

### Programs that report their state

- **FR-008.** If a program reports its state through the terminal protocol OSC 7501, Studio follows the report, and it takes precedence over FR-004 to FR-006. It applies at once, without the 3 seconds: working; blocked is *waiting*; done is *finished*; error is *finished with an error*; idle is no state.
- **FR-009.** A report counts in any terminal, whichever program sends it. Studio contains no program or agent name for this feature. An agent that does not report (today, as far as known, Codex) shows no state while it runs.
- **FR-010.** A reported *working* or *waiting* never outlives the program that reported it.

### Pulsing

- **FR-011.** *Working* pulses gently. After about 2 minutes the pulsing stops and a still, soft yellow remains until the state changes **(D-3)**. New work pulses again.
- **FR-012.** With reduced motion nothing pulses; the color and the word are the same.

### When green ends

- **FR-013.** *Finished* ends when the terminal receives the focus: the user presses it, unwraps it or moves the keyboard focus into it **(D-1)**.
- **FR-014.** If the terminal already has the focus when its work finishes, green stays for a few seconds and then ends by itself. The seconds count only while the browser window is visible and active. A browser window that becomes active again and returns the focus to the terminal by itself is this case, not FR-013 **(D-5)**.
- **FR-015.** *Finished* also ends when something new is shown as working or waiting in that terminal. *Waiting* does not end by focus; it ends only when the program goes on or ends.

### Words

- **FR-016.** The state's word says the same as the color, in the open and the minimized terminal, and is visible at every size a terminal can have. In a minimized terminal of a command the word stands where the terminal's name stands, for as long as there is a word **(D-10)**. The state dot is removed **(D-6)**.
- **FR-017.** The other states keep their words, without a dot: "Reconnecting…", "Ending…", "Exited · 0" and the like. A terminal whose process ended while its work was shown says how it ended and is green until seen (FR-013, FR-014).
- **FR-018.** Assistive technology finds the state with the terminal's name. A change to waiting or finished is announced politely, once. Working is not announced.

### Failure

- **FR-019.** Green means finished, never successful **(D-4)**. A failure is said in words, and only where Studio knows it: the program reported an error, or the terminal's own process ended with a status other than 0 or by a signal ("Exited · 1").

### The minimized header

- **FR-022.** The keys of a minimized terminal lie over neither its screen nor the state's color, and stand clear of both, with a state and without one. The minimized terminal keeps its size and shows its last three rows **(D-11)**.

### Truth

- **FR-020.** If Studio cannot determine the state, or no longer can, the terminal shows no state. While the connection to Studio is lost, no activity color is shown.
- **FR-021.** Every open page of the instance shows the same state, also after a reload. Seeing a finished terminal in one page ends green in all.

## 7. Business Rules

- **BR-1.** A missing color is acceptable; a wrong one is not.
- **BR-2.** The state is information. It answers nothing, approves nothing and is used for no workflow decision and no other function of Studio.
- **BR-3.** A state is never derived from a program's text, from its silence or from how long it runs. The 3 seconds and the 2 minutes only decide how a known state is drawn.

## 8. Non-Functional Requirements

- **NFR-1 Timeliness.** A state that a program reports is shown within 1 second. A change that Studio learns from the system is shown within 2 seconds, after the 3 seconds of FR-004.
- **NFR-2 Performance.** With the maximum of 16 terminals the existing terminal limits still hold (echo p95 of 50 ms under load). Nothing is asked of the system while no terminal runs. Pulsing re-renders no terminal's screen and rests in a hidden page.
- **NFR-3 Security.** A report is untrusted input: it can change only the state of its own terminal, and a malformed, oversized or excessive one changes nothing. No text from a report is ever shown. The only thing Studio sends to a program for this feature is the protocol's fixed answer to the question whether it is supported.
- **NFR-4 Privacy.** Studio does not read a command's name, arguments, environment or files for this. The state is held in memory only: no file, browser storage or log.
- **NFR-5 User configuration.** No shell hook is added, and no setting of the shell or of an agent is changed.
- **NFR-6 Appearance.** The state never changes the size of a terminal or its screen, and never makes its text harder to read: existing contrast limits hold in both themes (words at least 4.5 to 1).
- **NFR-7 Shared presentation.** A consumer of the presentation package that supplies no activity sees no color and needs no change of its own.
- **NFR-8 Platforms.** The same rules hold on macOS and on Linux (Beta). What was not checked with a real program or platform is stated as such.
- **NFR-9 Product obligations.** **PM-1** applies ([affected pages](./01a-evidence.md#5-public-documentation-pm-1)). **PM-3** applies: an entry in the changelog. **PM-2** requires nothing here.

## 9. Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| **AC-001** | A terminal in which nothing was started has today's look without the dot, and no state word. This holds in both themes, open and minimized | FR-001, FR-016 |
| **AC-002** | A `git push` with a pre-push hook of at least 6 seconds: *working* from the 3rd second until the whole command has ended, hook included, then *finished*, without *finished* in between | FR-003, FR-004, FR-005, NFR-1 |
| **AC-003** | A command that ends within 2 seconds never changes the look | FR-004 |
| **AC-004** | An editor, a pager and an interactive prompt, left open for a minute, show no state, and none after they are closed | FR-006 |
| **AC-005** | A command suspended with Ctrl+Z after 5 seconds shows no state and is not green; brought back to the foreground, it is *working* again and green after its end | FR-007 |
| **AC-006** | A test program that reports working, blocked, done, error and idle gives exactly the states of FR-008, in a terminal the user opened and in one started by a command, each within 1 second | FR-008, FR-009, NFR-1 |
| **AC-007** | The real Claude Code: *working* during a turn; still *working* while a background command or a subagent runs after the answer; *waiting* while it asks for permission; *finished* at the end | FR-003, FR-008 |
| **AC-008** | One part of a program waits while another works: *waiting*. After the answer: *working* | FR-002 |
| **AC-009** | A program that reported working or waiting and is then killed leaves neither state behind | FR-010 |
| **AC-010** | *Working* pulses, is still after about 2 minutes, and pulses again for new work | FR-011 |
| **AC-011** | With reduced motion nothing moves, and color and word are the same | FR-012 |
| **AC-012** | A minimized green terminal stays green for 10 minutes without a press, and returns to the normal look when it is unwrapped. An open green terminal without focus does so when it is pressed or reached by keyboard | FR-013 |
| **AC-013** | Work finishes in the focused terminal while another application is in front: green is still there on return, and ends a few seconds later. In an active browser window it ends a few seconds after the finish | FR-014 |
| **AC-014** | A green terminal in which new work is shown goes to *working*. Focusing a *waiting* terminal leaves it red | FR-015 |
| **AC-015** | The word is visible in every state at the smallest and the default size and in the minimized form, and no state dot is left. The other states of FR-017 are said in words | FR-016, FR-017 |
| **AC-016** | The state is part of what assistive technology reads for the terminal; waiting and finished are announced once each, working never | FR-018 |
| **AC-017** | A reported error reads "Done, with error". A command that fails in a shell reads "Done". A command-started terminal whose program ends with status 1 while its work is shown reads "Exited · 1" and is green until seen | FR-017, FR-019 |
| **AC-018** | When the system's answer fails or is not available, no state is shown and the terminal works as before. A lost connection shows no activity color | FR-020, BR-1 |
| **AC-019** | Two pages show the same state, a reload restores it, and focusing the terminal in one page ends green in both | FR-021 |
| **AC-020** | A program that only prints words such as "Waiting for permission" or "Done", or is silent for a minute, changes no state | BR-3 |
| **AC-021** | Malformed, oversized and flooding reports change nothing and disturb no terminal; a report's own text appears nowhere in the page | NFR-3 |
| **AC-022** | A program receives nothing from Studio for this feature except the fixed answer to its query. No file, storage or log holds a state, and no shell or agent setting has changed. A guard fails if the feature's code names a program | FR-009, NFR-3, NFR-4, NFR-5 |
| **AC-023** | With 16 terminals the echo limit holds; with no running terminal nothing is asked of the system; pulsing re-renders no terminal's screen | NFR-2 |
| **AC-024** | The terminal's columns and rows are the same in every state, and the contrast limits hold in both themes | NFR-6 |
| **AC-025** | A consumer of the presentation package that supplies no activity compiles unchanged and shows no color | NFR-7 |
| **AC-026** | Fundamental states the rule as approved in section 11. Studio's statement about terminals has the added sentence of D-7, word for word the same everywhere it stands. The affected public pages and the changelog are updated, name what was not verified, and the Documentation validator passes | NFR-8, NFR-9 |
| **AC-027** | In a minimized terminal, in every state and with none, the keys and their lower edges touch neither the screen nor its color, the screen shows its last three rows, and the terminal has today's size | FR-022 |

BR-2 is covered by AC-022: nothing but the display uses the state.

## 10. Edge Cases

| Case | Behavior |
|---|---|
| A command in a shell asks for a password or a yes/no answer | *Working*. Studio cannot know that it waits. Documented |
| `npm run dev` and similar servers | *Working*: yellow, still after about 2 minutes, until they are ended |
| A build tool that takes the keyboard for itself | No state, although it runs. Documented |
| A running command opens an editor and later goes on | No state while the editor is open, then *working* again after 3 seconds |
| The user ends a command with Ctrl+C | *Finished*, like any other end. A program that reports idle on an interruption shows no state |
| The shell starts a job in the background (`command &`) | No state: the shell is free |
| A program inside `ssh` or `tmux` reports its state | Followed if the report reaches the terminal; otherwise no state. Not verified |
| No page is open when a program asks whether reports are supported | If it gets no answer it does not report, and the rules for programs that do not report apply. Plan examines whether Studio can answer without a page |
| A file is printed that contains a report | It can show a wrong state in that one terminal until something else happens there. It can do nothing more (NFR-3) |

## 11. Dependencies

- **Story 002** changes the same header and is suspended after its Slice 3. No dependency, but the two are not implemented at the same time.
- **Story 001** owns the presentation package that draws the terminal. Its open slices are not needed.
- **OSC 7501**, revision 0.4, and Claude Code's support for it. If the support changes, Claude shows no state; nothing else breaks.
- No open Issue or Release Blocker blocks this Story, and no Known Behavior decision changes. `Q-009` (what a reattached screen restores) does not cover this state: FR-021 holds independently of it.

### Fundamental: approved exact wording

Approved on 2026-12-25 and applied at Reconcile. Plan may correct a technical detail; a change of meaning returns to the Product Owner.

**W-1. New paragraph in `product/studio.md`, section Terminals:**

> **Terminal activity (Story `v3.1.1/003`).** Studio shows for each terminal whether something is working in it, waits for the user or has finished. For this display alone, and only while a terminal's process runs, it uses two sources. (1) **What the system says about the terminal:** whether the shell or a command is in the foreground, whether that command takes the keyboard for itself, and whether it was suspended. Studio asks for this repeatedly; it does not read the command's name, arguments, environment or files. (2) **A program's own report of its state** in the terminal protocol OSC 7501; when a program asks whether Studio supports it, Studio answers. From the output Studio takes only these reports, and from a report only the state, never its text. Studio adds no shell hook, changes no setting of a shell or agent, keeps no list of programs and derives no state from a program's text, silence or running time. What it cannot know, it does not show. The state is information only: it answers and approves nothing, is used for no other function, and is held in memory only.

**W-2. `product/studio.md`, "What a terminal is":**

- Now: "no summary or "waiting" indicator derived from output"
- New: "no summary, and no state guessed from output"
- Now: "Studio keeps no list of programs and does not examine what they print (see agent-integrations.md); the one reading of a terminal's screen draws a wrapped cloud's compact preview and nothing else."
- New: "Studio keeps no list of programs and does not examine what they print (see agent-integrations.md), with one exception, a program's own report of its state (Terminal activity); the one reading of a terminal's screen draws a wrapped cloud's compact preview and nothing else."

**W-3. `product/studio.md`, Image attachments (the conflict the Product Owner named):**

- Now: "Studio detects no agent in a shell: it polls no process, adds no shell hook and reads no output."
- New: "Studio detects no agent in a shell and adds no shell hook, and for a drop it asks nothing about the running program and reads no output: Terminal activity serves its own display only."

**W-4. `product/studio.md`, limitation (1) of Image attachments:**

- Now: "Studio, which never reads the output and has no agent state, cannot tell and says nothing"
- New: "Studio, which does not use Terminal activity for a drop, says nothing"

**W-5. `product/agent-integrations.md`, terminals the user opens:**

- Now: "no summary or "waiting" indication derived from output"
- New: "no summary, no state guessed from output (a program's own report of its state is shown, see Terminal activity)"

The descriptions of the header (the word "Running", the dot) in `product/studio.md` and `product/visual-world.md` follow what is built.

### Settled in Sandbox

Element, shades, pulse, times, words, mapping and the minimized header were settled on 2026-12-25 ([Sandbox notes](./02b-sandbox-notes.md#approved-appearance); D-9 to D-11).

## 12. Decisions

Decided by the Product Owner on 2026-12-25:

| ID | Question | Decision |
|---|---|---|
| **D-1** | When does green end? | When the terminal receives the focus, or something new starts |
| **D-2** | Very short commands | No color under 3 seconds |
| **D-3** | Programs that stay open | A program that takes the keyboard for itself has the normal look. Everything else is red, and the pulsing stops after about 2 minutes |
| **D-4** | Failure | Green means finished. A known failure is said in words |
| **D-5** | The terminal already has the focus | Green for a few seconds |
| **D-6** | Today's green dot and "Running" | The dot goes. The words say the same as the color |
| **D-7** (was OQ-1) | Does "monitor" stay in Studio's statement about terminals ("Studio does not sandbox, restrict, monitor or approve what runs in a terminal")? | Yes. The sentence stays, and after it comes: "It shows only whether something is running, waiting for you or finished." The same words go everywhere the statement stands: `rdd studio --help`, the package, the public Documentation and Fundamental |
| **D-8** (was OQ-2) | The green dots for "running" in the lists of conversations and sessions | Not in this Story. They show whether a session is open, not whether it works. Looked at again after Sandbox |
| **D-9** | Which color means what (Sandbox) | Yellow is working, red is waiting for you, green is finished. This replaces the color names in D-3 |
| **D-10** | The look (Sandbox) | A softer ring round the screen; the words "Working", "Your turn", "Done", "Done, with error"; today's focus ring stays; in a minimized terminal of a command the word stands where the terminal's name stands |
| **D-11** | The keys of a minimized terminal (side fix, asked in Sandbox) | They stand clear of the screen; the minimized terminal keeps its size |

No question is open.

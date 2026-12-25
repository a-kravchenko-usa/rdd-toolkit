# Evidence for the specification

Facts for Plan, not design decisions.

## 1. Supplied by the Product Owner (checked on their Mac, 2026-12-25)

- **Ordinary terminal.** The system tells whether the shell or a command is in the foreground. During a `git push` with a 6-second pre-push hook it said "running" until the whole command ended, then "free". One query took about 5 ms. It does not tell success from failure, nor whether a command waits for input such as a password.
- **Claude Code 2.1.358** reports its state through the terminal protocol OSC 7501 if the terminal answers its query `OSC 7501 ; ?`. Seen with a local fake model: idle; working; still working while a background command or subagent runs after the answer; blocked with the reason when it asks for permission; done.
- **Codex** was not tested; no support for the protocol was found in it.

## 2. Probe during Specify (2026-12-25, macOS, `zsh -f` in a throwaway pseudo-terminal)

Read from outside the terminal, without reading its output:

| Situation | Foreground | Takes the keyboard for itself (non-canonical mode) |
|---|---|---|
| Empty shell prompt | shell | yes (the shell's own line editor) |
| `sleep`, a script with a child, a Node.js process that stays open | command | no |
| `vim`, `less`, Python prompt | command | yes |
| A script reading a password (echo off) | command | no |
| `sleep` suspended with Ctrl+Z | shell | yes |

- An interactive program can be told from a batch command by a fact, without its name. A server cannot be told from a long build.
- After Ctrl+Z the shell is in the foreground although the work is not finished: "the shell is free" alone does not prove "finished".
- Not tried: `ssh`, `tmux`, real agents, a real development server, a build tool that itself takes the keyboard, Linux.

## 3. The protocol

[Program Status Protocol, OSC 7501](https://www.superlogical.com/rex/docs/build/program-status), revision 0.4 of 2026-10-10, read on 2026-12-25:

- States: `idle`, `working`, `done`, `blocked` (kinds `permission`, `question`, `auth`), `error`; `clear` removes a record. An interrupted program should report `idle`.
- One terminal can hold several records in a tree (for example subagents).
- When the program exits or a new shell prompt begins, `working` and `blocked` records must be dropped; `done` and `error` stay. There is no heartbeat and no timeout.
- Reports are untrusted input. The only answer the terminal sends is the fixed reply to the support query.
- `tmux` and `ssh` are not mentioned. The page makes no statement of stability beyond saying that the lists of states and kinds are fixed.

## 4. What Studio shows today

- `apps/studio/src/page/terminal/TerminalCloud.tsx`: every terminal whose process lives has the word "Running" and a dot, also at an empty prompt. The dot is green (`#3f9d63`, `packages/presentation/src/windows/windows.css`), amber while ending or reconnecting, grey when ended.
- In the narrowest header the word disappears and only the dot stays.
- The letter's and the Session Management window's lists use dots of their own: green while running, amber when ended forcibly.

## 5. Public Documentation (PM-1)

`tools/presentation impact` reported 19 pages with changed sources on 2026-12-25, before this Story changed anything (earlier fixes of v3.1.1). By content, this Story affects:

- `studio/terminals`: the header's "Running"; "Studio does not read what a terminal prints, except…"; the screenshot `VA-18`.
- `studio/terminals` and `studio`: the quoted statement about terminals, which gains a sentence (D-7).
- `reference/agent-integrations` and `guides/ai-agents`: which agents report their state. To be assessed in Plan.

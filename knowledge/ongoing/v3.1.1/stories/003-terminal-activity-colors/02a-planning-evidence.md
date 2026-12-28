# Planning evidence

All probes ran on 2026-12-25 on the Product Owner's Mac (macOS, Apple silicon, 10 cores), at commit `aac80c6` with only this Story's documents uncommitted. Nothing was pushed to `origin`.

## 1. The main case: `git push` with this repository's real pre-push check

**Result: the color is not lost. No tool in the check takes the keyboard for itself.**

A pseudo-terminal ran `zsh -f`, and in it `git push <throwaway bare repository on this Mac> HEAD:refs/heads/probe`. The installed hook ran `npm run prepush`. From outside, the terminal's foreground and keyboard mode were read about every 20 ms, and once a second through `/bin/ps` and `/bin/stty`, as Studio would.

| Run | Work done | Command in the foreground | Took the keyboard at any sample |
|---|---|---|---|
| 1 | Typecheck and lint came from Turbo's cache (40 of 40); the fast tests ran (140 files passed, 3 skipped) | 1.53 s to 15.52 s, without a gap | No |
| 2, cache off (`TURBO_FORCE=true`) | Everything ran (0 of 40 cached); the same fast tests | 1.54 s to 27.32 s, without a gap | No |

Both pushes passed. The bare repository was removed afterwards.

A change between two samples (under about 20 ms) would not have been seen. It would not matter: Studio looks once a second.

## 2. Shell situations

Same method, 20 ms sampling. "RAW" means that the keyboard is taken (non-canonical mode), "line" that it is not.

| Typed | Seen |
|---|---|
| Prompt of `zsh` and `bash` 3.2 | shell, RAW |
| Prompt of `dash` | shell, line (it has no line editor) |
| `sleep 4 && sleep 4; sleep 3`, `for … sleep 1` (zsh); `sleep 4 && sleep 3` (bash) | command, line, from start to end; no return to the prompt was seen in between |
| A loop of the shell's own commands (zsh), `read -s` (bash) | **shell, line**: the shell is in the foreground but not at its prompt |
| `less`; `sleep 4 \| cat \| less` | command, RAW |
| `sleep 14`, Ctrl+Z, `fg` | command, line; then shell, RAW with a **stopped** process in the listing; then command, line |
| `sleep 6 &` | shell, RAW throughout |
| `zsh` inside `zsh`, then `sleep 4` | command, RAW; command, line; command, RAW |

Consequence: "the shell is free" is *shell in the foreground **and** its line editor is on*, not the foreground alone.

## 3. Cost of asking

| Query | Median | Longest |
|---|---|---|
| `/bin/ps -t <tty> -o pid=,pgid=,tpgid=,stat=` | 5 to 8 ms | 16 ms |
| `/bin/stty -f <device> -a` | 4 to 6 ms | 13 ms |

`ps -t` takes several terminals in one call on macOS (tried with two). Linux was not tried.

## 4. The emulator's parser (`@xterm/headless` 6.0.0, as installed)

- `parser.registerOscHandler(7501, …)` receives a report whole, also when it arrives in pieces, ended by BEL or ST. A cancelled sequence is not delivered.
- `parser.registerEscHandler({ final: "c" })` sees a full reset and lets the emulator carry it out.
- 100,000 reports in one write took 18 ms. A sequence of 11 MB is not delivered and took 246 ms.
- Control characters inside a sequence are dropped by the parser before delivery.

## 5. The protocol

Read again on 2026-12-25, revision 0.4. Beyond [01a-evidence.md](./01a-evidence.md#3-the-protocol):

- A report replaces its record completely; no `id` means the root record. `clear` removes a record and everything beneath it. A full reset removes all.
- Limits: 4,096 bytes a sequence, 16 bytes a key, `msg` 2,732 and `title` 256 encoded, `app` 32, `id` 128 with 8 levels; at least 64 and up to 256 records, the least recently updated is dropped.
- A malformed pair is skipped; a report over a limit, with base64 that does not decode or with control characters in the text is discarded whole; an unknown state is ignored.
- Fixed answer: `OSC 7501 ; ? : states=idle,working,done,blocked,error : kinds=permission,question,auth ST`.
- A program may send a device-attributes query (`CSI c`) right after its question. If that answer comes first, it takes the protocol as unsupported.

## 6. Documentation impact at the start of Plan

`tools/presentation impact` reported 19 pages with changed sources, all from earlier work of v3.1.1.

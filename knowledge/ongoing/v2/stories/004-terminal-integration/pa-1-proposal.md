# 004-terminal-integration — Gate PA-1: the contract and statement changes proposed for approval

**Status: presented to the Product Owner; nothing below is applied.** Slices 1 to 7 are implemented and verified (see [03-implementation-log.md](./03-implementation-log.md)); the Product Owner directed that slice 8's contract changes wait for this gate. The distribution suite (`tools/distribution`) is **blocked** until it is applied, as in Story v2/003 (its global setup stages the real candidate and its closure check refuses the new Studio modules and the xterm packages, which are not yet in the contract).

What was already applied in slice 1 and is part of this review, because the existing checks cannot pass without it: node-pty's descriptor entry, its nine inventory entries, the three policy exceptions (`no-native-modules` and `no-platform-specific-artifacts` for exactly `lib/node-pty/prebuilds/darwin-arm64/pty.node` and `…/spawn-helper`; `node-pty@1.1.0` in `vendored-third-party-code`), the vendored-subset closure check, the executable-mode rule for the helper, and node-pty's three license notices in `THIRD-PARTY-NOTICES.md`.

## 1. The inventory change

**Fourteen first-party modules** (all runtime modules, each with code, none type-only), derived from what slices 2 to 7 produced:

| Package path | Role |
|---|---|
| `lib/studio/dist/server/terminal/attachment.js` | one page attached to one session: screen, frames, acknowledgments, lagging |
| `…/boundary.js` | safe-boundary scanner |
| `…/capability.js` | the capability and the launch-bound claim ticket |
| `…/connection.js` | what one channel connection may do with terminals |
| `…/facility.js` | whether terminals can be provided (reason classes) |
| `…/index.js` | `createTerminals` and its test seams |
| `…/limits.js` | the bounds |
| `…/processes.js` | the only module that runs `/bin/ps` and signals processes |
| `…/protocol.js` | message validation and rate buckets |
| `…/pty.js` | the only importer of node-pty |
| `…/registry.js` | the instance's sessions |
| `…/session.js` | one terminal session |
| `…/shell.js` | shell, environment and locale |
| `lib/studio/dist/shared/terminal-notice.js` | the one source of the disclosure (page, `--help`, statement) |

**Vendored files for the xterm packages used by the server** (byte for byte from the locked installation, each `governedBy` its source): `lib/xterm-headless/package.json` and `lib/xterm-headless/lib-headless/xterm-headless.js`; `lib/xterm-addon-serialize/package.json` and `lib/xterm-addon-serialize/lib/addon-serialize.js`; `lib/xterm-addon-unicode11/package.json` and `lib/xterm-addon-unicode11/lib/addon-unicode11.js` (plus `LICENSE` where the package has one: see finding F-1). The descriptor's `vendored` entries name the specifiers `@xterm/headless`, `@xterm/addon-serialize` and `@xterm/addon-unicode11`.

**Bundled into the page** (`lib/studio/dist/page/assets/studio.js`; the static rules into `studio.css`): `@xterm/xterm` 6.0.0, `@xterm/addon-fit` 0.11.0, `@xterm/addon-web-links` 0.12.0 and `@xterm/addon-unicode11` 0.9.0.

**Policy tokens** (the allow-list change you confirmed): `@xterm/headless@6.0.0`, `@xterm/addon-serialize@0.14.0`, `@xterm/addon-unicode11@0.9.0`, `@xterm/xterm@6.0.0`, `@xterm/addon-fit@0.11.0`, `@xterm/addon-web-links@0.12.0`. All MIT; no component beyond the approved stack.

The package still declares no dependency and no install-time script, and gains no `os` or `cpu` restriction.

## 2. Findings that need your decision (none changes a product decision already approved)

- **F-1: two packages publish no license file.** `@xterm/headless` and `@xterm/addon-serialize` contain no `LICENSE`; the notices check requires each declared component's `node_modules/<name>/LICENSE`. Their `package.json` says MIT, and `@xterm/xterm`, `@xterm/addon-unicode11`, `@xterm/addon-fit` and `@xterm/addon-web-links` do ship the license file of the same project (the xterm.js repository). **Proposal:** the notices cite the xterm.js project's license text (from `@xterm/xterm`'s own `LICENSE`) for the two packages that ship none, and the check accepts a declared alternative source for the license text of a component. Without a decision the contract cannot be completed.
- **F-2: the page-origin check flags a word, not a call.** `checkPageOrigins` rejects the bare word `importScripts`; xterm.js only reads `typeof self.importScripts` to detect a worker. **Proposal:** the check matches a call (`importScripts(`), as the guards of this Story do.
- **F-3: `/bin/ps` cannot run inside the loopback-only network block.** `/bin/ps` is a setuid program and macOS refuses to run one inside any `sandbox-exec` profile. The terminal scenarios therefore ran outside the block, and the installed terminal checks of `verify-studio` (slice 8) cannot run inside it either. **Proposal:** `verify-studio` runs its terminal checks in a second pass without the block, beside the existing blocked pass; the absence of non-loopback connections stays proven by the blocked pass and by the guards that forbid every network API in `terminal/`. The statement says so.
- **F-4: the help text.** `rdd studio --help` gains the notice and a short paragraph on terminals (slice 7, already applied to the CLI). Its sentence "Studio starts no program except your system's browser opener … changes nothing in the project except that file" became untrue once terminals exist, so it now reads "Apart from the terminals you open, Studio starts no program except your system's browser opener; it makes no connection to any address other than loopback, and itself changes nothing in the project except that file." Options and exit codes are unchanged. Specification AC-026 said "only the notice added"; this is the one truthful rewording that the notice needs.
- **F-5: the notices' introduction** says "`ws` is included as files, and the others are bundled". It will be reworded to name the vendored files (`ws`, node-pty, the three xterm server packages) and the bundled ones, and gains the `node-addon-api` notice (MIT, headers compiled into node-pty's binary).
- **F-6: node-pty's helper in a development checkout.** The published package leaves `spawn-helper` non-executable and the repository's `npm install` runs no install script, so terminals started from a **repository checkout** (not from the package) fail until the helper is made executable; the tests do it in their harness. The shipped package carries it at 0755 (proven from an installation). **Proposal:** no product change; the development guide gains one line. Say if you would rather have a repository step.

## 3. The candidate statement: the proposed `studio-terminal` disclosure

The disclosure is one of the statement's required disclosures. Its text, for approval, is the PD-13 notice **word for word**, followed by:

> **What is guaranteed (and tested).** A web page of another origin, another Studio instance and another host cannot list, open, read or type into a terminal. A local program that merely received a request from your browser, and so can obtain the session cookie, still cannot: the terminal capability is never a cookie and never sent to another address. What a program prints cannot run script in the page, navigate it, open a window or read or write the clipboard. Every terminal is ended when Studio ends (on Ctrl-C, SIGTERM, SIGHUP, a second signal or a failure); after a confirmed end no process the platform lists on the terminal remains. **What is not guaranteed.** Processes of the same user, privileged processes, and a compromised browser, extension or operating system (which can read the page's state, the capability and the terminal's content); anyone who can see the screen while a secret is on it; a user who pastes the launch address somewhere untrusted; what a program you run does. Studio does not mask, filter or sandbox secrets or commands, and is not a sandbox. Programs that detach themselves from a terminal, or that a command starts outside it, are outside the cleanup; a program still running after its shell exited by itself is no longer listed by the terminal and survives (observed on this machine). Listing a terminal's processes and then signalling them is not atomic. After a restore on reload, the screen is restored within the contract of the emulator's serializer: the scroll region, the mouse encoding, cursor visibility and style, character sets, tab stops, the saved cursor, combining characters, underline style and color, hyperlinks and the window title are **not** restored (Issue `Q-009`; requirement FR-012 is met only in part). On macOS, privacy permissions for a command are those of the application that started `rdd studio`.
>
> **What was verified.** Terminals work on macOS on Apple silicon (arm64) with Node.js 24.22.2, from the installed package, offline, with no build step. Other platforms report terminals as unavailable. Node.js 20 and 22 and Linux were **not re-run**. **No browser was used to verify the page**; real-browser behavior (rendering under the unchanged content security policy, input, zoom, VoiceOver, appearance) is an outstanding obligation recorded on `RB-002` and `Q-007`. Memory figures in the documentation are estimates (one session at the largest size measured about 9 MiB); they are not guarantees.

## 4. Applying it (slice 8), and what follows

If you approve: sub-slice 8.2 applies the inventory entries, the descriptor entries (vendored and bundled), the policy tokens, the notices and the disclosure (`required-disclosures.json`, `PLATFORMS.md`); 8.3 extends `verify-studio` with the terminal checks (two passes, F-3); 8.4 documents it in `tests/README.md` and adds `terminal-statement.test.ts`; then slice 9 builds the development candidate and its evidence (a development candidate that settles neither `RB-001` nor `RB-002`).

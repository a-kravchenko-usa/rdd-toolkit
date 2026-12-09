# 004-terminal-integration — Technical Plan

**Revision 2, 2026-12-08. Approved by the Product Owner on 2026-12-08; Plan is `Completed`, Sandbox is `Skipped`.** Input: `01-spec.md` revision 2, approved 2026-12-08: 27 FR, 34 AC, 10 BR, 10 NFR and 15 EC, with decisions D-1 to D-11.

**Revision history.**

- **Revision 1 (2026-12-08)** proposed decisions PD-1 to PD-14 and scenarios SC-001 to SC-006.
- **Product Owner decision on revision 1 (2026-12-08).** PD-1 to PD-14 approved, subject to these revisions and clarifications:
  - **PC-1 (PD-2).** The macOS arm64 native PTY distribution is approved. The early installed-package feasibility gate is preserved.
  - **PC-2 (PD-3).** The CSP-preserving transform is approved. No excessive investigation of browser-specific CSS behavior. If the transform proves unsuitable, the `style-src`-only fallback is proposed for explicit Product Owner approval. `script-src` is never weakened.
  - **PC-3 (PD-4).** Capability issuance must be revised: evaluate binding capability delivery to the trusted launch exchange instead of letting the first channel connection that presents the session cookie claim it. The first-connection acquisition race is **not accepted** without further Product Owner approval.
  - **PC-4 (PD-6).** Correct or qualify the worst-case memory estimate, and establish practical resource bounds without an extensive measurement campaign.
  - **PC-5 (PD-5, PD-8).** The screen-restoration and process-cleanup guarantees must not exceed what the implementation and the evidence establish.
  - **PC-6 (Sandbox).** Sandbox is **skipped**. The outstanding real-browser compatibility verification is preserved as an obligation for pre-release stabilization.
  - **Verification strategy.** Applied in §7.0.
- **Revision 2** applies them:
  - PD-4 is redesigned (launch-bound claim ticket).
  - PD-5 now states an explicit restoration contract with its known limits.
  - PD-6's bounds and memory figures are corrected and qualified.
  - PD-8's guarantees are restated with their limits.
  - PD-10 adds the `claim` message.
  - §7 adds the strategy and updates SC-004, SC-006 and the map.
  - §8 keeps the installed-package gate.
  - §9 records the Sandbox skip.

  Decision and scenario identifiers are unchanged. **Approval of revision 1 does not cover the revised content:** PD-4, PD-5, PD-6 and PD-8 as revised are submitted again (§10).
- **Product Owner approval of revision 2 (2026-12-08).** Revision 2 is approved, including the revised PD-4, PD-5, PD-6 and PD-8 and every previously approved decision:
  - **PD-4:** the one-time, launch-bound claim ticket (design A) is accepted, **including its disclosed transient address exposure**.
  - **PD-5:** the documented restoration limits are accepted. **Story v2/004 neither extends nor reimplements xterm.js serialization** to reach full emulator fidelity. The remaining FR-012 gap is recorded as Issue **`Q-009`**, deferred out of this Story by the Product Owner.
  - **PD-6:** the revised resource bounds are accepted.
  - **PD-8:** the documented cleanup limits are accepted. **No further experiments on process-identifier reuse and no stress campaigns;** the safeguards against signalling unrelated processes are preserved: only processes listed on the session's own terminal are signalled, signals follow the listing immediately, and nothing is swept after an abnormal ending.
  - **§7.0:** the proportional strategy is preserved.
  - **RB-001 and RB-002** stay open, and **Sandbox** stays skipped.
  - **Next step:** `/rdd-tasks` when the Product Owner invokes it. Nothing was started in Tasks or Implement, and nothing was committed, pushed or published.

**Decisions reserved to the Product Owner.**

- **PD-2:** the native PTY distribution (D-10). **Approved.**
- **PD-3:** the content security policy (D-10). **Approved, with its fallback procedure.**
- **PD-4:** the terminal capability's issuance, storage, transport and reconnect behavior (D-7). **Approved (revision 2, design A).**

**Nothing was changed outside this Story folder during planning.** No application source, configuration, contract, registry, test or Fundamental knowledge was touched, and nothing was committed, pushed or published. Only this plan and the Story hub were written.

Research that only reads ran outside the repository: npm registry metadata, package file listings and source text on unpkg, and one install with `--ignore-scripts` that ran no package code, used only to read file modes and code signatures. One executable experiment was **not** run: loading node-pty and spawning a shell in the scratchpad. The session's permission policy refused it. §2.3 records this, and Parent Slice 1 makes it the first gate of Implement.

**Context loaded.**
- **Story:** the hub, `01-spec.md` and `research-notes.md`.
- **Governing documents:** `AGENTS.md`, `DEVELOPMENT_METHODOLOGY.md` (§1 to §3), `TEST_METHODOLOGY.md` (whole) and `PRODUCT_METHODOLOGY.md`. The Product Methodology holds only its heading, so no obligation applies.
- **Version records:** the v2 hub, `ISSUES.md` and `RELEASE-BLOCKERS.md`. `Q-003` and `Q-006` do not apply, and no Known Behavior decision exists. `RB-001`, `RB-002`, `Q-007` and `Q-008` are related but not changed (§6.6).
- **Fundamental:** `README.md`, `product/studio.md`, `technical/studio.md`, `product/distribution.md`, `technical/distribution.md`, `technical/workspace-architecture.md`, `technical/build-and-tooling.md`, `testing/test-infrastructure.md`, `product/cli.md` (boundaries) and `product/agent-integrations.md` (prompts and permissions).
- **Code:**
  - Studio: `apps/studio/package.json`; `src/server/{run,channel,server,gate,session,registry,headers}.ts`; `src/page/{App.tsx,connection.ts,index.html,studio.css}`; the list of tests.
  - CLI: `apps/cli/src/commands/studio.ts` (the help description).
  - Distribution: `tools/distribution/contract/{policy,descriptor,required-disclosures}.json`.
- **Prior plan:** Story 002 plan §4.4.1, the R-12 input.
- **Recorded test evidence:** the `apps/studio` rows of `tests/status/TEST-STATUS.md`, all passed in the latest run, and `tests/status/FLAKY.md` (§7.2).

**No Show-Runner brief and no Show-Runner review apply:** `knowledge/fundamental/show-runners/` does not exist.

**Sequencing (D-9) is satisfied.** Stories v2/002 and v2/003 were both reconciled and closed on 2026-12-08, so their knowledge is now in Fundamental. Where the specification refers to "Story 002's mechanisms", this plan uses the reconciled `product/studio.md` and `technical/studio.md`.

---

## 1. Summary

### What a terminal tab is

A terminal tab is a **real pseudo-terminal** owned by the Studio instance:

- **The PTY.** The server spawns it with **node-pty 1.1.0**, Microsoft's official package. It runs the account's login shell in the project's canonical root.
- **The server-side emulator.** Each session feeds a **server-side headless xterm.js emulator** (`@xterm/headless` 6.0.0). That emulator holds the session's screen, so a page that reloads or reconnects gets a snapshot (`@xterm/addon-serialize`) and then the live stream. The snapshot restores the state listed in PD-5's restoration contract; other terminal state is a stated limit.
- **The page.** The page renders each session with **xterm.js 6.0.0**.
- **The transport.** Every terminal message travels over the existing authenticated channel `/api/channel`. The channel gains validated page-to-server messages, binary output frames and acknowledgment-based flow control. No HTTP route is added.

### Protection

The terminal is protected twice: by Story 002's unchanged gate, and by a **terminal capability**. The capability is 256 random bits and is delivered **only through the launch exchange**:

- The accepted `/launch` response redirects the browser to `/` with a **single-use claim ticket in the URL fragment**. Fragments are never sent in a request or a `Referer`.
- The page removes the ticket from its address at once and redeems it over the channel, together with the session created by that same launch.
- The capability is then held in the page origin's `localStorage` (scoped to the port) and presented as the first message of each later connection.

The capability is never a cookie and never in an address, so the browser never sends it to another loopback port. A holder of the session cookie alone can claim nothing. This closes R-12 without a first-connection race (PD-4).

### Ending a session

Ending a session works the way closing a terminal window does, then makes sure. The guarantee covers the processes that the platform reports on the session's terminal; its limits are stated in PD-8.

1. Hang up every process group on the session's terminal.
2. Wait a 1-second grace period.
3. Force-kill every survivor, identified by its controlling terminal.
4. Close the PTY.

Instance shutdown ends every session within an extended bound of 7 seconds (PD-8, PD-11).

### Delivery

- **Server code** is vendored into the one package: node-pty's darwin-arm64 subset, with `spawn-helper` packed at mode 0755 (PD-2).
- **Page code** is bundled into the page: xterm.js with a pinned, asserted build-time transform, so the page works under Story 002's **unchanged** content security policy (PD-3).
- **The disclosure** of normal local permissions appears in the page, in `rdd studio --help`, in the package statement and in the reconciled knowledge (PD-13).

### Verification

Verification is automated and deterministic. It follows the existing practice: no browser automation, no real agent and no stress campaign (D-11).

- Unit and guard tests cover the pure modules.
- Real-PTY integration tests use fixture programs.
- In-process server tests use raw WebSocket clients.
- Six process-level behavioral scenarios run against the built `rdd`.
- Component tests render the page with no DOM library.
- An installed-package run on macOS arm64 with Node.js 24.22.2 covers AC-027.

A by-hand check in Safari and Chrome is optional and runs only on the Product Owner's explicit request. It is never a condition of Story completion.

**Sandbox: skipped by the Product Owner (PC-6).** Real-browser compatibility (the xterm.js transform under the exact policy, R-1) stays an **outstanding obligation for pre-release stabilization**. It sits alongside the deferred browser checks of `RB-002` and `Q-007` and is recorded there at Reconcile (§7.6).

## 2. Planning evidence (2026-12-08)

### 2.1 Package facts (read-only)

| Package | Version | License | What matters |
|---|---|---|---|
| `node-pty` | 1.1.0 (modified 2026-12-01) | MIT (Microsoft) | Ships prebuilt `prebuilds/darwin-arm64/pty.node` (85,496 B) and `spawn-helper` (50,480 B), plus darwin-x64 and Windows prebuilds. Its `install` script is `node scripts/prebuild.js \|\| node-gyp rebuild`, and `prebuild.js` only checks that the prebuild directory exists, exiting 0 when it does. `postinstall` cleans `build/Release`. `lib/utils.js` `loadNativeModule` `require`s `../prebuilds/<platform>-<arch>/pty.node`, and `lib/unixTerminal.js` takes `spawn-helper` from the same directory. Its one dependency, `node-addon-api`, is a set of C++ headers used only to build, which makes the binary a Node-API addon. |
| `@lydell/node-pty` | 1.2.0-beta.18 | MIT | A fork with per-platform packages and no install script. **Beta line.** |
| `@xterm/xterm` | 6.0.0 | MIT | The page's emulator (`lib/xterm.mjs`, 344,970 B; `css/xterm.css`). |
| `@xterm/headless` | 6.0.0 | MIT | The same parser and buffer for Node, self-contained with no imports (147,278 B). |
| `@xterm/addon-serialize` | 0.14.0 | MIT | Serializes buffer, modes and the alternate screen (`excludeModes` and `excludeAltBuffer` options exist). |
| `@xterm/addon-unicode11` | 0.9.0 | MIT | Unicode 11 character widths, so wide characters and emoji line up on both sides. |
| `@xterm/addon-fit` | 0.11.0 | MIT | Fits the terminal to its container. |
| `@xterm/addon-web-links` | 0.12.0 | MIT | Lets plain URLs in output be activated, through Studio's own handler. |

### 2.2 node-pty's macOS binaries, read from an install with `--ignore-scripts`

| File | Mode as published | Format | Code signature |
|---|---|---|---|
| `pty.node` | `-rw-r--r--` | Mach-O 64-bit bundle arm64 | ad-hoc, linker-signed |
| `spawn-helper` | `-rw-r--r--` (**not executable**) | Mach-O 64-bit executable arm64 | ad-hoc, linker-signed |

What this establishes:

- **The helper's executable bit is missing from the published package.** This is the failure the research notes report from secondary sources (`posix_spawnp failed`). The Toolkit runs no install script, so its own packing must give `spawn-helper` mode 0755 (PD-2).
- **Signatures and quarantine are not obstacles.** Both binaries carry the ad-hoc signature that Apple Silicon requires. npm sets no quarantine attribute (only `com.apple.provenance` was present), so Gatekeeper does not apply.

### 2.3 Not established during planning (planned as Implement's first gate)

The executable experiment was refused by the session's permission policy and was not worked around. It would have loaded the prebuilt module under Node 24.22.2, started the account's login shell, resized it, listed the session's processes by controlling terminal with `/bin/ps -t`, and hung up and killed a process tree. **Parent Slice 1 (§8) runs it first, as a deterministic test in the repository.** If node-pty cannot load from the staged package, or cannot start and end a session as designed, Implement stops and the decision returns to the Product Owner before any other slice.

The headless-plus-serialize round trip was not executed either. It is covered by the AC-013 tests.

### 2.4 xterm.js 6.0.0 under Story 002's policy (static analysis of `lib/xterm.mjs`)

**Why a strict policy blocks xterm.js.** The policy is `style-src 'self'`, with no `'unsafe-inline'`. xterm.js 6.0.0 creates **three `<style>` elements** and sets their `textContent`:

- the scrollbar slider colors (in the Viewport, always created);
- the DOM renderer's dimension rule;
- the DOM renderer's theme rules (colors, font, the 256 color classes).

It also calls `setAttribute("style", …)` **once** (`_addStyle`). The DOM renderer uses that call for **24-bit colors and minimum-contrast colors** on individual cells.

Under the current policy, browsers block dynamically inserted inline `<style>` elements and `style` attributes. This **confirms the report in research notes §2**. An unmodified xterm.js would therefore:

- lose its theme;
- show no 24-bit color, which agents use heavily (an FR-006 failure);
- produce policy-violation reports (an AC-030 failure).

**The WebGL renderer does not solve it.** `@xterm/addon-webgl` creates no style element, but the Viewport's scrollbar `<style>` and the DOM renderer created at `open()` still produce violations, and the renderer needs a GPU context.

**What CSP leaves allowed, and where the evidence is incomplete.** CSSOM writes such as `element.style.cssText` are not governed by `style-src`. Constructed stylesheets (`new CSSStyleSheet()` with `replaceSync`, attached through `adoptedStyleSheets`, available since Safari 16.4) are widely reported as not governed by `style-src` either; Lit relies on this to avoid nonces. **The CSP specification is silent on constructed sheets**, so their exemption is **unverified for this project** (R-1; the Sandbox that would have checked it was skipped, and the check is kept for pre-release stabilization, §7.6).

### 2.5 Facts already established in the repository

Story 002 created the instance's owned-resources registry, its `onForcedEnding` listener and the channel's backlog handling. Story 003 created the per-client lagging and resynchronization pattern, which PD-6 reuses. No test drives a browser, and the page is tested with `renderToStaticMarkup` and pure state machines, with no DOM library. The distribution tooling already vendors CommonJS third-party code byte for byte (`ws`, through `wrapper.mjs`) and bundles third-party code into the page (React).

## 3. Decisions proposed for approval

### PD-1 Stack: xterm.js, headless xterm, node-pty and the existing `ws` channel (D-1)

**The stack.**
- **Page:** `@xterm/xterm` 6.0.0 with `addon-fit`, `addon-unicode11` and `addon-web-links`, all bundled.
- **Server:** `node-pty` 1.1.0 (darwin-arm64 subset), `@xterm/headless` 6.0.0, `addon-serialize` 0.14.0 and `addon-unicode11` 0.9.0, all vendored.
- **Channel:** the existing `ws` channel.

**Rejected alternatives and why.**
- **`@lydell/node-pty`:** a beta line with a single maintainer. node-pty 1.1.0 is official, ships the same prebuilt files and is used by VS Code.
- **A PTY through `/usr/bin/script`** (no native code): it cannot resize the inner terminal except through a side channel on the slave device. It cannot report the exit signal, adds an intermediate process to every session, and its behavior at end of input is fragile.
- **Python's `pty` module:** Python is not guaranteed to be present on macOS.
- **The WebGL renderer:** see §2.4.
- **Replaying a bounded raw byte stream instead of a server-side emulator:** once truncated, it cannot restore the alternate screen, cursor or modes (FR-012).

### PD-2 Native PTY distribution — *Product Owner decision (D-10): approved (PC-1)*

**Approved design.** Vendor into the package, under `lib/node-pty/`, **only the darwin-arm64 runtime subset** of node-pty 1.1.0:

- `package.json` and `LICENSE`;
- the JavaScript modules that `lib/index.js` reaches on macOS, among them `index.js`, `unixTerminal.js`, `terminal.js`, `utils.js`, `eventEmitter2.js`, `interfaces.js` and `types.js` (Parent Slice 1 fixes the exact list by a closure scan);
- `prebuilds/darwin-arm64/pty.node`;
- `prebuilds/darwin-arm64/spawn-helper`.

Every file is **byte-identical** to the locked installation. **`spawn-helper` is packed at mode 0755** and `pty.node` at 0644. This is the one deliberate difference from the published package's metadata (§2.2), and it is recorded in the inventory.

**Consequences.**
- **Contract and policy.** `policy.json` changes in three places:
  - `no-native-modules` allows exactly `lib/node-pty/prebuilds/darwin-arm64/pty.node` and `…/spawn-helper`.
  - `no-platform-specific-artifacts` allows the same two files.
  - `vendored-third-party-code` adds `node-pty@1.1.0`.

  `no-install-scripts` and `no-runtime-dependencies` are **unchanged**. The package still declares no dependency and no script, and gains **no `os` or `cpu` restriction**, so it still installs everywhere.
- **Platforms.** On any platform or architecture other than macOS arm64, or when the native module is missing, cannot be loaded or is not permitted to run, Studio starts normally and the terminal area says terminals are unavailable, with the reason class (FR-023). darwin-x64 is **not shipped**, because it cannot be verified on the verification machine (NFR-5).
- **Node versions.** node-pty is a Node-API addon, so one binary serves every Node version in the engines range. That is asserted for 24.22.2 only. Node 20 and 22 stay unverified (Story 002 D-11 continues).
- **Footprint.** Roughly 136 KB of binaries plus about 30 KB of JavaScript, against 64 MB for the whole published package.
- **Licensing and repository installation.**
  - **Notices.** `THIRD-PARTY-NOTICES.md` names node-pty (MIT, Microsoft) and `node-addon-api` (MIT, headers compiled into the binary).
  - **Install scripts in the repository.** node-pty's two scripts run in the repository when the developer runs `npm install`: the prebuild check and the cleanup of `build/Release`, both read in §2.1. They never run for users of the package.

**The early installed-package feasibility gate is preserved (PC-1).** Parent Slice 1 does three things before any other slice: packs a staged tarball with this subset, installs it offline, and starts and ends a login shell **from the installation**. A failure stops Implement and returns the decision to the Product Owner (§8).

**Alternatives considered and not adopted:**
- **(b)** Also ship darwin-x64, unclaimed and unverified. It would ship something that was never run.
- **(c)** `@lydell/node-pty`: a beta line.
- **(d)** No terminals in the package until a native-free route exists. This would defeat the Story.

### PD-3 Content security policy preserved byte for byte — *Product Owner decision (D-10): approved (PC-2)*

**Approved design.** The policy and every header stay **byte-identical** to Story 002 (AC-030). xterm.js is bundled with a **build-time transform** applied in `vite.config.ts`. The distribution's in-memory build loads the same configuration.

**The transform.**
1. It replaces the three `createElement("style")` sites with a tiny adapter (`page/terminal/style-sheets.ts`). The adapter returns an object whose `textContent` setter calls `replaceSync` on a constructed `CSSStyleSheet` and adds it to `document.adoptedStyleSheets`, and whose `remove()` takes the sheet off again.
2. It replaces the one `setAttribute("style", …)` with a CSSOM write (`style.cssText`).
3. It **asserts that each pattern matches exactly the expected number of times** in the pinned 6.0.0 source. Any other count fails the build, so a version change cannot slip through silently.

**Static styles.** The static rules of `css/xterm.css` and the scrollbar colors are merged into `studio.css`, which is served as `'self'`.

**A guard over the built page** (`page-bundle-csp.test.ts`). It asserts that the built `studio.js` contains no `createElement("style")`, no `setAttribute("style"`, no `innerHTML` or `insertAdjacentHTML` with style, no `eval` and no `new Function`, and that `index.html` holds no inline script or style. This is **compliance by construction**, provable without a browser.

**Real browsers.** What a browser actually reports is verified only by the optional by-hand check. That check is part of the obligation preserved for pre-release stabilization (PC-6, §7.6). No time is spent investigating browser-specific CSS behavior beyond that check (PC-2).

**`script-src` is never weakened.** It stays `'self'`, with no `'unsafe-inline'`, `'unsafe-eval'`, nonce, hash or remote origin in any variant, the fallback included. A guard asserts the header byte for byte.

**Fallback procedure (PC-2).** The transform is unsuitable if any of these happens:
- the asserted pattern counts cannot be met;
- the bundle guard cannot pass;
- a real-browser check shows that a supported browser applies `style-src` to constructed sheets.

Then the work stops at that point and a proposal goes to the Product Owner: add `'unsafe-inline'` to **`style-src` only**, with AC-030 revised by approval. Nothing changes before that approval.

**Not adopted:** the WebGL renderer with an unmodified xterm.js. The violations remain (§2.4) and a GPU becomes a requirement.

### PD-4 The terminal capability: issuance, storage, transport, reconnect — *Product Owner decision (D-7); revised for PC-3, awaiting approval*

**What changed from revision 1.** In revision 1, the first channel connection after a launch that presented the session cookie received the capability. That left a window in which a program holding a stolen cookie could claim the capability first. Under PC-3, revision 2 binds delivery to the launch exchange itself. The cookie alone can never obtain the capability, and that race no longer exists.

#### How a capability can be bound to the launch exchange (evaluation)

The launch exchange is the one request that proves possession of the single-use launch credential: `GET /launch?key=…`, answered today with a `303` to `/` that sets the session cookie. The page's script cannot read that response. Something produced by the exchange can reach the script only through:

- **the redirect's address**;
- **a cookie**, which FR-018 forbids for the capability, and which is transported across loopback ports (R-12);
- **a body that the script can read**, which needs inline code (forbidden by `script-src 'self'`) or a page generated per launch.

Three designs were weighed:

| Design | How the page receives it | Advantages | Costs and residuals |
|---|---|---|---|
| **(A) Claim ticket in the redirect's fragment (recommended)** | `303` with `Location: /#rdd-terminal-claim=<ticket>`. The page reads `location.hash`, removes it from the address with `history.replaceState` before rendering, and redeems the ticket over the channel. | Bound to the launch exchange, so a cookie alone never suffices. A fragment is **never sent in any request** (the request URL excludes it) and never in a `Referer`. The ticket never passes through the system opener's arguments, because it is created after the launch credential is used. Smallest change to the reconciled launch flow: one `Location` value. | The ticket is in the browser's address for the instant before the script removes it, and may remain in the browser's history records. It is useless there: single-use, redeemed within milliseconds, expiring 30 s after the launch, and redeemable only with the session of the same exchange. The capability itself never appears in an address. |
| **(B) Ticket in the launch response's body** | `/launch` answers `200` with a copy of the page generated per launch, carrying the ticket in a `<meta>` element. The script reads it and replaces the address `/launch?key=…` with `/`. | The ticket is never in an address. | Changes Story 002's flow more: no `303`, and the page is generated per launch instead of served from the static table. The used launch credential stays in the address until the script removes it. A reload before that shows a refused launch. |
| **(C) Capability itself in the fragment** | As in (A), but carrying the capability. | Simplest. | **Violates FR-018** (the capability would be in an address). Rejected. |

**Recommendation: (A).** (B) is the alternative if the Product Owner prefers that no secret ever appear in an address, even a dead single-use ticket.

#### Issuance (design A)

- **The capability.** One per instance: 32 bytes from `crypto.randomBytes`, base64url, created at startup. It is held as a SHA-256 digest plus a plaintext that is kept only until it is delivered once.
- **The claim ticket.** When `/launch` accepts the launch credential (it already does so once only), the server creates the session and a **claim ticket**: 32 random bytes, held as a digest **bound to that session**, single-use, expiring **30 seconds** after the exchange. The `303`'s `Location` becomes `/#rdd-terminal-claim=<ticket>`.
- **Redemption.** On a channel connection, the page sends `{type:"claim", ticket}` as its **first message**. The server checks four things: the connection presents the session the ticket is bound to, the ticket is unused, it has not expired, and the digest matches (constant time). It then marks the ticket used and erases the capability's plaintext, then answers `{type:"capability", value}`. A successful claim also authenticates that connection.
- **Failure.** Any failed check is answered with the generic `refused` and close 1008. Neither the ticket nor the capability can ever be delivered again. Terminals then stay unavailable until the instance restarts (consistent with Story 002 D-10).
- **Binding.** The capability is bound to the instance: random per instance, valid for the instance's life, no rotation. The ticket is bound to the launch exchange and its session.

#### Storage (page)

**The ticket** lives only in memory, in the module `page/terminal/capability-store.ts`:
- It is read from `location.hash` and the fragment is removed from the address **first thing in `main.tsx`, before rendering**.
- It is never stored.

**The capability:**
- **Where.** `localStorage` of the origin `http://127.0.0.1:<port>`, under one key, `rdd-studio-terminal`, as `{instance, value}`. Web storage is scoped by origin **including the port**, so no other loopback port, no other instance and no page of another origin can read it.
- **Who else can read it.** Scripts of this origin, which the unchanged `script-src 'self'` limits to Studio's own assets. Browser extensions with access to the origin, and same-user processes that read the browser profile on disk, can read it too; both are already non-guarantees (BR-9).
- **Cleanup.** The page removes the stored value when the instance has stopped (close code 4001), when `hello` names another instance (a reused port, EC-10), or when the capability is refused.

**Code boundary.** Only `capability-store.ts` touches `localStorage`, `location.hash` and `history.replaceState`. The guard is narrowed to that module, that key and that fragment name.

#### Transport

- **First message on later connections.** On every later connection, the page sends `{type:"auth", capability}` as its first message; the comparison is in constant time.
- **Nowhere else.** The capability is never in an address, a `Referer`, a cookie, a header, a log, an error, Studio's output or a file.
- **What it unlocks.** Terminal messages are accepted only on a connection that completed `claim` or `auth`. A terminal message on any other connection, and a failed `claim` or `auth`, are answered with the generic `refused` and close 1008. Observation messages keep working with the session alone (Story 003).

#### Reconnect behavior

| Event | What happens |
|---|---|
| The first load after a launch | Claim over the first connection, then store the capability. |
| A reload, or a second window of the same browser profile at the credential-free address | The page reads the stored capability and sends `auth`. There is no ticket and none is needed. |
| A dropped and restored channel, including Story 002's bounded reconnection attempts and a manual reload after "gave up" | The page sends `auth` on the new connection, then lists and reattaches every session. |
| A reload **before** the claim completed (the ticket was already removed from the address) | No capability exists. The restart text below is shown. |
| No capability (site data cleared, another browser profile, the ticket expired or was never redeemed) | The page shows: "Terminals can't be used in this browser window. Stop Studio and run `rdd studio` again to use terminals here." It sends no terminal message. |
| A refused capability (another instance, a restarted instance) | The page removes it and shows the same text, or "Studio has stopped" when the channel says so. |

#### R-12 closed, and the residuals

**R-12 is closed.** A program on another loopback port that receives a request from the browser obtains the session cookie (Story 002's documented path, unchanged). It can claim nothing: it has no ticket, because fragments are never transmitted. It never receives the capability, because the browser never sends `localStorage` contents. Replaying the cookie shows only what Story 003 already discloses; every terminal operation is refused.

**Residuals, stated in BR-9's terms:**
1. **A stolen launch address.** Whoever obtains the launch address before the browser uses it (Story 002's residual of the address passed to the system opener) performs the exchange itself and receives the session, the ticket and so the capability. The user's own launch then fails visibly. This is unchanged in kind from Story 002.
2. **The dead ticket in browser records.** The ticket can remain in the browser's history records. There it is single-use, already redeemed and expired.
3. **Compromised environments.** A compromised browser, extension or operating system can read the page's state. This is unchanged.

**No first-connection race remains.** This is to be shown by AC-020's tests (§7.3, SC-006).

### PD-5 Screen restoration: a server-side emulator per session (FR-012, FR-013, EC-6) — revised for PC-5

**Every session feeds its own headless emulator.** The PTY's output feeds both the session's `@xterm/headless` emulator (scrollback 1,000 lines, see PD-6; Unicode 11 widths) and the attached pages, in the same chunks.

**Safe boundaries.** A small scanner (`terminal/boundary.ts`) cuts each chunk at the last **safe boundary**: outside an incomplete UTF-8 sequence and outside an incomplete ESC, CSI, OSC, DCS, APC or PM sequence. The remainder, at most 64 KiB, is carried into the next chunk; a longer unterminated string is flushed as it is. Snapshots are therefore taken at a boundary.

**Attaching a page.**
1. The server waits for the headless emulator to drain its pending writes.
2. It serializes the screen, capped at 4 MiB with fewer scrollback lines if needed. The message is `{type:"snapshot", session, data, cols, rows, truncated}`.
3. It sends the live chunks that follow.

`truncated` is true when lines were trimmed from the scrollback since the session began; the page then shows "Earlier output was dropped" outside the terminal. The headless emulator's own answers to queries are discarded (PD-9).

#### The restoration contract

This is what is claimed. It was established from `@xterm/addon-serialize` 0.14.0's source (`SerializeAddon.ts`, read on 2026-12-08) and is to be confirmed by tests.

**Restored:**
- The normal screen and up to 1,000 lines of scrollback: text, wrapped lines, and the cell attributes foreground and background color (16, 256 and 24-bit), bold, dim, italic, underline (on or off), blink, inverse, invisible, strikethrough and overline.
- The alternate screen's content and whether it is active.
- The cursor position and the current text attributes.
- Exactly these modes: application cursor keys, application keypad, bracketed paste, insert, origin, reverse wraparound, focus reporting, wraparound when disabled, and mouse tracking (X10, normal, button-event, any-event).

**Not restored, known from the source** (a reattached page starts these at their defaults):
- the scroll region (margins);
- the mouse **encoding** (for example SGR 1006), as opposed to the tracking mode;
- cursor visibility and cursor style;
- character sets (line drawing);
- tab stops;
- the saved cursor;
- **combining characters** (the addon's source marks this "TODO");
- underline style and color;
- hyperlinks (OSC 8);
- the window title.

**Public-API supplements only.** Where xterm.js's **public** API exposes one of these states (cursor visibility is a candidate), Studio may append the corresponding sequence. Such a supplement is added to the contract only with a test. **Studio reads no private xterm.js internals.**

**Consequences:**
- A full-screen program usually repaints on a resize, which the reattaching page's fit may trigger. That is the program's behavior; Studio neither claims nor forces it.
- AC-013's oracle compares **exactly the restored contract** (§7.3 SC-004).
- Spec FR-012's "exactly … including active terminal modes" is therefore met **only in part**. The gap is registered as Issue **`Q-009`** (Open, deferred out of this Story by the Product Owner, 2026-12-08). Reconcile reports FR-012 as Partial, with the list above as observed in the tests, and points to `Q-009`. It is never presented as fully met. **No extension or reimplementation of serialization is in this Story's scope.**

### PD-6 Flow control and bounds (FR-005, FR-008, NFR-3, NFR-9) — revised for PC-4

**From the PTY to the headless emulator.** When more than 1 MiB of data is waiting to be parsed, `pty.pause()` is called; below 256 KiB, `pty.resume()`.

**From the server to pages.**
- **Output frames.** Output goes as binary frames: a 1-byte kind, a 16-byte session id and at most 64 KiB of payload.
- **Acknowledgments.** The page acknowledges processed bytes every 32 KiB.
- **Holding the program back.** While an attachment has more than 512 KiB unacknowledged, **or a connection has more than 2 MiB unacknowledged across all its attachments**, the session holds the program back with `pty.pause()`. This makes delivery to a responsive page lossless (AC-007, AC-009).
- **A stuck page does not stall a running program.** An attachment that stays above its watermark for **5 seconds** (a hidden or throttled tab) becomes **lagging**: it no longer holds the program back and receives no live output. Once its unacknowledged bytes fall below 128 KiB it receives one fresh snapshot (the same pattern as Story 003).

**Input is independent of output flow control,** so Ctrl-C stays prompt (FR-008).

**Snapshots** are prepared **at most two at a time per instance**; further attachments wait in order.

| Bound (NFR-3) | Value | Behavior beyond the bound |
|---|---|---|
| Live sessions per instance | 16 | Creation is refused with a plain message; nothing starts. |
| Channel clients | 16 (unchanged) | Story 002's 503. |
| Page-to-server message size | **64 KiB** (was 4 KiB, see PD-10) | `ws` closes that connection (1009). |
| Input text per `input` message | ≤ 32 KiB after UTF-8 encoding | Invalid message: the connection is closed. |
| One paste | ≤ 4 MiB | The page refuses it visibly and sends nothing (FR-005). |
| Input waiting to be written, per session | ≤ 4 MiB | `input-refused: too-large`, shown by the page; nothing is truncated. |
| Input messages per connection | burst 256, then 128/s | That connection is closed (AC-019). |
| Other page-to-server messages per connection | burst 64, then 32/s | That connection is closed. |
| Resize | cols 2–500, rows 1–200, integers; at most one application per 50 ms per session (the latest wins); the page coalesces over 100 ms | An invalid size: the connection is closed with no effect on the session (FR-007). |
| PTY to headless backlog | pause above 1 MiB, resume below 256 KiB | Flow control. |
| Unacknowledged output | 512 KiB per attachment; 2 MiB per connection; lagging after 5 s; resynchronized below 128 KiB | Flow control and resynchronization. |
| Carry-over at a safe boundary | ≤ 64 KiB | Flushed as it is. |
| Scrollback (server and page) | **1,000 lines** (was 2,000; VS Code's default is also 1,000) | Trimmed; the page says history was dropped. |
| Snapshot | ≤ 4 MiB; at most 2 in preparation per instance | Fewer scrollback lines, marked `truncated`; queued. |
| Window titles from output | not shown | — (FR-019) |

#### Memory: corrected and qualified (PC-4)

**Revision 1's figure was wrong.** It multiplied 500 × 200 cells by 2,000 lines, double-counting rows, and called the total a bound. The figures below are **derived estimates**, **not measurements and not guarantees**. They count xterm.js's per-cell storage (three 32-bit words, 12 bytes per cell, in its buffer lines) and the byte bounds above. They exclude JavaScript engine overhead per line and per object, extended attributes (24-bit underline colors, hyperlinks) and combining characters, which can add to them.

| Item | Typical (100 × 30, scrollback full) | At the maximum size (500 × 200) |
|---|---|---|
| Headless normal buffer: (rows + 1,000) lines × cols × 12 B | about 1.2 MiB | about 6.9 MiB |
| Headless alternate buffer: rows × cols × 12 B | about 35 KiB | about 1.1 MiB |
| PTY-to-headless backlog and carry-over (bounded) | ≤ 1.1 MiB | ≤ 1.1 MiB |
| **Per session (estimate)** | **about 2.4 MiB** | **about 9 MiB** |
| Unacknowledged output, per connection (bounded) | ≤ 2 MiB | ≤ 2 MiB |
| Snapshots in preparation, instance-wide (≤ 2 × 4 MiB, with transient serialization overhead of perhaps 2 to 3 times) | — | ≤ about 24 MiB |

**Worst-case estimate for one instance:** 16 sessions at the maximum size (about 145 MiB), plus 16 connections × 2 MiB (32 MiB), plus snapshots (about 24 MiB): **about 200 MiB, plus engine overhead not estimated.** With typical sizes it is a few tens of MiB.

**What is verified, proportionally (AC-031, no measurement campaign):**
- Every byte, count and rate bound in the table is asserted at, one below and one above its limit with deterministic counters.
- Memory is **checked once**, as a single bounded test: one session at the maximum size, filled past its scrollback, must grow the heap by **less than 32 MiB** (a ceiling chosen with about three times headroom over the 9 MiB estimate). The observed value is recorded in the implementation log.

**What is stated.** The instance-wide figure is presented in the knowledge as an estimate with these assumptions, never as a guarantee. If the single check exceeds its ceiling, that is a finding to report to the Product Owner, not a reason to widen the limit silently.

Every bound is a named constant in `terminal/limits.ts`. A test seam may lower them, and the shipped command never does.

### PD-7 Shell, arguments, environment and locale (FR-002, FR-003)

**Which shell, in order:**
1. **The account's login shell** from the user database, `os.userInfo().shell` (getpwuid). This is the shell macOS Terminal uses.
2. **`SHELL`**, considered **only as a fallback**, and only when it is an absolute path to an executable regular file.
3. `/bin/zsh`, then `/bin/bash`, then `/bin/sh`.

A candidate counts when it is an absolute path to an executable regular file (`fs.accessSync` with `X_OK` plus `stat`). If none qualifies, creation fails with **"no usable shell"**.

**How it is started.** The shell is started as `<shell> -l`, an interactive login shell (it is interactive because its standard input is the PTY). The working directory is the instance's canonical root, verified to be the launch directory by a `stat` and identity comparison immediately before spawning; otherwise creation fails with "the project folder is no longer available" and nothing is spawned. The first size is the page's at that moment: `create` carries `cols` and `rows`.

**Failure classes.** A spawn failure is mapped to **no usable shell**, **permission denied** or **resource limit** (`EMFILE`, `ENFILE`, `EAGAIN`, `ENOMEM`). No message carries a path or a stack trace.

**Environment.** The session gets a copy of `process.env`, plus:
- `TERM=xterm-256color` and `COLORTERM=truecolor`;
- `LC_CTYPE=UTF-8` (a valid macOS locale that changes only character handling), set only when **none of `LC_ALL`, `LC_CTYPE` and `LANG` is non-empty and UTF-8**.

An explicit non-UTF-8 `LC_ALL` is the user's own choice and is respected (this is stated in the product knowledge). Nothing else is added, and no variable derived from the credential, session, capability, port or instance exists in Studio's environment to begin with.

**Code boundary.** `terminal/shell.ts` is the only Studio module that reads the environment. The guard is narrowed accordingly.

### PD-8 Ending a session, enumerating its processes, idleness (FR-011, FR-014 to FR-016, BR-5) — revised for PC-5

**How the session's processes are identified.** A process can have as its controlling terminal only a terminal of **its own session**, and the PTY's session is the one Studio created. So `/bin/ps -t <tty> -o pid=,pgid=,stat=` lists the session's processes that **still have that terminal as their controlling terminal**, including jobs in other process groups.

**Code boundary.** `terminal/processes.ts` is the only module that runs `/bin/ps` (`execFile`, absolute path, no shell, fixed arguments, a 1-second timeout and bounded output) and the only module that signals processes.

**Ending a session:**
1. **List** the session's processes.
2. **Hang up.** Send SIGHUP, then SIGCONT, to every listed process group, so that stopped jobs can handle the hang-up. This is what closing a terminal window delivers, while the PTY stays open so that the processes remain identifiable.
3. **Wait** up to a 1-second grace period, polling the list every 100 ms.
4. **Kill.** Send SIGKILL to each process that is still listed.
5. **Confirm.** Poll until the list holds no running process, zombies excepted, for at most 1 second.
6. **Close the PTY.** Reap the shell through node-pty's exit callback, and release the descriptor, the timers, the listeners and the headless emulator.

The end is reported as confirmed only when the list holds no running process and the shell has exited. Otherwise the result is `failed`, and the tab stays and says so (FR-011).

#### The cleanup guarantee, as claimed

After a confirmed end, **no process that the platform reported with the session's terminal as its controlling terminal is still running**, and Studio holds no descriptor, timer or listener of the session.

**Not covered, and stated** in the knowledge, the statement and, in short, the notice:
- **Processes that left the session or dropped its terminal:** daemons, `setsid`, terminal multiplexer servers, and anything that detached itself (FR-016).
- **Processes started by another system process on a command's behalf.** For example, an application opened with `open`, or a service started through `launchd`. These were never in the session.
- **Processes the kernel cannot end promptly** (uninterruptible waits). The end is then reported as `failed`, never as confirmed.

**Identity is checked by listing, then signalling, milliseconds later. This is not an atomic check.** A listed process that exits, and an unrelated process that receives the same process identifier inside that window, would be signalled wrongly. macOS assigns identifiers in increasing order and wraps at 99,999, which makes this very unlikely, but it is stated as a limit of BR-5. It is never claimed that this cannot happen.

**When the shell has ended by itself (FR-009) while other processes remain on its terminal** (for example a background job), the platform may stop reporting them by terminal after the session leader exits. Closing such a tab runs the same procedure on whatever the platform still reports.

**Evidence decides the wording.** The exact behavior is **observed by one deterministic test** (a shell that runs `sleep 300 &` and then `exit`), and the knowledge states what was observed. If the platform no longer reports those processes, they are disclosed as surviving, as in any terminal application whose shell exited. They are not claimed as cleaned up.

#### Idleness (D-8)

A live session is **idle** only if a successful listing contains **exactly the shell's own process**. The page closes an idle session directly; anything else, **including a failed or timed-out listing**, requires confirmation. The rule is conservative: a shell plug-in that keeps a helper process on the terminal causes a confirmation every time.

**A race is closed.** `close` carries `confirmed: false|true`, and the server checks idleness again at close time. An unconfirmed close of a session that is no longer idle returns `needs-confirmation` and changes nothing.

#### Forced ending and abnormal ending

**Forced ending (a second signal, AC-016).** Through `onForcedEnding`, synchronously:
1. `execFileSync("/bin/ps", …)` per session, with a 500 ms timeout.
2. SIGKILL to every listed process.
3. Close every PTY descriptor.

If the synchronous listing fails, only the operating system's hang-up from closing the descriptors applies, as in FR-015, and this is stated.

**After SIGKILL of Studio (FR-015).** Only the operating system's terminal semantics apply. A later launch keeps **no record** of earlier sessions and sweeps nothing.

### PD-9 Who answers terminal queries; the active page (FR-006, FR-013, FR-019, FR-021)

xterm.js's `onData` carries both the user's input and the emulator's replies to queries, with no public way to tell them apart. If several pages were attached, every one of them would answer the same query. So:

- **Every session has at most one active page.** The page becomes active by sending `{type:"activate", session}` on any user gesture in that terminal: focus, a key press, a paste or a click. Typing in any page therefore makes it active first (FR-013: input from any page reaches the session).
- **Only the active page's data is written** to the PTY: keystrokes, pastes and query replies. Data from other pages is dropped silently by protocol design; it is never an error. The active page also determines the size.
- **The server's headless emulator never answers.**
- **Limit (stated):** a query made while **no page is attached** stays unanswered until a page attaches and the program asks again. A real terminal would answer at once; this is inherent to sessions that outlive their page.

**Output can do nothing outside the terminal (FR-019):**
- **Titles** (`onTitleChange`) are ignored.
- **The clipboard:** no clipboard addon is loaded, so output can neither read nor write it (OSC 52 has no handler).
- **The bell** is ignored.
- **Links.** OSC 8 links and plain URLs are activated only through Studio's `linkHandler`, on a click. It accepts only `http:` and `https:` and opens with `window.open(url, "_blank", "noopener,noreferrer")`, and the page's `Referrer-Policy: no-referrer` applies as well.
- **Rendering.** The emulator draws inside its own element. The tab bar, the notice and the project identity are siblings outside it, which no escape sequence can reach.

### PD-10 Changes to the channel of Stories 002 and 003

These are stated changes, approved with this plan.

1. **Page-to-server messages.** The rule that "any client message closes the channel with 1008" becomes: any message that is **not a valid terminal message, in the order the protocol allows**, closes **that connection** with 1008. A page without a capability still sends nothing.
2. **Message size.** `maxPayload` grows from 4 KiB to 64 KiB, reachable only by a client that passed the gate.
3. **Binary frames.** Server-to-page binary frames carry output. Text messages remain JSON.
4. **Gate and limits unchanged.** The gate, the client limit (16), the heartbeat, close code 4001, `hello`, `state`, `changes`, `activity`, the backlog rule for observation messages and every refusal are unchanged.
5. **The launch redirect gains a fragment (PD-4).** The `303` answered to an accepted `/launch` keeps its status, cookie and headers. Only its `Location` changes, from `/` to `/#rdd-terminal-claim=<ticket>`. The Story 002 test that asserts `Location: /` becomes out of date through this approved change and is updated, not weakened: it asserts the fragment's exact form, and that the launch credential appears in neither the `Location` nor the ticket.

Terminal traffic is counted in the same client `bufferedAmount`. The terminal output path does its own acknowledgment accounting, so the observation backlog rule (1 MiB) and terminal flow control do not interfere. A connection's terminal output is bounded by 512 KiB per attachment and at most 16 attachments, so roughly 8 MiB.

**Protocol (text frames).**

| Direction | Messages |
|---|---|
| Page to server | `claim {ticket}` (first message, only on the first load after a launch) or `auth {capability}` (first message on every other connection); `create {cols, rows}`; `attach {session}`; `input {session, data}`; `resize {session, cols, rows}`; `activate {session}`; `ack {session, bytes}`; `close {session, confirmed}` |
| Server to page | `capability {value}` (only in answer to a valid `claim`; at most once per instance); `terminals {available \| unavailable(reason), items:[{id, label, state: running \| ending \| ended, exit?: {code} \| {signal}}]}` (the complete list after a successful `claim` or `auth` and on every change, sent only to authenticated connections); `snapshot {…}`; `create-result {outcome: created(id) \| limit \| unavailable(reason) \| failed(reason) \| shutting-down}`; `close-result {session, outcome: closed \| needs-confirmation \| failed}`; `input-refused {session, reason: too-large \| ended}`; `refused` (generic, followed by close 1008) |

**Validation.** Every message is checked for a known type, an exact shape with no extra keys, the size and the rate. Session identifiers are 128-bit random hex; an unknown, foreign or malformed identifier closes the connection (FR-017).

**Labels.** "Terminal N", from a counter that is never reused during the instance (FR-010).

**Creation.** Creation is serialized by the registry: one creation in flight per instance, and the limit is checked under the same lock, so racing creations produce exactly the limit (AC-011, EC-9). During shutdown every creation is answered `shutting-down`.

### PD-11 Lifecycle integration and the extended shutdown bound (FR-014, NFR-4)

The terminal registry is created after the instance is ready and is owned as `terminals`, registered last, so it is **disposed first**. It ends every session in parallel (PD-8), each bounded by 2.5 seconds; then the existing cleanup runs. `SHUTDOWN_LIMIT_MS` becomes **7,000** when terminals exist (proposed bound; Story 002's 5 seconds plus the 2.5-second terminal budget, rounded down because the two overlap). Exit codes and messages are unchanged.

A failure after start disposes through the same path. A second signal runs PD-8's synchronous forced ending through `onForcedEnding` before the existing synchronous releases.

### PD-12 The page's terminal area (FR-026, NFR-6)

**What it shows.** A provisional section below the existing identity, connection and observation sections:
- the **notice** (PD-13), always visible whenever terminals can be opened;
- a **tab bar** (`role="tablist"`; tabs have `role="tab"` with `aria-selected`; a close button per tab);
- a **"New terminal"** button;
- the active terminal (`role="tabpanel"`);
- one **status line** with `role="status"` and polite announcements, used only for ended, unavailable, limit, input-refused, history-dropped and "terminals need restart" states, **never for output**.

**Close confirmation.** A plain in-page confirmation (`role="alertdialog"`) with "End the program and close" and "Keep it open". Focus moves into it, and Escape declines.

**Keyboard.** Tabs are selected with the arrow keys within the tab bar and opened with Enter or Space, following the ARIA tabs pattern. **Ctrl+Shift+Escape** moves focus out of the terminal to the tab bar; this is documented in the notice area's help line (xterm.js captures Tab).

**The emulator.** `screenReaderMode: true`; `cursorBlink` is off under `prefers-reduced-motion`. The fit addon refits on `ResizeObserver` callbacks (window size, zoom, layout) and when a tab becomes visible.

**Palettes.** Two fixed palettes, light and dark, follow `prefers-color-scheme`. A unit test enforces:
- **≥ 4.5:1** for the default foreground on the background;
- **≥ 3:1** for each of the 16 standard colors against the background (AC-028 thresholds).

No setting exists.

**What the user sees during disconnection.** While the channel is disconnected, terminal input is disabled and each tab says "Reconnecting…". After reconnection the page authenticates, lists the sessions and reattaches.

**Code structure.**
- `page/terminal/xterm-view.tsx`: the **only** importer of xterm.js; a thin adapter.
- Pure modules: `terminals.ts` (the reducer of tabs, sessions and states), `protocol.ts` (encoding and validating messages), `flow.ts` (acknowledgment accounting), `capability-store.ts` and `palette.ts`.
- `TerminalArea.tsx`: the markup, with no xterm.js.

### PD-13 Disclosure text (FR-020, FR-027, D-5)

The notice in the page reads:

> Terminals run with your normal user permissions on this computer. Anything you or a program run here can read, change or delete anything your account can. Studio does not sandbox, restrict, monitor or approve what runs in a terminal, and shows no approval of its own for an agent's actions. Stopping Studio ends its terminals and the programs running in them; programs that detach themselves from a terminal, or that a command starts outside it (for example background servers or applications it opens), can keep running.

**Everywhere else.** The same sentences, word for word:
- are appended to `rdd studio --help`'s description (the only CLI change, FR-024);
- form the new required disclosure `studio-terminal` in `required-disclosures.json` and `PLATFORMS.md`, together with BR-9's guarantees and non-guarantees, macOS privacy-permission attribution, "terminals: macOS arm64 only" and the terminal capability's residual from PD-4;
- are reconciled into `product/studio.md`.

A test compares the page constant with the help golden and the statement text (AC-022).

### PD-14 Page testing without a DOM library

The repository's page tests use `renderToStaticMarkup` and pure state machines, and no test drives a browser. This plan keeps that practice rather than add jsdom or happy-dom, in which xterm.js does not render faithfully. Behavior is therefore verified as follows:

- **Pure modules carry the logic:** tabs, states, confirmation, flow, protocol, the capability and the palette.
- **Static markup covers what the page shows:** the notice, roles, states and the dialog.
- **A fake terminal port tests the xterm.js adapter's wiring:** what is sent, and on which events.
- **Emulator fidelity uses `@xterm/headless`** as the reference emulator in Node. It is the same parser as the page's.

**Stated limits.**
- Key-to-sequence encoding, rendering, zoom refit and focus behavior inside xterm.js are the pinned library's behavior. They are covered only by the optional by-hand check.
- The reference emulator is the same library as the server's, so AC-007 and AC-013 prove faithful transport and restoration, not that xterm.js's emulation is correct.

## 4. Architecture and code changes

### 4.1 Studio server (`apps/studio/src/server/terminal/`)

| Module | Role |
|---|---|
| `limits.ts` | Every bound of PD-6 as named constants; `TerminalTuning` (test seam). |
| `facility.ts` | Loads node-pty lazily, through the vendored specifier. Returns `available` or `unavailable(reason)`, where the reason is `platform`, `missing`, `not-permitted` or `failed`. It refuses on anything other than darwin-arm64 before loading, and `hooks.terminal.facility` replaces it in tests. |
| `pty.ts` | The **only** importer of `node-pty` and the only `spawn` call for sessions (`encoding: null`, no `env` beyond PD-7's object). It wraps `pause`, `resume`, `write`, `resize`, the exit callback and destruction. |
| `shell.ts` | Shell resolution and the environment (PD-7). The only reader of `process.env` and `os.userInfo` in Studio. |
| `processes.ts` | `listSession(tty)` and `listSessionSync(tty)` over `/bin/ps`, plus `signalGroups` and `killPids`. The only `execFile` or `execFileSync` call and the only `process.kill` in Studio. |
| `boundary.ts` | The safe-boundary scanner (PD-5): a pure function with no imports. |
| `session.ts` | `TerminalSession`: the PTY, the headless emulator and the serialize addon, chunking, attachments, flow control, the active page, the snapshot, the ending (PD-8) and the exit state. |
| `registry.ts` | `TerminalRegistry`: sessions, labels, the limit, serialized creation, the shutting-down state, `disposeAll` and `forceEndSync`. |
| `capability.ts` | Issuance and verification (PD-4). |
| `protocol.ts` | Parsing and validating page messages, the token buckets, and encoding server messages and binary frames. |
| `connection.ts` | Per-connection terminal state: authenticated or not, attachments and rate state. Routes validated messages to the registry. |
| `index.ts` | `createTerminals(instance, hooks)`. |

**Changes to existing modules:**
- `channel.ts` accepts messages and hands each connection's messages to `terminal/connection.ts`. Unauthenticated terminal traffic closes the connection, `MAX_PAYLOAD` becomes 64 KiB, it sends binary frames, and it gains `onClientClose` for detaching.
- `session.ts` (credentials) creates, at the accepted launch, the claim ticket bound to the new session, and `server.ts` places it in the `303`'s `Location` fragment (PD-4, PD-10 item 5).
- `run.ts` creates and owns `terminals` after `observation` (disposed first), hands the forced-ending listener its synchronous path, and applies the extended `SHUTDOWN_LIMIT_MS`.
- `types.ts` adds `hooks.terminal` (`facility`, `shell`, `processes`, `tuning`, and a `control` hook giving tests the registry), never set by the shipped command.

`headers.ts` and `gate.ts` are **unchanged**.

### 4.2 Studio page (`apps/studio/src/page/`)

New modules in `terminal/`: `TerminalArea.tsx`, `xterm-view.tsx`, `terminals.ts`, `protocol.ts`, `flow.ts`, `capability-store.ts`, `palette.ts`, `style-sheets.ts` and `notice.ts`. The notice text is a constant that the CLI imports through `@rdd-toolkit/studio`'s public entry, so there is one source.

**Changes to existing files:**
- `App.tsx` renders `TerminalArea` and passes the connection's terminal messages to it.
- `connection.ts` gains a `send` function, binary message delivery and an open hook through which `auth` is sent first, and keeps its states and limits.
- `studio.css` gains the xterm.js rules and the palettes.
- `vite.config.ts` gains the asserted transform of PD-3.

### 4.3 CLI, Core and distribution

- **CLI.** `apps/cli/src/commands/studio.ts` appends the notice to `DESCRIPTION`; options and exit codes are unchanged. The CLI guard is unchanged: the CLI itself still imports no child-process module.
- **Core.** No change (NFR-10). Studio takes the root from its instance.
- **Studio dependencies** (`apps/studio/package.json`):
  - runtime, exact versions: `node-pty@1.1.0`, `@xterm/headless@6.0.0`, `@xterm/addon-serialize@0.14.0` and `@xterm/addon-unicode11@0.9.0`, all vendored;
  - development, exact versions: `@xterm/xterm@6.0.0`, `@xterm/addon-fit@0.11.0` and `@xterm/addon-web-links@0.12.0`, all bundled. `addon-unicode11` is also bundled into the page.
- **Distribution** (`tools/distribution`):
  - `descriptor.json`: `vendored` entries with an explicit **file list** for node-pty and the per-file mode for `spawn-helper`, and `bundled` entries.
  - `inventory.json`: the new entries and modes, and Studio's new modules.
  - `policy.json`: PD-2.
  - `exclusions.json`: unchanged categories.
  - `THIRD-PARTY-NOTICES.md` generation.
  - `PLATFORMS.md` and `required-disclosures.json`: `studio-terminal`, with the terminal limited to darwin-arm64.
  - The assembly and closure check, extended:
    - A vendored package may declare a file subset.
    - The literal `require` specifiers reachable from its entry on darwin must all be in the subset, with the one dynamic native load declared explicitly.
    - The `.node` file and the helper are admitted only by policy.
  - The installed Studio run (`verify-studio`) gains terminal checks (§7.5).

### 4.4 Guards (Studio `boundary.test.ts`, extended)

**Execution and filesystem rules.**
- **Process execution** is allowed only in `opener.ts` (unchanged), `terminal/pty.ts` (exactly one node-pty `spawn`) and `terminal/processes.ts` (only `execFile` and `execFileSync` of the literal `/bin/ps`, with no shell option).
- **`process.kill`** appears only in `processes.ts`.
- **Environment reads** happen only in `terminal/shell.ts`.
- **Filesystem access:** `claim.ts` keeps its write permission, and `shell.ts` may use `accessSync` and `statSync` only. The terminal code writes **no file**.

**Content, agents and imports.**
- **Terminal content is never logged or written:** no `console`, no `process.stdout` or `process.stderr`, and no `fs` write anywhere in `terminal/`.
- **No agent logic:**
  - no import of `@rdd-toolkit/agents`;
  - no agent or program name literal (for example `claude`) in `terminal/` or in `page/terminal/` (AC-005);
  - no allow-list or deny-list.
- **Imports:**
  - `node-pty` only in `pty.ts`, and the `@xterm/headless` family only in `session.ts`;
  - in the page, xterm.js only in `xterm-view.tsx`, and `localStorage`, `location.hash` and `history.replaceState` only in `capability-store.ts` (one key, one fragment name);
  - the page's fetches are still `/api/project` only.

**Send paths and routes (AC-023).** No page module other than `xterm-view.tsx` (the `onData` handler) and `TerminalArea` (create, close, activate and resize) calls the channel's `send` with a terminal message. No HTTP route was added; `server.ts` holds the same route list.

## 5. Persistence and data

**No database, no persisted data, no file written by terminal code** (FR-022, FR-024). The project tree changes only through the user's own commands.

| Data | Classification (none is project-defined; rationale given) | Where it exists | Lifetime |
|---|---|---|---|
| Terminal input and output | Sensitive by nature (may contain secrets); never persisted (BR-8) | PTY buffers, the headless emulator's buffer and the page's xterm.js buffer | Session, or at most the instance |
| Terminal capability | Secret | Server: digest and a plaintext kept until its one delivery. Page: origin `localStorage` | The instance; the page removes it on stop or refusal |
| Claim ticket | Secret, single-use | Server: digest bound to the launch session. The browser: the redirect's fragment, removed from the address before rendering, and the page's memory until it is redeemed | At most 30 s and one redemption; afterwards useless even where the browser's history retains it |
| Session ids, labels, exit states | Internal | Server memory and the page | The instance |
| Account shell path, environment | The user's own | Passed to the spawned shell only; never in messages or output | Spawn time |

## 6. Cross-cutting requirements

### 6.1 Constitutional obligations (`AGENTS.md` §6)

| Invariant | How this Story satisfies it |
|---|---|
| Local-first | No network address other than loopback is ever used. Every emulator asset ships in the package. The page names no origin, and the `third-party` page-origin check is extended to the xterm.js bundle (NFR-1). |
| Version control independence | No Git detection or use. AC-026 runs with and without `.git`, with a `git` tripwire. |
| Methodology authority | No agent or methodology logic in the terminal (BR-2), enforced by guards. |
| Filesystem truth | Session states shown are the actual states (BR-7). An ended process is never shown as running. |
| Knowledge integrity | The terminal code writes nothing (guard). AC-026 checks that the project tree is byte-identical. |
| Agent independence | No agent credential, flag or registry (BR-6, FR-004). Guarded. |
| Shared Core | No Core logic is duplicated. The root comes from the instance (NFR-10). |
| Project isolation | Studio's own file access is unchanged. The terminal has normal shell permissions, as the constitution already states, and this is disclosed (PD-13). |
| Sandbox isolation | No production dependency on `apps/sandbox`, which the guard keeps. Sandbox is skipped (PC-6), so no case is made. |
| Distribution integrity | One self-contained package: no declared dependency, no install script, offline (PD-2). |
| Open-source | Every shipped component is MIT and listed in the notices (NFR-8). |

### 6.2 Product Methodology

No obligations (the document holds only its heading). Nothing to map.

### 6.3 Show-Runners

None configured. No brief and no review.

### 6.4 Data declarations

See §5. No project-defined classification exists, so the rationale column states why each item is treated as it is.

### 6.5 Affected registries and operations

- **The distribution contract.** Inventory, policy, descriptor, disclosures and statement (Product Owner approval through PD-2 and PD-3).
- **`tests/status/TEST-STATUS.md`.** Generated by the reporter only.
- **`tests/status/TEST-STATUS-by-hand.md`.** Only if the Product Owner requests the by-hand check.
- **Version registries.** No new Issue or Release Blocker is registered by planning.

### 6.6 Relation to open problems

- **RB-001 and RB-002 are preserved, unaffected, and nothing here settles them.** This Story produces a new development candidate, which stays not release-ready.
- **The real-browser obligation (PC-6).** The Sandbox was skipped. The terminal area's real-browser compatibility (rendering under the exact policy with the PD-3 transform, R-1; input; zoom; VoiceOver; appearance) is therefore an **outstanding obligation for pre-release stabilization**. Reconcile records it as a pointer on `RB-002` and `Q-007`, whose deferred browser checks it joins. It is **not** a condition of this Story's completion, and no statement or knowledge may claim it as verified until it is performed.
- **Process-group races (RB-001(A)).** PD-8 applies RB-001's lesson: survivors are found by re-listing and killing, never by a single group signal, and tests synchronize with handshake files, never by reading a PID file that may be empty.
- **Q-008** (readiness not measured): not in scope. AC-032 measures the terminal's own readiness only.

### 6.7 Fundamental statements to change at Reconcile

**`product/cli.md`:**
- The process-execution boundary: Studio now also runs the user's shell sessions and `/bin/ps`.
- The help description.

**Studio knowledge:**
- `product/studio.md`:
  - terminals;
  - the capability;
  - the guarantees and non-guarantees: R-12 is closed for terminals but **still open for the observation disclosure**;
  - "nothing is stored in the browser" becomes "only the terminal capability";
  - the launch redirect now carries the single-use claim ticket in its fragment;
  - the restoration contract and its limits (PD-5), and the cleanup guarantee and its limits (PD-8), as observed;
  - the memory figures as qualified estimates (PD-6);
  - limits and verification state.
- `technical/studio.md`: the modules, protocol, guards, seams and suites.

**Agent integrations (`product/agent-integrations.md`):**
- Studio starts no agent.
- The user answers prompts directly in a terminal.

**Distribution:**
- `product/distribution.md` and `technical/distribution.md`: the native component, the policy changes and the candidate state.

**Workspace, tooling and tests:**
- `technical/workspace-architecture.md`: Studio's dependencies.
- `technical/build-and-tooling.md`: the xterm.js transform.
- `testing/test-infrastructure.md`: the PTY fixtures, the seams and the reference emulator.
- `README.md` index.

## 7. Verification

### 7.0 Development and verification strategy (Product Owner direction, 2026-12-08)

**Priorities.** Happy paths, essential edge cases, security, data integrity and reliable core functionality. Tests are deterministic, bounded and proportional.

**What applying it means in this plan:**
- **Every load-shaped check is one finite fixture run with deterministic counters,** never a campaign. This covers the 10 MiB stream, the bounded flood, the 1 MiB paste, the single memory check and the one-shot NFR-4 timings.
- **No artificial CPU saturation, no stress or soak runs, no repeated race-condition experiments** (repeated rounds, randomized pairs) **and no real agent or model.** The one creation race (AC-011) is deterministic, because the registry serializes creation, and it runs once.
- **Synchronization** uses handshake and state files, never sleeps as oracles. This is the lesson of RB-001.
- **When a non-critical extreme edge case fails** (for example a timing at a bound under an unusual interleaving, or a rare platform listing quirk), it is **documented with its evidence**, and a **deferral to an Issue or a Release Blocker is proposed to the Product Owner**. There is no prolonged investigation. The circuit breaker of `TEST_METHODOLOGY.md` §4 still applies to every failing test.
- **Assertions are never weakened** to pass, and outcomes are reported as they were observed, including partial results (for example FR-012 against PD-5's contract).
- **RB-001 and RB-002 are preserved,** and nothing in this Story settles them.
- **Manual browser verification is optional** and never a completion gate (§7.6).

### 7.1 Test Pyramid classification

**User-Facing Feature / Multi-Step Flow.** Required layers: typecheck, lint, unit, component (static markup and pure page logic), integration (real PTY, in-process server), guard, process-level scenarios (budget **6**), and the installed-package run. There is no browser automation; the browser-equivalent layer is the raw-client protocol plus the page's pure logic. Real-PTY tests need a PTY and macOS. They **fail visibly, rather than pass**, when either is missing (AC-033).

### 7.2 Recorded evidence consulted

- **`apps/studio`:** the latest recorded rows all passed (`TEST-STATUS.md`, 2026-12-08, revision `7ecd63b` dirty).
- **`FLAKY.md`:** no Studio test is listed. The `rdd agents` race (RB-001) informs the fixture and synchronization rules (§6.6).
- **Affected-scope selection** will be `apps/studio` and its dependents `apps/cli` and `tools/distribution`. The full `npm test` (about 7.5 minutes recorded, likely 9 to 10 with this Story) runs at the final candidate's `npm-test` gate. The Product Owner is asked first if an Onion run is expected to exceed ten minutes.

### 7.3 Behavioral scenarios (process level; the built `rdd` and the fixture CLI; raw HTTP and WebSocket clients; temporary projects and home)

All six scenarios share these conditions:
- **Test home.** The home directory is temporary and holds no shell start-up files; `ZDOTDIR` points at it.
- **Shell.** It comes from the fixture CLI's terminal seam: `/bin/zsh`, or `/bin/bash` where stated.
- **Network.** The run is inside the loopback-only block with its positive control.
- **Guard against real agents.** `PATH` holds the fixture programs and the system directories plus a **tripwire `claude`** that records any execution.
- **No browser.** No browser and no other Studio instance is used.

#### SC-001: Open terminals, answer a fixture agent's prompt, work in independent tabs [Happy Path]
- **Target Surface:** `rdd studio --no-open`; the channel's terminal protocol driven by a raw client that holds the session and the capability.
- **Precondition:** an initialized temporary project whose root contains a space and non-ASCII characters, launched through a symbolic link. One client completed the launch and received the capability.
- **Steps:**
  1. Connect and authenticate. Observe that the terminal list is empty and that no shell process exists (`ps` with the test's own tag).
  2. Create three sessions at 100×30. In the first, run `tty; [[ -o login ]] && echo L; [[ -o interactive ]] && echo I; pwd; stty size; env`.
  3. In the second, run the fixture `prompt-agent` (prints a question and a permission request, then waits for one key). Send `y`. Also run a fixture with a name unknown to the Toolkit.
  4. In the third, `cd /tmp; export X=1; sleep 30 &`. Then check `pwd` and `echo $X` in the first.
  5. Close the first (idle) session without confirmation. Then `exit 3` in the second.
- **Expected Result (Pass/Fail Oracle):**
  - **Before the first creation,** no session or process exists (AC-001).
  - **The first session** reports a `/dev/ttys…` device, `L`, `I`, the **canonical** root and `30 100`. Its environment holds the test's sentinel variable, `TERM=xterm-256color` and `COLORTERM=truecolor`, and **no value** contains the launch credential, session, capability, port or instance id (AC-002, AC-004).
  - **The fixture agent** prints its next line only after `y`, and the unknown program runs the same way (AC-005).
  - **The third session's changes** (directory, variable, background job) are invisible in the first. Output is never mixed, and the labels are "Terminal 1" to "Terminal 3" (AC-011).
  - **The idle close** returns `closed`, and no process of that session remains (AC-012).
  - **The second session's list entry** becomes `ended` with `{code: 3}`; an `input` to it returns `input-refused: ended`; it is never listed as running afterwards (AC-010).
  - **The tripwire `claude`** never ran.

#### SC-002: Faithful input, output and resize under load [Happy Path]
- **Target Surface:** the same as SC-001, plus a reference `@xterm/headless` emulator in the test that is fed exactly the bytes the client receives.
- **Precondition:** one authenticated client, two sessions (A, B), each running a fixture.
- **Steps:**
  1. In A, run `echo-bytes`, which records exact input bytes in raw mode. Send:
     - printable text and multi-byte and emoji text, split across two `input` messages inside a character;
     - Escape, Tab and the arrow and function keys in both cursor-key modes (the fixture switches DECCKM);
     - a bracketed paste and a plain paste;
     - a 1 MiB paste in 32 KiB messages.
  2. Run `sleep 30` and send `\x03`; then `cat` and send `\x04`; then `sleep 30`, send `\x1a`, then `fg`.
  3. In A, run `flood` (a finite 10 MiB stream with a checksum trailer) while acknowledging normally. During the flood, send keystrokes to B (`echo`) and time each echo; then send Ctrl-C to A.
  4. Resize A to 120×40, then send 100 sizes in a burst, ending at 90×25. Then send `0×0`, `-1×5`, `1.5×5`, `9999×9999` and a malformed size, each on a fresh connection.
- **Expected Result (Pass/Fail Oracle):**
  - **Input (AC-006):** the recorded input is byte-equal to what was sent, and the 1 MiB paste's checksum matches. SIGINT, end of input, suspension and resumption are each observed by the shell.
  - **Output (AC-007, AC-009):**
    - The 10 MiB stream arrives complete and in order (checksum).
    - The reference emulator's screen equals the expected final screen.
    - The server's retained memory for the session stays under its bound (measured from the session's counters).
    - B's echo latency p95 stays ≤ 50 ms during the flood.
    - The flood ends within 1 second of Ctrl-C.
  - **Resize (AC-008):**
    - The program reports the new size and counts a SIGWINCH.
    - The burst ends at 90×25 with at most 25 applications.
    - Each invalid size closes its connection, and the session's size is unchanged.

#### SC-003: Closing and ending: confirmation, hang-up, forced termination, detached processes [Edge Case]
- **Target Surface:** the same as SC-001; process enumeration by the test with `ps -t` and the fixtures' state files.
- **Precondition:** one authenticated client and four sessions:
  - S1 running `sleep 300` in the foreground;
  - S2 running `ignore-hup` (ignores SIGHUP and writes its state);
  - S3, an idle shell with a stopped job (`sleep 300`, then Ctrl-Z);
  - S4 running `detach` (forks into a new session and writes its process identifier).
- **Steps:**
  1. Close S1 with `confirmed: false`; then with `confirmed: true`.
  2. Close S2 and S3 with `confirmed: true`.
  3. Close S4 with `confirmed: true`.
  4. With the processes seam forcing an unreliable listing, request an unconfirmed close of a new idle session; then confirm it.
- **Expected Result (Pass/Fail Oracle):**
  - **Confirmation.** The unconfirmed close of S1 returns `needs-confirmation` and nothing changes. Confirmed, `sleep` received SIGHUP and the session is gone.
  - **Hang-up and forced termination.** S2's fixture recorded the SIGHUP, was force-killed after about 1 second, and the close returned `closed` only after it was gone. The stopped job in S3 received SIGHUP and SIGCONT and is gone.
  - **Nothing left behind.** After each close, `ps -t` for its terminal is empty and the registry reports no descriptor, timer or listener for the session (AC-012).
  - **The detached process.** S4's detached fixture **is still alive**, every other S4 process is gone, and the test kills the detached process itself (AC-018).
  - **An unreliable listing** gives `needs-confirmation`, and confirming then closes (AC-012, D-8).

#### SC-004: Reload, a lost channel and two pages: restoration and the active page [Edge Case]
- **Target Surface:** the same as SC-001 with two clients (P1, P2) acting as two pages of one browser profile, which share the stored capability, plus the reference emulator.
- **Precondition:** P1 authenticated. Session C runs `counter` (prints an increasing number every 100 ms). Session D runs `altscreen`, which enters the alternate screen, writes attributed text (24-bit color, bold, inverse), sets application cursor keys, bracketed paste and any-event mouse tracking, and positions the cursor, then idles. All of this is inside PD-5's restoration contract.
- **Steps:**
  1. Drop P1's connection without a close frame (as a crashed tab would). Wait 1 second. Reconnect, authenticate with the stored capability and attach C and D.
  2. Connect P2 with the same capability and attach both. Type into C from P2; then resize from P1 after an `activate`.
  3. Close P1. Close D from P2.
  4. Keep the channel down past the page's five reconnection attempts (simulated by the client), then connect again as after a manual reload.
- **Expected Result (Pass/Fail Oracle):**
  - **Restoration.** After each reconnection, the list holds C and D running and C's counter has advanced without a gap. D's snapshot replayed into a fresh reference emulator equals a reference emulator fed D's entire output since creation, compared on **exactly the restoration contract of PD-5**: screen cells and their listed attributes, the cursor position, the alternate-screen flag and the listed modes (AC-013). State outside the contract (for example a scroll region or the mouse encoding) is not compared and is not claimed.
  - **Two pages.** P2's input reaches C and its output reaches both pages; the size follows the most recent `activate`. Closing P1 changes no session, and D's end appears in P2's list (AC-014).
  - **History dropped.** With a tuning seam lowering scrollback to 10 lines, `truncated: true` appears once more than 10 lines have scrolled out.

#### SC-005: Every ending of Studio with live sessions, offline, leaving nothing [Offline / Cross-Cutting]
- **Target Surface:** the built `rdd studio --no-open` as a child process inside the loopback-only network block; a snapshot of the project tree (names, types, bytes, modes, modification times) before and after.
- **Precondition:** four live sessions (an idle shell, `ignore-hup`, a background job, `flood` held back by flow control). A sentinel secret was typed into one session and printed by another. The project is checked with and without `.git`, with a `git` tripwire on `PATH`.
- **Steps:**
  1. Send SIGINT; repeat the whole setup for SIGTERM and SIGHUP. In one SIGTERM run, send a creation request after the signal.
  2. Repeat the setup and send SIGTERM, then a second SIGTERM at once.
  3. Repeat the setup, inject a server failure through the seam, and observe.
  4. Repeat the setup, send SIGKILL, then launch Studio again for the same project.
  5. After every run, run `rdd validate`.
- **Expected Result (Pass/Fail Oracle):**
  - **Graceful endings (AC-015).** For each of SIGINT, SIGTERM and SIGHUP: exit 0 and `Studio stopped.` within 7 seconds. No process listed on any session's terminal remains, the port is free and the lock is gone. The creation request during shutdown is answered `shutting-down`.
  - **Second signal (AC-016).** The sessions are ended synchronously and no process remains except what the operating system hangs up.
  - **Injected failure (AC-016).** Exit 1, with the existing message form and no stack trace.
  - **SIGKILL (AC-017).** The idle shell observed the hang-up. The surviving `ignore-hup` received **no signal** from the second instance (its signal counter is unchanged). The second instance starts normally.
  - **The sentinel secret (AC-024)** appears in no stdout or stderr, in no file under the project, the temporary directory or the test home, and in no refusal text.
  - **The project and the CLI (AC-026).** The project tree is byte-identical apart from `.rdd/`'s modification time (as for Story 002). `rdd validate` gives the same result each time, and the `git` tripwire never ran.

#### SC-006: Nothing but the user's own page can reach a terminal [Guard]
- **Target Surface:** the instance's HTTP and WebSocket surface, through raw clients, plus a **recording server** on another loopback port.
- **Precondition:** an instance whose launch address client A uses. The recording server stands in for "another loopback listener that the browser sent a request to".
- **Steps:**
  1. Client A performs the launch exchange and records the `303`: the cookie and the `Location` with the claim ticket. **Before A redeems the ticket**, the recording server receives the cookie (sent as a browser would) and replays it to the instance on a fresh channel connection. It tries `claim` with no ticket, with a guessed ticket and with a well-formed ticket of another instance, then `auth` with nothing and with a guessed value, then `create`, `attach`, `input`, `resize` and `close`.
  2. A redeems its ticket and receives the capability. A second redemption of the same ticket follows, from A's session on another connection. A third connection redeems a fresh ticket after its 30-second expiry, with the clock injected through the seam.
  3. From valid connections: a malformed message, an unknown type, an oversize message, a foreign session id, a message flood and an `input` before `auth`.
  4. Another origin, another host, a `cross-site` fetch site and another instance's capability (a second instance in another project). Then A's capability after the instance restarts.
  5. Create sessions up to 16; send four creations for the last slot from two connections (serialized by the registry, so this is deterministic and runs once); close one and create again.
  6. With the terminal facility seam reporting unavailable (missing module, not permitted), connect and try to create.
- **Expected Result (Pass/Fail Oracle):**
  - **The replayed cookie (R-12 closed, no first-connection race, AC-020).** The replay, made **before** A's redemption, receives `hello` and observation messages but **no `capability` message**. Every `claim`, `auth` and terminal message gets `refused` and close 1008, and no process starts. A's later redemption still succeeds, which shows the replay neither claimed nor consumed anything.
  - **The ticket (AC-020).** It is redeemable once, only with its own session and only within 30 seconds. The second redemption and the expired one are refused. The ticket never equals or contains the launch credential, and the capability appears in no `Location`, address or cookie.
  - **Invalid messages (AC-019).** Each closes **only that connection**. A's sessions are unchanged, and no refusal names a count, label, id or state.
  - **Gate refusals (AC-019, AC-020).** Story 002's fixed refusals are unchanged (the same status codes and text), and the capability is refused.
  - **The session limit (AC-011).** Exactly 16 sessions exist; the extra creations answer `limit` and start nothing. Creation works again after a close.
  - **An unavailable facility (AC-025).** It answers `unavailable` with the reason class; the observation messages and the shutdown work as before.

### 7.4 Requirement to verification map (integration, unit, component and guard layers; SC above)

**Test files:**
- `apps/studio/test/`:
  - `terminal-shell.test.ts`, `terminal-boundary.test.ts`, `terminal-protocol.test.ts` and `terminal-capability.test.ts`;
  - real PTY: `terminal-session.test.ts`, `terminal-ending.test.ts`, `terminal-flow.test.ts` and `terminal-restore.test.ts`;
  - in-process server: `terminal-channel.test.ts`;
  - `terminal-lifecycle.test.ts`, `terminal-unavailable.test.ts` and `terminal-performance.test.ts`;
  - `page/terminals.test.ts`, `page/terminal-protocol.test.ts`, `page/terminal-flow.test.ts`, `page/terminal-render.test.tsx`, `page/terminal-send-paths.test.ts`, `page/palette.test.ts` and `page-bundle-csp.test.ts`;
  - the extended `boundary.test.ts`, `lifecycle.test.ts` and `page/connection.test.ts`;
  - `fixtures/terminal/*.mjs`, the fixture programs: `prompt-agent`, `echo-bytes`, `ignore-hup`, `detach`, `counter`, `flood`, `altscreen`, `query` and `stop-loop`.
- `apps/cli/test/`:
  - `studio-terminal-scenarios.test.ts` (SC-001 to SC-006);
  - the `studio.test.ts` help golden;
  - the fixture CLI's terminal seams (`RDD_FIXTURE_TERMINAL_SHELL`, `_FACILITY`, `_PROCESSES`, `_TUNING`).
- `tools/distribution/test/`:
  - `terminal-statement.test.ts`;
  - extensions of `third-party`, `inventory`, `policy`, `assembly` (vendored subset, closure), `installed-studio` (§7.5) and `boundary`.

| Requirement | Verification (beyond SC) |
|---|---|
| FR-001, AC-001 | `terminal-lifecycle` (no session after start, after `auth`, after a second connection); `page/terminals` (the empty state); SC-001 |
| FR-002, AC-002, AC-003 | `terminal-shell` (resolution order with an injected user database and filesystem; `SHELL` only as a fallback; each failure class; no path in messages); `terminal-session` (a login and interactive zsh and bash; canonical root through a link and a relative `--cwd`; first size; root removed means no spawn; unusable shell means the fallback or the reason class, and nothing left behind) |
| FR-003, AC-004 | `terminal-shell` (exactly the added variables; the locale rule across every combination of `LC_ALL`, `LC_CTYPE` and `LANG`); `terminal-session` (the sentinel and the scan of every value; with no UTF-8 locale, a multi-byte round trip) |
| FR-004, FR-021, AC-005, AC-023 | `boundary` (no agents import, no program name, no allow-list; the send-path rule); `page/terminal-send-paths` (the fake terminal port: only `onData` and the user actions send; query replies pass through `onData` only from the active page); SC-001 |
| FR-005, AC-006 | `terminal-protocol` (sizes, paste chunking, `input-refused`); `page/terminals` (refusal of an oversize paste); `terminal-session` (control characters through the line discipline); SC-002 |
| FR-006, AC-007 | `terminal-boundary` (UTF-8 and every escape class split at every offset; the carry-over limit); `terminal-restore` (attributes, scroll regions, the alternate screen, wide and combining characters against the reference); SC-002 |
| FR-007, AC-008 | `terminal-protocol` (limits, integers, coalescing at the 50 ms rule); `page/terminals` (the 100 ms coalescing; refit triggers become resize messages); SC-002 |
| FR-008, NFR-3, NFR-9, AC-009, AC-031, AC-034 | `terminal-flow` (each bound at, one below and one above its limit with deterministic counters; pause and resume; lagging after 5 s with an injected clock; snapshot resynchronization; an unauthenticated client reaches none of it); `terminal-lifecycle` (a stuck, crashing or flooding session leaves the heartbeat, other sessions, the gate and the shutdown within bounds; event-loop delay sampled once during the bounded flood ≤ 50 ms); the single memory check of PD-6 (one session at the maximum size, heap growth < 32 MiB, the value recorded) |
| FR-009, BR-7, AC-010 | `terminal-session` (exit code and signal name; ended state; no restart; input refused); `page/terminals` (the ended tab text and announcement) |
| FR-010, AC-011 | `terminal-lifecycle` (labels never reused; the limit; a race of 8 creations for the last slot); `page/terminals` (keyboard selection and close) |
| FR-011, FR-016, AC-012, AC-018 | `terminal-ending` (each step of PD-8 with injected listings; the idleness rule; a failed listing means confirmation; the re-check at close; a failed end reported and the tab kept; one observation test of `sleep 300 &` followed by `exit`, whose outcome sets the wording of the guarantee); SC-003 |
| FR-012, FR-013, AC-013, AC-014 | `terminal-restore` (snapshot equals reference on the PD-5 contract for a scripted corpus, including at a split point; the contract's list is itself asserted, so that a change in the library's coverage is noticed); `terminal-channel` (the active page; multiple attachments); SC-004 |
| FR-014, FR-015, AC-015 to AC-017 | `terminal-lifecycle` (owned as `terminals`, disposed first; `forceEndSync`; creation refused while shutting down); SC-005 |
| FR-017, BR-10, AC-019 | `terminal-protocol` (every shape refusal); `terminal-channel` (the gate first and unchanged for upgrades; no new route: the route table equals Story 003's); SC-006 |
| FR-018, BR-9, AC-020 (D-7) | `terminal-capability` (**issuance:** a ticket only from an accepted launch exchange, bound to that exchange's session, single-use, expiring at 30 s; the capability only in answer to a valid ticket, once; a session cookie alone never obtains it; digests only; **transport:** first message only, constant-time comparison, never in an address, cookie, header or log; **reconnect:** a new connection, a second connection with the same capability, refused after a restart and by another instance); `page/terminal-protocol` (the ticket read from the fragment and the fragment removed before rendering, never stored; storage under the one key, removal on stop, refusal or another instance, no other origin; the restart-needed text, including a reload before redemption); the `server` test of the `303` (the fragment's form, the cookie unchanged); SC-004, SC-006 |
| FR-019, AC-021 | `page/terminal-send-paths` and an xterm-adapter test with the fake terminal (`linkHandler` refuses `javascript:`, `data:` and `file:`, opens `http` and `https` with `noopener` and `noreferrer` on activation only; titles ignored; no clipboard addon loaded); `page/terminal-render` (the notice and identity are outside the terminal element); `boundary` (no OSC 52 handler, no `registerOscHandler` other than Studio's own); hostile output fed to the headless reference changes nothing outside its buffer |
| FR-020, FR-027, AC-022, AC-029 | `page/terminal-render` (the notice in the empty state and with terminals; no dismiss control); the `studio.test.ts` help golden; `terminal-statement` (the `studio-terminal` disclosure present once and equal to the page constant; BR-9's guarantees and non-guarantees present; no claim of sandbox or same-user protection) |
| FR-022, BR-8, AC-024 | `boundary` (no logging or writes in `terminal/`); `terminal-session` (an error carries no content); SC-005 |
| FR-023, AC-025 | `terminal-unavailable` (each reason class through the facility seam: platform, missing, not permitted, failed; nothing left behind; the page shows the unavailable state); SC-006 |
| FR-024, AC-026 | The CLI help golden (only the description changed); the CLI `boundary`; SC-005 |
| FR-025, NFR-1, NFR-5, NFR-8, NFR-10, AC-027 | `third-party`, `inventory`, `policy` and `assembly` (the vendored subset equals the locked files byte for byte; `spawn-helper` at 0755; closure complete; licenses; notices; no origin in the page); `boundary` (no Sandbox import); §7.5 |
| FR-026, NFR-6, AC-028 | `page/terminal-render` (roles, `aria-selected`, focus order, the status live region for states and none for output, the dialog's role); `page/palette` (the contrast thresholds); `page/terminals` (the focus-escape key mapping; reduced motion turns cursor blink off; zoom and visibility produce a refit). A real-browser check is optional. |
| NFR-2, AC-030 | `page-bundle-csp` (headers byte-equal to the recorded Story 002 values; the built bundle has no construct that `style-src 'self'` or `script-src 'self'` blocks; the transform's match counts); a real browser only by hand (R-1) |
| NFR-4, AC-032 | `terminal-performance`, one run each, values recorded in the implementation log: echo p95 ≤ 50 ms (200 keystrokes, idle machine); session readiness ≤ 1 s (spawn to the first output); grace about 1 s (900 to 1,500 ms); shutdown with four sessions ≤ 7 s; no input starvation (SC-002) |
| NFR-7, AC-033 | A harness guard in the shared terminal test helper: fails if `HOME` is not the test's temporary directory or a user start-up file exists there, if `PATH` contains no tripwire or the tripwire ran, or if the PTY or `/bin/ps` is missing (an explicit failure, never a skip) |

### 7.5 Installed-package verification (AC-027)

`verify-studio` gains **terminal checks**. They run in a copy of the initialized project, from the installed tarball, offline, inside the loopback-only block with its positive control, with no compiler involved and no install script run (the package has none). They use the tool's raw client:

1. Launch and authenticate (the capability arrives).
2. Create a session: `tty`, `pwd` (canonical root) and `stty size`.
3. Basic input: echo, and Ctrl-C of a `sleep`.
4. Resize, observed by `stty size`.
5. Close an idle session, then close one running `sleep` with confirmation; nothing remains on its terminal.
6. Check that `lib/node-pty/prebuilds/darwin-arm64/spawn-helper` is executable in the installation.
7. Check that no seam name is in the installed package.
8. Stop the instance and check what it leaves.

**Scope of the result.** This is recorded in `runs/studio.json` and bound to the digest. It is macOS arm64 with Node.js 24.22.2 only, and the statement says so. Node 20 and 22 and Linux are recorded as not run, continuing Story 002 D-11 (Linux has no terminal claim anyway).

### 7.6 Real-browser verification: optional now, an obligation for pre-release stabilization (D-11, PC-6)

Not a Story completion gate. Only on the Product Owner's explicit request, run once on the installed candidate in Safari and Chrome:
- the terminal renders with theme and 24-bit color, and the console shows no CSP violation;
- typing, paste, resize and zoom work;
- VoiceOver announces the states;
- light and dark appearance;
- the focus-escape key.

The result is recorded in `TEST-STATUS-by-hand.md`. It is not a condition of any AC, and no statement claim depends on it. Until it is performed, the check is an outstanding obligation recorded on `RB-002` and `Q-007` at Reconcile (§6.6).

**If it shows the transform unsuitable,** the PD-3 fallback procedure applies: a proposal to the Product Owner for `style-src` only, with `script-src` never weakened.

## 8. Delivery boundaries (for `/rdd-tasks`; not the task decomposition)

1. **Installed-package feasibility gate (PC-1).**
   - node-pty's subset is vendored into a **staged tarball** with `spawn-helper` at 0755.
   - That tarball is **installed offline**.
   - **From the installation**, node-pty loads under Node 24.22.2 and a login shell is started, resized, listed with `/bin/ps -t`, hung up and ended (§2.3's experiment, as a deterministic test).
   - The xterm.js transform is in place and the bundle guard passes.
   - The policy and inventory changes approved in PD-2 and PD-3 are applied.
   - **Stop condition:** a failure of node-pty from the installation returns to the Product Owner before Parent Slice 2. A failure of the transform triggers the PD-3 fallback procedure (a proposal; nothing changes without approval).
2. **Sessions on the server.** Shell and environment, the PTY, the headless emulator, boundaries, ending and enumeration, the registry, and lifecycle integration with the extended bound.
3. **Channel, capability and flow control.** The protocol, validation, rates, the launch-bound claim ticket and the capability, attachments, snapshots, acknowledgments and lagging; SC-006.
4. **Page terminal area.** Tabs, notice, states, confirmation, the xterm.js adapter, palettes and accessibility; SC-001 to SC-004 end to end through raw clients.
5. **Distribution, disclosure and installed verification.** Statement, disclosures, notices, the help text, `verify-studio` terminal checks; SC-005; the candidate's gates.

## 9. Risks and mitigations; Sandbox skipped

| Risk | Mitigation |
|---|---|
| **R-1** A browser may apply `style-src` to constructed stylesheets, which would break the transform in PD-3. The specification is silent; the exemption is widely relied on (for example by Lit) but not verified here. | The bundle guard proves no inline construct remains. Browser behavior is checked only by the optional by-hand check, an obligation for pre-release stabilization (PC-6), with no further investigation (PC-2). If the transform proves unsuitable, the `style-src`-only fallback is proposed for approval; `script-src` is never weakened. |
| **R-2** node-pty's prebuilt might fail to load or spawn from the staged package (not executed during planning, §2.3). Node 20 and 22 are unverified. | Parent Slice 1 gate with a stop condition. Node-API stability; Node 20 and 22 stated as not verified. |
| **R-3** `spawn-helper` is not executable as published (observed). | Packed at 0755 by the inventory; verified in the installation (§7.5). |
| **R-4** The output format of `/bin/ps -t` and its behavior when no process matches (exit 1) could be misread. | Strict parsing of `pid pgid stat`; exit 1 with empty output means "none"; any other failure means "unknown", which means confirmation (D-8) and, at ending, a retry and then `failed`. Tested with injected outputs. |
| **R-5** A hidden or throttled tab could stall a program through flow control. | Lagging after 5 s, then a snapshot (PD-6). |
| **R-6** Memory at maximum sizes across 16 sessions. | Corrected, qualified estimate (PD-6, about 200 MiB plus engine overhead in the theoretical worst case). Byte, count and rate bounds asserted. One single check, recorded. Never stated as a guarantee. |
| **R-7** Conservative idleness: shell plug-ins with helper processes always ask for confirmation. | Accepted under D-8. Stated in the knowledge. |
| **R-8** Revision 1's first-connection window. | **Removed by PD-4's redesign:** the capability is delivered only for a ticket bound to the launch exchange. The remaining residuals (a stolen launch address, as in Story 002; a dead ticket left in browser history) are disclosed. |
| **R-9** Process-group races in tests, as in RB-001. | Handshake files and state files, never sleeps or reading a PID file that may be empty; re-list and kill. |
| **R-10** xterm.js internals change. | Exact version pins. The transform's asserted match counts fail the build on any change. |
| **R-11** The page's xterm.js wiring is untested in a real DOM (PD-14). | A thin adapter behind a fake port; the by-hand check is optional; stated as a limit. |
| **R-12** (Story 002) Cookie transport across loopback ports. | Closed for terminals by PD-4. Remains for observation names, as already disclosed. |
| **R-13** Restoration covers less than "all active terminal modes" (PD-5). | An explicit contract; the oracle compares only the contract; Reconcile reports FR-012 as Partial with a proposed Issue. |
| **R-14** Processes left on a terminal after its shell exited by itself may no longer be listed (PD-8). | One observation test sets the wording; disclosed as surviving if so. |
| **R-15** A non-critical extreme edge case fails during Implement. | Documented, then a deferral to an Issue or a Release Blocker is proposed to the Product Owner (§7.0), with no prolonged investigation. |

**Sandbox is skipped by the Product Owner (PC-6).** No case is created under `apps/sandbox/`. R-1 stays open until the optional by-hand check, which is preserved as an obligation for pre-release stabilization (§6.6, §7.6). A failure found then triggers the PD-3 fallback procedure.

## 10. Decisions requested at approval of revision 2 (approved 2026-12-08)

**Already approved (revision 1, 2026-12-08), carried unchanged:** PD-1; PD-2 (PC-1); PD-3 with its fallback procedure (PC-2); PD-7; PD-9; PD-10 (now including the `claim` message and the launch redirect's fragment, which follow from PD-4); PD-11 to PD-14; Sandbox skipped (PC-6).

**Submitted again because their content changed:**

1. **PD-4 (D-7, PC-3).** The capability is delivered only for a **single-use claim ticket bound to the launch exchange**, carried in the `303` redirect's URL fragment (design A).
   - This is recommended over design (B), the ticket in a per-launch page body, and over (C), the capability in the fragment, which is rejected under FR-018.
   - Approving it means accepting that a **dead, single-use ticket** can appear in the browser's address for an instant and can remain in its history. If you prefer that no secret ever appear in an address, choose (B).
   - The first-connection race of revision 1 no longer exists.
2. **PD-5 (PC-5).** The explicit restoration contract and its known limits, including that **FR-012 is met only in part** and is reported as Partial at Reconcile, with a proposed Issue.
3. **PD-6 (PC-4).** The scrollback is reduced to 1,000 lines. A per-connection limit of 2 MiB on unacknowledged output and at most two snapshots in preparation are added. The memory figures are corrected and qualified as estimates, with one single check (heap growth under 32 MiB for one session at the maximum size).
4. **PD-8 (PC-5).** The cleanup guarantee is restated with its limits: processes outside the session's terminal; listing then signalling, which is not atomic; processes left after the shell exits by itself, whose wording is set by one observation test; uninterruptible processes reported as `failed`.

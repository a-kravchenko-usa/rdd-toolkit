# 002-studio-foundation — Technical Plan

**Revision 2, 2026-12-08. Approved by the Product Owner on 2026-12-08; Plan is `Completed`, Sandbox is `Skipped`.** Input: `01-spec.md` revision 2 (approved 2026-12-08: 34 FR, 43 AC, 10 BR, 9 NFR, 12 EC; decisions D-1 to D-11, clarifications C-1 to C-4).

**Revision history.**
- **Revision 1 (2026-12-08)** proposed decisions PD-1 to PD-8 and scenarios SC-001 to SC-006.
- **Product Owner approval (2026-12-08):** PD-1 to PD-8 approved, **explicitly accepting the platform limitation of PD-5 and the transient startup behavior of PD-7**; Sandbox skipped. Four technical clarifications were required before Plan completes, and a direction for R-9 was given:
  - **PC-1** Node's automatic HTTP responses, including `Expect: 100-continue`, cannot bypass the request security boundary (§4.3.1).
  - **PC-2** Collision prevention by per-port cookie names is distinguished from cookie transport, which is not isolated across ports; the remaining boundary is documented accurately (§4.4.1).
  - **PC-3** The lock file is opened and validated safely, including unexpected filesystem object types (§4.11).
  - **PC-4** One manual Safari and Chrome verification, explicitly authorized, is retained as **required before Story completion** (§7.6).
  - **R-9 direction:** Studio development takes priority. Migration verification (Story 001) is not resumed, and its final candidate is not required before implementing Studio. Shared distribution contract changes are coordinated without losing existing evidence or misrepresenting candidate-specific verification (§4.9.1, §9 R-9).
- **Revision 2** applies them. Decision and scenario identifiers are unchanged. The deterministic verification strategy and the subscription-resource constraints of spec §11 are preserved: no real-agent or model-calling run, no browser automation, no repetition of unaffected CLI verification.

No application source, configuration, contract, registry, test or Fundamental knowledge was changed while planning, and nothing was committed, pushed or published. Only this plan and the Story hub were written. Three throwaway platform experiments ran in the session scratchpad outside the repository (§2).

**Context loaded.** The Story hub, `01-spec.md` and `research-notes.md`; `AGENTS.md`; `DEVELOPMENT_METHODOLOGY.md` (Product Methodology integration); `TEST_METHODOLOGY.md` (whole); `tests/README.md` (whole); `PRODUCT_METHODOLOGY.md` (heading only: no obligation applies); the v2 hub, `ISSUES.md` (`Q-003`, `Q-006`, neither applies; no Known Behavior decision exists) and `RELEASE-BLOCKERS.md` (empty). Fundamental: `README.md`, `product/cli.md`, `product/distribution.md`, `product/project-validation.md` (findings and `.rdd/` rules), `product/methodology-updates.md` (coordination state), `product/agent-integrations.md` (signals and lifecycle), `technical/distribution.md`, `technical/workspace-architecture.md`, `technical/build-and-tooling.md`, `testing/test-infrastructure.md`. Code: `apps/cli/src/main.ts`, `run.ts`, `command.ts` (signal and stream wiring), `apps/cli/src/commands/validate-output.ts` (`display`), `update-output.ts` (shared messages), `apps/studio/*`, `apps/sandbox/package.json`, `tools/distribution/contract/*` (inventory: 98 entries in 7 components today, policies, statement, disclosures), `tools/distribution/src/isolation.ts` (the network-block profile). Recorded evidence: `tests/status/TEST-STATUS.md` rows of `apps/cli`, `apps/studio`, `packages/core`, `tools/distribution` and `tests/status/FLAKY.md` (§7.2). There are no Show-Runner profiles, so there is no brief and no Show-Runner review.

---

## 1. Summary

`rdd studio` is a new CLI command whose behavior lives in `@rdd-toolkit/studio`: a Node standard HTTP server with `ws` for the live channel (PD-1), bound to `127.0.0.1` only, guarded by one request gate that every HTTP request and every WebSocket upgrade passes before anything else (Host, then Origin, then fetch metadata, then the credential), serving a prebuilt React/TypeScript/Vite page from an in-memory table of its own built files. One instance per project is enforced by a **kernel lock** on the project-local file `.rdd/studio.lock`, which the operating system releases when the process ends in any way, including SIGKILL (PD-2). A single-use launch credential is exchanged for a per-instance, per-port `HttpOnly; SameSite=Strict` session cookie. Every resource the instance creates is registered with one **owned-resources registry** that every ending path (graceful, second signal, failure after start) runs. The CLI gains an opt-in lifecycle flag for SIGHUP routing and output-loss tolerance, so that no unchanged command changes behavior (PD-6). The package gains the built server and page, a byte-identical vendored `ws` and a third-party notices file (PD-3); its statement says what was verified for the new candidate (macOS, one Node version) and that the multi-Node and Linux runs were not repeated (PD-8).

Verification is automated and deterministic: unit and guard tests for the gate, session, claim, assets and page logic; in-process server tests with raw HTTP and WebSocket clients; child-process tests of the built `rdd` and of the test-only fixture CLI with a test opener and pause points; six behavioral scenarios (§7.3); and installed-package tests on macOS. No test opens a real browser. **One manual check in Safari and Chrome is required before the Story completes**, and runs once, on the installed final candidate, only after the Product Owner explicitly authorizes it (PC-4, §7.6).

**Sandbox: skipped** by the Product Owner (2026-12-08). The page has two pieces of content (project identity and connection state) and no interaction flow to explore; its states are fixed by FR-024, FR-025 and AC-033.

## 2. Planning evidence (verified 2026-12-08)

| Fact | Evidence | Consequence |
|---|---|---|
| Node exposes no `O_EXLOCK` constant, but passes a raw numeric flag through to `open(2)`. On macOS, `open(path, O_RDWR\|O_CREAT\|O_NOFOLLOW\|O_NONBLOCK\|0x20)` from a second process fails with `EAGAIN` while the first holds it, and succeeds immediately after the first is killed with SIGKILL. `fstat` of the descriptor and `stat` of the path agree after acquisition. | Scratchpad experiment with two Node 24.22.2 processes (`hold.mjs`), outside the repository. | PD-2: the lock is kernel state tied to the process's life, not a record. A leftover file is never mistaken for a running instance, and no process identity or port is consulted. |
| On macOS, Node's `listen({host: "127.0.0.1", port: N})` **succeeds** while another process listens on `0.0.0.0:N` or `[::]:N`. It fails with `EADDRINUSE` only when another process holds `127.0.0.1:N`. | Scratchpad experiment (`bind.mjs`), three cases. | PD-5 (EC-2): a wildcard occupant cannot be detected by binding. This is a platform limit to disclose, not something to work around with a non-loopback probe, which NFR-1 forbids. |
| The CLI's `handlesInterruption` routes SIGINT and SIGTERM to an `AbortSignal`, ends the process at once on a second signal, and keeps a command's own exit code if it completes. SIGHUP is routed by no mode. On `EPIPE` of stdout or stderr the process exits at once. | `apps/cli/src/main.ts`. | PD-6: Studio needs SIGHUP routed and output loss tolerated (EC-7). Both are added behind an opt-in flag, so unchanged commands keep their behavior. |
| The shipped tarball has 98 entries in 7 components (`cli`, `core`, `agents`, `schemas`, `methodology`, `documentation`, `package-metadata-and-legal`). Policy `no-runtime-dependencies` has an empty allow list. The network-block profile is `(version 1)(allow default)(deny network*)`, which also blocks loopback. | `tools/distribution/contract/inventory.json`, `policy.json`, `src/isolation.ts`. | PD-3 and PD-8; §4.9. Story 001 is changing the same contract concurrently (§9 R-9). |
| `rdd validate` reports only `init-<16 hex>.tmp` among `.rdd/` entries; `.rdd/update.lock` is project-local state it does not report. | `product/project-validation.md`, `product/methodology-updates.md`. | `.rdd/studio.lock` adds no finding (verified by AC-039 tests, not assumed). |
| `ws` is not installed in the repository. React 19.3.1, React DOM 19.3.1, Vite 8.4.1 and `@vitejs/plugin-react` 6.3.1 are installed (Sandbox). | `npm ls`. | One new third-party package (`ws`) and its types are installed at implementation, once, from the registry (a development-time action). The page reuses the installed React and Vite versions. |
| Node 24.22.2's `http` server with only a `request` listener: a request with `Expect: 100-continue` receives **`HTTP/1.1 100 Continue` before the `request` listener runs**; another `Expect` value receives an automatic `417`; malformed input receives an automatic `400`; `CONNECT` closes the connection with no response. | Scratchpad experiment (`expect.mjs`), raw TCP client. | PC-1: every automatic responder is replaced by a listener that runs the gate or the fixed refusal (§4.3.1). |
| The repository's distributed methodology is `2.1.0` (Story 001's, committed in `6714cce` while its real-agent acceptance is not complete). | `packages/methodology/manifest.json`, `git log`. | R-9: a Studio candidate bundles it; Story 002's evidence and statement must not present it as migration-verified (§4.9.1). |
| `display` (escaping of filesystem-derived values on one line) lives in `apps/cli/src/commands/validate-output.ts`. The not-initialized message is a shared constant in the CLI output modules. | Source. | The Studio output module reuses both and adds no new escaping. |

## 3. Plan decisions for Product Owner approval

### PD-1 Server: the Node standard HTTP server plus `ws`, not Fastify (spec §11, D-1)

| Criterion (spec §11) | Fastify 5 + `@fastify/websocket` + `@fastify/static` | `node:http` + `ws` 8 |
|---|---|---|
| Host, Origin and credential enforced before **any** other handling, for every route and every upgrade | Possible with an `onRequest` hook, which also runs before the upgrade. But the framework's own 404, content-type parsing, error handler and static plugin each produce responses, and every one has to be shown to pass the hook. | Direct: the `request` and `upgrade` events call one gate function first. Nothing else answers a request. Parser-level errors are answered through `clientError` with the same fixed refusal. |
| Containment of static serving | `@fastify/static` resolves request paths against a root (encodings, dotfiles, links), so its configuration has to be audited. | No path resolution at all: an in-memory table built at startup from the page's own built files, looked up by exact request path. Traversal is impossible by construction (§4.5). |
| Connection limits, timeouts, graceful close | Through options of the underlying server. | `maxHeaderSize`, `headersTimeout`, `requestTimeout`, `keepAliveTimeout`, `maxConnections`, `closeIdleConnections`, `closeAllConnections`; `ws` `maxPayload`, `perMessageDeflate: false`, `terminate`. |
| Node range `^20.19.0 \|\| >=22.12.0` | Fastify 5 supports Node 20 and later. | Built in; `ws` declares Node 10 or later. |
| Footprint and license inside the one offline tarball | About 25 packages (pino, avvio, find-my-way, the ajv compilers that generate code, and others), about 3.6 MB unpacked, all MIT. A bundler would be needed, and the license and security review grows. | One package, `ws` (MIT, no runtime dependency, about 155 KB), vendored byte for byte. Its optional native add-ons are not shipped. |
| Testability with raw clients | Good. | Good. The gate is a pure function, unit-testable without a socket. |

**Recommendation: `node:http` + `ws`.** The surface is three endpoints and static files. Fastify's value (routing, schema validation, a plugin ecosystem) is not needed, and its cost is to prove that a framework's own responders cannot bypass the gate, plus a roughly 25-package review inside the tarball. Writing a WebSocket implementation of our own is rejected: the channel later carries a terminal, and a well-reviewed framing implementation is worth one dependency. `ws` is used only as a server (`WebSocketServer` with `noServer: true`); the guard forbids its client class in Studio sources (§4.10).

### PD-2 One instance per project: a kernel lock on `.rdd/studio.lock` (FR-008 to FR-012, BR-6, BR-7)

- **Claim (Phase B step 1).** Open `.rdd/studio.lock` with `O_RDWR | O_CREAT | O_NOFOLLOW | O_NONBLOCK | O_EXLOCK` (raw value `0x20` on macOS) and mode `0600`. Success means this process holds the kernel lock. Then check that `fstat(fd)` and `lstat(path)` name the same device and inode and that the entry is a regular file. If not, the file was replaced or unlinked between open and lock: close it and retry, at most 3 attempts, after which FR-012 applies. Node's `open` sets close-on-exec, so no child process (the opener) inherits the lock. A test proves this (§7.4).
- **`EAGAIN`: a live instance (or a launch in its Phase B) holds the lock.** That is evidence of a live process, not of a record. The launch reads the file without locking (at most 4 KiB, `O_RDONLY | O_NOFOLLOW`), parses `{"format":1,"pid":…,"address":…}`, and fails per FR-008 (exit 1). It never signals anyone (BR-7). For the transient case where the address is not yet written, see PD-7.
- **Record.** Right after the lock: `{"format":1,"pid":<pid>}`. After the bind: the same with `"address":"http://127.0.0.1:<port>/"`, written through the locked descriptor (truncate, then write). It never contains the credential, the session or the project path (FR-018).
- **Stale state (FR-010, AC-015).** After SIGKILL, a crash or a power loss the file remains, unlocked. The next launch opens it and acquires the lock; the record's process identifier and port are never consulted for the decision. EC-12 (a reused process identifier) cannot mislead the claim.
- **Release.** On every cooperative ending: `lstat(path)` names our device and inode, then `unlink`, then `close`. Unlinking while still holding the lock, together with the post-open inode check, closes the classic unlink race: a launch that opened the old inode finds after acquiring it that the path no longer names it, and retries. A second-signal ending runs the same release synchronously in the forced-ending listener (PD-6, §4.6).
- **Failure to establish (FR-012, AC-017).** Any other error (`EACCES`, `EROFS`, `ELOOP` for a link, `ENOTSUP` on a filesystem without `flock` semantics, a non-regular entry, three failed inode checks) refuses the start with a reason, after rollback.
- **Platform.** The flag is macOS-specific: on Linux `0x20` is not a lock flag and would be silently ignored. On any platform other than `darwin` the claim therefore **fails closed** ("exclusive access is supported only on macOS"). This matches NFR-5. `--help` and usage errors work everywhere (the Linux container cases in §4.9).
- **Path constant.** Core exports `STUDIO_LOCK_PATH = ".rdd/studio.lock"`, following `COORDINATION_STATE_PATH`, so that `.rdd` stays Core knowledge. Core does no Studio I/O; the claim module is in `@rdd-toolkit/studio`.
- **Alternatives rejected:** a record with process-identifier and port liveness (cannot tell an unrelated process from an instance, FR-010 and EC-12); a Unix-domain socket as liveness evidence (macOS limits socket paths to 104 bytes, which deep project paths exceed, and safe removal of a stale socket needs compare-and-swap semantics that POSIX names do not offer); a liveness endpoint on the HTTP server (a request without the credential would contradict FR-018 and FR-022); heartbeats by modification time (a suspended instance, EC-5, would be taken for stale and a second one started).

### PD-3 Third-party code in the package (FR-032, NFR-8; the cost accepted with D-11)

- **`ws`** (the exact version is pinned at installation and in the lockfile, 8.23.x expected) is **vendored byte for byte** under `lib/ws/`: `index.js`, `wrapper.mjs`, `lib/*.js`, its own `package.json` (no `type`, so its `.js` files stay CommonJS under the package's ESM root) and `LICENSE`. The rewrite of import specifiers maps the bare specifier `ws` to the relative path of `lib/ws/wrapper.mjs`. The package's `package.json` still declares **no dependency** and **no script**.
- **React, React DOM and their runtime dependency `scheduler`** (MIT) are **bundled into the page asset** by Vite at build time. They exist in the package only inside `studio.js`.
- **`THIRD-PARTY-NOTICES.md`** at the package root holds the name, version, copyright and MIT license text of each shipped third-party component, as the MIT license requires.
- **Contract changes:** a new policy, `vendored-third-party-code`, whose allow list names exactly `ws@<version>` (vendored) and `react@19.3.1`, `react-dom@19.3.1`, `scheduler@<version>` (bundled); `no-native-modules` and `no-install-scripts` keep their empty allow lists (the optional native add-ons of `ws` are not shipped). New inventory components `studio` and `ws` and an entry for the notices file. The exclusion "Studio (no placeholder)" is replaced by "Studio sources, tests, configuration and Vite tooling". **The Product Owner reviews the resulting inventory at implementation (PA-1, §8),** as spec §12 anticipates.

### PD-4 Opening the browser: `/usr/bin/open <launch address>` (FR-013, FR-015; spec §11 residual)

- One `execFile("/usr/bin/open", [launchAddress])` with no shell, the environment unchanged, `stdio: "ignore"`, never waited on before the run continues, and registered as an owned resource. If it has not exited after 10 s it is sent SIGTERM and released; at shutdown it is ended. A missing executable, a non-zero exit, a signal or the time limit is reported in one line, and the launch address is printed (FR-015). On a platform other than macOS the opener reports "not available on this platform" without running anything.
- **Exposure evaluated (spec §11).** The address is visible in the process list for the life of `open` (normally tens of milliseconds). The alternative of passing it on standard input to `osascript -` (`open location …`) keeps it out of the arguments, but adds AppleScript, possible privacy prompts and behavior that cannot be verified without a real user session. **Recommendation: keep `open` and state the residual under BR-10**, bounded by single use (D-10): if someone else uses the address first, the browser's launch visibly fails and the user restarts.

### PD-5 Ports held on all interfaces (EC-2, FR-007, AC-009): a disclosed platform limit, not a detected conflict

On macOS a program listening on `0.0.0.0:N` or `[::]:N` does not prevent Studio's bind to `127.0.0.1:N` (§2). Loopback clients of that program then reach Studio instead, which "disturbs the occupant" in the sense of FR-007. The only ways to detect it are binding to a wildcard address (forbidden by FR-005) or connecting to a non-loopback address of the machine (forbidden by NFR-1). **Recommendation:** treat it as the platform behavior EC-2 anticipates. AC-009's clause "where the platform allows it" is verified as **not detectable on macOS** by a characterization test that asserts the documented outcome. `rdd studio --help` and the product knowledge (FR-034) say that a port held by another program on all interfaces is not detected on macOS. This affects only an explicit `--port`; the default operating-system-assigned port is unaffected. **Needs acknowledgment.**

### PD-6 CLI lifecycle extension: an opt-in flag; SIGHUP before serving exits 130 (FR-026, FR-027, FR-033, EC-7)

- A new command-definition property, `foregroundService: true`, valid only with `handlesInterruption` (registration error otherwise). For such a command `runMain`: (a) routes **SIGHUP** like SIGINT and SIGTERM to the command's abort signal, with the signal name as the abort reason; (b) on `EPIPE` or another error of stdout or stderr **stops writing to that stream** instead of exiting (EC-7); (c) keeps the second-signal rule (end at once), but first calls, synchronously, the listeners the command registered through a new context function `onForcedEnding(listener)`. This is needed because a second SIGTERM re-raises the signal with its listeners removed, so Node's `exit` handlers would not run. Only `studio` declares the flag. Every other command's behavior is unchanged, and the existing interruption tests stay as they are.
- `CommandInterrupted` accepts `"SIGHUP"`. **An interruption by SIGHUP before serving ends with exit 130** and the message `Studio was not started: the run was interrupted (SIGHUP)`. SIGINT also ends with 130; SIGTERM ends in termination by SIGTERM, as the contract already does. No exit code is added, and termination by SIGHUP is not introduced. A second SIGHUP ends at once with 130.

### PD-7 A second launch during the first one's start (FR-008, AC-011)

Between its claim and its bind, a launch holds the lock but has no address yet. A second launch in that window cannot name an address that does not exist. **Recommendation:** it fails the same way (exit 1, starts nothing) and says `Studio is already starting for this project (process <pid>)`. With an address present it says `Studio is already running for this project at http://127.0.0.1:<port>/ (process <pid>)`. If the record cannot be read or parsed: `Studio is already running or starting for this project`. There is no waiting and no polling. AC-011, AC-012 and AC-013 are verified against a serving instance, where the address is always present. **Needs acknowledgment** as the reading of FR-008 in that transient window.

### PD-8 The package statement for the candidate that contains Studio (FR-032, FR-034, AC-041, AC-043; D-11)

The consistency gate binds every claim to evidence for the exact tarball digest. Under D-11 only the macOS run under one Node version (24.22.2) is repeated for the new candidate, so the statement claims exactly that, for the CLI matrix and Studio alike. The `multi-node` and `linux` gates are **not run** for this candidate, and the statement says so in a new canonical claim form: `not re-run for this candidate`, with its own required disclosure. The isolation claim of the macOS run changes to its loopback-permitting form: "no connection to any non-loopback address" (E4, with a positive control that shows non-loopback blocked and loopback permitted). New required disclosures: the Studio guarantees and non-guarantees of BR-10, including the cookie-transport path of §4.4.1 (FR-034); the browsers checked by hand on this tarball (§7.6); PD-5; and the bundled methodology's verification scope (§4.9.1). The tooling changes this implies are in §4.9. The tooling stays backward compatible, so a later candidate with full `multi-node` and `linux` evidence still passes (§4.9.1).

## 4. Architectural & Domain Changes

### 4.1 Change map

| Workspace | Change |
|---|---|
| `apps/studio` (`@rdd-toolkit/studio`) | From placeholder to product: `src/server/**` (Node, compiled by `tsc` to `dist/server/`) and `src/page/**` (React, built by Vite to `dist/page/`). Public entry `runStudio(request)` and its types; keeps `packageName`. Dependencies: `@rdd-toolkit/core`, `ws` (runtime), `react` and `react-dom` (page build input), dev: `vite`, `@vitejs/plugin-react`, `@types/ws`, `@types/react`, `@types/react-dom`. Scripts: `build` = `tsc -p tsconfig.build.json && vite build`; `typecheck` covers both programs (`tsconfig.json` for the server and tests, `tsconfig.page.json` for the page with DOM libraries and `jsx`). |
| `apps/cli` | `commands/studio.ts` (`createStudioCommand({ run?, opener?, seams? })`), `commands/studio-output.ts` (pure message functions), registration in `builtInCommands`, the `foregroundService` flag in `command.ts`, `run.ts` and `main.ts` (PD-6). New dependency `@rdd-toolkit/studio`. The CLI still imports no network or child-process module itself. |
| `packages/core` | Export `STUDIO_LOCK_PATH`. Nothing else. |
| `tools/distribution` | Inventory, policy, exclusions, descriptor (vendored map), specifier rewrite, page build in the staging area, closure rules for the vendored component, the statement vocabulary and consistency rules (PD-8), the loopback-permitting isolation profile, installed-package cases and the Studio installed tests (§4.9). |
| `apps/cli/test/fixtures/test-cli.mjs` | Test-only `studio-paused` and `studio-seams` commands (§7.4). Not shipped. |

Dependency graph after the change: `cli` → `core`, `agents`, `studio`; `studio` → `core`. Nothing depends on `sandbox`.

### 4.2 Startup: phases and the transaction (FR-003, BR-8, C-2)

**Phase A (no effects), in the CLI handler:** (1) argument analysis, including `--port` syntax: `^[1-9][0-9]{0,4}$` and at most 65535. Leading zeros are refused as a prefix, which is the plan's reading of FR-004. (2) `resolveWorkingDirectory` (already done by the CLI host). (3) `readProjectManifest(root)`: not initialized or unusable, with the existing wording shared with `rdd agent` and `rdd validate`. A failure here has touched nothing.

**Phase B (transaction), in `runStudio`.** Each step pushes its undo onto the owned-resources registry before the next step starts:

| Step | Effect | Undo |
|---|---|---|
| B1 claim | lock held, record `{pid}` written | unlink under lock, close |
| B2 bind | `listen({host: "127.0.0.1", port: N or 0})`; port read from `server.address()` | `server.close()` and `closeAllConnections()` |
| B3 ready | record updated with the address; output printed (FR-014) | (covered by B1 and B2) |
| B4 open | opener started unless `--no-open` | end the opener process |

The abort signal is checked before B1, between B1 and B2, between B2 and B3, and before B4. An abort, or a failure at any step, runs the registry in reverse and ends as an interruption (exit 130 or SIGTERM) or as the step's failure (exit 1). FR-007 applies to a bind failure (`EADDRINUSE`, `EACCES`, `EADDRNOTAVAIL`, anything else): the message names the port, or for an automatic port says that none could be obtained. AC-010 (a conflict between selection and the bind) is produced deterministically by occupying `127.0.0.1:N` at the pause point after B1.

### 4.3 The request gate (FR-016 to FR-018, FR-020, FR-023, BR-3)

One pure function, `gate(request, instance) → accept | refuse(status)`, called first by both the `request` handler and the `upgrade` handler. Its checks, in order, each failing closed:

1. **Host.** Exactly one `Host` header in `rawHeaders` (case-insensitive count), byte-equal to `127.0.0.1:<port>`. Nothing else is accepted: no `localhost`, no `[::1]` (not bound), no trailing dot or case variant. EC-1: the instance accepts only the printed name.
2. **Origin.** If an `Origin` header is present (at most one, otherwise refused), it must equal `http://127.0.0.1:<port>`. For an upgrade it is required. `null` and anything else are refused (C-1).
3. **Fetch metadata (defense in depth, FR-020/FR-021).** If `Sec-Fetch-Site` is present it must be `same-origin` or `none`. `same-site` (another port of `127.0.0.1`, that is another instance's page) and `cross-site` are refused.
4. **Body.** A request with `Transfer-Encoding` or a `Content-Length` other than `0` is refused before any body is read (no endpoint takes a body).
5. **Credential.** The path `/launch` with `GET` and a query of exactly `key=<credential>`: the launch credential, compared in constant time over SHA-256 digests, and still unused. On success it is marked used, a session is created, and the response is `303 See Other` to `/` with `Set-Cookie`. Every other request must carry this instance's session cookie, compared in constant time.
6. Only after acceptance are the route and method resolved: unknown path is 404, wrong method 405. An unauthenticated client therefore cannot distinguish routes.

Every refusal has the same fixed `text/plain` body (`This request was refused. Open the address printed by "rdd studio" in the project.`, final text in the output goldens) and the hardening headers. Only the status differs: 403 for checks 1 to 3 and 5, 413 for 4, 404, 405, and 503 when the WebSocket client limit is reached (§4.5); the error statuses of §4.3.1 use the same body. Nothing names the project, a path, a version, the check that failed or a credential. Refused upgrades are answered with an HTTP status and never switch protocols.

#### 4.3.1 Node's automatic responses cannot bypass the boundary (PC-1)

Node's HTTP server answers some requests by itself, before or instead of the `request` listener. Verified on Node 24.22.2 (§2): `Expect: 100-continue` receives `100 Continue` **before** the `request` listener runs. Each automatic responder is therefore taken over by a Studio listener, so that **no byte is written to a client before the gate has run, except the fixed refusal**:

| Node's behavior without a listener | Studio's listener |
|---|---|
| `Expect: 100-continue`: an automatic interim `100 Continue`, then the `request` event | `checkContinue` is registered and runs the same handler as `request`, gate first. No endpoint accepts a body (gate check 4), so the outcome is always a final refusal. `writeContinue()` is never called (guarded), so **no interim response is ever sent**, authenticated or not. |
| Any other `Expect` value: an automatic `417` | `checkExpectation` runs the gate, then answers `417` with the fixed body. |
| Malformed request line or headers, headers over `maxHeaderSize`, header or request timeout: automatic `400`, `431` or `408` through `clientError` | `clientError` writes the fixed body with that status and the hardening headers, if the socket is writable and nothing was written yet, then destroys the socket. Input is never echoed. |
| `CONNECT`: connection closed | `connect` writes the fixed refusal (403) and destroys the socket. |
| `Upgrade` requests | The `upgrade` listener of §4.8 (gate first). An `Upgrade` other than `websocket` (for example `h2c`) is refused after the gate. |
| `ws`'s own handshake refusals (`handleUpgrade` writes `400` with an explanatory text for a bad `Sec-WebSocket-Key` or version) | Studio validates the handshake after the gate and before `handleUpgrade`: method `GET`, `Upgrade: websocket`, `Connection` containing `upgrade`, `Sec-WebSocket-Version: 13`, a `Sec-WebSocket-Key` that decodes to 16 bytes. A failure is answered with the fixed refusal, so `ws` never writes a response of its own. As a backstop, a `wsClientError` listener (which also suppresses `ws`'s own response) writes the fixed refusal. |
| `server.maxConnections` exceeded: the socket is destroyed with no response | Accepted: a closed connection reveals nothing. |
| Automatic headers on Studio's own responses (`Date`, `Connection`, `Keep-Alive`) | Carry no project or instance data. `node:http` adds no `Server` or `X-Powered-By`; Studio sets `Content-Length` explicitly. |
| Keep-alive and pipelining | Every request on a connection passes the gate on its own; no authentication state is kept per connection. |

Parser options are set explicitly and asserted: `insecureHTTPParser: false`, `joinDuplicateHeaders: false`, `requireHostHeader: true`. Only `http.createServer` is used: no HTTP/2, no TLS. A Studio guard asserts that the server's request-entry listeners are exactly `request`, `checkContinue`, `checkExpectation`, `clientError`, `connect` and `upgrade`, plus the lifecycle events `listening`, `error` and `close`, and that `writeContinue`, `writeProcessing` and `writeEarlyHints` appear in no Studio source. Raw-TCP tests in `server.test.ts` (§7.4) assert the bytes actually received.

### 4.4 Credential and session (FR-018, FR-019, FR-020, D-10)

- **Launch credential:** 32 bytes from `crypto.randomBytes`, base64url (256 bits), generated in B3, held only in memory (its SHA-256 for comparison). It appears only in the launch address `http://127.0.0.1:<port>/launch?key=<credential>`, which is printed only with `--no-open` or after a failed open, and handed to the opener otherwise. Single use.
- **Session:** a second 256-bit value, created at the successful launch, held in memory as a digest. Cookie `rdd-studio-<port>=<value>; Path=/; HttpOnly; SameSite=Strict`, with no `Domain`, no `Max-Age` (a browser-session cookie) and no `Secure` (plain HTTP on loopback). **A per-port cookie name**, because cookies ignore ports: two instances on one host never overwrite each other (FR-020). Another instance's cookie, and an earlier instance's cookie on a reused port (EC-4), fail the comparison and are refused. Several tabs share the session (EC-6).
- **Leak paths closed:** the 303 replaces the address, so the page never shows the credential; `Referrer-Policy: no-referrer`; `HttpOnly` keeps the session from scripts; `SameSite=Strict` keeps it off cross-site requests; nothing is logged. The launch address can remain in browser history, harmless after its single use (BR-10).

#### 4.4.1 Cookie names prevent collisions; they do not isolate transport (PC-2)

- **What the per-port name does (collision prevention).** Cookies are scoped by host, not by port (RFC 6265 §8.5). With one name per port, a `Set-Cookie` from the instance on port A never replaces or invalidates the session of the instance on port B. Each instance reads only its own name. A stale cookie of an earlier instance on a reused port is only a value that fails the comparison (EC-4). This is what FR-020 needs.
- **What it does not do (transport isolation).** Whenever the browser sends a request to **any** port of `127.0.0.1`, it attaches **every** Studio session cookie of that profile, provided the request is same-site (initiated by a page of any `127.0.0.1` port) or a navigation the user starts directly (typed, bookmarked, opened from the terminal). `SameSite=Strict` withholds them only from requests that other sites start.
- **Consequences.**
  - A genuine Studio instance receives other instances' session values. It parses only its own cookie name and never stores, logs, echoes or compares any other value (guard and test, §7.4).
  - **Any other program listening on a loopback port that receives such a request can obtain these session values.** Examples: a local development server, or a program of another local user on the same machine, that the user opens in that browser. It can then **replay a session from outside the browser**. A non-browser client can send `Host: 127.0.0.1:<port>`, the cookie, and either no `Origin` (plain HTTP) or the instance's own `Origin` (WebSocket); both pass the gate, which by design cannot tell such a client from the browser. Holding the session is sufficient to use the instance until it ends.
  - What still holds: web pages of other sites cannot make the browser attach the session (`SameSite=Strict`), and cannot use it through the browser (`Origin` and fetch-metadata checks); a page of another instance or of any other `127.0.0.1` port cannot use it through the browser (its `Origin` and `Sec-Fetch-Site: same-site` are refused); hosts other than the machine cannot connect; a local program that is never sent a request by the browser cannot obtain it.
- **Accurate boundary (FR-034, AC-043).** BR-10 already makes holding the session sufficient. The disclosure `studio-guarantees` (statement) and the product knowledge reconciled from this Story **state this transport path explicitly** as a non-guarantee: *a program that listens on a loopback port and receives a request from the browser in which a Studio session exists can obtain that session and use the instance until it ends.* In this Story the instance exposes only the project's identity and the connection state. The consequence grows when a later Story adds a terminal (R-12).
- **Hardening considered and not adopted in this Story** (each would change approved requirements): a session cookie restricted by `Path` to an unguessable per-instance prefix (changes the printed address form of FR-005 and FR-014); a second factor held by the page's script, scoped per origin (contradicts FR-019, "not reachable by the page's scripts"); a hostname per instance (FR-005 requires a loopback literal). They are recorded as input to the Story that adds the terminal (R-12).

### 4.5 Routes, assets, hardening and bounds (FR-021, FR-022, NFR-3)

| Route | Method | Answer |
|---|---|---|
| `/launch?key=…` | GET | 303 to `/` with the session (gate step 5) |
| `/` | GET | `index.html` |
| `/assets/studio.js`, `/assets/studio.css` (fixed names, §4.7) | GET | the asset |
| `/api/project` | GET | `{"name": <directory name>, "root": <canonical root>, "instance": <random 64-bit id>}` from the instance's own launch-time values (FR-024). Nothing from the request is used. |
| `/api/channel` | GET + upgrade | the live channel (§4.8) |

- **Assets:** at startup, the files of `dist/page/` (resolved from the server module's own URL, so the same code works in the repository and in the package) are listed once, non-recursively per directory, with `lstat`. Only regular files are loaded into an in-memory table keyed by their exact URL path; symbolic links and anything else are ignored. A request path is looked up byte for byte without decoding, so `%2e%2e`, `%2f`, backslashes, NUL and `..` simply do not match (AC-030). No directory listing exists. No project path is ever opened by the server: the only project file Studio touches is `.rdd/studio.lock`, and Core reads the manifest in Phase A.
- **Headers on every response:** `Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self' ws://127.0.0.1:<port>; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cross-Origin-Resource-Policy: same-origin`, `Cross-Origin-Opener-Policy: same-origin`, `Cache-Control: no-store` (every response: the page is small, and EC-4 forbids caching across instances). No `Access-Control-*` header ever; an `OPTIONS` preflight is refused (405 after auth, 403 before). No service worker exists, and a guard forbids `serviceWorker` in page sources.
- **Bounds (NFR-3; values fixed here):** `maxHeaderSize` 8 KiB; `headersTimeout` 5 s; `requestTimeout` 10 s; `keepAliveTimeout` 5 s; `server.maxConnections` 64; at most 16 open WebSocket clients (the 17th upgrade is refused with 503); `ws` `maxPayload` 4 KiB, `perMessageDeflate: false`; no request body accepted. The gate runs on the headers, so an unauthenticated client costs one bounded connection for at most 5 s. Availability against a local user who holds many connections open is not claimed (§9 R-6).

### 4.6 Lifecycle and owned resources (FR-026 to FR-030)

- **Registry.** `instance.own(name, dispose)` returns a handle; `dispose` may be async. Every ending runs all disposers in reverse registration order, each at most once, each bounded by the shutdown deadline. Registered by this Story: the claim, the HTTP server, the WebSocket server and its clients, the heartbeat timer, the opener process, the forced-ending listener. Later Stories (file watchers, terminals) register through the same call. A test-only resource is registered by the fixture CLI (AC-038).
- **Graceful shutdown (first SIGINT, SIGTERM or SIGHUP while serving):** `server.close()` (accept nothing new); every WebSocket is closed with code **4001**, reason `stopped`; `closeIdleConnections()`; after a **2 s grace period** `closeAllConnections()` and `terminate()` the remaining clients; then the remaining disposers, the claim last; print `Studio stopped.`; the command returns and the exit status is **0** (D-9). Measured bound: **5 s** from the signal to process end (NFR-4).
- **Second signal:** the CLI ends the process at once, after calling the command's `onForcedEnding` listeners synchronously (PD-6). Studio's listener (registered at B1, removed when the claim is released) releases the claim (inode check, `unlinkSync`) and sends SIGKILL to a live opener, so FR-029's "where cleanup is still possible" holds even for a forced ending. The kernel closes the listener.
- **Failure after start (FR-028):** a server `error` event, or a WebSocket server error, runs the same shutdown and ends with exit 1 and `rdd: error: Studio stopped because of an unexpected server failure (<code>)`, with no stack trace or path. An exception inside a request handler is answered with the fixed refusal (500) and does not stop the instance.
- **EC-3** (project renamed or deleted while running): the identity stays the launch-time one; the release tolerates `ENOENT` and a changed parent without inventing an error. **EC-5** (suspended): nothing special server-side; the page's heartbeat timeout covers it (§4.8). **EC-7:** PD-6.

### 4.7 The page (FR-024, FR-025, NFR-6, BR-9)

- React 19 + TypeScript, built by Vite with fixed output names (`index.html`, `assets/studio.js`, `assets/studio.css`), one chunk, `build.modulePreload.polyfill: false`, no inline script or style, no remote URL, no font download (system fonts). `index.html` links only the two assets.
- **Structure:** `connection.ts` is a pure state machine (`connecting`, `connected`, `disconnected`, `stopped`, `gave-up`) with an injected WebSocket factory and scheduler. Components: `ProjectIdentity` and `ConnectionStatus`. `App` fetches `/api/project`, then sets `document.title` to `<name> — RDD Studio` and opens the channel.
- **Channel behavior:** a `hello` message carries the instance id, which must equal the one from `/api/project`, otherwise the state becomes `stopped`. Close code 4001 means `stopped` ("Studio has stopped. Run `rdd studio` in the project to start it again."). Any other close, an error, or **25 s without a message** (the server sends a heartbeat every 10 s) means `disconnected`, followed by at most 5 reconnection attempts after 1, 2, 4, 8 and 16 s, each to the page's own origin. A refused upgrade (another instance now on the port, EC-4) counts as a failed attempt. After the last one the state is `gave-up` ("Disconnected. Studio may have stopped. Run `rdd studio` in the project to start it again."). Reconnection never targets another address.
- **Accessibility:** the connection state is in a `role="status"` live region, the identity in a heading; `prefers-color-scheme` and `prefers-reduced-motion` media queries (no animation at all); relative units, so browser zoom works; no interactive control other than the document.

### 4.8 The live channel (FR-025)

`WebSocketServer({ noServer: true, maxPayload: 4096, perMessageDeflate: false, clientTracking: true })`. The upgrade handler runs the gate (§4.3), then the route check (`/api/channel`), then the client limit, and only then `handleUpgrade`. Server to page: `{"type":"hello","instance":"…"}` on connect and `{"type":"heartbeat"}` every 10 s (one interval timer, owned). Page to server: nothing is accepted, and any message closes the socket with 1008. Later Stories add message types behind the same gate.

### 4.9 Distribution (FR-032, AC-041; PD-3, PD-8)

- **Layout additions:** `lib/studio/dist/server/**.js`, `lib/studio/dist/index.js`, `lib/studio/dist/page/index.html`, `lib/studio/dist/page/assets/studio.{js,css}`, `lib/ws/**` (vendored, byte-identical to the locked copy), `THIRD-PARTY-NOTICES.md`. The exact count is settled at the inventory review (PA-1).
- **Packing:** the Studio server modules are emitted like the other components (the TypeScript program API, in memory). The page is built by Vite's JavaScript API into the staging area (never the shared `dist/`), and a test shows the staged page byte-equal to the shared build. The specifier rewrite gains one declared vendored mapping (`ws` → `lib/ws/wrapper.mjs`, from `descriptor.json`); any other bare specifier is still refused. The closure check treats `lib/ws/**` as an opaque, digest-pinned component (CommonJS, its internal `require`s of Node built-ins; the optional native add-ons absent), admitted only through `wrapper.mjs`. The bounded scan also runs over the page bundle and the vendored files.
- **Verification:** the inventory and policy tests; a check that `lib/ws/**` equals the locked `node_modules/ws` byte for byte and the lockfile's version; a check that the page bundle references no origin other than its own (no `http://` or `https://` URL other than in license comments, no `//` protocol-relative URL); the notices file names every component in the policy allow list.
- **Installed-package verification:** the case matrix gains `studio --help` and one `studio` usage error (both platform-independent, so the Linux runs keep their coverage check). A new macOS-only installed test (`installed-studio.test.ts`) runs from the installed package, from an unrelated working directory, in a temporary initialized project, with `--no-open` and inside the loopback-permitting network block: start and report (AC-004, AC-007), a launch, a request and a WebSocket exchange, a second launch (AC-011), SIGTERM shutdown (AC-034), and the absence of any non-loopback connection (AC-040, AC-041).
- **Isolation profile:** `(version 1)(allow default)(deny network*)(allow network* (remote ip "localhost:*"))(allow network* (local ip "localhost:*"))` for Studio runs, with a positive control: a TCP connection to a non-loopback address is refused by the sandbox, a loopback listener and connection succeed. The existing profile and its uses are unchanged.
- **Statement and consistency (PD-8):**
  - New claim forms: `studio` verified (OS and Node version); `not-re-run` for `multi-node` and `linux`, with a reason; the loopback-permitting isolation wording; `studio-browsers`, naming the Safari and Chrome versions checked by hand on this tarball.
  - New required disclosures: `studio-guarantees` (BR-10 with §4.4.1), `studio-browsers`, `studio-wildcard-port`, `bundled-methodology-scope`.
  - The gate order rules are adjusted so that `multi-node` and `linux` may be absent **only** together with their `not-re-run` claims.
  - The `studio-browsers` claim is accepted only with a by-hand record bound to the same SHA-256 (§7.6).
  - Each new reason code has a negative test. A candidate that has the full matrix evidence still passes unchanged.

#### 4.9.1 Coordination with Story 001's distribution work (R-9 direction)

- **Priority.** Studio is developed now. Story 001 stays paused in Implement exactly as it is. This Story does not run, resume or depend on Story 001's real-agent runs, rehearsal candidates, final candidate or remaining slices, and it does not edit Story 001's hub or artifacts.
- **Starting point.** Slice 5 starts from the distribution contract as committed (`6714cce`: 98 entries, methodology `2.1.0`), plus any later committed change. It adds only Studio's parts: the components `studio` and `ws`, the notices entry, the policy, the exclusion, the vendored map in the descriptor, and the statement forms. It does not alter Story 001's entries, methodology resources or documentation component. Both Stories' contract states are shown together at PA-1.
- **Existing evidence is never lost.** Story 008's tracked bundle (`evidence/5f5e5be2…/`) and Story 001's rehearsal and acceptance records stay byte-unchanged. They are never moved, relabeled, or cited for a Studio candidate. `TEST-STATUS.md` keeps every row through the reporter. Fundamental `distribution.md` keeps describing Story 008's verified candidate until this Story's Reconcile replaces it with the new candidate's verified state. Story 002's evidence goes only to `stories/002-studio-foundation/evidence/<sha256>/`.
- **Candidate-specific claims.** A Studio candidate bundles the methodology the repository distributes then (`2.1.0` today). Its statement and evidence claim only what was verified for its own digest: the macOS installed matrix under Node 24.22.2, and the Studio checks. The required disclosure `bundled-methodology-scope` says that the migration procedure's acceptance with a real agent (Story 001) is not part of that candidate's evidence. No Story 001 result is carried to a Studio digest. No Studio result is carried to any later digest, including Story 001's own final candidate when it resumes: that candidate is verified on its own, under either statement form.
- **Pinned assertions.** Tests that pin Story 001's contract facts (for example the entry count) and change because of Studio's additions are listed in **Story 002's** assertion change register, with the old value, the new value and the reason. Story 001's register is not edited. If a Studio change makes something Story 001 recorded inapplicable (for example a rehearsal digest), that is noted in Story 002's implementation log and reported to the Product Owner, not silently corrected.

### 4.10 Guards (boundaries enforced by tests)

- **Studio** (`apps/studio/test/boundary.test.ts`): process execution only in `src/server/opener.ts`, exactly one `execFile` with the literal `/usr/bin/open`, no shell, no `env` option; filesystem writes only in `src/server/claim.ts`; the only listen host literal is `127.0.0.1`, and no `0.0.0.0`, `::` or `host` option comes from input; `ws` imported only as `WebSocketServer` (no client class, no `createWebSocketStream`), in one module; no `http`/`https` client calls (`request`, `get`, `fetch`, `connect`) in server sources; no environment variable read, no `.rdd` or manifest literal (the path comes from Core); no project-file read API except Core's; page sources contain no `serviceWorker`, no `eval` or `new Function`, no absolute URL, and no `localStorage` or `sessionStorage` (settings belong to a later Story); no import from Sandbox.
- **CLI** (existing guard, extended): ships exactly `adopt`, `agent`, `agents`, `init`, `studio`, `update`, `validate`; still no network or child-process import in the CLI; Studio is imported only through `@rdd-toolkit/studio`; `studio.ts` names no `.rdd` literal and reads no environment variable; `foregroundService` is declared only by `studio`.
- **Process-execution boundary** (product knowledge changes at Reconcile): `rdd agents` and `rdd agent` through `packages/agents/src/process.ts`, and `rdd studio` through the opener only, and only without `--no-open`. Every other command still never runs a process; the existing tests stay.

### 4.11 Opening and validating the lock file (PC-3; refines PD-2)

All operations are in `src/server/claim.ts`, on the canonical root from Phase A, at most 3 attempts in total. Every refusal is FR-012 (exit 1) with the reason, after rollback. Each attempt:

1. **Parent.** `lstat(<root>/.rdd)` must be a real directory, not a symbolic link; its device and inode are kept. Otherwise: refuse (`".rdd" is not a directory` or `is a symbolic link`).
2. **Type before opening.** `lstat(<root>/.rdd/studio.lock)`:
   - absent → step 3b;
   - regular file → step 3a;
   - symbolic link, directory, FIFO, socket, character or block device, or any other type → **refuse without opening it**, naming the type. Opening a FIFO could block, and opening a device could have side effects.
3. **Open.**
   - **3a (existing):** `O_RDWR | O_NOFOLLOW | O_NONBLOCK | O_EXLOCK`, no `O_CREAT`. `EAGAIN` → held (PD-2, PD-7). `ENOENT` → removed meanwhile, next attempt. `ELOOP` → it became a link: refuse.
   - **3b (create):** `O_RDWR | O_CREAT | O_EXCL | O_NOFOLLOW | O_NONBLOCK | O_EXLOCK`, mode `0600`; the attempt records that it created the file. `EEXIST` → created by another launch meanwhile, next attempt.
   - Node adds close-on-exec, so no child process inherits the descriptor.
4. **Validate the descriptor (`fstat`).**
   - It must be a regular file with a link count of 1. A second hard link would let the record write change another file.
   - Its owner must be the process's user, and its size at most 4 KiB.
   - Its device and inode must equal a fresh `lstat` of the path, and `.rdd` must still be the directory of step 1.
   - An identity mismatch → close, then the next attempt. The type, link count, owner or size → refuse. In both cases, a file this attempt created is removed first, if the path still names it.
5. **Content of an existing file.** It must be empty, or a record Studio wrote, parsed strictly: an object with `format` 1, `pid` a positive integer, an optional `address` matching `^http://127\.0\.0\.1:[1-9][0-9]{0,4}/$`, and no other key. Anything else → refuse: `"<STUDIO_LOCK_PATH>" contains data Studio did not write; remove it once no Studio is running for this project`. **A file Studio cannot recognize is never overwritten** (knowledge integrity). Its original bytes (at most 4 KiB) are kept in memory for rollback.
6. **Record.** Write through the locked descriptor only: write at offset 0, then truncate to the record's length.

**Rollback of a failed attempt (C-2):**

- A file the attempt created → removed (identity check), then closed.
- A pre-existing leftover → its original bytes are written back and it is kept, so no state *of this attempt* remains. Its modification time can change; that is stated in the technical knowledge.
- Release at the end of a running instance: identity check, `unlink`, `close`, whether the file was created or reused (FR-029).

**The reader** (a second launch that got `EAGAIN`):

- It opens only after `lstat` shows a regular file, with `O_RDONLY | O_NOFOLLOW | O_NONBLOCK`, and checks with `fstat` that the type and identity are unchanged.
- It reads at most 4 KiB and parses as in step 5; it displays values only through `display`.
- Any deviation gives the generic PD-7 message. It never creates, writes or locks.

**Platform:** before any step, a platform other than macOS is refused (PD-2).

## 5. Database & Persistence, API & Backend, User Interface

- **Persistence:** no database. The only persisted state is `.rdd/studio.lock` (record: format, process identifier, credential-free address) while an instance runs or after an uncleaned ending. It is not in the manifest, not a methodology resource, and adds no `rdd validate` finding (AC-039).
- **API:** the four HTTP routes and one channel of §4.5 and §4.8, all behind the gate. JSON responses are UTF-8, `application/json`, with no project data other than the directory name and the canonical root.
- **UI:** the page of §4.7. **CLI output** (pure functions in `studio-output.ts`; final wording in goldens). The root is escaped with `display`:
  - Ready: `Studio is running for the project at "<root>".`, `Address: http://127.0.0.1:<port>/`, and either `The browser was opened.` or, with `--no-open`, `Open this address in your browser to start (it works once): <launch address>`; then `Press Ctrl-C to stop Studio.`
  - Failed open: `The browser could not be opened (<reason>).` followed by the launch-address line.
  - Stopped: `Studio stopped.`
  - Errors (`rdd: error: …`): the PD-7 messages; `port <N> is not available; omit --port to let the system choose a port, or choose another one`; `no port could be obtained (<code>)`; `Studio cannot ensure that it is the only instance for this project: "<STUDIO_LOCK_PATH>" cannot be used (<reason>)`; `… exclusive access is supported only on macOS`; `Studio was not started: the run was interrupted (<SIGNAL>)`; `Studio stopped because of an unexpected server failure (<code>)`.
  - `--port` usage error: `option "--port" must be a whole number from 1 to 65535` (exit 2).
  - `rdd studio --help`: the description states the foreground lifetime, `--port` and `--no-open`, the single-use address, the lock file and what remains after a crash (nothing to clean by hand), PD-5, and the exit codes.

## 6. Cross-Cutting Requirements

**Constitutional invariants (`AGENTS.md` §6):**

| Invariant | How it is satisfied in this Story |
|---|---|
| Local-first | Loopback-only listener; no outbound connection (guards §4.10; AC-040 under the loopback-permitting block); no CDN, font or remote script (page guard and bundle check). |
| Version control independence | No Git detection or call; AC-039 runs with and without `.git` and with a tripwire `git` on `PATH`. |
| Methodology authority | Studio reads the manifest only to gate and identify; it holds no workflow logic (BR-2). |
| Filesystem truth | The page shows only the instance's verified identity and a verified connection state; "stopped" and "disconnected" are never masked (BR-9). |
| Knowledge integrity | Studio writes only `.rdd/studio.lock` and removes it; snapshot equality (AC-039). |
| Independent versioning | No methodology change. |
| Agent independence | Studio starts no agent; nothing about credentials. |
| Shared Core | Project resolution and the manifest through Core; the lock path from Core; no duplicated logic (NFR-9). |
| Project isolation | One instance, one project; no endpoint reads a project file (FR-022). |
| Sandbox isolation | No dependency on `apps/sandbox`; Sandbox stays excluded from the package (guard and exclusions). |
| Distribution integrity | Studio ships in the one package (§4.9). |
| Open-source accessibility | Every shipped third-party component is MIT (PD-3, notices file). |

**Data declared:** the project manifest (read through Core); the canonical project root and directory name (shown locally on the page and in the terminal); the launch credential and the session value (secret, in memory only, never persisted or logged); the lock record (process identifier and credential-free address, project-local, non-secret); the instance id (random, non-secret). The constitution defines no data classification, so classification: **none**.

**Product Methodology:** `PRODUCT_METHODOLOGY.md` holds only its heading, so no obligation applies and no checkpoint is added. **Show-Runners:** none configured, so there is no brief and no review. **Registries:** no Issue or Release Blocker is registered by planning; `Q-003` and `Q-006` do not apply. `tests/status/TEST-STATUS.md` is updated only by the reporter during Implement; the required manual browser verification (§7.6, after the Product Owner's explicit authorization) is recorded in `tests/status/TEST-STATUS-by-hand.md`.

**Fundamental knowledge to change at Reconcile (planned here, not applied):** `product/cli.md` (seven commands; `rdd studio`; `foregroundService`, SIGHUP and EPIPE for it; the process-execution boundary; "Studio does not exist" removed); a new `product/studio.md` (behavior, guarantees and **non-guarantees of BR-10** including the cookie-transport path of §4.4.1, PD-5, PD-7, the lock and recovery, verified browsers or their absence: FR-034, AC-043); a new `technical/studio.md` (gate and the automatic-response listeners of §4.3.1, session, claim with the validation of §4.11, registry, assets, bounds, seams); `product/distribution.md` and `technical/distribution.md` (contents, policies, statement forms, the not-re-run state); `technical/workspace-architecture.md` (Studio's content and dependency edges, `cli` → `studio`); `technical/build-and-tooling.md` (Vite and React for Studio, the second tsconfig); `testing/test-infrastructure.md` (the new suites and the raw-client helpers); the `README.md` index.

## 7. Test Scenarios & Verification

### 7.1 Test Pyramid classification

**User-Facing Feature / Multi-Step Flow** (a new command and a browser page). Required layers: typecheck, unit, component (page components rendered with `react-dom/server`, and the page state machine with a fake WebSocket, with no DOM library added), integration (in-process server with raw HTTP and WebSocket clients; child processes of the built `rdd` and the fixture CLI), guard, and **6 deterministic scenarios** (§7.3). Persistence is touched (project-local state), so an interruption and recovery scenario is included (SC-005). **No real-browser automation** is added (no Playwright, no browser download); browser behavior is verified through its HTTP contract (headers, cookie attributes, CSP, status codes) and the page logic, with **one manual check in Safari and Chrome, required before Story completion and run only on the Product Owner's explicit authorization** (§7.6).

### 7.2 Recorded baseline (inspected 2026-12-08)

`apps/studio` has one recorded test (smoke, passed). `apps/cli` has 595 rows, of which 2 failed rows carry titles that name earlier command lists ("ships no commands in this Story", "ships exactly the adopt, agent, agents, init and validate commands"). `tools/distribution` has 581 rows, of which 5 failed rows carry titles that name the earlier counts (96 entries, 16 resources). These appear to be rows of tests renamed by earlier Stories' registered assertion changes; whether their successor titles pass is confirmed at Implement before the first gate. `FLAKY.md` lists four unfixed flaky tests, none in a suite this Story changes. Story 002 will change the titles of the CLI command-list guard and of the inventory tests again; each such change is listed in the Story's assertion change register at Implement, as Stories 008 and 009 did.

### 7.3 Scenarios

Each scenario is an automated process-level test in `apps/cli/test/studio-scenarios.test.ts` (SC-001 additionally in `tools/distribution/test/installed-studio.test.ts` against the installed package). Raw clients send exactly the headers a browser would; "test opener" means the fixture CLI's opener, which records its invocation in a handshake file and opens nothing.

### SC-001: Start, open, use and stop Studio for one project [Happy Path]
- **Target Surface:** `rdd studio` (fixture CLI with the test opener; and the installed package with `--no-open`), raw HTTP and WebSocket clients.
- **Precondition:** A temporary project initialized by `rdd init`, reached through a symbolic link; a snapshot of the project tree taken; no Studio running; an isolated home and temporary directory.
- **Steps:**
  1. Start `rdd studio` through the link.
  2. Wait for the ready output; read the opener's recorded launch address.
  3. GET the launch address with `Host: 127.0.0.1:<port>` and `Sec-Fetch-Site: none`; follow the 303 with the cookie it set; GET `/`, both assets and `/api/project`.
  4. Open a WebSocket to `/api/channel` with the instance's own origin and the cookie.
  5. Send SIGINT to the process.
- **Expected Result (Pass/Fail Oracle):** The output names the canonical root (not the link), the address `http://127.0.0.1:<port>/` and how to stop, and contains no credential and no escape sequence. The opener was invoked exactly once, after the port accepted connections, with that launch address. The 303's `Location` is `/`; the cookie is `rdd-studio-<port>` with `HttpOnly`, `SameSite=Strict` and `Path=/`; every response carries the §4.5 headers; `/api/project` returns the directory name and canonical root; the WebSocket receives `hello` with the same instance id. After SIGINT the WebSocket closes with 4001 `stopped`; the process prints `Studio stopped.` and exits 0 within 5 s; the port can be bound again at once; `.rdd/studio.lock` is gone and the tree equals the snapshot byte for byte. *(AC-004, AC-007, AC-018, AC-019, AC-026, AC-032, AC-033, AC-034, AC-039; installed form: AC-041)*

### SC-002: Two projects at once, and a second launch for the same project [Happy Path]
- **Target Surface:** two `rdd studio` processes (fixture CLI), a third launch, raw clients.
- **Precondition:** Initialized project A and initialized project B created inside A's directory tree; no Studio running.
- **Steps:**
  1. Start Studio for A and for B; establish a session with each.
  2. Request each instance's `/api/project` with its own cookie; then send A's cookie and A's origin to B, and B's to A, over HTTP and WebSocket.
  3. Start a third `rdd studio` for A with a relative `--cwd` that reaches A.
  4. Stop A with SIGTERM.
- **Expected Result (Pass/Fail Oracle):** Different ports and different identities. Each instance refuses the other's cookie, the other's launch key and the other's origin with the fixed refusal and no protocol switch. The third launch exits 1 with `Studio is already running for this project at http://127.0.0.1:<A's port>/ (process <A's pid>)`, binds nothing and invokes no opener, and A's sessions keep working. After A stops (exit 0, lock gone), B still answers with its session and its WebSocket is still open. *(AC-007, AC-011, AC-012, AC-016, AC-028)*

### SC-003: Recovery after an instance is killed [Edge Case]
- **Target Surface:** `rdd studio --port <N>` (fixture CLI), SIGKILL.
- **Precondition:** An initialized project; a free port N; a long-running unrelated child process U started by the test.
- **Steps:**
  1. Start Studio with `--port N`; once it is serving, have it start a test-registered owned child resource; send SIGKILL to Studio.
  2. Overwrite the leftover `.rdd/studio.lock` record with U's process identifier and the address of an unrelated listener the test starts on another loopback port.
  3. Start `rdd studio --port N` again.
- **Expected Result (Pass/Fail Oracle):** After the kill, the leftover lock file exists and is not locked. The second start serves on exactly N with no manual cleanup and rewrites the record with its own process identifier. U and the unrelated listener are still alive and were never signaled. The old session cookie and old launch key are refused by the new instance. *(AC-015, AC-027, AC-037; EC-12)*

### SC-004: Hostile requests reveal nothing and reach nothing [Guard]
- **Target Surface:** one serving instance (fixture CLI), raw HTTP and WebSocket clients sending crafted headers and paths.
- **Precondition:** An initialized project containing `AGENTS.md` and `knowledge/fundamental/README.md`; one serving instance with an established session; its launch key already used once.
- **Steps:**
  1. With the valid session, send requests whose `Host` is each refused form of AC-021, and whose `Origin` is each refused form of AC-022.
  2. Send WebSocket upgrades with no `Origin`, a `null` origin, a foreign origin, and no or a wrong credential.
  3. Reuse the launch key; send no cookie, a truncated one and a one-character-altered one.
  4. With the valid session, request `/../`, `%2e%2e`, `%2f`, double-encoded, backslash and NUL paths, `/.rdd/manifest.json`, `/AGENTS.md`, `/knowledge/fundamental/README.md`, and use HEAD, OPTIONS, POST and an unusual method.
- **Expected Result (Pass/Fail Oracle):** Every request is refused with a 4xx status and the identical fixed body; no response contains the project name, root, version, credential or a stack trace, and none carries `Access-Control-*` headers; no upgrade switches protocols; no project file's bytes appear in any response. The instance keeps serving its legitimate session afterwards. *(AC-021, AC-022, AC-023, AC-024, AC-027, AC-029, AC-030, AC-031)*

### SC-005: Interruption at each startup step, a forced ending, and a failure after start [Offline / Cross-Cutting]
- **Target Surface:** the fixture CLI's `studio-paused` (pause points `before-claim`, `claimed`, `bound`, `ready-before-open`; handshake files, no sleeps) and `studio-seams` (failure injection), inside the loopback-permitting network block when its positive control holds.
- **Precondition:** An initialized project; a tree snapshot; a test-registered owned resource that records its disposal.
- **Steps:**
  1. For each pause point and each of SIGINT, SIGTERM and SIGHUP: start, wait for the pause, send the signal.
  2. Start normally, connect a WebSocket client that never answers the close, send SIGTERM, then a second SIGTERM during the grace period.
  3. Start normally, inject a server failure after start.
- **Expected Result (Pass/Fail Oracle):** (1) Exit 130 for SIGINT and SIGHUP, termination by SIGTERM for SIGTERM, with `rdd: error: Studio was not started: the run was interrupted (<SIG>)`; no listener on the bound port, no lock file, the tree equals the snapshot, the opener was not invoked, the owned resource was disposed where it had been registered. (2) The process ends at once on the second signal; the lock file is gone; the port can be bound. (3) Exit 1 with `rdd: error: Studio stopped because of an unexpected server failure (…)`, no stack trace, the resource disposed, the lock gone. No non-loopback connection was attempted in any run. *(AC-035, AC-036, AC-037, AC-038, AC-040)*

### SC-006: Refused starts leave nothing behind [Guard]
- **Target Surface:** `rdd studio` (built `rdd` and fixture CLI).
- **Precondition:** A directory that is not initialized; an initialized project made read-only; an initialized project and a loopback listener the test holds on port N.
- **Steps:**
  1. Run `rdd studio --port "080 "`, `rdd studio --port 0x50` and `rdd studio --port 1 extra` in the initialized project.
  2. Run `rdd studio` in the uninitialized directory.
  3. Run `rdd studio` in the read-only project.
  4. Run `rdd studio --port N` in the writable project.
- **Expected Result (Pass/Fail Oracle):** (1) Exit 2 with the usage message, before any filesystem access, bind or opener call (no lock file, no listener). (2) Exit 1 with the shared not-initialized message; the tree is unchanged. (3) Exit 1 with the exclusivity reason; nothing listens and the tree is unchanged. (4) Exit 1 naming N; the test's listener is undisturbed and still answers; Studio did not bind another port; no lock file remains; the opener was not invoked. *(AC-002, AC-003, AC-005, AC-009, AC-017, AC-042)*

### 7.4 Lower-layer verification (unit, component, integration, guard)

| File (new unless marked) | Layer | Covers |
|---|---|---|
| `apps/studio/test/gate.test.ts` | unit | Every accept and refuse row of the gate for HTTP and upgrades: Host (AC-021 list, a repeated header through `rawHeaders`), Origin (AC-022 list, a repeated `Origin`), fetch metadata, body headers, launch key once only, session cookie of this and other ports, order of checks, status per check, the identical body (AC-031). Constant-time comparison is used (spied). |
| `apps/studio/test/session.test.ts` | unit | Credential and session generation: 256 bits, base64url, different per launch, not derived from pid, time or port (AC-025, structural); the cookie attributes; single use (AC-027). |
| `apps/studio/test/claim.test.ts` | integration | Acquire and release; `EAGAIN` from a second **process** (child fixture), reading the record (with and without the address, unreadable or malformed: PD-7 messages); stale after SIGKILL of the holder; a held lock survives no holder; **no inheritance by a child** (the holder spawns a sleeping child and is killed: the lock is free); the inode check retried through a seam that unlinks and recreates between open and check; three failed checks lead to FR-012; a link at the path, a directory at the path, a read-only `.rdd/`; the non-macOS branch fails closed (platform injected). |
| `apps/studio/test/server.test.ts` | integration | In-process instance on port 0 with raw clients: routes and methods, hardening headers on every response kind (refusal, 404, 405, asset, JSON, 303) (AC-029), CSP content, no `Access-Control-*`, preflight refused, `clientError` refusals (oversized headers, a missing `Host`), the asset table (a link planted in a copy of the assets directory is not served, exact-path lookup, AC-030), the bounds (header size, header timeout via an injected small value, connection limit, 17th WebSocket refused, payload limit, page-to-server message closes 1008) (NFR-3, EC-10), the `/api/project` identity unaffected by forged headers and query strings (AC-032). |
| `apps/studio/test/automatic-responses.test.ts` | integration (raw TCP) | PC-1, asserting the exact bytes received: `Expect: 100-continue` with no credential, with a valid session and a body, and with a valid session on `/` → **no `100 Continue` bytes in any case**, only the fixed refusal; another `Expect` value → 417 with the fixed body; `CONNECT` → the fixed 403; a malformed request line, oversized headers, a header timeout and a request timeout (small injected values) → 400, 431, 408 with the fixed body and no echo; an `h2c` upgrade → refused; an upgrade with a bad `Sec-WebSocket-Key` or version after a valid gate → the fixed body, never `ws`'s text; two pipelined requests where the second lacks the credential → the second refused; connections over `maxConnections` → closed without bytes. |
| `apps/studio/test/cookie-transport.test.ts` | integration | PC-2: two in-process instances. Instance B receives a `Cookie` header carrying A's session together with its own: B accepts only on its own value, and A's value appears in no response, output or retained state of B (inspected through a test seam). A's session presented to A by a raw non-browser client with `Host` and no `Origin` is **accepted**: the documented boundary of §4.4.1 is asserted, not hidden. The same request with `Sec-Fetch-Site: same-site` or another instance's `Origin` is refused. |
| `apps/studio/test/claim-validation.test.ts` | integration | PC-3: at the lock path a symbolic link (to a file outside the project: the target is unchanged and never opened), a directory, a FIFO made with `mkfifo` (refused without being opened: no hang), a Unix socket, a hard link with a link count of 2 (refused; the other file unchanged), a file over 4 KiB, a file with content Studio did not write (refused, bytes unchanged); `.rdd` replaced by a link between Phase A and B (pause point): refused, nothing created at the link's target; a swap between `lstat` and `open` and between `open` and `fstat` (seams): retried, then refused; device types, another owner (injected `lstat`/`fstat`; not creatable without root); rollback of a reused leftover restores its bytes; the reader with each malformed record shows the generic PD-7 message. |
| `apps/studio/test/lifecycle.test.ts` | integration | The registry (reverse order, once each, async, bounded); Phase B rollback when each step fails (injected) or the signal is aborted between steps; graceful shutdown with keep-alive connections, a cooperating client (normal close 4001) and an uncooperative one (forced after the grace period, total under 5 s); failure after start (exit path 1); the forced-ending listener releases the claim synchronously; no timer, socket or child left (active handles inspected through `process.getActiveResourcesInfo()` before and after) (AC-034, AC-036 to AC-038). |
| `apps/studio/test/opener.test.ts` | integration | Test executables in place of `/usr/bin/open` via a seam: called once with exactly the launch address, never waited on, missing, non-zero, signaled, hanging (ended after the limit and at shutdown); non-macOS branch runs nothing (AC-018, AC-020). |
| `apps/studio/test/page/connection.test.ts` | unit | The page state machine with a fake WebSocket and a fake scheduler: connected, `hello` mismatch → stopped, 4001 → stopped, other close → disconnected, 25 s silence → disconnected, five backed-off attempts then gave-up, refused reconnection, only the own origin used (AC-033, EC-4, EC-5). |
| `apps/studio/test/page/render.test.tsx` | component | `renderToStaticMarkup` of the components: name and root rendered and escaped (EC-8 paths with spaces, non-ASCII, control characters), `role="status"`, each state's text, the title function (AC-032, NFR-6). |
| `apps/studio/test/page-build.test.ts` | integration | The built `dist/page`: fixed file names, `index.html` with no inline script or style and only the two assets, no external origin in any built file (AC-040), no `serviceWorker` (AC-029). |
| `apps/studio/test/boundary.test.ts` | guard | §4.10 Studio guards. |
| `apps/cli/test/studio.test.ts`, `studio-output.test.ts` | unit, in-process | Help golden and global help listing (AC-001); every usage error and every `--port` value of AC-003 before the injected `run` is called (AC-002, AC-003); the request handed to Studio; goldens for every result and message (§5), escaping, no escape sequences (AC-019, AC-042). |
| `apps/cli/test/run.test.ts`, `registry.test.ts`, `process.test.ts` (extended) | unit, child process | `foregroundService`: registration rule; SIGHUP routed only for it; EPIPE tolerated only for it; second signal (each of SIGINT, SIGTERM, SIGHUP) ends at once after the `onForcedEnding` listeners ran; `CommandInterrupted("…", "SIGHUP")` → 130; **every existing command unchanged** (existing tests kept, plus a SIGHUP case for one unchanged command showing Node's default). |
| `apps/cli/test/studio-process.test.ts` | child process | AC-004 (relative `--cwd`), AC-006 (`server.address()` is `127.0.0.1`; a connection to a non-loopback address of the machine at the port is refused, when such an interface exists), AC-008, AC-010 (occupy at pause `claimed`), AC-013 (**10 rounds each of 2, 4 and 8 processes** released from the `before-claim` pause by one release file: exactly one serves, the others exit 1 per FR-008), AC-014 (empty home and temporary directory observed: nothing created outside the project), AC-019 (no credential in output with the opener; launch address printed with `--no-open`; a closed standard input and a non-terminal one behave identically; the terminal check under `script`), AC-020, AC-025 (the credential absent from the lock file, every output and every process argument other than the opener's, read through the test opener's record), AC-034 for each of SIGINT, SIGTERM, SIGHUP, AC-039 (snapshot before and after; `rdd validate` before, during and after a SIGKILL ending gives the same result; with and without `.git`; a tripwire `git` never runs), EC-7 (stdout closed early: still serving, SIGTERM still ends with 0). |
| `apps/cli/test/boundary.test.ts` (extended) | guard | §4.10 CLI guards. |
| `tools/distribution/test/*` (extended and new) | integration, guard | Inventory, policy, exclusions and notices; vendored `ws` byte equality; the staged page equals the shared build; the rewrite of `ws` and the refusal of any other bare specifier; closure with the vendored component; the bundle-origin check; statement claim forms and each new consistency reason (PD-8); the isolation profile's positive control; matrix cases `studio --help` and a usage error; `installed-studio.test.ts` (SC-001 installed form, AC-011, AC-034, AC-040, AC-041). |
| `tools/distribution/test/platform-ports.test.ts` | characterization | PD-5: on macOS a loopback bind succeeds beside a wildcard listener (asserts the documented outcome, so a platform change is noticed). |

### 7.5 Requirement-to-verification map

| FR | Verified by | | FR | Verified by |
|---|---|---|---|---|
| FR-001 | AC-001, AC-002; `studio.test.ts` | | FR-018 | AC-024, AC-025; `gate`, `session` |
| FR-002 | AC-004, AC-012; SC-001, SC-002 | | FR-019 | AC-026, AC-027; SC-001, SC-003; manual verification §7.6 (required) |
| FR-003 | AC-005, AC-009, AC-017, AC-035; SC-005, SC-006 | | FR-020 | AC-028; SC-002 |
| FR-004 | AC-002, AC-003; SC-006 | | FR-021 | AC-029; `server.test.ts`, `page-build.test.ts` |
| FR-005 | AC-006; Studio guard | | FR-022 | AC-030; SC-004 |
| FR-006 | AC-007, AC-008, AC-010 | | FR-023 | AC-031; SC-004; `automatic-responses.test.ts` |
| FR-007 | AC-009, AC-010; PD-5 characterization | | FR-024 | AC-032; SC-001, SC-002; `render.test.tsx` |
| FR-008 | AC-011; SC-002; PD-7 messages in `claim.test.ts` | | FR-025 | AC-023, AC-033; `connection.test.ts` |
| FR-009 | AC-013, AC-014; `claim.test.ts` | | FR-026 | AC-034; SC-001, SC-005 |
| FR-010 | AC-015; SC-003 | | FR-027 | AC-035; SC-005 |
| FR-011 | AC-007, AC-014, AC-016; SC-002 | | FR-028 | AC-036; SC-005 |
| FR-012 | AC-017; SC-006; `claim.test.ts`, `claim-validation.test.ts` | | FR-029 | AC-034, AC-037; SC-003, SC-005; `lifecycle.test.ts` |
| FR-013 | AC-018; SC-001 | | FR-030 | AC-038; SC-005 |
| FR-014 | AC-019, AC-025 | | FR-031 | AC-039, AC-040; SC-005; guards |
| FR-015 | AC-020; `opener.test.ts` | | FR-032 | AC-041; SC-001 installed form; distribution tests |
| FR-016 | AC-021; SC-004 | | FR-033 | AC-042; `run`/`process` tests |
| FR-017 | AC-022, AC-023; SC-002, SC-004 | | FR-034 | AC-043; Reconcile knowledge and the statement (PD-8, including §4.4.1) |

NFR-1: AC-040, guards, bundle check. NFR-2: AC-025, `gate`, `session`, `automatic-responses` (PC-1), `cookie-transport` (PC-2). NFR-3: `server.test.ts` bounds. NFR-4: AC-034 timing assertions (readiness under 3 s and shutdown under 5 s, measured and recorded in the implementation log). NFR-5: the platform branches; the by-hand check. NFR-6: `render.test.tsx`, CSS media queries in `page-build.test.ts`, the by-hand check. NFR-7: every test uses temporary projects, port 0 or a test-chosen free port, the test opener or `--no-open`. NFR-8: the notices and policy tests. NFR-9: guards and the exclusions test. **AC-043** is verified at Reconcile (product knowledge) and by the statement's required disclosure (consistency gate).

### 7.6 Manual browser verification (PC-4: required before Story completion; run only on explicit authorization)

**One manual verification is retained and required before the Story completes.** It is not an automated suite and is not repeated during development. Its procedure:

- **When.** After the final candidate is packed and its automated gates pass, and before the consistency gate and Reconcile. It runs only after the Product Owner **explicitly authorizes that run** (gate PA-3).
- **Who.** The steps are performed by hand: by the Product Owner, or by the agent through desktop control only if the Product Owner authorizes that too. The agent prepares the installed candidate and a temporary project, and records the results.
- **Failure.** A failed step is classified under `TEST_METHODOLOGY.md` §6. A product defect means a new candidate and every gate again, including this check.
- **Without authorization** the Story cannot complete. The statement and product knowledge would then have to say "not verified in a real browser".

One run each in the current Safari and Google Chrome on macOS, with `rdd studio` from the **installed final candidate** in a temporary project: the browser opens on the page; the address bar shows `http://127.0.0.1:<port>/` without the credential; the identity and "Connected" are shown and announced by VoiceOver; light and dark follow the system; Ctrl-C shows "Studio has stopped"; reloading the launch address is refused; two instances in one profile both work; DevTools shows no service worker, no request to another origin and the cookie flags. Recorded in `tests/status/TEST-STATUS-by-hand.md` with the browser and OS versions, the outcome of each step and the candidate's SHA-256. A sanitized copy goes to the candidate's evidence directory, so that the `studio-browsers` claim is bound to the same digest (PD-8). No credential, cookie value or personal path is recorded.

### 7.7 Gates and durations

Ring 0: `npm run typecheck`, `npm run lint`, `npm test -- --workspace apps/studio --workspace apps/cli --workspace packages/core --workspace tools/distribution` (the affected workspaces and their dependents). Estimated additional test time: Studio suites about 20 s; CLI Studio process suites about 60 s (AC-013 is the largest at about 140 processes); distribution additions about 15 s. A full `npm test` is expected to remain under ten minutes; if a planned Onion is estimated above ten minutes, the Product Owner is asked first. The final candidate follows the finalization procedure in `tests/README.md` with the `multi-node` and `linux` gates replaced by their `not-re-run` claims (PD-8).

## 8. Delivery boundaries (input to `/rdd-tasks`)

Thin vertical slices, each leaving the repository green. No slice ever serves without the full gate.

1. **CLI lifecycle extension and the command's Phase A:** `foregroundService`, SIGHUP, EPIPE (PD-6); `rdd studio` registered with help, usage and project checks, returning a "not yet available" operational failure until slice 2 (never shipped in that state). Tests: `run`, `registry`, `process`, `studio.test.ts`, guards.
2. **Claim and bind with the transaction and the registry, serving only the fixed refusal:** PD-2, B1 to B3, graceful shutdown, failure after start, the forced-ending listener. Every request is refused at this point. Tests: `claim`, `lifecycle`, AC-005, AC-009 to AC-017, AC-034 to AC-038 at process level.
3. **Gate, session, routes, assets placeholder, hardening, bounds and the channel:** §4.3 to §4.5 and §4.8 with a minimal static page. Tests: `gate`, `session`, `server`, SC-002, SC-003, SC-004.
4. **The React page and the opener:** §4.7, PD-4. Tests: `connection`, `render`, `page-build`, `opener`, SC-001, SC-005, SC-006, `studio-process`.
5. **Distribution:** PD-3, PD-8, §4.9, with **gate PA-1: the Product Owner's inventory and policy review** before the contract change is applied, and **PA-2: the statement text** before the final candidate.
6. **Final candidate and evidence:** the finalization procedure with the PD-8 forms; then **gate PA-3: the Product Owner's explicit authorization of the manual Safari and Chrome verification** (§7.6), which is required before Story completion; then the consistency gate and the evidence bundle.

User-facing slices 3 and 4 have no Show-Runner review (none configured).

## 9. Potential Risks & Mitigations

| ID | Risk | Mitigation |
|---|---|---|
| R-1 | `O_EXLOCK` through a raw flag depends on libuv passing flags unchanged, and on macOS keeping the value `0x20`. | Tested in `claim.test.ts` with real processes, so a change is caught; the claim fails closed on any unexpected error; non-macOS is refused explicitly. |
| R-2 | A filesystem without `flock` semantics (some network volumes) returns `ENOTSUP`, or silently does not lock. | `ENOTSUP` → FR-012. A silently non-locking volume is not detectable; disclosed in product knowledge ("network volumes are not supported for exclusivity"). |
| R-3 | Safari's handling of `connect-src` and `SameSite=Strict` for `127.0.0.1` differs from Chrome. | Explicit `ws://127.0.0.1:<port>` in CSP; the session rules use only long-standing cookie attributes; confirmed by the required manual verification on the final candidate (§7.6). |
| R-4 | The Vite or Rollup output is not byte-deterministic between the shared build and the staged build. | Fixed names, one chunk, no timestamps; the staged-equals-shared test fails visibly; if it fails, the pack copies the verified shared page output instead, with its digest (a fallback recorded for PA-1). |
| R-5 | AC-013 and the signal tests are timing-sensitive. | Pause points and a single release file, no sleeps; the kernel lock decides, not timing; 10 rounds per size keep the run bounded. |
| R-6 | A local process can hold many connections and deny service. | Bounded per §4.5; availability against local users is not claimed (BR-10 lists what is). Stated in product knowledge. |
| R-7 | PD-5 (wildcard occupant) surprises a user who chooses a port. | Stated in help and product knowledge; the default automatic port is unaffected. |
| R-8 | Vendoring CommonJS `ws` under an ESM package root. | `ws`'s own `package.json` in `lib/ws/`; an installed-package test imports and runs the server. |
| R-9 | **Story 001 (v2) changes the same distribution contract** and is paused in Implement. | **Product Owner direction (2026-12-08): Studio has priority.** Migration verification is not resumed, and Story 001's final candidate is not a prerequisite. Coordination rules are in §4.9.1: Studio-only contract additions on the committed state, no existing evidence altered, candidate-specific claims only, a backward-compatible statement tooling, and pinned-assertion changes in Story 002's register. |
| R-10 | Installing `ws` and `@types/ws` needs one registry access during development. | A development-time action only; the shipped package stays offline; the lockfile pins the version and integrity. |
| R-11 | Future Stories add routes that bypass the gate. | The gate is the first call of every request-entry listener (§4.3.1), and a Studio guard asserts that no other listener is registered on the server. |
| R-12 | Cookie transport is not isolated across loopback ports (§4.4.1): a loopback listener that the browser sends requests to can obtain a session and replay it. | Disclosed in the statement and product knowledge (FR-034). In this Story the instance exposes only identity and connection state. The hardening options of §4.4.1 are recorded as input to the Story that adds the terminal, where the consequence becomes code execution. |
| R-13 | Node or `ws` adds an automatic responder in a later version. | The raw-TCP tests of §4.3.1 assert the exact bytes received for each case, and the guard asserts the listener set, so a new automatic behavior fails a test. |

**Sandbox:** skipped by the Product Owner (2026-12-08).

## 10. Status of decisions

| Item | Status |
|---|---|
| PD-1 to PD-4, PD-6, PD-8 | Approved (Product Owner, 2026-12-08) |
| PD-5, PD-7 | Approved; the platform limitation (PD-5) and the transient startup behavior (PD-7) explicitly accepted (2026-12-08) |
| PC-1 to PC-4 | Required by the Product Owner; applied in §4.3.1, §4.4.1, §4.11 and §7.6 |
| R-9 direction | Studio first; applied in §4.9.1 |
| Sandbox | Skipped (Product Owner, 2026-12-08) |
| Implement gates PA-1 (inventory and policy), PA-2 (statement text), PA-3 (authorization of the manual browser verification) | Planned |
| Open product questions | None |

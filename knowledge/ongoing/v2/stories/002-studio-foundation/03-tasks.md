# 002-studio-foundation — Tasks (Vertical Slices)

**Inputs:** `01-spec.md` (approved, revision 2; 34 FR, 10 BR, 9 NFR, 43 AC, 12 EC), `02-plan.md` (approved, revision 2, with PD-1 to PD-8, PC-1 to PC-4 and the R-9 direction; scenarios SC-001 to SC-006; sections cited as "plan §x"), Sandbox `Skipped` (Product Owner, 2026-12-08: the page has no interaction flow to explore). Product source changes in `apps/studio`, `apps/cli`, `packages/core` and `tools/distribution`; no change to `apps/sandbox` or to the methodology resources.

## Conventions

- **Tests run only through `npm test`** (the reporter records them in `tests/status/TEST-STATUS.md`; a direct `vitest` run is not evidence, `tests/README.md`).
- **"Standard gate"** in a `Verify` line means these commands, each run on its own with its own observed exit status: `npm run build`, `npm run typecheck`, `npm run lint`, then `npm test -- --workspace <affected workspaces and their dependents>` (plan §7.7). Each slice names its workspaces. **"Full gate"** means the same three commands followed by a full `npm test`. A full run estimated over ten minutes is put to the Product Owner first (plan §7.7 expects none). No chained command, pipeline or summary line stands for several gates.
- **Verification runs after the whole parent slice.** Sub-slices are code checkpoints only (`TEST_METHODOLOGY.md` §4). The 2-strike circuit breaker applies to every gate; its counts and evidence are kept in `03-implementation-log.md`, which also holds the **assertion change register** (each existing assertion or test title that changes, with old value, new value and reason, as Stories 008 and 009 did).
- **Test boundaries (spec §11, plan §7.1).** Deterministic automated tests only. **No real-agent or model-calling run, no browser automation, no repetition of unaffected CLI verification** (existing CLI suites run only where this Story changes their workspace or its dependents). Every test uses temporary projects, port 0 or a test-chosen free port, and the test opener or `--no-open` (NFR-7). Every new test is checked to be discovered by its runner (`TEST_METHODOLOGY.md` §1).
- **No Show-Runner review in any slice.** `knowledge/fundamental/show-runners/` does not exist, so no profile applies. This is stated explicitly in each slice. The by-hand Safari and Chrome verification (PC-4) is not a Show-Runner review; it is slice 7.
- **Product Methodology:** `PRODUCT_METHODOLOGY.md` holds only its heading, so no obligation applies (rechecked against the approved plan). **Data classification:** the constitution defines none, so each "Data" line lists the affected data only.
- **R-9 direction (Studio first).** No slice resumes Migration verification (Story 001), depends on its final candidate or edits its hub or artifacts. Distribution changes (slices 5 to 7) add only Studio's parts to the contract as committed (`6714cce`). Story 008's tracked evidence bundle and Story 001's records stay byte-unchanged. Tests that pin Story 001's facts and change because of Studio are listed in Story 002's register, not in Story 001's.
- **Network.** Nothing in `npm test`, packing or verification uses the network. The single exception is the development-time install of `ws` and `@types/ws` from the registry (plan R-10), in sub-slice 3.1; React, Vite and the React plugin are already installed (Sandbox) and are used with `npm install --offline`. If the registry is unreachable, the slice stops and reports.
- **Nothing is committed, pushed or published by any slice.** Files written to the working tree are left for the Product Owner to commit. Nothing is written to `knowledge/fundamental/` before Reconcile.
- **Issues:** no Issue or Release Blocker is registered by this breakdown; `Q-003` and `Q-006` do not apply and no Known Behavior decision applies. A defect found while implementing follows the registry rules.
- **Intermediate states are never shipped.** Between slices the built package is never released; slice 1 ends with a command that reports "not yet available" for a run, slice 3 with an opener that reports "not available" (so the launch address is printed, as for a failed open). Slice 4 completes both.
- **Sequencing decision (for approval).** Plan §8 names six delivery boundaries. They are kept in order, with one refinement: boundary 5 (distribution) is split into **slice 5** (what ships: contents, policy, vendoring, packing, Product Owner's inventory review) and **slice 6** (installed-package verification, the loopback-permitting isolation, the statement forms, Product Owner's statement review), so that each gate stays small and the two Product Owner reviews land on separate, reviewable increments. Boundary 6 becomes slice 7. The **loopback-permitting network block** with its positive control is built in slice 4 (SC-005 and AC-040 need it there) and reused in slice 6.

## Slice List

- [x] **1. CLI lifecycle extension and the `rdd studio` command up to its project checks**
  - **Scope:** plan §3 PD-6, §4.2 Phase A, §4.1 (`apps/cli`), §4.10 (CLI guards), §5 (CLI output). The command is registered and every refusal that needs no side effect works; a run that passes Phase A ends with an operational failure "not yet available" (never shipped in that state).
    - `foregroundService: true` command-definition property (valid only with `handlesInterruption`; registration error otherwise) in `command.ts`, `run.ts` and `main.ts`: SIGHUP routed like SIGINT and SIGTERM to the abort signal with the signal name as the reason; EPIPE or another error of stdout or stderr stops writing to that stream instead of exiting; the second-signal rule keeps ending the process at once, after the synchronous `onForcedEnding(listener)` listeners ran. `CommandInterrupted` accepts `"SIGHUP"` (exit 130 before serving). **Every other command's behavior is unchanged.**
    - `commands/studio.ts` (`createStudioCommand({ run?, opener?, seams? })`) and `commands/studio-output.ts` (pure message functions, reusing `display` and the shared not-initialized message), registered in `builtInCommands`; `--help` text per plan §5; `--port` syntax `^[1-9][0-9]{0,4}$` up to 65535, usage errors before any filesystem access; project resolution through Core and the manifest check (Phase A, no effects).
    - `@rdd-toolkit/studio` added as a CLI dependency (the studio workspace still exports its placeholder `packageName` until slice 2; the new dependency edge `cli → studio` is declared with it). The CLI guard is extended: seven commands (`adopt`, `agent`, `agents`, `init`, `studio`, `update`, `validate`), no network or child-process import in the CLI, `foregroundService` declared only by `studio`, `studio.ts` names no `.rdd` literal and reads no environment variable.
    - **Demo:** `rdd studio --help` and the global help list the command; every `--port` value of AC-003 and every usage error ends with exit 2 and touches nothing; an uninitialized directory fails with the shared message; an initialized project reaches the "not yet available" failure.
  - [x] **1.1 Baseline confirmation:** inspect the recorded rows of `apps/cli` and `tools/distribution` named in plan §7.2 (the failed rows with earlier titles) and confirm whether their successor titles pass, **before the first gate**; no code is changed for this; findings go to the implementation log
  - [x] **1.2 `foregroundService` in `command.ts`, `run.ts`, `main.ts`:** SIGHUP, EPIPE tolerance, `onForcedEnding`, `CommandInterrupted("SIGHUP")`
  - [x] **1.3 `studio` command, output module, registration and help**
  - [x] **1.4 Guards and the assertion change register** (the command-list guard title and count)
  - **Dependencies:** None
  - **Requirements:** FR-001, FR-002 (resolution), FR-003 (Phase A), FR-004, FR-026 and FR-027 (the CLI parts: SIGHUP routing, second signal, `onForcedEnding`), FR-033; AC-001, AC-002, AC-003, AC-005 (Phase A messages, with 2 for rollback ordering), AC-042 (output form so far).
  - **Data & Classifications:** The project manifest (read through Core, read only); no write anywhere. Classification: None defined.
  - **Cross-Cutting:** Shared Core (project resolution and manifest through Core; no duplicated logic, NFR-9); methodology authority (the command holds no workflow logic); CLI contract (`rdd: error:` form, exit codes 0, 1, 2, 130, none added); constitution §6 invariants for the new dependency edge only (Studio imported only through `@rdd-toolkit/studio`). Product obligations: N/A.
  - **Verify (after full parent slice):** Standard gate on `apps/cli`, `apps/studio`, `packages/core` (and dependents). New or extended tests: `apps/cli/test/studio.test.ts`, `studio-output.test.ts`, `run.test.ts`, `registry.test.ts`, `process.test.ts` (including a SIGHUP case for one unchanged command showing Node's default, and a registration error case), `boundary.test.ts`. Every existing CLI test keeps its assertions. Unlocked `SC-*`: **None** (SC-006's refusals need slice 2's claim; the Phase A units are covered here).
  - **Show-Runners (after tests pass):** None. No profile exists (`knowledge/fundamental/show-runners/` is absent).

- [x] **2. One instance per project: claim, bind, transaction and shutdown (serving only the fixed refusal)**
  - **Scope:** plan §3 PD-2, PD-5, PD-7; §4.2 Phase B; §4.6; §4.11; §4.10 (Studio guards, first part); §4.1 (`apps/studio`, `packages/core`). `runStudio` becomes real: after Phase A it claims exclusivity, binds `127.0.0.1`, becomes ready and runs until signaled; **every HTTP request is answered with the fixed refusal** (the gate and routes are slice 3). No credential, page or opener exists yet.
    - `packages/core`: export `STUDIO_LOCK_PATH = ".rdd/studio.lock"` and nothing else.
    - `apps/studio/src/server/claim.ts`: the kernel lock (`O_EXLOCK` through the raw macOS flag, fail closed on any other platform), the safe open and validation of §4.11 (parent and type checks before opening, `O_NOFOLLOW`, `O_NONBLOCK`, descriptor validation, strict record parsing, never overwriting unrecognized content, rollback of a reused leftover, release with inode check), the reader for the second launch (PD-7 messages), and the macOS-only guard.
    - The transaction B1 to B3 with rollback in reverse order, the abort checks between steps, the owned-resources registry (`instance.own`), graceful shutdown (close code 4001, 2 s grace, 5 s bound, `Studio stopped.`, exit 0), failure after start (exit 1, no stack trace), the second-signal ending through `onForcedEnding`, port-conflict and no-port messages (PD-5 disclosed in `--help`).
    - The test-only fixture commands `studio-paused` (pause points `before-claim`, `claimed`, `bound`, with handshake files and no sleeps) and `studio-seams` (failure injection, a test-registered owned resource) in `apps/cli/test/fixtures/test-cli.mjs` (not shipped). `ready-before-open` is added in slice 4.
    - **Demo:** `rdd studio` in an initialized project prints the canonical root, the address and how to stop, and keeps running; a second launch for the same project fails naming the address and process; SIGINT, SIGTERM and SIGHUP end it with exit 0 and no lock file; after SIGKILL a new launch starts with no cleanup; two projects run side by side.
  - [x] **2.1 Core export, `claim.ts` and its validation rules**, with the platform branch
  - [x] **2.2 Registry, transaction B1 to B3, bind and port failures, readiness output**
  - [x] **2.3 Graceful shutdown, failure after start, forced ending, the fixed-refusal listener**
  - [x] **2.4 Fixture commands and Studio guards (first part)**
  - **Dependencies:** 1
  - **Requirements:** FR-002 (canonical root, links, relative `--cwd`), FR-003 (Phase B), FR-005, FR-006, FR-007, FR-008, FR-009, FR-010, FR-011, FR-012, FR-026, FR-027, FR-028, FR-029, FR-030, FR-031 (writes only the lock file); AC-004 (output and process; the served identity is 3), AC-005 (rollback ordering), AC-006, AC-007, AC-008, AC-009, AC-010, AC-011, AC-012, AC-013, AC-014, AC-015, AC-017, AC-034 (HTTP keep-alive connections and process end; WebSocket clients complete it in 3), AC-035 (before-claim, claimed and bound steps; the ready-before-open step is 4), AC-036, AC-037, AC-038, AC-039 (snapshot, `rdd validate` unchanged, no Git; confirmed again in 4), AC-042.
  - **Data & Classifications:** `.rdd/studio.lock` (the only project write; record: format, process identifier and, once bound, the credential-free address; non-secret, project-local, no secret in it); the project manifest (read only). Classification: None defined.
  - **Cross-Cutting:** Local-first (loopback only; no registry, global state or database, FR-009, AC-014); version-control independence (no Git, AC-039); knowledge integrity (unrecognized lock content is never overwritten, rollback restores a reused leftover); project isolation; shared Core (`.rdd` path from Core); NFR-1 and NFR-9 through the guards of plan §4.10; NFR-3 bounds that exist at this point (`maxConnections`, timeouts, header size); NFR-4 measured (readiness under 3 s and shutdown under 5 s, recorded in the implementation log); NFR-5 platform branch. Product obligations: N/A.
  - **Verify (after full parent slice):** Standard gate on `apps/studio`, `apps/cli`, `packages/core`, `tools/distribution` (the last only for `platform-ports.test.ts`). New tests: `apps/studio/test/claim.test.ts`, `claim-validation.test.ts`, `lifecycle.test.ts`, `boundary.test.ts` (partial); `apps/cli/test/studio-process.test.ts` (the cases of this slice: AC-004, AC-005, AC-007 to AC-017 including **AC-013 with 10 rounds each of 2, 4 and 8 processes released by one release file**, AC-034 to AC-039 for each signal, EC-7 stdout closed early); `tools/distribution/test/platform-ports.test.ts` (PD-5 characterization on macOS). Unlocked `SC-*`: **None.** SC-003 and SC-004 need the gate and sessions (3), and SC-002, SC-005 and SC-006 need the page or the opener (3 and 4); their lower-layer parts are covered here.
  - **Show-Runners (after tests pass):** None. No profile exists.

- [x] **3. The request gate, session, routes, assets, hardening, bounds and the live channel**
  - **Scope:** plan §3 PD-1; §4.3 and §4.3.1 (PC-1); §4.4 and §4.4.1 (PC-2); §4.5; §4.8; §4.10 (Studio guards, the remainder); §4.1 (`apps/studio` dependencies). **No endpoint accepts anything until the gate has run**, and no byte is written before it except the fixed refusal.
    - Sub-slice 3.1 installs `ws` and `@types/ws` once (R-10; version and integrity pinned by the lockfile) and wires `WebSocketServer({ noServer: true, … })`.
    - The gate as one pure function called first by `request`, `checkContinue`, `checkExpectation`, `upgrade` and the other request-entry listeners (Host, Origin, fetch metadata, body, credential, then route and method); the fixed refusal body and statuses; the takeover of every automatic responder of §4.3.1 (`Expect: 100-continue` with no interim response, other `Expect`, `clientError`, `connect`, `Upgrade` other than `websocket`, the validation of the WebSocket handshake before `ws`, `wsClientError` as a backstop); parser options asserted.
    - Launch credential and session (256 bits, single use, per-port cookie name, `HttpOnly; SameSite=Strict; Path=/`, `303` to `/`, constant-time comparison), with the transport boundary of §4.4.1 asserted by a test, not hidden.
    - Routes (`/launch`, `/`, `/assets/studio.js`, `/assets/studio.css`, `/api/project`, `/api/channel`), the in-memory asset table (exact-path lookup, no decoding, regular files only) with a **minimal static page** standing in for the React page (replaced in slice 4), the hardening headers on every response kind, the bounds of §4.5 (16 WebSocket clients, 4 KiB payload, no body), and the channel (`hello`, 10 s heartbeat, page messages close with 1008, close code 4001 on shutdown). The output prints the credential-bearing launch address with `--no-open` and after the "not available" opener result (the real opener is slice 4); FR-014 output is completed with the address lines.
    - **Demo:** a raw client opens the launch address, follows the `303` to `/`, reads `/api/project`, and receives `hello` on the channel; every hostile request of the scenarios gets the identical fixed refusal; a second instance in the same browser profile does not disturb the first.
  - [x] **3.1 Install `ws` and its types; the gate function, the refusal and the automatic-response takeovers**
  - [x] **3.2 Credential, session and cookie rules (single use, per-port names)**
  - [x] **3.3 Routes, asset table, minimal static page, hardening headers, bounds**
  - [x] **3.4 The live channel, heartbeat, `/api/project`, the launch-address output, guards (remainder)**
  - **Dependencies:** 2
  - **Requirements:** FR-011 (separate credentials and sessions), FR-014 (launch address with `--no-open` or a failed open), FR-016, FR-017, FR-018, FR-019, FR-020, FR-021, FR-022, FR-023, FR-024 (the identity endpoint; the page is 4), FR-025 (the channel; the page is 4), FR-026 (WebSocket close with 4001), FR-031 (no endpoint reads a project file); AC-004 (the served canonical root), AC-016 (the identity served per instance; the page is 4), AC-019 (launch address with `--no-open`; the opener variant is 4), AC-021, AC-022, AC-023, AC-024, AC-025 (generation, entropy, absence from files and state; the opener's argument is 4), AC-026, AC-027, AC-028, AC-029, AC-030, AC-031, AC-032 (the identity under forged headers; the page is 4), AC-033 (the server side: `hello`, 4001, heartbeat; the page is 4), AC-034 (WebSocket clients, one that never answers the close), AC-042; **SC-002, SC-003, SC-004**.
  - **Data & Classifications:** The launch credential and the session value (secret, in memory only, never written, logged or echoed; only SHA-256 digests held); the instance id (random, non-secret); the canonical root and directory name (served at `/api/project`); the assets table (the package's own built files). Classification: None defined.
  - **Cross-Cutting:** NFR-2 (defense in depth within the limits of BR-10: PC-1, PC-2, BR-3), NFR-3 (bounds), NFR-1 (no outbound request; guard), local-first; **BR-10 limits asserted, not claimed away**, including the cookie-transport path of §4.4.1 (R-12, input to the terminal Story); R-11 and R-13 (the guard on the server's listener set and the raw-TCP byte assertions). Product obligations: N/A.
  - **Verify (after full parent slice):** Standard gate on `apps/studio`, `apps/cli` (and dependents). New tests: `apps/studio/test/gate.test.ts`, `session.test.ts`, `server.test.ts`, `automatic-responses.test.ts`, `cookie-transport.test.ts`, `boundary.test.ts` (remainder); `apps/cli/test/studio-scenarios.test.ts` (SC-002, SC-003, SC-004), additions to `studio-process.test.ts` (AC-019 `--no-open` form, AC-025 absence from the lock file and every output). Unlocked `SC-*`: **SC-002, SC-003, SC-004.**
  - **Show-Runners (after tests pass):** None. The slice has no visual surface (a placeholder page), and no profile exists.

- [x] **4. The React page, the opener and the complete command**
  - **Scope:** plan §3 PD-4; §4.7; §4.1 (Vite and React in `apps/studio`); §4.2 B4; §7.1 (component layer); §4.9 (loopback-permitting isolation profile and its positive control only). The command is complete: it opens the browser and the page shows the project and the connection.
    - `src/page/**` (React 19 + TypeScript, Vite build to `dist/page/` with fixed names, one chunk, no inline script or style, no remote URL or font, `prefers-color-scheme` and `prefers-reduced-motion`, a `role="status"` live region): the `connection.ts` state machine (connecting, connected, disconnected, stopped, gave-up; hello check, 25 s silence, at most 5 backed-off attempts to the page's own origin), the `ProjectIdentity` and `ConnectionStatus` components, the tab title; `tsconfig.page.json`; build and typecheck scripts per plan §4.1. The minimal page of slice 3 is replaced.
    - `src/server/opener.ts` (one `execFile("/usr/bin/open", [launchAddress])`, no shell, environment unchanged, never waited on, 10 s limit, registered as an owned resource, ended at shutdown; a missing executable, a non-zero exit, a signal or the limit reported in one line with the launch address; "not available on this platform" without running anything off macOS), and B4 of the transaction with the `ready-before-open` pause point in the fixture command; the output variants of FR-014 and FR-015.
    - The loopback-permitting network block with its positive control (non-loopback refused, loopback permitted), added next to the existing isolation code, unchanged for its existing uses.
    - **Demo:** `rdd studio` opens the default browser (test opener in tests) at the launch address, the page shows the directory name, the canonical root and "Connected", shows "Studio has stopped" after Ctrl-C, and "disconnected" after a kill; with a missing opener the instance keeps serving and the launch address is printed.
  - [x] **4.1 Page build, state machine and components**, with their unit and component tests
  - [x] **4.2 Opener, B4, the `ready-before-open` pause point and the output variants**
  - [x] **4.3 Loopback-permitting isolation profile and positive control**
  - [x] **4.4 Scenario and process tests; the `page-build` and boundary checks for the page**
  - **Dependencies:** 3
  - **Requirements:** FR-013, FR-014, FR-015, FR-021 (page-level: no service worker, no inline code), FR-024 (page), FR-025 (page), FR-027 (SIGHUP, SIGINT, SIGTERM at `ready-before-open`), FR-031 and NFR-1 (page bundle with no origin but its own; no non-loopback connection under the block); AC-004 (complete), AC-016 (each page shows its own project), AC-018, AC-019 (with the opener), AC-020, AC-025 (the credential absent from every process argument other than the opener's, read through the test opener's record), AC-032 (page), AC-033 (page), AC-035 (including `ready-before-open`), AC-039 (confirmed with the full command, with and without `.git`, tripwire `git`), AC-040 (page build and the process-level runs under the block), AC-042; **SC-001, SC-005, SC-006**.
  - **Data & Classifications:** The project's directory name and canonical root (shown on the page and in the terminal; local only); the launch address (passed to the opener as a process argument, the residual stated under BR-10, never persisted); no browser storage (no `localStorage`, `sessionStorage` or service worker). Classification: None defined.
  - **Cross-Cutting:** NFR-6 (accessibility baseline: live region, heading, system light and dark, reduced motion, relative units, zoom); BR-9 (the page never masks "stopped" or "disconnected"); BR-10 (the launch-address exposure in the process list is a disclosed residual, bounded by single use); local-first (no CDN, font or remote script; bundle-origin check); PD-5 wording in `--help` (already in slice 2) confirmed. The by-hand check of NFR-5 and NFR-6 is slice 7. Product obligations: N/A.
  - **Verify (after full parent slice):** Standard gate on `apps/studio`, `apps/cli`, `packages/core`, `tools/distribution` (the isolation code). New tests: `apps/studio/test/page/connection.test.ts`, `page/render.test.tsx`, `page-build.test.ts`, `opener.test.ts`, `boundary.test.ts` (page guards); `apps/cli/test/studio-scenarios.test.ts` (SC-001, SC-005, SC-006), additions to `studio-process.test.ts`; the isolation positive-control test in `tools/distribution`. Unlocked `SC-*`: **SC-001, SC-005, SC-006.**
  - **Show-Runners (after tests pass):** None. This slice is user-facing, but no Show-Runner profile exists to apply, so there is no brief and no review (`AGENTS.md` §7: do not impersonate a Show-Runner). The by-hand browser check of slice 7 is the Product Owner-authorized substitute for real-browser evidence.

- [x] **5. What ships: Studio and its third-party code inside the one package**
  - **Scope:** plan §3 PD-3; §4.9 (layout, packing, verification); §4.1 (`tools/distribution`); §8 gate PA-1. The tarball contains the built Studio, the vendored `ws` and the notices; the contract is the independent reference.
    - **Gate PA-1 first:** the proposed inventory (components `studio` and `ws`, the notices entry, the new policy `vendored-third-party-code` with its exact allow list, the exclusion replaced by "Studio sources, tests, configuration and Vite tooling", the vendored map in `descriptor.json`) is presented, **together with the current state of the contract as committed** (98 entries, methodology `2.1.0`), for the Product Owner's review. **Sub-slice 5.2 does not begin without the Product Owner's explicit approval of the inventory and policy.** The contract is not adjusted to fit a build.
    - `lib/ws/**` vendored byte for byte from the locked copy (its own `package.json`, no `type`, `LICENSE`), `THIRD-PARTY-NOTICES.md` at the package root, the staged page built by Vite's JavaScript API into the staging area (never the shared `dist/`) and a test that it equals the shared build (fallback of R-4 recorded if not), the Studio server modules emitted like the other components, the specifier rewrite with one declared vendored mapping (`ws` → `lib/ws/wrapper.mjs`; any other bare specifier still refused), the closure check treating `lib/ws/**` as an opaque, digest-pinned component, the bounded scan over the page bundle and vendored files.
    - The package still declares **no dependency and no script**; `no-native-modules` and `no-install-scripts` keep their empty allow lists.
    - **Demo:** a candidate is staged and `verify` passes with the new inventory; the notices file names every shipped third-party component; `lib/ws/**` equals the locked `node_modules/ws` byte for byte; an installed `rdd studio --help` works.
  - [x] **5.1 Gate PA-1: present the inventory and policy; apply only after approval**
  - [x] **5.2 Contract change: inventory, policy, exclusions, descriptor; notices file**
  - [x] **5.3 Packing: Studio emission, the staged page, vendored `ws` and its specifier rewrite**
  - [x] **5.4 Closure with the vendored component; scan; byte-equality and bundle-origin checks; matrix cases `studio --help` and one usage error**
  - **Dependencies:** 4
  - **Requirements:** FR-032 (contents of the package; the installed run is 6), NFR-8 (licensing; notices and policy), NFR-9 (Sandbox stays excluded; exclusions test), NFR-1 (page bundle references no other origin); AC-040 (the page bundle and package contents), AC-041 (the tarball's contents; the installed run is 6).
  - **Data & Classifications:** The package contents and the vendored `ws` (MIT) and the bundled React, React DOM and scheduler (MIT); the repository's `node_modules/ws` (read only, for the byte comparison); the existing methodology resources, manifest and ledger (read only, byte-identical; Story 001's entries untouched, R-9). Classification: None defined.
  - **Cross-Cutting:** Distribution integrity (exact inventory in both directions; one offline self-contained package); open-source accessibility (every shipped component MIT, notices file, policy); sandbox isolation (Sandbox excluded); R-4, R-8 (vendored CommonJS under an ESM root); R-9 (Studio-only contract additions; pinned assertions of Story 001's facts that change are listed in Story 002's register). Product obligations: N/A.
  - **Verify (after full parent slice):** Standard gate on `tools/distribution` (and dependents `apps/cli`, `apps/studio`, `packages/core`, `tools/methodology`, whichever the repository's selection reports as dependents). Extended and new tests: inventory, policy, exclusions and notices tests; vendored `ws` byte-equality and lockfile version; the staged page equals the shared build; the rewrite of `ws` and the refusal of any other bare specifier; closure with the vendored component; the bundle-origin check; the matrix cases `studio --help` and a usage error (platform-independent). Unlocked `SC-*`: **None.** SC-001's installed form is slice 6.
  - **Show-Runners (after tests pass):** None. No user-facing surface changes in this slice, and no profile exists.

- [x] **6. Installed-package verification and the statement forms**
  - **Scope:** plan §3 PD-8; §4.9 (installed-package verification, isolation profile use, statement and consistency); §8 gate PA-2.
    - `tools/distribution/test/installed-studio.test.ts` (macOS only): from the installed package, from an unrelated working directory, in a temporary initialized project, with `--no-open` and inside the loopback-permitting block: start and report, a launch, a request and a WebSocket exchange, a second launch, SIGTERM shutdown, and the absence of any non-loopback connection.
    - Statement and consistency tooling, **backward compatible**: the claim forms (`studio` verified with OS and Node version; `not re-run for this candidate` for `multi-node` and `linux`, with a reason; the loopback-permitting isolation wording; `studio-browsers`), the required disclosures (`studio-guarantees` including the cookie-transport path of §4.4.1, `studio-browsers`, `studio-wildcard-port`, `bundled-methodology-scope`), the gate-order rule that `multi-node` and `linux` may be absent **only** together with their `not-re-run` claims, and the rule that `studio-browsers` is accepted only with a by-hand record bound to the same SHA-256. Each new reason code has a negative test. A candidate with the full matrix evidence still passes unchanged.
    - **Gate PA-2:** the proposed statement text (guarantees and non-guarantees of BR-10, the cookie-transport path, PD-5, the bundled methodology's verification scope, the `not re-run` forms) is presented for the Product Owner's review **before slice 7**; it is revised on request.
    - **Demo:** the installed Studio starts, serves one launch and one channel exchange and stops cleanly inside the loopback-permitting block; the consistency gate accepts a synthetic archive with the new forms and rejects one for each new reason.
  - [x] **6.1 `installed-studio.test.ts` and the use of the isolation profile**
  - [x] **6.2 Statement forms, required disclosures and the consistency reason codes, with negatives and the backward-compatibility test**
  - [x] **6.3 `tests/README.md` additions for the Studio distribution checks and the finalization variant**
  - [x] **6.4 Gate PA-2: present the statement text; apply the Product Owner's revisions**
  - **Dependencies:** 5
  - **Requirements:** FR-031 and NFR-1 (installed run under the block, no non-loopback connection), FR-032 (offline installed run), FR-034 (the statement's disclosure vocabulary; the product knowledge is Reconcile), NFR-5 (macOS and one Node version, claimed as exactly that); AC-011 (installed form), AC-034 (installed form, SIGTERM), AC-040 (under the block, installed), AC-041, AC-043 (the statement side: required disclosures and the absence of overclaims); SC-001's installed form.
  - **Data & Classifications:** The installed package, a temporary project and isolated home and temporary directories; synthetic statements and archives for the consistency tests. No evidence is written to the repository in this slice. Classification: None defined.
  - **Cross-Cutting:** Evidence discipline (a claim is exactly as strong as its evidence; `not re-run` is stated rather than implied); BR-10 and FR-034 (no claim of protection against same-user, privileged or compromised-environment attackers); R-9 (no Story 001 result is carried to a Studio digest, and nothing is edited in Story 001's artifacts); local-first (the isolation positive control). Product obligations: N/A.
  - **Verify (after full parent slice):** Standard gate on `tools/distribution` (and dependents). New or extended tests: `installed-studio.test.ts`, the statement and consistency tests with each new reason code and its negative, the backward-compatibility test, the isolation positive-control use. Unlocked `SC-*`: **None new** (SC-001's installed form runs here; the scenario was unlocked in slice 4).
  - **Show-Runners (after tests pass):** None. No profile exists; the Product Owner's gate PA-2 reviews the statement text.

- [x] **7. Final candidate, evidence and the manual browser verification** *(closed under Product Owner-approved deferrals, 2026-12-08: the `npm-test` gate not passed, `RB-001`; the manual browser verification partial, the `consistency` gate refused and the final candidate's re-verification deferred, `RB-002` covering `Q-007`; not fully verified, not release-ready)*
  - **Progress (2026-12-08):** 7.1 and 7.2 done. 7.3 done except the `npm-test` gate (not passed; **RB-001**). 7.4: the Product Owner performed part of the Safari check (opens, identity and Connected, credential removed from the address bar) and **deferred every other check, including Chrome, to pre-release stabilization (Issue Q-007)**; the deferred checks are not passed. 7.5: the `consistency` gate ran once and **refused** (the `studio-browsers` claim is unsupported: two findings), and the sanitized bundle `evidence/f3ccf1dda38ae4847ab673614704ab3088a089f2339f0bb1aa160aa0858e3a5e/` was written. **Slice 7 is not marked complete**: the candidate's statement claims browser verification the evidence does not support, so formal completion awaits the Product Owner's decision (log: options C and B). Detail: [03-implementation-log.md](./03-implementation-log.md).
  - **Scope:** plan §7.6, §4.9.1, §8 boundary 6, `tests/README.md` finalization procedure with the PD-8 forms. **No commit at any step.**
    - **7.1** Finalize `contract/PLATFORMS.md` with the canonical claims (no digest) from the Product Owner-approved statement text of slice 6, and record the `statement-fingerprint` gate **before** packing.
    - **7.2** `build` gate, then the `pack` gate (the direct command, never the convenience script): the final candidate and its SHA-256.
    - **7.3** On that exact file: `lint`, `typecheck`, `npm-test` (with `RDD_DISTRIBUTION_TARBALL` and `RDD_DISTRIBUTION_SHA256`; macOS, Node 24.22.2) and the Studio installed checks; **`multi-node` and `linux` are not run**, and the statement says `not re-run for this candidate`; the safeguard probe only as the finalization procedure requires for this candidate. Each gate records its own observed exit status and the artifact's SHA-256.
    - **7.4 Gate PA-3 (manual Safari and Chrome verification).** **Required before the Story completes**, and run **only after the Product Owner explicitly authorizes it** (plan §7.6). The agent prepares the installed candidate and a temporary project; the steps are performed by hand by the Product Owner (or by the agent through desktop control only if the Product Owner authorizes that too). One run each in the current Safari and Google Chrome with the installed final candidate: the browser opens on the page; the address bar shows `http://127.0.0.1:<port>/` without the credential; identity and "Connected" shown and announced by VoiceOver; light and dark follow the system; Ctrl-C shows "Studio has stopped"; reloading the launch address is refused; two instances in one profile both work; DevTools shows no service worker, no request to another origin and the cookie flags. Recorded in `tests/status/TEST-STATUS-by-hand.md` with browser and OS versions, each step's outcome and the candidate's SHA-256, plus a sanitized copy in the candidate's evidence; no credential, cookie value or personal path is recorded. A failed step is classified under `TEST_METHODOLOGY.md` §6; a product defect means a new candidate and every gate again. **Without the authorization the Story cannot complete**, and the statement and knowledge would have to say "not verified in a real browser".
    - **7.5** The `consistency` gate (the `studio-browsers` claim bound to the same SHA-256), then the tracked, sanitized bundle `evidence/<sha256>/` in this Story folder (stopping for the Product Owner on any credential-shaped hit or more than 5 MiB); the finalization record; measured durations compared with plan §7.7 and NFR-4.
    - Any failure, or any byte that must change, means a **new candidate and every gate again**; no result is carried from one digest to another.
    - **Demo:** `consistency` passes on the final tarball; the tracked bundle opens record by record, every record carrying the artifact's SHA-256 and an observed exit status; the by-hand record shows both browsers.
  - **Dependencies:** 1, 2, 3, 4, 5, 6
  - **Requirements:** FR-019, FR-020, FR-021 (browser-facing behavior, by hand), FR-024, FR-025 (by hand), FR-032, FR-034 (the package statement); NFR-4 (measured), NFR-5, NFR-6 (by hand); AC-026, AC-028, AC-033 (by hand; automated in 3 and 4), AC-041, AC-043 (statement); the final runs of SC-001 to SC-006 inside the `npm-test` gate against the final candidate.
  - **Data & Classifications:** The final tarball (untracked, kept until Reconcile recomputes its digest), the raw evidence copy **outside** the repository, the tracked sanitized bundle (JSON and text only, at most 5 MiB), the by-hand record (sanitized: browser and OS versions and step outcomes only). Classification: None defined; no credential, cookie value or personal datum is intended in any record, and the scan is bounded detection, stated as such.
  - **Cross-Cutting:** Constitution §8 (tracked evidence limited to sanitized records; never tarballs, binaries or credentials); R-9 (Story 008's bundle and Story 001's records stay byte-unchanged; the statement claims only what was verified for its own digest; `bundled-methodology-scope` disclosed); R-3 (Safari and Chrome handling confirmed by hand); PD-8 (macOS with Node 24.22.2 claimed exactly; multi-Node and Linux `not re-run`); resource proportion (spec §11: no real-agent run, no repetition of unaffected verification, mindful of shared subscription limits). Product obligations: N/A.
  - **Verify (after full parent slice):** The gates of plan §4.9 and `tests/README.md` for this candidate (`statement-fingerprint`, `build`, `pack`, `lint`, `typecheck`, `npm-test`, the Studio installed checks, `consistency`), each its own command with its own independently observed exit status; then the by-hand verification of gate PA-3. Unlocked `SC-*`: **None new.** SC-001 to SC-006 run inside the `npm-test` gate against the final candidate.
  - **Show-Runners (after tests pass):** None. No profile exists. The Product Owner reviews the tracked bundle, the finalization record and the by-hand record.

## Traceability

### Functional requirements

| Requirement | Slices |
|---|---|
| FR-001 | 1 |
| FR-002 | 1 (resolution), 2 (canonical root, links, relative `--cwd`), 3 (served identity) |
| FR-003 | 1 (Phase A), 2 (Phase B) |
| FR-004 | 1 |
| FR-005 | 2 |
| FR-006 | 2 |
| FR-007 | 2 |
| FR-008 | 2 |
| FR-009 | 2 |
| FR-010 | 2 |
| FR-011 | 2, 3 |
| FR-012 | 2 |
| FR-013 | 4 |
| FR-014 | 3 (launch address with `--no-open`), 4 (with the opener) |
| FR-015 | 4 |
| FR-016 | 3 |
| FR-017 | 3 |
| FR-018 | 3 |
| FR-019 | 3, 7 (by hand) |
| FR-020 | 3, 7 (by hand) |
| FR-021 | 3, 4 (page level), 7 (by hand) |
| FR-022 | 3 |
| FR-023 | 3 |
| FR-024 | 3 (identity endpoint), 4 (page) |
| FR-025 | 3 (channel), 4 (page) |
| FR-026 | 1 (SIGHUP routing), 2, 3 (WebSocket close) |
| FR-027 | 1 (second signal), 2, 4 (the `ready-before-open` step) |
| FR-028 | 2 |
| FR-029 | 2 |
| FR-030 | 2 |
| FR-031 | 2 (writes only the lock file), 3 (no endpoint reads a project file), 4 (bundle), 6 (installed run under the block) |
| FR-032 | 5 (contents), 6 (installed offline run), 7 |
| FR-033 | 1, 2, 3, 4 (every outcome) |
| FR-034 | 6 (statement vocabulary), 7 (the final statement); the product knowledge is Reconcile |

### Acceptance criteria

| Criterion | Slices |
|---|---|
| AC-001 | 1 |
| AC-002 | 1 |
| AC-003 | 1 |
| AC-004 | 2 (output and process), 3 (served root), 4 (complete) |
| AC-005 | 1 (Phase A), 2 (rollback ordering) |
| AC-006 | 2 |
| AC-007 | 2 |
| AC-008 | 2 |
| AC-009 | 2 |
| AC-010 | 2 |
| AC-011 | 2, 6 (installed form) |
| AC-012 | 2 |
| AC-013 | 2 |
| AC-014 | 2 |
| AC-015 | 2 |
| AC-016 | 3 (identity served per instance), 4 (each page shows its own project) |
| AC-017 | 2 |
| AC-018 | 4 |
| AC-019 | 3 (`--no-open`), 4 (with the opener) |
| AC-020 | 4 |
| AC-021 | 3 |
| AC-022 | 3 |
| AC-023 | 3 |
| AC-024 | 3 |
| AC-025 | 3 (generation, absence from files and state), 4 (process arguments) |
| AC-026 | 3, 7 (by hand) |
| AC-027 | 3 |
| AC-028 | 3, 7 (by hand) |
| AC-029 | 3, 4 (page build), 7 (by hand) |
| AC-030 | 3 |
| AC-031 | 3 |
| AC-032 | 3 (identity under forged headers), 4 (page) |
| AC-033 | 3 (server side), 4 (page), 7 (by hand) |
| AC-034 | 2 (process end), 3 (WebSocket clients), 6 (installed form) |
| AC-035 | 2 (before-claim, claimed, bound), 4 (ready-before-open) |
| AC-036 | 2 |
| AC-037 | 2 |
| AC-038 | 2 |
| AC-039 | 2, 4 (full command) |
| AC-040 | 4 (page build; process-level runs under the block), 5 (package contents), 6 (installed run under the block) |
| AC-041 | 5 (contents), 6 (installed run), 7 (final candidate) |
| AC-042 | 1, 2, 3, 4 (every outcome) |
| AC-043 | 6 (the required disclosures), 7 (the final statement); the product knowledge is Reconcile |

### Scenarios

| Scenario | Unlocked by | Also run in |
|---|---|---|
| SC-001 | Slice 4 | Slice 6 (installed form), slice 7 (inside the `npm-test` gate of the final candidate) |
| SC-002, SC-003, SC-004 | Slice 3 | Slice 7 |
| SC-005, SC-006 | Slice 4 | Slice 7 |

All six scenarios are within the Story's budget of 3 to 6. The manual browser verification (PC-4) is recorded verification, not a scenario.

### Non-functional requirements

| NFR | Slices |
|---|---|
| NFR-1 (local-first, private) | 2 (guards), 3 (no outbound request; guard), 4 (bundle; process runs under the block), 5 (bundle origin), 6 (installed run under the block) |
| NFR-2 (security posture) | 3 (gate, PC-1, PC-2, session), 7 (by hand) |
| NFR-3 (bounded resource use) | 2 (connection and header bounds), 3 (WebSocket and payload bounds) |
| NFR-4 (responsiveness) | 2 and 3 (timing assertions), 7 (recorded) |
| NFR-5 (platforms) | 2 (platform branches), 6 (claimed as macOS, one Node version), 7 (by hand) |
| NFR-6 (accessibility baseline) | 4, 7 (by hand) |
| NFR-7 (test isolation and proportion) | Every slice |
| NFR-8 (licensing) | 5, 6 |
| NFR-9 (separation) | 1 (guards), 2, 5 (exclusions) |

### Business rules, plan decisions and risks

| Obligation | Where it is delivered and verified |
|---|---|
| BR-1 to BR-2 (project scope, methodology authority) | 1, 2 |
| BR-3 (request gate), BR-4 (every protection holds for a later shell on the same channel) | 3 |
| BR-5 (instances share nothing), BR-6 (instance equals process, no daemon), BR-7 (no process is ever signaled that is not verified as its own) | 2 (BR-5 and BR-3's independence of sessions also in 3) |
| BR-8 (transactional startup) | 2, 4 |
| BR-9 (truthful page states) | 4 |
| BR-10 (guarantees and limits) | 3 (asserted), 4 (opener residual), 6 (statement), 7 (statement and by hand); knowledge at Reconcile |
| PD-1 (`node:http` + `ws`) | 3 |
| PD-2 (kernel lock), PD-5 (wildcard port disclosed), PD-7 (transient start message) | 2 |
| PD-3, PD-8 (third-party code, statement) | 5, 6, 7 |
| PD-4 (opener) | 4 |
| PD-6 (`foregroundService`) | 1 |
| PC-1 (automatic responses), PC-2 (cookie transport) | 3 |
| PC-3 (lock file validation) | 2 |
| PC-4 (manual Safari and Chrome verification) | 7 |
| R-9 (Story 001 coordination) | 5, 6, 7 |
| R-3, R-4, R-8 | 7 (R-3 by hand), 5 (R-4, R-8) |
| R-12 (cookie transport; input to the terminal Story) | 3 (asserted), 6 and 7 (disclosed) |
| Gates PA-1, PA-2, PA-3 | 5, 6, 7 |

### Plan obligations that need no slice

Persistence and API beyond the routes above (plan §5): none beyond what slices 2 and 3 deliver. **Fundamental knowledge updates** (plan §6: `product/cli.md`, new `product/studio.md` and `technical/studio.md`, `product/distribution.md`, `technical/distribution.md`, `technical/workspace-architecture.md`, `technical/build-and-tooling.md`, `testing/test-infrastructure.md`, the `README.md` index) are made at `/rdd-reconcile`, not in any slice here; they carry FR-034 and AC-043's knowledge side.

# 002-studio-foundation — Reconciliation

Closure audit of Story `v2/002-studio-foundation` (Studio Foundation) against its approved specification (revision 2), plan (revision 2) and tasks, and the evidence of its implementation. Reconciled on 2026-12-08 under the Product Owner's instruction of that day. **Nothing was committed, pushed or published.** The implementation log ([03-implementation-log.md](./03-implementation-log.md)) holds the history; the verified current knowledge is in Fundamental ([`product/studio.md`](../../../../fundamental/product/studio.md), [`technical/studio.md`](../../../../fundamental/technical/studio.md)).

## 1. Closure decision and what it does not mean

- **The Story is closed under explicit Product Owner deferrals, not because every planned verification passed.** The Product Owner accepted the documented implementation and verification limitations for continued internal development, designated Issue `Q-007` a Release Blocker (`RB-002`), registered `RB-001`, and directed Reconcile to proceed to the extent the methodology permits. Reconcile applies the methodology's rule that approved deferrals may be recorded and that Story closure is neither issue closure nor release approval. Plan clarification **PC-4** ("the manual browser verification is required before Story completion") was **superseded by the Product Owner's decision of 2026-12-08**: the check was performed in part and the rest deferred; the obligation stays open as `Q-007`/`RB-002`, it is not waived.
- **The Studio candidate is a development candidate. It is not fully verified and not release-ready.** Four facts are preserved and must not be softened by this closure: (1) the `npm-test` gate **did not pass** (first attempt rejected by the reporter, second 2,909 of 2,910; `RB-001`); (2) the `consistency` gate **refused** the candidate (two unsupported `studio-browsers` claims; `RB-002`); (3) the real-browser verification is **partial** (Safari, three checks) and **everything else is deferred, not passed**, including Chrome, VoiceOver and the appearance checks; (4) Node.js 20 and 22 and Linux were **not re-run** (decision D-11, stated in the candidate's statement).
- **Known inconsistency left in place by instruction.** The candidate's `tools/distribution/contract/PLATFORMS.md` (inside the tarball) still states that Studio's page was checked by hand in Safari 27.2 and Chrome 158.0.8127.108. The evidence supports neither as stated. The Product Owner excluded product changes and new verification from this Reconcile, and a correction needs a new candidate and every gate again; it is part of `RB-002`. Fundamental describes the evidence, not that statement.

## 2. Requirement audit

Outcomes: **Implemented** (delivered as specified and verified by the evidence named), **Partial** (part delivered or verified; the missing part has an approved disposition and a tracker reference). There is no **Changed**, **Deferred** or **Dropped** requirement. Verification means the deterministic automated suites listed in the plan §7.4, run at each parent-slice gate (slices 1 to 6, each passing on its recorded attempt, see the circuit-breaker record in the log) and again in the final full run (2,909 of 2,910; the one failure is a test of `rdd agents`, not of this Story).

### Functional requirements

| FR | Outcome | Evidence |
|---|---|---|
| FR-001 to FR-004 (command, project, initialized project and phases, `--port`) | Implemented | AC-001 to AC-005; `studio.test.ts`, `studio-output.test.ts`, `studio-process.test.ts`, SC-006 |
| FR-005 to FR-007 (loopback only, port selection, conflicts) | Implemented | AC-006 to AC-010; `studio-process.test.ts`, `platform-ports.test.ts` (PD-5 characterization), SC-006 |
| FR-008 to FR-012 (one instance, exclusivity, stale state, independence, exclusivity not establishable) | Implemented | AC-011 to AC-017; `claim.test.ts`, `claim-validation.test.ts`, SC-002, SC-003, SC-006 |
| FR-013 to FR-015 (opening the browser, output, browser unavailable) | Implemented | AC-018 to AC-020; `opener.test.ts`, `open-step.test.ts`, SC-001 |
| FR-016 to FR-018 (Host, Origin, credential) | Implemented | AC-021 to AC-025; `gate.test.ts`, `session.test.ts`, `automatic-responses.test.ts`, SC-004 |
| FR-019 (session) | Implemented (automated); the real-browser confirmation is **Partial** | AC-026, AC-027; `session.test.ts`, SC-001, SC-003; Safari: credential removed from the address bar (by hand, 2026-12-08); `Q-007`, `RB-002` |
| FR-020 to FR-023 (instances in one browser, hardening, minimal surface, refusals reveal nothing) | Implemented | AC-028 to AC-031; `server.test.ts`, `cookie-transport.test.ts`, `page-build.test.ts`, SC-002, SC-004 |
| FR-024, FR-025 (project identity, live channel) | Implemented | AC-032, AC-033; `render.test.tsx`, `connection.test.ts`, SC-001, SC-002 |
| FR-026 to FR-030 (graceful shutdown, interruptions, failure after start, no leftovers, owned resources) | Implemented | AC-034 to AC-038; `lifecycle.test.ts`, SC-001, SC-003, SC-005 |
| FR-031 (read-only toward the project, no non-loopback connection) | Implemented | AC-039, AC-040; SC-005; the Studio guards; the installed run inside the loopback-only block |
| FR-032 (distribution) | **Partial** | Ships and runs from the installed package offline (installed Studio run; `lib/studio`, `lib/ws`, `THIRD-PARTY-NOTICES.md`; 133-entry inventory); verified on macOS with Node.js 24.22.2 only (decision D-11). "The package statement and its consistency evidence remain truthful" is **not met**: the consistency gate refused (`RB-002`) |
| FR-033 (CLI contract) | Implemented | AC-042; `run.test.ts`, `registry.test.ts`, `process.test.ts` |
| FR-034 (stated limits) | Implemented | AC-043; `product/studio.md` (guarantees and non-guarantees, the cookie-transport path); the statement's required disclosures `studio-guarantees`, `studio-platform`, `studio-wildcard-port`, `studio-browsers` |

### Acceptance criteria

All 43 are implemented and verified except two.

| AC | Outcome | Evidence or gap |
|---|---|---|
| AC-001 to AC-025, AC-027 to AC-040, AC-042, AC-043 | Implemented | The tests named in the plan §7.5, and SC-001 to SC-006 for the criteria they list; AC-016 and AC-033 by the identity each instance serves and the page's rendering and state machine (no browser is driven, by the approved strategy) |
| **AC-026** (session establishment) | **Partial** | The automated half (raw clients and component tests) passed; the "one by-hand check in Safari and Chrome" was done in part: Safari showed the page without the credential in the address bar; the other steps and Chrome are deferred (`Q-007`, `RB-002`) |
| **AC-041** (installed package, statement and consistency gate) | **Partial** | The installed behavior of AC-004, AC-007, AC-011 and AC-034 with non-loopback connections blocked passed, and the package holds no Sandbox or development tooling; "the package statement and its consistency gate pass" is **not met**: the consistency gate refused with two findings (`RB-002`). "States that the complete matrix was not re-run" is met |

### Scenarios

| SC | Outcome | Evidence |
|---|---|---|
| SC-001 start, use and stop | Executed successfully | `studio-scenarios.test.ts`; installed form: `installed-studio.test.ts` and the `studio` gate (`runs/studio.json`) |
| SC-002 two projects, a second launch | Executed successfully | `studio-scenarios.test.ts` |
| SC-003 recovery after SIGKILL | Executed successfully | `studio-scenarios.test.ts` |
| SC-004 hostile requests | Executed successfully | `studio-scenarios.test.ts` |
| SC-005 interruption, forced ending, failure after start | Executed successfully | `studio-scenarios.test.ts` (inside the loopback-only block with its positive control) |
| SC-006 refused starts leave nothing behind | Executed successfully | `studio-scenarios.test.ts` |

### Non-functional requirements and business rules

| Requirement | Outcome | Evidence or gap |
|---|---|---|
| NFR-1 local-first, NFR-2 security posture, NFR-7 test isolation, NFR-8 licensing, NFR-9 separation | Implemented | AC-040, guards, `gate`, `session`, `automatic-responses`, `cookie-transport`; the policy and notices tests; the boundary tests |
| NFR-3 bounded resource use | Implemented, with one recorded limit | `server.test.ts` bounds; the request timeout is set but cannot be exercised (no request has a body); the header timeout is |
| **NFR-4** responsiveness | **Partial** | Shutdown is asserted under 5 s and measured at 2023 ms in the installed run; **readiness (about 3 s as a candidate) was not measured**: Issue `Q-008` |
| **NFR-5** platforms and browsers | **Partial** | macOS with Node.js 24.22.2 verified; Safari in part; **Chrome, Node.js 20 and 22 and Linux not verified** (`Q-007`, `RB-002`, decision D-11) |
| **NFR-6** accessibility baseline | **Partial** | The live region, the heading, the system light and dark and reduced-motion media queries are present and covered at component level; **VoiceOver announcement and the appearance behavior in a browser are deferred** (`Q-007`) |
| BR-1 to BR-10 | Implemented | The requirements above; BR-10's guarantees and limits are in `product/studio.md` |

## 3. Verification and review outcomes

| Gate (candidate `f3ccf1dd…8e3a5e`, 283,917 bytes, 133 entries) | Outcome |
|---|---|
| statement-fingerprint, build, pack, lint, typecheck | Passed |
| `multi-node`, Node.js 24.22.2 only | Passed |
| `studio` (installed Studio, loopback-only block, positive control) | Passed |
| `safeguard` | Passed |
| `npm-test` | **Not passed**: attempt 1 rejected by the reporter (concurrent writes by other Story sessions changed the tree), attempt 2 recorded 2,909 of 2,910 (`RB-001`); a focused investigation classified the failure as a pre-existing process-group termination race plus a PID-file synchronization defect in the test, not a regression of this Story (the raw investigation is outside the repository; its summary is in the log) |
| `consistency` | **Refused** (exit status 1): `unsupported-claim` for `PLATFORMS.md:43` (Safari 27.2) and `PLATFORMS.md:44` (Chrome 158.0.8127.108); no other finding (`RB-002`) |
| Node.js 20.19.0, 22.12.0, Linux | Not run (recorded `not-run`, statement `not-rerun` claims) |
| Manual browser verification (PA-3) | **Partial**: Safari 27.2, macOS 27.2.1, three checks passed (opens, identity and "Connected", credential removed from the address bar); every other check **deferred, not passed**; no browser record entered into the evidence (`record-browser` knows only `passed` and `failed`). [`tests/status/TEST-STATUS-by-hand.md`](../../../../../tests/status/TEST-STATUS-by-hand.md) |

- **Product Methodology:** `PRODUCT_METHODOLOGY.md` holds only its heading, so no obligation applied. **Show-Runners:** none configured, so no review applied or was substituted. Data classification: none defined.
- **Evidence:** the tracked, sanitized bundle [`evidence/f3ccf1dda38ae4847ab673614704ab3088a089f2339f0bb1aa160aa0858e3a5e/`](./evidence/f3ccf1dda38ae4847ab673614704ab3088a089f2339f0bb1aa160aa0858e3a5e/) holds every record, the failed ones included. The raw evidence, the tarball, the installed copy and the investigation of `RB-001` stay in `~/rdd-toolkit-evidence/002-studio-foundation/` outside the repository, **retained** until the Product Owner decides otherwise (they back `RB-001` and `RB-002`).
- **`tests/status/TEST-STATUS.md`** keeps the reporter's rows: the failed row of the `rdd agents` SIGTERM test and all passed rows of the final run; nothing was edited by hand.
- **A disclosed incident of the implementer's own tooling:** a mistaken shell quoting during the closure documentation started a full `npm test` that was stopped about 90 seconds in, before it recorded anything (no row of `TEST-STATUS.md` changed; not a verification attempt, not counted). An earlier root-level test run (slice 4) may have asked the system to open stale launch addresses (harmless). Both are in the log.

## 4. Deviations from the approved artifacts (each recorded in the log, none silent)

Product Owner-approved: the inventory of 133 entries instead of the approved 132 (the module `ws-add-ons.ts`, D-4 of gate PA-1); D-4's switch-before-load design instead of the proposed alternative; `PLATFORMS.md` with `not-rerun` claims for Node.js 20, 22 and Linux and the exact DS-2 wording (gate PA-2); PC-4 superseded as stated in §1. Implementation readings, within the plan's intent: `requireHostHeader: false` (so the gate, not Node, refuses a missing `Host` with the fixed body); `connectionsCheckingInterval` 1 s (Node's default 30 s would make the 5 s header timeout 35 s); the opener uses `spawn` with `stdio: "ignore"`, not `execFile`; the loopback-permitting network profile uses three separate allow rules, because the plan's two-rule form does not block; the Studio network-block helper lives in `apps/cli/test/` (and the distribution tooling carries the same profile), `platform-ports.test.ts` in `apps/studio/test`; the page is built in production mode with Vite's native config loader; `STUDIO_LOCK_PATH` was added to Core in slice 1; the page-origin check admits exactly two inert URL-shaped strings of React; AC-005 uses the shared not-initialized message of FR-003. Pinned assertions of existing tests that changed are in the assertion change register of the log (each replaced by its Studio-aware equivalent, none weakened).

## 5. Registries

| Record | State |
|---|---|
| `RB-001` (process-group termination race; PID-file defect in the test) | Open, designated by the Product Owner, deferred to pre-release stabilization |
| `RB-002` (browser verification, unsupported statement claims, final candidate re-verification; covers `Q-007`) | Open, designated by the Product Owner on 2026-12-08 |
| `Q-007` (outstanding real-browser verification) | Open, cross-referenced to `RB-002` |
| `Q-008` (readiness time not measured) | Open, new, non-blocking |
| `Q-003`, `Q-006` | Unchanged; Studio does not touch them |

**Remaining Release Blockers of version v2 associated with this Story: `RB-001` and `RB-002`.** Settlement requires the Product Owner's verification in the project-approved release verification environment; this Reconcile settles neither, and Story closure does not.

## 6. Fundamental knowledge

Created: `product/studio.md` (behavior, protection, lifecycle, the BR-10 guarantees and non-guarantees including the cookie-transport path, limitations and the verification state, first) and `technical/studio.md` (workspace, server modules, the CLI's `foregroundService` extension, guards, seams and suites). Updated: `product/cli.md` (seven commands, `rdd studio`, `foregroundService`, SIGHUP and `onForcedEnding`, the process-execution and write boundaries, "Studio does not exist" removed), `product/distribution.md` and `technical/distribution.md` (Studio, `ws` and the page in the package, the policy, the statement forms, the state of the development candidate beside the last fully verified candidate), `technical/workspace-architecture.md` (the `studio` workspace and the `cli` → `studio` edge), `technical/build-and-tooling.md` (Studio's build, the second tsconfig, the last full run), `testing/test-infrastructure.md` (the Studio suites, current counts, no browser tests) and `README.md` (index, "not yet established"). **Unchanged, with reason:** `product/project-validation.md` (Studio adds no finding and no rule), `product/agent-integrations.md` (Studio starts no agent), `product/methodology-updates.md` (the `update.lock` precedent is untouched), and the methodology documents (the methodology `2.1.0` that the package now bundles is reconciled by Story `v2/001`, which is not closed; the distribution documents say so). Nothing was promoted that is unimplemented or unverified: the real-browser results and the platform matrix are stated as not verified.

## 7. Hubs and links

The Story hub's `Relevant tags` now include `+product/studio.md` and `+technical/studio.md`; its stages record Implement `Completed` with the approved deferrals and Reconcile `Completed`. The Version Control Hub entry is `Completed`. Subsequent Stories are not blocked: Story 003 (the one whose hub was read) treated this Story as an unreconciled prerequisite, and its Fundamental knowledge now exists. Limitations of this Reconcile: no test was run or rerun for it; the by-hand results are the Product Owner's report; `README.md` of Fundamental still describes the methodology documents at the state Story 001 left them.

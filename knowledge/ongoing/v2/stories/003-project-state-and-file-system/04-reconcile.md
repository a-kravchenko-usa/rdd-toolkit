# 003-project-state-and-file-system — Reconciliation

Closure report of `/rdd-reconcile` (2026-12-08). Story hub: [003-project-state-and-file-system.md](./003-project-state-and-file-system.md). Inputs: [01-spec.md](./01-spec.md) (revision 3), [02-plan.md](./02-plan.md) (revision 1), [03-tasks.md](./03-tasks.md), [03-implementation-log.md](./03-implementation-log.md) and the tracked evidence bundle [evidence/a57dcd06…0698/](./evidence/a57dcd06d53fe6ac8f9420f80ca49815c31838db672bc8d773bcab1b93500698/). Nothing was committed, pushed or published. No application code was changed by this stage.

**Outcome:** every requirement is delivered and verified within the approved scope, every approved decision is honored, and the durable knowledge is consolidated into Fundamental. Closure is **local verification of a development candidate**, not release readiness: `RB-001` and `RB-002` remain open and untouched, and the observation view of the page was not checked in any browser.

## 1. Entry gate

| Gate | Evidence | Result |
|---|---|---|
| Specification approved | Revision 2 approved 2026-12-08 (D-1 to D-4, C-1, C-2); revision 3 applies C-3 and C-4 approved at Plan approval (D-5, D-6) | Met |
| Plan approved | Revision 1 approved 2026-12-08, PD-1 to PD-8 (hub, Stage 2) | Met |
| Sandbox | `Skipped` by the Product Owner, 2026-12-08 (hub, Stage 3) | Met |
| Tasks approved | Seven slices and the sequencing decisions approved by the Product Owner, 2026-12-08 (hub, Stage 4) | Met |
| Implement `Completed`, no iteration open | Hub Stage 5; all seven parent slices `[x]` in `03-tasks.md`; no implementation iteration was authorized or opened. Sub-slice 7.5 (optional by-hand browser check) is unchecked **by design**: it was not requested, is not a gate, and its absence is not a failure (`03-tasks.md` slice 7, spec NFR-7) | Met |
| Required verification | Every parent-slice `Verify` gate passed after its last code change (log, circuit-breaker table and slice 6 and 7 records); the full `npm test` passed 3,149 of 3,149 (record 11); see §5 | Met |
| Independent reviews | **None required**: `knowledge/fundamental/show-runners/` does not exist, so no profile applies to any user-facing slice, and none was impersonated (`AGENTS.md` §7). Stated per slice in `03-tasks.md` | Met (no applicable profile) |
| Product Methodology | `PRODUCT_METHODOLOGY.md` holds only its heading: no obligation applies, rechecked at Specify, Plan, Tasks and here | Met |
| Tags | Every `Relevant tags` path of the hub exists; no `unknown tag` | Met |

The kept tarball's SHA-256 was **recomputed at Reconcile** (`~/rdd-toolkit-evidence/003-project-state-and-file-system/artifact/rdd-toolkit-0.0.0.tgz`): `a57dcd06d53fe6ac8f9420f80ca49815c31838db672bc8d773bcab1b93500698`, 301,005 bytes, equal to the digest recorded in the evidence bundle's `artifact.json`.

## 2. Requirement audit

Outcome vocabulary: **Implemented** = delivered as specified and verified. No requirement is `Changed` (without approval), `Partial`, `Deferred` or `Dropped`. Where a requirement was refined by an approved correction, the audited baseline is the approved revision 3. "Gate" means the `npm-test` run of record 11 (3,149 of 3,149) unless another record is named. Suites are under `packages/core/test` (core), `apps/studio/test` (studio), `apps/cli/test` (cli) and `tools/distribution/test` (distribution).

### Functional requirements

| ID | Outcome | Slice | Evidence |
|---|---|---|---|
| FR-001 Observed area | Implemented | 1, 2 | cli `studio-observation-scenarios` SC-001; studio `observation-real`, `observation-runtime` (notifications outside the area dropped by path text, no access); studio guard (one declaration of `OBSERVED_AREAS`) |
| FR-002 Entries (metadata-only, C-1) | Implemented | 1, 2 | core `observation-port` (facts, indicator sensitivity, no file opened: FIFO and mode-000 file); SC-001; the limit is stated, not hidden (EC-15) |
| FR-003 Neutral and uniform | Implemented | 1, 2 | core `observation-port`, `observation-walk`; SC-001 (hidden, extension-less and odd names) |
| FR-004 Truthful absence | Implemented | 1, 2 | studio `observation-model`; SC-002 |
| FR-005 Unreadable contents | Implemented | 1, 2 | core `observation-port`; studio `observation-real`; SC-002 |
| FR-006 Links not followed | Implemented | 1, 2 | core `observation-port`, `observation-walk`; SC-002 (a distinctive outside name never appears) |
| FR-007 Names exact | Implemented | 1 | core `observation-port` (spaces, non-ASCII, composed and decomposed, line break, 255 bytes, undecodable counted) |
| FR-008 Bounded, never silently partial | Implemented | 1, 3, 5 | core `observation-walk`; studio `observation-performance` (the limit enforced); page marker in `page/observation-render` |
| FR-009 Root identity | Implemented | 1, 3 | core `observation-walk` (root bracket); studio `observation-runtime`, `observation-real`; SC-004 |
| FR-010 Containment (revision 3: the guarantee **with** its accepted residual) | Implemented as approved (C-3, D-5) | 1, 2 | core `observation-port` and `observation-walk` (seams at exact steps: final and intermediate link, a swap between listing and second open; no listing behind a link); SC-002; SC-005. The residual is **not claimed prevented**; it is stated in FR-010, BR-10, the statement and Fundamental |
| FR-011 Read-only, in memory, no content | Implemented | 1, 2 | SC-001 byte-for-byte snapshot; core and studio guards |
| FR-012 Through Core | Implemented | 1, 2 | studio guard (no filesystem function besides `claim.ts`; Core imported only through its entry); core guard |
| FR-013 Initial scan | Implemented | 2, 3 | studio `observation-runtime` (first-scan hold), `observation-delivery`, `observation-performance` (loop stall 24.7 ms, request 20 ms) |
| FR-014 Complete state first | Implemented | 2 | SC-001; studio `observation-delivery` (up to 16 clients identical) |
| FR-015 External changes | Implemented | 2 | studio `observation-real` (every kind equals a fresh scan); SC-001 |
| FR-016 Renames and moves | Implemented | 2 | studio `observation-model`, `observation-real` |
| FR-017 Convergence without notifications | Implemented | 2, 3 | studio `observation-runtime` (drop, duplicate, reorder, misdescribe, silence); SC-006; `observation-performance` (worst case 20,002 ms against 30 s) |
| FR-018 Bursts | Implemented | 2, 3 | studio `observation-delivery`, `observation-performance`; SC-006 (7,500 operations, one message, 558 ms after the writer ended) |
| FR-019 No silently wrong page | Implemented | 3, 5 | studio `observation-delivery`; `page/observation` (gap, invalid message, inapplicable operation) |
| FR-020 Observation status | Implemented | 2, 3 | studio `observation-runtime`; SC-003; SC-004 |
| FR-021 Failure of the notification mechanism | Implemented | 3 | studio `observation-runtime` (each failure class, back-off and cap, `recovering`); SC-003; installed real failure (record 13) |
| FR-022 Failure of part of the area | Implemented | 2 | core `observation-port`; studio `observation-real`; SC-002 |
| FR-023 Viewing not gated by validation | Implemented | 2 | studio `observation-real` (manifest and layout variants); SC-002 |
| FR-024 Activity is separate state | Implemented | 4 | studio `activity` (state and status identical with and without activity); guard |
| FR-025 The boundary, not the producers | Implemented | 4 | studio guard (no shipped `begin`, one creation site); a test-only producer through the `control` seam |
| FR-026 Channel and gate only | Implemented | 2, 4 | SC-005; studio `observation-delivery`, `boundary` (route table equals 002's; a client message still closes with 1008) |
| FR-027 Disclosure bounds | Implemented | 2, 3 | SC-005; studio `observation-delivery`; SC-003 (no name, path or trace in any message or output) |
| FR-028 Lifetime, ownership, independence | Implemented | 2, 3, 4 | studio `observation-lifecycle` (every ending, during a scan and a failing mechanism); `observation-real` (two nested projects, a change with no page); SC-003 |
| FR-029 The view of the state | Implemented | 5 | `page/observation`, `page/observation-render` (every status in words, no tree while scanning, unavailable, absent or not observable, every marker, the activity place, possibly out of date, stopped) |
| FR-030 The view is provisional and read-only | Implemented | 5 | `page/observation-render` (no control, link or form), `page-build`, studio guard (one fetch, no storage) |
| FR-031 Package | Implemented | 6, 7 | installed run inside the loopback-only block, 24 checks (record 13); content `verify` of the tarball; distribution `installed-studio`, `inventory`, `assembly` |
| FR-032 CLI contract unchanged | Implemented | 2, 3 | cli `studio`, `studio-output`, `studio-process` unchanged; SC-002 and SC-003 assert no terminal output for observation failures |
| FR-033 Stated guarantees and limits | Implemented | 6, 7, Reconcile | the `studio-observation` required disclosure and `observation-statement.test.ts`; the consistency gate (record 15); the Fundamental knowledge written in §4 |

### Acceptance criteria

| ID | Outcome | Evidence |
|---|---|---|
| AC-001 | Implemented | SC-001; studio `observation-real`, `observation-runtime`; installed `observation-first-state` |
| AC-002 | Implemented | core `observation-port` (no file opened, by trace; indicator); SC-001 |
| AC-003 | Implemented | core `observation-walk`; studio `observation-model`, `observation-runtime`; SC-002 |
| AC-004 | Implemented | core `observation-port`; studio `observation-real`; SC-002 |
| AC-005 | Implemented | core `observation-port`, `observation-walk` (access trace); SC-002 |
| AC-006 | Implemented | core `observation-port` |
| AC-007 | Implemented | core `observation-walk` (lowered limits, `incomplete` names the folders not read) |
| AC-008 | Implemented | core `observation-walk` (root bracket); studio `observation-runtime`, `observation-real`; SC-004 |
| AC-009 | Implemented as approved (the residual stated, not claimed prevented) | core `observation-port`, `observation-walk`; studio `observation-runtime` (notifications outside the area cause no access) |
| AC-010 | Implemented | SC-001 (snapshot; `rdd validate` equal before, during and after); studio `observation-lifecycle`; core and studio guards |
| AC-011 | Implemented | studio `observation-runtime`, `observation-delivery`, `observation-performance` (the large fixture) |
| AC-012 | Implemented | SC-001; studio `observation-delivery` |
| AC-013 | Implemented | studio `observation-real` (every kind); installed `observation-changes-equal-fresh-scan` (a sample) |
| AC-014 | Implemented | studio `observation-real`, `observation-model` |
| AC-015 | Implemented | studio `observation-runtime`; SC-006 |
| AC-016 | Implemented | studio `observation-delivery`, `observation-performance`; SC-006 |
| AC-017 | Implemented | studio `observation-delivery`; `page/observation` |
| AC-018 | Implemented | studio `observation-runtime`; SC-003; installed `observation-watch-failure-reported`, `observation-failure-prints-nothing-and-stops` |
| AC-019 | Implemented | studio `observation-runtime` (scheduler seam, `recovering`, never `current` during the first scan or a recovery); SC-003 |
| AC-020 | Implemented | studio `observation-real`; SC-002 |
| AC-021 | Implemented | studio `observation-real`; SC-002 |
| AC-022 | Implemented | studio `activity` |
| AC-023 | Implemented | studio `boundary` (no shipped producer, no process module); cli `studio-observation-scenarios` (process trace) |
| AC-024 | Implemented | SC-005; studio `observation-delivery`, `boundary` |
| AC-025 | Implemented | SC-005; SC-003 |
| AC-026 | Implemented | studio `observation-lifecycle` |
| AC-027 | Implemented | studio `observation-real` |
| AC-028 | Implemented | `page/observation`, `page/observation-render` |
| AC-029 | Implemented | `page/observation-render`, `page-build`, studio `boundary` |
| AC-030 | Implemented | installed run on the final candidate (record 13: the 11 observation checks, with the real failure under the FSEvents-denying profile, its positive control and its negative); distribution `installed-studio` |
| AC-031 | Implemented | cli `studio`, `studio-output`, `studio-process` (unchanged); SC-002 and SC-003 (nothing printed) |
| AC-032 | Implemented | the disclosure and `observation-statement.test.ts`; the Fundamental knowledge of §4 lists the BR-10 guarantees and non-guarantees with no claim beyond them |
| AC-033 | Implemented | `observation-performance` (single change 371 to 372 ms against 2 s; no notifications, real 20 s interval: 20,002 ms against 30 s; burst) |
| AC-034 | Implemented | `observation-performance` (19,800 entries: loop stall 24.7 ms against 50, heap growth 7.8 MB against 64, state 1,784,685 bytes; the entry limit enforced by one directory more) |
| AC-035 | Implemented | cli `studio-observation-scenarios` (inside the loopback-permitting block, with and without `.git`, a `git` tripwire); studio `observation-real` |
| AC-036 | Implemented (component level, as the criterion defines) | `page/observation-render`, `page/observation` (words, live-region attributes, one announcement per status change) |
| AC-037 | Implemented | no dependency, script or native module added; the content `verify` (inventory in both directions, the five policies, notices) passed on the final tarball (the pack's own verification, record 03, and the independent `verify`, log slice 7) |

### Scenarios (plan §7.2)

| ID | Outcome | Evidence |
|---|---|---|
| SC-001 | Implemented | `studio-observation-scenarios.test.ts` line 28, unlocked in slice 2, run again in the final gate (record 11) |
| SC-002 | Implemented | same file, line 116 |
| SC-003 | Implemented | same file, line 264 (slice 3) |
| SC-004 | Implemented | same file, line 344 |
| SC-005 | Implemented | same file, line 185 |
| SC-006 | Implemented | same file, line 387 |

All six are process-level, with raw HTTP and WebSocket clients and no browser, as planned. Their installed subset ran in `verify-studio` (record 13).

### Non-functional requirements and business rules

| ID | Outcome | Evidence |
|---|---|---|
| NFR-1 Timeliness | Implemented | AC-033 above (the 2 s and 30 s bounds asserted and measured) |
| NFR-2 Bounded resource use | Implemented | AC-034 above; 16 reads in flight; no unbounded queue (per-client backlog rule; hinted directories capped at 1,000) |
| NFR-3 Security and privacy | Implemented | SC-005; guards; the gate of Story 002 unchanged |
| NFR-4 Local-first | Implemented | AC-035; installed run inside the loopback-only block |
| NFR-5 Platforms | Implemented as stated | macOS 27.2.1 arm64 with Node.js 24.22.2 only; everything else is stated not verified (Node.js 20 and 22, Linux, non-local volumes, Windows) |
| NFR-6 Accessibility | Implemented at component level; **not verified in a browser** | AC-036; the by-hand check was not requested (spec NFR-7: optional, not a gate) |
| NFR-7 Test isolation and proportion | Implemented | seams instead of sleeps; two real-time measurements only; no real agent, no browser automation, no stress campaign, no Migration verification |
| NFR-8 Dependencies and licensing | Implemented | no third-party code added |
| NFR-9 Separation | Implemented | existing guards (no Sandbox import; Studio depends on Core only) |
| BR-1 to BR-9 | Implemented | the requirements above (BR-1 and BR-2: FR-004; BR-3: FR-003 and the Core and Studio guards; BR-4: FR-017 and FR-020; BR-5: FR-024; BR-6: FR-023; BR-7 and BR-8: FR-011; BR-9: FR-020) |
| BR-10 Guarantees and limits | Implemented, stated | the guarantees are tested as listed; the non-guarantees (C-1, the PD-1 residual and its acceptance, bounds not instantaneous, no snapshot of a changing tree, nothing for changes while Studio is not running, no platform beyond macOS, the foundation's non-guarantees) are stated in FR-010, the statement and Fundamental |

### Approved decisions and deviations from the plan's wording

- **D-1 to D-6, PD-1 to PD-8, C-1 to C-4** were honored as approved. The PD-5 values stood unchanged after measurement (no plan revision was needed). The consistency rule (the PD-1 guarantee with its residual; never absolute race-safe containment; the acceptance covers metadata-only observation and **does not extend to content access or writes**) holds in every artifact, the statement and Fundamental (checked by `observation-statement.test.ts`).
- **Plan wording differences, no requirement affected, no Product Owner decision needed** (reported for visibility): (1) the wire and Core type of a link is `symbolic`, not `link` as PD-3's sketch said, because Core's existing guard forbids the word `link` outside the port module; the page words it "link"; Fundamental records the actual vocabulary. (2) The plan's `delivery.ts` module does not exist: delivery is in `channel.ts` and the runtime. (3) The plan's `page/render.test.ts` extension was done as the new `page/observation-render.test.tsx`; lifecycle coverage is in the new `observation-lifecycle.test.ts`. (4) The plan's 20,000-entry fixture is 19,800 entries (an exactly 20,000-entry area correctly comes out `incomplete`), and the same test adds one directory to prove the limit is enforced. (5) The test helper `projectRoot` was renamed `temporaryProject` in Studio's tests (behavior-neutral; a `tools/methodology` guard heuristic).
- **Assertion changes** (all recorded in the implementation log's registers and justified there): the first messages after `hello` and `state` (the `activity` list follows); the page's file list in the Studio guard; one declaration of the layout name `knowledge` allowed in `observation/areas.ts`; the one `recursive` literal allowed in Core's port guard (a narrowing: every write prohibition stands); the inventory, assembly and publication counts and the module-closure count (133 to 142, 89 to 98). No test was deleted, skipped or weakened.

## 3. Registries

Searched per the Issue status rules: no Known Behavior decision applies to this Story's scope.

| Entry | Status | Disposition |
|---|---|---|
| `RB-001` (deferred `rdd agents` race and the test synchronization defect) | **Open, unchanged** (Product Owner designation and deferral to pre-release stabilization) | The Story's first full `npm test` failure was **not** this defect (it was a `tools/methodology` guard, corrected); the final full run passed 3,149 of 3,149 and `RB-001` did not recur. That does not settle it (a load-dependent race), and by the Product Owner's direction it was not investigated. An evidence pointer was added to the row |
| `RB-002` / `Q-007` (Studio's release verification incomplete) | **Open, unchanged** | This Story's candidate carries no browser claim and passed its consistency gate, which settles none of parts (1) to (3): no browser check of the observation view was made; Node.js 20 and 22 and Linux were not run; the release candidate still needs its own gates. Evidence pointers were added to both rows. The observation view enlarges what the deferred by-hand check must cover (VoiceOver, light and dark appearance, zoom, reduced motion, a 20,000-entry tree); that is within `Q-007`'s scope and no new Issue was registered |
| `Q-003`, `Q-006`, `Q-008` | Open, unchanged | Do not govern this scope |

**No Issue or Release Blocker was registered or resolved by this Story.** The accepted PD-1 residual is a Product Owner decision on a documented non-guarantee (D-5), not an Issue; it needs no tracker entry and is carried by the specification, the statement and Fundamental. **Remaining Release Blockers of v2:** `RB-001` and `RB-002`, both Open.

## 4. Fundamental knowledge synchronized

| File | Change and why |
|---|---|
| [`technical/project-observation.md`](../../../../fundamental/technical/project-observation.md) (**new**) | Core's observation read contract: the port's `rootIdentity`, `examineDirectory`, `watchRoot` and the platform condition, the walker and its bounds, the modification indicator, the containment guarantee **with** its residual and the acceptance's limits, the guards and suites. A separate file (the plan left the choice to Reconcile) because the subject is a distinct, sizable contract; `project-initialization.md` points to it instead of duplicating it |
| [`technical/project-initialization.md`](../../../../fundamental/technical/project-initialization.md) | One paragraph at the port section (the additive read-only extension and the single allowed `recursive` literal) and the extended exports of the port module |
| [`product/studio.md`](../../../../fundamental/product/studio.md) | Header and verification state; what exists (the page now shows the observed state; no route serves a project file, no content is read); the new section *Observation of the project* (state, live observation, status, bounds, activity, disclosure); the page's observation view; lifecycle; the guarantees **and** non-guarantees of BR-10 including C-1 and the PD-1 residual and that its acceptance does not extend to content access or writes; limitations; the stale "only the identity and the connection state are served" statements |
| [`technical/studio.md`](../../../../fundamental/technical/studio.md) | The observation modules, the changed `run.ts` and `channel.ts`, the page's reducer and view, the message protocol and runtime rules, the seams, the guards, the suites and fixture seams |
| [`technical/workspace-architecture.md`](../../../../fundamental/technical/workspace-architecture.md) | Core's and Studio's content, the dependency note and Core's public interface |
| [`testing/test-infrastructure.md`](../../../../fundamental/testing/test-infrastructure.md) | The latest full run (3,149 of 3,149, per workspace), the observation suites, and the `tools/methodology` heuristic's reach across workspaces |
| [`product/distribution.md`](../../../../fundamental/product/distribution.md), [`technical/distribution.md`](../../../../fundamental/technical/distribution.md) | The 142-entry package, the latest development candidate `a57dcd06…0698` and its verified and unverified parts (no browser claim; Node.js 20, 22 and Linux not run), the 14 disclosures, the installed observation checks and the second sandbox profile with its control and negative |
| [`technical/build-and-tooling.md`](../../../../fundamental/technical/build-and-tooling.md), [`README.md`](../../../../fundamental/README.md) | The latest verified run; the index and the "not yet established" statements |

**No change, with rationale:** `product/cli.md` (no command, option, exit code or output changed; its `rdd studio` section stays true), `technical/project-validation.md` and `product/project-validation.md` (validation is untouched and independent of observation), `product/project-initialization.md` (no init or adopt behavior changed), `AGENTS.md`, the knowledge architecture and Show-Runner standing principles (not touched). `Not established` statements that this Story makes untrue were revised; the ones that remain true (no other area, no content, no terminal or command execution, no visual navigation, Node.js 20 and 22, Linux, Windows) are kept.

**Tags:** the hub's `Relevant tags` gain `+technical/project-observation.md`; every other tag path still exists. Historical evidence stays in this Story.

## 5. Verification, review and obligations

- **Gates.** Slices 1 to 5 each passed their gate for the workspaces they affected (the `tools/distribution` suite stayed blocked until gate PA-1, as disclosed in the log, and ran in slice 6); slice 6 needed three attempts (second strike on a stale expectation in my own assertion and a failed edit command, disclosed; the Product Owner authorized the third, which passed 549 of 549); slice 7's `npm-test` passed on its second attempt (the first failure was a `tools/methodology` guard on an identifier in two tests, not product behavior and not `RB-001`) and one `typecheck` failed once during the correction. No gate failed twice in a row without stopping; the full account and the assertion registers are in the implementation log.
- **Candidate (development):** SHA-256 `a57dcd06…0698`, 301,005 bytes, 142 entries; gates 01 to 15 with observed exit statuses bound to the digest; `consistency` passed. The distribution suite of the final run compares a candidate staged from the sources with the tarball. Raw evidence outside the repository; the tracked sanitized bundle is in `evidence/`.
- **Independent review:** none (no Show-Runner profile exists). **Product obligations:** none apply.
- **Local versus release verification.** Everything above is local verification on one machine (macOS 27.2.1, arm64, Node.js 24.22.2). **Not verified, by decision or limit:** Node.js 20.19.0 and 22.12.0, Linux, Windows, non-local volumes, any browser (including the observation view's accessibility, appearance, zoom and reduced motion), the rendering of a 20,000-entry tree, FSEvents behavior under other Node versions, and the replace-and-restore residual (accepted, not prevented). The release candidate must repeat every gate on its own digest (`RB-002`).

## 6. Closure

Final consistency check: the applied changes are the knowledge files of §4, the two tracker pointers of §3, this report and the two Control Hubs; no application code, `AGENTS.md`, Story artifact of another Story or approved artifact of this Story was changed; Fundamental states the verified current behavior with the containment guarantee and its residual and never claims absolute race-safe containment; trackers and this report agree; relative links of every file touched resolve. **No required gate remains unresolved. The Story is `Reconciled / Closed`.** Closure is not issue closure and not release approval.

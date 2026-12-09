# 003-project-state-and-file-system — Gate PA-1 proposal (for the Product Owner)

Presented at the end of slice 5 (2026-12-08), as the Product Owner directed: **nothing below is applied**. No file of `tools/distribution/contract/` was edited; slice 6 begins only on explicit approval (sub-slice 6.2 is the first to change the contract). Slice 6's own gate runs only after approval.

## 1. Inventory change (a contract change)

The contract inventory (`tools/distribution/contract/inventory.json`, 133 entries in 9 components as committed) names every file the package may contain, in both directions. Slices 1 to 5 added first-party modules that the package must therefore declare. **Nine entries, no removal, no change to any existing entry, no policy, exclusion, descriptor or notices change:**

| Component | Path (all `type: file`, `executable: false`) | Reason |
|---|---|---|
| `core` | `lib/core/dist/observation/index.js` | the observation entry point |
| `core` | `lib/core/dist/observation/types.js` | limits and types (carries `DEFAULT_OBSERVATION_LIMITS`, so it is not type-only) |
| `core` | `lib/core/dist/observation/walk.js` | the bounded walker |
| `studio` | `lib/studio/dist/server/observation/activity.js` | the activity boundary |
| `studio` | `lib/studio/dist/server/observation/areas.js` | the one declaration of the observed areas |
| `studio` | `lib/studio/dist/server/observation/index.js` | start of observation and its seams |
| `studio` | `lib/studio/dist/server/observation/model.js` | the state model and its operations |
| `studio` | `lib/studio/dist/server/observation/runtime.js` | scan, notifications as hints, recovery, delivery |
| `studio` | `lib/studio/dist/server/observation/types.js` | message types and the default intervals (not type-only) |

Evidence: the distribution tests' global setup already refuses today with exactly the three Core findings (`undeclared-module … lib/core/dist/observation/{index,types,walk}.js`); the six Studio entries follow from the built `apps/studio/dist/server/observation/`. The type-only list of `descriptor.json` (`omittedTypeOnlyModules`, four modules) is unchanged. The package gains no dependency, native module, script or third-party file. The built page keeps the three fixed asset names. **Consequence of waiting:** the `tools/distribution` suite cannot run (it cannot stage a candidate) until this is applied; its last recorded results are untouched.

## 2. The candidate statement: what it would claim, and what it would not (FR-033, PD-8)

Proposed, for approval before any wording reaches `PLATFORMS.md`:

1. **One new required disclosure, `studio-observation`** (an additive entry in `required-disclosures.json`, so that every later statement must carry it; the consistency tooling already requires every listed disclosure verbatim, so this needs a test and a negative, nothing else). Proposed text:

   > Studio shows the names, types, sizes and a modification indicator of what is beneath a project's `knowledge/` folder, read from file metadata only: no file content is read and nothing is written to the project. A change is reflected within about 2 seconds when the system's change notifications work, and within 30 seconds when they do not or when Studio says its view is not current; a change that leaves a file's size, modification time and identity unchanged is not detected. Every examined folder is opened only when no part of its path is a link, and its result is used only when a second check finds the same folder; links are never followed and files are never opened. This is not absolute protection: a folder replaced by a link and put back within one examination, or an ancestor of the project folder replaced and put back as the change notifications start, can show the names and metadata of entries behind the link to the page of the same session until the next examination, which needs a deliberately timed program with write access to the project. That risk was accepted for viewing names and metadata only and gives no assurance for any later reading or writing of file content. Observation is verified on macOS with local volumes only.

2. **The `studio` claim and the installed run:** the canonical `studio` sentence is unchanged; a prose paragraph (untagged, like the existing ones) says that the installed Studio's observation was exercised (first state of `knowledge/` only, a sample of external changes, and a real failure of the change notifications under a sandbox profile that denies them) on macOS with Node.js 24.22.2 inside the loopback-only block. Nothing is claimed for Node.js 20 and 22 or for Linux (the existing `not-rerun` claims stay).
3. **No browser claim.** The two `studio-browsers` claim lines of the committed statement (Safari 27.2, Chrome 158.0.8127.108) are unsupported by the evidence (`Q-007`, `RB-002`) and would **not** appear in the new candidate's statement. The required disclosure `studio-browsers` (checked by hand only in the browsers the statement names; no automated check drives a browser; every other browser unverified) stays **true as written with none named**, so no form change is needed for it. The optional by-hand check is run only if you request it.
4. **Unchanged:** the isolation claims, `studio-guarantees`, `studio-platform`, `studio-wildcard-port`, `third-party-code`, `bundled-methodology-scope` and all other disclosures. The candidate is a **development candidate**: it settles neither `RB-001` (the known `npm test` failure is recorded, not fixed and not investigated again) nor `RB-002`, and states itself as such.

## 3. What this approval would authorize in slice 6

- 6.2: the nine inventory entries, and the one additive disclosure with its tests (backward-compatibility test: a candidate with the earlier disclosures plus the new one passes; each missing-disclosure case has its negative).
- 6.3: `verify-studio` observation checks (the first `state` equals the fixture beneath `knowledge/` only; a sample of external changes arrives equal to a fresh scan; the real watch failure produced by a second sandbox profile that denies FSEvents, shown effective by its positive control; nothing printed; SIGTERM exits 0; no seam reachable), its tests, and `tests/README.md`.
- If you approve only part (for example the inventory but not the disclosure wording), slice 6 applies only that part and the statement text returns here.

## 4. Decisions requested

1. Approve the nine inventory entries? (yes / changes)
2. Approve the `studio-observation` disclosure and its wording? (yes / wording changes / fold it into `studio-guarantees` instead)
3. Confirm the statement carries no browser claim? (yes)

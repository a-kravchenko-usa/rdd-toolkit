# 005-project-launcher — Reconciliation

**Closed on 2026-12-21** with partially fulfilled requirements and open defects, by the Product Owner's decision. Closure is not a release approval.

> "As Product Owner, I approve completing Reconcile and closing Story 005. The primary launcher functionality is working and has passed my macOS hands-on acceptance. The remaining findings do not justify returning the Story to Implement. Register all confirmed defects as Open Issues in v2.2. Accurately document partially fulfilled requirements, verification gaps, and the explicitly waived Ubuntu desktop manual check. Correct any documentation that misrepresents actual behavior. … Do not fix the identified defects, expand the scope, repeat implementation testing, or reopen completed tasks."

No product code, test or package file was changed by this Reconcile. No implementation test was run again. All work of the Story is uncommitted on base commit `7d946831cb17`.

## 1. Evidence used

- The implementation, read against [01-spec.md](./01-spec.md), [02-plan.md](./02-plan.md) and the approved Sandbox, and the Story's test files.
- The runs recorded in [the implementation log](./03-implementation-log.md) and `tests/status/TEST-STATUS.md`. No product source changed after the last recorded launcher runs.
- The Product Owner's macOS acceptance in [`TEST-STATUS-by-hand.md`](../../../../../tests/status/TEST-STATUS-by-hand.md), given as overall reports without per-step observations.
- **Reproductions made during this Reconcile**, in throwaway folders outside the project, with the already built modules (they are not tests of the Story and are not recorded as test results): the Linux entry's `Exec` with a missing Node.js and a missing entry, in a Debian 12 container (`node:24-bookworm`, no network); on macOS, a removed search-path folder, a failed Create again (folder not writable, and a failure at the conversion step), a record of another format, and the macOS script's two failure branches and hostile paths, with the dialog program replaced by a recorder (both branches showed their message; a path with quotes, `$(…)` and backticks ran the intended program and executed nothing else).

## 2. Requirement audit

### Functional requirements

| Requirement | Outcome | Slices | Note |
|---|---|---|---|
| FR-001 | Implemented | 4 | Overlap with open windows and clouds is not asserted automatically |
| FR-002, FR-003 | Implemented | 4, 5 | |
| FR-004, FR-005, FR-006 | Implemented | 4, 5 | One fixed location (amendment of 2026-12-20) |
| FR-007, FR-008 | Implemented | 4 | Listing in a Linux application menu not verified on a desktop |
| FR-009, FR-010 | Implemented | 6 | |
| FR-011 | Implemented | 6 | Linux reveal not verified on a desktop |
| FR-012 | Implemented | 6 | |
| FR-013 | **Partial** | 4, 6 | [`Q-063`](#q-063), [`Q-067`](#q-067) |
| FR-014, FR-015, FR-016 | Implemented | 3 | Another default browser not verified |
| FR-017 | Implemented | 2, 4 | Command behavior unchanged; help text changed (section 3) |
| FR-018 | **Partial** | 3, 4 | [`Q-062`](#q-062) |
| FR-019 | Implemented | 3, 4 | Agents found: Claude Code by hand, a fixture agent automatically; Codex not by hand. Amended for Homebrew (PD-17) |
| FR-020 | **Partial** | 3, 4 | [`Q-062`](#q-062) |
| FR-021, FR-022, FR-023 | Implemented | 2, 3 | |
| FR-024, FR-025 | Implemented | 3, 4, 6 | |
| FR-026 | Implemented | 4, 5 | Hostile paths in the macOS script have no automated test; executed at this Reconcile |
| FR-027 | **Partial** | 4 | [`Q-068`](#q-068); the list is now in Fundamental Knowledge |
| FR-028 | Implemented | 4 | |
| FR-029 | Implemented | Sandbox | Candidate A approved before Tasks |
| FR-030 | **Partial** | 4, 7 | [`Q-068`](#q-068). A false public statement about Linux was corrected at this Reconcile (section 7) |

### Acceptance criteria

| Criterion | Outcome | Note |
|---|---|---|
| AC-001 to AC-005 | Implemented | |
| AC-006 | Implemented | macOS by hand (H-1); the Linux menu entry not verified on a desktop |
| AC-007, AC-008 | Implemented | |
| AC-009 | Implemented | macOS by hand (H-2); Linux not on a desktop |
| AC-010 | Implemented | |
| AC-011 | **Partial** | A changed recorded search path is not detected ([`Q-063`](#q-063)) |
| AC-012, AC-014 | Implemented | |
| AC-013 | Implemented | "Another default browser" not verified (optional in H-4, not reported) |
| AC-015 | Changed | The existing `rdd studio` tests pass; the expected help text was updated with the approved help change |
| AC-016 | **Partial** | [`Q-062`](#q-062) |
| AC-017 | Implemented | |
| AC-018 | **Partial** | [`Q-062`](#q-062) |
| AC-019 to AC-023 | Implemented | |
| AC-024 | Implemented | "None" at the project's new location follows from the record being keyed by the root; no test asserts it |
| AC-025 | Implemented | `rdd validate` compared after creation; after other operations the project is compared byte for byte |
| AC-026 to AC-029 | Implemented | |
| AC-030 | **Partial** | [`Q-068`](#q-068); section 7 |
| AC-031 | Implemented | A creation by keyboard alone, end to end, is not tested as such |
| AC-032 | Implemented | The D-1 text is in `AGENTS.md` verbatim, applied before any such code |

### Non-functional requirements

| Requirement | Outcome |
|---|---|
| NFR-1, NFR-5, NFR-6, NFR-8 | Met (800 × 600 recorded in the layout baseline, not asserted) |
| NFR-2 | **Not met for Create again** ([`Q-064`](#q-064)); met for creation, rename, icon change and removal |
| NFR-3 | Bounds that are timeouts are in code; **creation and launch times were not recorded** |
| NFR-4 | Names, words, keyboard and reduced motion checked; **no automated contrast scan covers the launcher or the Stop dialog** (the Sandbox computed it) |
| NFR-7 | Claims corrected to the evidence (section 7) |

### Scenarios

All six passed in their recorded runs (`SC-001`, `SC-003`, `SC-004`, `SC-006` in Chromium and WebKit; `SC-002` in Chromium; `SC-005` as integration tests). Parts of their oracles that were not exercised:

- `SC-001` runs a test stand-in of the launch entry, not the native script and installed entry; that chain was checked by hand on macOS only. It did not run on Linux as a browser scenario.
- `SC-005`: "Forget" after an unfinished creation is not tested (Create again is).
- `SC-006`: the case of something appearing in the folder while Studio makes it is not tested; "Remove on the decoy's identifier" has no counterpart, because a request names no identifier.

## 3. Approved changes and other deviations

- **Approved by the Product Owner during the Story:** one fixed installation location (2026-12-20), creation of that folder when absent (O-1), the revised D-1 wording, the stable Homebrew Node.js path (PD-17), the narrow page exception for the name field and, later, for the PNG chooser, and recording the layout baseline twice.
- **Help text.** Plan section 1 says `apps/cli/src/commands/studio.ts` is not edited; PD-15 and `FR-030` require the help's sentences to be corrected. Only the description strings changed. The planned guard against editing the file was not written.
- **Plan statements that do not hold:** PD-11 says switching Node versions with a version manager makes the record outdated ([`Q-063`](#q-063)); PD-12 names "the shim" for the missing Node.js and Toolkit messages, which exists only on macOS ([`Q-062`](#q-062)).

## 4. Confirmed defects

Each is an `Open` Issue of v2.2. None is a Release Blocker; only the Product Owner designates one.

### Q-062

**Linux: no message when Node.js or the Toolkit is missing.** `FR-018`, `FR-020`, `AC-016`, `AC-018`; slices 3 and 4. **Origin:** the approved plan. PD-8 has the desktop entry run Node.js directly, while PD-12 gives these two messages to the script that only the macOS bundle has (PD-7). **Verification during Implement:** the launch tests cover the messages raised from inside Node.js; the macOS script was only compared with its generator and syntax-checked; the planned "missing Node or Toolkit" integration test (plan 10.3) was not written. **Why it was missed:** both cases occur when no code under test runs; the Linux writer test asserts the `Exec` line that has the defect. Found by source inspection at Reconcile and reproduced in a container.

### Q-063

**A changed recorded search path is not detected.** `FR-013`, `AC-011`; slices 4 and 6. PD-9 named only Node.js and the Toolkit, the implementation followed it, and the state tests break only those two. Reproduced: with a recorded folder removed the state reads *present*.

### Q-064

**A failed Create again loses the record and leaves the channel open.** `NFR-2`, plan decision `P-4`; slices 3 and 6. The record is cleared before the new launcher is made. The tests of Create again refuse only before that step, and the all-or-nothing tests cover rename and icon change. Reproduced for an unwritable folder and for a failed conversion step: state *none*, channel not closed.

### Q-065

**The Stop confirmation omits "from its launcher".** Approved Sandbox; slices 2 and 4. The log deferred the words to slice 4, which closed without them. Tests check the counts and notes, not this sentence.

### Q-066

**The launcher window does not say a launcher-started Studio runs until stopped.** Specification section 10. Assigned to no task (the coverage table tracks `FR` and `AC` numbers), absent from the approved Sandbox, untested.

### Q-067

**A record of another format offers a Repair that refuses.** `FR-013`, `FR-018`. Reproduced by editing the record's format. Only format 1 exists.

### Q-068

**The command help does not list the launcher's programs.** `FR-027`, `FR-030`. PD-14 and PD-15 narrowed the help change without stating the difference.

## 5. Verification gaps and limitations

- **H-5, the Ubuntu desktop check, was explicitly waived by the Product Owner on 2026-12-21 and not performed.** No Linux desktop behavior of a launcher (menu entry, start, reveal, notification) is verified.
- **macOS:** one Apple-silicon Mac, macOS 27.2.1, Node.js 24.22.2; no other version, no Intel Mac. H-1 to H-4, H-6 and H-7 passed as overall reports. The record does not say how the H-7 setup changes were made; the Toolkit-missing case was not part of H-7.
- **Documentation page digests are not refreshed** (`verify-page`): the slices required it, it refuses while a declared source has uncommitted changes, and no commit was authorized ([`Q-054`](../../ISSUES.md)).
- **No package** was built or released as a candidate; native x64 Linux was not run.
- **Failures outside this Story in its recorded runs:** 11 browser tests (`Q-044`), `inventory-delta.test.ts` does not load (`Q-056`, so the package additions are held by the counts and assembly only), two `tools/methodology` tests (`Q-061`), four latency tests under x64 emulation and the flaky cases in `tests/status/FLAKY.md`.

## 6. Completion of the tasks

The eight parent slices stay checked; none is reopened, by the Product Owner's direction. **Slices were checked off without evidence for part of what they list:**

| Slice | Listed, without sufficient evidence |
|---|---|
| 2 | The Stop sentence of the approved Sandbox, carried to slice 4 (`Q-065`) |
| 3 | `AC-016` and `AC-018` for a missing Node.js or Toolkit (`Q-062`); `P-4` after a failed Create again (`Q-064`) |
| 4 | `AC-016`, `AC-018` and the script's messages: listed as requirements, absent from the slice's Verify (`Q-062`); the recorded-path clause of `FR-013` (`Q-063`); `verify-page` |
| 6 | The atomicity of Create again (`Q-064`); `AC-011`'s search path (`Q-063`); `verify-page` |
| 5, 7 | `verify-page` |

The hub's "built and verified automatically" (2026-12-20) claimed more than this. The common cause: slices were closed against their Verify lists, which did not carry every planned check, specification clause or edge case.

**Show-Runners:** none configured.

## 7. Product Methodology (PM-1)

- **Pages revised by the Story:** `getting-started/installation`, `guides/ai-agents`, `reference/cli`, `reference/glossary`, `reference/platforms`, `reference/troubleshooting`, `studio`, `studio/terminals`, `studio/visual-world`.
- **Corrected at this Reconcile:** `reference/troubleshooting` claimed that Linux shows or logs a missing Node.js or Toolkit; it now says nothing is shown, puts the custom temporary directory case under the message it really produces ("does not answer"), limits Repair to what it repairs, and describes `Q-063` and `Q-064`. `studio` and `reference/platforms` were aligned.
- **Impact check after the Fundamental update:** 27 pages list changed sources, most of them through Fundamental files that many pages declare (and drift older than this Story). The other pages were searched for statements this Story makes false (background operation, stopping, writes outside the project, controls at the top right); none was found. `studio/knowledge` and `concepts/roles` needed no change.
- **Validator:** passed, 116 of 116 (recorded). **Digests:** not refreshed (section 5). No availability term or publication restriction changed. PM-2 does not apply.

## 8. Fundamental Knowledge

- [`product/studio.md`](../../../../fundamental/product/studio.md): a new section on Stop and the launcher, including what the constitutional exception and the temporary-resource clause require (files, ownership check, removal, guards) and the known defects; statements about background operation, the capability, sessions, the launch credential, writes, programs, lifecycle and Linux updated.
- [`technical/studio.md`](../../../../fundamental/technical/studio.md): modules, additive credential sets and guards.
- [`product/visual-world.md`](../../../../fundamental/product/visual-world.md) and [`technical/visual-world.md`](../../../../fundamental/technical/visual-world.md): the launcher object and the Stop key.
- [`product/cli.md`](../../../../fundamental/product/cli.md), [`product/agent-integrations.md`](../../../../fundamental/product/agent-integrations.md), [`product/distribution.md`](../../../../fundamental/product/distribution.md), [`technical/distribution.md`](../../../../fundamental/technical/distribution.md), [`technical/build-and-tooling.md`](../../../../fundamental/technical/build-and-tooling.md), [`testing/test-infrastructure.md`](../../../../fundamental/testing/test-infrastructure.md) and the [index](../../../../fundamental/README.md).

## 9. Trackers

- **Registered:** `Q-062` to `Q-068`, `Open`. **Annotated:** `Q-054` (this Story's pages). Registered during Implement and still `Open`: `Q-056`, `Q-061`. Related and unchanged: `Q-022`, `Q-027`, `Q-044`, `Q-053`. No `Known Behavior` decision applies.
- **Release Blockers:** this Story designates, settles and affects none. Open in v2.2: `RB-004`, `RB-005`.
- **Now unblocked:** `Q-059` (methodology `2.3.1`) was to wait until this Story was reconciled.

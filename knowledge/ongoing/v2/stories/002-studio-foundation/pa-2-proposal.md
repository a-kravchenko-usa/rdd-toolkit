# 002-studio-foundation — Gate PA-2: the package statement for the Studio candidate

**Status: awaiting the Product Owner's review (2026-12-08).** Sub-slice 6.4. The tooling that carries the new statement forms is built and verified (§1). **The statement itself is not changed**: `tools/distribution/contract/PLATFORMS.md` and `required-disclosures.json` are as committed. The text below is a proposal; it is applied in slice 7 (sub-slice 7.1), with your revisions, together with the final candidate. Nothing is committed.

## 1. What now exists (slice 6, verified)

| Piece | What it does |
|---|---|
| `verify-studio` | Installs the tarball offline, initializes a project with the installed `rdd`, starts Studio from the installation in an unrelated directory inside a network block that permits loopback only (shown effective by a positive control), and checks: the report, the session, the page and its identity, the refusal without the session, the channel hello, a refused second launch, the stop on SIGTERM and what it leaves, that the home directory is untouched, and that `ws` loaded no native add-on (a trap of fake `bufferutil` and `utf-8-validate` through `NODE_PATH`). It writes `runs/studio.json`, bound to the digest. Drives no browser and starts no agent. |
| Network block for Studio | `(allow network-outbound (remote ip "localhost:*"))(allow network-inbound (local ip "localhost:*"))(allow network-bind (local ip "localhost:*"))` after `(deny network*)`. The control passed on this machine for all six steps. The form first written in the plan, with `(allow network* …)`, **does not block** (a connection to a non-loopback address was still attempted); the control caught it. |
| New claim forms | `studio` (Studio verified on an OS, Node version and architecture, from the installed package, every non-loopback connection blocked); `not-rerun` (a run that was not made for this candidate, naming its target `linux` or `node-<version>` and its reason); `studio-browsers` (a by-hand check in one browser). Each has one canonical sentence. |
| Consistency rules | `studio` needs a passed Studio run with E4 and its positive control, for the same OS, version, architecture and Node. `not-rerun` needs a record of a run that was not made, with that reason, for that target, and fails if a run was made after all. `studio-browsers` needs a passed by-hand record of that browser, version and OS version, bound to the same SHA-256. The isolation rule ("no connection was made" needs E4 and its control) now also covers "no connection to any non-loopback address was made". The multi-Node and Linux gates may be absent from a finalized candidate's records only together with their `not-rerun` claims. A candidate with the full matrix evidence passes unchanged (tested). |
| Records | `record-not-run` (with `--node <version>` for a Node run) and `record-browser` write the run records; each is bound to one SHA-256. |
| `verify-studio` as a gate | `studio` is a gate of the finalization, after `linux` and before `safeguard`. |

Verification: 802 tests pass over `tools/distribution` and `tools/methodology` (536 and 266); the installed Studio checks pass on the shared installation of the candidate that the suite stages; a rehearsal run of `verify-studio` on a packed candidate passed all 13 checks. These are rehearsals: no evidence is written to the repository.

## 2. The proposed new required disclosures (`required-disclosures.json`)

Each is one canonical sentence; the statement must contain each, tagged. The seven existing disclosures stay, except `linux-status` (decision DS-6).

| Id | Proposed text |
|---|---|
| `studio-guarantees` | Studio's protections hold against web pages of other origins, other Studio instances, other machines, and local programs or users that do not hold its single-use launch address or its session; they do not hold against processes of the same user, privileged processes, a compromised browser, extension or operating system, or anyone who can see the terminal output, the screen or the process list while a credential is visible, and a program that listens on a loopback port and receives a request from the browser in which a Studio session exists can obtain that session and use that Studio until it ends. Studio is not a sandbox. |
| `studio-platform` | Studio's exclusive access to a project is supported only on macOS: on any other platform `rdd studio` refuses to start, and the opening of a browser is available only on macOS. |
| `studio-wildcard-port` | On macOS, a program that holds the requested port on all network interfaces cannot be detected when Studio binds the loopback address, so Studio can then share that port on loopback; leaving out `--port` avoids it. |
| `studio-browsers` | Studio's page was checked by hand only in the browsers and versions that this statement names, and no automated check drives a browser; every other browser is unverified. |
| `third-party-code` | The package carries third-party code under the MIT license, listed in THIRD-PARTY-NOTICES.md (the `ws` library as files, including its client side that Studio never uses, and React, React DOM and scheduler inside Studio's page); `ws` is told not to load its optional native add-ons, and none is shipped. |
| `bundled-methodology-scope` | The methodology bundled in this package is the one the repository distributed when the package was made; the real-agent acceptance of the migration procedure that it carries is not part of this package's verification evidence. |

`studio-guarantees` follows spec BR-10 and FR-034 and the plan's §4.4.1 (the cookie-transport path), in the words that do not claim protection the Toolkit does not give. `third-party-code` and `studio-platform` are additions to the four of plan PD-8: the first states the residual of gate PA-1 that you asked to be disclosed (the unused client code of `ws`; the optional native add-ons are now prevented, not disclosed as a risk), the second states the macOS-only behavior that FR-012 and NFR-5 give.

## 3. The proposed statement for the candidate (`PLATFORMS.md`)

The introduction and the installing steps stay as they are, with one added sentence in step 2: *"`rdd studio` listens only on 127.0.0.1 and needs no network beyond loopback."* The claims and disclosures become (values marked ⟨…⟩ are taken from the final runs; the ones shown are those of the last verified candidate on this machine):

```markdown
## What was verified

- Verified: macOS 27.2.1 (arm64) with Node.js 24.22.2, installed with npm 11.19.1. <!-- claim: verified os=macOS os-version=27.2.1 arch=arm64 node=24.22.2 npm=11.19.1 -->
- Studio: verified on macOS 27.2.1 (arm64) with Node.js 24.22.2, started from the installed package with every non-loopback connection blocked. <!-- claim: studio os=macOS os-version=27.2.1 arch=arm64 node=24.22.2 -->
- Not re-run for this candidate: the macOS run under Node.js 20.19.0 (the complete platform matrix is deferred to the Studio integration and verification Story). <!-- claim: not-rerun target=node-20.19.0 reason=the_complete_platform_matrix_is_deferred_to_the_Studio_integration_and_verification_Story -->
- Not re-run for this candidate: the macOS run under Node.js 22.12.0 (the complete platform matrix is deferred to the Studio integration and verification Story). <!-- claim: not-rerun target=node-22.12.0 reason=… -->

On macOS the installed package was run through its whole command matrix under Node.js 24.22.2 and compared with the repository build under the same Node.js version, and Studio was started from the installed package in an unrelated directory in an initialized project.

## Linux

- Not re-run for this candidate: the Linux run (the complete platform matrix is deferred to the Studio integration and verification Story). <!-- claim: not-rerun target=linux reason=… -->

Linux on any architecture, distribution or Node.js version was not verified for this package, and Linux is not declared a supported platform by this statement.

## Windows

- Windows: not supported and not verified. <!-- claim: windows -->

## Network isolation

- Isolation: no network connection was made by the commands of the macOS matrix run (they ran inside a sandbox-exec network block shown effective by a positive control) (evidence E4). <!-- claim: isolation evidence=E4 claim=… -->
- Isolation: no connection to any non-loopback address was made by the commands of the Studio run (they ran inside a sandbox-exec block that permits loopback only, shown effective by a positive control) (evidence E4). <!-- claim: isolation evidence=E4 claim=no_connection_to_any_non-loopback_address_was_made_by_the_commands_of_the_Studio_run_(they_ran_inside_a_sandbox-exec_block_that_permits_loopback_only,_shown_effective_by_a_positive_control) -->

## Studio in a browser

- Studio's page was checked by hand in Safari ⟨version⟩ on macOS 27.2.1. <!-- claim: studio-browsers browser=Safari version=⟨…⟩ os-version=27.2.1 -->
- Studio's page was checked by hand in Chrome ⟨version⟩ on macOS 27.2.1. <!-- claim: studio-browsers browser=Chrome version=⟨…⟩ os-version=27.2.1 -->

## Required disclosures

(the seven existing ones, with `linux-status` as in DS-6, then the six of §2, each as a tagged line `<!-- claim: disclosure id=… -->`)
```

The statement still holds no digest. The two "by hand" lines exist only if the manual verification of gate PA-3 is authorized and passes; otherwise they are replaced by a sentence stating that Studio's page was not verified in a real browser (decision DS-1).

## 4. Decisions for you

- **DS-1. The browsers.** Recommended: keep the two `studio-browsers` claims, to be earned by the by-hand check of gate PA-3, which is **required before the Story completes** and runs only on your explicit authorization. If you do not authorize it, the statement carries instead the disclosure `studio-browsers` in the form *"Studio's page was not verified in a real browser; no automated check drives a browser."*, and the Story cannot complete (plan §7.6).
- **DS-2. The Node version of the matrix claim.** The `verified` claim form is supported by a record of the multi-Node run. To say "verified on Node.js 24.22.2" truthfully for this candidate, slice 7 runs the multi-Node gate for that **one** version (`verify-node --node 24.22.2=<path>`, the whole command matrix under the isolated block, as for Story 008) and records the two other versions as not re-run. This refines plan PD-8 ("the multi-Node gate is not run"): the gate runs for one version, and the others are stated. Recommended; the alternative is to drop the `verified` line and rely on the Studio line and the `npm-test` gate alone, which leaves the CLI matrix without a stated claim.
- **DS-3. The reason of the "not re-run" claims** is *"the complete platform matrix is deferred to the Studio integration and verification Story"* (decision D-11), the same for all three. Recommended as worded.
- **DS-4. `studio-guarantees`.** It joins the guarantees and the non-guarantees of BR-10 with the cookie-transport path in one sentence. Alternative: two disclosures (guarantees; session transport). Recommended: one, so that neither is read without the other.
- **DS-5. Two disclosures beyond PD-8:** `studio-platform` and `third-party-code`. Recommended.
- **DS-6. `linux-status`** says the Linux outcome is stated in one of three forms (full, partial with counts, not verified with the reason); a "not re-run for this candidate" claim is a fourth. Proposed text: *"The Linux outcome is stated as full, as partial with counts and names, as not verified with the reason, or as not re-run for this candidate with the reason."* Because the consistency gate compares a disclosure's sentence exactly, this change is made together with the statement in slice 7, and it changes the canonical text for every later candidate (an earlier candidate's own statement keeps the text it was verified with, which is a historical artifact). Recommended.

## 5. What your approval unlocks

Approving this text (with changes) completes sub-slice 6.4 and Slice 6. Slice 7 then starts only when you instruct it: it finalizes `PLATFORMS.md` and `required-disclosures.json` as approved, records the fingerprint, builds the final candidate, runs the gates (including `verify-studio` and the single-version multi-Node run), and needs your **separate explicit authorization** before the by-hand Safari and Chrome check (gate PA-3). Nothing in slice 7 starts without your word.

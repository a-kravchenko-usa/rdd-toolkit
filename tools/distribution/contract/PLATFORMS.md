# Platforms and limitations

This is the statement of what was verified for this package, and what was not. It states only what the verification
of **this exact tarball** supports. It was written and fingerprinted before the tarball was packed, and the
verification of the packed file confirms every claim below (the claims carry tags that a consistency check compares
with the recorded evidence). Where something was not verified, it says so.

## Installing from the local tarball

1. Install the tarball with npm, for example into a prefix of your own: `npm install --global --prefix <dir> ./rdd-toolkit-0.0.0.tgz`, or into a project: `npm install ./rdd-toolkit-0.0.0.tgz`.
2. Run `rdd --help`. The package has no dependency and runs no script when it is installed; it needs no network.
3. Node.js `^20.19.0 || >=22.12.0` is declared. Only the exact versions listed below were verified.

The package is not published and is marked private on purpose; this statement does not describe a public release.

## What was verified

- Verified: macOS 27.2.1 (arm64) with Node.js 20.19.0, installed with npm 11.19.1. <!-- claim: verified os=macOS os-version=27.2.1 arch=arm64 node=20.19.0 npm=11.19.1 -->
- Verified: macOS 27.2.1 (arm64) with Node.js 22.12.0, installed with npm 11.19.1. <!-- claim: verified os=macOS os-version=27.2.1 arch=arm64 node=22.12.0 npm=11.19.1 -->
- Verified: macOS 27.2.1 (arm64) with Node.js 24.22.2, installed with npm 11.19.1. <!-- claim: verified os=macOS os-version=27.2.1 arch=arm64 node=24.22.2 npm=11.19.1 -->

On macOS the installed package was run through its whole command matrix and compared with the repository build under the same Node.js version.

## Linux

- Linux: full Linux verification (Node.js 20.19.0). <!-- claim: linux outcome=full node=20.19.0 -->
- Linux: full Linux verification (Node.js 22.12.0). <!-- claim: linux outcome=full node=22.12.0 -->
- Linux: full Linux verification (Node.js 24.22.2). <!-- claim: linux outcome=full node=24.22.2 -->

These runs used the official Node.js container images (Debian 12, aarch64) with each image's own npm, as a non-root user, with the installation read-only. The containers share the kernel of the host's Linux virtual machine. Linux on other architectures, other distributions and other Node.js versions was not verified, and Linux is not declared a supported platform by this statement.

## Windows

- Windows: not supported and not verified. <!-- claim: windows -->

## Network isolation

- Isolation: no network connection was made by the commands of the macOS run (they ran inside a sandbox-exec network block shown effective by a positive control) (evidence E4). <!-- claim: isolation evidence=E4 claim=no_network_connection_was_made_by_the_commands_of_the_macOS_run_(they_ran_inside_a_sandbox-exec_network_block_shown_effective_by_a_positive_control) -->
- Isolation: no network connection was made by the commands of the Linux runs (the containers were started with no network, shown by a positive control) (evidence E4). <!-- claim: isolation evidence=E4 claim=no_network_connection_was_made_by_the_commands_of_the_Linux_runs_(the_containers_were_started_with_no_network,_shown_by_a_positive_control) -->

## Required disclosures

- The declared engines range is preserved; every Node version inside it other than the exact versions listed as verified is unverified. <!-- claim: disclosure id=engines-range -->
- Only the npm versions named in the records were used; every other npm version is unverified. <!-- claim: disclosure id=npm-versions -->
- The Linux outcome is stated in exactly one of the FR-018 forms (full, partial with counts and names, or not verified with the reason). <!-- claim: disclosure id=linux-status -->
- Windows is not supported and not verified. <!-- claim: disclosure id=windows -->
- Each isolation claim names its evidence kind (E1 to E4); no network claim is made without E4 and its positive control. <!-- claim: disclosure id=isolation-evidence -->
- npm publish --dry-run is not a refusal under the toolchain npm; the safeguard is verified by the static check and the refusal probe, and a reduced-evidence outcome is stated as such. <!-- claim: disclosure id=publication-safeguard-limit -->
- The known limitations that exist in Fundamental knowledge at that time (Claude Code only; the environment-dependent instruction-loading limitation, Issue Q-003). <!-- claim: disclosure id=known-limitations -->

## Known limitations

Claude Code is the only supported AI agent. Whether Claude Code loads a project's instructions can depend on the environment (a limitation observed and not explained; recorded as Issue Q-003). The Toolkit never manages an agent's credentials.

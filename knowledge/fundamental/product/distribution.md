# Distribution (what the Toolkit's package is, and what was verified)

The product-level facts about the Toolkit's one npm package: what it contains, how it is installed and what was and was not verified. The mechanisms are in [../technical/distribution.md](../technical/distribution.md). This file describes the verified current state; implementation history stays in the Story record `knowledge/ongoing/v1/stories/008-cli-distribution/`.

## What exists

- A single local tarball, **`rdd-toolkit-0.0.0.tgz`**, built by one command (`node tools/distribution/dist/cli.js pack --out <dir>`, after `npm run build`; `npm run distribution:pack -- --out <dir>` runs both). It is **not published**: the package is `private`, so a plain publish is refused by npm, and removing that safeguard is the Product Owner's act at the publication step. The name `rdd-toolkit` is the decided name; its availability is confirmed again at publication.
- The package contains the CLI (`rdd`), its shared code (Core, Schemas), the agent adapter registry with the Claude Code adapter only, and the complete methodology `2.0.0` (16 resources and their manifest), plus `LICENSE` (MIT) and a statement of platforms and limitations (`PLATFORMS.md`). It contains no Studio, no Sandbox and nothing internal. It has no dependency, runs no script when installed and needs no network, no build step and no repository.
- One Toolkit version, `0.0.0`, declared once; `rdd --version`, the package metadata and the Toolkit version recorded in a project manifest by `rdd init` are equal. The Toolkit version stays independent of the methodology version.

## Installing

`npm install --global --prefix <dir> ./rdd-toolkit-0.0.0.tgz` (global style) or `npm install ./rdd-toolkit-0.0.0.tgz` (project-local), offline. `rdd` then runs from any directory, through a symbolic link and from a path with spaces and non-ASCII characters, and works from a read-only installation. Installing again, replacing and removing leave the files of the installation as they were and never touch any project. Only npm was verified as the installing tool.

## Verified platforms and Node versions (for the final candidate, 2026-12-07)

| Platform | Node.js | Installed with | Result |
|---|---|---|---|
| macOS 27.2.1, arm64 | 20.19.0, 22.12.0, 24.22.2 | npm 11.19.1 | the whole command matrix passed, equal to the repository build, inside a network block (E4) |
| Debian GNU/Linux 12, aarch64, in an official Node container (no network, non-root, no mount) | 20.19.0, 22.12.0, 24.22.2 | each image's npm: 10.8.2, 10.9.0, 11.19.1 | full Linux verification: 42 of 42 checks each (E4) |

The declared range `^20.19.0 || >=22.12.0` is preserved. Every Node version inside it other than the three above is **unverified**, and so is every other npm version, macOS on x64, Linux on other architectures or distributions, and Windows (**not supported and not verified**). Linux is verified for this package in containers on a virtual machine's kernel; it is not declared a supported platform, which remains the Product Owner's decision. macOS stays the primary platform. The shipped statement says exactly this, in a form that is compared mechanically with the recorded evidence.

## Limits and disclosures

- A dry-run publication is not a refusal under the verified npm (it does not refuse a private package and reads the registry); the safeguard is verified by inspection and by an executed refusal probe inside an OS-level network block. No publish command was ever run.
- The pattern scan of the package is bounded detection of the listed patterns only; it is not a proof that no other secret or personal datum exists.
- Signatures of the acquired Node distributions and images were not verified (checksums only).
- Claude Code is the only supported agent, and its instruction loading is environment-dependent (Issue `Q-003`, open); the package does not change that.
- Not covered: public publication, accounts, release notes, a prebuilt Studio, other package managers or formats.

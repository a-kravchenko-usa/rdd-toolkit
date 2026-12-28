# Release of RDD Toolkit 3.1.1

Working record of the preparation. Push, merge and publication on npm are the Product Owner's own steps; none of them is done here.

## Decisions

Product Owner, 2026-12-27:

- **Scope:** Toolkit 3.1.1 with the frozen methodology 3.1.1, prepared on `v3.1.1` up to a checked publication file. Commits on `v3.1.1` are allowed; no push, merge or publication.
- **Changelog:** the text under "Unreleased" is approved as it stood; it got the heading of 3.1.1 with the date 2026-12-27 and was not changed.
- **Release checks, approved once, on the publication file:** package verification, lint, typecheck, the full `npm test`, the command line on three Node.js versions, the installed Studio on macOS, the 12 Linux environments and the consistency check. Downloads of Node.js and the Linux images from their official sources are allowed. At least two processor cores stay free.
- **Not needed this time:** the separate Linux test suite (`npm run test:linux`), real agent sessions, the by-hand browser checklist, VoiceOver, load and persona tests.
- **If something fails:** because of time or load, it is run again alone, once; because a test or text names an old version, it is corrected, if the publication file stays byte for byte the same; because of a real fault, a small fix, a new file and all checks again, otherwise stop.

## What was changed for the release

- The Toolkit version is 3.1.1 in `apps/cli/package.json`, `package-lock.json` and the tests that expect it. `.rdd/manifest.json` of this repository still names 3.1.0: it records the Toolkit that last updated this project, not the version declared here.
- Fundamental Knowledge says that 3.0.0 and 3.1.0 are on npm, and what was checked on each.
- The package statement (`PLATFORMS.md`) no longer says that a terminal's state can show only as a colored dot; Studio has no such dot since Story 003. Its platform claims stay as they were, and the consistency check compares each of them with the evidence of this file.
- The public pages: [documentation check](./documentation-check-2026-12-27-release.md).

## The publication file and its checks

`rdd-toolkit-3.1.1.tgz`, SHA-256 `e7c37543ccfcb9d33e4ce84ba924d6c01e33663645b3608f0c3a9f129eaf88fe`, 1,537,912 bytes, 288 entries, publication build from the clean commit `5be4bb9`. Toolchain: Node.js 24.22.2 with npm 11.19.1 on macOS 27.2.1 (arm64); the Node.js archives were checked against the official checksums, without a signature check. The file and the raw evidence are outside the repository. [Evidence](./evidence/e7c37543ccfcb9d33e4ce84ba924d6c01e33663645b3608f0c3a9f129eaf88fe/).

| Check | Result (2026-12-27) |
|---|---|
| Statement fingerprint, build, pack | Passed |
| Package verification, lint, typecheck | Passed |
| `npm test`, both classes, 36 min | Passed, 8,517 of 8,517 executed; 122 skipped |
| Command line on macOS with Node.js 20.19.0, 22.12.0 and 24.22.2 | Passed |
| Installed Studio on macOS, Node.js 24.22.2 | Passed, 108 checks |
| Installed package in 12 Linux environments (x64 under emulation) | Passed, 68 checks each |
| Statement against the evidence | Passed on the first run |

- **Nothing failed and nothing was repeated.** No result is carried from another file.
- **The 122 skipped tests:** 58 are for Linux only; 64 read the development copy of the methodology and need `RDD_DEVELOPMENT_COPY_ROOT`, which this run did not set.
- **The Linux environments ran in three parts at the same time,** one for each Node.js version, each with its own observed exit status. The records of two parts are in the folders `linux-node-22.12.0` and `linux-node-24.22.2` of the evidence, because the gate numbers its records in the order they start; the twelve results are together in `runs`.
- **No rehearsal candidate** was made (step 1 of the finalization procedure): the claims are those of 3.1.0 for the same environments, and this file's own evidence supports each.

**Not run, by the Product Owner's decision:** the separate Linux test suite (`npm run test:linux`), real agent sessions, the by-hand browser checklist, VoiceOver, and load and persona tests. The publication safeguard probe is only for test builds and was not run.

## Publication

The Product Owner published `3.1.1` on npm on 2026-12-27 (registry time `2026-12-28T03:15:51Z`). `npm view rdd-toolkit@3.1.1 dist.integrity` answered `sha512-4OXQztguP/ystzncqgFOB+F4Gtp3DZpaDpDs0sCq8HxPJTInKMohEi7QBGuHXnK1OckJ4MMeQhFVuX0/b9AqaA==`, the integrity of the publication file above, and `latest` named `3.1.1`. The package was not installed from npm.

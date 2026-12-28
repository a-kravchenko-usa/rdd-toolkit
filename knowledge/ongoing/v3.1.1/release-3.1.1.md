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

# Presentation release `v3.1.0` (2026-12-24)

Record of the approvals and checks of the presentation release of Toolkit version 3.1.0 (PM-2). It is a separate operation authorized by the Product Owner, not a Story. It is kept in v3.2 because v3.1 is `Released` and its folder is a historical snapshot.

## Approvals

### Approval PA-016: public-presentation of v3.1.0

- **Type:** public-presentation
- **Release:** v3.1.0
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-24
- **Decision:** "Produce the presentation release v3.1.0 for the website from main, with both packages and CHANGELOG.md. I approve it as internal and for public presentation. Commit it, do not push."
- **Scope:** Showing the named artifacts on the public website only. It is not a launch of the website, npm publication, public repository authorization or product release authorization.

### Approval PA-017: internal-release of v3.1.0

- **Type:** internal-release
- **Release:** v3.1.0
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-24
- **Decision:** "Produce the presentation release v3.1.0 for the website from main, with both packages and CHANGELOG.md. I approve it as internal and for public presentation. Commit it, do not push."
- **Scope:** Production of `v3.1.0` and its local commits on `main`, with no push and no change to Landing.

Both quote the same message of the Product Owner in the working session of 2026-12-24.

## Currency assessment

- `node tools/presentation/dist/cli.js impact`: no drift; every declared source equals its verified digest.
- The pages were last checked in the record of [2026-12-24, release 3.1.0](../v3.1/documentation-check-2026-12-24-release.md), under the limits it states. They describe Toolkit 3.1.0 with methodology 3.1.0.
- The pages were searched again for statements on publication, version 3.0.0 and capabilities in development. None contradicts the release of 3.1.0.
- `npm view rdd-toolkit version` answered `3.1.0` on 2026-12-24, so the installation statements agree with the registry. The published package was not installed or compared for this record.

## Pre-publication verification

| Item | Value | How established |
|---|---|---|
| Remote revision of `main` | `f1e9d1c`, equal to local `main` before this record | `git ls-remote origin main` |
| Is the source revision on the remote? | No. It is the commit of this record, the only difference from the remote, and it is not pushed | this file |
| Declared sources that differ from that remote revision | None; this record is not a declared source | as above |
| Releases root | consistent | `node tools/presentation/dist/cli.js check` |
| Release tool | Its tests were not run again for this record; the last results are in `tests/status/TEST-STATUS.md` | that file |
| Documentation validator | run by the release tool on the fresh package before the release is placed | `produce` |

**Editorial status.** Unchanged: the content was accepted on a selective review only, with no comprehensive editorial review, and VoiceOver was not verified.

**Changelog (PM-3).** No entry: a presentation release changes nothing in the Toolkit that a user installs.

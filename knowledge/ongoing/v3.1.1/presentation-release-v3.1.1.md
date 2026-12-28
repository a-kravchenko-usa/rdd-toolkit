# Presentation release `v3.1.1` (2026-12-27)

Record of the approvals and checks of the presentation release of Toolkit version 3.1.1 (PM-2). It is a separate operation authorized by the Product Owner, not a Story.

## Approvals

### Approval PA-018: public-presentation of v3.1.1

- **Type:** public-presentation
- **Release:** v3.1.1
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-27
- **Decision:** "Produce the presentation release v3.1.1 for the website from main, with both packages and CHANGELOG.md. I approve it as internal and for public presentation."
- **Scope:** Showing the named artifacts on the public website only. It is not a launch of the website, npm publication, public repository authorization or product release authorization.

### Approval PA-019: internal-release of v3.1.1

- **Type:** internal-release
- **Release:** v3.1.1
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-27
- **Decision:** "Produce the presentation release v3.1.1 for the website from main, with both packages and CHANGELOG.md. I approve it as internal and for public presentation."
- **Scope:** Production of `v3.1.1` and its local commits on `main`, with no push, no new branch and no change to Landing.

Both quote the same message of the Product Owner in the working session of 2026-12-27.

## Currency assessment

- `node tools/presentation/dist/cli.js impact`: no drift; every declared source equals its verified digest.
- The pages were checked for the release of Toolkit 3.1.1 ([record](./documentation-check-2026-12-27-release.md)) and, after its publication, for the statements that record it ([record](./documentation-check-2026-12-27-publication.md)), each under the limits it states. They describe Toolkit 3.1.1 with methodology 3.1.1.
- `npm view rdd-toolkit version` answered `3.1.1` on 2026-12-27, and the registry's integrity equals that of the checked publication file ([release record](./release-3.1.1.md#publication)), so the installation statements agree with the registry. The package was not installed from npm for this record.
- The version hub of `v3.1.1` reads `In Development`, so the release describes `v3.1.1-development`. Recording the Knowledge release is a separate operation that was not asked for.

## Pre-publication verification

| Item | Value | How established |
|---|---|---|
| Remote revision of `main` | `69608ac` | `git ls-remote origin main` |
| Is the source revision on the remote? | No. It is the commit of this record, after `2e07baa`; neither is pushed | this file, `git log` |
| Declared sources that differ from that remote revision | `knowledge/fundamental/product/cli.md`, `distribution.md` and `methodology-updates.md`: the statements that record the publication of `3.1.1` | `git diff --name-only 69608ac` |
| Releases root | consistent | `node tools/presentation/dist/cli.js check` |
| Release tool | Its full tests were not run again for this record; the last results are in `tests/status/TEST-STATUS.md` | that file |
| Documentation validator | run by the release tool on the fresh package before the release is placed | `produce` |

**Editorial status.** Unchanged: the content was accepted on a selective review only, with no comprehensive editorial review, and VoiceOver was not verified.

**Changelog (PM-3).** No entry: recording the publication and producing a presentation release change nothing in the Toolkit that a user installs.

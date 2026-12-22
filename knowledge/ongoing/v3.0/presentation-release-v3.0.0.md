# Presentation release `v3.0.0` (2026-12-22)

Record of the approvals and checks of the presentation release of Toolkit version 3.0.0 (PM-2). It is a separate operation authorized by the Product Owner, not a Story.

## Approvals

### Approval PA-014: public-presentation of v3.0.0

- **Type:** public-presentation
- **Release:** v3.0.0
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-22
- **Decision:** "Да, я разрешаю. Если ты называешь, пересобрать презентейшн для лендинга это публичным релизом, да, я разрешаю."
- **Scope:** Showing the named artifacts on the public website only. It is not a launch of the website, npm publication, public repository authorization or product release authorization.

### Approval PA-015: internal-release of v3.0.0

- **Type:** internal-release
- **Release:** v3.0.0
- **Decided by:** Toolkit Product Owner
- **Date:** 2026-12-22
- **Decision:** "Да, я разрешаю. Если ты называешь, пересобрать презентейшн для лендинга это публичным релизом, да, я разрешаю."
- **Scope:** Production of `v3.0.0` and its local commits on `main`, with no push and no change to Landing.

Both quote the Product Owner's whole answer in the working session of 2026-12-22; no word is changed. The question was: "Собрать `v3.0.0` с пометкой «публичный», чтобы его можно было показать на открытом сайте, и закоммитить в `main` без push?" Before it, the agent explained what the public and the internal kind allow.

**The installation text.** The pages offer `npm install --global rdd-toolkit`, and the package is not on npm yet. The agent named this on 2026-12-22 and proposed another wording; the Product Owner refused the change, keeps the text and intends to publish the package shortly. The release was then approved in that state.

## Currency assessment

- `node tools/presentation/dist/cli.js impact`: no drift; every declared source of the 40 pages equals its verified digest.
- The pages were last checked in the records of [2026-12-21](./documentation-check-2026-12-21.md), [2026-12-21, launch state](./documentation-check-2026-12-21-launch.md), [2026-12-22](./documentation-check-2026-12-22.md) and [2026-12-22, Toolkit version](./documentation-check-2026-12-22-toolkit-version.md), under the limits those records state.
- The later change of the release tool and its rules (`353bb57`) touches no declared source of a page.
- **Known inaccuracy:** the installation statements are ahead of the facts until the package is on npm (see above).

## Pre-publication verification

| Item | Value | How established |
|---|---|---|
| Remote revision last known locally | `c333083` (`origin/main`); the remote was not contacted | `git rev-parse origin/main` |
| Is the source revision on the remote? | No; local `main` is ahead and nothing was pushed | `git status` |
| Declared sources (71) that differ from that remote revision | 5: `knowledge/fundamental/methodology/distributed-methodology.md`, `knowledge/fundamental/product/{cli,distribution,project-initialization,studio}.md` | `git diff --name-only origin/main` over the declared sources |
| Were they reviewed? | Yes, all 5, in the [Toolkit version check](./documentation-check-2026-12-22-toolkit-version.md) | that record |
| Releases root | consistent | `node tools/presentation/dist/cli.js check` |
| Release tool | 334 of 334 tests passed | `npm test -- --workspace tools/presentation`, recorded in `tests/status/TEST-STATUS.md` |
| Documentation validator | run by the release tool on the fresh package before the release is placed | `produce` |

**Editorial status.** Unchanged: the content was accepted on a selective review only, with no comprehensive editorial review, and VoiceOver was not verified. The restriction on migrating an existing project (**Experimental**, nothing to run) stands.

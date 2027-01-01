# Fundamental Knowledge

Durable, verified description of the **current** state of this repository. Future requirements, proposals and plans do not belong here; they live in planning input or `knowledge/ongoing/`. How each part came to be, with its verification evidence, is recorded in the Story that delivered it.

## Verification state

Last reviewed: 2026-12-21, at commit `e20773a` (then Toolkit `2.2.0` in `apps/cli/package.json`, bundled methodology `3.0.0`). The Toolkit version was `3.0.0` from 2026-12-22, `3.1.0` from 2026-12-24 and is `3.1.1` since 2026-12-27; for these changes only the statements of the version and of the publications on npm were updated. On 2027-01-01 the documents that Studio's second view concerns were updated (Story `v3.2/002`). Every document was read in full and its statements were compared with the code, the governing documents and the recorded evidence, to varying depth; the review ran no product tests. Each document states its own evidence and limits. The limits that matter across documents:

- **Toolkit `3.0.0`, `3.1.0` and `3.1.1` are published on npm** as `rdd-toolkit`, since 2026-12-22, 2026-12-24 and 2026-12-27. `3.0.0` was installed from npm and its basic commands were run on one macOS computer; it did not go through every package gate ([product/distribution.md](product/distribution.md#the-published-package-300-2026-12-22)). The file of `3.1.0` was checked before its publication, with two accepted test failures; the published file was not installed or compared ([product/distribution.md](product/distribution.md#the-published-package-310-2026-12-24)). The file of `3.1.1` passed every check approved for it, and the registry's integrity equals that file's; it was not installed from npm ([product/distribution.md](product/distribution.md#the-published-package-311-2026-12-27)).
- **Up to the published `3.1.0`, the last candidate verified across every package gate** is that of Story `v2/012` (Toolkit `0.0.0`, methodology `2.2.0`). Later work was verified on the repository build, and Linux also from an installed development candidate, each within the scope its document states.
- **No recorded agent test used the final text of methodology `3.0.0`.** Agents worked in this repository under the same text of its two governing documents on 2026-12-22, without a recorded test, and the version of the Product Owner's own migration run is not recorded. Real-agent evidence for earlier versions is in [product/agent-integrations.md](product/agent-integrations.md) and [methodology/distributed-methodology.md](methodology/distributed-methodology.md).
- **Methodology `3.1.0` (Superstories, and a compact RDD Core whose detailed steps are only in the commands) is in the published Toolkit `3.1.0`** (Stories `v3.1/004`, `v3.1/005` and `v3.1/008`, 2026-12-23). The current Toolkit `3.1.1` bundles methodology `3.1.1`, which corrects some of its rules; no recorded agent test used `3.1.1`. The compact core was tried in six kinds of short Claude Code sessions, shortly before its last small changes; three further short Claude Code sessions ran on the final text on 2026-12-24 ([record](../ongoing/v3.1/release-3.1.0.md#agent-sessions-on-the-final-text)); none ran with OpenAI Codex. Superstories were verified with Claude Code only, in prepared sessions and on one small real project; not with OpenAI Codex, not used by the Product Owner and not on a large project. RDD Studio shows them and starts their commands since Story `v3.1/005`; no real agent was started from those controls ([product/studio.md](product/studio.md#superstories-story-v31005)) ([methodology/distributed-methodology.md](methodology/distributed-methodology.md#acceptance-of-310)).
- **Migration of existing projects (Story 000, `/rdd-migrate`) is Available.** The Product Owner accepted it on 2026-12-23, after running it on a real project (Story `v3.1/001`); the run's methodology version and agent are not recorded ([methodology/distributed-methodology.md](methodology/distributed-methodology.md#limitations)).
- **The Workbench, Studio's second view, is implemented and not published.** It was tested in Chromium and WebKit with a stand-in for the agent; no real agent, no Safari or Chrome, no screen reader and no Linux ([product/workbench.md](product/workbench.md)).
- **Browser verification of Studio is by hand and partial**, beside the automated browser scenarios of `tests/browser`; no browser is claimed as supported ([product/studio.md](product/studio.md)).
- **Linux is supported as Beta**, verified only in the environments listed in [product/studio.md](product/studio.md#linux-beta-story-v22004). Windows is not supported.

## Index

| Path | Describes |
|------|-----------|
| [`product/cli.md`](product/cli.md) | The `rdd` command line: the seven commands, global options, help, errors and exit codes, working-directory resolution, interruption, boundaries |
| [`product/project-initialization.md`](product/project-initialization.md) | `rdd init`: what it installs, the first version of a new empty project, conflicts and refusals, the failure and concurrency model, the project manifest, adding an integration to an initialized project |
| [`product/project-adoption.md`](product/project-adoption.md) | `rdd adopt`: the report and `--confirm`, recognition and blocking findings, the manifest it writes and what that manifest means, what it never does |
| [`product/project-validation.md`](product/project-validation.md) | `rdd validate`: structural findings and the informational record-contract layer, their codes, output and exit codes, what validation does not establish |
| [`product/methodology-updates.md`](product/methodology-updates.md) | `rdd update`: the preview and `--confirm <plan-id>`, the decision rules, conflicts, what an update writes, interruption and recovery |
| [`product/agent-integrations.md`](product/agent-integrations.md) | The Agent Adapter Contract, Claude Code and OpenAI Codex, `rdd agents` and `rdd agent`, the trust boundary, what was verified with real agents and what was not |
| [`product/studio.md`](product/studio.md) | `rdd studio` on macOS and Linux (Beta): the local server and its access protection, observation of `knowledge/`, documents, terminals, commands to agents, sessions, the release action and read-only archive, Knowledge Search, Working Tree Review, Stop Studio and the project launcher, the theme setting and the chosen view, limits and verification state |
| [`product/workbench.md`](product/workbench.md) | The Workbench, Studio's second view: the switch and what it keeps, the tiled windows, knowledge as a tree, documents, terminals and commands there, its look, limits and verification state |
| [`product/visual-world.md`](product/visual-world.md) | The World, what Studio's page shows in its first view: the Fundamental and Ongoing cities, navigation, live changes, document windows and terminal clouds, the shared visual foundation, accessibility and reduced motion, limits |
| [`product/distribution.md`](product/distribution.md) | The one npm package `rdd-toolkit`: contents and exclusions, third-party code, installation, the verified platforms and Node.js versions, the publication safeguard, limits and disclosures |
| [`product/public-documentation.md`](product/public-documentation.md) | The public Documentation and the presentation releases: authority, format, availability vocabulary, currency obligations, release identities and approvals |
| [`technical/workspace-architecture.md`](technical/workspace-architecture.md) | The workspaces, their dependency graph and what each contains |
| [`technical/build-and-tooling.md`](technical/build-and-tooling.md) | Package manager, Turborepo tasks, TypeScript, ESLint and Vite configuration, the page build |
| [`technical/project-initialization.md`](technical/project-initialization.md) | How `rdd init` and `rdd adopt` are built: schemas, Core modules, the filesystem port and its guards |
| [`technical/project-validation.md`](technical/project-validation.md) | How `rdd validate` is built: the rule format, version selection, the record layer, guards and test seams |
| [`technical/methodology-updates.md`](technical/methodology-updates.md) | How `rdd update` is built: Core modules, port additions, guards and test seams |
| [`technical/project-observation.md`](technical/project-observation.md) | How Core observes a project's directories for Studio: the read-only operations, the bounded walker, containment and its residual |
| [`technical/studio.md`](technical/studio.md) | How Studio is built: server modules, protocols, terminals, documents, the Git runner, the launcher, the page and its two views, guards and suites |
| [`technical/visual-world.md`](technical/visual-world.md) | How the visual world is built: the shared presentation package, Studio's layout, the cities, the scheduler, the stylesheet and guards |
| [`technical/distribution.md`](technical/distribution.md) | How the package is built and verified: the `tools/distribution` contract, packing, the installed-package harness, gates and evidence |
| [`technical/public-documentation.md`](technical/public-documentation.md) | How the `public-documentation` workspace and `tools/presentation` are built |
| [`methodology/distributed-methodology.md`](methodology/distributed-methodology.md) | The methodology in `packages/methodology`: resources, versions and ledger, structural rule sets, record contracts, development commands, what each version does not claim |
| [`methodology/installed-methodology.md`](methodology/installed-methodology.md) | The governing files and Skills installed in this repository (the development copy) and their state |
| [`testing/test-infrastructure.md`](testing/test-infrastructure.md) | The runner, suites, complex infrastructure tests, result reporting, quick gate, flaky tests and what is not established |

Any file or folder above can be used as a `+tag` (for example `+technical` or `+testing/test-infrastructure.md`).

## Not established

No knowledge exists for these because the thing itself does not exist or is not done:

- **Publication:** a public release, the reservation of the npm name and Windows support.
- **Project operations:** repairing a project at an equal methodology version, moving to an earlier version, and automatic migration of Knowledge. A project that neither `rdd adopt` nor `rdd update` accepts is prepared and migrated with an agent ([product/project-adoption.md](product/project-adoption.md)).
- **Agents** other than Claude Code and OpenAI Codex.
- **Persisted data** beyond the files the product documents above describe; there is no database and no separate data-contract document.
- **Show-Runner profiles:** `show-runners/` does not exist.
- **Product identity and invariants** are defined in [`AGENTS.md`](../../AGENTS.md) §2 and §6, not here; product obligations are PM-1 to PM-3 in [`PRODUCT_METHODOLOGY.md`](../../PRODUCT_METHODOLOGY.md).

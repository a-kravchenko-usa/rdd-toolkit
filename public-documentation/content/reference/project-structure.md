An RDD project is your own repository with a few files and folders added. This page lists each of them, what it holds, and who writes it: you, an agent command, or the Toolkit. What the knowledge layers mean is explained on [Fundamental and Ongoing knowledge](/docs/concepts/knowledge/).

## At a glance {#tree}

For example, a project initialized in an empty folder with `rdd init --agent claude-code` contains the following. Only one of the 16 agent command folders is shown:

```text
example/
├── AGENTS.md                      the constitution: a template you complete
├── CLAUDE.md                      Claude Code integration only
├── DEVELOPMENT_METHODOLOGY.md     the RDD Core: governing
├── PRODUCT_METHODOLOGY.md         your own rules: a template
├── TEST_METHODOLOGY.md            the testing methodology: governing
├── .claude/
│   └── skills/                    the 16 agent commands, one folder each
│       └── rdd-specify/
│           └── SKILL.md
├── .rdd/
│   └── manifest.json              written by the Toolkit
└── knowledge/
    ├── fundamental/               current, verified knowledge
    └── ongoing/
        └── v1/                    the first version
            ├── v1.md              its Version Control Hub
            ├── ISSUES.md
            ├── RELEASE-BLOCKERS.md
            └── stories/
```

```visual
id: VA-21
kind: diagram
purpose: Show the layout of an RDD project and who writes each part
shows: The folder tree of a project after rdd init --agent claude-code and one Story, with each file labeled as written by the Toolkit, by an agent command or by the user
caption: An RDD project's files and who writes them.
alt: A folder tree of an RDD project with labels for the Toolkit, the agent and the user.
```

Your application code, tests and other files sit beside these. `rdd init` also leaves an empty hidden file, `.gitkeep`, in `knowledge/fundamental/` and in `v1/stories/`, because Git does not keep empty folders. The agent commands do the same for a folder they leave empty, and remove the file when the first Story or document arrives. In a folder that was not empty, `rdd init` creates no `v1`; see [`rdd init`](/docs/reference/cli/#init).

## Root files {#root}

| File | Kind | Written by | What it is |
|---|---|---|---|
| `AGENTS.md` | Template | `rdd init`, then you | The constitution every agent follows. You complete its Project Identity and Global Project Invariants sections |
| `DEVELOPMENT_METHODOLOGY.md` | Governing | `rdd init`, replaced by a confirmed `rdd update` | The RDD Core: lifecycles, stages, gates and record formats. The detailed steps of each command are in the agent commands |
| `TEST_METHODOLOGY.md` | Governing | `rdd init`, replaced by a confirmed `rdd update` | The testing methodology |
| `PRODUCT_METHODOLOGY.md` | Template | `rdd init`, then [`/rdd-reconcile-methodology`](/docs/reference/skills/#rdd-reconcile-methodology) | Your project's own rules. It starts with only its heading |
| `CLAUDE.md` | Template | `rdd init --agent claude-code` | Imports the four documents above so that Claude Code can load them. See [Agent integrations](/docs/reference/agent-integrations/#claude-code) |

- **Governing** documents belong to the methodology. Do not edit them: `rdd validate` warns when one differs from what was recorded, and a confirmed `rdd update` replaces it when it is unmodified.
- **Templates** are yours to edit. `rdd validate` raises no finding for an edited template; it only counts edited templates in its summary. `rdd update` never overwrites a customized one.

What each document governs, and the order of authority between them, is explained on [The governing documents](/docs/concepts/governing-documents/#authority).

## `.claude/` {#claude}

Present only with the Claude Code integration. `.claude/skills/<name>/SKILL.md` holds one agent command per folder, 16 in all, copied byte for byte from the bundled methodology. They belong to the methodology, like the governing documents: `rdd validate` warns when one was modified.

Anything else you keep in `.claude/`, such as other skills or settings, is never read or changed by the Toolkit. See [Agent integrations](/docs/reference/agent-integrations/#claude-code) and [Agent commands](/docs/reference/skills/).

## `.rdd/` {#rdd}

The Toolkit's own folder. Do not edit the manifest by hand; remove a leftover `update.lock` only as described below.

| Entry | Written by | What it is |
|---|---|---|
| `manifest.json` | `rdd init`, a confirmed `rdd adopt`, a confirmed `rdd update`; also `rdd init --agent` in an initialized project | The project manifest: which methodology version the project uses and which files the Toolkit installed or recorded. A valid manifest is what makes a folder an initialized project |
| `update.lock` | A confirmed `rdd update`, while it runs | Keeps two confirmed updates from running at once. `rdd init --agent` also uses it when it adds an integration to an initialized project. If one is left behind after a crash, a confirmed update is refused until you remove it, once you are sure no update is running |
| `studio.lock` | `rdd studio`, while it runs | Keeps a second Studio from serving the same project. It holds no credential |
| `init-<16 hex>.tmp` | `rdd init`, `rdd adopt` and `rdd update`, during a write | A temporary file. One that remains, after a crash or while a command runs, is reported by `rdd validate` as a warning; the Toolkit never removes what it did not create |

For example, the manifest of a project initialized without an agent integration:

```json
{
  "formatVersion": 1,
  "methodologyVersion": "3.1.1",
  "toolkitVersion": "3.1.0",
  "integrations": [],
  "resources": [
    {
      "path": "AGENTS.md",
      "kind": "template",
      "size": 16311,
      "sha256": "14ad5267bc9b90a607a2cf268bfbfaf50aec2775b2d03228ca421b81134a617d"
    },
    {
      "path": "DEVELOPMENT_METHODOLOGY.md",
      "kind": "governing",
      "size": 58454,
      "sha256": "e518cdb7359110651c38fe65526048631a983168627c2b72cc7ae8fbe666c309"
    },
    {
      "path": "PRODUCT_METHODOLOGY.md",
      "kind": "template",
      "size": 21,
      "sha256": "77a134cb6c127d070f203b1b7f2e6a5bf35977cb305cab5b63eda60e35507f91"
    },
    {
      "path": "TEST_METHODOLOGY.md",
      "kind": "governing",
      "size": 29908,
      "sha256": "9532ce255fa74a1bc4d7e18dd4f9e01df6ae83b1a6d2d3e5bd1de2d576470744"
    }
  ]
}
```

| Field | Meaning |
|---|---|
| `formatVersion` | The manifest's format, `1` |
| `methodologyVersion` | The methodology version the project uses, such as `3.1.1` |
| `toolkitVersion` | The version of the Toolkit that last wrote the manifest. Recorded only; it decides nothing |
| `integrations` | One entry per agent integration, with its `id` and its `resources`. Empty without an integration |
| `resources` | Each methodology file the Toolkit manages: its `path`, its `kind` (`governing`, `template` or `skill`), its `size` in bytes and its `sha256` checksum |

The manifest holds no time, user, computer or absolute path. It records what the Toolkit verified or wrote; it does not certify that the files are still unchanged, which is what `rdd validate` checks.

## `knowledge/fundamental/` {#fundamental}

What is true about your product now: its behavior, design, architecture and testing, verified and kept current. It holds no knowledge after `rdd init`, and its structure is yours to choose. Every file or folder in it can be used as a tag, such as `+product/import`.

It is changed through reconciliation, by [`/rdd-reconcile`](/docs/reference/skills/#rdd-reconcile) and [`/rdd-reconcile-fix`](/docs/reference/skills/#rdd-reconcile-fix), and by direct documentation maintenance. When the project uses Show-Runners, their profiles live in `knowledge/fundamental/show-runners/`, with a `README.md` that describes them. See [Add your own rules](/docs/guides/product-methodology/#show-runners).

`rdd validate` checks only that this folder exists; it never reads or lists its contents.

## `knowledge/ongoing/<version>/` {#version}

One folder per version, for work in progress and its history.

| Entry | What it is | Written by |
|---|---|---|
| `<version>.md` | The Version Control Hub: the version's status, base version, dates and a summary table of its Stories | `/rdd-register-version`, `/rdd-release-version`, `/rdd-rename-version` (its title and a `Formerly` line; [**Available with limitations**](/docs/reference/platforms/#rename-version)) and Story commands for their own row. `rdd init` writes `v1/v1.md` in a new, empty project |
| `ISSUES.md` | The version's Issues | Agent commands, and decisions you make |
| `RELEASE-BLOCKERS.md` | The version's Release Blockers | Agent commands. Only you designate or withdraw a Release Blocker |
| `stories/` | One folder per Story | Story commands |
| `fixes/` | Temporary fix workspaces. Present only while one exists | [`/rdd-fix`](/docs/reference/skills/#rdd-fix) |

`rdd validate` requires every visible folder in `knowledge/ongoing/` to be a version folder with `<version>.md`, `ISSUES.md`, `RELEASE-BLOCKERS.md` and `stories/`. Hidden entries are ignored. The exact formats of the hub and registries are on [Record formats](/docs/reference/records/). What versions and registries are for is explained on [Versions and releases](/docs/concepts/versions/) and [Issues and Release Blockers](/docs/concepts/issues-and-blockers/).

## A Story folder {#story}

Each Story has a folder `stories/<NNN>-<story-name>/`, created by [`/rdd-register-story`](/docs/reference/skills/#rdd-register-story) or [`/rdd-specify`](/docs/reference/skills/#rdd-specify). What each document means is on [the Story lifecycle overview](/docs/story-lifecycle/#artifacts).

| File | Written by |
|---|---|
| `<NNN>-<story-name>.md`, the hub | Every stage command, for its own stage |
| `01-spec.md` | `/rdd-specify` |
| `02-plan.md` | `/rdd-plan` |
| `02b-sandbox-notes.md` | `/rdd-sandbox`, only when Sandbox is performed |
| `03-tasks.md` | `/rdd-tasks`; `/rdd-implement` checks off slices |
| `03-implementation-log.md` | `/rdd-implement`, when it needs a detailed execution record |
| `04-reconcile.md` | `/rdd-reconcile` |

`rdd validate` requires only the hub. The prototypes themselves live in the project's isolated Sandbox folder, not here.

A [Superstory](/docs/guides/parallel-work/#superstories) is a folder `stories/<NNN>-<name>/` whose only own file is its hub, with its parts at `stories/<NNN>-<name>/<NNN>-<story-name>/`.

## Fix workspaces {#fixes}

A fix workspace, `fixes/<problem-id>-<short-name>/`, holds the working documents of a Documented Fix, such as `fixes/Q-012-export-button/`. It reuses the problem's Issue or Release Blocker identifier. [`/rdd-fix`](/docs/reference/skills/#rdd-fix) creates it, and [`/rdd-reconcile-fix`](/docs/reference/skills/#rdd-reconcile-fix) removes it when the fix is reconciled, together with `fixes/` when it becomes empty. A workspace is temporary; it is not kept as history. See [Fix a bug](/docs/guides/fix-a-bug/#documented).

`rdd validate` checks only that `fixes/` is a folder.

## Story 000 {#story-000}

`stories/000-migration/` is the folder of Story 000, used to bring an existing project's accumulated knowledge into RDD; see [Migrate an existing project](/docs/getting-started/migration/). There is at most one Story 000 per project. It is never renumbered and always stays in the version where it was started.

While a migration session works, it holds the hidden folder `knowledge/ongoing/.000-migration.lock/`. A project prepared for migration can also hold an `rdd-preparation/` folder at its root, which holds the files moved out of the way before migration and a record of each move.

## Your own code {#your-code}

RDD prescribes no layout for your application. The Toolkit creates no `.gitignore`, commits nothing and adds nothing to your code.

- **Sandbox.** Prototypes go into one isolated folder that your project defines in its governing knowledge, for example in `AGENTS.md`. `/rdd-sandbox` asks you to approve one if none is defined.
- **Test records.** The testing methodology expects a few files of its own, such as `tests/status/TEST-STATUS.md` for the latest test results. Your project's test tooling produces them; the Toolkit does not create them. The methodology's reporting requirements apply once the project has an automated test, and a missing reporting mechanism blocks no stage: until there is one, results are recorded in the Story's or fix's own record. See [Test and verify](/docs/guides/testing/#status).

## Who writes what {#writers}

| Path | Created by | Changed afterwards by |
|---|---|---|
| `AGENTS.md`, `PRODUCT_METHODOLOGY.md` | `rdd init` | You; `PRODUCT_METHODOLOGY.md` also through `/rdd-reconcile-methodology` |
| `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md` | `rdd init` | A confirmed `rdd update` only |
| `CLAUDE.md`, `.claude/skills/` | `rdd init --agent claude-code` | A confirmed `rdd update`; you may add to `CLAUDE.md` |
| `.rdd/manifest.json` | `rdd init`, a confirmed `rdd adopt` | A confirmed `rdd update`; also `rdd init --agent` |
| `.rdd/update.lock`, `.rdd/studio.lock` | `rdd update --confirm`, `rdd studio` | Removed by the same command when it ends |
| `knowledge/fundamental/` | `rdd init`, without knowledge in it | `/rdd-reconcile`, `/rdd-reconcile-fix`, and documentation maintenance |
| `knowledge/ongoing/<version>/` | `/rdd-register-version`, `/rdd-release-version`; `rdd init` for `v1` in a new, empty project | Agent commands |
| Story folders | `/rdd-register-story`, `/rdd-specify` | The stage commands |
| Fix workspaces | `/rdd-fix` | `/rdd-fix`; removed by `/rdd-reconcile-fix` |
| Your code and tests | You | You, `/rdd-implement` and `/rdd-fix`; RDD Studio restores or deletes only the changed files you confirm to discard |
| Knowledge documents | Agent commands, you | Also RDD Studio, when you edit and save a document in it |

When a save in RDD Studio is interrupted by a crash, a temporary file named `.rdd-save-<16 hex>.tmp` can remain beside the document. Studio never removes it, and `rdd validate` does not report it.

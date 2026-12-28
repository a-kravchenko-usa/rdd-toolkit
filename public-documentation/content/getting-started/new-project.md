This guide turns an empty folder into an RDD project, connects Claude Code to it and describes the project for the agent. You need RDD Toolkit installed first; see [Installation](/docs/getting-started/installation/).

The example project is called `example`, a small website for an invented community garden. Paths such as `/Users/you/projects/example` are illustrative. The output shown is that of the current version of the Toolkit.

## Before you begin {#before}

- **RDD Toolkit is installed.** `rdd --version` prints its version. See [Installation](/docs/getting-started/installation/#check).
- **You have an empty folder for the project.** A folder that contains only hidden entries, such as one right after `git init`, counts as empty. In a folder that already holds files, such as a `README.md` or code, `rdd init` registers no first version, and a file that differs from one it would create refuses the whole run; see [`rdd init`](/docs/reference/cli/#init).
- **The folder is on a file system that supports hard links.** FAT and exFAT do not.
- **Claude Code is installed and logged in.** It is needed to start the agent in step 5, not to initialize the project. The Toolkit does not check your login.

## 1. Preview the initialization {#preview}

1. In a terminal, go to the project folder.
2. In the project folder, run:

   ```terminal
   rdd init --dry-run --agent claude-code
   ```

The preview writes nothing. It lists every file and folder that would be created, each marked `create`, and ends with a summary. Typical output in an empty folder, shortened:

```output
Project root: /Users/you/projects/example
Plan:
  create     .claude/ (claude-code)
  create     .claude/skills/ (claude-code)
  …
  create     knowledge/ongoing/v1/v1.md
Version v1 will be registered as In Development.
Dry run with integration claude-code: no changes were made (47 to create, 0 unchanged, 0 conflicts).
```

`(claude-code)` marks the files of the Claude Code integration. If the preview lists a `conflict`, the real run would be refused and nothing would be changed: move the named file out of the folder and preview again.

## 2. Initialize {#initialize}

In the project folder, run:

```terminal
rdd init --agent claude-code
```

Typical output, shortened:

```output
Project root: /Users/you/projects/example
Created:
  .claude/ (claude-code)
  .claude/skills/ (claude-code)
  …
  knowledge/ongoing/v1/v1.md
Version v1 is registered as In Development.
Initialized with methodology 3.1.1 and integration claude-code: 51 created, 0 unchanged.
```

```visual
id: VA-02
kind: screenshot
purpose: Show a successful initialization
shows: A terminal after rdd init --agent claude-code in an empty folder, with the end of the Created list, the registration of v1 and the summary line
caption: Initializing an empty folder with the Claude Code integration.
alt: Terminal output listing the created files and "Version v1 is registered as In Development."
```

The folder now holds the four methodology documents, the 16 agent commands for Claude Code, the project manifest and an empty knowledge area with a first version, `v1`. For example, at the top level:

```text
example/
├── AGENTS.md
├── CLAUDE.md
├── DEVELOPMENT_METHODOLOGY.md
├── PRODUCT_METHODOLOGY.md
├── TEST_METHODOLOGY.md
├── .claude/
├── .rdd/
└── knowledge/
    ├── fundamental/
    └── ongoing/
        └── v1/
```

What each file is, and who writes it, is listed on [Project structure](/docs/reference/project-structure/#tree). Because the folder was new and empty, `rdd init` also registered `v1` as `In Development`, so the first Story can start without registering a version.

## 3. Check the project {#check}

1. In the project folder, run:

   ```terminal
   rdd validate
   ```

   The summary should report `Errors: 0`, and the output should include `No errors found.` A result without errors checks the project's structure only; see [`rdd validate`](/docs/reference/cli/#validate).
2. In the project folder, run:

   ```terminal
   rdd agents
   ```

   The line for Claude Code should show `available`, followed by its version. If it shows `not found` or `not usable`, install Claude Code or fix its installation before step 5.

## 4. Describe your project {#describe}

A new `AGENTS.md`, the project's constitution, holds instructions instead of content in two sections. Until section 2 is written, the constitution tells agents not to infer product requirements or technology choices. You write both sections, or have the agent draft them for your approval: under the methodology, both are written with the Product Owner's approval.

1. Open `AGENTS.md` and, under `## 2. Project Identity`, describe the project's purpose, intended users, deliverables and scope.
2. Under `## 6. Global Project Invariants`, list the rules that must always hold in the project, such as an architecture, security or privacy constraint.
3. If you want to use the optional [Sandbox](/docs/story-lifecycle/sandbox/#root) stage, name a folder for prototypes, the project's isolated Sandbox root, for example as an invariant in the same section. Without one, the agent asks you to approve a Sandbox root before it creates a prototype.

For example, the two sections of the invented garden website might read:

```md
## 2. Project Identity

Example Garden is the public website of a community garden. It shows opening hours, events and how to become a member.

Intended users are visitors and members of the garden, and the volunteers who maintain the website.

Deliverables are `site/`, the website, and `prototypes/`, an isolated folder for prototypes that is not part of the website.

Do not infer product requirements or technology choices beyond what this section, approved Stories and Fundamental establish. Load approved domain knowledge from Fundamental.

## 6. Global Project Invariants

Record project-specific mandatory invariants here with Product Owner approval. Keep detailed contracts in Fundamental and procedural obligations in Product Methodology. Apply applicable security, privacy, accessibility, legal, data integrity and quality requirements; do not invent domain-specific policies. An unconfigured invariant is not permission to disregard mandatory requirements.

Project invariants:

1. **Static website.** The website is delivered as static files and needs no server at run time.
2. **No third-party requests.** The website loads nothing from another origin.
3. **Isolated Sandbox root.** `prototypes/` is the project's isolated Sandbox root.
```

`AGENTS.md` is a template: it is yours to edit, and `rdd validate` raises no finding for an edited template. `PRODUCT_METHODOLOGY.md` can stay empty; an empty Product Methodology adds no work. What else the governing documents contain is explained on [The governing documents](/docs/concepts/governing-documents/#fill-in).

## 5. Start the agent {#start-agent}

In the project folder, run:

```terminal
rdd agent claude-code
```

Claude Code starts in the project's root folder, with your terminal attached. It asks its own permission and trust questions; the Toolkit never answers them for you. You can also start Claude Code yourself in the project folder: the installed files are the same either way.

Claude Code finds the agent commands, such as `/rdd-specify`, as project skills. Whether Claude Code loads the project's instructions can depend on the folder and the environment; see [Agent integrations](/docs/reference/agent-integrations/#limitations).

## Put it under version control {#git}

`rdd init` never reads or changes `.git` or `.gitignore`, and creates no `.gitignore`. In the two folders it leaves empty, `knowledge/fundamental/` and `knowledge/ongoing/v1/stories/`, it creates an empty hidden file named `.gitkeep`, because Git does not keep empty folders. An empty `.gitkeep` is not content; the agent commands remove it when the first document arrives. Whether and when to put the project under version control, and to commit the initialized files, is your decision. Under the methodology, Git operations stay under your control: no agent command commits, pushes or deploys on its own.

## Next steps {#next}

You now have an initialized project with a first version, `v1`, and an agent running in it.

- [Your first Story](/docs/getting-started/first-story/): take one small feature from a specification to a reconciled result.
- [Work with an AI agent](/docs/guides/ai-agents/): sessions, requests and what stays with you.
- [The Story lifecycle](/docs/story-lifecycle/): the six stages and their gates.
- [CLI commands](/docs/reference/cli/): every `rdd` command and its options.

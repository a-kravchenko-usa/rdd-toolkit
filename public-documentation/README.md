# Writing Documentation pages

Every page under `/docs/` is one Markdown file in `content/` next to this file, plus one entry in [`documentation.json`](documentation.json). You never write a component or touch the layout.

This guide belongs to the public Documentation, a deliverable of RDD Toolkit kept in this workspace (`public-documentation/`), its one editable source. Fundamental Knowledge and implementation evidence are authoritative: the Documentation restates verified facts and is corrected where it disagrees with them, never the other way round. The root `docs/` guides remain documents governed by the Toolkit's distribution contract; a page that restates one declares it as a source.

## Add a page

1. Add an entry to the navigation in `documentation.json`, in the section and position where it belongs: a `slug`, a `title` and a one-sentence `description`, and add the page's file to `files`. The description must be unique.
2. Create the file at the matching path: `content/guides/code-review.md` for `/docs/guides/code-review/`. A section's own page is `index.md` in that section's folder.
3. Run `npm test -- --workspace public-documentation` from the repository root. If something is wrong, the Documentation validator fails and names the file.

The page appears in navigation, breadcrumbs, previous and next, and the Documentation home by itself. Until it is marked `written: true` it is shown as not written yet and kept out of search engines, and its file may contain only callouts. While any page is not written, a "Not written yet" legend explains the mark; it disappears by itself when every page is written.

## Complete a placeholder page

Write the content in its file and set `written: true` on its entry. Nothing else changes, including its URL. Mark a page written only when every subject of its outline is covered. A subject that cannot be documented accurately yet is stated as not available or not yet established, in words; it is never left out silently.

## Format

Standard Markdown, without frontmatter, HTML or MDX. Conventions on top of it:

| You want | Write |
|---|---|
| A section | `## Approval gates {#approval-gates}`. Every heading needs an identifier. The page title comes from the navigation data, so start at `##` |
| A callout | A blockquote whose first line is `> [!NOTE]`, `> [!TIP]`, `> [!WARNING]` or `> [!INFO]` |
| An example or a command | A fenced block whose language says what kind of example it is (see [Examples and commands](#examples-and-commands)) |
| A screenshot or diagram that does not exist yet | A `visual` block (see [Visual placeholders](#visual-placeholders)) |

- Internal links are root-absolute and end in a slash: `/docs/reference/cli/`, `/docs/reference/cli/#validate`. The build checks them, including the section.
- Images live in `media/`, are referenced as `/media/docs/name.svg` and need alternative text. An image in a paragraph of its own becomes a figure, and its title is the caption. SVG diagrams carry no colors of their own.
- Task lists (`- [ ]`) are not supported.

Tables and fenced blocks scroll in their own region, and each region gets an accessible name from its content: "Table: Exit codes", "Command: rdd validate", "Output: rdd validate", "JSON: Project manifest". You write nothing for it. A table is named by the nearest heading above it, so give a section a heading that says what its table holds.

## Examples and commands {#examples-and-commands}

A reader must always see where a command is entered and whether it must be changed before use. Every example is one of four kinds, and its block language says which:

| Kind | Where the reader enters it | Block language | Shown as |
|---|---|---|---|
| Shell command, run exactly as written | A terminal, in the project folder unless the text says otherwise | `terminal` | "Terminal", with a copy button |
| Shell command template, with values to replace | A terminal | `template` | "Template", with a copy button |
| AI agent command (`/rdd-*`) | The AI agent's prompt, for example a Claude Code session started with `rdd agent claude-code` | `agent` | "agent", with a copy button |
| Illustrative example: what a command prints, a file excerpt, an agent's response, a message to the agent | Not entered anywhere | `output` for what a command prints; `text`, `md`, `json` or `ts` for the rest | "Output" without a copy button, or the language |

````md
In the project folder, run:

```terminal
rdd validate
```

Replace `<plan-id>` with the plan identifier that `rdd update` printed:

```template
rdd update --confirm <plan-id>
```

In the agent, enter:

```agent
/rdd-specify Add a "last updated" line to the project page
```
````

- **Location before action.** The sentence before a block says where to enter it: "In the project folder, run:" or "In the agent, enter:".
- **Only `terminal` is executable as written.** Call a command executable, or ready to copy and run, only when it is a `terminal` block that runs exactly as written once the Toolkit is installed and the stated prerequisites hold.
- **Values to replace** are written `<name>`, lowercase with hyphens, the form the Toolkit's own help uses: `<plan-id>`, `<ids>`. A command containing one is a `template`, never a `terminal` block. The sentence before it says that the value must be replaced and how to obtain each one, the first time the value appears on the page. An `agent` command containing such a value follows the same rule.
- **Illustrative examples are introduced as such:** "For example:", "Typical output:". Agent responses vary between runs and are always illustrative.
- **No ellipsis** (`...` or `…`) in a block with a copy button. Shorten output only in an `output` block, and say that it is shortened.
- **No prompt mark.** Write commands without `$`; the block shows its own.
- **Agent commands in prose,** mentioned as names rather than as instructions, stay inline code: "`/rdd-plan` writes the plan."
- Examples use invented project, Story and feature names, and no real personal data, credentials or machine-specific paths.

The build refuses a `template` block without a `<name>` value, a `terminal` block with one, a `terminal` or `template` line that begins with `/rdd-`, and an `agent` block with a line that does not begin with `/`. A shell redirect such as `sort < file` is not taken for a value.

## Visual placeholders {#visual-placeholders}

Where a screenshot or diagram is wanted but not produced yet, put a `visual` block at the position where the image belongs:

````md
```visual
id: VA-10
kind: screenshot
purpose: First impression of Studio
shows: Ongoing root of a small example project by day, with a terminal cloud
caption: Studio at the root of the Ongoing city.
alt: Studio's window: a small planet with buildings for a version, its registries and its Stories.
```
````

| Key | Value |
|---|---|
| `id` | `VA-` and two or more digits, unique in the whole Documentation |
| `kind` | `screenshot` or `diagram` |
| `purpose` | Why the image is wanted |
| `shows` | The interface state or workflow it should show |
| `caption` | The proposed caption |
| `alt` | The proposed alternative text |

- **Readers never see it.** The block renders nothing: no element, no text and nothing in the accessibility tree. Write the page so that it is complete and understandable without the image; an image never carries information that the text lacks.
- **Its position is its placement.** It must be a block of its own at the top level of the page: not inside a list item or a callout, and not between two numbered steps.
- **The validator refuses** a missing, empty, unknown or repeated key, a malformed `id` or `kind`, and an `id` used twice.
- **The inventory is derived from the content.** This package's `assetInventory` lists every placeholder with its page, section and fields; the tests compare it with `test/fixtures/asset-inventory.json`, so a changed placeholder updates that fixture in the same change. Nobody keeps a second list.
- **When the asset exists,** replace the block with an ordinary image under the rules above: the file in `media/`, the `alt` as alternative text and the `caption` as the image's title.
- Installation and Bring an existing project carry no placeholder and no other fenced block while their availability restrictions apply.

## Availability {#availability}

Availability is stated with one closed vocabulary, defined for readers on [Platforms and limitations](/docs/reference/platforms/), which owns the current support status of every capability:

- **Available**
- **Available with limitations**
- **Experimental**
- **In development**
- **Not available**

- A page or section about a capability that is not *Available* states its term in words at its start.
- Other pages summarize a status in at most a sentence and link to Platforms and limitations.
- Use "currently" only together with one of these terms.
- A term or an availability restriction changes only on authoritative evidence and a Product Owner decision.

## Page types {#page-types}

Each page has one primary type, set in the Story that plans it:

| Type | The reader wants to | The page contains |
|---|---|---|
| Tutorial | Learn by doing, once | A complete path from a stated starting point to a visible result, with "Before you begin" first and every step in order |
| How-to | Do a task they already understand | "Before you begin" for prerequisites, numbered steps with one action each, the expected result, and at most five links to what is next |
| Explanation | Understand | Concepts, reasons and relations; no procedures |
| Reference | Look up an exact fact | One consistent structure for every entry of the same kind |

## Editorial rules {#editorial-rules}

**Mandatory.** Clear, neutral, technically precise US English. No marketing language, dramatic narration, promises about the future or unevidenced claims of benefit. Terms are used as the Glossary defines them.

**Defaults,** applied with judgment and never at the expense of accuracy, clarity, accessibility or usability:

- Avoid words that judge difficulty or inflate: "simply", "easy", "just", "seamless", "powerful".
- Prerequisites go under "Before you begin", not in a callout.
- At most one callout per section, never two in a row, and never the only place a required step or prerequisite is stated.
- Link each concept a page summarizes to the page that owns it. Reference pages link back to the explanation of their concept. Avoid linking the same destination repeatedly in running text.

A departure from a default is allowed where following it would make the content less accurate, clear, accessible or usable, for example a repeated link in a long reference page or a second callout for a separate safety warning. Note each departure and its reason in the content evidence. Exact product messages, command output, identifiers and quotations are reproduced exactly, even when they contain avoided words; they are never reworded and never count as departures.

## Links into pages not written yet {#pending-links}

A link to a page is valid as soon as the page's navigation entry exists. A link to a section is valid only once the target page has a heading with that identifier. While the target page is not written:

1. Link to the page, not to an invented section.
2. Record the link as pending in the content evidence: source page and section, link text, target page and the subject of the intended section.
3. When the target page is written, narrow the link to its section and record the resolution.

## Rules

- **URLs are permanent.** After release, a page or section URL is not renamed or reused without a Product Owner decision; the host has no redirects. Reword a heading freely, but keep its `{#identifier}`.
- **One owner per fact.** Explain a rule, command or status on one page and link to it from the others.
- **Nothing planned is described as available.** State what is experimental or not available yet, in words.
- **Nothing is invented.** Methodology requirements come from the governing documents, in their order of precedence. What the Toolkit's commands, integrations and Studio do comes from the Toolkit's Fundamental knowledge, checked against its committed implementation. The Toolkit's README, roadmap, plans and uncommitted code are not evidence that a capability exists. Where a requirement and observed behavior differ, state each as what it is.
- **Agent instructions are source material.** Rewrite the methodology's agent-facing texts for readers; quote exactly only formats, commands, messages and identifiers a reader must reproduce.

## Content evidence {#content-evidence}

Every page is written with its evidence, kept in the Story that writes or changes it, not on the site. For each page, record:

- each statement about methodology rules, commands, outputs or Toolkit behavior, with its source and section at a recorded Toolkit revision;
- each example, with its kind (executable command, template or illustrative) and its basis;
- output shown as printed by a command: quoted from the Toolkit's knowledge, or captured from a run in a temporary folder outside this repository and checked against that knowledge;
- deliberate omissions, source conflicts and how they were resolved, and editorial departures with their reasons;
- pending section links and their resolution;
- statements that must change on a Toolkit release, a resolved Release Blocker, a new integration or a change of platform support.

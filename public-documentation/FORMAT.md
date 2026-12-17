# Documentation format, version 1

The contract between the public Documentation and anything that reads it, such as the RDD Toolkit Landing website. It is versioned on its own; this document defines version 1 (`formatVersion: 1`, the contract `documentationFormat: 1` of a presentation release). The validator (`validate`) and the asset inventory (`assetInventory`) of `@rdd-toolkit/public-documentation` implement it. They were ported from Landing's committed modules at `e0f52e4`, so the rule semantics are Landing's.

**Compatibility.** Version 1 is closed. A change that makes an accepted input refused, or a refused input accepted, or that changes a derived value, is a new major version. Clarifying this document without such an effect is not.

## 1. Files

| Path | Content |
|---|---|
| `documentation.json` | The navigation data (section 3) |
| `content/<slug path>.md` | One Markdown file per page; a section's own page (its overview) is `content/<section path>/index.md` |
| `media/<name>` | Media referenced by the content |

## 2. Content syntax

- **CommonMark with GFM**, with the semantics of `remark-parse` 11.0.0 and `remark-gfm` 4.0.1 under `unified` 11.0.5. No HTML, no MDX and no frontmatter: the parser has neither extension, so a frontmatter block is ordinary Markdown, and raw HTML is refused (V-16).
- **Headings.** Content starts at `##`; the page title comes from the navigation data. Every heading ends with an authored identifier, `## Heading text {#identifier}`, where the identifier matches `[a-z0-9]+(-[a-z0-9]+)*`.
- **Links.** `http://`, `https://` and `mailto:` links are external. Every other link is root-absolute (`/…`, not `//…`). A link under `/docs` must name a Documentation URL, which ends in `/`, and its fragment, if any, an authored identifier on the target page; an empty path means the same page.
- **Images.** Referenced as `/media/docs/<name>`, which is the file `media/<name>`, with alternative text.
- **Callouts.** A blockquote whose first line is `[!NOTE]`, `[!TIP]`, `[!WARNING]` or `[!INFO]`.
- **Fenced blocks.** Every fenced block has a language. Five languages have a meaning of their own; any other is code or file contents:
  - `terminal`: a shell command, run exactly as written;
  - `template`: a shell command with values to replace, written `<name>` (`<[a-z][a-z0-9-]*>`);
  - `agent`: commands entered at an AI agent's prompt, each line beginning with `/`;
  - `output`: what a command prints;
  - `visual`: a placeholder for a screenshot or diagram not produced yet, as `key: value` lines with exactly the keys `id` (`VA-` and two or more digits, unique across the Documentation), `kind` (`screenshot` or `diagram`), `purpose`, `shows`, `caption` and `alt`. It renders nothing.
- **No task lists.**

## 3. Navigation data (`documentation.json`)

```text
{
  formatVersion: 1,
  methodologyVersion: string,
  navigation: {
    siteName: string,
    home: { title: string, description: string, readers: [{ who: string, what: string, href: string }] },
    groups: [section]
  },
  files: [{ path: "content/….md", page: "<slug path>" }]
}
section = { kind: "section", slug, title: string, description: string,
            overview?: { title: string, written: boolean, status?: string }, children: [page | section] }
page    = { kind: "page", slug, title: string, description: string, written: boolean, status?: string }
slug    = string matching [a-z0-9]+(-[a-z0-9]+)*
```

`files` names each content file and the page it holds, by the page's slug path; an overview is named by its section's slug path. A reader of the data places each listed file's text at its page.

### Schema checks

They run first. Content rules (section 5) run only on data that passes them. Each problem names `documentation.json`, or the offending input path for S-05.

| Rule | Refused |
|---|---|
| S-01 | A value of the wrong type (an object, array, string, boolean or number where another is required) |
| S-02 | A required field that is missing |
| S-03 | A `kind` other than `page` or `section`, or a navigation group that is not a section |
| S-04 | A slug that does not match `[a-z0-9]+(-[a-z0-9]+)*` |
| S-05 | A `files` path, or an input content path, that is not a Markdown file under `content/` (no `..` segment); an input media path not under `media/` |
| S-06 | A `formatVersion` other than 1 |

## 4. Derived values

Derived from the navigation data by `buildModel` (Landing's `model.ts`, ported verbatim):

- **URL:** `/docs/` followed by each slug of the path and `/`. The home page is `/docs/`.
- **Content file:** `content/<slug path>.md` for a page; `content/<section path>/index.md` for an overview.
- **Listing:** a section without an overview gets a produced listing page at its URL.
- **Document title:** `<title> · <section label> · <siteName>`; the home page's is `<home title> · <siteName>`.
- **Reading order:** the authored pages, depth first, an overview before its section's children.
- **Indexable:** a page that is written; a listing when anything in its section is written; the home page always.
- Trails and previous and next neighbors follow from the same walk. Rendering, URL permanence and search indexing are the consumer's.

## 5. Content rules

Every rule enforced at Landing Story 004's closure; numbers as in Landing's handover. All problems are reported in one run.

**Navigation and files**

| Rule | Refused |
|---|---|
| V-01 | Two entries with the same derived URL |
| V-02 | An empty navigation label |
| V-03 | An empty description |
| V-04 | A document title used by two pages |
| V-05 | A description used by two pages |
| V-06 | A home-page reader entry point whose link is not a Documentation URL |
| V-07 | A content file that no entry claims |
| V-08 | An authored page with no content file |

**Page content**

| Rule | Refused |
|---|---|
| V-09 | A page marked written with no content |
| V-10 | A page not marked written that contains anything other than callouts |
| V-11 | A level-1 (`#`) heading |
| V-12 | A heading that skips a level |
| V-13 | A heading without an authored identifier |
| V-14 | An identifier used twice on one page |
| V-15 | A callout marker other than `NOTE`, `TIP`, `WARNING`, `INFO` |
| V-16 | Raw HTML |
| V-17 | A fenced block without a language |
| V-18 | A task-list item |
| V-19 | An image, or an image reference, without alternative text |
| V-20 | An image that is not a file in `media/` (referenced as `/media/docs/<name>`, no `..` segment) |
| V-21 | A link or definition that is neither external nor root-absolute |
| V-22 | An internal link under `/docs` that resolves to no Documentation URL |
| V-23 | A link fragment that is not an authored identifier on the target page |

**Reserved block languages**

| Rule | Refused |
|---|---|
| V-24 | A `visual` block that is not a top-level block of its page |
| V-25 | A `visual` block between two ordered lists where the second continues the numbering |
| V-26 | A `visual` line that is not `key: value` (blank lines are allowed) |
| V-27 | A `visual` key other than the six |
| V-28 | A `visual` key given twice |
| V-29 | A `visual` key with an empty value |
| V-30 | A `visual` `id` not matching `VA-` followed by two or more digits |
| V-31 | A `visual` `kind` other than `screenshot` or `diagram` |
| V-32 | A missing `visual` key |
| V-33 | A `visual` `id` used twice across the whole Documentation |
| V-34 | A `terminal` or `template` line beginning with `/rdd-` |
| V-35 | A `terminal` line containing a value to replace |
| V-36 | A `template` block containing no value to replace |
| V-37 | A non-empty `agent` line that does not begin with `/` |

## 6. Interfaces

```text
validate({ documentation, files: { "content/…": text }, media: ["media/…"] }) → Problem[]
assetInventory(same input) → Placeholder[]
Problem     = { rule: "S-01"…"S-06" | "V-01"…"V-37", file: string, line?: number, message: string }
Placeholder = { id, kind, purpose, shows, caption, alt, url, file, line, section }
```

- `validate` returns `[]` for valid input. **Order is deterministic:** schema problems; then navigation and file problems; then each page in reading order, its problems by line, a problem without a line first. `file` is `documentation.json` for navigation problems and `content/…` for a page's.
- `assetInventory` lists every `visual` block in reading order and by position within its page: its six fields, the page URL, the content file relative to `content/`, the line of the opening fence, and its section (the nearest heading above it without its identifier, or the page title when there is none). It throws on data that fails the schema checks.
- Both functions are pure: no filesystem, network or process access, so a consumer supplies the files.

# 005-document-viewer-and-editor — Research notes (raw, 2026-12-08)

Discovery input for `01-spec.md`. Not authoritative; nothing here is a requirement until it appears in the specification. Queries contained no project data.

## 1. CodeMirror 6 and neighbouring libraries (npm registry, read-only, 2026-12-08)

| Package | Version | License | Unpacked size | Direct runtime dependencies |
|---|---|---|---|---|
| `@codemirror/state` | 6.7.6 | MIT | 440 KB | `@marijn/find-cluster-break` |
| `@codemirror/view` | 6.44.2 | MIT | 1.28 MB | `crelt`, `style-mod`, `w3c-keyname`, `@codemirror/state` |
| `@codemirror/commands` | 6.11.2 | MIT | 247 KB | `@lezer/common`, `@codemirror/view`, `@codemirror/state`, `@codemirror/language` |
| `@codemirror/language` | 6.13.1 | MIT | 291 KB | `@lezer/lr`, `@lezer/common`, `@lezer/highlight`, `style-mod`, `@codemirror/view`, `@codemirror/state`, `@codemirror/streamparser` |
| `@codemirror/lang-markdown` | 6.5.3 | MIT | 74 KB | `@lezer/common`, `@lezer/markdown`, `@codemirror/view`, `@codemirror/state`, `@codemirror/language`, `@codemirror/lang-html`, `@codemirror/autocomplete` |
| `@codemirror/language-data` | 6.5.2 | MIT | 72 KB | about 25 `@codemirror/lang-*` packages plus `@codemirror/legacy-modes` (a language catalogue; each language is loaded on demand) |
| `@codemirror/search` | 6.7.3 | MIT | 138 KB | `crelt`, `@codemirror/view`, `@codemirror/state` |
| `@lezer/markdown` | 1.8.3 | MIT | 468 KB | (parser) |
| `@lezer/highlight` | 1.2.5 | MIT | 100 KB | (highlighting tags) |
| `style-mod` | 4.1.5 | MIT | 23 KB | none |

Alternatives recorded for the evaluation (not decided here):

| Package | Version | License | Unpacked size | Note |
|---|---|---|---|---|
| `monaco-editor` | 0.58.0 | MIT | 80 MB | a full code editor with web workers; heavy and a "generic code editor" in kind |
| `highlight.js` | 11.12.0 | BSD-3-Clause | 5.5 MB | read-only highlighting only; BSD-3-Clause must be compatible with the MIT package (NFR-8) |
| `prismjs` | 1.30.0 | MIT | 2.1 MB | read-only highlighting only |
| `shiki` | 4.6.1 | MIT | 602 KB | read-only highlighting; grammar engines may need WebAssembly, which a strict content security policy must permit separately (to verify) |
| `markdown-it` | 15.0.3 | MIT | 2.1 MB | HTML-string renderer, 6 direct dependencies |
| `marked` | 18.4.1 | MIT | 674 KB | HTML-string renderer, no dependencies |
| `micromark` | 4.0.3 | MIT | 210 KB | CommonMark core, many small dependencies; GFM through extensions; used by the remark family (`remark-parse` 11.0.0, MIT) that yields a syntax tree rendered without HTML strings |
| `dompurify` | 3.5.1 | MPL-2.0 OR Apache-2.0 | 1.6 MB | sanitizer needed only if a renderer produces HTML strings that are inserted into the page |

Facts bearing on the evaluation:

- CodeMirror 6 is modular: a useful editor needs at least state, view, commands, language and the Markdown language support (and search for in-document find). The result is a bundle of roughly ten packages and their transitive dependencies, all MIT. Studio already bundles React and React DOM into the page (see Story 002), so the package gains more bundled code, not a runtime dependency list.
- **Content security policy.** Studio's page policy is `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self' ws://127.0.0.1:<port>; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` (`apps/studio/src/server/headers.ts`, Story 002 FR-021). CodeMirror's view injects its stylesheet through `style-mod`. The CodeMirror 6 release 6.17.0 added the `EditorView.cspNonce` facet, and `style-mod` 4.1.0 attaches a nonce to the `<style>` element it creates, so the library anticipates a nonce-based policy. A discussion-forum report describes the nonce not reaching `style-mod` in one setup. Whether the editor works under `style-src 'self'` with no nonce and no `'unsafe-inline'` (for example through constructed style sheets) is **not established by this research** and must be verified in Safari and Chrome during Plan. A weakening of the policy is a Product Owner decision (spec FR-041).
- **Keyboard accessibility.** CodeMirror does not handle the Tab key by default, a deliberate choice to pass the WCAG "no keyboard trap" criterion; pressing Escape then Tab moves focus out. Binding Tab to indentation (`indentWithTab`) would create the trap the default avoids. Source: CodeMirror's "Tab Handling" example and the discussion linked from it. Screen-reader behavior of the editor was not documented in the sources found and must be verified in Plan.
- **Line breaks.** CodeMirror treats `\r\n`, `\r` and `\n` as line breaks when reading text unless a line separator is configured, and writes lines back joined by one separator. A file with a lone `\r` or with mixed endings therefore cannot round-trip byte for byte through the editor's string without extra handling. This drives the spec rule that such files are read-only (FR-016).
- Large documents: CodeMirror renders only the visible lines. The browser's own find (Cmd-F) therefore does not see text outside the viewport in Source mode, which is why in-document find is a requirement of Source mode (FR-013). Preview, a normal DOM, is searchable by the browser.

## 2. The existing knowledge corpus (this repository, 2026-12-08)

Counted over `knowledge/` (124 Markdown documents, 3.4 MB; largest 135 KB, the Story 001 specification; 25 JSON, 20 text and 4 `.diff` files; no image files):

- GitHub-flavored tables appear in 115 of 124 documents; task-list items: 372; no images, footnotes, Mermaid or math; no CRLF line endings; no front matter (the lines matching `---` are rules and table rows).
- Raw HTML tags appear in 6 documents (`<br>` 7 times, `<summary>` twice, `<a>` twice), apparently inside code spans or table cells; the specification treats raw HTML as literal text (OQ-7).
- Links: 371 relative links to `.md` files, 12 to `.diff`, 1 to `.json`; about 30 carry a fragment (for example `04-reconcile.md#3-registries`, which matches the GitHub heading-slug rule applied to "3. Registries"). A few links leave `knowledge/` (for example `tests/status/TEST-STATUS-by-hand.md#story-004-real-agent-verification-plan-66`, `tests/README.md`, `DEVELOPMENT_METHODOLOGY.md#issue-status-and-known-behavior`, `AGENTS.md`), and several of them carry fragments into Markdown files outside `knowledge/`. A read-only preview of such a file that is only a syntax-highlighted source view could not honor the fragment, which is why the specification recommends a rendered, read-only Preview for linked Markdown (OQ-3).
- No link in `knowledge/` uses a line-number fragment (`#L10`), so line fragments are out of scope.

## 3. Repository facts used

- Core's filesystem port (technical/project-initialization.md): project-relative paths only; read operations `inspect` (`lstat`, no links followed), `listNames`, `readPrefix` (`O_NOFOLLOW`, bounded, regular files only) and `digest`; the Core boundary guard forbids `writeFile`, `truncate`, `chmod`, `symlink` and the like, and permits only exclusive creation, hard-link publish and, since Story 007, one `rename` inside `replace`. **Replacing the contents of an existing file is a new capability** that the guard does not allow today.
- `rdd update` (Story 007) already refuses to touch anything inside `knowledge/` or `.rdd/` and names version-control metadata segments for refusal (`VERSION_CONTROL_NAMES`), a precedent for a name-based protected list that does not detect or use Git.
- `rdd validate`: extra entries in Knowledge (files, hidden directories, further documents) are never findings; a file in `.rdd/` named `init-<16 hex>.tmp` is a `temporary-file-present` warning; any other name in `.rdd/` is not reported. Saving documents therefore leaves validation unchanged provided the save's temporary file does not use that exact name pattern (Plan).
- Story 002 (specified, planned, in Implement): the request gate (host, origin, credential), the owned-resources cleanup point, the live channel on which the page sends nothing, the page's CSP, the rule that no endpoint reads any project file (changed by this Story), and the rule that user settings must be kept project-locally, not in browser storage, because the address changes at every launch.
- Story 003 (specified, awaiting approval at the time of research): observes `knowledge/` only, names, types, sizes and modification indicators; no content; no link to a file's content in its provisional view (FR-030); a rename is a disappearance plus an appearance; the state is "not current" while observation cannot be trusted.
- The roadmap proposes `.rdd/local.json` for optional local settings and allows a narrowly scoped local-settings ignore entry when a `.gitignore` already exists; the constitution requires version control independence (AGENTS §6). The tension is recorded as OQ-6.

## 4. Attack and failure classes for a viewer and editor of project files

- **Path traversal and filter bypass in a local file-serving dev server.** Vite's `server.fs.deny` was bypassed with crafted URLs (CVE-2025-30208, `?raw??`; later Windows alternate-path and trailing-backslash variants, CVE-2025-62522). Lesson: a deny list evaluated on the request string is not containment; the check must apply to the resolved object, after decoding, on every route that reads files, and refusals must not depend on query suffixes. Sources: GitHub and OSV advisories for CVE-2025-30208 and CVE-2025-62522.
- **Symbolic-link escape and check-then-use races.** A path that is inside the root when checked may be swapped for a link before it is opened. Defense: refuse links at every component and verify the object actually opened.
- **Case and Unicode aliasing on macOS.** APFS is by default case-insensitive and normalization-insensitive, so `agents.md` and `AGENTS.md` can name one file and a path check on strings can be bypassed or can produce two identities for one document. Core already treats a case-only variant as unverifiable.
- **Active content in rendered Markdown.** Raw HTML, `javascript:` and `data:` link targets, event-handler attributes, remote images (a tracking and data-leak channel, and a violation of Studio's no-outbound-connection rule), and heading identifiers that clobber elements of the page (DOM clobbering).
- **Cross-site writes.** A write endpoint reachable by forged cross-site requests would let any web page tamper with Knowledge. Defense: the foundation's gate plus a required `Origin` and a non-simple content type on every mutating request.
- **Lost updates.** Autosave without a version check overwrites an agent's concurrent write with a stale buffer. Atomic replace prevents torn files but not lost updates; a content-version check immediately before the replace prevents the detectable ones; a small window between the check and the replace cannot be closed by a plain rename and is a stated residual.
- **Editors that normalize bytes.** Line-ending normalization, BOM stripping, final-newline insertion, trailing-whitespace trimming and Unicode normalization silently change files (Markdown hard breaks depend on trailing spaces).
- **Permission bypass by rename.** Replacing a file by renaming a temporary file over it needs only write permission on the directory, so a file whose owner-write bit is off could be replaced against its owner's intent unless that bit is honored.

# 005-markdown-preview-images — Specification

## 1. Overview

Studio's Markdown Preview shows the images that a document takes from the project: Markdown images and simple HTML `<img>` and `<picture>` tags. It hides HTML comments and bare layout wrapper lines. Everything else about Preview, and all of Source, stays as it is.

## 2. Problem Statement

Preview loads no image and shows all raw HTML as literal text ([current behavior](../../../../fundamental/product/studio.md#documents-story-v2005), from Story `v2/005`, FR-009). The project's own root `README.md` therefore shows none of its three images:

| Image | Written as | Preview today |
|---|---|---|
| Logo, light and dark (SVG) | `<picture>` with `<source>` and `<img>`, inside `<div align="center">` | Tags as text |
| Story lifecycle diagram (PNG) | Markdown image | "not loaded by Studio" marker |
| Studio screenshot (PNG) | `<img>` inside `<p align="center">` | Tags as text |

Its opening comment and its wrapper tags are also shown as text.

## 3. Goals

- A reader sees a document's project images in place.
- Nothing in a document can run, contact another address or read outside the project.
- An image that cannot be shown always says why.

## 4. Scope & Out of Scope

**In scope**

- Preview in every document window that offers it: editable Knowledge documents, read-only documents of released versions, linked files and the root `README.md`.
- Image files inside the project in PNG, JPEG, GIF, WebP and SVG.
- Markdown images (inline and reference form), and `<img>` and `<picture>` as defined in BR-002.
- Hiding HTML comments and bare `<div>` and `<p>` wrapper lines.
- Rewriting the screenshot caption in the root `README.md` (FR-014).

**Out of scope**

- Source, editing, saving and Working Tree Review.
- General HTML rendering. Raw HTML is never inserted into the page.
- `align="center"` and every other layout or style attribute.
- Remote images (`http`, `https`).
- Adding, editing, uploading or pasting images; opening or enlarging an image in its own view.
- Watching image files for changes (BR-007).

## 5. User Stories

- **US-1.** As a reader of a project's README or Knowledge, I see its diagrams and screenshots where the author placed them.
- **US-2.** As a reader using Studio's dark theme, I see the dark variant of a logo that has one.
- **US-3.** As an author, when an image does not appear I learn which file was meant and what is wrong with it.
- **US-4.** As a user who opens an unfamiliar project, I can preview its documents without anything in them running or contacting the network.

## 6. Functional Requirements

- **FR-001 Markdown images.** Preview shows a Markdown image whose destination is a supported image file in the project, wherever the image stands: in a paragraph, list, table, quotation, heading or link. An image inside a link leaves the link and its stated outcome working.
- **FR-002 HTML images.** Preview shows `<img>` and `<picture>` in the same way when they meet BR-002, both on lines of their own and within a line of text.
- **FR-003 Address resolution.** An image address is resolved exactly as Preview resolves a link: relative to the document's folder, or from the project root when it starts with `/`, with the same decoding. A fragment is ignored. An address with a query is unsupported.
- **FR-004 Formats.** PNG, JPEG, GIF, WebP and SVG are shown. The file's content decides its format, not its name.
- **FR-005 Alternative text.** The document's alternative text is the image's accessible description. Studio invents none when it is absent.
- **FR-006 Size.** A `width` or `height` given in whole pixels, and a `width` given as a percentage, are respected. Any other value is ignored. Without them the image has its natural size. An image is never wider than the space for text; when reduced, it keeps its proportions.
- **FR-007 Theme variants.** For `<picture>`, Studio uses the first `<source>` whose `media` is `(prefers-color-scheme: dark)` or `(prefers-color-scheme: light)` and equals the theme Studio is **showing**, not the operating system's preference. Otherwise it uses the `<img>`. When Studio's theme changes, the image follows without reopening the document. A `<source>` with another condition, or with more than one image in `srcset`, is passed over.
- **FR-008 Hidden markup.** Preview shows nothing for a complete HTML comment, nor for an opening or closing `<div>` or `<p>` tag that stands without text of its own, whatever its attributes. The Markdown between such lines is rendered as usual.
- **FR-009 Other HTML.** All other HTML is shown as literal text, as today.
- **FR-010 Images that cannot be shown.** In place of the image, Preview shows the alternative text (or says there is none), the address as the document writes it, and one reason in plain words:

  | Reason | When |
  |---|---|
  | Not found | No such file |
  | Outside the project | The address leaves the project |
  | Symbolic link | The file, or a folder on its path, is a link |
  | Protected | The path holds a protected name |
  | Too large | Over a limit of NFR-004 |
  | Unsupported format | The content is none of the five formats, or cannot be displayed |
  | Not a regular file, or unreadable | It is a folder or special file, or reading failed |
  | Remote image | An `http` or `https` address, which Studio does not load |
  | Unsupported address | Any other scheme, `data:` included, or an address with a query |
  | Not available now | Studio is busy, stopping or disconnected |

- **FR-011 Loading.** The document's text is readable before its images arrive. A pending image is distinguishable from one that failed. One failed image affects no other image and no text.
- **FR-012 Unsaved edits.** Preview shows the images named by the current text, including edits not yet saved.
- **FR-013 Shared Preview.** Any other user of the shared Preview component that supplies no images gets exactly today's result: the image marker, and all HTML, comments and wrappers as literal text.
- **FR-014 README caption.** The caption below the screenshot in the root `README.md` is written as Markdown emphasis between bare `<div align="center">` and `</div>` lines (PC-1). Its wording does not change, and Preview gains no HTML support for it.

## 7. Business Rules

- **BR-001 Preview only.** Showing images never changes a document, and Source always shows the exact text.
- **BR-002 What simple HTML means.** Once complete comments are set aside, a piece of raw HTML is interpreted only if **all** of it consists of `<img>`, `<picture>` with its `<source>` and `<img>`, and `<div>` or `<p>` wrapper tags. If anything else is present, that whole piece is literal text. For example, `<a href="…"><img …></a>` stays text.
- **BR-003 Attributes.** Only `src`, `alt`, `width` and `height` of `<img>`, and `media` and `srcset` of `<source>`, have effect. All others are ignored, event handlers, `style`, `class` and `id` included.
- **BR-004 Nothing is hidden silently.** An unfinished comment is shown as text, so it can never hide the rest of a document.
- **BR-005 Same access rules as documents.** An image is subject to the project boundary, exact-name, symbolic-link and protected-name rules that documents have. A protected path is refused by name alone, before any file access, so the answer does not reveal whether the file exists.
- **BR-006 Read on demand.** Studio reads an image only because a document shown in Preview names it, writes nothing to the project, and keeps no copy on disk.
- **BR-007 Freshness.** Opening a document again shows its images as they are on disk then. An image changed on disk while its document stays open may show its earlier content. Typing in a document does not reload images whose address is unchanged.
- **BR-008 GIF.** An animated GIF plays as the browser plays it.

## 8. Non-Functional Requirements

- **NFR-001 Access protection.** Image bytes have the same protection as document content: only a page that has proved Studio's capability receives them. A session cookie alone is never enough, and no address exists at which the cookie alone returns them.
- **NFR-002 No execution, no network.** Displaying an image, SVG included, runs no script, loads no further resource and contacts no address outside this Studio. An SVG is only ever shown as an image, never as a page or as part of the page's markup.
- **NFR-003 Content security policy.** Any change to it is the narrowest that shows the images, affects images only, and is stated in the plan with its exact before and after text. Script, style, connection and every other directive keep their present strength.
- **NFR-004 Limits.** An image file may be at most 10 MiB (D-1). The plan sets bounds on the number and total size of images per document and on concurrent reading, so that a document with many or very large images leaves documents, saving and terminals usable. Images beyond a bound are reported under FR-010.
- **NFR-005 Accessibility.** Reasons are given in words, never by color alone, and are readable in both themes. Hidden markup leaves nothing behind for assistive technology.
- **NFR-006 Project invariants.** Local-first, project isolation and version-control independence hold unchanged. The feature adds no setting.

**Data.** The Story reads image files of the user's project and stores nothing. The project defines no data classification that applies.

**Product Methodology.** [PM-1](../../../../../PRODUCT_METHODOLOGY.md#pm-1-public-documentation-currency) applies, because user-visible Studio behavior changes. PM-2 requires nothing here: this Story produces no presentation release.

- The impact check was run on 2026-12-21. It already reports drift on 40 pages from earlier work, so it cannot single out this Story; the pages below come from the statements themselves.
- **Statements that become wrong:** `studio/knowledge` (HTML and images in Preview). **To check:** `studio` (what Studio reads).
- **Declare `product/studio.md` as a source,** so Reconcile re-verifies them if that file changes: 18 pages, `studio/knowledge` and `studio` among them.
- The Documentation must present this as development-state behavior. A new or changed availability term needs the Product Owner's decision.

## 9. Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| **AC-001** | The root `README.md` in Preview shows the logo at 120 by 120, the lifecycle diagram, and the screenshot at up to 640 pixels wide. Its opening comment and its bare `<div>` and `<p>` lines are not visible. | FR-001, FR-002, FR-006, FR-008 |
| **AC-002** | One image in each of the five formats is shown, from a Markdown image and from `<img>`. A text file renamed to `.png` is refused as an unsupported format. | FR-001, FR-002, FR-004 |
| **AC-003** | Images are shown in an editable Knowledge document, a document of a released version, a linked Markdown file and the root README. | FR-001, BR-001 |
| **AC-004** | `../` and `/`-rooted addresses, and encoded spaces, resolve to the same file a link would. An address with a fragment is shown; one with a query is reported as unsupported. | FR-003, FR-010 |
| **AC-005** | An image inside a link is shown, and the link works and states its outcome. | FR-001 |
| **AC-006** | The alternative text is exposed as the image's description. When absent, no text is invented. | FR-005 |
| **AC-007** | An image wider than the window's text is reduced in proportion without sideways scrolling. Pixel and percentage widths are respected, and an invalid width is ignored. | FR-006 |
| **AC-008** | With Studio dark and the operating system light, the README shows the dark logo; in the opposite case, the light one. Changing Studio's theme changes the logo in the open document. | FR-007 |
| **AC-009** | Raw HTML outside BR-002, `<a><img></a>`, `<script>` and an unfinished comment included, is shown as literal text in full. | FR-009, BR-002, BR-004 |
| **AC-010** | Every reason in FR-010 is shown for a matching case, with the alternative text and the address, while the document's other images and text are shown normally. | FR-010, FR-011, NFR-005 |
| **AC-011** | A protected path gives the same answer whether or not the file exists, and no file access is made for it. | BR-005 |
| **AC-012** | A client holding only the session cookie obtains no image bytes by any request or message. | NFR-001 |
| **AC-013** | An SVG holding a script, an event handler and references to external resources is shown as an image. Nothing runs and no request leaves Studio. | NFR-002 |
| **AC-014** | Attributes outside BR-003 on an accepted tag, `onerror` and `style` included, have no effect and do not reach the page. | BR-003, NFR-002 |
| **AC-015** | Only the image part of the content security policy differs from today's, exactly as the approved plan states. | NFR-003 |
| **AC-016** | An image of exactly the size limit is shown and one byte more is refused as too large. With a document over the plan's other bounds, the rest is reported, and saving and terminals stay usable. | NFR-004, FR-010 |
| **AC-017** | Text is readable while an image is still loading, and the pending state differs from a failure. | FR-011 |
| **AC-018** | Adding an image address in Source and returning to Preview, before saving, shows that image. Unchanged addresses are not read again while typing. | FR-012, BR-007 |
| **AC-019** | The shared Preview without supplied images gives the same output as before this Story for Markdown images, HTML images, comments and wrappers. | FR-013 |
| **AC-020** | After images are viewed, no project file has changed and Studio has left no copy on disk. Source shows the same text as before. | BR-001, BR-006 |
| **AC-021** | An image replaced on disk is shown in its new form when its document is opened again. | BR-007 |
| **AC-022** | The affected public Documentation describes the new behavior and its validator passes. | PM-1 |
| **AC-023** | In Preview, the README's caption is shown as emphasized text with no tags visible, and its wording is unchanged. | FR-014 |

BR-008 and NFR-006 set no separate test: the first leaves the browser's behavior alone, and the second restates standing invariants.

## 10. Edge Cases

- A line such as `<p align="center"><em>…</em></p>` holds text and `<em>`, so it stays literal text. The README's caption has this form today and is rewritten (FR-014, D-2).
- The variant chosen for the theme is missing: its reason is shown. Studio does not substitute the other variant.
- `<picture>` without an `<img>`, or `<img>` without `src`: literal text.
- The same image named several times in a document is shown each time.
- Comments and image tags inside code blocks or inline code are code and are shown as written.
- A letter-case difference between address and file name is "Not found", as for links.
- A file replaced while it is being read is reported as unreadable, never shown in part.
- A file whose structure shows that it is incomplete or damaged is reported as an unsupported format, not as a broken-image symbol (PC-2). For PNG the structure includes the checksum that each chunk carries. Studio does not decode picture data, so it does not claim to detect every corruption: a file that passes these checks is shown as the browser draws it.

## 11. Dependencies

- **Changes approved behavior.** This request supersedes, for project images only, "no image is loaded" in Story `v2/005` FR-009, Story `v2.1/003` FR-013 and NFR-001, and the matching statements in Fundamental ([product/studio.md](../../../../fundamental/product/studio.md)). Those Stories stay unchanged as history; Reconcile updates Fundamental.
- **Story [002](../002-shared-presentation-package-and-appearance-export/002-shared-presentation-package-and-appearance-export.md)** (same version, not closed) defines the shared Preview, whose contract says "Images are never loaded" (FR-040). FR-013 keeps that true for consumers that supply no images. The plan states the effect on the contract's text and version.
- **The channel.** Document content travels only on the capability-authenticated channel, with no HTTP route ([technical/studio.md](../../../../fundamental/technical/studio.md)). NFR-001 must hold whichever way the plan delivers images.
- **Known Issues consulted:** `Q-032` (Preview text size) and `Q-007` (real-browser verification) touch Preview but neither changes this scope. No registered Issue covers images in Preview.
- **Uncommitted work.** `README.md` and `docs/assets/`, the example for AC-001, are not committed yet.

## 12. Product Owner Decisions

No question is open. The Product Owner approved this specification on 2026-12-21 with both proposed decisions, preserving "the existing scope, security boundaries, and shared Preview compatibility".

- **D-1 (OQ-1) Largest image file: 10 MiB**, the limit Studio already has for an image dropped on a terminal. Documents keep their 2 MiB limit.
- **D-2 (OQ-2) The README's caption is rewritten** with the proposed Markdown approach, "without expanding HTML rendering support" (FR-014).

**Corrections approved with the plan** (Product Owner, 2026-12-21; reasons in the [plan, section 9](./02-plan.md#9-approved-corrections-to-the-specification)):

- **PC-1 (FR-014).** The caption's wrapper is `<div align="center">`, not `<p align="center">`, so that the caption stays centered where the README is rendered as HTML.
- **PC-2 (section 10).** Damaged image data is detected by structural checks, without image decoders and without claiming to detect every possible corruption.

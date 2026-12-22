# 005-markdown-preview-images — Technical Plan

Input: [01-spec.md](./01-spec.md), approved on 2026-12-21, with the two corrections approved with this plan (section 9). The Product Owner approved this plan on 2026-12-21.

## 1. Approach

1. The page asks for one image at a time over the authenticated channel that already carries documents. There is still no HTTP route for content.
2. The server applies the document rules (path, protected names, links, exact names), checks from the bytes that the file has the complete structure of a supported format, and sends it as one binary frame.
3. The shared Preview turns the bytes into a `blob:` address of its own, draws the `<img>`, and revokes the address once the image has loaded.
4. The Markdown renderer learns the small HTML subset only when asked to. Without that option its output is identical to today's.

**Why not the alternatives**

| Alternative | Rejected because |
|---|---|
| An HTTP route for images | The session cookie would be enough to read it, which NFR-001 forbids; a secret in the address would put a credential into the page's markup |
| `data:` addresses | The policy would have to admit `data:`, which document text can write itself. A `blob:` address can be made only by the page's own script |
| Drawing on a canvas, with no policy change | Cannot draw SVG from bytes in every engine, and stops GIF animation (BR-008) |
| An HTML parser or sanitizer dependency | The subset is six tags and six attributes; a dependency would add far more than it saves |

## 2. Evidence gathered for this plan

A throwaway probe ran on 2026-12-21 in Playwright's Chromium 153 and WebKit 26.6, under Studio's policy with only `blob:` added to `img-src`. It is not a recorded test; the tests of section 7 replace it.

| Question | Result in both engines, unless stated |
|---|---|
| Is a policy change needed? | Yes. Without `blob:` the image is blocked (`img-src blob`) |
| SVG with script, `onload`, `@import`, external image and `foreignObject` | Shown; nothing ran; no request left |
| The same SVG opened as a page from its `blob:` address | Nothing ran and nothing was requested; the policy is inherited. Revoking the address removes even this case |
| Image after its address is revoked | Still drawn, also after being hidden and shown again |
| **Damaged image** (truncated PNG and JPEG; PNG with invalid data) | **The browser reports it as loaded, and `decode()` succeeds.** `createImageBitmap` detects it in Chromium only. Damage must be detected from the bytes (section 3.2) |
| SVG that is malformed or lacks its namespace | The browser reports an error |
| PNG of 20,000 by 20,000 pixels | Reported as loaded at once, so pixel size must be bounded too |
| SVG with a `<style>` element | Drawn correctly. WebKit also reports a `style-src-elem inline` violation for every SVG image, with or without `<style>` |
| `width="200" height="50"` with `height: auto` | The height is ignored unless the ratio is set on the element; with it, reduction keeps the proportions |
| `<p align="center">`, then a Markdown paragraph, then `</p>` | HTML closes the first `<p>` at once, so **the paragraph is not centered** (section 9, PC-1). `<div>` is not closed and centers it |

## 3. Server (`apps/studio/src/server`)

### 3.1 Protocol

| Direction | Message |
|---|---|
| Page to server | Text `doc-image {id, path}`: validated exactly like `doc-open` |
| Server to page | Binary frame kind **5**: header `{id, format, size}`, then the exact bytes |
| Server to page | Text `doc-image-refused {id, reason}`: a document refusal reason, or `unsupported-format` |

- `shared/documents.ts` gains the frame kind, `ImageFormat`, `ImageRefusal`, `ImageHeader` and the limits the page also needs. `RefusalReason` itself does not change, so document wording is unaffected.
- A connection that has not proved the capability is refused and closed, as for every document message.

### 3.2 Reading and checking

- `DocumentService.image(path)` follows the order of `open`: stopping, path form, protected name, then Core's `readExact` with a 10 MiB limit. Core is unchanged.
- A new pure module `documents/images.ts` decides the format from the bytes and returns it, or `unsupported-format` or `too-large`:

| Format | Accepted when |
|---|---|
| PNG | Signature, every chunk's length and checksum, `IHDR` first, `IDAT` present, `IEND` reached |
| JPEG | Segments are well formed up to the image data, a frame header gives the size, and an end marker is present |
| GIF | Header and blocks are well formed up to the trailer |
| WebP | The RIFF size fits the file and an image chunk is complete |
| SVG | Valid UTF-8 whose first element, after an optional byte-order mark, XML declaration, comments and document type, is `svg` |

- These are structural checks. Picture data is never decoded, so they do not detect every corruption (PC-2).
- Bytes after the end of an image are allowed. Raster images over 64 million pixels are `too-large`; an SVG has no pixel limit.
- The signature test moves from `attachments/format.ts` to `shared/image-format.ts`, which both use. Attachment behavior does not change. The launcher's PNG check stays separate: its rules (square, not animated, nothing trailing) are different.

### 3.3 Bounds

| Bound | Value | Where |
|---|---|---|
| Image file | 10 MiB (D-1) | Server |
| Pixels of a raster image | 64 million | Server |
| Image reads in the instance | 2 running, 16 waiting, then `busy`; separate from the document gate, so images never delay a document or a save | Server |
| Images per connection | One at a time, the next only after the previous frame has been handed to the system; at most 2 outstanding, beyond which the connection is closed | Server |
| Images per document window | 100 different files and 64 MiB together, in document order | Page |

- Image requests do not use the document request rate (64, then 32 per second). A document with 100 small images would exceed it, and exceeding it closes the channel. One-at-a-time delivery is their limit instead.
- `channel.ts` gains a binary send that reports when the frame has been handed over, so a slow page cannot make the server buffer several images.

### 3.4 Content security policy

One directive changes, in `headers.ts`:

```text
before: img-src 'self'
after:  img-src 'self' blob:
```

Every other directive and header stays byte for byte.

## 4. Shared Preview (`packages/presentation/src/preview`)

### 4.1 Render model

- `renderModel(text, { images: true })` enables the subset. `renderModel(text)` returns exactly today's model (FR-013).
- An image stays `t: "image"` and gains optional fields: `width`, `height`, and the light and dark `sources` of a `<picture>`. No new kind of block or inline is added, so consumers that handle every kind keep working.
- A new module `html-images.ts` reads a piece of raw HTML with a linear scanner and answers "images", "nothing to show" or "literal". It produces no HTML. Attributes outside BR-003 are dropped there and never reach the model.

**How the specification is read where Markdown leaves a choice**

| Case | Behavior |
|---|---|
| A "piece" of block HTML | One Markdown HTML block |
| A "piece" within a line of text | Neighboring tags with only spaces between them. So `<a href="…"><img …></a>` is one piece and stays text |
| `<div>` or `<p>` within a line of text | Hidden only when its piece also holds an image; otherwise text |
| A piece that stays text | Shown in full, including any comment inside it (AC-009) |
| Paragraph with nothing left to show | Not drawn (NFR-005) |
| Width or height of `0` | Ignored, so that an image is never hidden silently (BR-004) |
| `srcset` with one address and a descriptor such as `2x` | One image: the address is used |
| Character references in attributes | Numeric ones and `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&apos;`; others stay as written |

### 4.2 Component

- `Preview` gains an optional `imageView(image)`, which answers `pending`, `ready` with a `Blob`, or `refused` with a reason in words. Without it an image is the present marker, even if the model was made with the option.
- A new `PreviewImage.tsx` holds the package's only `<img>`. Its address is always a `blob:` address made there from the `Blob`. **No text of a document can become an image address**, for any consumer.
- The image stays hidden until loaded, with the marker in its place. Load or error revokes the address; an error shows the unsupported-format reason.
- Pending and refused images use the existing marker form, `[image: <alt> — <address> — <state or reason>]`, so their look is already approved.
- An absent alternative text gives `alt=""`.

### 4.3 Style

Preview's approved stylesheet, `preview.css`, does not change. `base.css`, which already styles the marker, gains one rule, approved with this plan:

```css
:where(.preview) .preview-image { max-width: 100%; height: auto; }
```

A requested height or ratio is set on the element through the style object, which the policy allows.

### 4.4 Contract

- `components` stays at major 1: one optional argument, one optional property, optional fields and new type names are compatible additions.
- `CONTRACTS.md` replaces "Images are never loaded" with: images are never loaded unless the consumer supplies them, only from supplied bytes, and a consumer that supplies them needs `img-src blob:` in its own policy. The new type names join its list.
- Story [002](../002-shared-presentation-package-and-appearance-export/002-shared-presentation-package-and-appearance-export.md) FR-040 stays true for consumers that supply nothing. Its records are not edited here. No presentation release is produced.

## 5. Studio's page (`apps/studio/src/page`)

| Module | Change |
|---|---|
| `documents/render.ts` (new) | The one place that calls `renderModel`, always with images, so that Preview, heading anchors and link checks use the same model |
| `documents/images.ts` (new, pure) | The images of one open document: which are named, which variant fits the theme, what is known of each, the per-document bounds and the reason words |
| `documents/protocol.ts`, `connection.ts` | Encode the request; validate and route the frame and the refusal |
| `documents/gate.ts`, `windows.ts` | A separate lane for images, one in flight for the whole page, outside the four document places |
| `documents/controller.ts` | Sends the requests (it remains the only sender) and answers `imageView` |
| `DocumentWorkspace.tsx`, `App.tsx` | Report the images of the current text when Preview is shown, and pass on whether Studio is dark |

**Behavior**

- Addresses go through the existing `resolveLink`. `http` and `https` give "Remote image"; every other scheme and `//host` give "Unsupported address"; nothing is sent for them.
- Images are requested when Preview shows a text, when that text changes, and when Studio's theme changes. Only the variant in use is requested.
- What has arrived is kept while its document stays open and names it. Going to Source and back reads nothing again, except that refused images are asked for again.
- Opening the document again starts empty, so it shows the files as they are then.
- A closed channel, a stopping Studio or a lost capability gives "Not available now" for images that have not arrived. They are requested again on reconnection. Images already shown stay.

## 6. Cross-cutting requirements

- **Affected data:** image files of the user's project, read only. Classification: none defined. Nothing is stored on disk.
- **Project isolation and filesystem truth:** met by reusing the document rules and Core's reader. **Local-first:** no address outside Studio is contacted. **Version-control independence, Shared Core, Sandbox isolation:** unaffected.
- **Presentation deliverables:** the package still has no server, file or network access; it works only on supplied bytes.
- **Not applicable:** Show-Runners (none configured), database, CLI, agent integrations, PM-2.
- **Root `README.md`:** only the caption changes (FR-014). The file and `docs/assets/` hold the Product Owner's uncommitted work, which is preserved.
- **Guards that change, and only this far:**
  - The package guard that forbids `<img` admits it in `PreviewImage.tsx` alone; object URLs are admitted there alone.
  - The Studio page guards stay as they are. A new one allows `renderModel` only in `documents/render.ts`.
  - The two tests that pin the policy text take the text of section 3.4.
- **PM-1.** The impact check was rerun on 2026-12-21 and now reports no drift.
  - **Become wrong, corrected in Implement:** `studio/knowledge` ("Nothing in a document runs or is fetched … marked as not loaded by Studio") and `studio` (its "Studio does not" list says "show images in documents").
  - **Will drift:** `reference/troubleshooting`, which declares `headers.ts`, and the 18 pages that declare `product/studio.md` once Reconcile updates it.
  - The Documentation validator runs with the slice that changes the pages. **Reconcile**, after its Fundamental updates, reruns the impact check, checks every affected page against its current sources, corrects it where needed, and refreshes its source digests with `verify-page`, page by page and citing the record of that check. `verify-page` refuses while a declared source has uncommitted changes, so this step needs a commit that the Product Owner authorizes.
- **Fundamental, for Reconcile:** `product/studio.md`, `technical/studio.md`, `technical/visual-world.md` and `testing/test-infrastructure.md`.

## 7. Verification

**Surface:** a user-facing feature, so typecheck, lint, unit, component and integration tests, and 5 browser scenarios within the budget of 3 to 6. All tests are ordinary; none needs a package build or a temporary Git repository.

### 7.1 Below the browser

| ID | Layer and place | Covers |
|---|---|---|
| **UT-1** | `packages/presentation`: HTML subset, accepted and refused, every row of section 4.1, a very long hostile input in linear time | FR-002, FR-007 to FR-009; BR-002 to BR-004; AC-009, AC-014 |
| **UT-2** | `packages/presentation`: without the option or without `imageView`, model and markup equal recorded output of the present code | FR-013; AC-019 |
| **UT-3** | `packages/presentation`: component states, alternative text, sizes, image inside a link, no document text in an image address | FR-001, FR-005, FR-006, FR-010, FR-011; AC-005, AC-006, AC-010, AC-017 |
| **UT-4** | `apps/studio`: `images.ts` on whole and truncated files of each format, and a PNG chunk that does not match its checksum; text named `.png`; the pixel bound | FR-004; AC-002, AC-010, AC-016 |
| **UT-5** | `apps/studio`: page image store: addresses, variants, bounds, no second request, retry, reopening, disconnection | FR-003, FR-007, FR-012; BR-006, BR-007; AC-004, AC-008, AC-016, AC-018, AC-021 |
| **UT-6** | `apps/studio`: the request lane: one image at a time, documents and saves never wait for it | NFR-004; AC-016 |
| **IT-1** | `apps/studio`: real server: every refusal, exact size limit and one byte more, links, letter case, a file replaced during the read; a protected path makes no file access | FR-010; BR-005; AC-010, AC-011, AC-016 |
| **IT-2** | `apps/studio`: with only the session cookie, the message closes the connection and every HTTP address returns no image bytes | NFR-001; AC-012 |
| **IT-3** | `apps/studio`: a slow reader gets one image at a time; the third outstanding request closes the connection; 100 small images do not | NFR-004; AC-016 |
| **GT-1** | Guards: exact policy text, one `<img>` module, one `renderModel` caller, one sender, contract list | NFR-002, NFR-003; AC-015 |
| **DOC-1** | Documentation validator and corrected pages | PM-1; AC-022 |

### 7.2 Browser scenarios

New file `tests/browser/test/preview-images.test.ts`: the real Studio on a synthetic project, in Chromium and WebKit.

### SC-001: The README shows its images [Happy Path]
- **Target Surface:** Studio page, Preview of a read-only linked file
- **Precondition:** The project holds a copy of the root `README.md` and `docs/assets/`. Studio is open and connected.
- **Steps:**
  1. Open the README from the world.
  2. Wait until no image is pending.
- **Expected Result (Pass/Fail Oracle):** The logo is 120 by 120, the lifecycle diagram is shown no wider than the text, and the screenshot is at most 640 wide with its natural proportions. No comment, `<div>`, `<p>` or `<picture>` text is visible. The caption is emphasized with unchanged wording. The document has no sideways scrolling.

### SC-002: Variants and sizes follow Studio [Edge Case]
- **Target Surface:** Studio page, Preview
- **Precondition:** The operating system preference is light. A Knowledge document holds a `<picture>` with a dark source, and images with a pixel width, a percentage width, both dimensions, an invalid width and a natural size wider than the window.
- **Steps:**
  1. Open the document with Studio in dark.
  2. Switch Studio to light without closing the document.
  3. Repeat with the operating system dark.
- **Expected Result (Pass/Fail Oracle):** The picture's pixels are the dark variant in step 1 and the light one in step 2, and in step 3 they again follow Studio. Each size matches FR-006, and reduced images keep their proportions.

### SC-003: An author adds and replaces an image [Happy Path]
- **Target Surface:** Studio page, Source and Preview of an editable Knowledge document
- **Precondition:** The document shows one image. A second image file exists and is not named. A copy of the document stands in a released version.
- **Steps:**
  1. In Source, add the second image's address and return to Preview before the save.
  2. Replace the first image on disk with a different one.
  3. Close and open the document.
  4. Open the released copy.
- **Expected Result (Pass/Fail Oracle):** After step 1 both images are shown and only the second was requested. After step 3 the first image shows its new pixels. The released copy shows its images and stays read-only. Source shows the exact text, and no project file changed except by the document's own save and the test's replacement.

### SC-004: A hostile document stays harmless [Guard]
- **Target Surface:** Studio page, Preview
- **Precondition:** A second local server records every request. A document holds an SVG with a script, an event handler and references to that server; an `<img>` with `onerror` and `style`; remote and `data:` images; `<script>`; `<a><img></a>`; one file for every other refusal; and an unfinished comment at the end.
- **Steps:**
  1. Open the document.
  2. Wait until no image is pending.
- **Expected Result (Pass/Fail Oracle):** The SVG is drawn. No script ran, the second server received nothing, and the page contacted only Studio. Each refused image shows its reason, alternative text and address. The other HTML is visible as text in full. No attribute outside BR-003 is in the page. The only policy report allowed is WebKit's `style-src-elem inline` for the SVG.

### SC-005: Many large images and a lost connection [Offline / Cross-Cutting]
- **Target Surface:** Studio page, Preview, Source and a terminal
- **Precondition:** A read-only document names more than 100 images, with several near 10 MiB. An editable document and a terminal are open.
- **Steps:**
  1. Open the image document.
  2. While its images load, save an edit in the other document and type in the terminal.
  3. Open another document with images and cut the connection before they have arrived.
  4. Restore the connection.
- **Expected Result (Pass/Fail Oracle):** The text is readable before the images arrive. The save is confirmed and the terminal echoes while images are still pending. Images beyond a bound say "Too large". After the cut, missing images say "Not available now" and shown ones stay; after reconnection the missing ones appear.

### 7.3 Coverage

| Criteria | Verified by |
|---|---|
| AC-001, AC-023 | SC-001 |
| AC-002 | UT-4, SC-004 (all five formats are shown in SC-002 to SC-004) |
| AC-003 | SC-001, SC-003, UT-5 (linked file) |
| AC-004 | UT-5, IT-1 |
| AC-005, AC-006 | UT-3 |
| AC-007 | UT-3, SC-001, SC-002 |
| AC-008 | UT-5, SC-002 |
| AC-009, AC-014 | UT-1, SC-004 |
| AC-010 | UT-3, IT-1, SC-004, SC-005 |
| AC-011, AC-012 | IT-1, IT-2 |
| AC-013 | SC-004 |
| AC-015 | GT-1 |
| AC-016 | UT-4 to UT-6, IT-1, IT-3, SC-005 |
| AC-017 | UT-3, SC-005 |
| AC-018, AC-021 | UT-5, SC-003 |
| AC-019 | UT-2 |
| AC-020 | SC-003, and the existing guard that only named modules write files |
| AC-022 | DOC-1 |

### 7.4 When it runs

- **Slice checks:** typecheck and lint of the affected workspaces and dependents, then only the files above that the slice changes, plus the existing Preview, document protocol, attachment format and policy tests when their code changes. No whole suite.
- **Full Tests** (`npm test -- --ordinary`) runs once after the last slice. Commit, push and release checks are separate.
- **Existing evidence:** in `TEST-STATUS.md`, every current test of the affected Preview, document, attachment format, policy and size suites last passed. Its two `failed` rows for `server.test.ts` (2026-12-08) carry earlier names of tests that were since renamed. This evidence becomes stale when the code changes.
- **Not covered automatically:** Safari and Chrome themselves. The scenarios use Playwright's builds of both engines, and the Documentation must not claim more.

## 8. Delivery boundaries and risks

Suggested order for `/rdd-tasks`, each usable on its own:

1. **Markdown images end to end:** reading, protocol, policy, component, reasons.
2. **HTML images, hidden markup, sizes, theme variants and the README caption.**
3. **Bounds, interruption and the hostile document.**
4. **Contract text and public Documentation.**

| Risk | Mitigation |
|---|---|
| R-1. An image of any format that passes the structural checks but holds damaged picture data is shown as the browser draws it | Accepted by the Product Owner (PC-2, section 9). No text claims more |
| R-2. A 10 MiB frame delays terminal output on the same connection | One image at a time; SC-005 measures it. If it is noticeable, the frame is split, which changes no contract |
| R-3. Many large images use much browser memory | File, pixel, count and total bounds. SC-005 checks usability; the values are estimates that Implement may lower, and raising them needs approval |
| R-4. WebKit reports a policy violation for every SVG image | Harmless and unavoidable without weakening `style-src`. It appears only in the browser's console, and SC-004 allows exactly that report |
| R-5. A heading that holds an HTML image or a comment gets a new anchor, because its tags no longer count as text | Affects Studio only and is closer to GitHub. Links and Preview use the same model |

**Sandbox: skipped by the Product Owner on 2026-12-21.** The browser questions are answered in section 2, waiting and refused images keep the approved marker, and the only new style is the rule in section 4.3. The result can be seen in Studio itself after the first slice.

## 9. Approved corrections to the specification

The Product Owner approved both on 2026-12-21. They are applied in [01-spec.md](./01-spec.md).

- **PC-1 (FR-014): the caption stands between `<div align="center">` and `</div>` lines instead of `<p align="center">` and `</p>`.** Browsers close a `<p>` as soon as another paragraph starts, so the earlier form should leave the caption at the left on GitHub, where it is centered today. Studio hides both wrappers alike. The parsing was checked in both engines, not on GitHub itself.
- **PC-2 (section 10, last edge case): damaged data is what the structural checks of section 3.2 detect.** No image decoder is introduced.
  - **All four raster formats:** a file cut short so that a required part or its end is missing is refused.
  - **PNG, in addition:** a chunk whose content does not match its stored checksum is refused. The checks do not decompress the picture, so a PNG with matching checksums and invalid picture data passes them.
  - **What passes the checks** is shown as the browser draws it. Neither Studio nor its Documentation claims to detect every corruption.

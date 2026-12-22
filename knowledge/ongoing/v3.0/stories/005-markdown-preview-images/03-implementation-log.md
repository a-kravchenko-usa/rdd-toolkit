# 005-markdown-preview-images — Implementation log

Execution record of [03-tasks.md](./03-tasks.md). Test runs are also in [`tests/status/TEST-STATUS.md`](../../../../../tests/status/TEST-STATUS.md). The tested revision is `cbdd26cbeb35` with uncommitted changes (nothing has been committed).

## Slice 1. Markdown images in Preview, end to end (complete, 2026-12-21)

**Built.** Server: `doc-image` request, structural checks of the five formats, bounds, frame kind 5, `img-src 'self' blob:`. Shared Preview: optional `imageView`, `PreviewImage.tsx`, one `base.css` rule, `CONTRACTS.md`. Page: `documents/render.ts`, `documents/images.ts`, the image lane, protocol and controller. Sniffing of raster formats moved to `shared/image-format.ts`.

**Compatibility baseline (1.1).** `packages/presentation/test/fixtures/preview-compat/recorded.json` was recorded from the unchanged package before any package change. It is not to be regenerated.

**Verification** (all passed):

| Check | Result |
|---|---|
| `npm run typecheck`, `npm run lint` | passed |
| `packages/presentation`: `test/preview test/guards test/contract-document test/entries` | 136 of 136 |
| `apps/studio`: the slice's filter (UT-4, UT-5, UT-6, IT-1 to IT-3, GT-1 among them) | 411 of 411 |
| `tests/browser`: `preview-images bc-09 preview-table-width`, Chromium and WebKit | 6 of 6; with the added check below, `preview-images` 4 of 4 |

**Earlier failed runs.** Each was fixed and passed on the next run; no test was weakened to pass.

- Server tests: 2 failures. The `boundary` guard rejected a `.exec(` call in the new SVG check (code changed). The new third-request test sent all three requests before any was read (test corrected: it now sends the third after the first has been answered to).
- Page tests: 2 failures, both wrong expectations in the new test. FR-003 resolves an image address as a link is resolved, so `/docs/a.png` starts at the project root and `#part` names the document itself.

**Added beyond the mapping.** One check in `preview-images.test.ts`: a link to a section below several tall images still shows that section after they arrive. The behavior is not in the plan's scenarios, and images could have broken it. It passed without a code change: Chromium 153 and WebKit 26.6 keep the place by scroll anchoring. A browser without scroll anchoring could shift the place; this was not tested.

**Show-Runners:** none configured.

## Slice 2. HTML images, hidden markup, sizes and theme variants (complete, 2026-12-21)

**Built.** Shared Preview: `html-images.ts`, the option `renderModel(text, { images: true })`, requested sizes, `CONTRACTS.md` (rule and the type `RenderOptions`). Page: the model is made with the option, the image store chooses a `<picture>`'s variant by the theme Studio shows and keeps what arrived of the other, and images are asked for again when the theme changes.

**README caption (FR-014).** The wording was not changed by this implementation. The parallel open-source preparation session applied the agreed form (bare `<div align="center">` around the emphasized line) with its own batch; SC-001 verifies it. The same batch removed the README's opening placeholder comment, so AC-001's "opening comment is not visible" is verified by UT-1 and not by the README.

**Verification** (all passed):

| Check | Result |
|---|---|
| `npm run typecheck`, `npm run lint` | passed |
| `packages/presentation`: `test/preview test/guards test/contract-document test/entries` (UT-1, UT-2, UT-3) | 190 of 190 |
| `apps/studio`: the slice's filter (UT-5 with variants) | 268 of 268 |
| `tests/browser`: `preview-images` (SC-001, SC-002, SC-003), Chromium and WebKit | 8 of 8 |

**Earlier failed runs.** All were mistakes in new tests; each passed on the next run.

- UT-1: 12 failures. Lines with two or more tags are paragraphs in CommonMark, so "stays literal" is now asserted as "the model is the same as without the option". One input with a lone `>` line was a blockquote, not a tag.
- SC-002: the repeat with a dark system preference reused a launch address, which opens one page only. Each preference now has its own Studio.

**Show-Runners:** none configured.

## Slice 3. Bounds, interruption and the hostile document (complete, 2026-12-21)

**Built.** Page: the bounds of one window (100 different files, 64 MiB, in document order; a variant that is not in use gives way first), and interruption: what had not arrived when the channel is lost says "Not available now", what was shown stays, and the missing images are asked for again on reconnection. Tests: UT-5 bounds and lost connection; SC-004 and SC-005 in `tests/browser/test/preview-images.test.ts`. No bound was changed.

**Verification before the stop** (revision `cbdd26cbeb35` with uncommitted changes):

| Check | Result |
|---|---|
| `npm run typecheck`, `npm run lint` | passed |
| `apps/studio`: `documents-images page/documents-controller test/boundary` (UT-5, UT-6, IT-3) | 181 of 181 |
| `tests/browser`: `preview-images`: SC-001 to SC-004, the section link, SC-005 bounds and measurement | 12 of 12, both engines |
| `tests/browser`: SC-005, save and terminal while pending, then a cut connection | **failed**, both engines, two attempts |

**The failing check.** `keeps saving and the terminal usable while images are pending, and recovers what a cut connection took`.

- Attempt 1 (`dirty:a5b036e5e78a`, the whole file): `expected +0 to be 2` at line 638.
- Attempt 2 (`dirty:d8d0e22ff443`, this test only): the same assertion, at line 652 after lines were added: the count of "Too large" after reconnection. The added lines observed a different assertion, whether shown images stay, which passed (no image element changed). The line of attempt 1 was not matched to the source before the rerun.
- Passed before the failing line in attempt 2: the text readable with 98 images pending; save and terminal echo meanwhile; 100 drawn and 6 "Too large" in the first document; after the cut, 6 "Not available now" and 2 shown unchanged; after reconnection, 6 drawn.
- Root-cause hypothesis (from code, not verified by a run): a test fault. The size of an image is known only when it arrives, and the page asks for images one at a time (`gate.ts`), so when the sixth is drawn the seventh and eighth can still read "Loading". The test reads the "Too large" count once instead of waiting for it.
- Proposed correction, **not applied**: line 652 becomes `await expect.poll(() => count(second, "Too large"), WAIT).toBe(2);`. It still requires exactly 2.
- Stopped for the Product Owner's direction.

**Authorized third attempt** (2026-12-21). The Product Owner: "authorizes one additional correction and verification attempt for SC-005", to make the assertion wait for the two "Too large" markers "without weakening the acceptance criteria". The proposed line was applied; it still requires exactly 2.

| Check | Result (`cbdd26cbeb35`, `dirty:0e1d41bb7b49`) |
|---|---|
| `tests/browser`: `preview-images -t SC-005`, both engines | 4 of 4: the hypothesis is confirmed, the fault was in the test |
| `apps/studio`: the 12 test files that import the controller, the window holder, the images store or the gate (slice 1 and 2 coverage of the changed code) | 233 of 233 |
| `npm run typecheck`, `npm run lint` | passed |

SC-001 to SC-004 and the section link passed in attempt 1 above; neither the product code nor those tests changed after it.

**Measurement of R-2 and R-3** (SC-005, first test, attempt 1; one run per engine):

| Engine | Terminal echo, idle | Terminal echo while images load | 100 images (57 MiB) drawn in |
|---|---|---|---|
| Chromium | 84 ms | 192 ms (100 to 97 pending) | 834 ms |
| WebKit | 14 ms | 32 ms (100 to 42 pending) | 535 ms |

R-2: the delay is small in these runs, so the frame is not split. R-3: the page stayed usable with the bounds as planned; browser memory itself was not measured.

## Slice 4. Public Documentation (PM-1) (complete, 2026-12-21)

**Changed.** `studio/knowledge`: the statement that HTML is shown as text and images are not loaded is replaced; new sections "Images in Preview" (`#images`) and "Links in Preview" (`#links`), no existing identifier removed or renamed. `studio`: image files added to what Studio reads; "show images in documents" became "load images from the web into documents". `reference/troubleshooting` was checked and needs no change: it describes no policy text and no image in documents. No availability term changed. The engine claim is limited to test builds of Chromium and WebKit.

**Verification.**

| Check | Result |
|---|---|
| `public-documentation`: `real-content test/validate` (DOC-1) | 83 of 83. First run: 82 of 83, the recorded asset inventory held the old line numbers of VA-11, VA-15 and VA-16, which the added lines moved; the three numbers in `test/fixtures/asset-inventory.json` were updated, nothing else |
| `npm run build`; `tools/presentation` `impact` | build passed; impact exit 1 as expected, 10 pages |

**Left for Reconcile (PM-1).** Impact lists `studio`, `studio/knowledge` and `studio/terminals` (`DocumentWorkspace.tsx`), `reference/troubleshooting` (`headers.ts`), and pages drifted by the parallel session's change of `product/distribution.md`. No `verify-page` was run.

**Show-Runners:** none configured.

## Release priority and pause (2026-12-21)

**Product Owner decision.** The first public release takes priority over this Story: "The Product Owner explicitly waives the automatic Full Tests run for this Story", with "a strict additional verification budget of 10 minutes in total", aimed at showing that existing Markdown Preview is unaffected; otherwise recommend excluding the Story from the first release. Then, during that work, the Product Owner asked for a pause that can be resumed.

**Full Tests.** Stopped while still in its first workspace (`apps/cli`): interrupted, not passed, no evidence from it. Waived.

**Distribution inventory.** Two entries added and verified (inventory, inventory-delta, assembly, publication: 95 of 96; the one failure was the parallel session's `package.json` field list). The parallel session has since rolled back its own additions: the total is now 278; those four files have not been rerun since, and `tools/distribution/dist` needs a rebuild first.

**Paused. Budget used: about 3 of 10 minutes.**

- Done: old (committed) against new rendering of the repository's 613 Markdown files. The render model without the images option is identical for all of them. The drawn page was compared for 140 files: 137 identical, 3 differ only because HTML comments are now hidden (FR-008, intended): `.github/pull_request_template.md`, `docs/preparing-an-existing-project.md`, `tools/distribution/contract/PLATFORMS.md`.
- Not yet done: the drawn page for the other files, which the comparison script could not render because it passed no `linkView` to `Preview` (a fault of the script, not of the product).
- Next, in order: (1) add `linkView` to `packages/presentation/node_modules/.cache/compat-005/compare.mjs` and run it again; (2) the browser tests that use the existing Preview (`bc-09`, `preview-table-width`, `source-interface`, `sc-*`, `sizes`), which last passed before slice 2 at the latest or have not run in this Story; (3) the whole `packages/presentation` suite, then `apps/studio` if time remains; (4) remove `compat-005` and give the Product Owner the recommendation.

## Release compatibility check, after the pause (2026-12-21)

Within the Product Owner's 10 minutes; all at `cbdd26cbeb35`, `dirty:9f2b0743cbed`. No assertion was weakened.

| Check | Result |
|---|---|
| Old (committed) against new drawn page, all 613 Markdown files, with the images option | 607 identical; 6 differ. Every removed word was inside an HTML comment or a tag; additions are image markers where `<img>` stands outside code |
| Render model without the images option | identical for all 613 |
| Browser: `bc-09`, `preview-table-width`, `source-interface` | 11 of 11 |
| `packages/presentation`, whole suite | 1034 of 1034 |
| `apps/studio`, whole suite | 2131 passed, 32 skipped |
| `tools/distribution`: inventory, inventory-delta, assembly, publication, after the parallel session's rollback | 96 of 96 |

The whole browser suite was started last and stopped unfinished; it gives no evidence. SC-001 to SC-005 passed earlier (above), with no product change since. Not covered: the other workspaces' suites (no source of theirs changed by this Story), the rest of the browser suite, Safari and Chrome themselves, Linux.

**Full Tests:** waived by the Product Owner (quoted above), who thereby dispositions what Full Tests would have covered.

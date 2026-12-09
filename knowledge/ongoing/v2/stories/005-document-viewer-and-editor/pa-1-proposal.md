# 005-document-viewer-and-editor — Gate PA-1: the contract and statement changes proposed for approval

**Status: presented to the Product Owner; nothing below is applied.** Slices 1 to 10 are implemented and verified at their parent-slice gates ([03-implementation-log.md](./03-implementation-log.md)); per the Product Owner's direction **no file under `tools/distribution/contract/`, no distribution source and no statement text has been changed, slice 11 is not started and no further verification has been run** since the stop. The distribution suite (`tools/distribution`) is red by design until this is applied (its assembly reports `undeclared-module` for the new first-party modules, and the page's new bundled packages are not declared). Everything below is **derived content** for review, not a new product decision; the lists were derived from the built page and the lockfile on 2026-12-09 (a read-only analysis; the slice 11 build regenerates them and any difference is reported before it is applied).

**Product Owner decisions recorded with this presentation (2026-12-09):** the settings file's **two-space JSON** formatting is accepted (plan §2.2); the **per-connection raise of the message limit through the pinned `ws`'s private receiver field**, with its fail-closed behavior and regression test, is accepted, and its dependence on the private API is to be documented (§6); the proposal must include the exact `checkPageOrigins` refinement (§5) and the required `Q-013` correction (§7).

## 1. The inventory change

**Thirteen first-party modules** (all runtime modules, each with code; no type declarations ship), produced by slices 2 to 10. The existing entries of `lib/core/dist/index.js` and the other modules whose bytes changed need no inventory change (the inventory lists paths and roles, not digests, except for `governedBy` vendored files).

| Package path | Role |
|---|---|
| `lib/core/dist/documents/access.js` | Core's document access: the anchored section, exact reads, conditional replacement and conditional creation (the second and last place in Core that touches project files; guarded) |
| `lib/studio/dist/server/documents/connection.js` | what one authenticated connection may do with documents (rate, in-flight bound, the messages) |
| `…/index.js` | `createDocuments`, the instance's owned `documents` resource and its test seams |
| `…/limits.js` | every bound as a named constant |
| `…/paths.js` | wire-path validation and the kind of a document |
| `…/protected.js` | the one declaration of the closed list of protected names |
| `…/protocol.js` | message and frame validation |
| `…/service.js` | open, check, link check, save, recreate, per-path queue, content gate |
| `…/settings.js` | the settings file (`.rdd/local.json`, the theme) |
| `…/text.js` | strict UTF-8, line-ending and byte-order-mark analysis |
| `lib/studio/dist/shared/documents.js` | the vocabulary shared by server and page |
| `lib/studio/dist/shared/languages.js` | the closed language table |
| `lib/studio/dist/shared/theme.js` | the three theme words |

Expected after applying: **185 entries** (172 + 13); the runtime-closure count is recomputed by the tool. The page's own files (`assets/studio.js`, `assets/studio.css`, `index.html`) already have entries; their bytes change (the page is now about 1.28 MB, was about 0.6 MB). **No vendored file is added** (the new libraries are bundled into the page, not carried as files); no native module, no install script, no declared dependency, no `os`/`cpu` restriction. The CLI package gains no module.

## 2. Bundled into the page (descriptor entries)

The page build, with a collecting plugin, reports **70 npm packages** inside `lib/studio/dist/page/assets/studio.js`: the seven already declared (`react`, `react-dom`, `scheduler`, `@xterm/xterm`, `@xterm/addon-fit`, `@xterm/addon-unicode11`, `@xterm/addon-web-links`) and **63 new, all MIT** (each ships its own LICENSE file, so no `licenseSource` workaround is needed, unlike the two xterm packages of Story v2/004). The lockfile holds 80 packages added by this Story; the other 17 (for example `@codemirror/lint`, `mdast-util-to-markdown`, type-only packages) are not reached by the page and are not bundled.

**CodeMirror 6 and its small companions** (18): 

| Package | Version |
|---|---|
| @codemirror/autocomplete | 6.20.4 |
| @codemirror/commands | 6.11.2 |
| @codemirror/lang-css | 6.3.1 |
| @codemirror/lang-html | 6.4.12 |
| @codemirror/lang-javascript | 6.2.5 |
| @codemirror/lang-json | 6.0.2 |
| @codemirror/lang-markdown | 6.5.3 |
| @codemirror/lang-yaml | 6.1.3 |
| @codemirror/language | 6.13.1 |
| @codemirror/legacy-modes | 6.5.5 |
| @codemirror/search | 6.7.3 |
| @codemirror/state | 6.7.6 |
| @codemirror/streamparser | 6.0.0 |
| @codemirror/view | 6.44.2 |
| @marijn/find-cluster-break | 1.0.4 |
| crelt | 1.0.7 |
| style-mod | 4.1.5 |
| w3c-keyname | 2.2.8 |

**Lezer parsers** (9): 

| Package | Version |
|---|---|
| @lezer/common | 1.5.7 |
| @lezer/css | 1.3.9 |
| @lezer/highlight | 1.2.5 |
| @lezer/html | 1.3.13 |
| @lezer/javascript | 1.5.7 |
| @lezer/json | 1.0.3 |
| @lezer/lr | 1.4.13 |
| @lezer/markdown | 1.8.3 |
| @lezer/yaml | 1.0.4 |

**micromark, mdast and unist** (36):

| Package | Version |
|---|---|
| ccount | 2.0.1 |
| character-entities | 2.0.2 |
| decode-named-character-reference | 1.3.0 |
| devlop | 1.1.0 |
| mdast-util-find-and-replace | 3.0.5 |
| mdast-util-from-markdown | 2.1.0 |
| mdast-util-gfm-autolink-literal | 2.1.2 |
| mdast-util-gfm-strikethrough | 2.0.1 |
| mdast-util-gfm-table | 2.0.1 |
| mdast-util-gfm-task-list-item | 2.0.1 |
| mdast-util-to-string | 4.0.0 |
| micromark | 4.0.3 |
| micromark-core-commonmark | 2.0.4 |
| micromark-extension-gfm-autolink-literal | 2.1.0 |
| micromark-extension-gfm-strikethrough | 2.1.0 |
| micromark-extension-gfm-table | 2.1.2 |
| micromark-extension-gfm-task-list-item | 2.1.0 |
| micromark-factory-destination | 2.0.1 |
| micromark-factory-label | 2.0.1 |
| micromark-factory-space | 2.1.0 |
| micromark-factory-title | 2.0.1 |
| micromark-factory-whitespace | 2.0.1 |
| micromark-util-character | 2.1.1 |
| micromark-util-chunked | 2.0.1 |
| micromark-util-classify-character | 2.0.1 |
| micromark-util-combine-extensions | 2.0.1 |
| micromark-util-decode-numeric-character-reference | 2.0.2 |
| micromark-util-decode-string | 2.0.1 |
| micromark-util-edit-map | 1.0.0 |
| micromark-util-html-tag-name | 2.0.1 |
| micromark-util-normalize-identifier | 2.0.1 |
| micromark-util-resolve-all | 2.0.1 |
| micromark-util-subtokenize | 2.1.0 |
| unist-util-is | 6.0.1 |
| unist-util-stringify-position | 4.0.0 |
| unist-util-visit-parents | 6.1.0 |

Each becomes one `bundled` entry `{ name, version, license: "MIT", into: "lib/studio/dist/page/assets/studio.js" }`. `decode-named-character-reference` is bundled in its **non-DOM** form (a table lookup in `character-entities`; the DOM form decodes through `innerHTML` and is excluded by the build, asserted).

## 3. Policy tokens

`policy.json` → `vendored-third-party-code.allow` gains exactly these 63 `name@version` tokens (appended after the current eleven), nothing else in any policy changes: `@codemirror/autocomplete@6.20.4`, `@codemirror/commands@6.11.2`, `@codemirror/lang-css@6.3.1`, `@codemirror/lang-html@6.4.12`, `@codemirror/lang-javascript@6.2.5`, `@codemirror/lang-json@6.0.2`, `@codemirror/lang-markdown@6.5.3`, `@codemirror/lang-yaml@6.1.3`, `@codemirror/language@6.13.1`, `@codemirror/legacy-modes@6.5.5`, `@codemirror/search@6.7.3`, `@codemirror/state@6.7.6`, `@codemirror/streamparser@6.0.0`, `@codemirror/view@6.44.2`, `@lezer/common@1.5.7`, `@lezer/css@1.3.9`, `@lezer/highlight@1.2.5`, `@lezer/html@1.3.13`, `@lezer/javascript@1.5.7`, `@lezer/json@1.0.3`, `@lezer/lr@1.4.13`, `@lezer/markdown@1.8.3`, `@lezer/yaml@1.0.4`, `@marijn/find-cluster-break@1.0.4`, `ccount@2.0.1`, `character-entities@2.0.2`, `crelt@1.0.7`, `decode-named-character-reference@1.3.0`, `devlop@1.1.0`, `mdast-util-find-and-replace@3.0.5`, `mdast-util-from-markdown@2.1.0`, `mdast-util-gfm-autolink-literal@2.1.2`, `mdast-util-gfm-strikethrough@2.0.1`, `mdast-util-gfm-table@2.0.1`, `mdast-util-gfm-task-list-item@2.0.1`, `mdast-util-to-string@4.0.0`, `micromark@4.0.3`, `micromark-core-commonmark@2.0.4`, `micromark-extension-gfm-autolink-literal@2.1.0`, `micromark-extension-gfm-strikethrough@2.1.0`, `micromark-extension-gfm-table@2.1.2`, `micromark-extension-gfm-task-list-item@2.1.0`, `micromark-factory-destination@2.0.1`, `micromark-factory-label@2.0.1`, `micromark-factory-space@2.1.0`, `micromark-factory-title@2.0.1`, `micromark-factory-whitespace@2.0.1`, `micromark-util-character@2.1.1`, `micromark-util-chunked@2.0.1`, `micromark-util-classify-character@2.0.1`, `micromark-util-combine-extensions@2.0.1`, `micromark-util-decode-numeric-character-reference@2.0.2`, `micromark-util-decode-string@2.0.1`, `micromark-util-edit-map@1.0.0`, `micromark-util-html-tag-name@2.0.1`, `micromark-util-normalize-identifier@2.0.1`, `micromark-util-resolve-all@2.0.1`, `micromark-util-subtokenize@2.1.0`, `style-mod@4.1.5`, `unist-util-is@6.0.1`, `unist-util-stringify-position@4.0.0`, `unist-util-visit-parents@6.1.0`, `w3c-keyname@2.2.8`.

## 4. Third-party notices

`THIRD-PARTY-NOTICES.md` gains the table rows for the 63 components ("bundled into `lib/studio/dist/page/assets/studio.js`") and the license text of each group below, reproduced verbatim from each package's own `LICENSE` (all are the plain MIT text; they differ only in the copyright line):

| Copyright line | Components |
|---|---|
| Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others | 13 `@codemirror/*` packages (autocomplete, commands, lang-css, lang-html, lang-javascript, lang-json, lang-markdown, language, legacy-modes, search, state, streamparser, view) |
| Copyright (C) 2024 by Marijn Haverbeke and others | `@codemirror/lang-yaml`, `@lezer/yaml`, `@marijn/find-cluster-break` |
| Copyright (C) 2018 by Marijn Haverbeke and others | `@lezer/common`, `css`, `highlight`, `html`, `javascript`, `lr`, `style-mod` |
| Copyright (C) 2020 by Marijn Haverbeke (and others) | `@lezer/json` (with Arun Srinivasan), `@lezer/markdown`, `crelt` |
| Copyright (C) 2016 by Marijn Haverbeke and others | `w3c-keyname` |
| Copyright (c) Titus Wormer <tituswormer@gmail.com> | 27 `mdast-util-*`, `micromark-*` and `decode-named-character-reference` packages |
| Copyright (c) 2015 / 2016 / 2020 / 2023 Titus Wormer | `ccount`, `character-entities`, `mdast-util-to-string`, `unist-util-is`; `unist-util-stringify-position`; the three `micromark-extension-gfm-*`; `devlop` |

The notices' introduction is reworded to name what is bundled in the page (React, React DOM, scheduler, four xterm.js packages, CodeMirror 6, the Lezer parsers and the micromark family) as it did in Story v2/004 (F-5); no new vendored file is mentioned. The exact text is generated from each package's LICENSE at slice 11 and shown in the applied diff; the notices check (every declared component's `node_modules/<name>/LICENSE` is present and reproduced) is the gate.

## 5. The `checkPageOrigins` refinement (exact)

**Why.** The real page, now that it bundles the Markdown and editor libraries, contains two strings that the current check flags and that name no origin: (a) the CSS grammar's keyword table `"@import":204` (the word as a token name; `@import` followed by `:`), and (b) the bare scheme prefixes `"http://"` and `"https://"` that `micromark-extension-gfm-autolink-literal`'s companion prepends to a `www.` autolink (`'http://' + token`). Neither can load anything. The check's purpose, that **the page names no address it could contact**, is unchanged: the content security policy (`connect-src 'self' ws://127.0.0.1:<port>`, `img-src 'self'`, `default-src 'none'`) remains the enforcement, and this scan remains the reviewable second layer.

**What changes, and what does not.** Absolute URLs (any host after `http(s)://`), protocol-relative URLs, `url(http…)` and `importScripts(` are flagged exactly as today. The word `@import` is no longer flagged by itself; an **import statement** is (any `@import` followed, after optional whitespace, by a quote or `url(`, whatever the target, so relative imports are refused too: stricter than before for non-http targets, equal for all real uses). A scheme prefix is accepted **only when it is exactly `http://` or `https://` with nothing after it that could be a host** (the scan's own match stops at a quote, space, parenthesis, angle bracket or backslash, so a prefix match is a prefix with a delimiter after it).

```ts
/** URL-shaped strings in the page bundle that are not addresses the page contacts: XML namespace identifiers, and the text React builds for an error message. */
export const PAGE_URL_IDENTIFIERS: readonly RegExp[] = [/^http:\/\/www\.w3\.org\//, /^https:\/\/react\.dev\/errors\//];

/** A scheme prefix with no host: `http://` or `https://` and nothing after it (the autolink extension prepends one to a `www.` address; it names no origin). */
const SCHEME_PREFIX = /^https?:\/\/$/;

/** An import STATEMENT: `@import` followed, after optional whitespace, by a quoted string or `url(`. The bare word (a token name in a CSS grammar's keyword table, `"@import":204`) is not one. */
const IMPORT_STATEMENT = /@import\s*(?:url\s*\(|["'`])/;

export function checkPageOrigins(relative: string, text: string): Finding[] {
  const findings: Finding[] = [];
  for (const match of text.matchAll(/https?:\/\/[^\s"'`)<>\\]*/g)) {
    if (SCHEME_PREFIX.test(match[0])) continue;
    if (!PAGE_URL_IDENTIFIERS.some((pattern) => pattern.test(match[0]))) findings.push({ code: "page-origin", path: relative, message: `the page names an origin: ${match[0].slice(0, 80)}` });
  }
  if (/["'`(]\/\/[a-z0-9.-]+\.[a-z]/i.test(text)) findings.push({ code: "page-origin", path: relative, message: "the page contains a protocol-relative URL" });
  // A CALL of importScripts loads a script by address; xterm.js only reads `importScripts` to detect a worker, which names no origin (Story v2/004, F-2).
  if (IMPORT_STATEMENT.test(text) || /url\(\s*["']?https?:|\bimportScripts\s*\(/.test(text)) findings.push({ code: "page-origin", path: relative, message: "the page imports a resource by URL" });
  return findings;
}
```

**Tests that accompany it** (`tools/distribution/test/third-party.test.ts`, written when applied): *accepted:* `"https://"`, `'http://'+x`, `"@import":204`, `{"@import":204,"@media":216}`, the two existing identifier patterns; *still flagged:* `"https://example.org"`, `"http://x"`, `https://evil.example/a.png` inside a string or CSS, `@import"x.css"`, `@import 'x.css'`, `@import url(x.css)`, `@import url(https://x)`, `url(https://x)`, `importScripts(`, `"//evil.example/a.js"`; and one test that a page text holding a bare prefix **and** a real address still reports the address. The Studio-side guards that already apply the same refinement (`page-build.test.ts`, `page-bundle-csp.test.ts`, registered in the assertion register) stay as they are.

**Residual, stated.** A static scan cannot see an address assembled at run time (for example a prefix followed by a variable); that was already true of every string-based scan and is the content security policy's job. The refinement does not change it.

## 6. The pinned-`ws` private-field dependency: documentation

**The dependency.** `ws` 8.23.1 enforces one maximum message size for the whole server, fixed when a connection is made (`WebSocketServer({ maxPayload })` is copied into each connection's `Receiver`), and offers no public way to change it for one connection. Studio keeps 64 KiB for every connection from its first byte and, once a connection has proved the terminal capability, sets that connection's `Receiver._maxPayload` to 2 MiB + 64 KiB (`raisePayloadLimit` in `apps/studio/src/server/channel.ts`, the only code that touches `_receiver`). The field is read for every frame (`lib/receiver.js` `haveLength`) and every message (`dataMessage`), so a change after the upgrade takes effect.

**Why it is acceptable, and what happens if it breaks.** `ws` is pinned to the exact version (the package guard requires an exact version for every runtime dependency); the raise is the one use of an internal; if a different `ws` has no such field, `raisePayloadLimit` raises nothing and returns `false`, so an authenticated connection stays at 64 KiB: a save larger than that is refused with close code 1009 and the page shows Cannot save. It **fails closed**: no connection ever gets a larger limit without the capability, and a client with only the session cookie is held to 64 KiB (tested, `documents-channel.test.ts`: 1009 at one byte over, another connection's raise does not affect it). **Regression test:** the same file asserts that, with the pinned `ws`, an authenticated connection sends a message above 64 KiB and is closed with 1009 one byte over the authenticated limit; a `ws` upgrade that changes the field fails that test before anything ships.

**Where it will be documented (slice 11 and Reconcile).** (1) The code comment of `raisePayloadLimit` gains the `ws` version, the file and the two reading sites; (2) a Studio guard asserts that `_receiver` appears only in `channel.ts`, once; (3) `technical/studio.md` (Fundamental, at Reconcile) records the dependency, the fail-closed behavior and the rule that upgrading `ws` re-runs that test and re-reads the receiver; (4) the `studio-documents` disclosure below states it in one sentence.

## 7. The two Studio disclosures

### 7.1 `studio-documents` (new)

> Studio opens, shows and edits the documents of a project's `knowledge/` folder (Markdown), and shows, read-only, a previewable text file of the project that a document links to. This is the first time Studio reads the content of project files and writes into the project. It writes only: the replacement of an existing Knowledge Markdown document by a save, the explicit recreation of the document being edited, and its settings file `.rdd/local.json` (the theme, written with two-space indentation and a final line feed). It creates no ignore file and touches no version-control file. **Guaranteed and tested:** a save never replaces text that Studio has not seen: it is made only if the file on disk still has the version the page last loaded or saved, otherwise the page shows a conflict and nothing is written (autosave never overwrites a detected change, and a check that cannot be completed counts as a change); text the user typed is not discarded except by an explicit choice; a crash, a kill or a power loss during a save leaves the file entirely the previous or entirely the new text; bytes the user did not edit are preserved (byte-order mark, line endings, trailing spaces, final newline), and a file for which that cannot be guaranteed is opened read-only (invalid text, mixed line endings, no write permission, more than one hard link, another owner); a read or a write does not leave the project, pass through a symbolic link or reach a name that differs from the name on disk only by letter case or Unicode form, **in the situations tested: macOS with a process whose write access is limited to the project, at the exact steps the tests hold (a folder, the project root or the save's temporary file replaced by a link or another folder leaves a file outside the project unchanged)**; files whose names match a closed list are never read, shown, written or revealed (environment files `.env` and `.env.*`; key and key-store files `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.jks`, `*.keystore`, `*.p8`, `*.ppk` and names beginning `id_rsa`, `id_dsa`, `id_ecdsa` or `id_ed25519`; `.npmrc`, `.netrc`, `.pypirc`, `.git-credentials`, `.htpasswd`; the folders `.ssh`, `.aws`, `.gnupg`; Studio's own `.rdd`; version-control metadata `.git`, `.hg`, `.svn`, `.bzr`); a web page of another origin, another Studio instance and a program that merely received the session cookie cannot read or write documents, because every document operation also needs the terminal capability; a message larger than 64 KiB (a save) is accepted only on a connection that has proved that capability, by raising that one connection's limit through an internal field of the pinned `ws` 8.23.1, and if that field were absent such a save would be refused, never accepted without it. **By construction, tested on what the renderer produces but not in a real browser:** a document's text cannot run or fetch anything when shown: raw HTML is displayed as text, images are never loaded, and links with a scheme other than `http` or `https` are inert; an `http` or `https` link is contacted only by your own click, in a new tab. **Not guaranteed:** that Studio finds secrets, or that a file whose name is not on the list is free of them (the list is by name only, a Knowledge document that contains a token is shown like any other, and the content is not scanned); that another program's write in the instant between Studio's last check and its replacement (measured once on the verification machine at about 0.4 ms) is noticed: it is replaced and Studio keeps no copy; the same instant applies to the explicit recreation, which is a conditional creation (it refuses when something is present at its check; it is not strictly exclusive); protection against processes of the same user, who can read and write the same files without Studio; any history, backup or recovery of an overwritten or deleted file (Studio keeps no copy of earlier versions and uses no version control); preservation of what a replacement cannot carry (extended attributes and file flags); that content on screen is not seen by someone else; anything about the sites that external links lead to. If Studio is killed during a save, one temporary file named `.rdd-save-` followed by 16 hexadecimal characters and `.tmp` can remain beside the document; it holds the text that was being saved, is readable only by you until the last step of a save and has the document's permissions after it; Studio never opens or removes it, `rdd validate` does not report it, and you can delete it. **Not verified:** the editor and the rendering were not driven in any browser; input methods, screen readers, zoom, Safari and Chrome are unverified for this feature (Issue Q-007, Release Blocker RB-002); the document features were verified on macOS with Node.js 24.22.2 and not on other platforms or Node.js versions.

### 7.2 `studio-terminal` (corrected for `Q-013`)

The `Q-013` correction: the shipped wording says "Guaranteed and tested" for a list that includes that program output cannot run script in the page, navigate it, open a window or read or write the clipboard. That holds **by construction and by source guards**, and **no test executes hostile output** against the emulator or a rendered page. The proposed text keeps everything else word for word and replaces that clause by a separate, plainly labeled statement; "Guaranteed and tested" then names only what the scenarios of Story v2/004 do test.

> Terminals run with your normal user permissions on this computer. Anything you or a program run here can read, change or delete anything your account can. Studio does not sandbox, restrict, monitor or approve what runs in a terminal, and shows no approval of its own for an agent's actions. Stopping Studio ends its terminals and the programs running in them; programs that detach themselves from a terminal, or that a command starts outside it (for example background servers or applications it opens), can keep running. **Guaranteed and tested:** a web page of another origin, another Studio instance and another host cannot list, open, read or type into a terminal; a local program that merely received a request from your browser, and so can obtain the session cookie, still cannot, because the terminal capability is never a cookie and is never sent to another address; every terminal is ended when Studio ends, on Ctrl-C, SIGTERM, SIGHUP, a second signal or a failure, and after a confirmed end no process that the platform lists on the terminal remains. **By construction and by source checks, but NOT verified by running hostile output:** the page treats what a program prints as terminal text only: it has no handler for clipboard, title or bell sequences, its sources have no clipboard access, and a link in terminal output opens only an `http` or `https` address, on your click, in a new tab without referrer or opener. **No test feeds a hostile escape sequence to the emulator or to a rendered page**, so it is not claimed that what a program prints cannot run script in the page, navigate it, open a window or read or write the clipboard; what the pinned xterm.js 6.0.0 does with such sequences in a browser is unverified (Issue Q-013, a mandatory pre-release verification linked to Release Blocker RB-002, accepted as Partial by the Product Owner on 2026-12-08). Not guaranteed: protection against processes of the same user, privileged processes, or a compromised browser, extension or operating system (which can read the page's state, the capability and the terminal's content); anyone who can see the screen while a secret is on it; a user who pastes the launch address somewhere untrusted; and what a program you run does. Studio does not mask, filter or sandbox secrets or commands, and is not a sandbox. Processes that detach themselves from a terminal, or that a command starts outside it, are outside the cleanup; a program still running after its shell exited by itself is no longer listed by the terminal and survives; listing a terminal's processes and then signalling them is not atomic. After a reload, the screen is restored only within the contract of the emulator's serializer: the scroll region, the mouse encoding, cursor visibility and style, character sets, tab stops, the saved cursor, combining characters, underline style and color, hyperlinks and the window title are not restored (Issue Q-009; the restoration requirement is met only in part). On macOS, privacy permissions for a command are those of the application that started `rdd studio`. Terminals are supported only on macOS on Apple silicon (arm64) and report themselves unavailable elsewhere. Terminals were verified from the installed package with Node.js 24.22.2 only, outside the network block (a terminal lists its processes with /bin/ps, which macOS refuses to run inside one), so the network-isolation claims of this statement cover only the checks that ran inside the block; no browser was used to verify the page's terminal area. Memory figures in the documentation are estimates, not guarantees.

`Q-013` stays **Open** and a pre-release obligation: correcting the wording does not resolve it (the Product Owner's decision of 2026-12-08). The statement-consistency test (`studio-statement.test.ts`, which compares canonical sentences) is updated with the new text and gains a case that the `studio-terminal` disclosure no longer contains the phrase "Guaranteed and tested" in front of the hostile-output clause.

## 8. Other statement and text changes that follow from the same facts (for decision)

- **F-1: `studio-observation` becomes untrue as worded.** It says "no file content is read and nothing is written to the project". Observation itself still reads metadata only, but Studio as a whole now reads content and writes. **Proposal:** replace the sentence by "The project view itself reads file metadata only and writes nothing; the document workspace, which reads and writes content, is described by `studio-documents`." Everything else of the disclosure stays.
- **F-2: `rdd studio --help` becomes untrue** ("…it makes no connection to any address other than loopback, and itself changes nothing in the project except that file." where *that file* is `.rdd/studio.lock`). Product Owner decision needed: FR-045 and AC-058 say no line of terminal output changes, but the sentence would be false. **Proposal (as Story v2/004's F-4 did):** "…and it changes nothing in the project except that file, the Knowledge documents you save and, when you choose a theme, `.rdd/local.json`." The CLI help golden test is updated and registered. **Alternative:** leave the sentence and accept a false help line (not recommended).
- **F-3: `third-party-code` disclosure** is reworded to name what the page now bundles (React, React DOM, scheduler, four xterm.js packages, CodeMirror 6, the Lezer parsers, the micromark/mdast/unist family) and that the new libraries are bundled into the page, not carried as files.
- **F-4: `PLATFORMS.md`** gains one line that the document workspace was verified on macOS with Node.js 24.22.2 only; the complete matrix was not re-run (as for Studio).
- **F-5: installed document checks** (`verify-studio`) run **inside** the loopback-only network block (documents need no `/bin/ps`): open, edit, save, conflict, link check, theme, nothing printed, project snapshot unchanged except the saved file and the settings file; plus the installed variant of SC-005.

## 9. Applying it (slice 11), and what follows

If you approve: 11.1 applies the inventory entries, the descriptor `bundled` entries, the policy tokens and the notices (the `checkPageOrigins` change and its tests with them); 11.2 applies the two disclosures and F-1, F-3, F-4 (and F-2 if you choose it) to `required-disclosures.json`, `PLATFORMS.md` and the help text; 11.3 extends `verify-studio` (F-5); then the distribution suite and the Studio and CLI suites that these touch are run at the slice's parent-slice gate, and slice 12 builds the development candidate and its evidence. Nothing is committed, pushed or published at any step.

**Decisions requested:** (1) approve §1 to §4 (inventory, bundled components, policy tokens, notices); (2) approve §5 (the exact refinement and its tests); (3) approve §6 (documentation of the `ws` dependency); (4) approve §7.1 and §7.2 (the wording; the Product Owner may edit it); (5) decide F-2 (the help sentence) and approve F-1, F-3, F-4, F-5.

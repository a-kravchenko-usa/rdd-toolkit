# 002-studio-foundation — Gate PA-1: distribution inventory and policy proposal

**Status: awaiting the Product Owner's review (2026-12-08).** Sub-slice 5.1 only. **Nothing below is applied.** `tools/distribution/contract/` and every file under `tools/distribution/` are byte-identical to the committed state (`6714cce`: 98 entries, 7 components, methodology `2.1.0`; `git diff HEAD -- tools/distribution` is empty). Slice 5's sub-slice 5.2 does not begin without your explicit approval, and the contract is not adjusted to fit a build: this is the contract the build must meet.

Sources: plan §3 PD-3, §4.9, §4.9.1 (R-9), spec FR-032, NFR-8, NFR-9; the built outputs of slices 1 to 4 (`apps/studio/dist`, `apps/cli/dist`); the lockfile; the four license files of the third-party packages. Every number below was computed from those, not estimated.

## 1. What changes, in one table

| Item | Today | Proposed |
|---|---|---|
| Inventory components | 7 | **9** (`studio` and `ws` added) |
| Inventory entries | 98 | **132** (+34: `cli` +2, `studio` +14, `ws` +17, `package-metadata-and-legal` +1) |
| Type-only modules omitted from packing | 3 | **4** (`lib/studio/dist/server/types.js` added) |
| Policies | 4 (all with an empty allow list) | **5** (`vendored-third-party-code` added; the other four stay empty) |
| Exclusion categories | 16 | **16** (the category `studio` keeps its identity, its rules are replaced) |
| Package `files` list | `LICENSE, PLATFORMS.md, bin, dist, docs, lib` | adds `THIRD-PARTY-NOTICES.md` |
| Package dependencies, scripts, native modules, platform restrictions | none | **none** (unchanged, still enforced) |
| Third-party code in the tarball | none | `ws` 8.23.1 (vendored, byte for byte); `react` 19.3.1, `react-dom` 19.3.1, `scheduler` 0.28.0 (bundled inside the page's one script) |
| Existing 98 entries | | **unchanged** (none renamed, removed or re-governed); only the bytes of files that product code changes differ, as in every Story |

## 2. Inventory: the 34 entries to add

Entries have the existing shape (`path`, `type`, `executable`, optional `governedBy`). All are `"type": "file"` and `"executable": false`. No new `role` (`executable-root` stays `bin/rdd.js`; `verification-root` stays `dist/index.js`).

### 2.1 Component `cli` (+2; 21 → 23)

The CLI's two new command modules, emitted like the other command modules. Summary text unchanged.

```json
{ "path": "dist/commands/studio-output.js", "type": "file", "executable": false },
{ "path": "dist/commands/studio.js", "type": "file", "executable": false }
```

(in path order, they sit between `dist/commands/init.js` and `dist/commands/update-output.js`).

### 2.2 New component `studio` (14 entries), packed under `lib/studio/dist/`

Summary: *"Studio: the local server, its request gate and its prebuilt React page, vendored under lib/studio/dist. The one type-only module (descriptor.omittedTypeOnlyModules) is not packed."*

```json
{ "path": "lib/studio/dist/index.js", "type": "file", "executable": false },
{ "path": "lib/studio/dist/page/assets/studio.css", "type": "file", "executable": false },
{ "path": "lib/studio/dist/page/assets/studio.js", "type": "file", "executable": false },
{ "path": "lib/studio/dist/page/index.html", "type": "file", "executable": false },
{ "path": "lib/studio/dist/server/assets.js", "type": "file", "executable": false },
{ "path": "lib/studio/dist/server/channel.js", "type": "file", "executable": false },
{ "path": "lib/studio/dist/server/claim.js", "type": "file", "executable": false },
{ "path": "lib/studio/dist/server/gate.js", "type": "file", "executable": false },
{ "path": "lib/studio/dist/server/headers.js", "type": "file", "executable": false },
{ "path": "lib/studio/dist/server/opener.js", "type": "file", "executable": false },
{ "path": "lib/studio/dist/server/registry.js", "type": "file", "executable": false },
{ "path": "lib/studio/dist/server/run.js", "type": "file", "executable": false },
{ "path": "lib/studio/dist/server/server.js", "type": "file", "executable": false },
{ "path": "lib/studio/dist/server/session.js", "type": "file", "executable": false }
```

Not packed: declarations (`*.d.ts`), sources (`src/**`), tests, `vite.config.ts`, `tsconfig*`, the Studio `package.json`, `node_modules`, and `lib/studio/dist/server/types.js` (it holds only types and nothing imports it at run time; it is listed as omitted in §3). The page directory is found by the server from its own module location (`../page/` of `lib/studio/dist/server/assets.js`), so these three page files are exactly what the server's asset table loads.

### 2.3 New component `ws` (17 entries), vendored under `lib/ws/`

Summary: *"The `ws` WebSocket library (MIT), vendored byte for byte from the locked installation, used by Studio only as a server. Its optional native add-ons, its browser entry, its documentation and its client-side extras are not shipped."*

Every entry is governed by the locked installation (`governedBy.source` names the repository's `node_modules/ws/<file>`), compared byte for byte at verification, and the installed version must equal the lockfile's (`8.23.1`).

| Packed path | Bytes | SHA-256 of the locked file |
|---|---:|---|
| `lib/ws/LICENSE` | 1183 | `2b29dcfe0d6471f7e8c92c5fb38c9f93edee10330937055440192f1832b1ecef` |
| `lib/ws/index.js` | 796 | `924564d5be26d59b9682c4263f68320e48dde7240bd2d1ad17ec305537429dd2` |
| `lib/ws/wrapper.mjs` | 554 | `fe154662301fd558f935f9c217fccbe7a7dac02ff39e648a000589403ff27c7f` |
| `lib/ws/package.json` | 1829 | `7e86832df7a87ed86b4359211597b5fc517eba99ea5a4105f87e6fac4b2ac335` (see decision D-1) |
| `lib/ws/lib/buffer-util.js` | 3555 | `b5e59e83798d6668423ca20844ab9bc1c834896aaf660131351f95d664b358c0` |
| `lib/ws/lib/constants.js` | 503 | `391e823142b8b370e55a2fd32b022deaf03b8415c56000009674ebc86a0b4f86` |
| `lib/ws/lib/event-target.js` | 7321 | `c45d3c6e12d170c860c0c3f1a050aa0f864d9806632b609a1e607d675aba128c` |
| `lib/ws/lib/extension.js` | 6183 | `852564f0f6b460287043803eae732666fb5610f676874354fc89f06aa4e986ed` |
| `lib/ws/lib/limiter.js` | 1034 | `e0469d4b83f6ba764b15f80e1766b75c136fbff68f048f4c050f0b1c7f065f69` |
| `lib/ws/lib/permessage-deflate.js` | 14626 | `e9fa0aeadec0ea20d42d041126c6d37f0bd1f8bcb724ec126d7b10dbf97ac6eb` |
| `lib/ws/lib/receiver.js` | 18201 | `1e78866feb22c538077a30873fe0f527b84cc7a575fb0e1bcf16cdc3ab37709e` |
| `lib/ws/lib/sender.js` | 16962 | `b343e24310aeb924e713767fb7cd445bccf4f3cc3504ceb2c56ce76b89c1cf45` |
| `lib/ws/lib/stream.js` | 4204 | `a56fcb6e2b152097ee820b6f5410b1f71e59819b45d08d9f8bda588fe39070ec` |
| `lib/ws/lib/subprotocol.js` | 1498 | `be3f6323d6f549568577dcba9004c1479d95c65a7abb0fe0c582875b9fac0b7c` |
| `lib/ws/lib/validation.js` | 3903 | `41ce8e83d0d434132e1704895fedb91f6703a701b42d91c80954ab29b2845593` |
| `lib/ws/lib/websocket-server.js` | 17167 | `b2beb104dd570adbf6b93c5d927b6e7c0dd4726008ec4015280b2e0f407a0c1b` |
| `lib/ws/lib/websocket.js` | 39737 | `cf4c7fffcbd2d1301d02422deb4afcbdcfeeaa9d92b1c54aa5d8da19fffd8f16` |

JSON shape of each, for example:

```json
{ "path": "lib/ws/lib/websocket-server.js", "type": "file", "executable": false, "governedBy": { "source": "node_modules/ws/lib/websocket-server.js" } }
```

Total 17 files, 139,256 bytes. Not shipped from the `ws` package: `README.md`, `browser.js` (the browser entry, unreachable in Node), and its optional peer add-ons `bufferutil` and `utf-8-validate` (native; not installed, not shipped).

### 2.4 Component `package-metadata-and-legal` (+1; 3 → 4)

```json
{ "path": "THIRD-PARTY-NOTICES.md", "type": "file", "executable": false, "governedBy": { "source": "THIRD-PARTY-NOTICES.md" } }
```

The source is a **new tracked file at the repository root**, `THIRD-PARTY-NOTICES.md`, whose proposed text is in §7 (decision D-2).

## 3. Descriptor changes (`descriptor.json`)

```jsonc
{
  "package": {
    // …unchanged…
    "files": ["LICENSE", "PLATFORMS.md", "THIRD-PARTY-NOTICES.md", "bin", "dist", "docs", "lib"]
  },
  "components": {
    // …cli, core, agents, schemas, methodology unchanged…
    "studio": "apps/studio"
  },
  // NEW: third-party code carried inside the package, never as a declared dependency
  "vendored": [
    { "name": "ws", "version": "8.23.1", "license": "MIT", "source": "node_modules/ws", "packedAt": "lib/ws",
      "specifier": "ws", "entry": "lib/ws/wrapper.mjs" }
  ],
  "bundled": [
    { "name": "react", "version": "19.3.1", "license": "MIT", "into": "lib/studio/dist/page/assets/studio.js" },
    { "name": "react-dom", "version": "19.3.1", "license": "MIT", "into": "lib/studio/dist/page/assets/studio.js" },
    { "name": "scheduler", "version": "0.28.0", "license": "MIT", "into": "lib/studio/dist/page/assets/studio.js" }
  ],
  "omittedTypeOnlyModules": [
    "lib/core/dist/initialization/adoption-types.js",
    "lib/core/dist/initialization/types.js",
    "lib/core/dist/update/types.js",
    "lib/studio/dist/server/types.js"
  ]
}
```

`vendored` and `bundled` are new keys: the contract parser (which accepts only known keys) gains them in sub-slice 5.2. `specifier` and `entry` are the one declared mapping the specifier rewrite uses: the bare specifier `ws` (imported only by `lib/studio/dist/server/channel.js`) becomes the relative path to `lib/ws/wrapper.mjs`. **Every other bare specifier stays refused** (`@rdd-toolkit/<component>` rewrite as today, now also `@rdd-toolkit/studio`).

## 4. Policy changes (`policy.json`)

Added, and required by the contract parser alongside the existing four:

```json
{ "id": "vendored-third-party-code",
  "description": "Third-party code ships inside the package, as vendored files or bundled into the page, never as a declared dependency (spec NFR-8). Only the listed name@version tokens are allowed, each MIT-licensed, each named with its copyright and license text in THIRD-PARTY-NOTICES.md. Any other third-party component, or another version of a listed one, needs the Product Owner's approval and a change here.",
  "allow": ["ws@8.23.1", "react@19.3.1", "react-dom@19.3.1", "scheduler@0.28.0"] }
```

What it checks (new code, sub-slice 5.2 to 5.4): the vendored directory's own `package.json` name and version equal an allowed token; the descriptor's `vendored` and `bundled` names and versions equal the allow list and the lockfile; the notices file names every allowed component with its version, copyright line and the MIT text; nothing else is vendored (the inventory's `lib/ws/**` equals the locked files) or bundled (the page bundle's module list is exactly those packages; I confirmed with a scratch build that today it is `react`, `react-dom` and `scheduler` and nothing else).

Unchanged and still enforced, with **empty allow lists**: `no-runtime-dependencies` (the package declares no dependency of any kind), `no-native-modules` (no `.node`, `.so`, `.dylib` or binary header anywhere, including under `lib/ws`; verified on the 17 files), `no-platform-specific-artifacts`, `no-install-scripts` (the generated root `package.json` has no `scripts`). The text of `no-runtime-dependencies` gains one sentence: *"Third-party code carried inside the package is governed by `vendored-third-party-code`."*

## 5. Exclusion changes (`exclusions.json`)

Only the category `studio` changes. Its identity stays (the contract parser requires it), its description and rules are replaced, because the current rule (`segment studio`) would reject every path of the new component (it matches all 14 `lib/studio/...` entries, which I verified).

Current:

```json
{ "id": "studio", "description": "Any Studio file or placeholder. No Studio content ships until the Product Owner approves a policy change.", "rules": [ { "kind": "segment", "value": "studio" } ] }
```

Proposed:

```json
{ "id": "studio", "description": "Studio's sources, tests, configuration and build tooling. Only the built server, the built page and their required modules ship, as declared in the inventory.",
  "rules": [
    { "kind": "path-prefix", "value": "apps/studio/" },
    { "kind": "path-prefix", "value": "lib/studio/src/" },
    { "kind": "path-prefix", "value": "lib/studio/test/" },
    { "kind": "basename-prefix", "value": "vite.config" },
    { "kind": "basename-prefix", "value": "vitest.config" },
    { "kind": "basename", "value": "tsconfig.page.json" }
  ] }
```

All other categories are unchanged, including `sandbox` (Sandbox stays excluded; NFR-9), `typescript-sources-and-configuration` (`.ts`, `.tsx`, `.map`, `tsconfig*`), `tests-and-fixtures` and `node-modules`. The inventory remains the primary allow-list: anything not declared is refused as `unexpected` whatever the exclusions say.

## 6. Vendored and bundled third-party code

| Component | Version | License | Where it ships | How it ships | Verified how |
|---|---|---|---|---|---|
| `ws` | 8.23.1 | MIT | `lib/ws/**` (17 files) | vendored byte for byte; imported by Studio only as `WebSocketServer`, in one module | every file equals the locked `node_modules/ws` file; version equals the lockfile (`sha512-1rzWDSN0…`); a guard forbids its client class in Studio sources |
| `react` | 19.3.1 | MIT | inside `lib/studio/dist/page/assets/studio.js` | bundled by Vite (production build) | descriptor and lockfile versions equal; bundle module list checked; notices name it |
| `react-dom` | 19.3.1 | MIT | same file | bundled | same |
| `scheduler` | 0.28.0 | MIT | same file | bundled (React's one runtime dependency) | same |

Everything else is Toolkit code. Nothing else of `react`'s tree, no `vite`, no `@vitejs/plugin-react`, no type package ships. The built page script is 221 KB (69 KB gzipped).

## 7. Proposed `THIRD-PARTY-NOTICES.md`

(New tracked file at the repository root, byte-identical copy at the package root. The license texts are copied from each package's own `LICENSE`.)

```markdown
# Third-party notices

The RDD Toolkit package contains the following third-party components. Each is distributed under the MIT license, whose text is reproduced below with the component's copyright notice. None is installed as a dependency: `ws` is included as files, and the others are bundled into Studio's page.

| Component | Version | Where it is in the package |
|---|---|---|
| ws | 8.23.1 | `lib/ws/` (included unmodified) |
| react | 19.3.1 | bundled into `lib/studio/dist/page/assets/studio.js` |
| react-dom | 19.3.1 | bundled into `lib/studio/dist/page/assets/studio.js` |
| scheduler | 0.28.0 | bundled into `lib/studio/dist/page/assets/studio.js` |

## ws 8.23.1

Copyright (c) 2011 Einar Otto Stangvik <einaros@gmail.com>
Copyright (c) 2013 Arnout Kazemier and contributors
Copyright (c) 2016 Luigi Pinca and contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## react 19.3.1, react-dom 19.3.1 and scheduler 0.28.0

MIT License

Copyright (c) Meta Platforms, Inc. and affiliates.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

The three Meta packages' `LICENSE` files are identical in text; they are shown once with their three names.

## 8. Checks I ran against this proposal (read-only, in the session scratchpad)

| Check | Result |
|---|---|
| The 34 new entries against the proposed `studio` exclusion rules and every other category | **0 hits** |
| The same 14 `lib/studio/...` paths against the *current* `studio` category | **14 hits**, so the replacement is required |
| The 32 `lib/studio` and `lib/ws` entries plus the notices against `no-native-modules`, `no-platform-specific-artifacts` (suffix, binary-header, platform-name checks of `policy.ts`) | **0 hits** |
| The file contents against the 8 secret patterns of `scan-patterns.json`, and for the repository and home paths | **0 hits** |
| Built CLI files not yet in the inventory | exactly `dist/commands/studio.js` and `dist/commands/studio-output.js`; **no other component** (`core`, `agents`, `schemas`, `methodology`) has a new built file |
| Bare specifiers in the built Studio modules | exactly two: `ws` (channel) and `@rdd-toolkit/core` (claim, which is already a rewritten internal specifier) |
| Bundled modules of the page | `react`, `react-dom`, `scheduler` production files only |

## 9. What approval unlocks (sub-slices 5.2 to 5.4), not applied now

- **Contract files:** the edits of §§2 to 5; the new tracked `THIRD-PARTY-NOTICES.md`; the contract parser accepts the new keys and requires the new policy.
- **Packing code:** emission of `studio` like the other components; the Vite page built into the staging area (never the shared `dist/`), with a test that it equals the shared build (fallback R-4 if not byte-deterministic); copying `lib/ws/**` from the locked installation; the declared `ws` specifier rewrite; the module-graph closure treats `lib/ws/**` as one opaque, digest-pinned component admitted only through `wrapper.mjs`.
- **Verification:** `lib/ws/**` equals the locked copy; policy and notices checks; the bundle-origin check (with its two allowed URL-shaped strings, D-3); the generated root `package.json` still has no dependency and no script; matrix cases `studio --help` and one `studio` usage error.
- **Tests that pin today's facts and will be changed, each listed with old value, new value and reason in Story 002's assertion change register (never in Story 001's, R-9):** `inventory.test.ts` (98 entries, the component sizes, "three type-only modules"), `assembly.test.ts` (98 entries; the example "an unknown internal package" `@rdd-toolkit/studio`), `publication.test.ts` ("files 98"), `exclusions.test.ts` (the `studio` category's rules and the paths it must not reject), `coverage.test.ts` ("ships no Studio command and no Studio file" and the help-coverage example), `installed.test.ts` (the installed top-level listing gains `THIRD-PARTY-NOTICES.md`), `migration-boundary.test.ts` (the package `files` list), plus whatever else the first run shows. Their assertions are replaced by the Studio-aware equivalents, never deleted or weakened.
- **Not touched:** Story 008's tracked evidence bundle, Story 001's records and methodology resources, the methodology `2.1.0` entries, and the package statement (`PLATFORMS.md`, slice 6, gate PA-2).

## 10. Decisions for you

- **D-1. `lib/ws/package.json`.** It must exist (without a `"type"` field) so that `ws`'s CommonJS files are not read as ES modules under the package's `"type": "module"`. *Option A (the approved PD-3, recommended):* ship the upstream file byte for byte, which keeps one uniform rule ("every `lib/ws` file equals the locked copy"). It contains `scripts` (`test`, `integration`, `lint`), `devDependencies` and optional `peerDependencies` that npm ignores for a nested file and the policy checks (which read only the root `package.json`) never see, but a person or a scanner reading the tarball will. *Option B:* ship a minimal generated file `{ "name": "ws", "version": "8.23.1", "license": "MIT", "main": "index.js" }`, with its exact bytes fixed in the contract; the "byte for byte" claim then covers 16 of the 17 files and the statement says so. Cost of B: one special-case rule and slightly more tooling.
- **D-2. The notices file lives at the repository root** as a tracked source (`THIRD-PARTY-NOTICES.md`), copied into the package and compared byte for byte, as `LICENSE` is. Alternative: a generated file under `tools/distribution/contract/`. Recommended: the root, so that anyone reading the repository sees the same notices.
- **D-3. The page bundle contains URL-shaped strings** that are not addresses the page contacts: the XML and SVG namespace identifiers (`http://www.w3.org/…`) and the text of React's error-message link (`https://react.dev/errors/…`). The bundle-origin check accepts exactly those two patterns and refuses any other absolute or protocol-relative URL, `@import` and `url(http…)`; the page's content security policy (`connect-src 'self'`) refuses a contact in any case. (The plan said "no URL other than in license comments"; the production bundle has no license comments and these strings.) Recommended: accept as stated.
- **D-4. Residuals to state in the package statement (gate PA-2), not to fix by changing vendored bytes.** (a) `ws` contains its client implementation (it can open outbound connections, requiring `net`, `tls`, `https`); Studio never calls it (guarded and tested under the network block), but the code is in the tarball. (b) `ws` loads `bufferutil` and `utf-8-validate` if the machine happens to resolve them from a parent `node_modules`; they are native, optional and not shipped, and the vendored bytes are not altered to prevent it. Recommended: disclose both, as `studio-guarantees`-adjacent required disclosures, rather than patch third-party files.
- **D-5. Policy tokens are `name@version`.** Updating any vendored or bundled version, or adding any third-party component, needs a contract change and your approval. Recommended.

## 11. How R-9 is respected

The proposal starts from the contract as committed (98 entries, methodology `2.1.0`), adds only Studio's parts, and changes nothing of Story 001's: the methodology and documentation components, the resource entries and the evidence stay as they are. The package statement keeps describing Story 008's verified candidate until a Studio candidate is verified for its own digest (slice 7).

## 12. Approval requested

Please state: **approve as proposed**, **approve with changes** (name them, for example D-1 Option B), or **revise**. Until then sub-slice 5.2 and everything after it stay unstarted.

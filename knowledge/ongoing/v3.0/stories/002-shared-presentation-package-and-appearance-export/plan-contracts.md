# Plan record: contracts `appearance` 1, `snapshot` 1, `components` 1 and the package surface

Supporting record of [02-plan.md](./02-plan.md) (Story `v3/005`, Plan). It fixes the export surfaces that Implement writes into the shipped contract document `packages/presentation/CONTRACTS.md` (FR-047). Names marked *(name confirmed at Implement)* are routine and may be refined without a Product Owner decision, provided the contract document and AC-043's test agree. A change of meaning is not routine.

## 1. Package

- **Workspace:** `packages/presentation`, package `@rdd-toolkit/presentation` (D-1).
- **Form:** ESM with `.d.ts`, `"type": "module"`, `private: true` (required by the release tool's safety rules, as for the Documentation package). The version in source is `0.0.0`; the release tool assigns the released version (§6).
- **Peer dependencies:** `react` and `react-dom` `^19.0.0`.
- **Runtime dependencies (PD-1, option A, decided 2026-12-17):** exact, at Studio's pinned versions, used only by `./preview` and `./source`. The Markdown packages are `micromark` 4.0.3, `mdast-util-from-markdown` 2.1.0, `mdast-util-gfm-{autolink-literal 2.1.2, strikethrough 2.0.1, table 2.0.1, task-list-item 2.0.1}` and `micromark-extension-gfm-{autolink-literal 2.1.0, strikethrough 2.1.0, table 2.1.2, task-list-item 2.1.0}`. The CodeMirror and Lezer packages are the `@codemirror/*` and `@lezer/highlight` 1.2.5 that `highlight.ts`, `editor-config.ts` and `source-editor.tsx` import, at Studio's versions. The exact list is fixed at M9 from the actual imports. None is reachable from `./appearance`, `./snapshot`, `./world`, `./windows`, `./commands` or `./foundation` (closure guard on the installed package).
- **Compiled in:** the browser-safe modules of `@rdd-toolkit/core`, `@rdd-toolkit/methodology` and `@rdd-toolkit/agents` (§7), compiled from their one source into `dist/internal/` with their specifiers rewritten to relative paths. No other workspace code ships.
- **Files:** `dist/**` (`.js`, `.d.ts`, `.css`), `CONTRACTS.md`, `LICENSE` (MIT), `THIRD-PARTY-NOTICES.md`, `package.json`, `rdd-artifact.json` (written by the release tool). No tests, fixtures, sources, maps or Landing records.

## 2. Entries

| Entry | Contract | Content | May import |
|---|---|---|---|
| `./appearance` | `appearance` | `environmentAt`, `referenceValues`, `basePalette`, types | nothing |
| `./appearance/base-palette.css` | `appearance` | custom properties on `:root` only | — |
| `./snapshot` | `snapshot` | types, `validateSnapshot`, `deriveSnapshot`, `snapshotOf`, rule list | `dist/internal` (core, methodology) |
| `./world` | `components` | `World`, `OpenCountry`, handle, observation types, entries list, region | `./foundation` internals, `./appearance`, `./snapshot` types, React |
| `./windows` | `components` | frames, clouds, arrangement rules, controls | `./foundation` internals, React |
| `./commands` | `components` | board, letter, suggestion and composition functions | `./foundation` internals, `dist/internal` (agents), React |
| `./preview` | `components` | `Preview`, `renderModel`, link types | Markdown and highlighting libraries (PD-1), React |
| `./source` | `components` | `SourceView` (read-only), `sourceExtensions` | CodeMirror (PD-1), React |
| `./foundation` | **none** (non-contract) | the drawing foundation's full surface, today's `world/index.ts` | React |

- **`./foundation` (internal; approved 2026-12-17 for the Toolkit's migration and existing Sandbox consumers only)** keeps today's 283 exported names of the foundation, so that Studio's composition and the Toolkit's Sandbox cases keep working. **It carries no compatibility promise.** `CONTRACTS.md` says consumers must not depend on it, and Landing's needs are all in contract entries. It obeys every isolation, marker-free-drawing and style rule.
- **Independence (FR-005):** importing one entry loads no other entry's own modules. Shared internal modules are permitted only if they carry no capability. A built-output test resolves each entry's import closure and checks it against the table above.
- **Every component entry** renders the marker `rdd-toolkit-presentation-marker` as the value of `data-rdd-presentation` on its root element (FR-043).

## 3. Contract `appearance` 1

```ts
type Season = "winter" | "spring" | "summer" | "autumn";
interface Environment {
  seasonFrom: Season; seasonTo: Season; seasonProgress: number;   // 0..1 across the 3-day crossfade
  daylight: number; twilight: number;                              // 0..1
  ui: "day" | "night";                                             // day while daylight >= 0.5
}
function environmentAt(now: Date): Environment;
const referenceValues: ReadonlyArray<{ instant: string; timeZone: string; environment: Environment }>;
const basePalette: Readonly<Record<string, string>>;
```

- **`environmentAt`** is self-contained (FR-022).
  - It is written as one function with every helper declared inside its body. Studio's `season.ts`, `sky.ts` (`daylightWindow`, `daylightAt`, `hourOf`) and `useClock` theme decision consume it.
  - The sun's rise, set and hour that `skyAt` needs for the sun's position come from the same function. It returns them as one extra, **non-contract** field `sun: { rise, set, hour }`, documented in `CONTRACTS.md` as outside the guarantee.
  - The package build uses `removeComments`.
  - `environmentAt.toString()` is asserted to be at most **2,048 bytes** (NFR-005; the limit is confirmed from the first measurement and changed only with the Product Owner's agreement).
- **`referenceValues`.**
  - Each `instant` is ISO 8601 with its UTC offset. Each `timeZone` is an IANA name.
  - Coverage, in `America/Chicago` (with DST) and `UTC`:
    - every season boundary at −3, −2, −1, 0, +1, +2 and +3 days;
    - sunrise, sunset, noon and midnight on each solstice and equinox and on 2026-12-16;
    - each twilight peak;
    - the instants of the `ui` switch.
  - They are generated by running `environmentAt` (a generator script under `packages/presentation/scripts/`) and checked by a test against `environmentAt`.
- **`basePalette`.**
  - **Naming.** Names follow `<group>-<name>[-<theme>][-<season>]`. The CSS property is `--rdd-` plus the key.
  - **Groups, by Studio's roles:**
    - `document-*` (the `lightDocument`/`darkDocument` roles: frame, control, title, body, muted, accent, code and the active control, each `-light` and `-dark`);
    - `chrome-*` (cloud stroke and the other `chrome` roles);
    - `status-*` (`ok`, `warn`, `stopped`, from `studio.css`'s variables, `-light` and `-dark`);
    - `sky-base-{day|night}-<season>`;
    - `accent-{day|night}-<season>` (explicit values: `tree.mid`, spring `treeAlt.mid`);
    - `wash-*` (the four twilight colors, their stop offsets as `wash-stop-<n>` and their opacities as `wash-alpha-<n>`);
    - `shadow-*` (the two colors embedded in `frameShadow`, so that the strings and the palette share one constant).
  - **Single source.** `palette.ts`, `chrome` tokens, `celestial.tsx`'s wash and Studio's status variables read these constants. Studio's `studio.css` status variables are generated from them at build time, or replaced by a test asserting equality where a CSS source must stay literal (routine; decided at Implement).
  - **Format.** Values are plain `#rrggbb` or `rgb(r g b / a)` literals.
  - **Coverage.** A coverage table maps each value of Landing's approved token mapping to a key or to a stated gap (AC-024). It is kept in `verification/palette-coverage.md`.
- **Compatibility:** adding a key is compatible. Renaming or removing a key, or changing a function's result for an instant, other than as a correction of a defect, is a major change.

## 4. Contract `snapshot` 1

```ts
interface Snapshot {
  snapshot: 1;
  methodology: { declared: string | null; bundled: string | null; development: boolean | null };
  knowledge: AreaView;          // presence, node?, incomplete?  (Studio's page AreaView, indicator dropped)
  records: RecordsMessage;      // Studio's records message: unsupported | failed | pending | read{versions, stories, development}
}
function validateSnapshot(value: unknown): Problem[];      // { rule: "S1-…", path: string, message: string }, deterministic order
function snapshotOf(observed: AreaView | undefined, records: RecordsMessage | "pending", methodology): Snapshot;
function deriveSnapshot(files: ReadonlyArray<{ path: string; bytes: Uint8Array }>, options: { bundledMethodologyVersion: string }): Promise<Snapshot>;
const SNAPSHOT_RULES: ReadonlyArray<{ id: string; text: string }>;
```

- **`methodology.development`** has three values (Product Owner decision, 2026-12-17, at the Slice 2 acceptance): with `records.status` `read` it is the records message's own fact, `true` or `false`; with any other records status it is `null`, unknown. `false` is only ever a confirmed fact. Slice 2's derivation still answers `false` without records; Slice 7 brings it and the `S3` rules to this text.
- **`AreaView`** is Studio's page `AreaView`:
  - `presence`: Studio's presence words' keys;
  - `node`: `{ name, type: "directory" | "file" | "symbolic" | "other", size?, unreadable?, hidden?, children? }`;
  - `incomplete`: `{ notRead, more }`.
- **`RecordsMessage`** is the `records` message of `server/records.ts`, unchanged in meaning. Its producer `messageOf` moves to Core (§7.2), so that the server and `deriveSnapshot` share it.
- **Rules.**
  - `S1-…`: structure, types, bounds of 20,000 entries and 32 levels, names non-empty, children sorted by code unit, no duplicate name.
  - `S2-…`: records closed sets, which are today's `facts.ts` parser rules, moved and shared, so that Studio's `reduceFacts` and `validateSnapshot` are one implementation.
  - `S3-…`: methodology fields.
  - Every rule has a refusing fixture (AC-006).
- **`deriveSnapshot`.**
  - Its input is the project's files as byte pairs, including `.rdd/manifest.json` and everything under `knowledge/`. Bytes are needed to reproduce Core's invalid-UTF-8 and byte-order-mark rules.
  - It is **asynchronous** (Product Owner decision, 2026-12-17): Core's walker and reader are asynchronous over their port. There is no synchronous variant.
  - It runs Core's **own** observation walker and record reader over an in-memory read-only port (§7.2). The bundled methodology version is an explicit input.
  - Entries that pairs cannot express (links, other types, unreadable directories, names Core hides, and **empty directories**) do not arise from pairs: a folder exists in a derived snapshot only because some file lies under it, so a tree on disk with an empty folder has one more entry than the snapshot derived from its files. The contract says so (Landing's sample project is plain files).
- **Never:** a default for a non-value, a repair, or a dropped field. `validateSnapshot` returns problems and changes nothing.

## 5. Contract `components` 1

### 5.1 `./world`

```ts
<World
  snapshot={Snapshot}
  time={{ now?: Date | (() => Date) } | { environment: Environment }}        // FR-019; default: real clock, minute renewal
  motion={{ reduced?: boolean; ambient?: "running" | "paused" }}             // FR-020, FR-021; reduced defaults to the user's preference
  layout={"viewport" | "contained"}                                          // FR-033; Studio "viewport"
  keyboard={"document" | "region" | "off"}                                   // FR-034; Studio "document"
  place={Place} defaultPlace={Place} onPlaceChange={(p: Place) => void}      // FR-012 controlled or uncontrolled
  userNavigation={boolean}                                                   // FR-012
  carouselControls={boolean}                                                 // FR-064, default false
  handlers={{ openDocument?, action?, openTree?, renderBoard?, renderTreeSlot?, actionUnavailable? }}  // FR-014; absent = not offered
  observe={{ onHover?, onSelect?, onFocusEntry?, onRest?, onTransition?, onFailure?, onNotice? }}      // FR-013, FR-016, FR-017
  ref={WorldHandle}
/>
interface Place { city: "ongoing" | "fundamental"; path: readonly string[]; focused?: string }
interface WorldHandle {
  go(path, how?: "turn" | "flip"): void; travelTo(city): void; center(entryId, animate?: boolean): void;
  reset(city?): void;               // cancels transitions, clears scroll memory (FR-012)
  current(): Place & { atRest: boolean };
}
type TransitionEvent = { kind: "live" | "release" | "turn" | "journey"; phase: "start" | "end" | "cancelled"; level: string };
```

Also exported: `OpenCountry`, `EntryKind` (the object-kind vocabulary), `Place`, the event types and the words tables needed for captions. `Region` (the measured container with appearance variables and the window stack) is shared with `./windows` as an internal module.

### 5.2 `./windows`

- **Components:** `FloatingWindow`, `TitleBar`, `Breadcrumbs`, `SeasonSwitch`, `PlaceholderCloud`, `TerminalCloudFrame` (Porthole: header data, wrap, close, puff, resize rim; body as children), `CloudPuff`, `DocumentWindows` (the pinned and unpinned layer; bodies as nodes).
- **Rules:** `pinnedPlace`, `unpinnedPlace`, `clampRect`, `moveRect`, `resizeRect`, `documentLimits`, `cloudLimits`, `narrowBelow` (900), `useWindowStack` (FR-036).
- **Controls** (FR-030):
  - Every frame accepts `rect` and `onRectChange` (controlled), and renders the approved keyboard and single-pointer move and resize controls.
  - Their exact form is decided in Sandbox. Planned default: an "Arrange" control in the title bar or header that opens move and resize buttons. While it is active, the arrow keys move, Shift with an arrow resizes, and Escape leaves.

### 5.3 `./commands`

- **Components:**
  - `StoryBoard` (pill, unfold and fold, rows, Run handler);
  - `BoardPanel`;
  - `PaperComposer` (sheet, flight, crumple, fold; Send and Cancel handlers; data: agents, choices, draft, preview text).
- **Suggestion functions:** `guide`, `guidedInput` (FR-039), unchanged in meaning.
- **Draft functions:** `prefillOf`, `openDraft`, `unavailableWords`, `blocker` and the other pure draft functions of `composer.ts`.
- **Composition (D-4), re-exported from the agents browser-safe entry:**
  - `AGENT_DESCRIPTORS`;
  - `composeCommand` (the server's `preview` logic: limitation, prompt, refusal, notice);
  - `offeredAgent` (the declaration part of the server's `#offered`: choices, model input, effort change, continuation hint, send notice);
  - `COMMAND_IDS`, `textProblem`, `TYPED_MODEL`.
- **Codex `CommandLocation`:** Codex's command text embeds the project root. A consumer supplies a synthetic `root` and `skillPath`.

### 5.4 `./preview` and `./source`

- **`./preview`:**
  - `Preview({ model, linkView, anchor?, heading? })` and `renderModel(text)`;
  - `LinkView` (`external`, `internal { state, label, activate }`, `unchecked`).
  - Internal activation calls the consumer's `activate(target, anchor)`.
- **`./source`:**
  - `SourceView({ text, language, lineEnding?, label })`, always read-only: `EditorState.readOnly` with the text area focusable, so caret, find and keyboard reading keep working, as today.
  - `sourceExtensions(options)`: the shared base that Studio's editable editor adds its editing extensions to.
  - `languageOf`.

### 5.5 Declarations

| Declaration | Value |
|---|---|
| Client-only entries (FR-031) | `./world`, `./windows`, `./commands` (components), `./source`. All import safely in Node with no DOM, and their components render static markup without `document` or `window` (used by tests). Hydrated server rendering is not supported, because text measurement differs between server and client. `./appearance`, `./snapshot` and `./preview` are server-render safe |
| Marker | `data-rdd-presentation="rdd-toolkit-presentation-marker"` on each component root |
| Absent identifiers (FR-044) | Generated at Implement from Studio's sources: every server route path, every protocol `type` string of the channel, observation, documents, terminal, commands, search and working-tree protocols, plus `node-pty`, `xterm`, `@xterm`, `WebSocket`, `EventSource`, `sendBeacon`, `localStorage`, `sessionStorage`, `indexedDB`. `@codemirror` and `@lezer` are added for every entry except `./preview` and `./source`. A test asserts the generated list is complete against the protocol modules |
| Agent set | `claude-code` and `codex`, with their choices as of this version. Adding an agent is a compatible addition; removing or renaming one is major |

## 6. Versions

- **Contract majors** are integers in `CONTRACTS.md` and in `rdd-artifact.json` `contracts` (`{ appearance: 1, snapshot: 1, components: 1 }`).
- **Package version.**
  - The first artifact is `1.0.0`. A contract major change gives the next major.
  - Any other change of `dist/**`, `CONTRACTS.md`, `THIRD-PARTY-NOTICES.md` or dependency versions gives the next minor.
  - A `package.json` change that is not a dependency change gives a patch.
  - An identical content digest means the previous artifact is carried forward (FR-048).
  - The digest excludes `rdd-artifact.json` and the version field.

## 7. Browser-safe workspace entries (D-4, D-6)

The constraint behind this design: `tools/distribution` accepts only bare `@rdd-toolkit/<component>` specifiers in shipped Node code (`rewrite.ts:57-68`) and every shipped module must be reachable from a root and listed in `contract/inventory.json` (`closure.ts:143-146`). So:

- the Studio **server** and the other Node code keep importing `"."`, whose `index.ts` re-exports the new pure modules;
- the **page** never imports a workspace other than `@rdd-toolkit/presentation` (guard);
- the **presentation package** compiles the subpath modules in.

Because shipped modules are listed file by file, the modules this section adds, removes or relocates change that inventory. That is permitted only as far as the approved extraction strictly requires it, and each such file is recorded with its reason in `verification/inventory-delta.md` (spec FR-054 and AC-050, Revision 4; plan §11, TD-1). No third-party entry and no presentation path may appear.

### 7.1 `@rdd-toolkit/methodology` → `./records`

- `src/records/index.ts` re-exports `contracts.ts`, `format.ts` (`RECORD_CONTRACT_SETS`, `selectRecordContractSet`) and `paths.ts`.
- `RESOURCE_KINDS` and `ResourceKind` move from `manifest.ts`, which imports `checksum.ts`, into a pure `resource-kinds.ts`. `manifest.ts` re-exports them, so nothing changes for importers.
- `methodologyLocation` (`location.ts`, evaluated at load with `import.meta.url`) **stays in the methodology package**, outside the closure of `./records` (Product Owner decision, 2026-12-17, at the Slice 2 acceptance). This replaces the move to Core this record first planned: it has other importers, and `./records` never reaches it ([log, D2-1](./03-implementation-log.md#decisions-and-deviations)).
- The `"."` barrel is unchanged in names.

### 7.2 `@rdd-toolkit/core` → `./browser`

- **Pure modules exported:**
  - `records/values.ts`, `markdown.ts`, `documents.ts` (pure today);
  - a new `records/read.ts`: `readRecords` and `fetchDocument`, split out of `project.ts` and depending only on a narrowed **read port** type;
  - `observation/walk.ts` (`examineArea`, already only type-dependent on the port);
  - the pure manifest gate (`manifest-examination` over the port);
  - **`snapshot/message.ts`**, which is Studio's `messageOf`, `newerThan`, `termOf`, `registryOf` and `storyOf`, moved from `server/records.ts`, together with `toWire` and `areaToWire`;
  - **`snapshot/memory-port.ts`**, the in-memory read-only port over byte pairs;
  - `deriveSnapshot`.
- **Shared constants:**
  - `shared/targets.ts` and `shared/languages.ts` move from Studio to `core/src/shared/`, re-exported by `"."` for the server and by `./browser` for the package;
  - Studio's server imports them from `@rdd-toolkit/core`.
- **Node-only:** `records/project.ts` keeps `readProjectRecords` (filesystem port plus the read module). `observation/index.ts` keeps the filesystem binding.
- **Specifier dependency:** the methodology import goes through `@rdd-toolkit/methodology/records` in `./browser` code. The rewrite for compilation into the package maps it.
- **Schemas:** `schemas/src/project.ts` value-imports the methodology barrel. The manifest gate's `parseProjectManifest` must reach methodology through its pure modules: schemas gains `src/project.ts` imports from `@rdd-toolkit/methodology/records` and `resource-kinds`.
  - Because shipped schemas code cannot use a subpath specifier, the shipped build keeps `"."`, and the browser compile maps it.
  - The mapping is one table in the package build script, guarded: every rewritten specifier must resolve to a module that is in the browser-safe closure.

### 7.3 `@rdd-toolkit/agents` → `./invocation`

- **New pure modules:**
  - `invocation.ts` (types `AgentInvocation`, `Choice`, `CommandLocation`, `AgentDescriptor`; `describeSessionInvocation` with the executable as data);
  - `claude-code-invocation.ts` and `codex-invocation.ts`: every invocation member, including `sessionIdentity` for its presence;
  - `descriptors.ts` (`AGENT_DESCRIPTORS`);
  - `compose.ts`: the server's `preview` (`commands.ts:135-151`) and the declaration part of `#offered` (`341-366`, without the filesystem `#installed`);
  - `command-contract.ts`, moved from Studio's `shared/`.
- **Operational modules:** `claude-code.ts` and `codex.ts` spread their invocation module and add `contribute`, `unmanagedNote`, `admits`, `executable` and `skillsRoot`. `registry.ts`, `detection.ts`, `process.ts` and `session.ts` are unchanged. `index.ts` re-exports the pure modules.
- **Server.** `apps/studio/src/server/commands.ts` stays "the one Studio module that imports the Agents package". It calls `compose` and `offeredAgent` instead of its private copies, and keeps the filesystem checks and dispatch.
- **Guard:** `./invocation`'s closure contains no detection, process, session, contribution or filesystem function and no `node:` import (AC-036).

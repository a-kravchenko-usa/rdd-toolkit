# `@rdd-toolkit/presentation`: contracts

The package carries three contracts, each at major 1. This document defines them: every entry, export, prop, handler, rule, name and identifier list they govern. A test (`test/contract-document.test.ts`) fails if the package's actual exports or palette names differ from the lists at the end of this document. The table below is read by the release tool: the contract majors an artifact declares are the majors written here, and an entry's state says whether the artifact provides it.

| Contract | Entry | State |
|---|---|---|
| `appearance` 1 | `./appearance` | Provided |
| `appearance` 1 | `./appearance/base-palette.css` | Provided |
| `snapshot` 1 | `./snapshot` | Provided |
| `components` 1 | `./world` | Provided |
| `components` 1 | `./windows` | Provided |
| `components` 1 | `./commands` | Provided |
| `components` 1 | `./preview` | Provided |
| `components` 1 | `./source` | Provided |

An entry that is not yet provided is in the package as a module that exports nothing. A consumer must not depend on it.

## Not provided in this version

Approved for the package and not implemented in this version, by the Product Owner's decision of 2026-12-17 (the first release is prioritized over further accessibility functionality). A consumer must not look for them; each is added in a later version as a compatible change, with its name listed in the lists at the end of this document when it is.

- The optional carousel control of `World` (a `carouselControls` option, off by default).
- Layout of the contained world below 640 CSS pixels of width, scaled as one picture, and the way back's offset in a narrow container. A contained `World` lays out against its container's size and is not scaled.
- `motion.ambient`, a consumer's pause of ambient movement, and the suspension of ambient movement and of the animator while the document is hidden.
- Touch handling beyond the pointer events the world already reads: the carousel drag and the journey were exercised with synthesized touch pointers in two browser engines, the frames and the move and resize pad were not, and no device was used.
- The accessibility audit of the entries (`verification/accessibility.md`) and the assistive-technology evidence it is to hold. The automated checks the package has are not that evidence.

## Node and browsers

Every entry imports in Node with no DOM, with no loader and no stylesheet handling. An entry that ships a stylesheet has two conditions in `package.json`: Node resolves `node`, a module that imports no stylesheet, and every other resolver, a bundler for a browser included, resolves `default`, which imports the entry's stylesheet and exports exactly what the `node` module exports. One `types` declaration describes both. A consumer's bundler therefore delivers the stylesheet with the entry, and a server that renders in Node needs no stylesheet loader. The modules that import stylesheets are declared in `sideEffects`, so that no bundler drops them.

## Not for consumers

- `./foundation` is the drawing foundation that RDD Studio's page and the Toolkit's own Sandbox cases are built on: the world's objects, sky and planet, the window and cloud frames, navigation, motion and the region. It is internal and outside every contract, carries no compatibility promise and must not be imported by a consumer: what a consumer needs is, or will be, in a contract entry. It obeys every rule of the package: no network, storage, evaluation or inline style, no `html`, `body`, `:root` or universal selector, and nothing read from a document or a window while it is imported or first rendered. It imports React, React DOM and the appearance rules (`environmentAt` and `basePalette`) and no other entry.
- `./workbench` is what RDD Studio's second presentation is built on. It is internal and outside every contract, exactly as `./foundation` is, and must not be imported by a consumer.
- `dist/internal/**` holds compiled-in modules. Nothing in it is an entry.

## `appearance` 1

`./appearance` imports nothing: no React, no drawing code, no other entry and no dependency.

### `environmentAt(now: Date): Environment`

```ts
type Season = "winter" | "spring" | "summer" | "autumn";
interface Environment {
  seasonFrom: Season; seasonTo: Season; seasonProgress: number; // 0..1 across the crossfade; 0 outside one
  daylight: number;  // 0..1
  twilight: number;  // 0..1
  ui: "day" | "night"; // day while daylight >= 0.5
}
```

- The rules are RDD Studio's, on the clock of the runtime's time zone.
- Seasons are the northern hemisphere's, by the calendar. From three days before the first day of a season to three days after it, `seasonFrom` and `seasonTo` differ and `seasonProgress` runs from 0 towards 1. Outside a crossfade both name the same season.
- The function is self-contained: its compiled source text runs on its own, for example inlined into a page's `<head>`. Its `toString()` is at most 2,048 bytes.
- **Outside the guarantee:** the returned `sun` field and the function's optional second parameter. They serve a drawing of the sky and may change in any release.

### `referenceValues`

`ReadonlyArray<{ instant: string; timeZone: string; environment: Environment }>`: instants in ISO 8601 with their UTC offset, each with what `environmentAt` answers for it on the clock of the named IANA time zone. They cover `America/Chicago` and `UTC`: every season boundary from three days before to three days after; midnight, noon, sunrise and sunset on the equinoxes, the solstices and 16 December; each twilight peak; and the minutes on either side of each change of `ui`.

### `basePalette` and `base-palette.css`

- `basePalette` is a frozen map from a name to a plain literal: `#rrggbb`, `rgb(r g b / a)`, or, for the wash's stops and opacities, a number.
- `base-palette.css` declares the same values as custom properties on `:root`, and nothing else. The property of a key is `--rdd-` and the key.
- The `document-token-<role>-<theme>` keys are the colors Studio gives highlighted code in Preview and Source, for the nine roles `keyword`, `string`, `number`, `comment`, `meta`, `heading`, `link`, `inserted` and `deleted`. A consumer gives `--tok-<role>` of the element around `./preview` and `./source` the value of the key (for example `--tok-keyword: var(--rdd-document-token-keyword-light)`).
- Names are `<group>-<name>[-<theme>][-<season>]`. The groups are `document`, `shadow`, `chrome`, `status`, `sky`, `accent` and `wash`. `sky` and `accent` name their theme `day` or `night`.

### Compatibility

Adding a key is compatible. Renaming or removing a key, or changing what `environmentAt` answers for an instant other than as the correction of a defect, is a major change.

## `snapshot` 1

`./snapshot` describes a project as the world draws it, checks such a description and derives one from a project's files. It runs in a browser and in Node, with no DOM, and imports no React, no other entry and no dependency.

```ts
interface Snapshot {
  snapshot: 1;
  methodology: { declared: string | null; bundled: string | null; development: boolean | null };
  knowledge: AreaView;
  records: SnapshotRecords;
}

interface AreaView {
  presence: "present" | "absent" | "symbolic" | "not-directory";
  node?: AreaViewNode;                                   // only when present
  incomplete?: { notRead: string[]; more: number };      // folders a bound kept from being read
}
interface AreaViewNode {
  name: string;
  type: "directory" | "file" | "symbolic" | "other";
  size?: number;                                         // bytes
  unreadable?: true;                                     // its contents could not be listed
  hidden?: number;                                       // names in it that cannot be shown
  children?: AreaViewNode[];                             // absent on a directory: its contents are not known
}

type Reason = "missing" | "unreadable" | "invalid" | "ambiguous";
type SnapshotRecords =
  | { type: "records"; status: "pending" | "unsupported" | "failed" }
  | { type: "records"; status: "read"; development: boolean; versions: VersionFact[]; stories: StoryFact[]; superstories?: SuperstoryFact[] };
interface VersionFact {
  path: string;                                          // project-relative, of the version's folder
  status: "In Development" | "Released" | { no: Reason };
  released: string | null | { no: Reason };              // YYYY-MM-DD; null where the record says none
  issues: { open: number; unknownRows?: Reason } | { no: Reason };
  blockers: { open: number; unknownRows?: Reason } | { no: Reason };
}
interface StoryFact {
  path: string;                                          // project-relative, of the Story's folder
  stages: Array<string | { no: Reason }>;                // six: Specify, Plan, Sandbox, Tasks, Implement, Reconcile
  slices: boolean[] | { no: Reason };                    // the parent slices' checked states, in list order
  hub?: "missing" | "unreadable" | "ambiguous" | "neither"; // why a folder that holds numbered folders of its own has no usable hub
}
interface SuperstoryFact {                               // only when the project has a Superstory
  path: string;                                          // project-relative, of the Superstory's folder
  closed: string | null | { no: Reason };                // YYYY-MM-DD; null where the record says "Not Closed"
  parts: PartFact[] | { no: Reason };                    // the rows of its parts table, in order
}
interface PartFact {
  part: { number: string; name: string } | { no: Reason }; // "003" and "high-scores"
  status: "Proposed" | "Not Started" | "In Progress" | "Paused" | "Completed" | "Removed" | { no: Reason };
}

interface Problem { rule: string; path: string; message: string }

function validateSnapshot(value: unknown): Problem[];
function snapshotOf(observed: AreaView | undefined, records: RecordsMessage | "pending", methodology: { declared: string | null; bundled: string | null }): Snapshot;
function deriveSnapshot(files: ReadonlyArray<{ path: string; bytes: Uint8Array }>, options: { bundledMethodologyVersion: string }): Promise<Snapshot>;
const SNAPSHOT_RULES: ReadonlyArray<{ id: string; text: string }>;
```

The type declarations are read-only; the listing above leaves `readonly` out. `RecordsMessage` is `SnapshotRecords` without `pending`.

### What a snapshot says

- A fact is a value or exactly one reason. "No information" is never zero, `Not Started`, "none open" or a default. A recorded state is what the project's records say; it is not verified.
- A Superstory is an entry of `superstories` and never one of `stories`; its nested Stories are entries of `stories` under their full paths. `superstories` is absent from a project that has none, and a consumer that does not know it draws the project as before. No annotation, reason or other text of a Superstory's hub is in a snapshot.
- `methodology.declared` is the methodology version whose record contracts produced the records. It is `null` when records were not read, and also when the producer is not told the version. `methodology.bundled` is the version whose contracts the producer bundles, or `null` where it does not know it.
- `methodology.development` is `boolean | null`. With records that were read it is their own fact. Otherwise it is `null`, unknown: `false` is only ever a confirmed fact.

### The functions

- `validateSnapshot` returns every problem, each with the id of the rule it breaks and where (`$` is the snapshot), in an order fixed by the value alone. An empty list means the value is a snapshot. It changes nothing: it repairs no value, supplies no default and drops no field. A rule that needs a value another rule has already refused is not applied.
- `snapshotOf` builds the snapshot of an observed `knowledge` area and a records message. `observed` of `undefined` means that the observation reports no such area, which is `{ presence: "absent" }`. `development` follows from the records, and `declared` is kept only with records that were read.
- `deriveSnapshot` derives the snapshot of a project from its files: `.rdd/manifest.json` and everything under `knowledge/`, as path and byte pairs. It runs the same observation walker and record reader as RDD Studio. It is asynchronous and there is no synchronous variant. It rejects files that cannot describe a project tree. Pairs cannot express an empty directory, a link, another entry type, an unreadable directory or a name that cannot be shown, so none appears in a derived snapshot: a folder exists only because a file lies under it.

### Rules

| Rule | Text |
|---|---|
| `S1-snapshot` | A snapshot is an object. |
| `S1-version` | `snapshot` is the number 1. |
| `S1-area` | `knowledge` is an object. |
| `S1-presence` | The area's `presence` is `present`, `absent`, `symbolic` or `not-directory`. |
| `S1-node-presence` | Only an area whose presence is `present` has a `node`. |
| `S1-incomplete` | `incomplete`, where given, is an object with `notRead`, an array of strings, and `more`, a whole number of at least 0. |
| `S1-entry` | The area's `node` and each of an entry's `children` is an object. |
| `S1-name` | An entry's `name` is a string that is not empty. |
| `S1-type` | An entry's `type` is `directory`, `file`, `symbolic` or `other`. |
| `S1-size` | An entry's `size`, where given, is a finite number of at least 0. |
| `S1-unreadable` | An entry's `unreadable`, where given, is `true`. |
| `S1-hidden` | An entry's `hidden`, where given, is a whole number of at least 1. |
| `S1-children` | An entry's `children`, where given, is an array, and only a `directory` has them. |
| `S1-order` | An entry's `children` are sorted by name, by UTF-16 code unit. |
| `S1-duplicate` | No two `children` of one entry have the same name. |
| `S1-entries` | The tree holds at most 20,000 entries below the area's `node`. |
| `S1-levels` | No entry lies more than 32 levels below the area's `node`. |
| `S2-records` | `records` is an object whose `type` is `records`. |
| `S2-status` | The records' `status` is `pending`, `unsupported`, `failed` or `read`. |
| `S2-development` | Records that were read say `development` as `true` or `false`. |
| `S2-versions` | Records that were read have `versions`, an array of objects. |
| `S2-stories` | Records that were read have `stories`, an array of objects. |
| `S2-path` | Each version's and each Story's `path` is a string that is not empty. |
| `S2-version-status` | A version's `status` is `In Development`, `Released` or one reason: `{ "no": "missing" \| "unreadable" \| "invalid" \| "ambiguous" }`. |
| `S2-release-date` | A version's `released` is `null`, a date written `YYYY-MM-DD`, or one reason. |
| `S2-registry` | A version's `issues` and `blockers` are each one reason, or an object with `open`, a whole number of at least 0, and optionally `unknownRows`, a reason class, and nothing else. |
| `S2-stages` | A Story's `stages` are an array of six entries, in the contract's order. |
| `S2-stage-term` | Each stage is `Not Started`, `In Progress`, `Awaiting Approval`, `Completed` or one reason; the third, Sandbox, may also be `Skipped`. |
| `S2-slices` | A Story's `slices` are an array of booleans or one reason. |
| `S2-superstories` | Records that were read may have `superstories`, an array of objects, each with a `path` that is a string and not empty. |
| `S2-closure` | A Superstory's `closed` is `null`, a date written `YYYY-MM-DD`, or one reason. |
| `S2-parts` | A Superstory's `parts` are one reason, or an array of objects with `part` and `status` and nothing else. |
| `S2-part` | A part's `part` is one reason, or an object with `number`, three digits other than `000`, and `name`, a string without spaces or slashes, together at most 255 characters with the hyphen between them, and nothing else. |
| `S2-part-status` | A part's `status` is `Proposed`, `Not Started`, `In Progress`, `Paused`, `Completed`, `Removed` or one reason. |
| `S2-hub` | A Story's `hub`, where given, is `missing`, `unreadable`, `ambiguous` or `neither`. |
| `S3-methodology` | `methodology` is an object. |
| `S3-declared` | `methodology.declared` is a string that is not empty, or `null`. |
| `S3-bundled` | `methodology.bundled` is a string that is not empty, or `null`. |
| `S3-development` | `methodology.development` is `true`, `false` or `null`. |
| `S3-declared-unread` | `methodology.declared` is `null` when the records were not read. |
| `S3-development-unknown` | `methodology.development` is `null` when the records were not read: what is unknown is not a confirmed `false`. |
| `S3-development-read` | `methodology.development` equals `records.development` when the records were read. |

### Compatibility

Adding an optional member is compatible. Removing or renaming a member, changing what a value means, or a rule that refuses what was accepted before is a major change.

## `./world` (contract `components` 1)

Studio's two-city world, drawn from a snapshot. Every prop of `World` is optional, and what is left out is what Studio does.

| Prop | Meaning | Left out |
|---|---|---|
| `snapshot` | What is drawn (`snapshot` 1). An invalid snapshot draws the open country and says which rule it breaks. | The open country. |
| `observation` | The consumer's words about how current the snapshot is: `status`, `possiblyOutOfDate`, `showTree`. | A given snapshot is presented as it is. |
| `handlers` | `openDocument`, `action`, `actionUnavailable`, `board`, `superstoryBoard` (the actions of a Superstory: its `label` and `render` are also given the parts whose row and own hub have differed for two minutes; left out, a Superstory shows no actions, and `board` is never given one), `tree`, `readme` (the Project README scroll: when supplied it stands on a place of its own before the fruit tree; left out, there is none and no place for it). An action point without its handler is not drawn and not listed. **Rename Version pencil** (Story `v3/010`): an optional capability of `action` and nothing else: with `action` supplied, the pad rocket's name label has a pencil plate beside it while exactly one version is recorded `In Development`, and each entry of the rocket's list has a pencil while several are; pressing one calls `action` with `{ command: "rdd-rename-version", target: { kind: "version", path } }`, and `actionUnavailable("rdd-rename-version")` disables it and says why. Without `action` there is no pencil, and the package never renames anything. The letter (`Letter`) shows that command's draft as a compact form with one field for the new name; its text is `<source> to <name>`. **Report a defect** (Story `v3.1.1/004`): it stands last in the level of a version recorded `In Development`, and as a button beside the focused entry of that version's `fixes` folder, and nowhere else, so not in Ongoing's root; both call `action` with `{ command: "rdd-fix", target: { kind: "version", path } }`, where `path` is the version's folder. Before, the request had no target. | No action point. |
| `openPath` | The document shown as open. | None. |
| `found` | A search result to go to, judged once per `serial`. | None. |
| `time` | `{ now: Date }` holds an instant, `{ now: () => Date }` is read as a clock and renewed every minute, `{ environment }` holds the values of `appearance` 1. | The user's clock, renewed every minute and when the page becomes visible. |
| `motion` | `{ reduced: true }` forces reduced motion. | The user's preference. |
| `layout` | `viewport`: the world is the page. `contained`: it fills the element it is put in and lays out against that element's size. | `viewport`. |
| `keyboard` | Where navigation keys are read from: `document`, `region` or `off`. | `document` in `viewport`, `region` in `contained`. |
| `size` | The size to lay out at. | Measured. |
| `place`, `defaultPlace`, `onPlaceChange` | Controlled and uncontrolled place: `{ city, path, focused? }`. | The user's own navigation alone. |
| `userNavigation` | `false`: wheel, drag, keys and the world's navigation controls change nothing; the handle still works. | `true`. |
| `observe` | `onHover`, `onSelect`, `onFocusEntry`, `onRest`, `onTransition` (`live`, `release`, `turn`, `journey`; `start`, then `end` or `cancelled`), `onFailure`. | Nothing is reported. |
| `ref` | `WorldHandle`: `go(path, "turn" \| "flip")`, `travelTo(city)`, `center(entryId, animate?)`, `reset(city?)`, `current()`. | — |

- The root element carries `data-rdd-presentation="rdd-toolkit-presentation-marker"`: the region in `contained`, the world's layer in `viewport`.
- A drawing failure shows the open country with a sentence until a new snapshot or a reset.
- Client-only for hydration: it imports in Node and renders to static markup without a DOM, and text is measured differently on a server.
- Also exported: `OpenCountry`, `displayName`, `factsOf`, `initialFacts`, `lifecycleOf`, `releaseFacts`, `startableParts`, `treeLabel`, `treeName`, `ActivityNotes`, `ObservationStatusChip`, the focus helpers of a window's keys, and the types of all of the above.

## `./windows` (contract `components` 1)

Studio's presentational frames and the rules that arrange them. Every body is the consumer's: no terminal emulator and no document body is part of this entry.

| Export | What it is |
|---|---|
| `WindowRegion` | The region frames stand in: `layout` `viewport` (the page) or `contained` (the element it is put in), the region's `size` and its `scheme`. Frames inside a contained region are positioned against it; every `view` they are given is the region's size. |
| `FloatingWindow`, `TitleBar` | A window frame with `rect` and `onRectChange`, clamped to `view`; its title bar with controls, close and collapse. |
| `DocumentWindows` | The pinned window and the windows unpinned from it, bodies as nodes. A window's place can be held by the consumer (`rect` on its entry) and is reported through `onRectChange`. The optional `memory` (`DocumentPlaces`) is an object of the consumer's that the component reads once, when it is first drawn, and keeps up to date, so that the windows stand where they stood when it is drawn again. |
| `InlineName` | A name replaced in place, in a list: the name, a pencil, a text field (Enter or the tick saves, Escape or the cross discards), the consumer's rule and save. |
| `PlaceholderCloud` | The dashed cloud with a plus; `onOpen` asks the consumer for a terminal. Optionally `glyph` (`"plus"`, the default, or `"archive"`, a cabinet drawn in the plus's own stroke) and `buttonLabel` (the button's name, default "Open terminal"). |
| `TerminalCloudFrame`, `CloudPuff` | The Porthole cloud: header from `heading`, wrap, close and resize rim, the body as a render prop, `rect` and `onRectChange`; and the puff a closed cloud leaves. `heading`'s `word` and `dot` are optional: without `dot` no dot is drawn, and a minimized terminal shows the word also where it shows the terminal's name. The optional `activity` (`TerminalActivity`: `working`, `waiting` or `finished`, with `pulse`) draws a soft yellow, red or green ring round the screen, open and minimized, and tints the word's pill; it changes no size, and left out nothing is colored. The word, when there is one, is also the description of the terminal's region for assistive technology. |
| `InkClosing`, `INK_MS` | The ink-in-water close (Story v3/008, outside its requirements): a wrapper that, while `closing`, lets the stylesheet blur and fade the cloud it holds in place over `INK_MS` (550 ms); the consumer keeps the cloud mounted for that long and then takes it away. It adds no box and, under the reduced-motion preference, hides the cloud at once. |
| `Breadcrumbs`, `SeasonSwitch` | Studio's path chips and season switch. |
| `pinnedPlace`, `unpinnedPlace`, `placeholderPlace`, `archivePlace`, `cloudPlace`, `cloudsTop` | Where windows and clouds stand until the user moves them. |
| `placeExpanded`, `placeMinimized`, `wholeForSmall`, `readBounds`, `GAP` (the gap, 8 px) | Smart placement (Story v3/009), pure and consumer-driven: from the rectangles the consumer read at an operation, the free place for a new whole terminal cloud (directly below the central stack if there is one, else the first free place under the placeholder) or for a minimized one (a column at the left margin); `undefined` when no place is free or the bounds were not read reliably, and the consumer then keeps `cloudPlace` and the cloud where it is. `readBounds` reads window frames, the placeholder's words and the chips from a root the consumer gives, once. Nothing is observed, stored or moved. `TerminalCloudFrame` takes three optional props for it: `startAt`, `placeWrapped` and `onWrappedChange`. A fourth, `startWrapped`, draws the terminal minimized from the start, at `startAt`; its `whole` is the rectangle it goes back to while the small cloud has not been moved. |
| `documentLimits`, `cloudLimits`, `narrowBelow`, `isNarrow`, `clampRect`, `moveRect`, `resizeRect`, `useWindowStack` | Minimum sizes, clamping, the narrow breakpoint (900 CSS pixels) and the stacking order, which `useWindowStack` also gives as `order`, from back to front. |
| `ARRANGE_STEP`, `arrangeRect`, `moveWrapped`, `ArrangeAction` | Moving and resizing without dragging: a window's title bar and the terminal cloud draw a move and resize key, which opens a pad of four arrows (24 CSS pixels a press; with Shift, the size), and the same keys by keyboard. The rules are the drag's own: a press is clamped to the region and says when it stops at a limit. A wrapped cloud only moves. |

- Each frame's root carries `data-rdd-presentation="rdd-toolkit-presentation-marker"`.
- Client-only for hydration. Imports in Node and renders to static markup without a DOM.

## `./commands` (contract `components` 1)

Studio's Story Actions Board and Paper letter, with the rules behind them. Nothing here sends anything: every effect is a handler of the consumer's.

| Export | What it is |
|---|---|
| `StoryBoard`, `BoardPanel`, `boardLabel`, `runName` | The board: its unfolding and folding, its six rows from a `Guidance`, the suggested row and the foot note. `onRun(command, at)` is the consumer's. |
| `SuperstoryBoard`, `SuperstoryPanel`, `superstoryBoardLabel`, `superstoryRunName`, `superstoryGuidance` | A Superstory's board on the same frame: two rows, `/rdd-superstory` and `/rdd-sync-superstory`, and no stage command. The second is suggested only for the differences the world hands over. |
| `guide`, `guidedInput`, `guidanceFor`, `STAGES` | The suggestion and availability rules, as pure functions of a Story's recorded facts and a consumer-supplied availability. Graphical guidance only: the methodology decides what may run. |
| `Letter`, `PaperComposer` | The letter with its flight, crumple and fold. `Letter` takes a draft, the offered agents and handlers; `onSend` asks, `onCancel` and `onSent` follow the movements. Two optional handlers belong to a Superstory: `onSuperstory` offers "Story" or "Superstory" in a version's New Story letter, where an offered agent has `/rdd-superstory`; `onPart` takes the choice of a Superstory's New Story letter, whose draft holds the approved parts without a folder (`startableParts`) and is kept current with `offerParts`. `PaperComposer` is the sheet alone, for a consumer that drives `useFlight` itself. |
| `openDraft`, `prefillOf`, `edit`, `chooseSuperstory`, `choosePart`, `offerParts`, `chooseAgent`, `chooseModel`, `chooseEffort`, `chooseDestination`, `blocker`, `unavailableWords` and the other functions of a draft | Pure. `blocker` and `textWords` take an optional `SendLimit` for a consumer whose own message has a size bound. The letters of Report a defect and of New Story at a version's `stories/` level ("Superstory" chosen in it included) open with the version's path and a line break; a text that is only that path counts as an empty description. |
| `AGENT_DESCRIPTORS`, `composeCommand`, `offeredAgent`, `COMMAND_IDS`, `textProblem`, `TYPED_MODEL` | The agents package's browser-safe composition. Codex's command text holds a project root: a consumer gives a synthetic `root` and `skillPath`. |
| `targetSegments`, `isNestedPath`, `targetWords`, `versionOfPath` | The path shapes of a version, a `stories/` folder, and a Story's or a Superstory's folder; whether a Story lies in a Superstory; and the words that name a target ("Story 001", "Story 004/001", "Superstory 004"). A path cannot say whether a numbered folder is a Story or a Superstory: its kind travels with it. |

- The board's and the letter's roots carry `data-rdd-presentation="rdd-toolkit-presentation-marker"`.
- Key, resize and visibility listeners are attached only while the board or a letter is out. In a contained region the board's Escape is read from the region.
- `dartOf`, `quartersOf`, `crumpleOf`, `draw`, `heading` and `BoardController`, `FlightController` are exported for the Toolkit's own tests and are outside the compatibility promise.
- Client-only for hydration. Imports in Node and renders to static markup without a DOM.

## `./preview` (contract `components` 1)

Studio's Markdown Preview. `renderModel(text)` gives the render model of consumer-supplied Markdown, and `Preview` draws it.

- Raw HTML is shown as text, except as the next rule says. External links open only on a click, in a new tab with `noopener noreferrer`. Code blocks are highlighted as in Studio.
- Images are never loaded unless the consumer supplies them, and then only from the bytes it supplies: `Preview` takes an optional `imageView(image)` that answers `pending`, `ready` with a `Blob`, or `refused` with a reason in words. Without it an image is a marker with its alternative text and destination. The component draws a supplied image from a `blob:` address that it makes itself and revokes, never from text of the document, so a consumer that supplies images needs `img-src blob:` in its own content security policy.
- A consumer that supplies images also asks for them in the model, with `renderModel(text, { images: true })`. Then, and only then, an `<img>`, and a `<picture>` with its `<source>` elements and one `<img>`, become images of the model, and complete HTML comments and bare `<div>` and `<p>` tags are not shown. A piece of raw HTML that holds anything else stays literal text in full. Of the attributes only `src`, `alt`, `width` and `height` of `<img>`, and `media` and `srcset` of `<source>`, reach the model. An image of the model may carry `width`, `height` and, for a theme's variant, `sources.light` and `sources.dark`; the consumer chooses the variant and names the chosen address in its `ImageView`. Without the option the model is as it was.
- What an internal link is and does is the consumer's: its `LinkView` answers for each link, and activation calls the consumer's handler with the target and anchor.
- There is no editor, autosave, document session, persistence or file access.
- The root element carries `data-rdd-presentation="rdd-toolkit-presentation-marker"`. Every style rule is confined to it. Colours come from variables the consumer's element gives: `--foreground`, `--background`, `--muted`, `--accent`, `--code-background` and `--tok-*`.
- Server-render safe.
- Runtime dependencies (exact): the Markdown and highlighting packages listed in `THIRD-PARTY-NOTICES.md`. No other entry but `./source` loads any of them.

## `./source` (contract `components` 1)

Studio's Source presentation, read-only.

- `SourceView({ text, language, lineEnding?, label })` shows the text with Studio's highlighting, find and reading keys. Every edit is refused: typing, paste, drop and programmatic transactions. New text from the consumer replaces what is shown. There is no handler that changes text.
- `sourceExtensions(options)` and `readingKeys` are the CodeMirror extensions and keys the view is made of; `languageOf(fileName)` gives the language of a file name.
- The root element carries `data-rdd-presentation="rdd-toolkit-presentation-marker"`. The view writes no `style` element: CodeMirror's own rules go into a constructed stylesheet, so it runs under `style-src 'self'`.
- Client-only for hydration. Imports in Node with no DOM.
- Runtime dependencies (exact): the CodeMirror and Lezer packages listed in `THIRD-PARTY-NOTICES.md`. No other entry but `./preview` loads any of them.

## Exports and names, as the tests compare them

Every name a contract entry exports, by entry. A test (`test/contract-document.test.ts`) reads this section and fails if the package exports a name that is not listed, or lists a name that it does not export, as a value or as a type, and the same for the palette's keys. An added name is a compatible change and is added here in the same change; a removed or renamed one is a major change.

### `./appearance`

- Values: `basePalette`, `environmentAt`, `referenceValues`
- Types: `Environment`, `Season`, `SunPosition`

### `./snapshot`

- Values: `SNAPSHOT_RULES`, `deriveSnapshot`, `snapshotOf`, `validateSnapshot`
- Types: `AreaView`, `AreaViewNode`, `DateFact`, `DeriveSnapshotOptions`, `IncompleteWire`, `PartFact`, `Problem`, `ProjectFile`, `ReasonClass`, `RecordsMessage`, `RegistryFact`, `Snapshot`, `SnapshotRecords`, `StoryFact`, `SuperstoryFact`, `Term`, `VersionFact`, `WirePresence`, `WireType`

### `./world`

- Values: `ActivityNotes`, `FAILED_WORDS`, `MARKER`, `NO_SNAPSHOT_WORDS`, `ObservationStatusChip`, `OpenCountry`, `World`, `displayName`, `factsOf`, `firstControl`, `initialFacts`, `invalidSnapshotWords`, `keepFocusInside`, `lifecycleOf`, `releaseFacts`, `startableParts`, `treeLabel`, `treeName`, `wrapTarget`
- Types: `ActionRequest`, `ActivityItem`, `Count`, `Facts`, `Found`, `HubProblem`, `Lifecycle`, `ObservationView`, `PartDifference`, `PartFacts`, `PartStatus`, `Place`, `Reason`, `Recorded`, `RegistryFacts`, `ReleaseFacts`, `StageTerm`, `StoryFacts`, `SuperstoryFacts`, `TransitionEvent`, `UnclosedSuperstory`, `VersionFacts`, `VersionStatus`, `WorldBoard`, `WorldEntryRef`, `WorldEnvironment`, `WorldFind`, `WorldHandle`, `WorldHandlers`, `WorldMotion`, `WorldObservation`, `WorldObserve`, `WorldProps`, `WorldReadme`, `WorldSuperstoryBoard`, `WorldTime`, `WorldTree`, `WorldTreeState`

### `./windows`

- Values: `ARRANGE_STEP`, `Breadcrumbs`, `CloudPuff`, `DocumentWindows`, `FloatingWindow`, `INK_MS`, `InkClosing`, `InlineName`, `MARKER`, `PUFF_MS`, `PlaceholderCloud`, `PuffDrawing`, `SeasonSwitch`, `TerminalCloudFrame`, `TitleBar`, `GAP`, `UNPIN_MS`, `WindowRegion`, `archivePlace`, `arrangeRect`, `clampRect`, `cloudLimits`, `cloudPlace`, `cloudsTop`, `documentLimits`, `isNarrow`, `moveRect`, `moveWrapped`, `narrowBelow`, `pinnedPlace`, `placeExpanded`, `placeMinimized`, `placeholderPlace`, `readBounds`, `resizeRect`, `unpinnedPlace`, `useWindowStack`, `wholeForSmall`
- Types: `ArrangeAction`, `BodyHooks`, `Bounds`, `BoundsRoot`, `Box`, `DocumentPlaces`, `DocumentStyle`, `DocumentView`, `DocumentWindowsProps`, `EffortChange`, `FloatingWindowProps`, `Heading`, `InlineNameProps`, `Known`, `Limits`, `Measurable`, `PlaceholderCloudProps`, `Reading`, `Rect`, `TerminalActivity`, `TerminalCloudFrameProps`, `View`, `WindowRegionProps`

### `./commands`

- Values: `AGENT_DESCRIPTORS`, `ANOTHER_STORY`, `AT_REST`, `AWAITING_PREVIEW`, `BoardController`, `BoardPanel`, `CHOOSE_AGENT`, `CHOOSE_PART`, `COMMAND_IDS`, `COMMAND_TARGETS`, `DISPATCH_MESSAGE_BYTES`, `FOLDED`, `FOLD_MS`, `FlightController`, `Letter`, `MARKER`, `NOT_CONNECTED`, `PAPER_TIMING`, `PaperComposer`, `RELEASE_RECORDS_ONLY`, `SEND`, `STAGES`, `STAGE_COMMANDS`, `StoryBoard`, `SuperstoryBoard`, `SuperstoryPanel`, `TEXT_BYTES`, `TYPED_MODEL`, `UNFOLD_MS`, `UNKNOWN_OUTCOME`, `UNREADABLE`, `UNRECOGNIZABLE`, `agentOf`, `answered`, `blocker`, `boardLabel`, `chooseAgent`, `chooseDestination`, `chooseEffort`, `chooseModel`, `choosePart`, `chooseSuperstory`, `composeCommand`, `composerMiddle`, `continuable`, `conversationWords`, `crumpleOf`, `currentPreview`, `dartOf`, `destinationOf`, `draftUnavailableWords`, `draw`, `edit`, `effortChangeFor`, `guidanceFor`, `guide`, `guidedInput`, `heading`, `isBlank`, `isCommandId`, `isNestedPath`, `listedConversations`, `lost`, `needsText`, `offerParts`, `offeredAgent`, `offersSuperstory`, `openDraft`, `openingText`, `paperDuration`, `prefillOf`, `preselectedAgent`, `previewed`, `quartersOf`, `refusalWords`, `releaseRecorded`, `runName`, `sameRequest`, `sending`, `sentText`, `shownPreview`, `stale`, `startWriting`, `startedSentence`, `superstoryBoardLabel`, `superstoryGuidance`, `superstoryRunName`, `targetLine`, `targetSegments`, `targetWords`, `textProblem`, `textWords`, `typeModel`, `unavailableWords`, `unrecognizable`, `useFlight`, `utf8Bytes`, `vanishingPoint`, `versionOfPath`, `visibleText`
- Types: `Access`, `Agent`, `BoardState`, `Choice`, `CommandId`, `CommandState`, `Commands`, `ComposedCommand`, `ComposerRequest`, `Conversation`, `ConversationState`, `Destination`, `DispatchResult`, `Draft`, `Flight`, `Guidance`, `GuidedInput`, `GuidedRow`, `GuidedStage`, `LetterProps`, `Movement`, `OfferedAgent`, `OfferedCommand`, `PanelProps`, `PaperComposerProps`, `PaperStage`, `PreviewResult`, `SendLimit`, `StoryBoardProps`, `SuperstoryAccess`, `SuperstoryBoardProps`, `SuperstoryGuidance`, `SuperstoryRow`, `Target`, `TargetKind`, `TextProblem`

### `./preview`

- Values: `MARKER`, `Preview`, `anchorsFor`, `highlightLines`, `internalLinkProps`, `languageOfFence`, `renderModel`, `slugOf`
- Types: `Align`, `Block`, `HighlightedPiece`, `ImageInline`, `ImageView`, `Inline`, `LinkView`, `PreviewProps`, `RenderModel`, `RenderOptions`

### `./source`

- Values: `LANGUAGES`, `MARKER`, `SourceView`, `languageOf`, `readingKeys`, `refusalExtensions`, `separatorOf`, `sourceExtensions`
- Types: `Language`, `LineEnding`, `SourceOptions`, `SourceViewProps`

### `basePalette` keys

120 keys, each also the custom property `--rdd-<key>` of `base-palette.css`.

- `document` (46): `document-frame-background-light`, `document-frame-border-light`, `document-title-background-light`, `document-title-text-light`, `document-control-background-light`, `document-control-hover-light`, `document-control-text-light`, `document-active-control-background-light`, `document-active-control-text-light`, `document-body-background-light`, `document-body-text-light`, `document-muted-light`, `document-accent-light`, `document-code-background-light`, `document-token-keyword-light`, `document-token-string-light`, `document-token-number-light`, `document-token-comment-light`, `document-token-meta-light`, `document-token-heading-light`, `document-token-link-light`, `document-token-inserted-light`, `document-token-deleted-light`, `document-frame-background-dark`, `document-frame-border-dark`, `document-title-background-dark`, `document-title-text-dark`, `document-control-background-dark`, `document-control-hover-dark`, `document-control-text-dark`, `document-active-control-background-dark`, `document-active-control-text-dark`, `document-body-background-dark`, `document-body-text-dark`, `document-muted-dark`, `document-accent-dark`, `document-code-background-dark`, `document-token-keyword-dark`, `document-token-string-dark`, `document-token-number-dark`, `document-token-comment-dark`, `document-token-meta-dark`, `document-token-heading-dark`, `document-token-link-dark`, `document-token-inserted-dark`, `document-token-deleted-dark`
- `shadow` (4): `shadow-frame-flat-light`, `shadow-frame-ambient-light`, `shadow-frame-flat-dark`, `shadow-frame-ambient-dark`
- `chrome` (34): `chrome-chip-background-light`, `chrome-chip-hover-light`, `chrome-chip-text-light`, `chrome-chip-border-light`, `chrome-current-background-light`, `chrome-current-text-light`, `chrome-separator-light`, `chrome-shadow-light`, `chrome-cloud-stroke-light`, `chrome-cloud-plus-light`, `chrome-cloud-fill-light`, `chrome-cloud-hover-fill-light`, `chrome-cloud-shadow-light`, `chrome-terminal-background-light`, `chrome-terminal-foreground-light`, `chrome-terminal-cursor-light`, `chrome-terminal-selection-light`, `chrome-chip-background-dark`, `chrome-chip-hover-dark`, `chrome-chip-text-dark`, `chrome-chip-border-dark`, `chrome-current-background-dark`, `chrome-current-text-dark`, `chrome-separator-dark`, `chrome-shadow-dark`, `chrome-cloud-stroke-dark`, `chrome-cloud-plus-dark`, `chrome-cloud-fill-dark`, `chrome-cloud-hover-fill-dark`, `chrome-cloud-shadow-dark`, `chrome-terminal-background-dark`, `chrome-terminal-foreground-dark`, `chrome-terminal-cursor-dark`, `chrome-terminal-selection-dark`
- `status` (6): `status-ok-light`, `status-warn-light`, `status-stopped-light`, `status-ok-dark`, `status-warn-dark`, `status-stopped-dark`
- `sky` (8): `sky-base-day-winter`, `sky-base-day-spring`, `sky-base-day-summer`, `sky-base-day-autumn`, `sky-base-night-winter`, `sky-base-night-spring`, `sky-base-night-summer`, `sky-base-night-autumn`
- `accent` (8): `accent-day-winter`, `accent-day-spring`, `accent-day-summer`, `accent-day-autumn`, `accent-night-winter`, `accent-night-spring`, `accent-night-summer`, `accent-night-autumn`
- `wash` (14): `wash-glow`, `wash-rose`, `wash-dusk`, `wash-veil`, `wash-stop-1`, `wash-stop-2`, `wash-stop-3`, `wash-stop-4`, `wash-alpha-1`, `wash-alpha-2`, `wash-alpha-3`, `wash-alpha-4`, `wash-alpha-layer`, `wash-alpha-veil`

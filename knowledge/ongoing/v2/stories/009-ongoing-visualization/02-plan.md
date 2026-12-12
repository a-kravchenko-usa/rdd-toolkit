# 009-ongoing-visualization — Technical Plan

Revision 2, 2026-12-11, **approved in full by the Product Owner on 2026-12-11** (PD-10 and the other decisions of revision 1 first, then the revised PD-3 and the corrected PD-9). Sandbox is skipped. Revision 2 rewrites section 2.4 after the Product Owner's requirement of a real-project development loop (PD-3), corrects the distribution count after verifying the actual inventory (PD-9), and changes nothing else. Input: the approved [01-spec.md](./01-spec.md) (revision 3: 29 FR, 37 AC, 13 BR, 8 NFR, 19 EC, decisions D-1 to D-8, SD-1 to SD-12). Sources read: the Story hub, `DEVELOPMENT_METHODOLOGY.md` (record contracts, Story stages), `TEST_METHODOLOGY.md`, `tests/README.md`, `PRODUCT_METHODOLOGY.md` (empty), the hub's tags ([product](../../../../fundamental/product/visual-world.md) and [technical](../../../../fundamental/technical/visual-world.md) visual world, [product](../../../../fundamental/product/studio.md) and [technical](../../../../fundamental/technical/studio.md) Studio, [project observation](../../../../fundamental/technical/project-observation.md), [workspace architecture](../../../../fundamental/technical/workspace-architecture.md), [test infrastructure](../../../../fundamental/testing/test-infrastructure.md), [build and tooling](../../../../fundamental/technical/build-and-tooling.md)) plus [technical/distribution.md](../../../../fundamental/technical/distribution.md), and the code named below (targeted reading; nothing was changed). The roadmap was not read (BR-13).

**Mode:** revision of an unapproved plan, now approved. The Sandbox stage is skipped by the Product Owner (section 9). The plan decisions are in section 10.

## 1. Summary and classification

The Story connects the real `knowledge/ongoing/` and its contracted records to the foundation's **existing** objects. It is built from five pieces, each reusing what exists:

1. **Core** (`packages/core/src/records/`): the minimal, additive extension of the C5 reading with each parent slice's state (FR-028).
2. **Studio's server** (`apps/studio/src/server/records.ts`, new, one file): reads the records through Core's `readProjectRecords` only, coalesced, and sends the page the derived facts as one new message type, `records`, over the existing channel (FR-019 to FR-021, FR-029, NFR-3, NFR-4). The observation is untouched.
3. **The page's mapping** (`apps/studio/src/page/`): `city.ts` becomes the one mapping of **both** cities (the generic city of Story `v2/008`, unchanged in behavior); a new pure `ongoing.ts` holds only Ongoing's recognition table, the mapping of record facts to object states and Ongoing's words; a new pure `facts.ts` validates the `records` message (NFR-1).
4. **The foundation** (`apps/studio/src/page/world/`): three optional, data-agnostic additions to `useNavigation` (an opening city, a reset into a named city, a journey by command) and the one authorized drawing change, the checklist station's dynamic rows (D-8).
5. **Studio's presentation**: the Knowledge window and `tree.tsx` removed; the observation status and the activity kept in words (FR-022 to FR-024).

**Surface classification (Test Pyramid Gate):** a **User-Facing Feature / Multi-Step Flow** (navigation across two cities, live state, a removed window). Layers: typecheck, unit (Core, server, page mapping), component (static markup of the foundation and the layout), integration (a real Studio instance and channel), guards, a DOM-free measurement, and **six by-hand scenarios** (section 7.3) run by the Product Owner on a synthetic project: the repository has no browser driver or DOM library and none is added (NFR-2, AC-030).

## 2. Architectural and domain changes

### 2.1 Data flow (new parts in bold)

```text
disk ──► Core observation ──► ObservationRuntime ──broadcast(text)──► channel ──► page: observation model ──► viewOf ─┐
                                        │ (unchanged)                                                                    │
                                        └─(run.ts tees each published message)─► **RecordsDelivery** (server/records.ts) │
                                               │ relevant change? coalesce ─► Core readProjectRecords ─► facts         │
                                               └──── **{type:"records"}** ──► channel ──► **page: facts.ts** ──────────┤
                                                                                                                         ▼
                                     **city.ts: worldOf(view, facts)** = { ongoing (with **ongoing.ts** recognition and states), fundamental }
                                                                                                                         ▼
                                     CityWorld: useNavigation (two cities) ─► Scene ─► the foundation's existing objects
```

### 2.2 Core: each parent slice's state (FR-028, D-3)

- `packages/core/src/records/documents.ts`: `readTasks` already collects `{ number, checked }` for every parent slice and keeps only the counts. **`TasksReading` gains one sibling field** `slices: Value<readonly ParentSlice[]>` (`ParentSlice = { readonly number: number; readonly checked: boolean }`), the parent slices **in the order of the list**, set from the same `parents` array and only on the same success path as `progress`; every failure path (`missing`, `ambiguous`, `invalid`) and `noTasks(kind)` give `slices` the same non-value as `progress`, so a list that does not read as a whole never yields a partial list. Indented sub-slices are already skipped by `taskItemsIn`/`parentSliceOf` and stay skipped.
- **Why a sibling and not a field of `TaskProgress` (PD-4):** `progress` keeps exactly `{ checked, total }`, so every existing assertion (`toEqual(value({ checked: 4, total: 6 }))`, `records-project.test.ts`) and `rdd validate` (which uses only `issues`) are untouched by construction. No document, contract, term, read or bound is added; the reader stays total.
- `packages/core/src/index.ts` exports the type `ParentSlice`. Story `v2/006`'s hub already carries the pointer to this authorization; nothing else of that Story changes.

### 2.3 Studio's server: the records delivery (FR-019, FR-020, FR-021, NFR-3, NFR-4)

One new module, **`apps/studio/src/server/records.ts`** (one file, so one distribution entry: section 6.4), created in `run.ts` after the observation and owned by the instance's resources (disposed before the channel closes, never awaited by the shutdown).

- **Reading:** only `readProjectRecords({ root })` from Core's public entry. The module imports nothing else of the filesystem, parses no document and names no contracted document; it names `knowledge/ongoing` once, for the relevance rule below.
- **When it reads (PD-2):**
  - once at start;
  - after a published observation message that is **relevant**: a `state` message, an `area` or `clear` operation, or a `put`/`remove` whose path is `knowledge`, `knowledge/ongoing` or under `knowledge/ongoing/` at most six segments deep (`knowledge/ongoing/<v>/stories/<S>/<file>`); deeper paths (a Story's subfolders, a bay's contents) never trigger a read. `run.ts` hands the module each text the observation broadcasts (the observation's code, messages and timing are unchanged; `run.ts` passes a broadcast function that sends to the channel and then notifies the module). The module parses the JSON it is handed; a message it cannot parse is ignored;
  - **periodically, at the observation's own full re-examination interval (20 s, `DEFAULT_INTERVALS.fullMs`)**, so that what the observation cannot see (the project's `.rdd/manifest.json`, outside the observed area) is picked up; NFR-3 allows no more frequent re-reading for changes outside the contracted documents;
  - **never while the observation's published status is `unavailable`** (the root changed or the platform is unsupported): the last facts stay as they were (a stale view, SD-11) and the page marks them, as it marks the tree.
- **Coalescing (NFR-3):** at most one read in flight and one pending flag; any number of triggers during a read cause exactly one more read after it. The scheduler is injectable (a test seam, like the observation's).
- **The message (section 4):** built from the reading, **sent only when it differs from the last message sent** (string comparison), broadcast to every open client, and sent to each newly connected or resynchronized client right after the observation's `state` (the channel's `onConnection` handler in `run.ts` sends both). With no client nothing is sent beyond the channel's normal broadcast to nobody.
- **Failure (FR-021):** a reading that **throws** (the reader is total for documents, but the root can vanish) produces `{ type: "records", status: "failed" }`; a document that cannot be read is already a per-value reason class in the reading. Nothing is retried in a loop: the next trigger or period reads again. Nothing is thrown to the instance.
- **Unsupported (FR-020):** `{ status: "unsupported" }` exactly when Core says so (no usable manifest, or a declared version without a contract set). Studio never chooses a set.
- **Content (NFR-4, AC-019, AC-032):** only project-relative paths (which the observation already discloses), the closed state terms, counts, booleans and the four reason classes. The `Name` field, annotations, cell text, issue labels, the methodology version, absolute paths and error messages are never put in the message. Story 000's reading is dropped (SD-9; Core reads it as part of its project reading, the server sends nothing for it).
- **The development marking (FR-029, FR-027):** `development: true` when the read was made under a declared methodology version **greater than the Toolkit's bundled methodology version** (Core's existing `getMethodologyVersion()`, read once at start; numeric MAJOR.MINOR.PATCH comparison). A version newer than the bundled one is by definition not yet frozen and shipped; once `2.2.0` is frozen and bundled, the same project reads `development: false` without any change. If the bundled version cannot be read, `development` is `true` for every read (never silent).

### 2.4 FR-029 and the real-project development workflow (PD-3, revised 2026-12-11)

**The Product Owner's requirement (2026-12-11).** A practical, repeatable loop on a real RDD project such as ClutchBook, not only a synthetic fixture: (1) run the locally developed Toolkit and Studio against the project; (2) use Studio and the development methodology during real work; (3) find shortcomings; (4) change the Toolkit or the methodology in this repository; (5) apply the updated implementation and methodology to the project; (6) repeat until an official release. No methodology freeze, npm publication or new official methodology version per iteration; explicit opt-in, methodology-version isolation, project knowledge integrity and the integrity of released versions preserved. **This requirement is broader than FR-029**, which asks only that Studio can read a development project's records under the unfrozen `2.2.0` contract set so that *this Story* can be built and checked.

#### 2.4.1 What was investigated (read-only, 2026-12-11)

- **The CLI from a local build.** `npm run build`, then `node <repository>/apps/cli/bin/rdd.js --cwd <project> <command>`: `bin/rdd.js` runs the built `dist/main.js`, the global `--cwd` selects the project, and the bundled methodology is found from the module's own location (`methodologyLocation`), so a local build serves `packages/methodology/` without any npm package. Studio starts **only for an initialized project** (a valid `.rdd/manifest.json`; otherwise the not-initialized failure).
- **The two methodology copies.** The **distributed copy** (`packages/methodology/`: `manifest.json` declaring **`2.1.0`**, the resources, the development-only `version-ledger.json` with `1.0.0`, `2.0.0`, `2.1.0`) is what every command uses. The **development copy** is this repository's own `AGENTS.md`, governing documents and `.claude/skills/`; it already contains the record contracts (the future `2.2.0`) and **no command reads it** (a guard). The only way from the development copy to the distributed copy is the Product Owner-approved `tools/methodology regenerate --version <v>`, which **records a new immutable version in the ledger**, plus, when locations change, a new accepted location set.
- **`rdd update`.** It moves a project only to the **bundled** version, only from an earlier version: an equal version is "Already up to date … Nothing was changed" with no resource examined, a later one is refused. So a methodology change under the same version number can never be applied, and each applied change needs a new ledgered version: exactly what the requirement forbids.
- **`rdd adopt`.** It writes a manifest only for a project with at least one governing document byte-identical to the bundled copy.
- **The record reader.** It chooses the contract set by the manifest's declared version exactly; the only set is `2.2.0`.
- **ClutchBook** (`~/Desktop/clutch_book`, inspected read-only; nothing written): **no `.rdd/manifest.json`** (not initialized); its own `AGENTS.md`, `CLAUDE.md`, governing documents and twelve `rdd-*` Skills; `knowledge/ongoing/v1` with a hub recorded `In Development`, registries and 14 Story folders, Story 0 named `000-legacy-planning-migration`. Its `DEVELOPMENT_METHODOLOGY.md`, `TEST_METHODOLOGY.md`, `AGENTS.md` and Skills match **neither** the bundled `2.1.0` **nor** the development copy byte for byte, and its methodology has no record-contract section. So today `rdd studio` refuses it (not initialized), `rdd init` would refuse it (existing files conflict) and `rdd adopt` would refuse it (no governing document identical to the bundle).

#### 2.4.2 Why the plan's earlier option A is safe only for a disposable project

Hand-declaring `"methodologyVersion": "2.2.0"` in a **real** project's manifest gives it the number of a version that does not exist yet. When the real `2.2.0` is frozen (Story `v2/006`, slice 5) with different bytes, `rdd update` would answer "Already up to date" and **never apply the official `2.2.0`**, and `rdd validate` would compare the project with the wrong resource set. That breaks the integrity of the released version and the project's manifest. Option A is therefore **restricted to disposable synthetic projects** made by the test-only fixture script (which refuses a non-empty directory), and the plan forbids declaring an unfrozen version in any real project's manifest. Option B (a Studio switch) does not help either: it changes only what Studio reads, not how the methodology reaches the project.

#### 2.4.3 What is supported, what is missing, and where it belongs

| Step of the loop | Supported today? | What it takes | Belongs to |
|---|---|---|---|
| Run the local Toolkit and Studio against a project | **Yes**, for an initialized project (`npm run build`; `node …/apps/cli/bin/rdd.js --cwd <project> studio`) | nothing new | — |
| ClutchBook becomes a Toolkit project | **No**: not initialized; `init` and `adopt` refuse it | the preparation (bootstrap) procedure and `/rdd-migrate` of Story `v2/001` (Implement in progress), then `rdd init --agent claude-code`; ClutchBook onboarding itself is a separate, PO-driven integration step that Story `v2/001` deliberately keeps out of its own artifacts | Story `v2/001` and the ClutchBook integration, **not** Story 009 |
| Use Studio on it | **Yes** once initialized: the structure, navigation and documents of both cities; with methodology `2.1.0` **no states** ("no record contract", EC-18) | nothing new | Story 009 |
| Change the Toolkit and apply it | **Yes**: edit, `npm run build`, restart Studio; no publication | nothing new | — |
| Change the methodology and apply it to the project | **No**: `rdd update` applies only the bundled, ledgered version and nothing at an equal version; copying files by hand leaves the manifest's records wrong, makes `rdd validate` report modified files and turns a later official update into conflicts on every changed governing document and Skill | **a development methodology channel** (2.4.4) | **a separate Story** |
| Studio shows record states on the project | **Only** if its manifest selects a contract set, which today means hand-declaring the unfrozen `2.2.0` (unsafe, 2.4.2) | the same channel, through which Core selects the target's contract set for an opted-in project | the separate Story (Studio needs at most a one-line change of where `development` comes from) |
| Return to the official line at release | **No** for a project that used development methodology | the same channel's transition | the separate Story |

**Story 009 is not expanded.** Its FR-029 is met by the disposable synthetic project (option A restricted as in 2.4.2), which is enough to build and check this Story; the loop on ClutchBook needs Story `v2/001` (onboarding) and the new Story below, and Story 009's states appear on ClutchBook without rework once the channel makes Core read its records.

#### 2.4.4 The separate Story to register (recommendation, not part of this plan)

Working title **"Development methodology channel"**; the Product Owner agreed on 2026-12-11 that it is a separate Story with priority immediately after Story 009, not yet registered; its requirement and this direction are preserved for registration in [future-development-methodology-channel.md](./future-development-methodology-channel.md) (to be registered by the Product Owner with `/rdd-register-story` and specified on its own; the smallest shape found, for its specification to confirm or change):

- **A development bundle**, produced by an explicit `tools/methodology` command from the development copy (the governing documents and Skills byte for byte, the `AGENTS.md` template built as at the acceptance of `2.0.0` and `2.1.0`), with its own content identity and a **target version** (`2.2.0`), **never written to the ledger, the distributed copy or the npm package** (a distribution exclusion and a guard).
- **An explicit opt-in on the project**, for example `rdd update --development` (accepted only by a Toolkit that has a development bundle), applying it through the existing plan, admission and conflict rules of `rdd update`, and recording the development state in the project manifest **so that it can never be mistaken for an official version**: the declared official version stays the last one actually installed, beside a development marker naming the target version and the bundle identity. Repeating the command after each iteration applies the changed bundle (the identity differs even when the target version does not).
- **Isolation kept:** Core selects the target version's contract set **only** for a manifest carrying the marker; every other manifest is read exactly as today. Released Toolkits, which do not know the marker, refuse such a manifest rather than misreading it (fail closed).
- **The return to the official line:** once the target is frozen and bundled, the ordinary `rdd update` treats the marked project as earlier than the target, replaces the files still equal to the development records and drops the marker; customized files follow the existing rules.
- It touches the project-manifest schema, Core's update, validation and record selection, the CLI's `update` command and `tools/methodology`; that is why it is a Story of its own. It does not depend on Story 009, and Story 009 does not wait for it.

#### 2.4.5 What Story 009 does for FR-029 (revised PD-3)

| FR-029 property | How it holds in Story 009 | Demonstrated by |
|---|---|---|
| Explicit and deliberate, never the default | Records are read under `2.2.0` only for a project whose own manifest declares it; in this Story that is only the **disposable** synthetic project written by the test-only fixture script, which refuses a non-empty directory and prints that it declares an unfrozen version for development only. Studio has no flag, environment variable, setting, fallback or default. **No real project's manifest is edited.** | VC-02 (the records module takes only the root); the existing guard that the studio command reads no environment variable; inspection of the fixture script |
| Never silent | Whenever a reading is made under a version newer than the bundled one, the caption says "Status and progress are read under an unfrozen development record contract." | VC-02, VC-06, SC-002 |
| Confined to development | The fixture script is under `apps/studio/test/fixtures/`, excluded from the package by the existing `studio` exclusion category; shipped code enables nothing. | VC-13, inspection |
| Freezes, releases, distributes, registers nothing | `packages/methodology/` (ledger, manifest, resources, contracts), the update path and `rdd validate` are not modified. | VC-14 |
| Never violates isolation (FR-020) | The set is chosen only by the declared version, inside Core, unchanged; `2.0.0`, `2.1.0`, `1.0.0`, an unknown version, an unusable manifest or none read `unsupported`. | the existing `records-project.test.ts` cases; VC-03 with manifests of `2.2.0`, `2.1.0` and none |

**What the Product Owner can do with Story 009 alone:** run the locally built Studio on any initialized project (structure, navigation, documents, the honest "no record contract" state) and, for record states, on the disposable synthetic project. **On ClutchBook**, after its onboarding: the structure at once, the states when the development channel exists.

### 2.5 The page: the facts it holds (`apps/studio/src/page/facts.ts`, new)

- A pure reducer `reduceFacts(previous, message)` beside `observation.ts`'s `reduce`: it accepts a `records` message only if every field is of its closed type (terms of the closed sets, a reason class of the four, non-negative integers, booleans, string paths), and otherwise keeps the previous facts and marks nothing (a malformed message is the server's defect, never an invented state). Page states: `pending` (nothing received), `unsupported`, `failed`, `read` (with `development`, a map by version path and a map by Story path).
- `connection.ts` routes `type: "records"` while connected, as it routes `state`/`changes`/`activity`. `App.tsx` keeps the facts in state. **A lost connection, a stopped Studio and a not-current observation keep the last facts** (SD-11, EC-14): only a new `records` message replaces them. Nothing is stored in the browser.

### 2.6 The page: one mapping for both cities (`city.ts`) and Ongoing's own rules (`ongoing.ts`)

**`city.ts` (changed, NFR-1).** The one-pass traversal, `levels`/`info`, empty and unknown folders, volumes, markers, `displayName`, `activate`, `lightable`, `crumbsOf`, `captionOf`, `statusLines`, `follow`, `shouldAdopt`, `listOf` and `nextIndex` serve **both** cities from one implementation. The changes:

- `CityState` is built per city from its directory (`knowledge/ongoing` or `knowledge/fundamental`); a new `WorldState = { ongoing: CityState; fundamental: CityState }` is decided from the `knowledge` area once (`worldOf(view, facts)`). Fundamental's result is the one it gives today (its tests keep passing unchanged).
- `visit` asks a **recognizer** for each entry (`(city, names, entry) => Recognized | undefined`): Fundamental's is the existing tower rule, which stays in `city.ts` with `FUNDAMENTAL` and `TOWER`; Ongoing's is `ongoing.ts`'s. A level whose folder the recognizer marks as a version folder is ordered **hub first**, then folders, then other files (FR-009, SD-8); every other level keeps Fundamental's order.
- `objectOf`, `roleOf`, `lightable`, `listOf` and the caption delegate recognized entries to the recognizer's answers; unrecognized entries are exactly today's generic building, billboard and marker. Every exported function stays total ("no city" or "stay" on a malformed shape).
- The sign (`@sign/ongoing`, "ONGOING", `knowledge/ongoing`), the first breadcrumb chip ("Ongoing" or "Fundamental") and the "no city" words are per city.
- `tree.tsx`'s `PRESENCE_WORDS` moves to the new `status.tsx` (section 2.9), which `city.ts` imports instead.

**`ongoing.ts` (new, pure, total).** The one page module that names `knowledge/ongoing` (with `server/records.ts` on the server side), `stories`, `fixes`, `000-migration`, `ISSUES.md`, `RELEASE-BLOCKERS.md` and the Story document names. It holds:

1. **The recognition table of FR-007**, by position and exact name, case-sensitive, from the observed entry's `type` only: a version folder (a real folder directly in `knowledge/ongoing` holding an observed **file** named `<v>.md`), its hub, `ISSUES.md`, `RELEASE-BLOCKERS.md`, `stories` (folder), `000-migration` (folder directly in a recognized `stories/`), a Story folder (`/^\d{3}-.+$/`, not `000`, folder directly in a recognized `stories/`), the Story's hub `<S>/<S>.md` and the six document names directly in a Story folder, `fixes` (folder) and the folders directly in it. A link, a wrong kind, another case or another depth is generic (AC-007); nothing inside a bay, Story 000 or a Story's subfolder is recognized. A recognition that throws gives `undefined` (generic).
2. **The mapping of facts to the foundation's existing states** (section 5.1), by the entry's id (its project-relative path), which is the path the server keys its facts by.
3. **Ongoing's words** (section 5.2): kind and state words for the entries' list and the focused chip, and the caption sentences of FR-027.

### 2.7 The foundation's additions (all optional; every existing caller, the Sandbox included, behaves as before)

- **`useNavigation`:** `start?: CityId` (the city it starts in; today it starts in `only ?? "ongoing"`), `reset(city?: CityId)` (today's reset, optionally into the root of another city, at once, without the journey: used only to open in Fundamental when Ongoing cannot be drawn, FR-002), and **`travelTo(city: CityId)`**, the existing journey (`startTravel`) started by a command when the user is at a root level and nothing moves, with the same animation, lock and reduced-motion behavior (FR-026). None names a path or an RDD notion.
- **The checklist station (D-8, FR-013, the one authorized drawing change):** `states.ts` gains a pure `checklistRows(slices: readonly boolean[]): boolean[]`: up to 15 slices one row each; above 15 the first 14 and a 15th row that is `true` only when every slice from 15 to N is `true`. `tasksStation` draws `checklistRows(slices)` when `slices` is given and **no rows at all** when it is `undefined` (the neutral state; no longer five blank rows). The pitch stays `(top − x0 − 8) / rows`; the socket, the line and the tick are **scaled by `min(1, pitch / 12.8)`** (12.8 is today's pitch at five rows, so one to five rows draw exactly as today) so that 15 rows do not overlap or clip; the frame, board, hard hat, colors and size are unchanged (PD-6). The aggregation therefore lives once, in the foundation, data-agnostic, and the Sandbox's mock gets the same rule.

### 2.8 `CityWorld.tsx`: two cities, the journey and continuity (FR-001 to FR-003, FR-017, FR-018)

- `useNavigation` is called **without `only`**, with `start: "ongoing"` and `levelOf(city, path)` reading the drawn `WorldState`. A city that cannot be drawn has an empty root level: the journey reaches it, and it is the open country with its reason in words (FR-003, SD-2).
- **Opening city (FR-002, PD-11):** on the first adoption of a state that shows a tree, if Ongoing cannot be drawn and Fundamental can, `reset("fundamental")`; otherwise the user stays in Ongoing. Before that, both places are open country with the page's words.
- **Adoption (FR-018):** `latest = worldOf(view.showTree, area, facts)` is memoized on the tree, `showTree` and the facts; it is adopted only at rest by the existing `shouldAdopt`; `follow` is applied to the **city in view** (its level, selection and anchor), and the other city's remembered positions are left as they are. A `failed` or `unsupported` message, or a fact that turns into a reason class, is just another `latest`: the affected objects turn neutral at the next adoption at rest and no earlier value survives (FR-021, D-6). A kind change under the user (a Story becoming a plain folder, a hub becoming a billboard) keeps them where they are and the caption says so until the next navigation (FR-017).
- **The journey control (FR-026, PD-7):** at a root level the entries' list holds one more native button, **last** at Ongoing's root ("Fundamental, the other city: go there") and **first** at Fundamental's root ("Ongoing, the other city: go there"), as the track places the cities; it calls `travelTo`. It is hidden like every other entry and shows as the focused chip, so the baseline's look gains no visible control.
- The back road, breadcrumbs, boundary (`resetKey` the drawn world) and the key selector are unchanged.

### 2.9 The Knowledge window removed; the status kept (FR-022 to FR-025)

- **Removed:** `tree.tsx` (`ProjectState`, `AreaTree`, `Entries`, `describe`), the Knowledge `FloatingWindow`, its rectangle, collapse state and control, its stack slot, the `knowledge` prop of `WorldLayout`, the `.world-knowledge` and Knowledge-only rules of `studio.css`, the sentence "Documents open from the project view…" and their tests' expectations (updated as an approved behavior change, section 7.1). Documents open from the world and the address only (FR-022, AC-022).
- **Kept, in words (FR-024, PD-8):** a new `status.tsx` with (1) an **observation status chip** in the identity chips at the top left, under the connection state, in one polite live region, saying the status **including "current"** (the existing `STATUS_WORDS`: scanning, current, not current with its reason, unavailable with its reason), and (2) the **activity**, rendered in the notes area at the bottom only when the instance reports items (today none), with the existing text bounds. "Possibly out of date" with its reason and "Studio has stopped…" stay in the caption from `statusLines`, the last state staying drawn. `PRESENCE_WORDS` lives here.
- **The arrangement (settled, no longer provisional):** the identity chips and the status chip top left, the breadcrumbs under them, the caption and the focused chip at the bottom, the document window at the right (unchanged rectangle and rules), the terminal clouds and the placeholder as today. The window stack loses the `knowledge` slot. Below 900 CSS pixels the document window keeps the full width.

## 3. Database and persistence

None. Nothing is stored in the browser or the project; the facts are page memory only; Core's reader is read-only; the only writes remain the document window's (FR-025).

## 4. Protocol: the `records` message

Server to page only, over the existing authenticated channel; the page sends nothing new. Paths are project-relative with `/`. `R` is a reason class: `"missing" | "unreadable" | "invalid" | "ambiguous"`.

```text
{ type: "records", status: "unsupported" }
{ type: "records", status: "failed" }
{ type: "records", status: "read", development: boolean,
  versions: [ { path, status: "In Development" | "Released" | { no: R },
                issues:   { open: n } | { open: n, unknownRows: R } | { no: R },
                blockers: { open: n } | { open: n, unknownRows: R } | { no: R } } ],
  stories:  [ { path, stages: [six entries in contract order: term | { no: R }],
                slices: [booleans in list order] | { no: R } } ] }
```

- `open` counts rows whose identity and status are values and whose status is `Open`; `unknownRows` is present when at least one row's identity or status is not a value, carrying the reason class of the first such row in table order (SD-6).
- `stages` are the six C1 rows (`1. Specify` … `6. Reconcile`), each the closed term or its reason class; `slices` are FR-028's states. Story 000 is absent.
- The page ignores a fact whose path is not an observed entry (FR-005).

## 5. User interface

### 5.1 Facts to the existing objects (FR-010 to FR-015)

| Entry | Object drawn | State given to the foundation |
|---|---|---|
| version folder | `headquarters` | none |
| hub, status `In Development` | `version-craft` | `"in-development"` (rocket) |
| hub, status `Released` | `version-craft` | `"released"` (satellite) |
| hub, status a reason, `unsupported`, `failed` or `pending` | **none: the generic billboard** (the page never passes `undefined` to `version-craft`) | — |
| `stories` | `factory` | none |
| Story folder | `construction-site` | the five mandatory rows mapped term for term (`Not Started` → `not-started`, `In Progress` → `in-progress`, `Awaiting Approval` → `awaiting-approval`, `Completed` → `completed`); **`undefined` (tarp) if any of the five is not a value** (SD-5), or the facts are not `read` |
| `000-migration` | `cargo-terminal` | none |
| Story hub | `control-console` | the five floors plus `sandbox` (`Skipped` → absent, the unused socket); **`undefined` when any of the six rows is not a value** (PD-5: drawing the unused socket for an unreadable Sandbox row would claim `Skipped`) |
| `04-reconcile.md` | `acceptance-certificate` | the same five floors as the site, or `undefined` (the foundation's `acceptanceOf` then shows the seal only for `completed`) |
| `03-tasks.md` | `tasks-station` | the parent slices' booleans, or `undefined` (no rows) for a reason, `unsupported`, `failed` or `pending` |
| `01-spec.md`, `02-plan.md`, `02b-sandbox-notes.md`, `03-implementation-log.md` | monument, drafting station, laboratory, journal | none |
| `ISSUES.md` | `notice-board` | `open` when the fact is `{ open }`; `undefined` (a dash) for `unknownRows`, a reason or no facts |
| `RELEASE-BLOCKERS.md` | `warning-beacon` | `"open"` when `open ≥ 1` (even with `unknownRows`); `"clear"` when `{ open: 0 }` with no `unknownRows`; `"unknown"` otherwise |
| `fixes`, a folder in it | `repair-workshop`, `repair-bay` | none |

No `ghost-building` or `launchpad` is ever built (BR-12). Every recognized folder is a folder in behavior (entered by the turn, empty and unknown as in Fundamental); every document object opens its document by its real path (FR-009, FR-013).

### 5.2 Words (FR-016, FR-026, FR-027)

- **Entries' list and focused chip** (`<exact name>, <kind>, <state>`): kinds are "version folder", "version hub", "Stories folder", "Story", "migration Story", "Story hub", "specification", "plan", "Sandbox notes", "task list", "implementation log", "reconciliation", "Issues", "Release Blockers", "fix workspaces", "fix workspace", then the generic kinds of Story `v2/008`. States: a hub "in development (recorded)", "released (recorded)" or "status: no information, <reason>"; a Story and its hub the five stages in order as recorded ("Specify completed, Plan in progress, …") or "no information, <stage>: <reason>", then "Sandbox <term>" (and "N of 5 stages completed" may follow, never alone); a task list "3 of 5 parent slices checked (recorded)", with "row 15 stands for slices 15 to 20" when aggregated, or "no information: <reason>"; Issues "2 open (recorded)" or "count not available: <reason>"; Release Blockers "open: 1 (recorded)", "none open (recorded)" or "unknown: <reason>". The certificate adds "reconciled (recorded)" only for a `Completed` Reconcile row.
- **Reason words:** missing "not recorded", unreadable "cannot be read", invalid "not in the contracted form", ambiguous "recorded more than once", unsupported "this project's methodology version has no record contract", failed "the records could not be read", pending "not read yet".
- **Caption (Ongoing)**, each exactly when its condition holds: `knowledge/ongoing` absent, a link, not a folder, unreadable or not read (Fundamental's wording with the Ongoing path); at Ongoing's root, with facts `read`: "In development: v2." / "Several versions are in development: v2, v3-hotfix." / "No version is recorded in development."; "Status and progress cannot be shown: this project's methodology version has no record contract." (`unsupported`); "The records could not be read: status and progress are not shown." (`failed`); "Status and progress are read under an unfrozen development record contract." (`development`); for a selected entry with no information, its reason; the level-in-view sentences of Fundamental; a kind change under the user. Nothing says "empty" or "0" for an unknown state.

## 6. Cross-cutting requirements

### 6.1 Constitutional invariants

| Invariant | How this plan satisfies it | Where verified |
|---|---|---|
| Local-first | No service, database, account or network beyond the existing local channel | VC-11 |
| Version control independence | No Git anywhere; the existing Studio guard applies to the new server module | VC-11 |
| Methodology authority | Studio reads recorded state only through Core's reader and maps closed terms to drawings; it repeats no methodological reasoning (no inference between stages, no closure rule of its own beyond "Reconcile reads Completed", which is the contract's own derived fact) | VC-02, VC-06, VC-11 |
| Filesystem truth | Objects only for observed entries; non-values never defaulted; failed readings neutral | VC-06, VC-07 |
| Knowledge integrity | Read-only; no write anywhere new | VC-11 |
| Independent versioning | Nothing of the methodology package, ledger or resources changes; FR-029 by declaration only | VC-14 |
| Shared Core | The one reader is Core's; the page and the server share no copy | VC-11 |
| Project isolation | Core's reader reads only inside the root through the existing port | existing Core tests |
| Sandbox isolation | Nothing imports or copies the Sandbox; its bridge is unchanged | VC-11 |
| Distribution integrity | One new shipped module declared; disclosures corrected (6.4) | VC-13 |

### 6.2 Data declaration

Data touched: entry names and paths (already disclosed by the observation), the closed state terms, counts, booleans and reason classes of the contracted records, and the declared-versus-bundled comparison as one boolean. **No project-defined classification exists** (BR-11): none applies. No document text, `Name`, annotation, methodology version string, absolute path or error message reaches the page (NFR-4).

### 6.3 Obligations that do not apply

`PRODUCT_METHODOLOGY.md` is empty: no obligation. No Show-Runner profile is configured (`knowledge/fundamental/show-runners/` absent): no brief and no review. No `Known Behavior` decision applies. Mobile is not touched; persistence is not touched.

### 6.4 Registries, distribution and records

- **Distribution contract (`tools/distribution/contract/`, PD-9):** `inventory.json` gains `lib/studio/dist/server/records.js` (**191 → 192 entries**, `studio` 47 → 48). The count was verified in `inventory.json` on 2026-12-11: 191 entries (`studio` 47, `core` 45, `methodology` 29, `cli` 23, `ws` 17, `node-pty` 9, `agents` 7, `package-metadata-and-legal` 4, `xterm-addon-unicode11` 3, `schemas` 2, `xterm-headless` 2, `xterm-addon-serialize` 2, `documentation` 1), Story `v2/006` having added six record-contract modules (four in Core, two in the methodology package) to the 185 that [technical/distribution.md](../../../../fundamental/technical/distribution.md) still states (that Story is not reconciled); the recorded evidence agrees (`assembly.test.ts` "assembles the 191 declared entries" passed 2026-12-11). The tests that assert 191 (`inventory.test.ts`, `assembly.test.ts`, `publication.test.ts` "files 191") change to 192 with the new entry. `required-disclosures.json`: the `studio-observation` sentence "the project view itself reads no file content" stays true only of the observation, so it is narrowed to the observation, and **one new disclosure `studio-records`** says that Studio reads the project's manifest and, for a methodology version with a record contract, the contracted record documents (version hubs, Story hubs, task lists, registries) through Core's reader, read-only, within 1 MiB each, and shows only their recorded states; the required disclosures go from **16 to 17** (verified), and the tests that assert the observation wording follow: `observation-statement.test.ts` and `documents-statement.test.ts` ("the project view itself reads no file content and writes nothing to the project"). `PLATFORMS.md` is regenerated by its own process only at a release (not in this Story).
- **Page size (NFR-6):** reported at the end of each parent slice that touches the page and at Reconcile (baseline `studio.js` 1,424,234 bytes, `studio.css` 18,346).
- **Issues and Release Blockers:** none registered by this plan. Cited by the verification statement: `Q-007`, `RB-002` (browsers), `Q-013` (hostile terminal output, untouched), `Q-017` (a known failure of the full run). Recorded test evidence to classify, not to fix here: the `tools/distribution` count tests and several older identities recorded `failed` in `tests/status/TEST-STATUS.md` (stale identities from earlier counts), and one renamed clock test identity recorded `failed` whose current identity passed on 2026-12-11.
- **Records:** this Story's hub and, at Reconcile, the version's Stories table; Story `v2/006` already holds its pointer.

## 7. Verification

### 7.1 Automated verification contracts

| ID | Layer | Location | What it establishes |
|---|---|---|---|
| VC-01 | unit | `packages/core/test/records-documents.test.ts`, `records-project.test.ts` (additions only) | `slices` in list order (1, 2 and 4 checked of five gives true, true, false, true with counts 3 of 5); sub-slices change nothing; missing, ambiguous, invalid and no-text readings give no slices and never a partial list; existing assertions untouched and passing; no new read (a counting fake port reads the same documents as before) |
| VC-02 | unit | `apps/studio/test/records.test.ts` (new; fake reader and scheduler) | the triggers (relevant and irrelevant paths, `state`, `area`, `clear`, depth seven ignored), the periodic read, suspension while `unavailable`, coalescing (a burst of 50 triggers during a read: one in flight, one pending, two reads), dedupe, `failed` on a throw, `unsupported`, `development` against a bundled version (greater, equal, smaller, unreadable), Story 000 dropped, **a hub with a distinctive `Name` and annotations: neither appears in any message**, nothing sent after dispose |
| VC-03 | integration | `apps/studio/test/records-delivery.test.ts` (new; a real instance on a temp project, the existing client helpers) | a client receives `hello`, the observation's `state`, then `records`; an edited hub's stage changes the next `records`; a new client gets the current `records` at once; manifests `2.2.0`, `2.1.0` and none give `read` (with `development`), `unsupported`, `unsupported`; nothing in any message but section 4's fields; the observation's messages are byte-for-byte what they were without the module |
| VC-04 | measurement | `apps/studio/test/records-measurement.test.ts` (new) | on a synthetic 200-Story `2.2.0` project: one reading's duration, the message size, the burst behavior and the time from a hub edit to the page's `records` message; prints `RECORDS-MEASUREMENT`; fails only at freeze-level values (a reading over 10 s or a message over 1 MiB), like `city-measurement` |
| VC-05 | unit | `apps/studio/test/page/facts.test.ts` (new) | every field validated against its closed set; a malformed message keeps the previous facts; `pending` before any; the reducer is total |
| VC-06 | unit | `apps/studio/test/page/ongoing.test.ts` (new; model fixtures) | **the recognition table** with AC-007's whole fixture list; hub first in a version folder; section 5.1 row by row including every neutral case and SD-5, PD-5; the 15-row words; section 5.2's words and captions, each present exactly when its condition holds (AC-027); generic Ongoing entries equal to the same shapes in Fundamental (AC-004); a planted throwing recognizer gives a generic entry |
| VC-07 | unit | `apps/studio/test/page/city.test.ts` (extended; existing tests unchanged) | `worldOf` for both cities; the opening-city decision; `follow` per city; a failed or unsupported fact turning objects neutral at adoption with no earlier value kept; late facts; a level deleted under the user |
| VC-08 | component | `apps/studio/test/page/world/additions.test.tsx` (extended) | `start`, `reset(city)` and `travelTo` by direct calls with a fake animator (at once under reduced motion); `checklistRows` (14, 15, 16, 20 slices; the aggregated row ticked only when all its slices are); the station rendered statically at 0 (neutral), 1, 5, 6, 14, 15 and 16 rows in both themes and four seasons: the row count, no overlapping sockets, the frame, board, hard hat and colors identical to today's at five rows |
| VC-09 | component | `apps/studio/test/page/world/objects.test.ts` (existing) | every other object unchanged; only the station's expectations change, for its rows (AC-008) |
| VC-10 | component | `apps/studio/test/page/world-layout.test.tsx` (updated) | no Knowledge window, control or sentence; the status chip says "current" and the other states in one polite region; activity shown only when reported; "Studio has stopped" and "Possibly out of date" kept with the last state; the document window, clouds and chips as before |
| VC-11 | guard | `apps/studio/test/boundary.test.ts` (extended) | `ongoing.ts` is the one page source naming Ongoing's reserved names and `knowledge/ongoing` (with `server/records.ts` on the server), and no foundation file names any; the page modules' imports (React, `observation`, `facts`, `status`, each other, the foundation's entry); no storage, network, location, timer, inline style, Sandbox, HTML string or send in them; the page never builds `ghost-building` or `launchpad`; no `hose`, `pipe` or `gauge` in the page or foundation; no Knowledge-window remnant (`ProjectState`, `world-knowledge`, "Expand Knowledge", the old sentence) in the page sources **and the built page**; `server/records.ts` imports only `@rdd-toolkit/core`'s entry and its own types, no `node:fs`; no new route; the page inventory lists the new modules and not `tree.tsx`; a planted sample for each new rule |
| VC-12 | regression | the existing suites, unchanged | observation (server, delivery, real, performance), documents, terminals, theme and clock, CSP and page bundle (one script, one stylesheet, no inline style, size printed) (AC-023, AC-025, AC-034) |
| VC-13 | contract | `tools/distribution/test/` (updated) | the 192 entries, the 17 disclosures, the exclusion of `test/fixtures/` |
| VC-14 | inspection | the Story's diff | no change under `packages/methodology/` (ledger, manifest, resources, contracts), in the update path or in `rdd validate`'s code; the existing methodology and validation tests pass |

Two pre-implementation corrections are **approved behavior changes** of existing tests, not weakened tests: the Knowledge window's expectations (FR-022) and the station's neutral and row expectations (D-8).

### 7.2 Commands and gates

Affected workspaces: `packages/core`, `apps/studio` (and their dependents `apps/cli`, `tools/distribution`). Per parent slice: `npm run typecheck`, `npm run lint`, then `npm test -- --workspace <ws> -- <files>` for the slice's VC; the Onion of `tests/README.md` before each commit (Ring 0 `npm test -- --affected`). **The full `npm test` runs only on the Product Owner's explicit authorization** (NFR-2). The fixture script is run by hand only.

### 7.3 By-hand scenarios (Product Owner, on the synthetic project)

The fixture `apps/studio/test/fixtures/ongoing-fixture.mjs` (test-only, not shipped, not run by any automated test) initializes a **new, empty or absent** directory with the built CLI (it refuses a non-empty one, as `city-fixture.mjs` does, so it can never touch a real project) and then, deliberately and saying so, sets that disposable project's manifest to `2.2.0` for development only (2.4.5); with `--no-contract` it keeps the bundled version. It writes `v1` (Released) and `v2` (In Development) with registries (2 open Issues of 5; one open Release Blocker in `v2`, none in `v1`), Stories in every stage combination (including a non-monotonic one), a Story with 5 parent slices (1, 2, 4 checked, with sub-slices), one with 20, one with a broken hub, one with an invalid task list, `000-migration`, a `fixes/` with two bays, a stray `scratch/` folder, and a small Fundamental city. The browser used is recorded (`Q-007`, `RB-002`).

#### SC-001: Two cities and the journey [Happy Path]
- **Target Surface:** Studio's page in the Product Owner's browser, pointer and keyboard.
- **Precondition:** The synthetic `2.2.0` project; Studio started; no document open.
- **Steps:**
  1. Load the page and wait for the observation to be current.
  2. At Ongoing's root, read the sign and the objects; enter `v2`, then `stories`, then a Story; open its `01-spec.md` and its hub.
  3. Return to the root by the breadcrumbs; push past the root's end with the wheel until the journey runs; in Fundamental open a billboard.
  4. With the keyboard only: Tab to the entries' list, move to the control named for the other city, press Enter; then reload the page.
- **Expected Result (Pass/Fail Oracle):** Studio opens at Ongoing's root with the "ONGOING" sign and `knowledge/ongoing`; `v1` and `v2` are headquarters, `v2.md` a rocket first in `v2` and `v1.md` a satellite first in `v1`; `stories` is a factory, Stories are construction sites, the document objects are those of FR-007, `scratch` a generic skyscraper; each opened document appears in the document window; the first breadcrumb chip says "Ongoing", then "Fundamental" after the journey; the journey runs only from the root after the deliberate push and by the keyboard control; after the reload the page is at Ongoing's root with the open document restored; the caption says "In development: v2." and that the records are read under an unfrozen development record contract.

#### SC-002: Recorded states, truthfully [Happy Path]
- **Target Surface:** Studio's page, the objects and their words (focused chips).
- **Precondition:** As SC-001.
- **Steps:**
  1. In `v2/stories`, focus each Story in the entries' list and read its chip; look at the sites.
  2. Enter the five-slice Story and the twenty-slice Story; look at each checklist station and read its chip; look at the console and the certificate.
  3. In `v1` and `v2`, look at the notice boards and the beacons and read their chips.
- **Expected Result (Pass/Fail Oracle):** every floor shows its own recorded row (the non-monotonic Story included), the Sandbox is no floor and the console shows its recorded term; the certificate is sealed only for a `Completed` Reconcile; the five-slice station shows rows 1, 2 and 4 ticked and "3 of 5 parent slices checked (recorded)"; the twenty-slice station shows 15 legible rows whose 15th stands for slices 15 to 20 and is ticked only if all six are; notice boards show 2 and the counts of `v1`; `v2`'s beacon is open and `v1`'s clear; no chip says "verified" or "approved"; the look matches the baseline's objects.

#### SC-003: Live changes with the user in place [Edge Case]
- **Target Surface:** Studio's page while the project is edited from a terminal.
- **Precondition:** As SC-001; the user is inside `v2/stories` with a Story selected.
- **Steps:**
  1. Change a Story's `4. Tasks` row to `Completed` in its hub; add a Story folder with a hub; delete another Story folder.
  2. Change `v2.md`'s `Status` to `Released`, then back to `In Development`.
  3. Add an `Open` row to `ISSUES.md`; change the open Release Blocker to `Resolved`.
  4. While a turn runs (entering a folder), make one more hub edit; then delete the Story folder the user is inside.
- **Expected Result (Pass/Fail Oracle):** each change shows without a reload or action, adopted only at rest (the running turn is not interrupted); the floor is finished, the new site appears with no information and then its floors, the deleted site goes; `v2.md` becomes the satellite and the rocket again at rest with no launch or other animation; the board's count rises by one and the beacon turns clear; the selection and the place of the entry in view are kept; deleting the level the user is in turns them to `stories` with a sentence until the next navigation; the reaction time is within the bound approved in PD-10 (noted, not timed precisely).

#### SC-004: A record that cannot be read [Edge Case]
- **Target Surface:** Studio's page, the objects and words of the affected records only.
- **Precondition:** As SC-002; the user at `v2/stories`.
- **Steps:**
  1. Look at the Story with the broken hub and the one with the invalid task list; read their chips.
  2. Break a working Story's hub (duplicate its `## Stages` section); break `v2.md`'s `Status` (`Status: Shipping`); add a row with an invalid status to `RELEASE-BLOCKERS.md` after setting every blocker to `Resolved`.
  3. Repair each edit.
- **Expected Result (Pass/Fail Oracle):** the broken-hub Story is a tarp-wrapped scaffold and its console neutral, with the stage and the reason in words; the invalid task list's station has **no rows** and says why (never unchecked rows, never zero); after step 2 the edited Story turns neutral at rest with no earlier floor kept, `v2.md` is an ordinary billboard (neither rocket nor satellite) whose chip says the status cannot be read, and the beacon is unknown; nothing else changes; after step 3 every object takes its recorded state again.

#### SC-005: Interrupted view and recovery [Offline]
- **Target Surface:** Studio's page with Studio stopped and restarted.
- **Precondition:** As SC-001, inside a Story with states drawn.
- **Steps:**
  1. Stop Studio (Ctrl+C in its terminal).
  2. Look at the chips and the caption; navigate within the drawn levels.
  3. Start Studio again and open the new address; then use the reduced-motion setting of the system and enter and leave a folder and make the journey.
- **Expected Result (Pass/Fail Oracle):** after the stop the connection chip says Studio has stopped, the caption says the view is the last reported state and not live, and every object keeps its last state, record states included (SC-005 is not a failed reading); after the restart the status chip says current and the states are those of the disk; under reduced motion every turn and the journey end in one step and the factory's smoke and the beacon's lamp stay still.

#### SC-006: No record contract, no Ongoing, no window [Guard]
- **Target Surface:** Studio's page on two more synthetic projects.
- **Precondition:** (a) the fixture made with `--no-contract` (bundled `2.1.0`); (b) a copy of it with `knowledge/ongoing` removed.
- **Steps:**
  1. Open (a); walk Ongoing to a Story and focus its objects; look for any Knowledge window or control.
  2. Open (b); make the journey from Fundamental's root toward Ongoing.
- **Expected Result (Pass/Fail Oracle):** in (a) the whole structure stands (headquarters, factory, tarp-wrapped sites, document objects, stations without rows, dashes on the boards, unknown beacons, every hub an ordinary billboard), the caption says status and progress cannot be shown because the project's methodology version has no record contract, and no rocket, satellite, ghost building, launchpad or Knowledge window exists anywhere; in (b) Studio opens at Fundamental's root, and the journey reaches open country with "No Ongoing city: knowledge/ongoing is absent." and no object.

### 7.4 Traceability

| AC (FR) | Verification |
|---|---|
| AC-001 (FR-001) | VC-07, VC-08 (`travelTo`), SC-001 |
| AC-002 (FR-002) | VC-07, SC-001, SC-006 |
| AC-003 (FR-003) | VC-06, VC-07, SC-006 |
| AC-004 (FR-004) | VC-06, VC-07, SC-001 |
| AC-005 (FR-005) | VC-06, VC-07, VC-11, SC-003 |
| AC-006 (FR-006) | VC-06, VC-07, SC-001 |
| AC-007 (FR-007) | VC-06, VC-11 |
| AC-008 (FR-008) | VC-08, VC-09, VC-11 |
| AC-009 (FR-009) | VC-06, SC-001 |
| AC-010 (FR-010) | VC-06, SC-001 |
| AC-011 (FR-011) | VC-06, SC-003, SC-004 |
| AC-012 (FR-012) | VC-06, SC-002 |
| AC-013 (FR-013) | VC-06, VC-08, SC-002, SC-004 |
| AC-014 (FR-014) | VC-02, VC-06, SC-002, SC-003 |
| AC-015 (FR-015) | VC-02, VC-06, SC-004, SC-006 |
| AC-016 (FR-016) | VC-06, SC-002 |
| AC-017 (FR-017) | VC-03, VC-07, SC-003 |
| AC-018 (FR-018) | VC-07, SC-003 |
| AC-019 (FR-019) | VC-02, VC-03, VC-11 |
| AC-020 (FR-020) | VC-01 (existing cases), VC-02, VC-03, SC-006 |
| AC-021 (FR-021) | VC-02, VC-05, VC-07, SC-004, SC-005 |
| AC-022 (FR-022) | VC-10, VC-11, SC-006 |
| AC-023 (FR-023) | VC-03, VC-12 |
| AC-024 (FR-024) | VC-10, SC-005 |
| AC-025 (FR-025) | VC-10, VC-12, SC-001 |
| AC-026 (FR-026) | VC-07, VC-08, SC-001, SC-005 |
| AC-027 (FR-027) | VC-06, SC-001, SC-006 |
| AC-028 (BR-5, BR-12, BR-13) | VC-11, SC-006 |
| AC-029 (NFR-1) | VC-11, the page inventory, inspection |
| AC-030 (NFR-2) | this plan; VC-11 (no browser driver or DOM library added) |
| AC-031 (NFR-3) | VC-02, VC-04 |
| AC-032 (NFR-4) | VC-02, VC-03, VC-11 |
| AC-033 (NFR-5) | VC-08, VC-09, SC-005 |
| AC-034 (NFR-6, NFR-7) | VC-12, VC-07 (a throwing object), page size report |
| AC-035 (NFR-8) | the verification statement at Reconcile |
| AC-036 (FR-028) | VC-01 |
| AC-037 (FR-029) | section 2.4, VC-02, VC-03, VC-13, VC-14 |

## 8. Delivery boundaries (for `/rdd-tasks`)

A suggested order; `/rdd-tasks` decides the slices.

1. **Core: parent slice states** (FR-028): VC-01. Backend only.
2. **Records reach the page** (FR-019 to FR-021, FR-029 marking, NFR-3, NFR-4): `server/records.ts`, `run.ts` wiring, `facts.ts`, the `connection.ts` route, the distribution contract (6.4): VC-02 to VC-05, VC-13. Nothing visible changes yet.
3. **The Ongoing city and the journey** (FR-001 to FR-009, FR-026): the two-city `city.ts`, `ongoing.ts` recognition, the foundation's navigation additions, the journey control, the opening city: VC-06 (recognition), VC-07, VC-08 (navigation), VC-11. Unlocks SC-001.
4. **Recorded states on the objects** (FR-010 to FR-018, FR-027): the mapping, the words, the station's dynamic rows: VC-06, VC-08 (station), VC-09. Unlocks SC-002, SC-003, SC-004.
5. **The Knowledge window removed and the status kept** (FR-022 to FR-025), the fixture script, the measurement and the page size: VC-10, VC-11, VC-12, VC-04. Unlocks SC-005, SC-006.

## 9. Risks and mitigations

- **Two cities in `useNavigation` have never run in Studio** (only in the Sandbox). An empty root level for a city that cannot be drawn is the open country's own track (`trackOf(0)`); the journey to and from it is covered by VC-08 by direct calls and SC-006 by hand. *Mitigation:* the hook's two-city behavior is the baseline's, unchanged; only optional additions.
- **Continuity across two cities:** `follow` is applied only to the city in view; the other city keeps index memories (the known limit of Story `v2/008`: it comes back near, not exactly).
- **Read cost and freshness on large projects:** a 200-Story reading opens about 400 small files plus the manifest. *Mitigation:* coalescing, dedupe, suspension while unavailable, the 20 s period only; VC-04 measures; the measurement is reported, not guaranteed.
- **Spurious re-reads** from edits of other Story documents (the relevance rule is path depth, not document name, so that Studio names no contracted document): bounded by coalescing; measured.
- **The station at 15 rows:** scaled sockets and ticks may look thin. *Mitigation:* VC-08 asserts no overlap and the same look at five rows; SC-002 checks legibility by hand. A Sandbox look is possible but not recommended (below).
- **Distribution tests already recorded failing** (stale identities and counts): classify before changing; update counts only with the new module (6.4).
- **An unfrozen version declared in a real project's manifest** would collide with the official version when it is frozen (2.4.2). *Mitigation:* Story 009 uses only disposable synthetic projects for it and edits no real project's manifest; the real-project loop is left to the separate Story of 2.4.4, which records development state without taking an official version's number.
- **The real-project loop is not delivered by Story 009** (2.4.3). *Mitigation:* stated in the plan and the hub, with the dependency on Story `v2/001` and the recommended separate Story; Story 009's own verification does not depend on either.
- **Bundled version unavailable at runtime:** `development` is then always `true`; said in words; never silent.

**Sandbox: not recommended, and skipped by the Product Owner on 2026-12-11.** No new visual design exists: every object is the foundation's, and the one drawing change (the station's rows) is a data-driven generalization checked by static render at every count and by SC-002. The Product Owner may still ask for a Sandbox look at the 1-to-15-row station before `/rdd-tasks` (SD-10); if so it would be a small case in `apps/sandbox/` drawing the station from the foundation, and its outcome recorded before Tasks.

## 10. Plan decisions for the Product Owner's approval

All approved by the Product Owner on 2026-12-11: PD-1, PD-2, PD-4 to PD-8, PD-10, PD-11 and PD-12 as written in revision 1, then PD-3 (revised) and PD-9 (corrected count) in revision 2.

- **PD-1 (module layout, approved):** `city.ts` becomes the one mapping of both cities; new pure page modules `ongoing.ts` (recognition, facts to states, words), `facts.ts` (the `records` reducer) and `status.tsx` (status chip, activity, `PRESENCE_WORDS`); `tree.tsx` is removed; one new server module `server/records.ts`.
- **PD-2 (when records are read, approved):** at start; after a relevant published observation message (path depth rule, `state`, `area`, `clear`); every 20 s; never while the observation is `unavailable`; coalesced (one in flight, one pending); sent only when changed; sent on connection after the observation's state.
- **PD-3 (FR-029, revised, approved):** Story 009 meets FR-029 with **disposable synthetic projects only** that declare `2.2.0` (2.4.5), never a real project's manifest (2.4.2); Studio has no switch (option B withdrawn: it would not move the methodology to a project). The Product Owner's real-project loop is **not** added to Story 009: running the local Toolkit and Studio and applying Toolkit changes are already supported; ClutchBook's onboarding belongs to Story `v2/001` and the ClutchBook integration; applying development methodology to a real project, its record states and the return to the official line need **a separate Story, recommended for registration** ("Development methodology channel", 2.4.4).
- **PD-4 (FR-028 shape, approved):** `TasksReading.slices`, a sibling of the unchanged `progress`.
- **PD-5 (console, approved):** neutral when any of the six rows (the Sandbox's included) is not a value; the site and the certificate depend only on the five mandatory rows.
- **PD-6 (station, approved):** the aggregation in the foundation (`checklistRows`), rows scaled by `min(1, pitch / 12.8)`, neutral with no rows.
- **PD-7 (journey control, approved):** an extra entry of the entries' list at each root, hidden until focused like every entry; no new visible control.
- **PD-8 (status, approved):** an observation status chip under the connection state, saying "current" too; activity in the notes area only when reported.
- **PD-9 (distribution, corrected, approved):** one new shipped module, **191 → 192 entries** (`studio` 47 → 48, verified against the actual inventory), and the disclosure changes of 6.4 (16 → 17 disclosures). Revision 1's "185 → 186" was wrong: it took the count from Fundamental, which predates Story `v2/006`.
- **PD-10 (freshness bound, NFR-3, approved):** a record edit reaches a connected page within the observation's worst case for that edit (with working notifications about 1.25 s: a hint waits at most 1 s, a flush 250 ms; without them the observation's disclosed 30 s) **plus at most two reading durations** (one possibly in flight, one for the edit), with a measured target of **at most 3 s** for a 200-Story project on the Product Owner's machine when notifications work; no bound while the user keeps interacting. The spec's "plus one read" is met when no reading is in flight; the second reading is the cost of coalescing without cancelling (Core's reader has no cancellation and is not changed for it).
- **PD-11 (opening city, approved):** decided on the first adoption of a state that shows a tree, through the foundation's `reset("fundamental")`.
- **PD-12 (words, approved):** the kind, state, reason and caption wording of section 5.2, final wording settled at implementation within those meanings; the methodology version itself is never shown.

## 11. Fundamental knowledge to update at Reconcile

`product/visual-world.md` and `technical/visual-world.md` (two cities; the recognition table and bound states; the journey and its control; the station's rows; the arrangement no longer provisional; the Limits and the open point about an unknown version settled; supersessions listed in spec section 11), `product/studio.md` and `technical/studio.md` (the records delivery and message, the Knowledge window removed, the status chip, the disclosure), `technical/distribution.md` (192 entries, the 17 disclosures, coordinated with Story `v2/006`'s own reconciliation of its six entries), and a home for Core's record reader and its per-slice states if Story `v2/006` has not yet given it one (a pointer, not a duplicate).

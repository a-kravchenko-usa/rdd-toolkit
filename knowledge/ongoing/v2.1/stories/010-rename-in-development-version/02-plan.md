# 010-rename-in-development-version — Technical Plan

Status: **Approved** by the Product Owner on 2026-12-19, including the refinement of section 11. The plan was approved earlier the same day subject to the clarifications of section 10; the Sandbox decisions of section 11 revise the passages marked *(refined)*, and the earlier approval does not cover them. Input: the approved [01-spec.md](./01-spec.md) (all of section 12 incorporated), [research-notes.md](./research-notes.md). Nothing in this plan has been implemented; paths named below were inspected on 2026-12-19. This plan does not change the approved requirements.

**Mode:** initial planning. **Show-Runners:** none are configured (`knowledge/fundamental/show-runners/` does not exist), so there is no brief to present and no independent Show-Runner review applies. **Known Behavior:** none in `v3/ISSUES.md` applies to the scope. **New Issue registered:** `Q-042` (a Sandbox registry limitation that matters for the later dogfooding rename; section 8).

## 0. Classification and shape

The Story has two different surfaces, planned with different layers (`TEST_METHODOLOGY.md` §1):

| Surface | Class | Layers | E2E budget |
|---|---|---|---|
| The command `/rdd-rename-version`: a Skill that an agent follows, plus methodology text | Methodology resource (no executable engine; its behavior is the project tree it leaves) | Static guards on the Skill and the methodology text; a deterministic **outcome oracle** on disposable fixture projects (section 6.2); real-agent runs only when the Product Owner asks for them | none (no UI) |
| Distribution (new methodology version, manifest, ledger, rule and contract sets, inventory, adapters) | Pure engine / backend utility | Typecheck, unit, integration, guard | 0 |
| Studio: the pencil, the compact Rename Version form, the dispatch | User-facing feature / multi-step flow | Typecheck, unit, component, and browser scenarios | **3 to 6 for the whole Story**; this plan uses 5 |

**Decisions made in this plan (to be approved with it).** They resolve how, not what.

- **P-1 The compact form is a variant of the existing letter, not a second dispatch path.** The pencil opens the same `Draft` (`openDraft`) through the same controller (`CommandsController.open`, `edit`, `dispatch`), the same preview, blockers, agent preselection (`preselectedAgent`), refusal words and flight, with command `rdd-rename-version` and a `version` target. `Letter`/`PaperComposer` render a compact body for that command: one single-line field for the new name, **Rename** and **Cancel**, and the existing "Who runs it" choice only when `draft.agent === null` with two or more agents offered. The destination is always `new`; model and effort stay `null` (the agent's defaults); no "Where it runs", conversation list or exact-command panel is shown. This realizes OQ-2 (option B) with no setting and no new session infrastructure.
- **P-2 The prompt sent is exactly `<source> to <target>`.** The draft's text is the fixed prefix `<source> to ` followed by what the user typed in the field; the field shows only the name part. The prefix is built from the version folder name of the pencil's version, never typed by the user. Source and target are therefore explicit for the Skill (FR-002, FR-024) and the server sends the text byte for byte as for every command.
- **P-3 Blank is a page rule only for emptiness.** The form refuses an empty name part (`textWords`/`blocker` of the presentation composer gain the rename-specific blank rule). The page applies no naming rule; the server's existing `needsText`/`isBlank` check cannot see an empty name (the prefix makes the text non-blank), so the Skill's refusal (FR-003a) is the authority for a missing target, and the page rule is a convenience.
- **P-4 The pencil is an optional capability of the world.** It is drawn only when the consumer supplies the `action` handler (as the Release pill is), so a consumer without it (Landing) shows none. Its availability words come from the existing `actionUnavailable` handler.
- **P-5 The command's rules live only in the Skill text.** No code anywhere implements renaming, classification of references or the naming rule (NFR-4; constitution §6 *Methodology authority*). The verification oracle (section 6.2) is test support that judges an outcome; it is not a reference executor and is never shipped.
- **P-6 Delivery of the methodology resources is split from the rest and gated.** The development copies (`.claude/skills/rdd-rename-version/SKILL.md`, `DEVELOPMENT_METHODOLOGY.md`, `AGENTS.md`) change in the first slice. Bundling them as methodology `2.3.0` (manifest, ledger identity, update location set, rule and contract sets, inventory, pinned fixtures) is a separate, **gated** slice that waits for the Product Owner's approval of the candidate's identities (spec A-1; precedent: Story `v2/006`, slice 5, where `2.2.0` was developed unfrozen and frozen on approval). Until then the repository still bundles frozen `2.2.0`, and no resource of `2.2.0` and no historical fixture is touched.
- **P-7 Interruption is determined from the filesystem, with no state of its own** (section 1.4); the `Formerly` record is read only as a consistency check.
- **P-8 Real-agent verification is a Product Owner request, not an automatic gate** (`AGENTS.md` §7: dedicated real-world tests require explicit PO requests). The plan prepares for it (the fixture can be materialized and the oracle applied) and asks the PO for a yes or no now (section 9).

## 1. Architectural and domain changes

### 1.1 Module map

| Area | Where | Change |
|---|---|---|
| The Skill | `.claude/skills/rdd-rename-version/SKILL.md` (development copy); later `packages/methodology/resources/_claude/skills/rdd-rename-version/SKILL.md.resource` (bundle) | New |
| Methodology text | `DEVELOPMENT_METHODOLOGY.md` §1 (Version Control Hub: the optional `Formerly` field), §6 (new operation; Version Operation Boundaries), §5 mention if needed; `AGENTS.md` (constitution, narrowly, section 1.6); the distributed copies at the freeze | Edit |
| Command contract | `packages/agents/src/command-contract.ts` | `COMMAND_IDS` gains `rdd-rename-version`; `COMMAND_TARGETS["rdd-rename-version"] = ["version"]` |
| Presentation: composer | `packages/presentation/src/commands/composer.ts`, `Letter.tsx`, `PaperComposer.tsx`, new `RenameForm.tsx`, `paper.css`/`board.css` as needed, `types.ts` unchanged | Prefill, blank rule and words for the rename; compact body |
| Presentation: world *(refined)* | `packages/presentation/src/world/shortcuts.ts` (a pure `renameRequestOf`), `ShortcutButton.tsx` (per-entry pencil in the list), `CityWorld.tsx` (a native button laid over the pencil plate; handler wiring), `packages/presentation/src/foundation/objects/padRocket.tsx` (the pencil plate drawn beside the version name's label, sharing its helper), `index.ts` exports, `CONTRACTS.md` | New optional capability |
| Studio page | `apps/studio/src/page/WorldLayout.tsx` (no new handler: `action` already opens any `ActionRequest`), `commands/CommandLayer.tsx` (no release notice for this command) | Verify; minimal or no change |
| Studio server | `apps/studio/src/server/commands.ts`, `commands-protocol.ts` | **No change** expected: the `version` target's status re-check, availability per integration and dispatch are generic over `COMMAND_IDS`/`COMMAND_TARGETS`; verified by tests |
| Agent adapters | `packages/agents` (Claude Code, Codex) | No per-command code: the prompt is composed from the recorded Skill path; availability follows the recorded resources |
| Sandbox *(refined)* | `apps/sandbox/src/experiments/v2.1/010-rename-in-development-version/` (`index.tsx`, `RenameForm.tsx`, `case.css`), the Two cities case (an opt-in `rename` option) and the shared persistent layer (an optional `rename` slot), all inside the Sandbox root | New case (section 4.3) |
| Verification support | `tools/methodology/test/` (`rename-fixture.ts`, `rename-oracle.ts`, guard test) | New test-only helpers |
| Distribution (gated slice) | `packages/methodology/` (resources, `manifest.json`, `version-ledger.json`, `update-location-record.json`, `src/records/contracts.ts`, `src/structure/rule-sets.ts`), `packages/core/src/initialization/initial-version.ts`, `tools/distribution/contract/inventory.json`, pinned tests and fixtures | See section 1.7 |
| Knowledge | Fundamental (at Reconcile) and public Documentation (Implement and Reconcile) | Section 5.3 |

### 1.2 The Skill: structure and rules

The Skill follows the conventions of the neighbouring version Skills (`rdd-register-version`, `rdd-release-version`): frontmatter `name: rdd-rename-version`, a one-line description, numbered sections, links to the Development Methodology's anchors rather than restated rules, the record-contract self-validation sentence. Its sections, in order:

1. **Resolve input (read-only).**
   - Parse the free-form prompt. Accepted shapes: `<target>`; `<source> to <target>`; the same with leading words (`rename`, `rename version`, `rename <source> to <target>`). A name is a run of non-whitespace characters. Exactly one `to` separating two names makes the first the source and the second the target. One name is the target. Two names without `to`, more than two, or text that is not a name at all is ambiguous: refuse and ask. The target is never defaulted or suggested.
   - Enumerate `knowledge/ongoing/` (non-hidden directories) and read each hub's `Status` (C2). Source: the explicit name, else the sole `In Development` version. Refuse as the spec's FR-003 lists (missing target; several active and no source; none active; source missing or not `In Development`; target exists; naming rule; ambiguity) and the preflight conditions (1.3).
   - No question is asked when source and target are unambiguous and the preflight holds (FR-004).
2. **Preflight (read-only, complete before the first write).** Section 1.3.
3. **Recovery detection (read-only).** Section 1.4. It runs when the source is absent or both names exist, before refusing, so that a partly performed rename is not mistaken for a plain refusal.
4. **Perform** in the fixed order of section 1.5.
5. **Verify and report.** Section 1.6.
6. **Boundaries.** The Version Operation Boundaries, restated by reference, with the one stated exception for Fundamental (structural reference repair only). No Git, no tests, no production code, no regeneration of `tests/status/TEST-STATUS.md`, nothing outside the write set.

### 1.3 Preflight checks (all before the first write; any failure is a refusal that writes nothing)

1. The source hub `<source>/<source>.md` is a readable regular file and its `Status` reads `In Development` under C2 (an unreadable, missing, invalid or ambiguous status refuses; nothing is inferred).
2. **Target naming (BR-3)**, checked in this order, with the failing rule named in the refusal: non-empty; not `.` or `..`; no `/`, `\` or control character; no leading `.`; no whitespace, `[`, `]`, `(`, `)`, `<`, `>`, `#`, `?` or `%`; not equal to the source ignoring case; not equal ignoring case to any entry of `knowledge/ongoing/` (versions, hidden entries, stray files); not making a required entry collide (`ISSUES`, `RELEASE-BLOCKERS`, `stories`, `fixes` compared ignoring case, as the validator's `layout-rule-collision` does) and at most 255 bytes of UTF-8.
3. The Story 000 migration lock `knowledge/ongoing/.000-migration.lock/` does not exist.
4. Sandbox: locate the project-defined Sandbox root from `AGENTS.md`. If there is a root, find directories named exactly `<source>` under it, excluding `node_modules`, `dist` and hidden directories. None: nothing to move. Exactly one: it will be moved, and a sibling named `<target>` (ignoring case) must not exist. More than one: refuse (ambiguous).
5. Every Markdown document of the write set (section 1.5, step 5) is a regular file, not a symbolic link, valid UTF-8 and at most 1 MiB; a document that is not is **refused before mutation** when it holds a candidate reference that cannot be examined, and is otherwise reported as not examined. (One rule, so no case is left silently skipped.)
6. Distributed development: when the project records an Orchestrator or shared-branch convention and freshness cannot be established, ask (FR-017); solo projects are not asked.

### 1.4 Interruption and recovery (lightweight; no new state)

No journal, manifest, lock, marker or temporary file is created. A re-invocation inspects, read-only:

| Observation | Meaning | Action |
|---|---|---|
| `<source>/` exists, `<target>` entry absent | Nothing done | Normal path (preflight, then perform) |
| `<source>/` absent, `<target>/` absent | Source does not exist | Refuse (FR-003d) |
| `<source>/` absent, `<target>/` exists | Possibly done or interrupted, **or an unrelated existing version** | Recovery only if the request named **both** versions explicitly and the evidence below ties `<target>/` to `<source>` unambiguously; otherwise refuse as in the rows above and, when in doubt, stop and report |
| `<source>/` **and** `<target>/` exist | Cannot be told apart from a conflict | Refuse as "target exists"; if the target also holds files named after the source (for example `<source>.md` inside it), say so as a possible partial state and **stop** |

Evidence of unfinished work under `<target>/`, from the filesystem and the records only: (a) the hub is still named `<source>.md` (or `<target>.md` is absent); (b) the hub's first heading is not `# Version <target>`, or a registry's title is not `<target>`-named; (c) the Sandbox directory `<source>` still exists with no `<target>` sibling; (d) a structural reference in the write set resolves at the same relative path under `<target>/` but is written against `<source>` (so it dangles now and would resolve after repair).

A compatible structure of `<target>/` (the required members, an `In Development` hub) is **never sufficient by itself**: an unrelated existing version has the same structure, and it is never modified on the assumption that it is a partial rename. Recovery needs the source and target both explicit in the request (a lone name is never recovered) and at least one item of the evidence above that **relates `<target>/` to `<source>` specifically** — (a) a hub still named `<source>.md`, (c) the Sandbox directory `<source>` still present, or (d) references written against `<source>` that resolve under `<target>/` at the same relative paths; item (b) and a `Formerly` entry naming `<source>` support these but never suffice. If the relationship cannot be established confidently, the Skill stops without a further change and reports. The remaining work is **unambiguous** only when `<target>/` holds the version's required members (`<target>.md` or `<source>.md`, `ISSUES.md`, `RELEASE-BLOCKERS.md`, `stories/`), the hub reads `In Development`, and each piece of remaining work is one of the idempotent steps below. Then the Skill performs exactly the missing steps (each step re-reads before it writes and writes nothing already done). If `<target>/` is incomplete, its hub status is not `In Development`, evidence points two ways, or there is none, it **stops, changes nothing, and reports** the partial state and the human intervention required. The `Formerly` record is read to say what it shows, never to decide that a rename happened or is finished.

### 1.5 The steps, in order (each idempotent and independently observable)

1. Rename the directory `knowledge/ongoing/<source>/` to `knowledge/ongoing/<target>/` (one filesystem rename).
2. Rename the hub `<source>.md` to `<target>.md` inside it.
3. Move the Sandbox case directory (section 1.3 item 4), if any, to its `<target>` name.
4. Rewrite the hub's title to `# Version <target>`, the registries' titles to name `<target>` (their existing form `# Issues — <version>` and `# Release Blockers — <version>`), and write the `Formerly` field (section 1.8).
5. Repair structural references (section 1.7) in every Markdown document under `knowledge/` that holds one, including the renamed version's own documents, other `In Development` and `Released` versions and Fundamental.

Steps 1 to 3 are single filesystem renames; steps 4 and 5 are per-document edits that find nothing to do when repeated. This ordering makes each partial state recognizable by the evidence of 1.4.

### 1.6 Verify and report

After step 5 the Skill re-reads and checks: `<source>/` is absent; `<target>/` holds the hub `<target>.md`, `ISSUES.md`, `RELEASE-BLOCKERS.md`, `stories/` and `fixes/` if there was one; the hub's `Status`, `Created`, `Released` and `Base Version` are as before; no structural reference to the old identity remains in the repaired set; every repaired link resolves to an existing file. It then runs `rdd validate` once when available under the agent self-validation rule (reading only warnings about documents it wrote; correcting unambiguous formatting violations; a second run only if it corrected something). The report has the fields of FR-015 and states plainly what was not verified. When `rdd validate` is unavailable (for instance an uninitialized repository) it says so and does not block.

### 1.7 Structural references: the exact classification rules the Skill carries

The write set is the Markdown files (`*.md`) under `knowledge/` that are regular files (all versions, Fundamental, hubs, registries, Stories, fix workspaces), plus the moved Sandbox directory (moved, not edited, except Markdown inside it under `knowledge/` rules do not apply: Sandbox files are never rewritten; references to the old Sandbox path in Sandbox source are reported). Inside a document, **only the following are rewritten**:

- **R1 Link destinations.** An inline link `[text](destination)`, a reference definition `[label]: destination`, and an autolink `<destination>`, whose destination, resolved from the document's directory (or from the project root for a root-relative form), lies in `knowledge/ongoing/<source>/` or the Sandbox `<source>` directory. Only the source segment changes; the fragment and the rest of the path are kept. A destination that does not resolve there is untouched.
- **R2 Link text that mirrors its destination.** The visible text is replaced only when it equals the old destination string exactly, or, for the hub field `Base Version` of any version, equals `<source>` (C6: the text is the version name).
- **R3 Path identifiers in inline code.** A code span whose whole content is a project-relative path beginning `knowledge/ongoing/<source>` (optionally followed by `/…`, a trailing `/` and a fragment), or the Sandbox directory path of the moved case. A span with other content around the path (a command line, a sentence) is not rewritten.
- **R4 Titles and the Formerly record** of the renamed version (step 4).
- **R5 The `Version` field of the Story hubs of the renamed version** *(added 2026-12-19, section 12)*. In the hub of each Story of the version (the same-named `<NNN>-<story-name>.md`; Story 000's included) the top-level field `- **Version:** <source>`, exactly the source name, becomes `- **Version:** <target>`: it is current metadata (where the Story belongs now), not history. A value that is not exactly the source, the field of any other version's Story hubs and the field in any other document are left, and such a field in a hub of the renamed version is listed in the report. Also stated in R1 since the first real run: a destination that names the renamed hub (`<source>.md`) changes its file name segment with the directory segment.

**Never rewritten:** the `Version` field of any other version's Story hubs, fenced code blocks, HTML comments and blocks, quoted output, any bare word or label (`v3`, "Story `v3/002`", "version v3") and any path in plain prose, `tests/status` and other files outside `knowledge/`, product version strings, URLs. **When an occurrence of `knowledge/ongoing/<source>` or the Sandbox path matches none of R1 to R3**, it is listed in the report as left, with its file and line, so that BR-5 holds (reported, not rewritten, when it cannot be classified with confidence). The Skill records counts per class in its report.

### 1.8 The `Formerly` record

In the renamed hub, after the `Released` field and before the first heading, one top-level field: `- **Formerly:** <old-name> (renamed <YYYY-MM-DD>)`. A later rename appends, oldest first, separated by `; `: `- **Formerly:** v3 (renamed 2026-12-19); v2.1 (renamed 2027-01-08)`. It is written once per rename (the Skill checks that the field's last entry does not already read `<source>` with today's date before appending, to keep step 4 idempotent). It lies outside contracts C1 to C9: the label `Formerly` is not a contracted one, so readers ignore it, and adding it makes no record read differently. `DEVELOPMENT_METHODOLOGY.md` §1 describes it as optional and informational.

### 1.9 Studio and presentation design

- **Command contract.** `COMMAND_IDS` is the single list shared by the server and the page; adding the id and its target kind makes the server's per-command availability, the page's protocol parsing (`isCommandId`) and the adapters' prompt composition work with no per-command branch. Guard tests that assert the exact list (nine) are updated to ten.
- **Request.** `renameRequestOf(version)` in `world/shortcuts.ts` returns `{ command: "rdd-rename-version", target: { kind: "version", path: version.path } }` for a `VersionRef` recorded `In Development` (the rocket's list is already limited to those through `activeVersions`). `prefillOf` returns `"<folder name> to "` for the command; a helper `renameName(draft)` returns the typed part; `blocker`/`textWords` apply the empty-name rule with the words "Type the new version name first".
- **Pencil next to the version's name (one version)** *(refined; Product Owner, 2026-12-19, after the Sandbox)*. The pencil stands **next to the name label** of the pad rocket (the plate that reads "v3 ▸"), not beside the rocket's body or button. It is drawn by `PadRocket` as a **plate of the name label's own kind**: the same pill colours (plate and offset shadow, from the same palette, in every theme, sky and season), the same depth, **lying along the ground at the same angle as the name**, in the same group as the label (so it turns, shortens and fades with the label and the pad), and **centred 7.5 px of clear gap beyond the label's far end** along the ground, computed from the label's own measured width (one shared helper in `padRocket.tsx`, so the two cannot drift apart). The pencil glyph is a two-path outline drawn inside the plate in the label's ink. `PadRocket` takes an optional `rename` prop (`{ lit }`) and draws the plate only when it is given. A native `<button>` of about 28 px, transparent and upright, is laid over the plate's centre by `CityWorld` (the same way the rocket's button is laid over its drawing, using a pure helper that returns the plate's centre), carrying `aria-label` and `title` "Rename Version", the version as its accessible description, and the focus ring; hovering or focusing it sets the plate's `lit` (an accent ring and accent ink on the plate) through the same `onLit` mechanism as the rocket, without lighting the rocket. It is absent when no `onAction` handler is supplied, when the pad is empty or shows several versions, while a release sequence is playing, during a turn or a journey, and when the label itself is not drawn. Pressing it calls `onAction(renameRequestOf(version), origin, returnFocus)` exactly as the release pill does; focus returns to the pencil.
- **Pencil in the list (several versions)** *(refined)*. With several versions the pad's label reads "<n> in development", which is not a version's name, so no pencil stands beside it. `ShortcutButton` takes an optional `rename` prop; each row of the open list becomes the "Go to <v>" button plus its pencil (a 24 px round button with the glyph, no plate, tooltip "Rename Version", the version as its description); the list's keyboard handling (Escape closes) and blur-closing are kept; pressing a pencil **closes the list** and calls the handler, and when the form closes **focus goes to the rocket's button**, because the pencil that opened it is gone. No change for a satellite or when `rename` is not supplied.
- **Availability.** `actionUnavailable("rdd-rename-version")` (generic, from `unavailableWords`) disables the pencil (`aria-disabled`, no handler call) and its words are the accessible description, so the tooltip text stays "Rename Version". A version no longer `In Development` loses its pencil at the next adoption of the state.
- **The form** *(refined)*. In `PaperComposer`, `draft.command === "rdd-rename-version"` renders `RenameForm` inside the same `PaperFrame` (the letter's own width; flight in/out, focus, Escape): a head of two lines in the letter's `To/Re/At` manner, "Re Rename Version" and "Of <source>"; one single-line input labelled "New version name" (the placeholder is the source's name) bound to the name part; the line "Renames the RDD version only. No product version changes." (approved); the existing agent fieldset only when needed; the reason line (blocker words after the first press, refusal words, "Not connected"); **Cancel** and **Rename** (the latter `aria-disabled` while blocked, "Renaming…" while sending). Enter in the field does not send (consistent with the letter); only the button sends. Escape cancels; focus returns as described for the pencil and the list. Hidden for this command: "Your text" area, "Where it runs", conversations, the exact-command preview (the preview is still requested and awaited invisibly, as `AWAITING_PREVIEW` already allows), model and effort.
- **After Send.** The existing `started` phase flies the sheet off and the controller shows the new terminal, as for every command. Studio says nothing about success.
- **Studio server.** Unchanged. Its dispatch re-reads the source's status from disk (`version-not-in-development`), checks the Skill is recorded for the integration, and the prompt is the adapter's composition of the draft text.

### 1.10 The constitution wording (for approval now, applied in slice 1)

The Product Owner authorized only narrowly scoped changes. Proposed exact edits to `AGENTS.md`:

1. **§5, last sentence group:** "`/rdd-register-version` and `/rdd-release-version` are separate version lifecycle operations governed by the methodology" → "`/rdd-register-version`, `/rdd-release-version` and `/rdd-rename-version` are separate version lifecycle operations governed by the methodology." and in the paragraph that lists what version commands never do, after "Do not inspect or change production code, run tests, regenerate `tests/status/TEST-STATUS.md`, reassess completed work, deploy or execute Git operations as part of these version commands." add: "`/rdd-rename-version` renames an `In Development` version and repairs its structural references within Knowledge, including Fundamental and Released version documents, as link and path repairs only; it changes no recorded fact, status, evidence or product version."
2. **§3, `knowledge/fundamental/` bullet:** "Update it through reconciliation, including Story 0 migration." → "Update it through reconciliation, including Story 0 migration; a version rename repairs only its structural references."
3. **§10:** no change (it already allows link repair in released documentation when artifacts move).

The distributed `AGENTS.md` template receives the same §5 sentence at the freeze (its §3 is a placeholder section); nothing else in the constitution changes.

### 1.11 Distribution as methodology `2.3.0` (gated slice, section 6.3)

Preparing the candidate (not freezing it): copy the development resources into `packages/methodology/resources/` by the existing storage mapping, run `tools/methodology regenerate --version 2.3.0` into a scratch copy to learn the manifest and identity, and present to the Product Owner: the identity digest, the resource list (18: 17 + the Skill), the rule set and contract set that carry over unchanged in layout, the new update location set identity and the inventory change (one entry, `contract/inventory.json` 209 to 210). **Only after the Product Owner approves** those identities are these written: `manifest.json` (version `2.3.0`), `version-ledger.json`, `update-location-record.json` and `ACCEPTED_UPDATE_LOCATION_SETS`, `STRUCTURE_RULE_SETS` and the accepted-rule-set fingerprint test, `RECORD_CONTRACT_SETS` (`2.3.0`, same contracts), `INITIAL_VERSION_METHODOLOGY`, `inventory.json`, the adapter baseline (`packages/agents/test/fixtures/claude-code-baseline.json`), the tests pinned to `2.2.0` (found by running the suites: `apps/cli` update, validate, init and completion scenarios, `apps/studio` records tests, `packages/core` validation and records tests, `packages/presentation` snapshot tests, `tools/methodology` accepted-version and record-contracts tests, `tools/distribution` matrix and statement tests). `2.2.0`'s ledger entry, rule set, location set and the historical fixtures are untouched. Until approval the repository bundles `2.2.0` and the dependent ACs are reported not verified (section 7).

## 2. Database and persistence

None. No database, schema, storage interface or synchronization is touched. Studio keeps the typed name in page memory only (NFR-7). The command writes only the project's own files under the write set of section 1.7.

## 3. API and backend

No new endpoint, message or payload. The existing dispatch and preview messages carry the new command id; the server's `COMMAND_TARGETS` accepts the `version` target for it, its re-check of the version status and the per-integration availability are unchanged, and the page's protocol parser accepts the new id through `isCommandId`. Authorization remains the existing session credential; nothing is added.

## 4. User interface

### 4.1 Interaction summary

Rocket (one version): `pencil` ➜ form (field, Rename, Cancel) ➜ Rename ➜ the sheet flies off and the terminal opens ➜ the agent renames; the world changes when the records do. Rocket (several): rocket ➜ list ➜ the pencil of an entry ➜ the same form. Cancel and Escape: sheet folds, focus returns to the pencil, nothing sent. Refusal words (existing set) appear in the form's reason line and keep the form open.

### 4.2 State management and recovery

All state is the existing `CommandsModel` (`draft`, `serial`, `commands`, `connected`). A lost connection after Rename shows the existing "outcome not known" sentence and keeps the form; nothing is resent. A rename performed by the agent while the form is open is not detected by the form (the draft's target is re-read by the server at Rename).

### 4.3 The Sandbox case (mandatory, small)

`apps/sandbox/src/experiments/v2.1/010-rename-in-development-version/` (`index.tsx`, `RenameForm.tsx`, `case.css`) *(refined: built and approved, 2026-12-19)*. It is the **Two cities case itself** turned on with an opt-in `rename` option (the real mock world, the pad rocket and its list, light and dark), plus an optional `rename` slot in the shared persistent layer that the Two cities and v2/011 cases ignore. One pencil placement, next to the version name as a plate of the name's own kind (section 1.9); the pencils on the rocket's list entries for several versions; the compact form on the approved paper sheet; panel controls for one or several versions in development and for "two agents offered, none chosen"; the world's own day and night buttons for the themes. Mock data only; nothing is sent or renamed. The earlier plan of two placement variants (A and B) was resolved by the Product Owner's decision and removed. The prototype is the visual reference for Tasks and Implement (`02b-sandbox-notes.md`); Implement ports it into the presentation package and re-checks it against the same states. Production Studio work waits for the Product Owner's approval of the Sandbox (FR-031), which is given (section 11).

## 5. Cross-cutting requirements

### 5.1 Constitutional obligations (section 6 invariants) and how each is met

| Invariant | Applies | How |
|---|---|---|
| Local-first | Yes | Filesystem only; no network in the command, the form or the tests |
| Version control independence | Yes | The Skill runs no Git; the tests need none; the oracle compares file trees, not Git state |
| Methodology authority | Yes | All rename rules in the Skill and methodology text (P-5); the page enforces only emptiness (P-3) |
| Filesystem truth | Yes | Unexaminable documents are refused or reported, never skipped or fabricated; Studio draws what the records say |
| Knowledge integrity | Yes | Repairs are link and path rewrites by fixed rules; facts, evidence and statuses are never edited; the Formerly field is additive |
| Independent versioning | Yes | Methodology `2.3.0` is not frozen or released without the Product Owner's separate approval (P-6); RDD names are independent of product versions (BR-6) |
| Agent independence | Yes | No credential handling; the existing dispatch only |
| Shared Core | Yes | No business logic duplicated in CLI or Studio; no new CLI subcommand |
| Project isolation | Yes | The command and the oracle stay inside the project; symbolic links are not followed |
| Sandbox isolation | Yes | The case lives in the Sandbox root; no production package depends on it |
| Distribution integrity | Yes | The Skill ships only in the methodology package through the existing mechanism (gated slice) |
| Presentation deliverables | Yes | The pencil and form are in the shared presentation package, run only on supplied handlers, expose no machine capability; a consumer without handlers shows none. `CONTRACTS.md` documents the new optional behavior; a contract-document test enforces it |
| Open-source accessibility | Yes | MIT unchanged |

### 5.2 Data, classifications, registries

- **Affected data:** the project's Knowledge Markdown and directory names; a Sandbox case directory name; in Studio, a typed version name (memory only). **Project-defined classifications:** none apply; none were flagged. Test fixtures are synthetic (`AGENTS.md` §8).
- **Registries:** `Q-042` registered `Open` in `v3/ISSUES.md` (section 8). No Release Blocker is created or changed. The command itself never changes registry rows.
- **Operations affected:** version lifecycle (new operation); the Story lifecycle is unchanged; the Bug Fix lifecycle is unchanged.

### 5.3 Product Methodology: PM-1 (Public Documentation currency)

PM-1 applies (the command, the Studio control and the methodology version are product behavior and declared sources). PM-2 does not apply (no presentation release is produced).

- **Impact (Specify's list, re-run here by declared sources):** about 35 pages declare an affected source. Pages whose text must change, to be confirmed by `tools/presentation impact` after the Fundamental edits at Reconcile: `reference/skills` (new `/rdd-rename-version` entry and the table), `guides/versions` (a rename section), `concepts/versions` (a rename subsection, product versus RDD version), `reference/project-structure` and `reference/records` (the optional `Formerly` field; the rename's effect on identities), `reference/glossary` (**Rename version**, **Formerly**, the pencil), `studio/visual-world` and `studio/terminals` (the pencil and the command list), `guides/ai-agents` and `guides/parallel-work` and `concepts/roles` (the command list, coordination). No availability term, publication restriction or platform fact changes; none of `RB-005`'s restrictions is touched. Pages are not removed or renamed.
- **Plan of actions:** the pages above are mapped to slices 1 (command pages), 3 (Studio pages) and 4 (the gate); at the parent-slice gates the Documentation validator runs; a page's source digests are refreshed only by `tools/presentation verify-page` after its statements were checked, page by page and never in bulk. Existing digest drift owned by `Q-036` is left to it. At Reconcile, **after Fundamental is updated**, the impact check runs again counting Fundamental as declared sources.
- **Distinction kept:** the Documentation says the command and the pencil exist in the development state and are available in an installed project only with methodology `2.3.0` (not before it is frozen and released).

### 5.4 Fundamental knowledge to update at Reconcile

`methodology/distributed-methodology.md` (resources, Skills, the `2.3.0` provenance only if frozen), `methodology/installed-methodology.md`, `product/studio.md` (ten commands; the rename control; the form's state; availability), `product/visual-world.md` and `technical/visual-world.md` (the pencil), `technical/studio.md`, `product/agent-integrations.md`, `product/distribution.md` and `technical/distribution.md` (inventory count, only if bundled), `product/methodology-updates.md` and `technical/methodology-updates.md` (location sets, only if bundled), `product/project-validation.md` and `technical/project-validation.md` (rule and contract sets, resource expectation, only if bundled), `product/project-initialization.md` (Skills installed), `testing/test-infrastructure.md` (the oracle and the new tests), the Fundamental index.

## 6. Verification

### 6.1 Layers and what each proves

| Layer | Where | Proves |
|---|---|---|
| Typecheck, lint | every touched workspace | Types of the new command id, props, exports |
| Unit | `packages/presentation/test` (`commands/rename.test.ts`, `world/shortcuts.test.ts`, `world/ongoing.test.ts` extension), `packages/agents/test` (command contract: ten ids, targets), `apps/studio/test/page/commands/` (controller flow) | Prefill `"<v> to "`, name extraction, the blank rule, `renameRequestOf` only for `In Development`, the controller's open, edit, preview and dispatch sending exactly `{command: "rdd-rename-version", target: {kind: "version", path}, destination: "new", model: null, effort: null, text: "<v> to <name>"}` |
| Component (static render, no DOM library: the repository's existing approach) | `packages/presentation/test/world` and `commands` | Pencil markup (`aria-label`/`title` "Rename Version", description naming the version, `aria-disabled` when unavailable, absent without a handler, absent for a non-active version or for several versions beside the label), the plate (same plate and shadow colours as the label in both themes, the same rotation angle, the 7.5 px gap computed from the label's measured width for a short and a long name, the plate's drawing hidden from assistive technology and the button over it the only control; the button's rectangle overlaps neither the rocket's button nor the label), list rows with pencils, the form's structure in both themes (one editable field, Rename and Cancel, agent fieldset only when needed, hidden parts absent), reduced-motion stillness |
| Integration (in-process) | `apps/studio/test/commands-dispatch.test.ts`, `commands-agents.test.ts` extensions | The server dispatches the new command to a `version` target, re-reads the status and refuses `version-not-in-development`/`version-unreadable`/`command-unavailable` (Skill not recorded); the preview composes `/rdd-rename-version <text>` (Claude Code) and the `[$rdd-rename-version](…)` form (Codex) |
| Guard | `apps/studio/test/boundary.test.ts`, `packages/presentation/test/foundation/boundary.test.ts`, `contract-document.test.ts`, `tools/methodology` guards | No filesystem, network, Git or renaming code in the page, presentation or agents; every exported name documented in `CONTRACTS.md`; the Skill text carries each rule the spec requires (static checks, 6.2); the development and distributed methodology texts agree where the Story changes both (after the freeze) |
| Outcome oracle on disposable fixtures | `tools/methodology/test/rename-*.ts` | Section 6.2 |
| Browser scenarios | `tests/browser/test/rename-version.test.ts` (Chromium and WebKit, real Studio and fixture agent) | SC-001 to SC-005 below |
| By hand, by the Product Owner | Sandbox approval; one real-Studio look; real-agent runs only on request | Section 9 |

### 6.2 Verifying a Skill: static guards and the outcome oracle

A Skill is carried out by an agent, so no deterministic test can run it. The plan verifies it in three honest ways and states the remainder:

1. **Static guards on the Skill text** (`tools/methodology/test/rename-skill.test.ts`): the Skill exists with identical directory, frontmatter name and slash command; it contains each refusal condition (a to g and the preflight list), the naming rules of 1.3 item 2, the step order of 1.5, the classification rules R1 to R5 and the never-rewritten list, the recovery table's stop condition, the report fields, the boundaries and the self-validation sentence; it links the methodology's anchors rather than restating them; the methodology §6 text and the Skill agree on the command's name, forms and refusals; the constitution wording is exactly the approved one. These prove the instructions are complete and consistent, not that an agent obeys them.
2. **The outcome oracle**: test support that builds a **synthetic disposable project** (`rename-fixture.ts`: versions `v1` Released, `v2` In Development based on `v1`, `v3` In Development based on `v2` with Stories in several states, a fix workspace, registries with inherited rows and evidence links, a Sandbox root with a `v3` case directory, product manifests and tags-like files, decoys such as `v3.1`, `3.0.0`, a URL containing `v3`, a dependency range, quoted evidence and fenced code holding old paths, a `tests/status` file) and judges **any** resulting tree (`rename-oracle.ts`): it computes before/after digests and asserts, from the specification, the folder and hub rename, the titles, the `Formerly` field, every structural class repaired and resolving, every preserved fact byte-identical (statuses, identifiers, stage rows, checkboxes, dates, evidence), the decoys and files outside the write set byte-identical, no Git or product file touched, and for refusal cases **a byte-identical tree including no new file**. Its own tests (`rename-oracle.test.ts`) feed it hand-made good outcomes and a catalog of deliberately wrong ones (a missed link class, an over-replaced decoy, a changed status, an extra file in a refusal, a Formerly chain broken) and prove it accepts the first and rejects every second. This is what makes AC-011 to AC-024 checkable by outcome (NFR-5) whoever produced the tree: a person, a script or an agent.
3. **Real-agent runs** (Claude Code at least) on the materialized fixture, judged by the oracle, per scenario family (refusals; success with one active version; success with several; interruption states; compatibility follow-ups). These are dedicated real-world tests, so they run **only when the Product Owner asks** (P-8). Whatever is not run is reported at Reconcile as not verified, naming the acceptance criteria concerned; nothing is claimed from the static guards alone.

The oracle is not shipped and encodes expectations, not the method (it cannot rename anything); it is registered in `testing/test-infrastructure.md` at Reconcile.

### 6.3 Mapping: every FR and AC to its verification

Legend: **G** static Skill/methodology guard, **O** oracle on a fixture outcome (needs a produced tree: from the oracle's own catalog for the oracle tests, from a real-agent run when requested), **U** unit, **C** component, **I** in-process integration, **S** browser scenario, **D** Documentation validator and impact check, **H** by hand (Product Owner), **B** bundle gate (runs only after the freeze approval).

| Requirement | Verified by |
|---|---|
| FR-001 (AC-001) | G; B (distributed copy exists, names match) |
| FR-002 (AC-002, AC-003, AC-005) | G (the grammar and examples); O (single-name and explicit-source outcomes); S SC-001, SC-002 (the exact text `<source> to <target>` is what Studio sends) |
| FR-003 (AC-004 to AC-010) | G (every refusal present and ordered); O (each refusal's tree is byte-identical, the reason is not judged by the oracle); R for the agent's wording |
| FR-004 (AC-002) | G (no confirmation step); O |
| FR-005 (AC-010, AC-011) | G; O (lock, unreadable document, occupied destination, ambiguous Sandbox case: tree unchanged) |
| FR-006 (AC-011) | O digest comparison for every refusal case |
| FR-007 (AC-002, AC-012) | O |
| FR-008 (AC-013) | O (case moved; absent root and absent case produce no error and no change) |
| FR-009 (AC-014, AC-015, AC-040) | G (R1 to R4); O (classes in the fixture; `rdd validate` does not check links, so the oracle carries its own link resolver) |
| FR-010 (AC-016, AC-040) | O (including the oracle's explicit rejection of stale Story hub `Version` metadata) |
| FR-011 (AC-017) | O (decoys, fences, evidence, labels, `tests/status` byte-identical; changed-line count per file equals the report's counts when a report is supplied) |
| FR-012 (AC-018) | O (manifests, tags-like files, source, tests, `.rdd/`, installed resources untouched); G (no Git step) |
| FR-013 (AC-019) | G (field format, chain); O (Formerly chain after one and two renames; contracts C1 to C9 read the hub as before, through the Core record reader in an oracle test) |
| FR-014 (AC-016, AC-020, AC-024) | O (no stage, row or status change); compatibility: the Skills of register-story, register-version and release-version are read by static guard for paths they build, and by O on a produced post-rename tree for a registered Story, a based version and a release (R) |
| FR-015 (AC-015, AC-021, AC-023) | G (report fields, self-validation sentence); O (post-state checks); R for the real report |
| FR-016 (AC-022) | G (recovery table, stop rule, no state files); O (partial-state fixtures: after step 1; after step 2; after step 3; mid-step 5; ambiguous cases; the completed tree must equal the uninterrupted outcome, an ambiguous tree must be unchanged and no journal, lock or marker file exists) |
| FR-017 (AC-018) | G; O (no extra files; no Git directory change) |
| FR-018 (AC-025) | G (text agreement); constitution wording equals section 1.10 |
| FR-019 (AC-026) | B only (init, adopt, update, validate in `apps/cli` scenarios; manifest and ledger gates) |
| FR-020 (AC-027) | U (`COMMAND_IDS`, targets), I (both adapters' composed prompts; Skill not recorded gives "not installed"), B (installed projects) |
| FR-021 (AC-028) | U (`renameRequestOf`, which versions), C (placement structure, list rows, absent cases), S SC-001, SC-002, SC-003, H (placement approved in the Sandbox) |
| FR-022 (AC-029) | C (names, descriptions, lit state hooks, themes, reduced motion), S SC-001 (keyboard operation and focus return), H (hover, tooltip look) |
| FR-023 (AC-030) | U (blank rule), C (form structure), S SC-001, SC-004 |
| FR-024 (AC-031) | U (controller message), I (server re-check and refusal), S SC-001, SC-004; G guard that no renaming code exists in `apps/studio` or `packages/presentation` |
| FR-025 (AC-032) | U, S SC-002 (agent start count stays zero) |
| FR-026 (AC-033) | S SC-001 (after a test-side rename of the version's folder and hub, the world shows the new name through the existing refresh, the pencil stands for it, no success sentence ever appears); existing live-change tests keep passing |
| FR-027 (AC-034) | C and S regression: the rocket button, the release pill and the release sequence tests unchanged and green; guard that no new window, menu or setting exists (no new entry in the page's capability list) |
| FR-028 (AC-027, AC-028) | C, S SC-003, SC-005 |
| FR-029 (AC-035) | Plan finding: the requirement is met by existing mechanisms (section 1.9); no limitation is reported. If implementation disproves this, stop and report |
| FR-030 (AC-036) | H (Sandbox review by the Product Owner, light and dark, one and several versions) |
| FR-031 (AC-037) | Process gate: slice 3 starts only after the recorded approval |
| FR-032, FR-033 (AC-038) | D (validator at gates, impact check at Reconcile after Fundamental); Reconcile audit |
| Scope: Toolkit `v3` untouched (AC-039) | G (no test path references the repository's `knowledge/ongoing`); H check of `git status` of `knowledge/ongoing/v2.1` at Reconcile; all fixtures are synthetic temporary directories |

### 6.4 Browser scenarios (budget: 5 of 3 to 6; Story-wide)

All run in Chromium and WebKit through `tests/browser/src/studio.ts` (`launchStudio` with the fixture agent, which records its start count and arguments outside the project). The test, standing in for the agent, performs the file changes an agent would make; it never claims the Skill ran.

### SC-001: Rename the only version in development [Happy Path]
- **Target Surface:** Studio's page (Ongoing root), real Studio, fixture agent.
- **Precondition:** Synthetic project with the Claude Code fixture integration recorded and the Skill file present; one version `v1` recorded `In Development`; no earlier command sent from this instance.
- **Steps:**
  1. Open Studio at Ongoing's root; locate the pad rocket's name label ("v1 ▸"); move the pointer onto the pencil standing next to it, then focus it with the keyboard.
  2. Press the pencil; type `v1.1` in the one field of the compact form; press **Rename**.
  3. Wait for the fixture agent to report one start; then, as the agent would, rename `knowledge/ongoing/v1/` to `v1.1/` and its hub to `v1.1.md`, setting its title and the hub's status unchanged; wait for Studio to adopt the change.
- **Expected Result (Pass/Fail Oracle):** The pencil's tooltip and accessible name are exactly "Rename Version" and it lights on hover and on focus without lighting anything else; the form had one editable field, **Rename** and **Cancel**, was headed "Rename Version" with "Of v1" and showed no conversation, model, effort or command-preview area; the fixture agent was started exactly once, as a new session, with the prompt exactly `/rdd-rename-version v1 to v1.1`, default model and effort; the sheet flew off and a terminal opened; no sentence says the rename succeeded; after the folder change the rocket reads "Go to v1.1 (in development)", no version `v1` is listed, and a pencil still stands next to the version's name, which now reads "v1.1 ▸"; focus is in the new terminal.

### SC-002: Choose one of several versions, then cancel [Happy Path]
- **Target Surface:** Studio's page, rocket list, form.
- **Precondition:** Two versions `v1` and `v2-hotfix` recorded `In Development` and a third, `v0`, `Released`; one agent; the Skill present.
- **Steps:**
  1. Press the rocket: the list opens. Observe the rows.
  2. Press the pencil on the `v2-hotfix` row; observe the form, type `v2.1` and press **Rename**; wait for the start.
  3. Open the list again, press the pencil on the `v1` row, type `anything`, press **Cancel**; then press the pencil again and press Escape.
- **Expected Result (Pass/Fail Oracle):** The list has one pencil on each of the two `In Development` rows and none for `v0`; the first form is headed "Of v2-hotfix"; exactly one start with the prompt exactly `/rdd-rename-version v2-hotfix to v2.1`; Cancel and Escape each close the form, return the focus to the rocket's button (the list had closed when its pencil was pressed) and add no start (still one); no file of the project changed because of the form.

### SC-003: Where there is no pencil, or it cannot be used [Edge Case]
- **Target Surface:** Studio's page; a consumer page of the presentation package without handlers.
- **Precondition:** Four projects or states: (a) all versions `Released`; (b) a version whose hub status cannot be read; (c) one `In Development` version, integration recorded but the `rdd-rename-version` Skill not among the recorded resources (a project still on methodology `2.2.0`); (d) the presentation world on a consumer page that supplies no `action` handler.
- **Steps:**
  1. In (a) and (b), look at the rocket area and the version list.
  2. In (c), focus and press the pencil.
  3. In (d), look at the rocket.
- **Expected Result (Pass/Fail Oracle):** In (a), (b) and (d) there is no pencil and nothing else changed (the satellite and the release interaction are as before); in (c) the pencil is present, `aria-disabled`, its tooltip still "Rename Version", its accessible description says the command is not installed, and pressing it opens nothing and sends nothing.

### SC-004: Blank name and a version that stopped being in development [Guard]
- **Target Surface:** Studio's page, form, dispatch refusal.
- **Precondition:** One version `v1` recorded `In Development`; one agent; the Skill present.
- **Steps:**
  1. Open the form; press **Rename** with the field empty (and again with only spaces).
  2. Type `v1.1`. Before pressing Rename, edit `knowledge/ongoing/v1/v1.md` on disk so its status reads `Released`.
  3. Press **Rename**.
- **Expected Result (Pass/Fail Oracle):** Step 1 says "Type the new version name first" in the form and sends nothing (the start count stays zero); step 3 is refused with "Nothing was started: v1 is not recorded In Development." (the server's re-read), the form stays open with its text, the start count is still zero, and the project's files are as the test left them.

### SC-005: Two agents, none chosen yet [Edge Case]
- **Target Surface:** Studio's page, form's agent choice.
- **Precondition:** Both integrations (Claude Code and Codex fixture) recorded with the Skill; one `In Development` version `v1`; no command sent yet from this instance.
- **Steps:**
  1. Open the form and observe it; type `v1.1`; press **Rename**.
  2. Choose one agent in the form; press **Rename**; wait for the start; open the form again.
- **Expected Result (Pass/Fail Oracle):** The first form shows the "Who runs it" choice with neither agent selected and the first press sends nothing and says "Choose an agent"; after choosing, one start with the chosen agent's composition of `v1 to v1.1`; the second form has that agent preselected and shows no choice.

The by-hand and real-Studio checks of section 9 are not additional scenarios; they are acceptance checkpoints.

## 7. What can and cannot be verified in this Story (stated now)

- **Verified deterministically:** the command contract, the page, the form, the pencil, the dispatch and refusal, the Skill's static completeness, the oracle itself (it accepts right outcomes and rejects the catalog of wrong ones), and, after the gated slice, the distribution plumbing.
- **Verified only if the Product Owner asks for it:** that a real agent following the Skill produces an outcome the oracle accepts (ACs 002 to 024 in behavior). **Not claimed otherwise**, and reconciled as such.
- **Waits for the freeze approval (P-6):** AC-001's distributed half, AC-026, AC-027's installed half, and the pinned-test updates. If the freeze is not approved within this Story they are recorded not verified and the Story's Reconcile says so; nothing is forced.
- **Not verified by any plan step:** other browsers than the two engines; the pencil's feel on a touch device.

## 8. Potential risks and mitigations

| Risk | Mitigation |
|---|---|
| The command depends on an agent's obedience; an agent could rewrite too much or too little | Fixed, enumerated rules R1 to R5 and a never-rewritten list in the Skill; unclassifiable occurrences are reported not rewritten; the oracle judges outcomes whoever makes them; real-agent runs offered to the Product Owner (P-8); the later dogfooding rename is done on a clean working tree under the Product Owner's eye |
| The renamed version's Fundamental references and the Documentation sources: a rename edits Fundamental files that public pages declare as sources, so their digests drift | Accepted by OQ-4; page-by-page `verify-page` at that later operation; recorded here so the dogfooding is planned with it |
| The `Formerly` field is mistaken for evidence of a completed rename | Spec and Skill say it never decides; recovery reads the filesystem (1.4); oracle partial-state fixtures include "Formerly present, rest unfinished" and "Formerly present, state ambiguous" |
| Recovery ambiguity after an interrupted run | The recovery table lists the cases; every other state stops with a report (spec FR-016) |
| Methodology `2.3.0` freeze ripples through many tests pinned to `2.2.0` | The ripple is confined to the gated slice, enumerated by running the suites; `2.2.0` artifacts and historical fixtures stay frozen; the candidate is presented before anything is written |
| `Q-042`: the Sandbox registry's id pattern does not match `v2.1`-style names | Registered; not in this Story's write set; the later dogfooding rename must change `apps/sandbox/src/shell/registry.ts` separately (the pattern also affects only the default id) |
| Sandbox cases hold source files importing paths that include the version folder | Not rewritten (outside the write set, OQ-4); they appear in the report as left; the Toolkit's four `v3` cases import no path containing the version folder (grep, 2026-12-19); their comments cite route ids such as `#/v3/005-…`, which are prose |
| The pencil next to the version's name crowds the pad or collides with the fruit tree or README scroll places | The placement was approved in the Sandbox; the plate is placed from the label's measured width at a fixed 7.5 px gap, so a long name moves it outward: the component test checks a long name at the narrowest world, and the existing 96 px tree-exclusion rule is checked |
| The pencil is a second, accidental click target near the rocket | A distinct small hit area over its own plate, its own focus ring and lighting; the rocket's button area and hit test unchanged (component test checks that the pencil's rectangle overlaps neither the rocket's button nor the label) |
| Name clash: Studio already has a *session* rename (Story `v3/007`) | The control and words say "Rename Version"; the form's accessible name and the command words keep the two apart; no shared state |
| The uncommitted work of Story `v3/009` is in the working tree (modified `WorldLayout.tsx`, presentation and Fundamental files) | Implement edits only what its slices need and re-reads each file immediately before editing; nothing of Story 009 is reverted or committed by this Story |
| `unavailable` words for a project on `2.2.0` could confuse (a pencil that never works) | The words name the cause ("`/rdd-rename-version` is not installed in this project") and the update path is the existing one |
| The page's blank rule and the Skill's missing-target refusal could disagree | The page's rule is a strict subset (empty only); the Skill remains authoritative; a guard test pins the words |

**Sandbox: done and approved (2026-12-19)**; it resolved the pencil's placement and the form's density (section 11). Another Sandbox iteration is needed only if the Product Owner asks for a change to the prototype.

## 9. Delivery boundaries, dependencies and decisions for the Product Owner

**Delivery boundaries (no slice decomposition; that is `/rdd-tasks`).** D1: the command, methodology text, constitution wording, static guards and the oracle (development copies only). D2: the Sandbox case, then, after its approval, the command contract, presentation, Studio wiring, browser scenarios and the Studio documentation pages. D3: the gated bundle of methodology `2.3.0`. D4: Documentation validation at the parent-slice gates, then Reconcile (Fundamental and the PM-1 re-check). Dependencies: D2's production part depends on the Sandbox approval; D3 depends on D1 complete and on the Product Owner's freeze approval; D1 and the Sandbox can proceed independently of each other.

**Decisions asked with this plan's approval (answered in section 10).**

1. **Approve** the plan decisions P-1 to P-8 and the constitution wording of section 1.10.
2. **Real-agent verification (P-8):** do you want me to request, at the end of Implement, a Claude Code run of the command on the disposable fixture, judged by the oracle? *Recommendation: yes for the main families (refusals, one version, several versions, interruption states, one follow-up lifecycle command), because otherwise ACs 002 to 024 are verified only as instructions, not as behavior.* If you say no now, the Story reconciles with those criteria's behavior marked not verified.
3. **The freeze (P-6):** do you approve preparing the `2.3.0` candidate inside this Story and presenting its identities to you for the freeze decision, or should the bundle wait for a separate Story? *Recommendation: prepare it here (slice 5 precedent), freeze only on your explicit approval.*

No requirement is changed by this plan, and no unresolved question blocks the Sandbox, so after your approval `/rdd-sandbox` may begin.

## 10. Decisions and clarifications (Product Owner, 2026-12-19)

The plan was approved subject to the following, all incorporated above.

- **P-1 to P-8** and the exact constitution wording of section 1.10 are approved.
- **Real-agent verification (P-8) is authorized:** real Claude Code runs at the end of Implement, on disposable synthetic projects, judged by the outcome oracle, covering the families refusals, successful rename with one `In Development` version, explicit selection among several, interruption recovery, and post-rename lifecycle compatibility. The runs are focused and economical (the fewest runs that cover each family). Real Codex execution is not required; the deterministic Codex integration checks stay as planned. The real-agent boundary (one agent, Claude Code; no Codex; synthetic projects only) is reported explicitly at Reconcile.
- **Methodology `2.3.0` (P-6):** preparation of the candidate within this Story is authorized. Its identities and resource changes are presented for a **separate** Product Owner approval before anything is frozen; all frozen `2.2.0` resources and the historical fixtures are preserved. The intended outcome is a complete, distributable methodology capability, not a development-only Skill.
- **Recovery safety:** an existing target directory with a compatible structure is not evidence of an interrupted rename; an unrelated existing version is never modified as a presumed partial rename; recovery needs explicitly identified source and target and unambiguous evidence from the filesystem and the records; if the relationship cannot be established confidently the command stops without further modification and reports. No journal, recovery manifest, lock file, transaction infrastructure or persistent operational state. Section 1.4 and the recovery fixtures of the oracle (an unrelated compatible version as target must come out unchanged and reported) carry this.
- **Q-042** stays outside this Story's implementation scope and is preserved as a prerequisite of the later real `v3` to `v2.1` dogfooding operation.
- **Scope preservation:** all Story 009 changes in the working tree are preserved (nothing reverted, overwritten or committed by this Story); the outcome oracle is strictly test-only and never an executable rename engine; the Sandbox stays focused on the two pencil placement variants and the compact form; the Toolkit's actual `v3` is not renamed.

## 11. Refinement after the Sandbox (Product Owner, 2026-12-19)

Mode: refinement after Sandbox, within the same Story. **No `FR-*`, `AC-*` or `SC-*` identifier changes, and no requirement text changes**; the specification is untouched. The prototype was approved ("I accept the result of sandbox step") with these decisions, recorded in [02b-sandbox-notes.md](./02b-sandbox-notes.md):

| Decision | Where this plan changed |
|---|---|
| The pencil stands **next to the version name** (the pad's label), not beside the rocket's body; the earlier variants A and B are removed | §1.9 (pencil bullet), §1.1 (module map), §4.3, §6.3 (FR-021), §8, SC-001 |
| It is **turned the same way as the name** and has the name's **own plate** (colour, depth), a 7.5 px gap beyond the label's far end | §1.9 (pencil bullet), §6.1 (component), §8 |
| Several versions: no pencil beside a label that reads "<n> in development"; pencils on the entries of the rocket's list; focus returns to the rocket's button | §1.9 (list bullet), SC-002 |
| The form: head "Re Rename Version / Of <source>", the letter's own sheet width, the line "Renames the RDD version only. No product version changes." | §1.9 (form bullet), SC-001, SC-002 |
| The Sandbox case is the Two cities case with an opt-in option (the Product Owner's instruction) | §1.1, §4.3 |

Unchanged: P-1 to P-8, the Skill, recovery, distribution, the real-agent authorization, the `2.3.0` gating, the five scenarios and their buckets, the 3 to 6 budget. The refined passages stay inside the existing delivery boundaries (D2). `FR-021`'s "beside the pad rocket" is met because the name label is part of the pad rocket's object.

**Needs your decision with this refinement:** none new; approval of the refined text is what is asked. After it, Sandbox can be marked `Completed` (the prototype already matches this plan) and `/rdd-tasks` may follow.

## 12. Correction after the first real-agent run (Product Owner, 2026-12-19, option A)

The first real Claude Code run showed that a Story hub's `Version` field keeps the old name after a rename. The Product Owner approved option A: a narrowly scoped correction, the stale field being a knowledge integrity defect and not a limitation. Mode: correction within the same Story; requirement identifiers are preserved and one acceptance criterion, **AC-040**, is added.

- **Rule R5** (section 1.7) is added to the Skill, with its report class and its never-rewritten counterpart (another version's Story hubs). Methodology text (§6 of `DEVELOPMENT_METHODOLOGY.md`), `01-spec.md` (FR-009 item (6), FR-010, AC-014, AC-016, AC-040, section 12), `03-tasks.md`, the static guards of the Skill, the synthetic fixture (Story hubs, including a Story 000 hub, carry the field) and the outcome oracle change accordingly. The oracle rejects a rename that leaves a stale `Version` field with an explicit, named violation and has catalog entries for it (stale in an ordinary Story hub, stale in Story 000's hub, another version's hub rewritten, a value that is not the source rewritten).
- **Inspection of the contracts for other fields of the same kind (reported before any expansion):** the record contracts C1 to C9 name no field that records the version a Story belongs to; the only one in the Skills' templates is the Story hub's `Version` field (written by `/rdd-register-story`, and by `/rdd-migrate` in Story 000's hub). Registries, the Version Stories table, the Base Version link, `Origin Story` links and Sandbox paths are links and titles (R1 to R4). Nothing further is added; Sandbox source files that mention a version as text stay outside the write set and are reported.
- **Methodology version `2.3.0` is kept.** The earlier freeze approval is withdrawn; the repository is back to its pre-freeze state (the bundle is `2.2.0` again; the slice 5 test changes were undone and are re-done after renewed approval); the earlier candidate is superseded (identity `7b01ed8a…6221`, location set `f224ae73…ef05`, Skill `34cce5d1…7cf8`); the corrected candidate is presented in `03a-methodology-2.3.0-candidate.md`. Slice 5 and slice 6 wait for the renewed approval.

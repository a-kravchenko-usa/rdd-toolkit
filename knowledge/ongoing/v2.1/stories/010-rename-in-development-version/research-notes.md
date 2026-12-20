# 010-rename-in-development-version — Research notes

Raw discovery notes of the Specify stage (2026-12-19). Facts are from the repository's current state; nothing here is a decision.

## 1. What a version identity is today (facts)

- A version is the directory `knowledge/ongoing/<version>/` with the same-named hub `<version>.md`, `ISSUES.md`, `RELEASE-BLOCKERS.md`, `stories/` and optionally `fixes/` (`DEVELOPMENT_METHODOLOGY.md` §1). `rdd validate` treats every non-hidden directory of `knowledge/ongoing/` as a version folder whose name is "a product-version identity, never interpreted"; it requires the four members named after the folder and reports `case-variant` and `layout-rule-collision` (`project-validation.md`, Knowledge layout).
- The only naming rule written for registration is "a safe directory name", preserved exactly (`rdd-register-version`). Studio's shape rule for a target segment refuses empty, `.`, `..`, a backslash or a control character (`packages/core/src/shared/targets.ts`).
- Version status is the hub's `Status` field (C2); lineage is the hub's `Base Version` field, a Markdown link whose **text is the version name** (C6). "Version names do not determine lineage or working context" (§1).
- The Story identity is the full path `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/`; "only an authorized version transition may relocate or renumber it" (§1). Story 000 is never renumbered.
- Sandbox cases are version-scoped under the project-defined Sandbox root, `<root>/<version>/<NNN>-<story-name>/` (Toolkit: `apps/sandbox/src/experiments/v2.1/…`). `rdd-release-version` already moves or copies them and "updat[es] version and Story names and affected paths" in Knowledge and Sandbox, and repairs links "including historical documentation when a referenced artifact was moved. A link repair is not a historical content revision."
- `/rdd-release-version` stops before mutation when the Story 000 migration lock exists (§7.9). Version operations do not inspect or modify production code, run tests, regenerate `TEST-STATUS.md`, execute Git or modify Fundamental (§6, Version Operation Boundaries).

## 2. Where the current v3 is referenced from outside itself (Toolkit repository, a sample, not a requirement)

- `knowledge/ongoing/v2/v2.md` (released snapshot): migration mappings link into `../v3/…`.
- `knowledge/fundamental/product/agent-integrations.md`: links into `knowledge/ongoing/v2.1/…`.
- Inside v3: 150 files; 18 of them use a project-relative path to the version (`knowledge/ongoing/v2.1`, `experiments/v3`); the rest use relative links that survive a directory rename.
- Sandbox: `apps/sandbox/src/experiments/v2.1/` holds four case folders; no source file under `apps/sandbox` names `experiments/v3`.
- Prose labels such as "Story `v3/002`" are used widely in Fundamental, tests' status files, registry rows and the public Documentation sources. They name a Story, they do not resolve to a file.
- Generated or evidence files (`tests/status/TEST-STATUS.md`, `TEST-STATUS-by-hand.md`, gate records) cite Story paths as facts of past runs.

## 3. The Studio surface today (facts)

- The **pad rocket** is one object on Ongoing's root ground (`PadRocket`, `rocketShortcut`). With one version recorded `In Development` its button reads "Go to <v> (in development)" and goes there; with several it reads "Versions in development" and opens a short list of "Go to <v>" buttons (`ShortcutButton`). There is **one rocket, not one per version**.
- The **`release` pill** belongs to the version's hub permit, not to the rocket (`releaseOf`); it opens the letter (composer) with the version name in the text.
- Methodology commands are a fixed set (`COMMAND_IDS`: nine), each with a target kind; `rdd-release-version` takes a `version` target, whose status the server re-reads from disk and refuses unless `In Development`. The letter asks for the agent (when two are offered, none preselected before the first send), a new session with optional model and effort, or an earlier conversation, and the text.
- Availability is per integration: the Skill must be among the integration's recorded resources and present as a regular file; otherwise the control says why.
- The world changes only when the disk does; Studio never says a command succeeded (`studio.md`, Dispatch).
- The rocket, world and commands live in the shared presentation package; a browser-consumed presentation exposes no machine capability and works on what the consumer supplies (constitution §6).

## 4. Methodology distribution today (facts)

- `packages/methodology` carries methodology `2.2.0`, 17 resources, 13 Skills, frozen 2026-12-15; the ledger never changes an entry; structural rule sets and record contract sets are selected by exact methodology version (a version without a set gets `layout-rules-unsupported` and no record state). A new Skill therefore belongs to a newer methodology version.
- Skills reach projects through the manifest and the integration adapters (Claude Code `.claude/skills/`, OpenAI Codex referencing the project's Skill file); Studio's command availability reads the same records.

## 5. Public Documentation (PM-1)

Pages whose declared sources include the version Skills, `DEVELOPMENT_METHODOLOGY.md`, `studio.md` or `visual-world.md` are many (about 35 of the pages). Pages whose **text** describes version commands, versions' identity, the rocket or the command set and are therefore the likely ones to change: `reference/skills`, `guides/versions`, `concepts/versions`, `reference/project-structure`, `reference/records`, `reference/glossary`, `studio/visual-world`, `studio/terminals`, `guides/ai-agents`, `guides/parallel-work`, `concepts/roles`. The authoritative list is produced by the impact check at Plan and again at Reconcile, after Fundamental is updated.

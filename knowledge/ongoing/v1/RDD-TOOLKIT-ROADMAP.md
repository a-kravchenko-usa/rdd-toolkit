# RDD Toolkit — Execution Roadmap

> Historical planning input for the first versions, kept for reference. It is not current and describes no plan for future releases. Moved here from the repository root on 2026-12-21; its content below is unchanged.

**Status:** Agreed implementation plan, not an implementation report.  
**Working repository name:** `rdd-toolkit`  
**License:** MIT · **Product language:** English · **Primary platform:** macOS

## 1. Product contract

RDD Toolkit makes the completed Reconciliation-Driven Development methodology distributable and usable through a CLI and a visual Studio. The installed methodology is authoritative: do not redesign it, duplicate its workflow in TypeScript, or alter historical snapshots. Fundamental knowledge describes the actual current system; ongoing knowledge preserves version/story history. Follow the installed methodology for story registration, specification, planning, sandbox, tasks, implementation, testing and reconciliation, using its actual commands and rules rather than assuming command names.

### Architecture and non-negotiable constraints

- Node.js, TypeScript, npm workspaces, Turborepo. Initial layout: `apps/cli`, `apps/studio`, `apps/sandbox`, `packages/core`, `packages/methodology`, `packages/agents`, `packages/schemas`. Root `knowledge` is installed manually. Package boundaries may be refined through RDD.
- CLI and Studio share Core. Complete CLI before Studio. Studio is a local browser application launched by `rdd studio`, with a local Node server, React/Vite, Fastify, WebSocket, xterm.js and node-pty as proposed implementation choices. Validate these choices during planning. No Electron or Docker requirement.
- One npm distribution includes prebuilt Studio, CLI, Core, adapters and complete methodology resources. No remote resource download, extra user build, account, cloud service, database, global project registry or global configuration.
- Toolkit, methodology and project versions are independent. Explicit opt-in updates only; never silently rewrite methodology or history. Keep the working methodology separate from the distributed copy.
- Local directory only: no Git detection, Git commands, GitHub integration or VCS dependency in the product. GitHub is used only by humans developing Toolkit. If an existing `.gitignore` is present, a narrowly scoped local-settings ignore entry may be added without disturbing existing content; do not create `.gitignore` for users.
- Project-local manifest and optional local settings; proposed paths `.rdd/manifest.json` and `.rdd/local.json`. Exact schema is a story-level decision. Record managed resources, versions, paths and checksums where useful. No credentials.
- **Product Owner decision, 2026-12-06:** v1 officially supports Claude Code only. Agent Independence remains a constitutional and architectural principle: a shared, extensible Agent Adapter Contract is defined, with Claude Code as its only production adapter. Other agents (for example Gemini CLI or Codex) may be introduced in future versions; none is planned, registered or assigned to a version now.
- Claude Code is the supported adapter, using the installed official agent and its own authentication. Detect availability (`rdd agents`) and let users select integrations during initialization; installing integration files does not depend on the agent being installed. No proprietary AI API, credentials handling, output-semantic parser, approval system or replacement chat.
- Deterministic structural validation only; no workflow automation or semantic enforcement in TypeScript. Studio reflects real filesystem state, including missing folders and commands. No silent repair.
- macOS required; Linux only if low effort and verified; Windows deferred. English UI, errors and documentation; user content may use any language.
- One Studio instance per project, independent local ports; localhost binding and protection against unauthorized HTTP/WebSocket access. No project switching.
- Visual navigation is limited to knowledge. Internal links to supported source files inside project root may open read-only syntax-highlighted views. Prevent traversal and symlink escapes. Terminal is a normal local shell, not a security sandbox.
- Only user-facing setting: Light/Dark/System theme. Day/night follows theme; respect browser zoom and reduced motion.
- Isolated unit, integration and end-to-end tests with temporary directories, fixtures and mock agents. Separate real-agent checks. Never use Clutchbook as a development test fixture.
- Sandbox is an independent React/Vite visual experimentation app with mock data, no production dependency and excluded from distribution.

## 2. Execution protocol

Human owns approvals, repository commits, credentials and publication. AI performs scoped implementation and verification. For each story, submit the supplied English prompt to the installed `/rdd-specify` command (or its authoritative equivalent). Run subsequent stages exactly as prescribed by the installed RDD methodology. Plan slices, acceptance criteria and test scenarios before implementation; implement and pass tests; obtain acceptance; reconcile fundamental knowledge with actual changes while preserving ongoing history. Do not advance with unresolved blocking failures. Each story below is a scope and acceptance brief, not a replacement for the methodology’s own artifacts. Standalone product defects found outside Story work follow the installed Bug Fix Lifecycle (`/rdd-fix`, plus `/rdd-reconcile-fix` for a Documented Fix) rather than a Story.

Story numbers 001–019 and 013a are roadmap identifiers only. Register actual IDs and versions using the completed methodology. Steps 01–18 are operational milestones separate from story IDs. Total: five phases, twenty stories and eighteen operational steps.

For all AI prompts: report changed files, verification commands/results, unresolved blockers and assumptions. Never claim a test passed without evidence. Do not perform publication or destructive operations without human authorization.

## Phase 0 — Project Bootstrap

| ID      | Milestone                       | Actor      | Prerequisites |
|---------|---------------------------------|------------|---------------|
| Step 01 | Create GitHub Repository        | Human      | None          |
| Step 02 | Scaffold Turborepo Monorepo     | AI         | 01            |
| Step 03 | Install RDD Methodology         | Human      | 02            |
| Step 04 | Establish Fundamental Knowledge | Human + AI | 03            |
| Step 05 | Validate Project Bootstrap      | AI + Human | 04            |

### Step 01 — Create GitHub Repository

**Actor:** Human  
**Prerequisites:** None

**Action:** Create a private empty GitHub repository named `rdd-toolkit` (working name). Do not initialize README, license or gitignore remotely. Clone it locally and open the directory in VS Code.

**Execution prompt:**

``` text
No AI prompt required.
```

**Expected outcome and acceptance gate:** Empty local repository connected to the private remote; human verifies access.

### Step 02 — Scaffold Turborepo Monorepo

**Actor:** AI  
**Prerequisites:** 01

**Action:** Scaffold the minimal workspace and verify it.

**Execution prompt:**

``` text
Create a minimal Node.js/TypeScript Turborepo using npm workspaces. Create apps/cli, apps/studio, apps/sandbox, packages/core, packages/methodology, packages/agents and packages/schemas. Configure shared TypeScript settings and build, lint, typecheck and test tasks. Add minimal README, .gitignore and MIT LICENSE. Make Sandbox an independent React/TypeScript/Vite workspace with mock data only; exclude it from production distribution. Avoid unnecessary dependencies. Do not create knowledge, install RDD, implement product functionality or integrate agents. Verify dependency installation, workspace resolution and all configured tasks.
```

**Expected outcome and acceptance gate:** Workspace installs and tasks run successfully; no product logic or knowledge generated.

### Step 03 — Install RDD Methodology

**Actor:** Human  
**Prerequisites:** 02

**Action:** Manually copy the completed methodology, commands, skills, templates, agent instructions and required directory structure into the repository. Do not ask AI to reconstruct them.

**Execution prompt:**

``` text
No AI prompt required.
```

**Expected outcome and acceptance gate:** Installed methodology matches the authoritative source; working copy is available to agents.

### Step 04 — Establish Fundamental Knowledge

**Actor:** Human + AI  
**Prerequisites:** 03

**Action:** Provide this roadmap as separate future-product input; keep actual state distinct from plans.

**Execution prompt:**

``` text
Read the installed RDD methodology and inspect the actual repository. Establish initial fundamental knowledge according to its rules, documenting only the actual scaffold and existing system state. Keep future product requirements and this roadmap as separate planning input. Do not implement functionality, redesign the methodology or invent existing capabilities. Report the documentation structure and any ambiguities.
```

**Expected outcome and acceptance gate:** Fundamental accurately describes current state; future vision remains clearly separate.

### Step 04a — Establish Test Infrastructure

**Actor:** AI Agent

**Prerequisites:**
- Step 04 is completed.
- Project Identity and Global Project Invariants are established in `AGENTS.md`.
- `TEST_METHODOLOGY.md` is installed.
- The initial workspace scaffold and existing baseline tests are operational.

**Objective:**

Establish the minimum functional testing infrastructure required by the RDD Test Methodology before starting product development.

**Actions:**

1. Read `TEST_METHODOLOGY.md` in full and inspect the existing workspace structure, test runners, test commands, and baseline tests.
2. Identify gaps between the existing testing infrastructure and the mandatory requirements of the Test Methodology.
3. Establish `tests/README.md` as the authoritative entry point for project-specific testing infrastructure, documenting:
   - Test runners and test discovery rules.
   - Test locations and execution commands.
   - Workspace dependency and affected-scope selection.
   - Applicable Onion verification procedures.
   - Automated test result reporting.
4. Implement the automated test reporting mechanism in accordance with Section 8 of `TEST_METHODOLOGY.md`. The mechanism must support:
   - Stable, repository-wide test identities.
   - Actual execution outcomes.
   - Execution timestamps with timezone information.
   - Tested Git revision and uncommitted working-tree state.
   - Preservation of previous results for tests not executed during the current run.
   - Accurate recording of failed attempts and reruns.
   - Deterministic, Git-merge-friendly report generation.
5. Establish the `tests/status/` directory and automatically generate `tests/status/TEST-STATUS.md` by executing the existing tests.
6. Verify that the reporting mechanism correctly handles successful executions, failures, partial test runs, and repeated executions using isolated test fixtures.
7. Reconcile the relevant Fundamental Knowledge to reflect the newly established testing infrastructure.

**Constraints:**

- Do not modify the RDD Test Methodology to accommodate implementation limitations.
- Do not manually fabricate or populate automated test execution results.
- Do not introduce product functionality.
- Do not introduce Git dependencies into the distributed RDD Toolkit. Git usage within the Toolkit's own development and testing infrastructure is permitted.
- Do not introduce unnecessary testing frameworks, infrastructure, or speculative automation.
- Do not create specialized test reports before corresponding execution evidence exists.
- Do not register a version or Story.
- Do not commit changes automatically.
- Escalate material ambiguities or requirements that cannot be satisfied within the current bootstrap scope to the Product Owner.

**Expected Outcome:**

The repository has a documented, operational testing infrastructure that supports the applicable requirements of the RDD Test Methodology and automatically records actual test execution results.

**Acceptance Gate:**

- [ ] `tests/README.md` accurately describes the implemented testing infrastructure.
- [ ] All existing baseline tests remain discoverable and pass.
- [ ] Automated test reporting satisfies the reporting contract defined in `TEST_METHODOLOGY.md`.
- [ ] `tests/status/TEST-STATUS.md` is generated from actual test executions.
- [ ] Reporting behavior is verified using isolated test fixtures.
- [ ] Build, lint, typecheck, and test commands pass.
- [ ] Relevant Fundamental Knowledge reflects the actual implementation.
- [ ] No product functionality or unintended dependencies have been introduced.
- [ ] Remaining limitations and deferred infrastructure requirements are explicitly reported.
- [ ] Product Owner approves the result before proceeding to Step 05.

### Step 05 — Validate Project Bootstrap

**Actor:** AI + Human  
**Prerequisites:** 04

**Action:** Review readiness and manually commit the accepted bootstrap.

**Execution prompt:**

``` text
Verify workspace resolution, build, lint, typecheck and test; inspect installed methodology, commands, skills, templates and internal references. Check fundamental against the actual repository and confirm no premature product implementation. Report evidence and blockers. Do not modify the methodology automatically.
```

**Expected outcome and acceptance gate:** All bootstrap checks pass or blockers are resolved; human accepts and creates the initial commit.

## Phase 1 — RDD Core & CLI Development

| ID        | Milestone                       | Actor      | Prerequisites |
|-----------|---------------------------------|------------|---------------|
| Story 001 | CLI Foundation                  | AI + Human | 05            |
| Story 002 | Methodology Distribution        | AI + Human | 001           |
| Story 003 | Project Initialization          | AI + Human | 002           |
| Story 004 | AI Agent Integrations           | AI + Human | 003           |
| Story 005 | Existing Project Adoption       | AI + Human | 004           |
| Story 006 | Project Validation              | AI + Human | 005           |
| Story 007 | Methodology Updates             | AI + Human | 006           |
| Story 008 | CLI Distribution & Verification | AI + Human | 007           |
| Story 009 | Existing Project Migration      | AI + Human | 008           |

### Story 001 — CLI Foundation

**Actor:** AI + Human  
**Prerequisites:** 05

**Action:** Establish executable CLI and shared Core.

**Specification prompt:**

``` text
Specify the CLI foundation: executable rdd, --help and --version, extensible command registration, consistent errors and exit codes, working-directory resolution and shared Core integration. Include isolated automated tests and local installation verification. Do not implement project initialization, methodology distribution, agent integrations or Studio.
```

**Expected outcome and acceptance gate:** CLI builds, installs locally and runs from a terminal; help/version and error behavior verified.

### Story 002 — Methodology Distribution

**Actor:** AI + Human  
**Prerequisites:** 001

**Action:** Bundle the completed methodology as local resources.

**Specification prompt:**

``` text
Specify local methodology distribution through packages/methodology. Preserve original content and structure; separate the development copy from the distributed copy; independently version methodology and Toolkit. Provide Core resource access and verify package contents against the authoritative source. No remote fetching or translation of workflow rules into TypeScript.
```

**Expected outcome and acceptance gate:** Complete versioned resources accessible offline; package inclusion and content fidelity tested.

### Story 003 — Project Initialization

**Actor:** AI + Human  
**Prerequisites:** 002

**Action:** Initialize new local RDD projects safely.

**Specification prompt:**

``` text
Specify an explicit project initialization command for arbitrary local directories. Install the bundled methodology and required structure, create a project-local manifest with version and managed-resource metadata, and protect existing files. Preview or confirm potentially conflicting changes; never overwrite user content silently. Design the interface for agent selection to be completed in Story 004. No Git detection, network dependency or global configuration.
```

**Expected outcome and acceptance gate:** Clean temporary directories initialize correctly; repeated runs and collisions are safe; no history or unrelated files overwritten.

### Story 004 — AI Agent Integrations

**Actor:** AI + Human  
**Prerequisites:** 003

**Action:** Support Claude Code through a shared, extensible adapter contract. (Revised 2026-12-06 by Product Owner decision: the original scope also named Gemini CLI, which is removed from v1.)

**Specification prompt:**

``` text
Specify a shared agent adapter contract and an adapter for official locally installed Claude Code, the only production adapter in v1. Detect availability, let users select integrations during initialization, install appropriate commands/skills according to the authoritative methodology and support local agent invocation. Use existing agent authentication; do not collect credentials, implement an AI API or parse semantic output. Test missing agents and installation conflicts with mocks, verify extensibility with a test-only adapter, and run isolated real-agent checks on explicit request.
```

**Expected outcome and acceptance gate:** The Claude Code adapter works; selection and missing-agent behavior verified; the contract accepts a test-only adapter; no credentials stored.

### Story 005 — Existing Project Adoption

**Actor:** AI + Human  
**Prerequisites:** 004

**Action:** Safely attach Toolkit to existing RDD projects.

**Specification prompt:**

``` text
Specify explicit adoption of existing local RDD projects. Inspect structure and managed resources, identify conflicts and establish manifest metadata only with appropriate confirmation. Preserve user documents, commands, customizations and historical snapshots. Do not silently migrate or rewrite methodology. No Git assumptions.
```

**Expected outcome and acceptance gate:** Fixture projects can be adopted without loss; ambiguous or conflicting cases are reported; repeat adoption is safe.

**Product decision (raised 2026-12-06 from the Story 005 specification, open question OQ-3; resolved 2026-12-07 by Story 009, decision D-02):** Story 005 adopts a project only when at least one governing document is byte-identical to the bundled methodology, and refuses it when none matches, which can happen with a heavily customized project or one on an earlier methodology version (such a project is not refused as such; one with a matching governing document is adopted partially, with nothing migrated). The Toolkit carries a single methodology version, so it has no baseline for an older one. Such a project, and any project without RDD, reaches the bundled methodology through migration and not through the CLI: it is prepared with the documented AI-assisted preparation procedure, initialized with `rdd init --agent claude-code` and migrated with the migration Skill (Story 009), which treats its legacy governing documents as evidence and not as the methodology. Compatible RDD projects continue to use `rdd adopt` (without a Toolkit manifest) or `rdd update` (already initialized), and may also invoke the migration Skill when every prerequisite of the Skill is satisfied and the project's migration Story has never been closed.

### Story 006 — Project Validation

**Actor:** AI + Human  
**Prerequisites:** 005

**Action:** Provide deterministic structural diagnostics.

**Specification prompt:**

``` text
Specify a structural validation command based on the installed methodology's actual file and directory contracts. Report missing or inconsistent resources, manifest discrepancies and actionable diagnostics with consistent exit codes. Do not judge document semantics, enforce workflow progression or automatically repair anything. Use temporary fixtures.
```

**Expected outcome and acceptance gate:** Valid fixtures pass; invalid fixtures produce accurate diagnostics without mutation.

### Story 007 — Methodology Updates

**Actor:** AI + Human  
**Prerequisites:** 006

**Action:** Implement explicit, safe methodology updates.

**Specification prompt:**

``` text
Specify an opt-in methodology update operation with independent version comparison, managed-file checksums, change preview, conflict detection and confirmation. Preserve custom files, fundamental content and ongoing historical snapshots. Define safe failure recovery and test interrupted/conflicting updates. Never update methodology merely because Toolkit was upgraded.
```

**Expected outcome and acceptance gate:** Updates are explicit and verifiable; modified files and history are protected; failure leaves a recoverable state.

### Story 008 — CLI Distribution & Verification

**Actor:** AI + Human  
**Prerequisites:** 007

**Action:** Complete CLI packaging and verification before Studio.

**Specification prompt:**

``` text
Specify CLI distribution readiness: npm executable mapping, local tarball packaging, bundled methodology and adapters, clean installation and end-to-end command tests. Verify macOS; verify Linux only if practical and supported. Exclude Sandbox, internal knowledge and test fixtures. No public publication yet. Keep packaging extensible for prebuilt Studio.
```

**Expected outcome and acceptance gate:** CLI installs from a local tarball and all supported operations pass isolated checks; platform limitations documented.

### Story 009 — Existing Project Migration

**Actor:** AI + Human  
**Prerequisites:** 008

**Action:** Migrate existing software projects into RDD.

**Specification prompt:**

``` text
Specify existing project migration: the migration Skill and the dedicated migration Story 000, an AI-assisted preparation procedure usable before installation, the migration protocol in the governing methodology with a new methodology version, and the Claude Code integration's four-import CLAUDE.md with a safe transition for existing projects. Support projects without RDD and projects on earlier or incompatible RDD methodologies; compatible RDD projects continue to use adoption and update, and may also invoke the migration Skill when every prerequisite of the Skill is satisfied and the project's migration Story has never been closed. Establish the implemented state from code, configuration and tests; stage knowledge for review before promoting it into Fundamental; preserve legacy documents until the Product Owner approves their disposition; support interruption recovery, exclusive session ownership and permanent closure; protect sensitive information and application artifacts. Add no CLI command and weaken no initialization protection.
```

**Expected outcome and acceptance gate:** A project without trustworthy RDD knowledge reaches a reviewed initial Fundamental through a resumable migration; compatible RDD projects continue with adoption or update and may also migrate; verified with deterministic checks and explicitly authorized real-agent runs on synthetic projects of unrelated technologies.

## Phase 2 — RDD Studio Development

| ID        | Milestone                         | Actor      | Prerequisites |
|-----------|-----------------------------------|------------|---------------|
| Story 010 | Studio Foundation                 | AI + Human | 009           |
| Story 011 | Project State & File System       | AI + Human | 010           |
| Story 012 | Terminal Integration              | AI + Human | 011           |
| Story 013 | Document Viewer & Editor          | AI + Human | 011, 012      |
| Story 013a | Machine-Readable Record Contracts | AI + Human | 013           |
| Story 014 | Visual World Foundation           | AI + Human | 013a          |
| Story 015 | Fundamental Visualization         | AI + Human | 014           |
| Story 016 | Ongoing Visualization             | AI + Human | 015           |
| Story 017 | Visual Command Execution          | AI + Human | 016, 012      |
| Story 018 | Version Release & Archive         | AI + Human | 017           |
| Story 019 | Studio Integration & Verification | AI + Human | 018           |

### Story 010 — Studio Foundation

**Actor:** AI + Human  
**Prerequisites:** 009

**Action:** Launch local Studio through CLI.

**Specification prompt:**

``` text
Specify rdd studio launching a local Node server and browser for the current project. Use React/TypeScript/Vite and evaluate Fastify for the server. Bind to localhost, protect HTTP and WebSocket access against unauthorized origins/requests, handle port conflicts and lifecycle cleanup. One instance per project; no registry or switching. No database or cloud.
```

**Expected outcome and acceptance gate:** Browser opens correct project; multiple instances use independent ports; security and shutdown tested.

### Story 011 — Project State & File System

**Actor:** AI + Human  
**Prerequisites:** 010

**Action:** Build a truthful live filesystem model.

**Specification prompt:**

``` text
Specify initial project scanning and real-time filesystem observation, including external edits, additions, renames and deletions. Derive visual state from actual files and directories; missing resources must disappear rather than be synthesized. Keep transient command activity separate from persistent filesystem state. Handle watcher errors and path containment. Do not block viewing due to validation errors.
```

**Expected outcome and acceptance gate:** Fixtures reflect changes without restart; missing resources remain missing; containment and watcher recovery verified.

### Story 012 — Terminal Integration

**Actor:** AI + Human  
**Prerequisites:** 011

**Action:** Provide ordinary multi-tab terminal.

**Specification prompt:**

``` text
Specify full local terminal tabs using xterm.js, node-pty and WebSocket or justified equivalents. Start shells in project root, allow arbitrary installed agents and ordinary commands, support input, resize, tab lifecycle and cleanup. User answers agent questions and permissions directly. No custom chat or approval layer. Terminal has normal local permissions; disclose this clearly.
```

**Expected outcome and acceptance gate:** Multiple terminals work independently; interactive agents and shell input function; sessions clean up correctly.

### Story 013 — Document Viewer & Editor

**Actor:** AI + Human  
**Prerequisites:** 011, 012

**Action:** Create focused Markdown workspace.

**Specification prompt:**

``` text
Specify Markdown Preview and Source modes, autosave, internal links and safe concurrent-edit handling. Evaluate CodeMirror 6. Restrict visual browsing to knowledge; allow supported linked source files within project root as read-only syntax-highlighted previews. Block traversal and symlink escapes. Do not add a generic code editor or file tree. Theme is the only user-facing setting.
```

**Expected outcome and acceptance gate:** Markdown edits persist; conflicts do not silently overwrite external changes; links and containment tested.

### Story 013a — Machine-Readable Record Contracts

**Actor:** AI + Human  
**Prerequisites:** 013

**Action:** Define methodology-owned contracts for authoritative recorded state.

**Specification prompt:**

``` text
Specify machine-readable contracts, owned by the methodology, for the authoritative state recorded in existing Markdown: Story stage states, version status and metadata, Issue and Release Blocker registries, parent-slice task progress, and the existing Story 000 record. Use existing headings and table headers as anchors, without HTML markers. Use a state-first cell rule with an explicit separator grammar, and closed sets of terms, including the Release Blocker statuses Open, Resolved and Withdrawn. Every value reads as a value or as Missing, Unreadable, Invalid, Ambiguous or Unsupported, never a default; multiple matching sections or tables are Ambiguous. Markdown remains the single source of truth. The Version Stories table remains a non-authoritative summary. Stop generating the redundant Story closure status line. Support one current contract, in methodology 2.2.0 only: no legacy parsing, historical format recognition or automatic conversion, and no rewriting of historical documents. Provide a deterministic Core reader and limited contract-conformance reporting in rdd validate. Lifecycle semantics and Product Owner authority are unchanged; deterministic consumers read and never decide. Future Studio visualization enhances progressively: navigation never depends on recognition or state extraction. Implement no visual representation. Freeze 2.2.0 under the existing versioning rules, coordinated with Story 009's unfinished 2.1.0 finalization.
```

**Expected outcome and acceptance gate:** Contracts are defined once in the methodology and referenced by the Skills. The reader returns values or explicit diagnostics for valid and invalid fixtures. `rdd validate` reports conformance. Existing documents are untouched. Methodology 2.2.0 is delivered through the explicit update path.

### Story 014 — Visual World Foundation

**Actor:** AI + Human  
**Prerequisites:** 013a

**Action:** Experiment in Sandbox and establish visual primitives.

**Specification prompt:**

``` text
Specify a lightweight symbolic 2D world with curved Earth horizon, sky, horizontal carousel, camera/hero transitions, day/night theme and reduced-motion support. Experiment in apps/sandbox with mock data before selecting rendering technology (SVG/CSS, PixiJS or justified alternative). Explore varied scalable skyscraper facades and stable appearances. No heavy 3D or production dependency on Sandbox. Transfer only accepted visual primitives.
```

**Expected outcome and acceptance gate:** Human accepts visual prototype; rendering approach justified; performance and accessibility checked; reusable primitives integrated.

### Story 015 — Fundamental Visualization

**Actor:** AI + Human  
**Prerequisites:** 014

**Action:** Render recursive fundamental knowledge.

**Specification prompt:**

``` text
Specify skyscrapers representing actual folders at the current fundamental level, with heights reflecting document volume and varied stable facades. Horizontal navigation; entering a building uses camera/hero transition into child buildings and document billboards, recursively at arbitrary depth. Display names only, no excerpts. Clicking a billboard transitions to the framed Markdown viewer/editor. Reflect filesystem changes and handle empty folders.
```

**Expected outcome and acceptance gate:** Nested fixture structures render and navigate correctly; documents open; no phantom buildings; visual acceptance by human.

### Story 016 — Ongoing Visualization

**Actor:** AI + Human  
**Prerequisites:** 015

**Action:** Render current version and stories.

**Specification prompt:**

``` text
Specify a factory representing ongoing knowledge. Entering shows one rocket for the current version, with one transparent hose per actual story and fill reflecting completed methodology stages. Clicking a hose opens story documents. Derive progress from the authoritative methodology's observable artifacts, not invented workflow rules. Handle missing or ambiguous state transparently.
```

**Expected outcome and acceptance gate:** Current version and stories match actual files; stage progress is grounded; missing/deleted stories disappear.

### Story 017 — Visual Command Execution

**Actor:** AI + Human  
**Prerequisites:** 016, 012

**Action:** Connect visual controls to agent terminals.

**Specification prompt:**

``` text
Specify visual controls for available methodology commands. Factory plus opens a prompt input and sends /rdd-specify plus user text to a selected supported interactive agent terminal, using the installed command contract. Show transient skeleton hose and activity indicator while running; user handles questions in terminal. Verify actual expected filesystem artifacts before replacing skeleton with real hose. If unsuccessful, retain a clear unresolved state and terminal access. Investigate reliable command completion separately from persistent PTY lifetime; do not infer success from semantic AI output. Missing commands remove corresponding controls. Avoid shell injection and accidental submission.
```

**Expected outcome and acceptance gate:** Successful and failed scenarios verified with fixtures and agent checks; external changes reflected; no fake completion or duplicate story.

### Story 018 — Version Release & Archive

**Actor:** AI + Human  
**Prerequisites:** 017

**Action:** Visualize release and historical versions.

**Specification prompt:**

``` text
Specify release control when the authoritative methodology indicates all required stories are closed. Invoke the existing release operation rather than inventing one. After confirmed actual release, animate rocket launch and transformation into a persistent labeled satellite. Satellites open read-only plain historical version/story/document lists. Preserve historical snapshots and support reduced motion. Never animate successful release before actual state confirms it.
```

**Expected outcome and acceptance gate:** Release success/failure behavior verified; satellites correspond to released versions; archive read-only and history unchanged.

### Story 019 — Studio Integration & Verification

**Actor:** AI + Human  
**Prerequisites:** 018

**Action:** Complete and verify the full product.

**Specification prompt:**

``` text
Specify integrated verification of CLI launch, local server security, filesystem observation, terminals, editor, visual navigation, command execution and release/archive. Package prebuilt Studio with CLI, Core, methodology and adapters in one npm distribution. Exclude Sandbox and internal artifacts. Use isolated fixtures and real-agent smoke checks; no Clutchbook testing yet. Document supported platforms and known limitations.
```

**Expected outcome and acceptance gate:** Full Toolkit works from a clean local installation; integration tests pass; human accepts visual and functional experience.

## Phase 3 — Distribution & Real-World Validation

| ID      | Milestone                       | Actor      | Prerequisites |
|---------|---------------------------------|------------|---------------|
| Step 06 | Production Package Build        | AI         | 019           |
| Step 07 | Clean Installation Verification | AI + Human | 06            |
| Step 08 | Clutchbook Integration          | Human + AI | 07            |
| Step 09 | Real-World Usage                | Human      | 08            |
| Step 10 | Stabilization                   | Human + AI | 09            |
| Step 11 | Release Readiness Review        | Human + AI | 10            |

### Step 06 — Production Package Build

**Actor:** AI  
**Prerequisites:** 019

**Action:** Build and inspect local distribution.

**Execution prompt:**

``` text
Build the complete Toolkit and run npm pack locally. Inspect tarball contents and executable mapping; include prebuilt Studio, CLI, Core, methodology and adapters. Exclude Sandbox, internal knowledge, test data, secrets and unnecessary files. Record package version, checksum and verification results. Do not publish.
```

**Expected outcome and acceptance gate:** Verified local tarball ready for installation.

### Step 07 — Clean Installation Verification

**Actor:** AI + Human  
**Prerequisites:** 06

**Action:** Install tarball in a clean isolated environment.

**Execution prompt:**

``` text
Install the tarball in a clean environment and test CLI help/version, initialization, adoption, validation, explicit updates and Studio launch with isolated fixtures. Verify runtime dependencies, offline methodology access and supported platform behavior. Do not use Clutchbook or publish.
```

**Expected outcome and acceptance gate:** Clean install works without repository access or additional build steps.

### Step 08 — Clutchbook Integration

**Actor:** Human + AI  
**Prerequisites:** 07

**Action:** First real-world integration only after full Toolkit readiness. Classify the project first. A compatible RDD project without a Toolkit manifest (at least one governing document byte-identical to the bundled methodology) is adopted with `rdd adopt`; a compatible RDD project that is already initialized (a valid manifest) is moved to the bundled methodology with `rdd update` when its methodology is earlier. A project without RDD, or on an earlier or incompatible methodology, follows the documented preparation procedure, initialization with the Claude Code integration, explicit version registration and the migration Skill. A compatible project may also invoke the migration Skill when every prerequisite of the Skill is satisfied and the project's migration Story has never been closed.

**Execution prompt:**

``` text
Inspect the existing Clutchbook structure without mutation and classify it as a compatible RDD project without a Toolkit manifest, a compatible RDD project that is already initialized, or a project that requires migration. For a compatible project without a Toolkit manifest, prepare an adoption preview using the verified Toolkit, identify conflicts and confirm preservation of existing documentation, customizations and historical snapshots, and apply adoption only after human approval. For a compatible project that is already initialized, review the update preview, confirm that customized files and historical snapshots are preserved, and apply the update only after human approval of the reviewed plan. For a project that requires migration, follow the documented preparation procedure and the migration Skill, preserve the original documentation until the Product Owner approves each disposition, and apply every relocation and disposition only after human approval. A compatible project may additionally run the migration Skill under the conditions stated in the action. In every case verify the resulting state and launch Studio. Do not redesign Clutchbook or its methodology.
```

**Expected outcome and acceptance gate:** Human confirms safe adoption, update or migration and existing history preserved.

### Step 09 — Real-World Usage

**Actor:** Human  
**Prerequisites:** 08

**Action:** Use Toolkit for genuine Clutchbook development; record friction, defects and desired improvements. No fixed duration.

**Execution prompt:**

``` text
Optional AI assistance: Organize observed Toolkit issues into reproducible reports with expected/actual behavior, without exposing private Clutchbook data.
```

**Expected outcome and acceptance gate:** Human has enough real experience to judge reliability and usefulness.

### Step 10 — Stabilization

**Actor:** Human + AI  
**Prerequisites:** 09

**Action:** Address findings as new RDD stories in Toolkit repository.

**Execution prompt:**

``` text
Turn approved real-world findings into scoped RDD stories in the Toolkit repository. Follow the installed methodology, add isolated regression tests, reconcile knowledge and rebuild/reinstall as necessary. Do not patch Toolkit chaotically or use private Clutchbook data in public fixtures.
```

**Expected outcome and acceptance gate:** Blocking defects resolved and regression checks pass; human accepts usability.

### Step 11 — Release Readiness Review

**Actor:** Human + AI  
**Prerequisites:** 10

**Action:** Decide whether product is ready for public release.

**Execution prompt:**

``` text
Review full product against this roadmap, actual methodology, test evidence, installation results and real-world feedback. Identify blockers, supported platforms and known limitations. Do not publish. Provide a clear readiness report for human decision.
```

**Expected outcome and acceptance gate:** Human is comfortable continuing to use and recommending Toolkit; no unresolved release blockers.

## Phase 4 — Public Release & Announcement

| ID      | Milestone                        | Actor      | Prerequisites |
|---------|----------------------------------|------------|---------------|
| Step 12 | Public Documentation             | Human + AI | 11            |
| Step 13 | Security & License Review        | Human + AI | 12            |
| Step 14 | Final Release Build              | AI         | 13            |
| Step 15 | GitHub Public Release            | Human      | 14            |
| Step 16 | npm Public Release               | Human      | 15            |
| Step 17 | Public Installation Verification | Human + AI | 16            |
| Step 18 | Medium Article & Announcement    | Human + AI | 17            |

### Step 12 — Public Documentation

**Actor:** Human + AI  
**Prerequisites:** 11

**Action:** Prepare public-facing documentation and demo.

**Execution prompt:**

``` text
Draft English README, methodology overview, installation and CLI usage, Studio guide, supported platforms, security model, troubleshooting, contribution guidance and demo materials. Use verified behavior only. Explain RDD's fundamental/ongoing distinction and reconciliation without rewriting authoritative methodology. Exclude private Clutchbook information.
```

**Expected outcome and acceptance gate:** Human approves accurate documentation and demonstration.

### Step 13 — Security & License Review

**Actor:** Human + AI  
**Prerequisites:** 12

**Action:** Audit public exposure and MIT compatibility.

**Execution prompt:**

``` text
Review repository including Git history, package contents, dependencies, licenses, secrets, private data and internal Clutchbook references. Review local server, terminal and filesystem security boundaries. Verify MIT notices and third-party obligations. Report remediation needs; do not rewrite history, rotate credentials or publish without human authorization.
```

**Expected outcome and acceptance gate:** No unresolved security/privacy/license blockers; human approves disclosure of repository.

### Step 14 — Final Release Build

**Actor:** AI  
**Prerequisites:** 13

**Action:** Produce final reproducible release candidate.

**Execution prompt:**

``` text
Build final release candidate, run full supported test suite, inspect npm pack contents, verify clean install, version consistency, release notes and package metadata. Record evidence and checksum. Do not publish.
```

**Expected outcome and acceptance gate:** Accepted release candidate and exact artifact identified.

### Step 15 — GitHub Public Release

**Actor:** Human  
**Prerequisites:** 14

**Action:** Manually verify repository visibility decision, make repository public, create appropriate release/tag and attach approved notes. Confirm no private material is exposed.

**Execution prompt:**

``` text
No AI publication action required.
```

**Expected outcome and acceptance gate:** Public repository and release accessible; approved version matches candidate.

### Step 16 — npm Public Release

**Actor:** Human  
**Prerequisites:** 15

**Action:** Confirm final npm name availability, account access and publishing requirements. Publish the exact verified package using appropriate npm authentication and public access settings. Never share credentials with AI.

**Execution prompt:**

``` text
No AI publication action required.
```

**Expected outcome and acceptance gate:** Correct package/version publicly available; metadata and links verified.

### Step 17 — Public Installation Verification

**Actor:** Human + AI  
**Prerequisites:** 16

**Action:** Verify actual public distribution.

**Execution prompt:**

``` text
Install the published package from the public npm registry in a clean environment. Verify version, help, initialization and Studio launch with an isolated fixture. Compare package contents to accepted candidate and report discrepancies. Do not modify publication automatically.
```

**Expected outcome and acceptance gate:** Public installation works as documented; discrepancies resolved before announcement.

### Step 18 — Medium Article & Announcement

**Actor:** Human + AI  
**Prerequisites:** 17

**Action:** Publish the story of RDD and Toolkit.

**Execution prompt:**

``` text
Draft an English Medium article titled 'Welcome to Reconciliation-Driven Development: A New Approach to AI-Native Software Engineering'. Explain the documentation fragmentation problem, fundamental versus ongoing knowledge, reconciliation, how Toolkit and Studio support the methodology, and verified real-world experience. Include approved screenshots/demo and public repository/npm links. Avoid unsupported novelty or performance claims and private project data. Human reviews and publishes.
```

**Expected outcome and acceptance gate:** Article approved and published by human; links and installation instructions verified.

## 3. Decisions intentionally deferred

Actual story IDs/version boundaries, exact command names other than agreed examples, npm package name, manifest schema, CLI parser and rendering library are determined through the installed methodology. Reliable interactive command completion is a technical investigation, not an assumed solved problem. Linux support is conditional on verification. Real-world validation has no arbitrary deadline. The final release mechanism must follow the completed methodology, not a reconstructed approximation.

This roadmap does not include or reproduce the authoritative RDD files, which the human will install during Step 03. No repository, implementation, tests, package publication or external account actions have been performed by preparing this document.

## 4. Definition of done

All five phase gates accepted; twenty planned stories completed or explicitly revised through RDD; actual fundamental knowledge reconciled; historical snapshots preserved; one publicly installable MIT-licensed Toolkit package with CLI and Studio; public documentation and announcement verified. Any new stabilization stories follow the same methodology.

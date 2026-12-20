# Currency assessment: the first Documentation update (slice 7, MV-07)

Story v3/004, slice 7.1 (FR-035, FR-049; PM-1, active since 2026-12-16 22:03 CST). Prepared 2026-12-16. **Status: complete.** The wording of §6 was approved at CP-W (2026-12-16; W-1 with the Product Owner's revised definition, §7), applied, and every affected page verified (§8).

## 1. Scope and method

- **From:** the content's verified basis, `b1ee83d6d0448f24338e78cd1d661ecf8013a57a` (v2, as `presentation-1` describes).
- **To (proposed described revision):** `f3c528108ecea15966b6583c8732834ee32e2548`, the commit of Story v3/003, which is the last commit that changes the product. Its version hub reads `In Development`, so the update's `productRelease` would be `v3-development@f3c5281…` (FR-026). No declared source differs between `f3c5281` and the current `HEAD` `9e8e00c`; the two later commits add this Story's own deliverables and change no product file.
- **Precondition held:** Story v3/003's work is committed (`f3c5281`); uncommitted work was not used as evidence.
- **Method, as the task requires:**
  1. `tools/presentation impact` on the committed state (§2);
  2. a review of every commit from `b1ee83d` to `f3c5281` that changes a declared source, by the Fundamental facts it establishes (§3);
  3. a search of all 40 pages for the statements those facts bear on, and a check of Landing Story v1/004's 83 release-dependent statements against their triggers (§5);
  4. a separate assessment of each capability whose availability term changes (§4).

## 2. Impact result

`node tools/presentation/dist/cli.js impact` (2026-12-16, about 22:00 CST; exit 1): **27 of 40 pages** have declared sources changed since `b1ee83d`, none missing:

`introduction`, `introduction/why-rdd`, `getting-started`, `getting-started/installation`, `getting-started/new-project`, `getting-started/existing-project`, `concepts/governing-documents`, `concepts/roles`, `concepts/versions`, `story-lifecycle`, `guides/ai-agents`, `guides/testing`, `guides/parallel-work`, `guides/versions`, `guides/product-methodology`, `guides/updating`, `studio`, `studio/visual-world`, `studio/knowledge`, `studio/terminals`, `reference/cli`, `reference/skills`, `reference/agent-integrations`, `reference/project-structure`, `reference/records`, `reference/platforms`, `reference/troubleshooting`.

It includes Platforms and Agent integrations (AC-015).

## 3. Changes reviewed

16 declared sources changed, in three commits:

| Commit | Story | Declared sources changed |
|---|---|---|
| `59f5a8f` Add OpenAI Codex as a supported agent | v3/002 | `apps/cli/src/commands/{adopt,agent,init}.ts`, `apps/studio/src/page/WorldLayout.tsx`, `…/commands/PaperComposer.tsx`, `…/commands/composer.ts`, `packages/core/src/update/apply.ts`, `tools/distribution/contract/PLATFORMS.md` |
| `9b495ad` Reconcile Story v3/002 | v3/002 | `knowledge/fundamental/product/{agent-integrations,cli,distribution,methodology-updates,project-adoption,project-initialization,studio}.md`, `knowledge/fundamental/methodology/distributed-methodology.md` |
| `f3c5281` Implement and reconcile Story v3/003 | v3/003 | `knowledge/fundamental/product/studio.md` |

The facts they establish, from the reconciled Fundamental knowledge:

| # | Fact in the development state | Evidence |
|---|---|---|
| F-1 | **OpenAI Codex is a second supported agent** (`codex`), beside Claude Code, through the same adapter contract; its integration installs the 13 distributed Skills at `.agents/skills/<name>/SKILL.md` | `agent-integrations.md` (intro, the `codex` integration, "OpenAI Codex"); `distribution.md`; `PLATFORMS.md`; `distributed-methodology.md` |
| F-2 | Codex was verified against a real Codex **0.178.0, on macOS 27.2 only**, in throwaway projects and **not from a package**: Skill selection by path, `AGENTS.md` loading except in an untrusted folder, model and effort, `--no-daemon`, one full small Story, one cross-agent handoff. Not verified or not supported: continuing a Codex conversation from Studio, commands other than `/rdd-plan` from Studio, `rdd-migrate` on Codex; Issue `Q-027` | `agent-integrations.md` "Verified against the real Codex", "Not verified or not supported"; `PLATFORMS.md` (Codex disclosure) |
| F-3 | **An integration can be added to, or completed in, an initialized project** with `rdd init --agent <ids>` (manifest decides first; never repairs; refused at an earlier or later methodology version; commit point the manifest); `rdd adopt --agent` on an initialized project now points to it | `project-initialization.md` "Adding or completing an integration"; `project-adoption.md`; `cli.md`; `PLATFORMS.md` |
| F-4 | Studio's commands are per agent: the user chooses among recorded integrations; Codex takes a typed model id, efforts including `xhigh`, no continuation, `/model` for changing effort; closing a terminal does not end a command the agent already launched (`Q-027`) | `studio.md` "Commands"; the Studio code changes above |
| F-5 | `rdd update` plans both recorded integrations in one plan | `methodology-updates.md` |
| F-6 | Studio's Preview has one approved appearance (Story v3/003), verified in Safari 27.2 and Chrome 159 and accepted by hand | `studio.md` "How Preview looks" |
| F-7 | The package contract holds 209 entries (206 before) | `distribution.md` |

**None of these is in a verified package.** The Toolkit's last verified package is Story v2/012's final candidate (December 2026), on which the imported pages' statuses rest; no candidate was built after it ([research notes](./research-notes.md); Landing's release-dependency record §3). F-1 to F-7 exist in the reconciled, committed development state only.

## 4. Separate assessments (OQ-5 B)

### A-1 The OpenAI Codex integration

- **What exists:** F-1, F-4, F-5, committed and reconciled (Story v3/002, `9b495ad`).
- **What was verified, and its limits:** F-2. Every real-agent result is from development builds, one Codex version and one operating system; no package containing Codex was built or verified.
- **Assessment:** the imported pages say "Not available", which is wrong for the development state (the capability exists). "Available" and "Available with limitations" would claim a usable version, which there is not. **Proposed term: In development**, with what exists and what was verified, and no usage instructions.

### A-2 Adding an agent integration to an initialized project

- **What exists:** F-3, committed and reconciled (Story v3/002). Issue `Q-006`, which records the former limitation, is a registry matter of its own and is not changed here.
- **What was verified, and its limits:** Fundamental records the operation's behavior, and this assessment found no statement of a verification specific to it beyond Story v3/002's own records; no verified package includes it. No real agent is involved: the operation installs files and runs no agent.
- **Assessment:** "Not available" is wrong for the development state; a usable version does not exist. **Proposed term: In development.**

### Unchanged by this assessment

Installation (`Not available`), migration (`Experimental`, `RB-005` open), the platform statements, Studio's status, the methodology version (2.2.0) and every other term stay as they are: no trigger for them fired (§5.2).

## 5. Pages and statements

### 5.1 Affected statements and proposed outcomes

**W** marks a change whose wording is the subject of CP-W (§6); nothing is changed before the Product Owner approves it.

| Page | Section | Statement now | Outcome |
|---|---|---|---|
| `reference/platforms` | `#availability` | The definition of **In development** | W-1 |
| `reference/platforms` | Introduction | Statuses refer to the last verified package | W-2 |
| `reference/platforms` | `#summary` | Claude Code integration "The only supported agent"; adding an integration **Not available**; "Agents other than Claude Code, including OpenAI Codex" **Not available** | W-3 |
| `reference/platforms` | `#agents` | "Claude Code is the only supported AI agent"; Codex **Not available** | W-3 |
| `reference/platforms` | `#not-available` | Codex and adding an integration **Not available** | W-3, W-4; a new section `#in-development` holds both |
| `reference/agent-integrations` | `#supported` | Codex row **Not available**; "Claude Code is the only supported agent" | W-3 |
| `reference/agent-integrations` | `#choosing`, `#limitations` | "the choice is fixed", "an integration cannot be added afterwards" | W-4 |
| `reference/cli` | `#init` | `--agent`: "The only id is `claude-code`"; an initialized project refused because adding is not available | W-3, W-4 |
| `reference/troubleshooting` | `#integration` | Adding an integration is **Not available** | W-4 |
| `reference/glossary` | Agent integration, Integration id | "The only one is the Claude Code integration" | W-3 |
| `introduction/why-rdd` | `#does-not-fit` | "RDD Toolkit supports one agent integration, Claude Code" | W-3 |
| `getting-started` | Introduction | "Claude Code is the only supported AI agent" | W-3 |
| `getting-started/existing-project` | `#adopt` | An integration not chosen at adoption cannot be added later | W-4 |
| `guides/ai-agents` | Introduction | "Claude Code is the only supported agent" | W-3 |
| `studio` | `#status`, "Studio does not" list | "Claude Code is the only agent Studio can send commands to"; does not "run any agent other than Claude Code" | W-3 |

**Declarations.** `reference/glossary` declares only `visual-world.md`, so `impact` did not flag it although two of its entries restate agent facts; the release-dependency check found it (§5.2). When it is verified, its declaration gains `knowledge/fundamental/product/agent-integrations.md` and `project-initialization.md`. Each updated page is then re-verified with `verify-page`, citing this assessment.

### 5.2 Landing Story v1/004's release-dependent statements

83 statements, each with its trigger, at Landing `e0f52e4`. Fired by the committed changes: **"Integration added"** (and "…OpenAI Codex or another agent") and **"Adding an integration to an initialized project becomes possible (`Q-006`)"**: 17 statements on 13 pages, all covered by §5.1 or by the outcomes below. Not fired: Toolkit published; `RB-004` or `RB-005` resolved; bundled methodology changed (still 2.2.0); platform support changed; `Q-003`, `Q-009`, `Q-020` resolved; Claude Code versions checked; an earlier methodology made adoptable; a new package candidate; Studio's page sending a settings request (Story v3/003 changed no settings request).

Fired statements whose text stays accurate, because they describe the verified package and the Claude Code integration only:

| Page | Statement | Outcome and reason |
|---|---|---|
| `getting-started/installation` | Claude Code row of the requirements; `rdd agents` reports Claude Code | Unaffected: true for the verified package, which these instructions install and use |
| `getting-started/new-project` | The procedure uses `rdd init --agent claude-code` | Unaffected: a valid procedure with the verified package; the page states no exclusivity |
| `guides/updating` | A recorded integration's files, for Claude Code, under `.claude/skills/` and `CLAUDE.md` | Unaffected: stated for Claude Code, not as the only case |
| `studio/terminals` | The letter offers "Start a new Claude Code session", Claude Code's models and efforts | Unaffected: the verified package's letter; Codex's letter belongs to the In-development integration and is not described (W-0) |
| `reference/troubleshooting` | `unknown integration id "<id>"; supported: claude-code` | Unaffected: the verified package's message, quoted exactly |

### 5.3 The other impact pages: unaffected

| Pages | Reason |
|---|---|
| `introduction`, `concepts/governing-documents`, `concepts/roles`, `concepts/versions`, `story-lifecycle`, `guides/testing`, `guides/parallel-work`, `guides/versions`, `guides/product-methodology` | Their declared Fundamental files changed only in the Codex and adding-an-integration facts (F-1, F-3, F-5), which no statement on these pages restates |
| `reference/skills`, `reference/records`, `reference/project-structure` | Their agent statements are conditioned on the Claude Code integration ("Present only with the Claude Code integration"), which stays true; no statement says that integration is the only one |
| `studio/visual-world` | `studio.md` changed in Preview's appearance and per-agent commands, neither of which this page states |
| `studio/knowledge` | Its Preview statements (what is rendered, what never runs, links in words) remain true; F-6 adds an appearance the page does not describe, and its browser statement refers to the verified package |

## 6. The wording proposed for CP-W

**W-0, the rule (FR-049).** The Documentation's instructions describe the last verified package. A capability that the reconciled development state has but no verified package includes is **In development**: the Documentation says what exists and what was verified, with its limits, and gives no instructions for it. Instructions that are valid for the verified package stay as they are.

**W-1, the definition** (`reference/platforms`, `#availability`):

> | **In development** | Being built, or present in the Toolkit's development state but not yet in a verified package. Not part of any version you can use. This Documentation says what exists and what was verified, and does not describe how to use it |

**W-2, the introduction of `reference/platforms`** — after "…unless a statement says otherwise.":

> A capability that the Toolkit's development state already has, but that no verified package includes, is **In development**.

**W-3, OpenAI Codex.**

- `reference/platforms` `#summary`: the Claude Code row reads "The supported agent of the verified package. Whether Claude Code loads …"; the Codex row becomes "| The OpenAI Codex integration | **In development** | See [In development](#in-development) |", and a row "| Agents other than Claude Code and OpenAI Codex | **Not available** | See [Not available](#not-available) |".
- `reference/platforms` `#agents`: the lead reads "**Claude Code is the supported AI agent of the verified package.** Its integration is **Available**. …", and the last bullet reads:

  > - **The OpenAI Codex integration is In development**: see [In development](#in-development). Agents other than Claude Code and OpenAI Codex are **Not available**.

- `reference/platforms`, a new section after `#experimental`:

  > ## In development {#in-development}
  >
  > | Capability | Status | What exists, and what was verified |
  > |---|---|---|
  > | The OpenAI Codex integration | **In development** | The Toolkit's development state supports OpenAI Codex as a second agent, beside Claude Code, with the same 13 agent commands. It was checked during development against a real Codex, version 0.178.0 only, on macOS only, in small test projects and not from a verified package; continuing a Codex conversation from Studio is not supported. It is not part of any version you can use, and this Documentation does not describe how to use it |

  (and the W-4 row below)
- `reference/platforms` `#not-available`: the Codex row becomes "| Agents other than Claude Code and OpenAI Codex | **Not available** | Claude Code; OpenAI Codex is [In development](#in-development) |".
- `reference/agent-integrations` `#supported`: "| OpenAI Codex | — | — | **In development** |", and the sentence "Claude Code is the supported agent of the verified package; the OpenAI Codex integration is **In development**. Their status, and the versions Claude Code was checked with, are on [Platforms and limitations](/docs/reference/platforms/#agents)."
- `reference/cli` `#init`: "In the verified package the only id is `claude-code`; the OpenAI Codex integration is [In development](/docs/reference/platforms/#in-development)."
- `reference/glossary`: "Agent integration … The verified package has one, the Claude Code integration; an OpenAI Codex integration is **In development**." and "Integration id … `claude-code` in the verified package."
- `introduction/why-rdd`: "…but RDD Toolkit supports one agent integration, Claude Code; a second, for OpenAI Codex, is **In development**."
- `getting-started`: "…Claude Code is the supported AI agent (an OpenAI Codex integration is in development), and some parts…"
- `guides/ai-agents`: "Claude Code is the supported agent; an OpenAI Codex integration is **In development**. See [Agent integrations](/docs/reference/agent-integrations/#supported)."
- `studio` `#status`: "In the verified package, Claude Code is the only agent Studio can send commands to; sending commands to OpenAI Codex is **In development**. …" and, in the "Studio does not" list, "run any agent other than Claude Code (OpenAI Codex is in development), or start an agent on its own: …".

**W-4, adding an integration to an initialized project.**

- `reference/platforms` `#summary`: "| Adding an agent integration to an initialized project | **In development** | See [In development](#in-development) |"; the `#not-available` row is removed (its section and identifier stay).
- `reference/platforms` `#in-development`, a second row:

  > | Adding an agent integration to an initialized project | **In development** | The Toolkit's development state adds or completes an integration of an initialized project. It is not part of any version you can use. Until it is, choose integrations when you run `rdd init` or `rdd adopt`; see [Agent integrations](/docs/reference/agent-integrations/#choosing) |

- `reference/agent-integrations` `#choosing`: "After that, in the verified package, the choice is fixed: `rdd init --agent` and `rdd adopt --agent` refuse an initialized project, and `rdd update` updates only the integrations the manifest already records. Adding an integration to an initialized project is [In development](/docs/reference/platforms/#in-development). The options are on [CLI commands](/docs/reference/cli/#init)."; `#limitations`: "… and, in the verified package, an integration cannot be added afterwards, as described in [Choosing integrations](#choosing)."
- `reference/cli` `#init`: "With `--agent`, an initialized project is refused instead and nothing is changed: adding an agent integration to it is not part of the verified package, and is [In development](/docs/reference/platforms/#in-development)."
- `reference/troubleshooting` `#integration`: "Adding an agent integration to an initialized project is not part of the verified package; it is **In development**: see [Platforms and limitations](/docs/reference/platforms/#in-development)."
- `getting-started/existing-project` `#adopt`: "… it cannot be added later with the verified package (adding one is **In development**)."

**Permanence.** No URL and no section identifier is removed or renamed; one is added (`reference/platforms#in-development`). `approved-removals.json` stays empty. GT-D7 checks this.

**Landing coordination.** No page is added or retitled and no written state changes, so Landing's pinned navigation expectations are unaffected; its release-dependent statements change by design in `presentation-2`, not in `presentation-1`.

## 7. CP-W decision and application

**The Product Owner's decision (2026-12-16), verbatim in its operative parts:** "W-0: Approved." "W-1: Approved with the following revised definition: \"Being built, or present in the Toolkit's development state but not yet verified in a released package. Not currently documented as available for general use. This Documentation describes what exists and what has been verified, without providing usage instructions.\"" "W-2: Approved, consistent with the revised W-1 definition." "W-3: Approved." "W-4: Approved." "Do not describe development-state capabilities as available released functionality or provide runnable usage instructions for them." "I approve the described product revision f3c528108ecea15966b6583c8732834ee32e2548 and the productRelease label v3-development for the proposed Documentation update."

**Applied:** 23 replacements in 10 pages, exactly the approved texts; W-1 is the revised definition verbatim (without its final full stop, as the table cell has none), and W-2 reads, consistently with it: "A capability that the Toolkit's development state already has, but that has not yet been verified in a released package, is **In development**." Nothing else in any page changed. The two new rows of `#in-development` name no command for the capabilities they describe; their one instruction ("choose integrations when you run `rdd init` or `rdd adopt`") is for the verified package.

**The plan that followed:**


1. Apply the approved wording, and nothing else.
2. Run the validator and the availability guard (GT-D1), GT-D4, GT-D7 and GT-D8.
3. `verify-page` each changed page and each page found unaffected in §5.3, citing this assessment; with the glossary's declaration corrected first. `impact` then reports no drift.
4. Record the outcome here (§8) and in the implementation log; then slice 8 (`presentation-2`) at its checkpoints.

## 8. Verification record

### 8.1 Pages verified (2026-12-16)

Each page below was checked statement by statement against its declared sources at the described revision `f3c5281` (equal, for every declared source, to the verifying revision `HEAD` `9e8e00c`), then recorded with `verify-page <page> --record <this section>`, one page per command. **An unchanged or missing source declaration is not treated as proof of accuracy**: a page is verified only as recorded here.

| Page | Outcome of the check |
|---|---|
| `reference/platforms` | Updated (W-1, W-2, W-3, W-4); every other statement re-checked: unaffected |
| `reference/agent-integrations` | Updated (W-3, W-4); the Claude Code statements are those of the verified package |
| `reference/cli` | Updated (W-3, W-4); the command statements are those of the verified package |
| `reference/troubleshooting` | Updated (W-4); its quoted messages are the verified package's (§5.2) |
| `reference/glossary` | Updated (W-3); declarations corrected (§8.2) |
| `introduction/why-rdd`, `getting-started`, `guides/ai-agents`, `studio` | Updated (W-3) |
| `getting-started/existing-project` | Updated (W-4) |
| `getting-started/installation`, `getting-started/new-project`, `guides/updating`, `studio/terminals` | Unaffected, as §5.2 states |
| `introduction`, `concepts/governing-documents`, `concepts/roles`, `concepts/versions`, `story-lifecycle`, `guides/testing`, `guides/parallel-work`, `guides/versions`, `guides/product-methodology`, `reference/skills`, `reference/records`, `reference/project-structure`, `studio/visual-world`, `studio/knowledge` | Unaffected, as §5.3 states |

The other 12 pages had no changed declared source and were not re-verified; their earlier verification stands.

### 8.2 Dependency-coverage limitation (recorded at the Product Owner's request)

- **What happened.** `reference/glossary` restates agent facts (Agent integration, Integration id) but declared only `knowledge/fundamental/product/visual-world.md`, because Landing's evidence table for the glossary cited only that file. `impact` therefore did not list it, although its statements had become wrong.
- **What found it.** The complementary semantic review of this assessment: the check of Landing Story v1/004's release-dependent statements against their fired triggers (§5.2), with the search of all 40 pages for the changed facts (§1, step 3). It listed the glossary under the fired trigger "Integration added".
- **Correction.** The glossary's declaration gained `knowledge/fundamental/product/agent-integrations.md` and `knowledge/fundamental/product/project-initialization.md` (recorded first with their digests at `b1ee83d`, so that `impact` showed the drift, then verified with the page).
- **The limitation that remains.** `impact` sees only declared sources. Declarations derived from evidence tables are as complete as those tables; a statement whose source was not cited is invisible to it. `impact` is therefore necessary but not sufficient: every currency assessment under PM-1 also searches the pages for the changed facts and checks the release-dependent statements against their triggers, and a gap found that way is corrected in the declarations of the page concerned.

### 8.3 Terminology clarification at CP-1 of presentation-2 (2026-12-16)

The Product Owner: "Preserve the distinction between a verified development package and a released package. These are different product states. Ensure their usage is unambiguous, but do not perform a mechanical terminology replacement or unnecessarily reopen the approved availability wording."

- **The ambiguity.** The Platforms introduction said that no public release exists, and then that a capability "not yet verified in a released package" is In development; read literally, that would make every capability In development. Other pages said "the verified package", which no page defined.
- **The one change**, in the Platforms introduction only: "…unless a statement says otherwise; these pages call it the verified package. It is a development package, not a released one. A capability that the Toolkit's development state already has, but that is not part of the verified package and has not yet been verified in a released package, is **In development**."
- **Unchanged:** the approved W-1 definition in the terms table, word for word, and every "verified package" on the other pages, which now has its definition. No mechanical replacement was made.
- **Verification:** `reference/platforms` re-checked against its declared sources (unchanged since §8.1) and re-recorded with `verify-page`, citing this section; the validator, the availability guard and GT-D7 run again on the changed page.

## 9. Final assessment at Reconcile (FR-051, AC-046)

Run on 2026-12-16, after the Reconcile's Fundamental edits. Those edits are uncommitted at this point.

### 9.1 Impact result

`node tools/presentation/dist/cli.js impact` exits 1 and reports **12 pages** whose declared sources changed. Only two changed files are declared sources:

- `knowledge/fundamental/product/distribution.md`: one bullet added. It states that the presentation deliverables are never in the package, and that GT-X1 guards this, with the 209-file pack of 2026-12-16. Nothing in it was removed or reworded.
- `knowledge/fundamental/methodology/distributed-methodology.md`: one sentence changed. The development-copy check reported one difference at the `2.2.0` freeze and now reports two: `AGENTS.md` §2, §3 and §6, and `PRODUCT_METHODOLOGY.md` with PM-1 and PM-2. The distributed `2.2.0` is unchanged. The sentence describes repository development tooling, not the product.

The other five Fundamental files changed or created by this Reconcile are declared by no page.

### 9.2 Changed facts against the pages

The impact check sees only declared sources (§8.2), so every page was also searched for these facts and the statements they bear on.

| Changed fact | Statements searched for | Result |
|---|---|---|
| Presentation deliverables never in the package | Package contents, exclusions, entry or file counts, `public-documentation`, presentation releases | Installation lists what the package contains (the `rdd` command, the methodology 2.2.0 resources and RDD Studio). It claims no exclusion and gives no count, so it stays accurate. No page names a presentation path. |
| Development-copy check reports two differences | `verify --`, "development copy", the template's sections, "only its heading" | No page describes the repository's development-copy check. Governing documents and Project structure say a project's `PRODUCT_METHODOLOGY.md` "starts with only its heading". That is re-verified against the distributed resource `packages/methodology/resources/PRODUCT_METHODOLOGY.md.resource`: 21 bytes, `# Product Methodology`. It still holds. |

### 9.3 Per-page verification

All 12 pages were read for the facts above. The re-verification covers only the changed facts. The rest of each page carries forward its verification in §8.1.

| Page | Changed sources | Statements bearing on them | Verdict |
|---|---|---|---|
| `introduction` | distributed-methodology | Methodology 2.2.0 resources as installed | Accurate, no change |
| `getting-started` | both | Package and methodology overview | Accurate, no change |
| `getting-started/installation` | distribution | Contents of the package, "not yet publicly available" | Accurate, no change |
| `getting-started/new-project` | distribution | What `rdd init` installs from the package | Accurate, no change |
| `getting-started/existing-project` | distributed-methodology | Adoption against the bundled methodology; `RB-005` restriction | Accurate, no change |
| `concepts/governing-documents` | distributed-methodology | `PRODUCT_METHODOLOGY.md` starts with only its heading | Accurate (resource re-checked), no change |
| `guides/updating` | distribution | Updating against the bundled methodology | Accurate, no change |
| `studio` | distribution | Studio in the package, Available with limitations | Accurate, no change |
| `studio/terminals` | distribution | Vendored terminal components | Accurate, no change |
| `reference/skills` | distributed-methodology | The 13 Skills of 2.2.0 | Accurate, no change |
| `reference/project-structure` | both | Templates; `PRODUCT_METHODOLOGY.md` heading only | Accurate (resource re-checked), no change |
| `reference/platforms` | both | Availability terms, verified package, four states | Accurate, no change |

No page needs a content change because of the Reconcile's Fundamental edits. The impact check's drift is cleared only by `verify-page` for each of the 12 pages, citing this section. That command refuses while a declared source has uncommitted changes, so the refresh is deferred until the first commit (`04-reconcile.md` §8). Until then the 12 pages are **assessed but not yet re-verified by record**.

### 9.4 MV15-F1 correction (content change)

`reference/troubleshooting.md`, the "What to do" paragraph under the agent-unavailable entry (line 654).

- **Was:** "A project whose manifest does not record the Claude Code integration cannot gain it later; …"
- **Now:** "With the verified package, a project whose manifest does not record the Claude Code integration cannot gain it later (adding an integration is **In development**); …"

The wording matches the page's own existing section `#add-integration`: "not part of the verified package; it is **In development**". It adds no instruction, and no availability term or classification changes. A search of all 40 pages for "cannot gain", "gain it later" and "added later", and for similar phrasing about adding an integration later, found no other unqualified statement. This is a further case of the text-search limitation in §8.2: the original assessment missed this sentence.

### 9.5 Validator and guards

Run R-1 (`04-reconcile.md` §5) ran on the corrected content: GT-D1 (the content validates with no problem, the inventory equals the recorded 21 placeholders, and the availability guard passes) and every other Documentation and presentation suite. Everything passed.

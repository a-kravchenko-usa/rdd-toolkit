# 008-compact-development-methodology — Rule inventory

Part of the [plan](./02-plan.md) (FR-011 to FR-014). It lists every rule of the core with its text, its mark and its place, and every difference between the core and the commands. **All differences and merges were decided by the Product Owner on 2026-12-23** (section 4): 74 as recommended, D-26, D-45 and D-47 otherwise. A new difference found later goes to the Product Owner before anything changes there (FR-012).

## 1. Source

- **Core:** `DEVELOPMENT_METHODOLOGY.md`, 99,162 characters, SHA-256 `bcc35c2851bfc2a6c63956f1dd066899a90ab4bcac34f902f9f775f2501f245f`, at commit `d6d88df`, read on 2026-12-23.
- **Commands:** the 16 `SKILL.md` files; `.claude/skills/` and `.agents/skills/` were identical.

| Command | SHA-256 |
|---|---|
| `rdd-fix` | `1a34b9dbecd8b3eca99a1c0a2a3bf3b13f476d2df4b05e5c7668963c1f8d3aa1` |
| `rdd-implement` | `00702b83a96f5ca8f124d77eccf539c6bc75028c59906c8aa6517781d2769707` |
| `rdd-migrate` | `cfddd8d9d77e6ac46f2533cf6dc978c4a9200e89bff614abe7b2beca80cd3aae` |
| `rdd-plan` | `1c85b27e9801b329746c4b0c25d01271a996f291741c3cce68fd79c2a8e8b9ba` |
| `rdd-reconcile` | `df426df0bf7550931e5c6a7b307e1acc684d461ed0cc603c0f16902b4264b618` |
| `rdd-reconcile-fix` | `c25321b470481dc4b1459e2df04cb1c78829aca29c5305e7185e582b91cf8f82` |
| `rdd-reconcile-methodology` | `f45c36c978d470b94fa0f95229ba19ec84504a68a344feaf23a90b8f02680386` |
| `rdd-register-story` | `17617e4c35c496d9729649fbafbaba710197b56bad9b6f329aeecbad2d3dc886` |
| `rdd-register-version` | `d162a25d7c0b2de22caa8e00d93d64dc16101d1c22ce23e4f6aa499ff9fe1089` |
| `rdd-release-version` | `fa574bf4abf08e8487c7be2125c6a86e6d98afbaa1dc796672ca3c477814b212` |
| `rdd-rename-version` | `3853b9d0a57eefeca414525b40155d3fe37a746f6abc0c9dc448619dc833b1cc` |
| `rdd-sandbox` | `6007d4df913fee8f9a015a3b3a6ae8d0b1a8fbff278def8576cf4d14a7040604` |
| `rdd-specify` | `194a459b0627ac857215c64b3877f1ef55796c4dc933e6bbf1376f8af85b4396` |
| `rdd-superstory` | `52b4e331f98c7572abc3fb6f1104332de6a0549ea75f409de6071f6665638498` |
| `rdd-sync-superstory` | `9e4c5a009b2e234cbc0db93f9a5d57d72ce1bfd8631014b1f6d0be9fc8ac141d` |
| `rdd-tasks` | `a7aa50b07f6822eca490b9af6c9ef82465af5fe4d7be23559a7f511d1c7de76d` |

**How it was made.** A script cut the core into sentences, clauses and table rows, and the pieces put together again equal the whole file, so none is missing. Sentences with several rules were split by hand. Each rule was then marked by hand. For "already in the command" the script confirmed that the quoted words stand in exactly one line of that command. Two agents in fresh contexts, which had not seen the marks, compared the core with the commands; their findings and my own are in section 4. The number of rules depends on how sentences are split; completeness does not.

**Before Implement** the core and the commands are compared with the values above, and every later change is added here (FR-014).

## 2. Summary

| Mark | Meaning | Rules |
|---|---|---:|
| **S** | stays in the core | 515 |
| **A** | already in the command, at the place named | 217 |
| **M** | moves to the command, to the place named | 273 |
| | **Total** | **1005** |

| Section of the core | S | A | M | Total |
|---|---:|---:|---:|---:|
| Introduction | 6 | 0 | 0 | 6 |
| 1. Knowledge and documents | 262 | 0 | 0 | 262 |
| 2. Tags and Show-Runners | 21 | 0 | 0 | 21 |
| 3. Story stages | 86 | 81 | 4 | 171 |
| 4. Bug Fix Lifecycle | 35 | 37 | 0 | 72 |
| 5. Concurrent development | 35 | 0 | 0 | 35 |
| 6. Version operations | 49 | 95 | 1 | 145 |
| 7. Migration | 21 | 4 | 268 | 293 |

- **Section 7** moves as one block with unchanged wording (FR-007). Its rules marked S or A are part of that block too; S means that the short section 7 of the core also states them, because other work needs them (FR-008).
- The marks follow the decisions of the Product Owner. By D-45 and D-47 two rules changed from A to M, because the command says something else today.

## 3. Dropped and merged

**Dropped: none.**

**Merged: four rules that the core states twice** (approved by the Product Owner on 2026-12-23). Each stays once.

| Goes | Stays |
|---|---|
| R-0014, line 16: defect correction within Story implementation or another established workflow stays governed by that workflow. | R-0465, line 292: Defect correction within Story implementation or another established development or testing workflow, such as Nightly Net, remains governed by that workflow. |
| R-0051, line 46: Story 000 is excluded from this renumbering rule: it is never renumbered, even by an authorized version transition ([§7]). | R-0721, line 428: It is never renumbered, duplicated, reused, or reopened or resumed after closure. |
| R-0128, line 72: existing identifiers are preserved and never renumbered. | R-0228, line 138: Identifiers are preserved and never renumbered. |
| R-0550, line 341: Only the Orchestrator allocates new identities in distributed mode; | R-0544, line 340: * In distributed development, a designated Orchestrator serializes Story and version registration, and the allocation of new Issue and Release Blocker identities, against the agreed shared Git branch. |

For R-0550 the remaining sentence says "allocates and serializes", so that nobody else allocates.

**One explanation disappears.** Line 332: "A reconciled fix needs no migration because its workspace has already been removed." It follows from R-0523 and gives no instruction.

## 4. Differences between the core and the commands

"Core" is line numbers of `DEVELOPMENT_METHODOLOGY.md`; the other numbers are lines of the command's `SKILL.md`. Every quote was checked against its line.

### 4.1 Differences with a real effect

**D-01 Approval of the tasks** (R-0397)

- Core 243: “**Gate:** Verify complete coverage of approved `FR-*`, `AC-*` and `SC-*` across parent slices before implementation.”
- `rdd-tasks` 60: “Wait for explicit PO approval.”
- In practice: The task list is complete and covers everything. By the core the agent may start to code; by the command it waits for the Product Owner.
- **Recommendation: the command's text.** The core's gate names the Product Owner's approval, as it does for Specify and Plan.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-02 What proposal mode holds back** (R-0446)

- Core 278: “Presents proposed Fundamental edits for approval before applying them.”
- `rdd-reconcile` 22: “Make no repository changes before explicit approval, including stage-state updates.”
- In practice: `/rdd-reconcile --propose`. By the core only the changes to Fundamental wait, and `ISSUES.md` or `04-reconcile.md` may already be written. By the command nothing is written.
- **Recommendation: the command's text.** The core says: no change in the repository before approval.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-03 When Sandbox is completed in an iteration** (R-0429, R-0442)

- Core 261: “Completing Sandbox depends only on the approval of the Sandbox.”
- Core 270: “| The revised Sandbox is approved | `Completed` | `In Progress` | `In Progress` (paused) |”
- `rdd-sandbox` 58: “Do not mark Sandbox `Completed`; record the pending refinement in the hub.”
- `rdd-sandbox` 60: “When the prototype is aligned with the latest approved plan, mark Sandbox `Completed` for the iteration and stop”
- In practice: The Product Owner approves a revised prototype that needs a change of the plan. By the core Sandbox is `Completed` and Tasks may begin on the old plan; by the command it stays open until the plan is revised and approved.
- **Recommendation: the command's text.** In the core: approved and in line with the approved plan.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-04 Changing the plan inside an authorized iteration** (R-0427)

- Core 260: “return to `/rdd-plan` within the same Story under the Stage 3 gate”
- `rdd-plan` 41: “If implementation has already started, stop and obtain PO direction before revising the approved scope or invalidating executed work.”
- In practice: The Product Owner has authorized an iteration, and its Sandbox changes the plan. By the core the plan is revised and then approved; by the command the agent first stops and asks whether it may revise it.
- **Recommendation: the core's text.** The authorization of the iteration is the direction; the revised plan still needs its approval. Add the exception to `rdd-plan`.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-05 The plan no longer fits, and coding has begun** (R-0118)

- Core 66: “What no longer holds returns to its owning stage.”
- `rdd-tasks` 23: “If implementation has begun, change the breakdown only under an implementation iteration that the PO explicitly authorized and whose Sandbox is `Completed` (see `/rdd-sandbox`); otherwise stop and obtain PO direction.”
- In practice: A part of a Superstory resumes after slice 2 of 5, and slice 4 rests on a changed interface. By the core the agent goes back to Tasks or Plan; those commands refuse without the Product Owner.
- **Recommendation: the command's text.** In the core: returns to its owning stage under that stage's rules, so the Product Owner decides once coding has begun.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-06 What Sandbox is for** (R-0366, R-0371)

- Core 225: “Experiment with unfamiliar interactions or technical approaches before committing to production code.”
- Core 228: “Validate applicable interaction, usability, performance and technical feasibility criteria with the product owner.”
- `rdd-sandbox` 10: “Build an interactive, throwaway-friendly UI/UX sketch for an existing Story”
- In practice: The plan recommends trying whether a storage engine is fast enough. By the core this is a valid Sandbox; by the command only a sketch of screens is.
- **Recommendation: the core's text.** Technical trials stay possible; the sentence moves to `rdd-sandbox`. Its ban on real databases, sign-in and network storage stays.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-07 Which review findings must be fixed, and how they are checked** (R-0410)

- Core 255: “Fix constitutional violations and reverify before completion.”
- `rdd-implement` 61: “Fix confirmed non-negotiable violations within approved scope immediately, rerun affected verification, and obtain independent re-review of affected findings.”
- In practice: A finding breaks a fixed principle of a Show-Runner but not the constitution. By the core the Product Owner is asked; by the command it is fixed at once. After a fix the command also wants a second independent review, the core only a new check.
- **Recommendation: the command's text.** The stricter text stays; the core no longer states this detail.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-08 No independent reviewer is available** (R-0414)

- Core 255: “If independent execution is unavailable, report the limitation and obtain PO direction before completing the applicable review gate.”
- `rdd-implement` 56: “If independent execution is unavailable, report the limitation and leave the required review pending; do not mark it passed.”
- In practice: No separate agent can be started. By the core the Product Owner is asked and can release the gate; by the command the review stays pending with no way out.
- **Recommendation: see below.** Leave it pending and ask the Product Owner. The core's sentence moves to `rdd-implement`.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-09 Turning a Story into a Superstory moves its folder** (R-0050)

- Core 46: “only an authorized version transition may relocate and renumber it, with reference repairs and recorded provenance.”
- `rdd-superstory` 81: “It is an authorized relocation of that one Story.”
- `rdd-register-story` 24: “Only an authorized version transition may relocate or renumber it”
- `rdd-specify` 49: “may only be relocated or renumbered through authorized version lifecycle operations”
- In practice: The Product Owner asks to turn Story 008 into a Superstory. One sentence of the core and two commands forbid the move; another sentence of the core (line 59) and `rdd-superstory` allow it.
- **Recommendation: the command's text.** Name this second case in core line 46, `rdd-register-story` and `rdd-specify`.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-10 Naming a part that the agent had suggested** (R-0082)

- Core 56: “naming it in a request is that approval.”
- `rdd-register-story` 90: “a `Proposed` row needs the Product Owner's explicit approval first”
- In practice: The Product Owner types `/rdd-register-story --superstory … High Scores`, and that part is still `Proposed`. By the core this approves it; the command asks once more.
- **Recommendation: the core's text.** Naming the part is the explicit approval. Correct the command.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-11 Creating a Superstory from parts the Product Owner named** (R-0081)

- Core 56: “Each part needs the PO's approval;”
- `rdd-superstory` 22: “**Wait for approval.** No file, folder or row exists before it.”
- In practice: "Create a Superstory with A, B and C." By the core the parts are approved and the hub could be written; the command first proposes goal, order and dependencies and waits.
- **Recommendation: the command's text.** The parts are approved, their arrangement is not. Say so in the core.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-12 Parts left behind at a release** (R-0074, R-0080)

- Core 54: “`Removed`: removed or declined by the PO, with date and reason.”
- Core 55: “A `Removed` dependency is unfinished until the PO decides.”
- `rdd-release-version` 42: “their destination rows read `Removed (left in <source>: <link to the part>)`, so the destination does not wait for them.”
- In practice: Part 002 is left in the released version and part 003 depends on it. The new row says `Removed`, although nobody removed the part. By the command nothing waits for it; by the core 003 may not be implemented before the Product Owner decides.
- **Recommendation: see below.** Add this case to the meaning of `Removed`. Closing the Superstory does not wait; implementing a dependent part still asks.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-13 When a part counts as begun at a release** (R-0602)

- Core 381: “with no part completed or begun, it moves whole;”
- `rdd-release-version` 37: “A part has begun implementation when its `5. Implement` reads anything other than `Not Started`.”
- In practice: One part is in Specify, nothing is coded. The core's word "begun" elsewhere means any stage, so it would divide the Superstory and ask; the command moves it whole.
- **Recommendation: the command's text.** Only begun implementation counts. The core no longer states this detail.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-14 Dividing a Superstory when nothing would move** (R-0603, R-0604)

- Core 381: “otherwise it is divided, and the PO makes one Copy or Leave decision for all begun parts.”
- `rdd-release-version` 42: “If nothing would move, the Superstory stays whole in the source.”
- In practice: Part 001 is completed, 002 is paused, and the Product Owner chooses Leave. By the core an empty copy appears in the next version; by the command it does not.
- **Recommendation: the command's text.** The core no longer states this detail.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-15 Links from Fundamental to a Story that a release moves** (R-0614, R-0709)

- Core 417: “The one exception is `/rdd-rename-version`, which repairs structural references (links and path identifiers) in Fundamental without changing its content.”
- Core 383: “Repair all affected links for moved artifacts, including in released versions, without rewriting historical content.”
- `rdd-release-version` 62: “Update all affected references in Knowledge and Sandbox”
- `rdd-release-version` 85: “Do not deploy, tag, commit, push, pull, merge, or modify Fundamental.”
- In practice: A Fundamental page links to Story 005, and the release moves 005. One rule of each text says to repair the link, the other says not to touch Fundamental.
- **Recommendation: see below.** Repair links and paths only, as in a rename. Name the release as a second exception in the core and in the command.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-16 A fix workspace whose Issue is not yet in the next version** (R-0624)

- Core 385: “A workspace whose problem identity has no corresponding record in the destination registries is an unresolved migration conflict: stop the release before mutation and report it.”
- `rdd-release-version` 51: “has no corresponding record in the destination registries (after applying the inheritance rules) is such a conflict”
- In practice: The open Issue Q-012 has a workspace, and the next version is newly created. By the core's words every such release stops; by the command Q-012 is carried over and the release goes on.
- **Recommendation: the command's text.** The core no longer states this detail.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-17 A release that broke off after the version read `Released`** (R-0662)

- Core 403: “report and resume interrupted transitions from recorded mappings without allocating duplicates.”
- `rdd-release-version` 14: “if already `Released`, do not repeat migration or create another successor. Report its recorded state and any known incomplete transition.”
- `rdd-release-version` 79: “If interrupted, resume from recorded progress without duplicating rows or decisions.”
- In practice: The session ended before the last links were repaired. The core finishes the work; the command says "only report" in one place and "resume" in another.
- **Recommendation: the core's text.** Finish what is recorded as unfinished. Correct the first sentence of the command.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-18 A named destination that is not the only other active version** (R-0593)

- Core 370: “With exactly one other active version, use it as destination without creating a new version.”
- `rdd-release-version` 19: “If an explicit destination conflicts with these rules, ask before proceeding.”
- In practice: "Release v3, continue in v4", while v3.1 is active. The core moves the work to v3.1; the command asks.
- **Recommendation: the command's text.** Ask. The core no longer states this detail.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-19 Changing a specification that awaits approval** (R-0349)

- Core 210: “Create or update `01-spec.md` and the existing Story hub;”
- `rdd-specify` 43: “Accept only Stories whose Specify stage is `Not Started` or `In Progress`.”
- `rdd-specify` 150: “If the PO requests revisions before approval, set Specify back to `In Progress`”
- In practice: The next day the Product Owner asks for a change with `/rdd-specify --story …`, and Specify reads `Awaiting Approval`. The core allows it; one sentence of the command refuses it.
- **Recommendation: the core's text.** Accept `Awaiting Approval` as well; an approved specification is still refused.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-20 An unknown tag** (R-0272)

- Core 161: “If a tag is missing, **halt immediately** and report `unknown tag: <tag>`.”
- `rdd-tasks` 20: “Report `unknown tag: <tag>` for missing tags; halt on ambiguity or conflict.”
- `rdd-sandbox` 20: “Report `unknown tag: <tag>` for missing tags; halt on ambiguity or conflict.”
- `rdd-implement` 21: “Report `unknown tag: <tag>` for missing tags; halt on conflicts or ambiguity.”
- `rdd-fix` 19: “Report `unknown tag: <tag>` for a missing tag; halt on ambiguity or conflict.”
- `rdd-plan` 21: “Resolve missing, ambiguous or conflicting tags before proceeding; report `unknown tag: <tag>` for a missing tag.”
- In practice: A tag points to a file that was renamed. The core stops; read alone, four commands may report it and go on, and `rdd-plan` may repair it on its own.
- **Recommendation: the core's text.** Stop and report, in all five commands.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-21 A tag together with its parent** (R-0274)

- Core 162: “a child tag takes precedence over its parent along the same path.”
- `rdd-specify` 19: “automatically override and exclude any parent-node tags along that same path so only the most specific context applies”
- In practice: `+product +product/import`. By the core both are read and the more specific one wins; `rdd-specify` does not read the parent at all.
- **Recommendation: the core's text.** Read both; the more specific one wins. Correct `rdd-specify`.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-22 An Issue for a Direct Fix** (R-0477)

- Core 304: “It needs no Issue registration, independent identifier, workspace or `/rdd-reconcile-fix`.”
- `rdd-fix` 29: “Register no Issue, allocate no identifier, create no workspace and no investigation record”
- In practice: The agent wants to record the defect that it has just corrected. By the core this is unnecessary but allowed; by the command it is forbidden.
- **Recommendation: the command's text.** No Issue for the corrected defect unless the Product Owner asks. Another problem found on the way may still be registered.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-23 Investigating while another implementation runs** (R-0106)

- Core 63: “Investigation is always allowed.”
- `rdd-fix` 14: “investigation that changes no product file is always allowed”
- In practice: Part 002 is being implemented, and the investigation of Q-007 wants a temporary log line in the product code. By the core this is allowed; by the command it is not.
- **Recommendation: the command's text.** Add "that changes no product file" to the core.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-24 Another listed fix may be running** (R-0109)

- Core 64: “It also asks when a listed fix is `Open` and no record says whether it runs.”
- `rdd-fix` 14: “if a part or another listed fix holds the place, stop after the investigation, name what runs and ask the Product Owner”
- In practice: Q-008 is to be fixed, and the Superstory also lists Q-007, open and with no note. By the core the agent asks; the steps of `rdd-fix` leave this case out, so it may start a second correction.
- **Recommendation: the core's text.** Add the case to `rdd-fix`.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-25 Product obligations when a fix is reconciled** (R-0325)

- Core 196: “A Bug Fix follows the same rules as an authorized direct change and records outcomes in its fix workspace when one exists.”
- `rdd-reconcile-fix` 8: “Do not implement, redesign or reverify the correction here.”
- In practice: `/rdd-reconcile-fix` changes a Fundamental page on which public pages depend (your obligation PM-1). By the core those pages are checked; the command never mentions obligations.
- **Recommendation: the core's text.** Add one sentence to `rdd-reconcile-fix`.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-26 A record that is not in the expected form** (R-0178)

- Core 100: “No command, approval, navigation or access to a file depends on a record being recognized, readable or valid”
- `rdd-register-story` 70: “If the hub or its Stories table is missing or inconsistent, stop and ask rather than inventing a replacement.”
- `rdd-sync-superstory` 12: “A hub with both is ambiguous: stop and report it.”
- `rdd-rename-version` 35: “A status that is missing, unreadable, invalid or ambiguous refuses.”
- In practice: The version's hub says `## Story list` instead of `## Stories`. By the core no command is held up; these commands stop.
- **Recommendation: the command's text.** A command may stop when it would have to write into, or decide from, a record that it cannot read. Say so in the core.
- **Decision (Product Owner, 2026-12-23):** **otherwise.** A mere defect of form never blocks a command, as decided before. The agent corrects it when the correction is unambiguous. It stops and asks only when it cannot tell what a record that it needs actually says. *Effect:* the core keeps its sentence and gets this rule; the commands that stop today are corrected. `## Story list` instead of `## Stories` is corrected and the work goes on; a missing hub, or a hub with both `## Parts` and `## Stages`, still stops. `/rdd-rename-version` still writes nothing before its checks are complete, so it corrects such a defect only with its first changes. Records of released versions are not rewritten.

### 4.2 Smaller differences

**D-27 A suggestion declined while a Superstory is created** (R-0074)

- Core 54: “`Removed`: removed or declined by the PO, with date and reason.”
- `rdd-superstory` 22: “a declined suggestion is left out”
- In practice: Four parts are proposed and the fourth is declined. By the core a row `Removed` stays and number 004 is used up; by the command there is no row.
- **Recommendation: the command's text.** No row before the Superstory exists.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-28 Closure when a part cannot be read, or every part is removed** (R-0085, R-0086)

- Core 57: “otherwise `Not Closed`.”
- Core 57: “An unreadable status prevents closure;”
- `rdd-sync-superstory` 24: “leave the row unchanged, report it, and do not set closure”
- `rdd-sync-superstory` 33: “If every row is `Removed`, ask the Product Owner and leave the field.”
- In practice: The Superstory reads `Closed`, then one part's hub is damaged. The core can be read as "set `Not Closed`"; the command leaves the field and reports.
- **Recommendation: the command's text.** Leave the field and report.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-29 Closure after a part is restored** (R-0088)

- Core 57: “It is evaluated whenever a part is reconciled, added, approved, declined or removed, without approval.”
- `rdd-superstory` 71: “After any change, update the affected lines of `## Current State`, evaluate `Closure`”
- In practice: A removed part is restored in a closed Superstory. "Restored" is missing from the core's list, so the field could go on reading `Closed`.
- **Recommendation: the command's text.** Add "restored" to the core's list.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-30 What a part's command may write in the Superstory hub** (R-0093)

- Core 59: “In the same invocation it updates the part's row, keeping an annotation that still applies, its line and, when affected, `Closure` and the version's row.”
- `rdd-register-story` 93: “update only that row”
- `rdd-sandbox` 43: “Documentation changes are limited to the existing Story's hub and Sandbox notes”
- `rdd-specify` 104: “or existing Story artifacts outside this Story”
- `rdd-register-story` 77: “The only version-level update is the Stories table in the selected Version Control Hub.”
- In practice: Sandbox starts for a part. The core wants the part's row and line updated in the Superstory hub; the boundaries of three commands do not list that file.
- **Recommendation: the core's text.** Add "and the part's row and line in the Superstory hub" to those boundaries.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-31 Order of the checks when a part is implemented** (R-0116)

- Core 66: “it first checks what its plan and remaining slices rely on against current code and Fundamental”
- `rdd-implement` 25: “in this order:”
- In practice: Another part is being implemented, and this part's plan is out of date. By the core the plan is checked first; by the command the agent stops earlier, because the place is taken.
- **Recommendation: the command's text.** Place, dependencies, pause, then the check, always before any code.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-32 Report before a part is removed** (R-0124)

- Core 68: “report existing code and dependent parts first and record the decision.”
- `rdd-superstory` 68: “if its implementation began, first report which code already exists and which parts depend on it”
- In practice: Part 002 has not begun, and 003 depends on it. The core names 003 first; the command says nothing, and 003 is left with an unfinished dependency.
- **Recommendation: the core's text.** Always name the dependent parts; name code only if there is some.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-33 A removed part whose coding had begun, at a release** (R-0604)

- Core 381: “the PO makes one Copy or Leave decision for all begun parts.”
- `rdd-release-version` 41: “`Completed` and `Removed` parts stay in the source.”
- `rdd-release-version` 42: “For the parts that have begun and are not `Completed`, paused ones included”
- In practice: Part 002 was removed after its first slice. By the core's words it is a begun part and could be copied along; by one sentence of the command it always stays.
- **Recommendation: the command's text.** It stays. Add "and not `Removed`" to the second sentence of the command.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-34 Status of a part that moved to the next version** (R-0075)

- Core 54: “A part's own hub is authoritative for its stages, and the table copies it;”
- `rdd-release-version` 43: “In the source hub, each moved part keeps its status with an annotation saying where it went”
- `rdd-sync-superstory` 21: “A row whose annotation says that the part moved to another version: leave it unchanged.”
- In practice: The part is completed in v3.2. By the core the old table in v3.1 would follow; by the commands it keeps `Not Started (moved to v3.2 …)`.
- **Recommendation: the command's text.** Name the exception in the core.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-35 End of a listed Direct Fix** (R-0103)

- Core 63: “a listed Direct Fix from its first correction until verified;”
- `rdd-fix` 14: “A Direct Fix's line is removed when its verification is complete and its record is `Resolved`”
- In practice: A listed Release Blocker is corrected and checked, and waits for the Product Owner's acceptance. By the core the next implementation may start; the line that remains may look as if the fix still runs.
- **Recommendation: see below.** The place is free; the line stays and says what it waits for.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-36 Where a listed fix is looked up** (R-0100)

- Core 61: “among the parts and listed fixes of an unclosed Superstory;”
- `rdd-fix` 14: “search the unclosed Superstory hubs of the working version for it in a `Depends on` cell.”
- In practice: Q-042 is fixed in v3.1, and a Superstory in v3.2 lists it. By the core its order of work applies; the command does not look there.
- **Recommendation: the command's text.** Only in the version in which the fix is made, because an Issue's status belongs to one version.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-37 Version of a fix that is reconciled** (R-0140)

- Core 74: “Resolve an identity in the working version's registries.”
- `rdd-reconcile-fix` 12: “Resolve it in the registries of the version that holds the workspace.”
- In practice: v3 and v3.1 both carry Q-042, and the workspace is in v3. The core asks which version is meant; the command takes v3.
- **Recommendation: the command's text.** The version that holds the workspace.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-38 Last step of a fix reconciliation** (R-0523)

- Core 326: “Remove the workspace as the mandatory final action”
- `rdd-reconcile-fix` 40: “after the workspace is removed, re-read that hub and remove the fix's line in `## Current State`”
- In practice: The session ends right after the workspace is removed. By the core everything is done; by the command one line in the Superstory hub is still missing.
- **Recommendation: the command's text.** `/rdd-sync-superstory` already repairs that line.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-39 What the Sandbox notes hold** (R-0041)

- Core 42: “Approved Sandbox decisions and prototype references”
- `rdd-sandbox` 51: “Capture material decisions, unresolved concerns and feedback in the Story notes as work progresses.”
- In practice: The Product Owner comments on a variant and approves nothing yet. By the core nothing is noted; by the command the comment is.
- **Recommendation: the command's text.** Note it, marked as not approved.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-40 How often the records are checked** (R-0258)

- Core 152: “At the end of each lifecycle stage that wrote or changed a contracted record”
- `rdd-implement` 89: “At the end of the stage (or invocation), after the records are updated and before handing control back, apply its agent self-validation rule once.”
- In practice: `/rdd-implement 2` finishes slice 2 of 5. By the core the stage has not ended and nothing is checked; by the command `rdd validate` runs.
- **Recommendation: the command's text.** Once in every invocation that changed such a record.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-41 When the Show-Runner guide is read** (R-0282)

- Core 168: “read `knowledge/fundamental/show-runners/README.md` once per session before the first applicable scope.”
- `rdd-plan` 30: “For substantial scopes with configured Show-Runners, read the Show-Runner protocol”
- In practice: A small visible change has a matching profile. The core reads the guide; `rdd-plan` reads it only for a substantial scope.
- **Recommendation: the core's text.** Read it for every applicable scope; only the brief depends on size.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-42 A slice without a Show-Runner** (R-0280)

- Core 167: “Where no profile applies, no Show-Runner review is required;”
- `rdd-implement` 55: “`None` is permitted only when no profile applies and the approved breakdown explicitly justifies the exemption.”
- In practice: The task list says only `None`. By the core the agent goes on; by the command a written reason is missing.
- **Recommendation: the command's text.** One short reason in the task list.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-43 The specification file of a reserved Story** (R-0330)

- Core 200: “empty `01-spec.md`”
- `rdd-register-story` 63: “<!-- Reserved template. Requirements have not yet been specified. -->”
- In practice: By the core the file has no content; by the command it has a title and a note.
- **Recommendation: the command's text.** The core says "template" instead of "empty".
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-44 The next Story number** (R-0329, R-0608)

- Core 200: “allocate the next numeric prefix (highest existing + 1, starting at `001` when empty;”
- Core 383: “Allocate new destination numbers sequentially from the highest existing prefix + 1, preserving source order.”
- `rdd-register-story` 24: “Consult recorded migration mappings and reservations to avoid reusing previously allocated numbers.”
- `rdd-release-version` 33: “Consult recorded migration mappings and reservations to avoid reusing previously allocated Story numbers”
- In practice: The highest folder is 008, and 009 is reserved elsewhere. The core gives 009 a second time; the commands give 010.
- **Recommendation: the command's text.** Never reuse a reserved or migrated number. Say so in the core.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-45 How much code Specify reads** (R-0345)

- Core 208: “existing target modules.”
- `rdd-specify` 66: “Inspect only the public interfaces, validation contracts, and domain models of the affected components”
- In practice: Today's behavior can be seen only inside a module. The core lets the agent read it; the command keeps it at the interfaces.
- **Recommendation: the command's text.** The core no longer states this detail.
- **Decision (Product Owner, 2026-12-23):** **the core's text.** During Specify the agent may read inside the target modules when it needs facts. It still makes no technical decisions there. *Effect:* `rdd-specify` is corrected.

**D-46 Reading `AGENTS.md` again in Plan** (R-0354)

- Core 217: “`AGENTS.md`, applicable project knowledge and registries”
- `rdd-plan` 21: “Do not redundantly reload the automatically supplied constitution.”
- In practice: By the core the agent opens `AGENTS.md` in Plan; by the command it does not, because it is already loaded.
- **Recommendation: the command's text.** The core no longer states this detail.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-47 Number of Sandbox variants** (R-0369)

- Core 227: “(up to 2–3 variants when exploring alternatives)”
- `rdd-sandbox` 37: “For brand-new UX patterns, provide **2–3 distinct layout/interaction variants** through a simple switcher”
- In practice: A new kind of screen has one obvious layout. By the core one prototype is enough; by the command at least two are due.
- **Recommendation: the command's text.** The core no longer states this detail.
- **Decision (Product Owner, 2026-12-23):** **the core's text.** One finished variant is enough, also for a new pattern. Two or three only when the Product Owner asks for them or the choice is really open. *Effect:* `rdd-sandbox` is corrected.

**D-48 Going back from Sandbox to Plan** (R-0380)

- Core 231: “Revise the plan, obtain Product Owner approval, and repeat `/rdd-sandbox` as necessary.”
- `rdd-sandbox` 58: “Stop and ask the PO to invoke `/rdd-plan`.”
- In practice: An approved prototype changes the plan. By the core the agent may go straight on to revise it; by the command it stops, and the Product Owner starts Plan.
- **Recommendation: the command's text.** Say in the core that the Product Owner starts it.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-49 A slice that shows nothing yet** (R-0386)

- Core 235: “Break `02-plan.md` into small, independently demoable, end-to-end vertical slices.”
- `rdd-tasks` 27: “except where a pure foundational primitive is strictly required first”
- In practice: A storage format is needed before anything can be shown. The core has no exception; the command allows it as a slice of its own.
- **Recommendation: the command's text.** The exception stays in the command.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-50 Checks between sub-slices** (R-0401)

- Core 251: “in code without pausing to run E2E suites or showrunners mid-slice.”
- `rdd-implement` 85: “Never run parent-slice verification or Show-Runner review on individual sub-slices.”
- In practice: After 1.1 the agent wants to run the slice's unit tests. The core forbids only end-to-end tests and reviews; the command forbids all of the slice's checks until its code is complete.
- **Recommendation: the command's text.** The core no longer states this detail.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-51 State of Implement when an iteration begins** (R-0441)

- Core 269: “| The Product Owner authorizes the iteration | `In Progress` | `In Progress` | `In Progress` (paused) |”
- `rdd-sandbox` 60: “while the hub keeps Implement `In Progress` (paused)”
- In practice: Implement already reads `Completed`. By the core it goes back to `In Progress`; the command says "keeps", so it could stay `Completed`.
- **Recommendation: the core's text.** Set it to `In Progress`. Correct the command.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-52 Sandbox ready for review in an iteration** (the table at line 265)

- Core 265: “The stage states of an iteration are:”
- `rdd-sandbox` 50: “Mark Sandbox `Awaiting Approval` when a reviewable prototype is ready.”
- In practice: A revised prototype is ready. The core's table knows only `In Progress` and `Completed`; the command writes `Awaiting Approval`.
- **Recommendation: the command's text.** Add this row to the core's table.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-53 `/rdd-specify` without a Story** (R-0536)

- Core 338: “otherwise use unambiguous session context.”
- `rdd-specify` 28: “**New Story (`/rdd-specify <requirements>`):** Register a new Story and proceed with specification.”
- In practice: Story 009 was registered in this session, then `/rdd-specify <text>` follows. By the core 009 is meant; the command registers 010.
- **Recommendation: the command's text.** Without `--story` it is a new Story; a likely duplicate is asked about, as the command already says.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-54 Working alone: is the shared state checked?** (R-0548)

- Core 340: “Solo development requires no separate coordinator.”
- `rdd-register-story` 15: “If freshness or registration authority cannot be established, stop and ask.”
- In practice: One person works without a shared branch. By the core the Story is registered; the command can be read as "stop and ask".
- **Recommendation: see below.** Change nothing: you accepted this as Known Behavior on 2026-12-21 (`Q-029`).
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-55 Who coordinates a release or rename in a team** (R-0555)

- Core 342: “Version transitions are coordinated against the agreed shared state.”
- `rdd-rename-version` 46: “against the agreed shared repository state, by the designated Orchestrator.”
- `rdd-release-version` 20: “coordinate the transition with the Orchestrator using the agreed current shared repository state”
- In practice: Someone who is not the Orchestrator is asked to rename a version. The core names nobody; one command says the Orchestrator does it, the other says "together with".
- **Recommendation: the command's text.** The core names the Orchestrator for all version transitions.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-56 Links inside a moved fix workspace** (R-0620)

- Core 385: “and repair affected references.”
- `rdd-release-version` 61: “Do not rename, renumber, merge, edit, reconcile or delete workspace content.”
- In practice: A note in the workspace links to Story 005, which becomes 002. The core repairs the link; the command does not edit the content.
- **Recommendation: the core's text.** Repair links only. Correct the command.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-57 Documents that a rename cannot repair** (R-0683)

- Core 410: “a document that must be repaired and cannot be read or written as text.”
- `rdd-rename-version` 45: “is a regular file (never a symbolic link), valid UTF-8 and at most 1 MiB”
- In practice: A note of 1.5 MiB links into the version: only the command refuses. A write-protected note does: only the core refuses, and the command would stop in the middle.
- **Recommendation: see below.** Check both before the first change. The write check moves to `rdd-rename-version`.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-58 The former name as evidence** (R-0028)

- Core 31: “it is never evidence that a rename was completed or interrupted.”
- `rdd-rename-version` 65: “supports (a) to (c) but **never suffices on its own**”
- In practice: A rename broke off, and the hub shows `Formerly: v3`. One sentence of the core lets this count for nothing; the command lets it support other evidence.
- **Recommendation: the command's text.** In the core: "never sufficient evidence".
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-59 Which paths a rename rewrites** (R-0688)

- Core 411: “and project-relative path identifiers written as inline code) that point into the version are repaired”
- `rdd-rename-version` 87: “or the moved Sandbox directory's path. A span with other content around the path (a command line, a sentence) is not rewritten.”
- In practice: A Story quotes a command line that contains the path. The core repairs it; the command leaves and reports it. Paths of the Sandbox folder are named only in the command.
- **Recommendation: the command's text.** The core no longer states this detail.
- **Decision (Product Owner, 2026-12-23):** as recommended.

### 4.3 Migration: the rules (section 7) against the steps of `/rdd-migrate`

Section 7 keeps its wording. Where the rule is recommended, the step of the command is corrected. Where the step is recommended, it stays as an exception to the rule.

**D-60 What you confirm before old documents are moved** (R-0964)

- Core 537: “no other process, session or person is changing the project while the preparation runs”
- `rdd-migrate` 106: “after the same coordination confirmation as a promotion”
- `rdd-migrate` 135: “ask the Product Owner to confirm that no other session is writing `knowledge/fundamental/` in this working copy”
- In practice: A build script is changing files outside Fundamental. By the step you are asked only about Fundamental and say yes; by the rule you are asked about the whole project and say no.
- **Recommendation: the core's text.** Ask about the whole project. Correct the step.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-61 Writing outside the permitted files** (R-0820, R-0821)

- Core 474: “The migration never edits `PRODUCT_METHODOLOGY.md` and creates no Show-Runner profile.”
- `rdd-migrate` 147: “Everything outside it needs the Product Owner's approval naming the items, except the protected artifacts of the next bullet, which no approval unlocks.”
- In practice: During a migration you say: "add this rule to `PRODUCT_METHODOLOGY.md`". By the rule this never happens there; by the step your approval is enough.
- **Recommendation: the core's text.** Never inside a migration. Correct the step.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-62 Deleting an old document** (R-0862)

- Core 489: “(only on an explicit statement that removal is intended)”
- `rdd-migrate` 111: “Apply only what the Product Owner explicitly approves”
- In practice: You answer "approved" to a list that contains a deletion. By the rule this is not enough; the step alone would delete.
- **Recommendation: the core's text.** Each deletion needs a statement that deletion is meant. Repeat it in the step.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-63 A promoted page that somebody edited** (R-0757, R-0813)

- Core 450: “before the migration promotes anything again;”
- Core 473: “**stops all further promotion** until the block is resolved.”
- `rdd-migrate` 124: “Report discrepancies, including a promoted file that differs from its after-digest, as findings to re-verify, never overwrite.”
- In practice: Somebody edits a promoted page between two sessions. By the rules promotion stops until it is settled; the step only records a finding.
- **Recommendation: the core's text.** Stop promotion. Complete the step.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-64 A page added while a migration session runs** (R-0757)

- Core 450: “before the migration promotes anything again;”
- `rdd-migrate` 106: “on every resume, compare the listing with the classification table and the promotion records before any promotion”
- In practice: Another session adds a Fundamental page in the meantime. By the rule it is classified before the next promotion; the step looks only when a session resumes.
- **Recommendation: the core's text.** Compare before every promotion.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-65 Last check of a lock takeover** (R-0884)

- Core 495: “a final re-verification that the instance, generation and owner still equal those authorized and that the record is the session's own.”
- `rdd-migrate` 48: “**re-verify** that the instance id is still unchanged and that the record is yours”
- In practice: The recorded owner changes during the takeover. The rule notices it at the end; the step no longer compares it.
- **Recommendation: the core's text.** Compare all three. Complete the step.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-66 What is recorded before a project command runs** (R-0856)

- Core 487: “Before the run a digest listing of the project tree is written outside the repository;”
- `rdd-migrate` 116: “excluding Story 000 and the Charter's output locations”
- In practice: An authorized build script writes into the folder of Story 000. By the rule this is noticed; by the step it is not.
- **Recommendation: the core's text.** List everything; permitted outputs are named as expected.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-67 Rule number in the disposition cell** (R-0777, R-0781)

- Core 462: “A cell of a vocabulary column holds exactly one word of its vocabulary and no annotation, in every record.”
- Core 463: “`excluded (X-NN)`, `retained-by-default (G-NNN)`”
- `rdd-migrate` 92: “no parenthesis, date or explanation inside a vocabulary cell”
- In practice: A source is left out by rule X-03. The list of values contains `excluded (X-03)`, the other two texts forbid the parenthesis.
- **Recommendation: the core's text.** These two values keep their number; it is part of the value. Say so in the step.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-68 Disposition after approval or after promotion** (R-0736)

- Core 443: “enters M6 only after promotion.”
- `rdd-migrate` 111: “For each approved unit propose per source or enumerated batch one disposition”
- In practice: A unit is approved, but its promotion stopped at a conflict. By the rule its old documents are not decided yet; the step already proposes it.
- **Recommendation: the core's text.** Only after promotion. Correct the step.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-69 One decision for each document or for a list** (R-0733)

- Core 440: “| M6 Disposition | Per source: retain, archive or remove | approve each disposition |”
- `rdd-migrate` 111: “propose per source or enumerated batch one disposition”
- In practice: There are 40 old notes. By the rule you decide 40 times; by the step one answer covers a list that names all 40.
- **Recommendation: the command's text.** One answer for a list that names every document, never for deletions.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-70 The first page in Fundamental** (R-0803)

- Core 471: “Proposed Fundamental content is drafted inside Story 000, never in `knowledge/fundamental/`, until its unit is approved.”
- `rdd-migrate` 108: “Promote the first version of the index with its `Migration status` section right after approval.”
- In practice: You have approved the structure, and no unit exists yet. By the rule nothing is written; the step writes the index.
- **Recommendation: the command's text.** Write the index: it holds no knowledge, only which areas are established.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-71 Resuming when a file is missing** (R-0741)

- Core 447: “in resume mode the hub and records are readable and consistent.”
- `rdd-migrate` 45: “A folder without a hub, or a hub without its row, is an interrupted registration that only a legitimate holder completes.”
- In practice: After a crash the folder exists without its hub. By the prerequisite the agent stops; by the step it completes the registration.
- **Recommendation: the command's text.** Complete an interrupted registration; stop for anything else.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-72 The target changed just before promotion** (R-0806)

- Core 472: “recompute the target digest and stop if it differs from the recorded before-digest”
- `rdd-migrate` 137: “recompute the target digest and stop and re-stage if it differs from the before-digest”
- In practice: Somebody edits the page at the last moment. By the rule the agent stops; by the step it also prepares a new draft and does not say who approves it.
- **Recommendation: see below.** Stop and report; a new draft needs your approval again.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-73 Documents that you moved by hand** (R-0822)

- Core 475: “which the migration detects on resume and confirms.”
- `rdd-migrate` 111: “Detect relocations the Product Owner made by hand as inventory discrepancies, confirm them and record each in `## Relocations`.”
- In practice: You move a file yourself in the middle of the migration. By the rule this is noticed at the next resume; in the steps only at the disposition stage.
- **Recommendation: the core's text.** At every resume.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-74 Reading the Git history** (R-0859)

- Core 487: “Version-control history is optional, read-only evidence.”
- `rdd-migrate` 150: “Perform no commit, push, branch, deployment, other version-control operation or external service call.”
- In practice: `git log` would show why a module exists. The rule allows reading it; the step alone reads like a ban.
- **Recommendation: the core's text.** Reading is allowed, changing never.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-75 Undoing a move of old documents** (R-0982)

- Core 540: “Reversal is permitted only before the Toolkit has initialized the project (no `.rdd/manifest.json` exists)”
- `rdd-migrate` 16: “this Skill neither reads nor writes `.rdd/` and does not need the Toolkit”
- In practice: You want a moved page back during the migration. The rule needs a look at `.rdd/`; the command may not look there and has no step for undoing.
- **Recommendation: see below.** Undoing belongs to the preparation before `rdd init`. Inside a migration the agent says so and asks you.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-76 How often the rules are read** (R-0740)

- Core 447: “the constitution and this section were read explicitly in this session, not assumed to be in context;”
- `rdd-migrate` 15: “**Read explicitly, every invocation, before anything else:**”
- In practice: `/rdd-migrate` runs a second time in the same chat. By the rule they were already read; by the step they are read again.
- **Recommendation: the command's text.** Every time.
- **Decision (Product Owner, 2026-12-23):** as recommended.

**D-77 Which text defines the form of the Story 000 hub** (R-0175)

- Core 98: “It is the only definition of these contracts: Skills and other documents refer to it and do not restate it.”
- `rdd-migrate` 153: “this Skill's hub template and rules in §3.1 and §7 remain the source for Story 000 and are unchanged”
- In practice: Both are the same today. If the contract changes later, each text claims to be the one that counts.
- **Recommendation: the core's text.** The record contracts define the form; the template follows them.
- **Decision (Product Owner, 2026-12-23):** as recommended.

## 5. Compared and not counted as differences

| Texts | Why they do not differ |
|---|---|
| Only its own row (core line 52), while `rdd-sync-superstory` and `rdd-superstory` change other rows | Core line 59 itself gives these two commands that task. |
| Conditions for resuming a paused part in `rdd-reconcile` (line 20) | The sentence says "under the order of work" and links to it; the conditions stand there and stay in the core. |
| Known Behavior "does not add … verification work" (`rdd-tasks` line 66) | "Does not add" takes nothing away: approved criteria are still verified, as core line 90 says. |
| A completed slice named again while Full Tests is missing (`rdd-implement` line 24) | The same line continues: with Full Tests evidence missing, resume at section 3. That is the core's rule. |
| Repairing references after a disposition (`rdd-migrate` line 111) | "Within your authority" is the write set of 7.6.1, so no other text is permitted. |
| Issue numbers in a team: `rdd-specify`, `rdd-migrate` and `rdd-superstory` do not mention the Orchestrator | They are silent and say nothing different. The rule (core line 341) stays in the core, which is always loaded. |
| Search for an existing decision before registering an Issue: `rdd-migrate` does not mention it | Also silence. The rule (core line 88) stays in the core. |
| Permitted version names: `rdd-register-version` is less strict than `rdd-rename-version` | A difference between two commands about two operations. The core states the rule for the rename only. Recorded below as a possible improvement. |

**Possible improvements, noticed and not made (BR-4).** `/rdd-register-version` could use the stricter name rule of `/rdd-rename-version`. `rdd-superstory` line 15 still says "and section 5 of this Skill exists", a remainder from its construction.

## 6. All rules

The text is that of the core; the targets of links are left out, and ⏎ marks a line break. "D-…" points to section 4.


**RDD Development Methodology**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0001 | 3 | [`AGENTS.md`] supplies the Project Constitution, and [`TEST_METHODOLOGY.md`] governs testing policy, execution, verification and quality gates. | S | core |  |
| R-0002 | 5 | > **Constitutional Baseline:** All work in this repository is governed by [`AGENTS.md`]. | S | core |  |
| R-0003 | 5 | Every stage must comply with the constitution. | S | core |  |
| R-0004 | 5 | This document defines the workflow, stage outputs and transition gates; | S | core |  |
| R-0005 | 5 | the relevant Skills define execution instructions, and specialized knowledge defines domain-specific requirements. | S | core |  |
| R-0006 | 5 | Report conflicts rather than silently choosing between sources. | S | core |  |

**1. Knowledge & Document Architecture**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0007 | 11 | Project knowledge is divided into two strict categories: | S | core |  |
| R-0008 | 13 | * **`knowledge/ongoing/<version>/`** — Active discovery, story specs, technical plans, task slices, version tracking, and temporary fix workspaces. | S | core |  |
| R-0009 | 14 | * **`knowledge/fundamental/`** — Durable, verified truth about the product, architecture, design, and tests. | S | core |  |
| R-0010 | 14 | Updated through reconciliation to reflect verified reality. | S | core |  |
| R-0011 | 14 | Parallel Stories may encounter changes reconciled by other Stories; | S | core |  |
| R-0012 | 14 | no session owns or freezes the shared Fundamental. | S | core |  |
| R-0013 | 16 | Standalone correction of product defects follows the [Bug Fix Lifecycle]; | S | core |  |
| R-0014 | 16 | defect correction within Story implementation or another established workflow stays governed by that workflow. | S | core | merged into R-0465 |
| R-0015 | 16 | Documentation maintenance may proceed directly under `AGENTS.md` within existing authority boundaries. | S | core |  |
| R-0016 | 16 | Other changes outside the Story Lifecycle that correct no defect require explicit PO authorization. | S | core |  |
| R-0017 | 16 | None of these paths may bypass Story governance. | S | core |  |
| R-0018 | 16 | Story 000, which the constitution calls Story 0, follows its dedicated migration protocol in [§7]. | S | core |  |

**Version Control Hub**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0019 | 20 | Each version has the following structure: ⏎ ```text ⏎ knowledge/ongoing/<version>/ ⏎ ├── <version>.md ⏎ ├── ISSUES.md ⏎ ├── RELEASE-BLOCKERS.md ⏎ ├── stories/ ⏎ └── fixes/          (optional, temporary) ⏎ ``` | S | core |  |
| R-0020 | 31 | The same-named `<version>.md` is authoritative for version status (`In Development` or `Released`). | S | core |  |
| R-0021 | 31 | It records Base Version (if any), creation date, release date, and a linked Stories table with completion status. | S | core |  |
| R-0022 | 31 | The table is a summary; | S | core |  |
| R-0023 | 31 | each Story Control Hub is authoritative for its own progress. | S | core |  |
| R-0024 | 31 | Registration adds a row, | S | core |  |
| R-0025 | 31 | reconciliation marks closure, | S | core |  |
| R-0026 | 31 | and version transitions update affected rows and record migration mappings. | S | core |  |
| R-0027 | 31 | A version renamed by `/rdd-rename-version` also records its former names and the rename dates in an optional, informational field `Formerly` of its hub (for example `- **Formerly:** v3 (renamed 2026-12-19)`), outside the machine-readable contracts; | S | core |  |
| R-0028 | 31 | it is never evidence that a rename was completed or interrupted. | S | core | D-58 |
| R-0029 | 31 | `fixes/` exists only while fix workspaces exist ([§4]); | S | core |  |
| R-0030 | 31 | the hub does not track them. | S | core |  |
| R-0031 | 33 | Multiple versions may be `In Development` concurrently. | S | core |  |
| R-0032 | 33 | Version names do not determine lineage or working context. | S | core |  |
| R-0033 | 33 | For new Stories, an explicit existing active version takes precedence; | S | core |  |
| R-0034 | 33 | otherwise select the sole active version. | S | core |  |
| R-0035 | 33 | If several are active, ask which one to use. | S | core |  |
| R-0036 | 33 | Never implicitly create a version or select by highest number. | S | core |  |

**Hub-and-Spoke Story Structure**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0037 | 37 | Every feature development scope lives in its own folder under `knowledge/ongoing/<version>/stories/<NNN>-<story-name>/` (or one level deeper, in a [Superstory]) with a lightweight control hub and separate phase artifacts: | S | core |  |
| R-0038 | 39 | * **`<NNN>-<story-name>.md` (Control Hub):** Lightweight index holding the story title, active `+tags`, chronological stage status + links, and a summary of key decisions. | S | core |  |
| R-0039 | 40 | * **`01-spec.md`:** Functional requirements (`FR-*`), acceptance criteria (`AC-*`), applicable project-specific classifications, and edge cases (`/rdd-specify`). | S | core |  |
| R-0040 | 41 | * **`02-plan.md`:** Technical implementation plan, applicable slice-level project declarations, and deterministic QA behavioral contracts (`/rdd-plan`). | S | core |  |
| R-0041 | 42 | * **`02b-sandbox-notes.md`:** Approved Sandbox decisions and prototype references (`/rdd-sandbox`, when applicable). | S | core | D-39 |
| R-0042 | 43 | * **`03-tasks.md`:** Thin vertical parent slices (`1.`, `2.`, ...) ⏎ and sub-slices (`1.1`, `1.2`, ...) ⏎ with parent-level verification targets (`/rdd-tasks`). | S | core |  |
| R-0043 | 44 | * **`04-reconcile.md`:** Closure audit comparing shipped reality against spec/plan and listing fundamental doc updates (`/rdd-reconcile`). | S | core |  |
| R-0044 | 46 | Story stage states are `Not Started`, `In Progress`, `Awaiting Approval`, and `Completed`; | S | core |  |
| R-0045 | 46 | optional Sandbox may be `Skipped`. | S | core |  |
| R-0046 | 46 | File existence does not establish completion. | S | core |  |
| R-0047 | 46 | A Story is closed only when Reconcile is completed. | S | core |  |
| R-0048 | 46 | Story 000 has its own stages and closes by the Product Owner's closure approval ([§7]). | S | core |  |
| R-0049 | 46 | Its full version-scoped path identifies it; | S | core |  |
| R-0050 | 46 | only an authorized version transition may relocate and renumber it, with reference repairs and recorded provenance. | S | core | D-09 |
| R-0051 | 46 | Story 000 is excluded from this renumbering rule: it is never renumbered, even by an authorized version transition ([§7]). | S | core | merged into R-0721 |

**Superstories**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0052 | 50 | A **Superstory** groups related Stories under one goal. | S | core |  |
| R-0053 | 50 | It is a folder `stories/<NNN>-<name>/`, numbered among the version's Stories, whose only own file is its hub `<NNN>-<name>.md`, without stages, artifacts or code of its own. | S | core |  |
| R-0054 | 50 | Its **parts** are complete Stories at `stories/<NNN>-<name>/<NNN>-<story-name>/`. | S | core |  |
| R-0055 | 50 | That full path is a part's identity, | S | core |  |
| R-0056 | 50 | and every Story rule applies unless stated here. | S | core |  |
| R-0057 | 50 | Nesting is one level: neither a Superstory nor Story 000 is ever a part. | S | core |  |
| R-0058 | 50 | A part's Sandbox case mirrors the nesting. | S | core |  |
| R-0059 | 50 | All of it works sequentially in one chat. | S | core | reworded by the Product Owner on 2026-12-23: "It also works sequentially in one chat." |
| R-0060 | 52 | * **Hub.** The fields `Name`, `Version` and `Closure`; | S | core |  |
| R-0061 | 52 | `## Goal`; | S | core |  |
| R-0062 | 52 | `## Shared Decisions`, each dated; | S | core |  |
| R-0063 | 52 | `## Parts`, the table `Part`, `Depends on`, `Status` in the intended order; | S | core |  |
| R-0064 | 52 | and `## Current State`, at most one line for each part or listed fix that runs or waits, overwritten and never a log. | S | core |  |
| R-0065 | 52 | A session changes only its own row and line | S | core |  |
| R-0066 | 52 | and re-reads the hub immediately before writing. | S | core |  |
| R-0067 | 53 | * **Part numbers** start at `001` and continue from the highest number in the table, which may belong to a part without a folder. | S | core |  |
| R-0068 | 53 | None is reused. | S | core |  |
| R-0069 | 54 | * **Status.** `Proposed`: awaits the PO's approval. | S | core |  |
| R-0070 | 54 | `Not Started`: approved, no stage begun. | S | core |  |
| R-0071 | 54 | `In Progress`: a stage has begun and Reconcile is not `Completed`. | S | core |  |
| R-0072 | 54 | `Paused`: in progress, stopped by the PO. | S | core |  |
| R-0073 | 54 | `Completed`: Reconcile is. | S | core |  |
| R-0074 | 54 | `Removed`: removed or declined by the PO, with date and reason. | S | core | D-12, D-27 |
| R-0075 | 54 | A part's own hub is authoritative for its stages, and the table copies it; | S | core | D-34 |
| R-0076 | 54 | the table is authoritative for the list, order, dependencies, `Proposed`, `Paused` and `Removed`. | S | core |  |
| R-0077 | 55 | * **Dependencies** name parts by number and fixes by Issue or Release Blocker ID. | S | core |  |
| R-0078 | 55 | A fix so named is **listed**. | S | core |  |
| R-0079 | 55 | A part is finished when `Completed`, a fix when its record is `Resolved` and it has no workspace. | S | core |  |
| R-0080 | 55 | A `Removed` dependency is unfinished until the PO decides. | S | core | D-12 |
| R-0081 | 56 | * **Approval.** Each part needs the PO's approval; | S | core | D-11 |
| R-0082 | 56 | naming it in a request is that approval. | S | core | D-10 |
| R-0083 | 56 | An agent's suggestion is `Proposed` and gets no folder. | S | core |  |
| R-0084 | 56 | None of this approves a specification, plan or tasks. | S | core |  |
| R-0085 | 57 | * **Closure.** `Closure` reads `Closed <date>` while every row is `Completed` or `Removed` and at least one is `Completed`, otherwise `Not Closed`. | S | core | D-28 |
| R-0086 | 57 | An unreadable status prevents closure; | S | core | D-28 |
| R-0087 | 57 | if every row is `Removed`, ask the PO. | S | core |  |
| R-0088 | 57 | It is evaluated whenever a part is reconciled, added, approved, declined or removed, without approval. | S | core | D-29 |
| R-0089 | 57 | The version's Stories table has one row for the Superstory, `Completed` only while it is closed, and none for its parts. | S | core |  |
| R-0090 | 57 | Closure settles no Issue or Release Blocker. | S | core |  |
| R-0091 | 59 | **Working on a part.** Every command reads the Superstory hub first | S | core |  |
| R-0092 | 59 | and takes a conflict between a shared decision and the part's artifacts to the PO. | S | core |  |
| R-0093 | 59 | In the same invocation it updates the part's row, keeping an annotation that still applies, its line and, when affected, `Closure` and the version's row. | S | core | D-30 |
| R-0094 | 59 | A stage command given a Superstory's path stops and lists its parts. | S | core |  |
| R-0095 | 59 | Asked to continue a Superstory, a session first states its goal, shared decisions, parts, what runs or is paused and why, what waits for the PO and the next action. | S | core |  |
| R-0096 | 59 | `/rdd-sync-superstory` restores what the hub copies. | S | core |  |
| R-0097 | 59 | `/rdd-superstory` creates and changes a Superstory, | S | core |  |
| R-0098 | 59 | or turns a Story whose Implement is `Not Started` into one, as its part `001`, an authorized relocation. | S | core |  |
| R-0099 | 61 | **Order of work.** Parts' documents may be prepared in parallel, also ahead of an unfinished dependency when the PO asks. | S | core |  |
| R-0100 | 61 | **One implementation runs at a time** among the parts and listed fixes of an unclosed Superstory; | S | core | D-36 |
| R-0101 | 61 | other Stories and unlisted fixes follow [§5] unchanged. | S | core |  |
| R-0102 | 63 | * A part holds the place from the start of Implement until its Reconcile is `Completed` or it is paused or removed; | S | core |  |
| R-0103 | 63 | a listed Direct Fix from its first correction until verified; | S | core | D-35 |
| R-0104 | 63 | a listed Documented Fix until `/rdd-reconcile-fix` has removed its workspace. | S | core |  |
| R-0105 | 63 | A fix that the PO stops earlier is unfinished. | S | core |  |
| R-0106 | 63 | Investigation is always allowed. | S | core | D-23 |
| R-0107 | 64 | * A command that would start a second implementation, | S | core |  |
| R-0108 | 64 | or implement a part with an unfinished dependency, stops, names the cause and asks the PO. | S | core |  |
| R-0109 | 64 | It also asks when a listed fix is `Open` and no record says whether it runs. | S | core | D-24 |
| R-0110 | 65 | * **Pause.** Only the PO pauses a part, at a stable checkpoint. | S | core |  |
| R-0111 | 65 | Its row then reads `Paused (<date>: <reason>; waits for 003)`, | S | core |  |
| R-0112 | 65 | and what it waits for joins its dependencies. | S | core |  |
| R-0113 | 65 | Its stages, slices, evidence and failed-attempt counts stay unchanged. | S | core |  |
| R-0114 | 65 | No command replaces `Paused` until the part is resumed, completed or removed. | S | core |  |
| R-0115 | 65 | It resumes when the PO asks, the place is free and what it waited for is finished. | S | core |  |
| R-0116 | 66 | * **Document check.** Whenever `/rdd-implement` begins or continues a part, it first checks what its plan and remaining slices rely on against current code and Fundamental, | S | core | D-31 |
| R-0117 | 66 | and records one line. | S | core |  |
| R-0118 | 66 | What no longer holds returns to its owning stage. | S | core | D-05 |
| R-0119 | 66 | Stale evidence is produced again. | S | core |  |
| R-0120 | 68 | **Removal.** Only the PO removes or restores a part. | S | core |  |
| R-0121 | 68 | Its row and folder stay, | S | core |  |
| R-0122 | 68 | no command continues it, | S | core |  |
| R-0123 | 68 | and no code is reverted: | S | core |  |
| R-0124 | 68 | report existing code and dependent parts first and record the decision. | S | core | D-32 |

**Version-Level Registries**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0125 | 72 | * **`knowledge/ongoing/<version>/RELEASE-BLOCKERS.md`:** Track release-blocking questions and issues, with stable references from the Story. | S | core |  |
| R-0126 | 72 | Only the Product Owner (PO) may designate or withdraw a Release Blocker. | S | core |  |
| R-0127 | 72 | New Release Blockers use stable IDs (`RB-007`); | S | core |  |
| R-0128 | 72 | existing identifiers are preserved and never renumbered. | S | core | merged into R-0228 |
| R-0129 | 72 | Release Blocker settlement requires the Product Owner to accept appropriate verification evidence within the applicable version, or the agreed forward resolution propagation in [§6]. | S | core |  |
| R-0130 | 72 | Release, publication, installation, or delivery is not a condition of settlement. | S | core |  |
| R-0131 | 73 | * **`knowledge/ongoing/<version>/ISSUES.md`:** Track non-blocking Issues and questions with stable IDs (`Q-042`). | S | core |  |
| R-0132 | 73 | Agents may register new Issues as `Open`. | S | core |  |
| R-0133 | 73 | Only the PO may defer an Issue to another version. | S | core |  |
| R-0134 | 73 | Keep the original evidence in one location and link it from the registry. | S | core |  |
| R-0135 | 73 | Status is version-specific. | S | core |  |
| R-0136 | 73 | Story closure leaves Issue status unchanged unless its own evidence and authority support a transition. | S | core |  |
| R-0137 | 73 | Released registries retain their historical statuses, with necessary reference repairs permitted. | S | core |  |
| R-0138 | 74 | * **Problem identity:** An Issue or Release Blocker ID identifies one problem; | S | core |  |
| R-0139 | 74 | an inherited row keeps the same identity across versions. | S | core |  |
| R-0140 | 74 | Resolve an identity in the working version's registries. | S | core | D-37 |
| R-0141 | 74 | If it matches more than one record or registry, or an existing identifier is ambiguous, ask rather than guess. | S | core |  |
| R-0142 | 76 | The registry table form, the identifier forms and the status vocabularies of both registries are defined in [Machine-Readable Record Contracts]. | S | core |  |

**Issue status and Known Behavior**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0143 | 82 | \| `Open` \| Investigation, a decision, remediation, or required verification is outstanding. \| | S | core |  |
| R-0144 | 83 | \| `Resolved` \| Appropriate evidence establishes resolution within the applicable version, including authorized forward resolution under §6. \| | S | core |  |
| R-0145 | 84 | \| `Known Behavior` \| Existing system behavior the PO is aware of and explicitly accepts without an obligation to correct it. | S | core |  |
| R-0146 | 84 | This status creates no mandatory implementation, remediation, or remediation-verification obligation and does not block a release. \| | S | core |  |
| R-0147 | 86 | Only the PO may assign `Known Behavior` or approve any transition out of it. | S | core |  |
| R-0148 | 86 | Preserve the original Issue ID, observed behavior, consequences and evidence, plus the acceptance rationale, decision date and applicable scope. | S | core |  |
| R-0149 | 86 | Use the existing Issue row's Status and Evidence cells. | S | core |  |
| R-0150 | 86 | Link to the original finding and the acceptance in the existing Story or other authoritative decision record. | S | core |  |
| R-0151 | 86 | Preserve prior decisions and subsequent changes in that history. | S | core |  |
| R-0152 | 86 | Ignoring a finding, rejecting a proposal or deferring work does not establish acceptance. | S | core |  |
| R-0153 | 88 | Before registering or escalating a likely repeat, start with relevant Story pointers and existing context. | S | core |  |
| R-0154 | 88 | Search the active version's Issue registry by ID, behavior or affected surface, then read only the relevant finding and decision. | S | core |  |
| R-0155 | 88 | Follow a linked source or base-version record when applicability needs clarification. | S | core |  |
| R-0156 | 88 | Cite an applicable unchanged acceptance without duplicate registration or escalation. | S | core |  |
| R-0157 | 88 | Mandatory full-registry loading is unnecessary for routine work. | S | core |  |
| R-0158 | 90 | Present materially new evidence, consequences, requirements or applicability changes against the existing Issue when it is the same finding. | S | core |  |
| R-0159 | 90 | Keep the recorded acceptance and its scope until the PO explicitly supersedes it. | S | core |  |
| R-0160 | 90 | If the behavior has been corrected, including incidentally, present the evidence and propose a transition. | S | core |  |
| R-0161 | 90 | Changing `Known Behavior` to `Resolved` requires explicit PO approval and appropriate resolution evidence. | S | core |  |
| R-0162 | 90 | Acceptance cannot waive mandatory constitutional, security, legal, privacy or verification requirements. | S | core |  |
| R-0163 | 90 | Report such conflicts and apply the existing gates. | S | core |  |
| R-0164 | 90 | An acceptance does not amend approved Story requirements or criteria. | S | core |  |
| R-0165 | 90 | Use the existing approval path for any change to them. | S | core |  |

**Release Blocker withdrawal**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0166 | 94 | Record `Withdrawn` only when the PO explicitly withdraws the classification. | S | core |  |
| R-0167 | 94 | Keep the original blocker identity and evidence, decision rationale, date and scope. | S | core |  |
| R-0168 | 94 | Withdrawal removes that classification within the stated scope and does not establish a technical resolution. | S | core |  |
| R-0169 | 94 | If the PO also explicitly accepts the underlying behavior, register or update the corresponding Issue as `Known Behavior`, | S | core |  |
| R-0170 | 94 | reuse any existing Issue identity, | S | core |  |
| R-0171 | 94 | and cross-reference both records and their supporting evidence. | S | core |  |
| R-0172 | 94 | Withdrawal alone does not assign an Issue status or establish acceptance. | S | core |  |

**Machine-Readable Record Contracts**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0173 | 98 | A few places in the records hold authoritative structured state that deterministic software, such as the Toolkit's validator and Studio, may read: the Story stage states, the version status and metadata, the two registries, the parent-slice progress and the Story 000 record. | S | core |  |
| R-0174 | 98 | This subsection defines, once, how those places are written and read. | S | core |  |
| R-0175 | 98 | It is the only definition of these contracts: Skills and other documents refer to it and do not restate it. | S | core | D-77 |
| R-0176 | 100 | **Status of the layer.** The record layer is optional, best-effort and informational. | S | core |  |
| R-0177 | 100 | It is not a dependency of any workflow, a workflow engine or a correctness mechanism. | S | core |  |
| R-0178 | 100 | No command, approval, navigation or access to a file depends on a record being recognized, readable or valid, | S | core | D-26 |
| R-0179 | 100 | and a reader never approves, closes, resolves, withdraws or releases anything. | S | core |  |
| R-0180 | 100 | Markdown stays the single source of truth: there are no sidecar files, caches or generated status files. | S | core |  |
| R-0181 | 100 | A record that cannot be read leaves its file an ordinary file, | S | core |  |
| R-0182 | 100 | and software shows no state for it, never an invented or defaulted one. | S | core |  |
| R-0183 | 100 | The contracts are selected by the project's methodology version, exactly; | S | core |  |
| R-0184 | 100 | a version without a contract set has none. | S | core |  |
| R-0185 | 100 | No earlier format is recognized | S | core |  |
| R-0186 | 100 | and no document is converted, repaired or rewritten to meet a contract. | S | core |  |
| R-0187 | 102 | **Reading rules.** Readers recognize only the following forms. | S | core |  |
| R-0188 | 104 | 1. A contracted **section** is an unindented ATX heading (`#` to `######`) whose text equals the contracted text exactly, case-sensitive, at the contracted level. | S | core |  |
| R-0189 | 104 | It runs to the next heading of the same or a higher level. | S | core |  |
| R-0190 | 105 | 2. A contracted **table** is a pipe table, its header and delimiter rows beginning with `\|`, inside that section, whose header row contains every required column name exactly once (exact text after trimming). | S | core |  |
| R-0191 | 105 | Extra columns, any column order, whitespace and alignment are free; | S | core |  |
| R-0192 | 105 | `\|` in a cell is a literal pipe. | S | core |  |
| R-0193 | 105 | A registry has no heading anchor: its document must hold exactly one table with the required columns. | S | core |  |
| R-0194 | 106 | 3. A contracted **field** is a top-level list item `- **<Label>:** <value>` with the exact label, before the first heading of level two or deeper. | S | core |  |
| R-0195 | 106 | An indented item is never a field. | S | core |  |
| R-0196 | 106 | The value is the rest of the line, trimmed. | S | core |  |
| R-0197 | 107 | 4. Nothing inside a fenced code block (three or more backticks or tildes, closed by a line of the same character at least as long) or an HTML block is read: a line beginning with `<` starts one, which ends at `-->` for a comment, at the closing tag for `script`, `pre`, `style` and `textarea`, and otherwise at the next blank line. | S | core |  |
| R-0198 | 107 | An unclosed fence or comment hides the rest of the document. | S | core |  |
| R-0199 | 108 | 5. LF and CRLF are equivalent. | S | core |  |
| R-0200 | 108 | A document is read only if it is a regular file inside the project, valid UTF-8 and no larger than 1 MiB. | S | core |  |
| R-0201 | 109 | 6. More than one matching section, table, field, required column or row label is ambiguous. | S | core |  |
| R-0202 | 109 | The first match is never chosen. | S | core |  |
| R-0203 | 111 | A heading indented by spaces, a heading underlined in the setext form and a table without a leading pipe are not anchors. | S | core |  |
| R-0204 | 113 | **State cells.** A state value is the text of a cell or field, trimmed. | S | core |  |
| R-0205 | 113 | It reads as a term of its closed set only if it begins with exactly one term of that set, written plainly (no emphasis, code formatting, link or HTML before or around it; case-sensitive), and the term is followed by the end of the text, by `;`, or by one space and `(`. | S | core |  |
| R-0206 | 113 | Whatever follows is human annotation: readers ignore it and never interpret it. | S | core |  |
| R-0207 | 113 | Every other form is invalid, including an unknown term, another case, an emphasized or code-formatted term, a term followed by a letter or other punctuation, and an empty cell. | S | core |  |
| R-0208 | 113 | No term of a set begins another term of the same set. | S | core |  |
| R-0209 | 113 | The Story 000 cells keep their stricter existing rule of one word and no annotation ([§7]). | S | core |  |
| R-0210 | 119 | \| C1 Story stages \| Story Control Hub `<NNN>-<story-name>.md` \| section `## Stages`; table columns `Stage` and `Status`; rows labeled exactly `1. Specify`, `2. Plan`, `3. Sandbox`, `4. Tasks`, `5. Implement`, `6. Reconcile` (other rows are ignored) \| `Not Started`, `In Progress`, `Awaiting Approval`, `Completed`; `Skipped` for `3. Sandbox` only \| | S | core |  |
| R-0211 | 120 | \| C2 Version status \| Version Control Hub `<version>.md` \| field `Status` \| `In Development`, `Released` \| | S | core |  |
| R-0212 | 121 | \| C3 Issues \| `ISSUES.md` \| the table with columns `ID` and `Status`; identifiers `Q-` and three or more digits \| `Open`, `Resolved`, `Known Behavior` \| | S | core |  |
| R-0213 | 122 | \| C4 Release Blockers \| `RELEASE-BLOCKERS.md` \| the table with columns `ID` and `Status`; identifiers `RB-` and three or more digits \| `Open`, `Resolved`, `Withdrawn` \| | S | core |  |
| R-0214 | 123 | \| C5 Task progress \| `03-tasks.md` \| section `## Slice List`; the parent slices are its unindented items `- [ ] **N. Title**` and `- [x] **N. Title**` with `N` an integer; indented sub-slices are not counted \| checked or unchecked \| | S | core |  |
| R-0215 | 124 | \| C6 Version metadata \| Version Control Hub \| fields `Base Version` (`—` or a Markdown link whose text is the version name), `Created` (`YYYY-MM-DD`) and `Released` (`—` or a date, with an optional annotation) \| none \| | S | core |  |
| R-0216 | 125 | \| C7 Story name \| Story Control Hub \| field `Name`: free, non-empty text \| none \| | S | core |  |
| R-0217 | 126 | \| C8 Story 000 \| `000-migration/000-migration.md` \| field `Closure` (`Not Closed`, or `Closed <date> (D-NNNN)`); section `## Stages`, table columns `Stage` and `Status`, rows `M0 Preflight and registration`, `M1 Charter`, `M2 Discovery`, `M3 Knowledge architecture`, `M4 to M6 Units`, `M7 Completion` \| `Not Started`, `In Progress`, `Awaiting Approval`, `Completed` \| | S | core |  |
| R-0218 | 127 | \| C9 Version Stories summary \| Version Control Hub \| section `## Stories`; table columns `Story` and `Status`; a non-authoritative summary \| `Completed`, `Not Completed` \| | S | core |  |
| R-0219 | 128 | \| C10 Superstory \| Superstory hub `<NNN>-<name>.md` \| field `Closure` (`Not Closed`, or `Closed <date>`); section `## Parts`, table columns `Part` and `Status` \| `Proposed`, `Not Started`, `In Progress`, `Paused`, `Completed`, `Removed` \| | S | core |  |
| R-0220 | 130 | A Story is identified by its path, never by its `Name` or its title heading. | S | core |  |
| R-0221 | 130 | The Story whose folder is `000-migration` is read as C8 and never as C1. | S | core |  |
| R-0222 | 130 | A hub with a `## Parts` and no `## Stages` section is a Superstory hub, read as C10 and C7 and never as C1; | S | core |  |
| R-0223 | 130 | a hub with both is ambiguous. | S | core |  |
| R-0224 | 130 | Only inside a Superstory's folder, each folder `<NNN>-<name>` except `000-…` is read as a Story. | S | core |  |
| R-0225 | 132 | **Registry table.** `ISSUES.md` and `RELEASE-BLOCKERS.md` each hold one table with this header, one row per problem: ⏎ ```text ⏎ \| ID \| Summary \| Status \| Evidence \| ⏎ ``` | S | core |  |
| R-0226 | 138 | The `ID` cell holds the plain identifier. | S | core |  |
| R-0227 | 138 | The `Status` cell holds a term of the registry's closed set, then any annotation after the separator. | S | core |  |
| R-0228 | 138 | Identifiers are preserved and never renumbered. | S | core |  |
| R-0229 | 138 | A repeated identifier in one registry makes its rows ambiguous. | S | core |  |
| R-0230 | 138 | The Release Blocker statuses are `Open`, `Resolved` and `Withdrawn`, and the Issue statuses are `Open`, `Resolved` and `Known Behavior`; | S | core |  |
| R-0231 | 138 | the rules for designation, withdrawal, settlement and acceptance, and the Product Owner's authority over them, are those of [Version-Level Registries] and are unchanged. | S | core |  |
| R-0232 | 140 | **Results and derived facts.** A contracted value reads as a value or as exactly one of: *missing* (the document is readable but the section, table, row, label or field is absent, or the document is absent), *unreadable* (the document cannot be read under rule 5), *invalid* (the form is broken: a wrong header, an unknown or malformed term, identifier or date), *ambiguous* (rule 6, or a repeated identifier) or *unsupported* (the methodology version has no contract set). | S | core |  |
| R-0233 | 140 | A result is never replaced by a default, a guess or a most likely value, | S | core |  |
| R-0234 | 140 | and a problem in one cell or row affects only the values that depend on it. | S | core |  |
| R-0235 | 142 | * An ordinary Story is closed only if its `6. Reconcile` row reads `Completed`. | S | core |  |
| R-0236 | 142 | The existence of `04-reconcile.md`, a `Status:` line and the Version Stories table never establish it. | S | core |  |
| R-0237 | 142 | Story 000 is not closed that way: it has no `6. Reconcile` row and is closed only as its existing `Closure` field records, under its dedicated rules in [§7]. | S | core |  |
| R-0238 | 143 | * A version is released only if its `Status` reads `Released`. | S | core |  |
| R-0239 | 144 | * Open Release Blockers are the known open ones plus the undetermined ones. | S | core |  |
| R-0240 | 144 | A registry that is absent, unreadable, ambiguous or invalid is never counted as zero. | S | core |  |
| R-0241 | 144 | Issues and Release Blockers are version-specific and never merged across versions, | S | core |  |
| R-0242 | 144 | and a closed Story never implies a resolved Issue. | S | core |  |
| R-0243 | 145 | * A checked parent slice means recorded complete, never verified. | S | core |  |
| R-0244 | 145 | During an implementation iteration several stages may read `In Progress`, | S | core |  |
| R-0245 | 145 | and no current or paused stage is inferred. | S | core |  |
| R-0246 | 146 | * A derived fact is information, never a decision. | S | core |  |
| R-0247 | 148 | **Outside the contracts.** Markdown content outside the contracted elements is not restricted by these contracts. | S | core |  |
| R-0248 | 148 | It may be written freely within the existing methodology rules, and readers ignore it. | S | core |  |
| R-0249 | 150 | **Rules for writers.** Keep every contracted heading, table header, field label, row label and identifier exactly as defined. | S | core |  |
| R-0250 | 150 | Change only the cells within your authority, | S | core |  |
| R-0251 | 150 | never duplicate a contracted section or registry table, | S | core |  |
| R-0252 | 150 | and write any human annotation after the state term and the separator. | S | core |  |
| R-0253 | 150 | Never write a Story-level closure line such as `Status: Reconciled / Closed`: | S | core |  |
| R-0254 | 150 | closure is recorded only by the `6. Reconcile` cell. | S | core |  |
| R-0255 | 150 | Do not rewrite a historical record to meet a contract. | S | core |  |
| R-0256 | 150 | A record that does not conform produces at most an informational warning from `rdd validate`, never an error and never a blocked command. | S | core |  |
| R-0257 | 152 | **Agent self-validation.** Keeping these records in form is the agent's routine work, not the Product Owner's. | S | core |  |
| R-0258 | 152 | At the end of each lifecycle stage that wrote or changed a contracted record, after the records are updated and before control returns to the Product Owner or passes to another stage, run `rdd validate` once, when it is available and its report says that record-contract conformance was examined. | S | core | D-40 |
| R-0259 | 152 | Read only the record warnings that concern documents created or modified in the current scope. | S | core |  |
| R-0260 | 152 | Correct each unambiguous formatting violation yourself, preserving meaning, recorded states, evidence, decisions, approvals and authority boundaries; | S | core |  |
| R-0261 | 152 | if you corrected anything, run `rdd validate` once more. | S | core |  |
| R-0262 | 152 | Do not validate after every edit, | S | core |  |
| R-0263 | 152 | repair unrelated or historical documents, | S | core |  |
| R-0264 | 152 | invent missing state | S | core |  |
| R-0265 | 152 | or make a semantic change. | S | core |  |
| R-0266 | 152 | If validation is unavailable or a violation cannot be corrected safely, continue without blocking the workflow and say so briefly in the stage report; | S | core |  |
| R-0267 | 152 | escalate only when a genuine Product Owner decision is needed. | S | core |  |
| R-0268 | 152 | A clean validation is a check of form, never an approval. | S | core |  |

**Tag Resolution (`+<tag>`)**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0269 | 160 | * Any `+<tag>` argument identifies an existing file or folder under `knowledge/fundamental/`; | S | core |  |
| R-0270 | 160 | there is no separate tag registry. | S | core |  |
| R-0271 | 161 | * Resolve tags before execution. | S | core |  |
| R-0272 | 161 | If a tag is missing, **halt immediately** and report `unknown tag: <tag>`. | S | core | D-20 |
| R-0273 | 161 | If resolution is ambiguous or tags conflict, halt and ask the PO. | S | core |  |
| R-0274 | 162 | * Apply hierarchical specificity: a child tag takes precedence over its parent along the same path. | S | core | D-21 |
| R-0275 | 162 | Load relevant indexes, files and necessary dependencies progressively, following the active Skill and `AGENTS.md`. | S | core |  |
| R-0276 | 163 | * Maintain `Relevant tags` in the Story hub across stages, adding newly discovered relevant knowledge. | S | core |  |
| R-0277 | 163 | Do not indiscriminately load unrelated branches. | S | core |  |

**Showrunners (`knowledge/fundamental/show-runners/`)**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0278 | 167 | * Projects may define dedicated Show-Runners for relevant products, user groups or delivery surfaces, defending their users and product promises. | S | core |  |
| R-0279 | 167 | The project defines profiles and applicability in `knowledge/fundamental/show-runners/README.md`. | S | core |  |
| R-0280 | 167 | Where no profile applies, no Show-Runner review is required; | S | core | D-42 |
| R-0281 | 167 | an unavailable required reviewer is not an exemption. | S | core |  |
| R-0282 | 168 | * When Show-Runners are configured, read `knowledge/fundamental/show-runners/README.md` once per session before the first applicable scope. | S | core | D-41 |
| R-0283 | 168 | Present the relevant Show-Runner brief before planning substantial work. | S | core |  |
| R-0284 | 168 | Independent reviews use a separate fresh context, not the builder’s reasoning. | S | core |  |
| R-0285 | 169 | * Record independent Show-Runner findings and Product Owner decisions in the relevant Story. | S | core |  |
| R-0286 | 169 | Apply the [Issue status rules] when comparing findings against existing decisions or registering new Issues. | S | core |  |
| R-0287 | 169 | Reconcile approved durable product decisions into Fundamental Knowledge. | S | core |  |
| R-0288 | 169 | Show-Runner profiles contain standing product principles, not execution history or decision journals. | S | core |  |
| R-0289 | 169 | Profile changes require explicit Product Owner approval. | S | core |  |

**3. The 6-Stage Execution Pipeline**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0290 | 175 | This pipeline is the Story Lifecycle for product evolution. | S | core |  |
| R-0291 | 175 | Product correction follows the [Bug Fix Lifecycle]. | S | core |  |
| R-0292 | 177 | **Pipeline Flow:** `1. /rdd-specify` (`01-spec.md`) → `2. /rdd-plan` (`02-plan.md`) → `3. /rdd-sandbox` (project-defined isolated Sandbox, optional) → `4. /rdd-tasks` (`03-tasks.md`) → `5. /rdd-implement` (Code + Tests) → `6. /rdd-reconcile` (`04-reconcile.md`) | S | core |  |

**Product Methodology Integration**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0293 | 181 | The effective development process combines the RDD Core with active, applicable and compatible obligations from the project-owned [`PRODUCT_METHODOLOGY.md`]. | S | core |  |
| R-0294 | 181 | Product obligations must respect the constitution, RDD lifecycle, approval and quality gates, Skill responsibilities, testing governance and execution permissions. | S | core |  |
| R-0295 | 181 | Verification can be added within those boundaries. | S | core |  |
| R-0296 | 181 | Use the existing stages, including optional Sandbox, and their approvals. | S | core |  |
| R-0297 | 181 | An additional approval checkpoint applies only when an explicitly approved product obligation requires it and it complies with governing rules. | S | core |  |
| R-0298 | 183 | Identify the affected scope, check the current Product Methodology for matching obligations and load only relevant references. | S | core |  |
| R-0299 | 183 | Recheck applicability at stage handoffs, on resumption, and when scope or governing instructions change. | S | core |  |
| R-0300 | 183 | Apply deferred obligations only when their explicitly approved activation conditions are demonstrably met, including any required Product Owner decision. | S | core |  |
| R-0301 | 183 | If applicability or activation is materially unclear, ask the Product Owner. | S | core |  |
| R-0302 | 183 | An empty Product Methodology adds no work, artifacts or approvals. | S | core |  |
| R-0303 | 183 | Inactive and out-of-scope obligations add no deliverables or checks. | S | core |  |
| R-0304 | 187 | * **Specify** identifies obligations and their impact on scope, requirements or acceptance. | A | `rdd-specify` line 64: “to identify active obligations for the affected scope” |  |
| R-0305 | 187 | Use their identifiers or names in `01-spec.md`. | A | `rdd-specify` line 90: “Record applicable product obligation identifiers or names” |  |
| R-0306 | 188 | * **Plan** maps applicable obligations to required actions, checkpoints and verification in `02-plan.md` within testing governance. | A | `rdd-plan` line 53: “For applicable Product Methodology obligations, reference their identifiers” |  |
| R-0307 | 189 | * **Sandbox**, when performed, applies relevant design and interaction obligations | A | `rdd-sandbox` line 23: “to apply relevant design and interaction obligations” |  |
| R-0308 | 189 | and captures decisions or evidence in `02b-sandbox-notes.md`. | A | `rdd-sandbox` line 57: “Record relevant product obligation decisions and evidence” |  |
| R-0309 | 189 | Use the existing Plan–Sandbox refinement loop for changes to approved scope or design, | A | `rdd-sandbox` line 57: “Use the existing refinement gate for changes” |  |
| R-0310 | 189 | and the optional implementation iteration of Stage 5 for refinement after implementation has begun. | S | core |  |
| R-0311 | 190 | * **Tasks** maps the required actions and verification to the responsible slices or existing checkpoints in `03-tasks.md`. | A | `rdd-tasks` line 58: “map each applicable product obligation's required work” |  |
| R-0312 | 190 | Check coverage before handing off to Implement. | A | `rdd-tasks` line 58: “Confirm complete coverage before seeking Tasks approval” |  |
| R-0313 | 191 | * **Implement** performs the assigned work and verification at the approved checkpoints | A | `rdd-implement` line 39: “Complete the product obligation actions assigned” |  |
| R-0314 | 191 | and records evidence in the existing Story execution record. | A | `rdd-implement` line 50: “Record the evidence in the existing Story execution record and escalate” |  |
| R-0315 | 192 | * **Reconcile** confirms applicable obligations against actual evidence | A | `rdd-reconcile` line 33: “to confirm applicable obligations against actual Story evidence” |  |
| R-0316 | 192 | and records outcomes in `04-reconcile.md` before closing the Story. | A | `rdd-reconcile` line 59: “Verification, independent review and applicable product obligation outcomes” |  |
| R-0317 | 194 | When a conflict, newly applicable obligation, scope change or unavailable verification affects approved work, identify the obligation and the evidence or governing rule at issue. | S | core |  |
| R-0318 | 194 | Use existing Story records, escalation rules and stage approvals to resolve it. | S | core |  |
| R-0319 | 194 | Keep the affected checkpoint open while a mandatory obligation due there remains unfulfilled or its required verification is unavailable. | S | core |  |
| R-0320 | 194 | Preserve recorded approvals and evidence, and route any required revisions through the existing stages. | S | core |  |
| R-0321 | 196 | For an authorized direct change, identify relevant obligations before editing. | S | core |  |
| R-0322 | 196 | When an obligation applies, perform and verify the required actions and record the outcome in the ordinary change record or handoff. | S | core |  |
| R-0323 | 196 | Scale the work to the change and follow the same escalation and completion rules. | S | core |  |
| R-0324 | 196 | Direct changes require no Story or phase artifacts under this section. | S | core |  |
| R-0325 | 196 | A Bug Fix follows the same rules as an authorized direct change and records outcomes in its fix workspace when one exists. | S | core | D-25 |
| R-0326 | 196 | Administrative registration, version transitions and methodology maintenance retain their defined boundaries. | S | core |  |

**Optional Stage 0: `/rdd-register-story` — Story Registration**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0327 | 200 | Reserve a Story identity without research or specification. | S | core |  |
| R-0328 | 200 | Accept a free-form title and optional target version; | A | `rdd-register-story` line 12: “Accept a free-form Story title and an optional explicit target version” |  |
| R-0329 | 200 | allocate the next numeric prefix (highest existing + 1, starting at `001` when empty; Story 000, `000-migration`, is the migration exception under [§7]). | S | core | D-44 |
| R-0330 | 200 | Create the same-named Control Hub and empty `01-spec.md`, | S | core | D-43 |
| R-0331 | 200 | initialize all six stages as `Not Started`, | S | core |  |
| R-0332 | 200 | and add the Story to the Version Control Hub. | S | core |  |
| R-0333 | 200 | Registration is optional; | S | core |  |
| R-0334 | 200 | `/rdd-specify` can perform it directly. | S | core |  |
| R-0335 | 200 | With `--superstory <identity>`, here and in `/rdd-specify`, the Story becomes a [part]. | S | core |  |

**Stage 1: `/rdd-specify` — Discovery & Specification**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0336 | 204 | * **Goal:** Define *what* is being built and *why* without writing implementation code. | S | core |  |
| R-0337 | 206 | 1. Resolve any `+<tag>` parameters using Section 2. | A | `rdd-specify` line 16: “resolve any `+tag` arguments passed with the command” |  |
| R-0338 | 207 | 2. Resolve a new Story or an explicitly registered Story (`/rdd-specify --story <story-identity> <requirements>`). | A | `rdd-specify` line 26: “Support two invocation modes” |  |
| R-0339 | 207 | Register new Stories using the same rules as `/rdd-register-story`; | A | `rdd-specify` line 34: “and initialization rules defined by `/rdd-register-story`” |  |
| R-0340 | 207 | never allocate another identity for an existing Story. | A | `rdd-specify` line 45: “Never allocate a new number, rename the directory” |  |
| R-0341 | 207 | Initialize the hub before discovery | A | `rdd-specify` line 35: “before producing any research artifacts” |  |
| R-0342 | 207 | and mark Specify `In Progress`. | A | `rdd-specify` line 52: “Set the Specify stage to `In Progress`” |  |
| R-0343 | 208 | 3. Use the automatically loaded `AGENTS.md`, | A | `rdd-specify` line 22: “The agent's configured instructions supply the constitution” |  |
| R-0344 | 208 | relevant `knowledge/fundamental/` docs, | A | `rdd-specify` line 65: “Review matched documents in `/knowledge/fundamental/`” |  |
| R-0345 | 208 | and existing target modules. | M | `rdd-specify` §2, replacing the limit to public interfaces | D-45 |
| R-0346 | 209 | 4. Clarify material ambiguities with the PO | A | `rdd-specify` line 71: “ask the user targeted questions before finalizing” |  |
| R-0347 | 209 | and register issues according to Section 1. | A | `rdd-specify` line 71: “before registering new Issues in the selected version” |  |
| R-0348 | 210 | 5. Create or update `01-spec.md` | A | `rdd-specify` line 118: “Write the full specification to” |  |
| R-0349 | 210 | and the existing Story hub; | A | `rdd-specify` line 112: “**Update the existing Story Hub (” | D-19 |
| R-0350 | 210 | preserve recorded progress. | A | `rdd-specify` line 53: “Preserve existing Story artifacts and recorded progress” |  |
| R-0351 | 211 | * **Gate:** Wait for product owner approval of `01-spec.md` before moving to `/rdd-plan`. | S | core |  |

**Stage 2: `/rdd-plan` — Technical Architecture & QA Scenario Design**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0352 | 215 | * **Goal:** Design *how* the feature fits the codebase and lock down deterministic QA scenarios in advance. | S | core |  |
| R-0353 | 217 | 1. Read `<NNN>-<story-name>.md`, `01-spec.md`, | A | `rdd-plan` line 19: “Read its `<NNN>-<story-name>.md` Control Hub and `01-spec.md`” |  |
| R-0354 | 217 | `AGENTS.md`, | A | `rdd-plan` line 21: “Do not redundantly reload the automatically supplied constitution” | D-46 |
| R-0355 | 217 | applicable project knowledge and registries, and `TEST_METHODOLOGY.md`. | A | `rdd-plan` line 22: “Read `TEST_METHODOLOGY.md` and applicable project knowledge and registries” |  |
| R-0356 | 217 | Inspect the relevant execution evidence before selecting tests. | A | `rdd-plan` line 22: “Inspect relevant recorded test evidence before selecting checks” |  |
| R-0357 | 217 | Use `tests/README.md` for runner and discovery details. | A | `rdd-plan` line 22: “Use `tests/README.md` for runner and discovery details” |  |
| R-0358 | 218 | 2. Specify exact changes across affected architectural components, interfaces, data models, dependencies and applicable project-specific requirements. | A | `rdd-plan` line 46: “Create the plan with the sections relevant to the feature” |  |
| R-0359 | 219 | 3. Apply the **Test Pyramid Gate** from `TEST_METHODOLOGY.md`. | A | `rdd-plan` line 55: “Apply the Test Pyramid Gate from” |  |
| R-0360 | 219 | Classify the surface area and define the required deterministic behavioral contracts (`SC-*`), verification layers and scenario budget according to that document. | A | `rdd-plan` line 55: “Classify the surface area and specify required verification layers” |  |
| R-0361 | 219 | Map verification to the affected surface, | A | `rdd-plan` line 58: “Map verification to the affected surface under” |  |
| R-0362 | 219 | and keep slice checks apart from Full Tests and from commit, push and release checks. | A | `rdd-plan` line 58: “State slice checks apart from Full Tests” |  |
| R-0363 | 220 | 4. Write `02-plan.md` | A | `rdd-plan` line 64: “Write or revise `02-plan.md` inside the existing Story folder” |  |
| R-0364 | 220 | and update `<NNN>-<story-name>.md`. | A | `rdd-plan` line 66: “Link `02-plan.md` from the hub” |  |
| R-0365 | 221 | * **Gate:** Wait for product owner approval of `02-plan.md` before moving to `/rdd-sandbox` or `/rdd-tasks`. | S | core |  |

**Stage 3: `/rdd-sandbox` *(Optional)* — Interactive UI Prototyping**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0366 | 225 | * **Goal:** Experiment with unfamiliar interactions or technical approaches before committing to production code. | S | core | D-06 |
| R-0367 | 227 | 1. Build self-contained prototypes exclusively inside the project-defined isolated Sandbox root, | A | `rdd-sandbox` line 42: “Application source changes are restricted to” |  |
| R-0368 | 227 | organized by `<version>/<NNN>-<story-name>/` | S | core |  |
| R-0369 | 227 | (up to 2–3 variants when exploring alternatives). | M | `rdd-sandbox` §3 step 3, replacing the required 2–3 variants | D-47 |
| R-0370 | 227 | Establish the root with PO approval before use if not configured. | A | `rdd-sandbox` line 27: “If not configured, obtain PO approval of the root” |  |
| R-0371 | 228 | 2. Validate applicable interaction, usability, performance and technical feasibility criteria with the product owner. | M | `rdd-sandbox` §3 Build or Refine | D-06 |
| R-0372 | 229 | 3. Record approved prototype decisions in `02b-sandbox-notes.md` | A | `rdd-sandbox` line 56: “Record approved UX decisions, layout choices” |  |
| R-0373 | 229 | without modifying production packages. | A | `rdd-sandbox` line 42: “Never modify production apps, core packages” |  |
| R-0374 | 230 | * **Skipping Sandbox:** Only the Product Owner's explicit decision skips Sandbox; | S | core |  |
| R-0375 | 230 | an agent never assumes it. | S | core |  |
| R-0376 | 230 | The agent that receives the decision, during Plan or in the Sandbox stage, records `Skipped` in the Story hub. | S | core |  |
| R-0377 | 230 | No separate `/rdd-sandbox` invocation is required to record it: when Sandbox is skipped during Plan, `/rdd-tasks` may follow directly once `02-plan.md` is approved. | S | core |  |
| R-0378 | 230 | The states of an implementation iteration (Stage 5) are unchanged. | S | core |  |
| R-0379 | 231 | * **Gate:** If approved Sandbox decisions require changes to the existing plan, return to `/rdd-plan` within the same Story. | S | core |  |
| R-0380 | 231 | Revise the plan, obtain Product Owner approval, and repeat `/rdd-sandbox` as necessary. | S | core | D-48 |
| R-0381 | 231 | This iterative cycle may continue until the plan and Sandbox are aligned. | S | core |  |
| R-0382 | 231 | Once approved, proceed to `/rdd-tasks`. | S | core |  |
| R-0383 | 231 | Never invoke `/rdd-specify` as part of this iteration. | S | core |  |
| R-0384 | 231 | The Story identity and directory must remain unchanged. | S | core |  |
| R-0385 | 231 | Sandbox is also where the optional implementation iteration of Stage 5 begins. | S | core |  |

**Stage 4: `/rdd-tasks` — Thin Vertical Slice Decomposition**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0386 | 235 | * **Goal:** Break `02-plan.md` into small, independently demoable, end-to-end vertical slices. | S | core | D-49 |
| R-0387 | 237 | 1. Decompose work into numbered parent slices (`1.`, `2.`, ...) ⏎ and, where complex, nested sub-slices (`1.1`, `1.2`, ...). | A | `rdd-tasks` line 28: “Use a flat list for straightforward stories” |  |
| R-0388 | 239 | * Affected data and applicable project-defined classifications (or `"none"`). | A | `rdd-tasks` line 30: “affected data and applicable project-defined classifications (or `None`)” |  |
| R-0389 | 240 | * Affected components, interfaces, | A | `rdd-tasks` line 43: “**Scope:** <Files/modules and behavior delivered” |  |
| R-0390 | 240 | applicable product obligations, | A | `rdd-tasks` line 30: “Assign applicable obligations from the approved plan” |  |
| R-0391 | 240 | and dependencies. | A | `rdd-tasks` line 29: “Declare dependencies by slice ID or `None`” |  |
| R-0392 | 241 | * **Parent-Slice Verification Target:** Unit/component tests, applicable project guard checks, and exact Scenario IDs (`SC-*`) unlocked by that parent slice. | A | `rdd-tasks` line 31: “the unlocked `SC-*` IDs from `02-plan.md`” |  |
| R-0393 | 241 | Name the narrowest checks that prove the slice, with one duration estimate, under *Parent Slice verification* in `TEST_METHODOLOGY.md`. | A | `rdd-tasks` line 31: “specify the narrowest exact checks that prove” |  |
| R-0394 | 241 | State the estimate of Full Tests once, separately from the slices, for information. | A | `rdd-tasks` line 31: “state its estimate once, separately” |  |
| R-0395 | 242 | 3. Write `03-tasks.md` | A | `rdd-tasks` line 36: “Write or revise `03-tasks.md` inside the existing Story” |  |
| R-0396 | 242 | and update `<NNN>-<story-name>.md`. | A | `rdd-tasks` line 59: “link `03-tasks.md`, record material decisions” |  |
| R-0397 | 243 | * **Gate:** Verify complete coverage of approved `FR-*`, `AC-*` and `SC-*` across parent slices before implementation. | S | core | D-01 |

**Stage 5: `/rdd-implement` — Dual-Mode Slice Execution & Verification**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0398 | 248 | * `/rdd-implement` (no arguments): Executes all remaining unchecked parent slices in `03-tasks.md` sequentially. | S | core |  |
| R-0399 | 249 | * `/rdd-implement <slice-id-or-name>`: Executes only the targeted parent slice and stops. | S | core |  |
| R-0400 | 249 | If no slice then remains, Full Tests follows. | S | core |  |
| R-0401 | 251 | 1. **Implement Sub-Slices Sequentially:** Complete all sub-slices (`1.1`..`1.n`) in code without pausing to run E2E suites or showrunners mid-slice. | A | `rdd-implement` line 85: “Never run parent-slice verification or Show-Runner review on individual sub-slices” | D-50 |
| R-0402 | 252 | 2. **Implement & Run Mapped Tests (Parent-Slice Gate):** Write/update and run the exact unit/component tests, guard checks, and `SC-*` scenarios mapped to the parent slice in `03-tasks.md`. | A | `rdd-implement` line 46: “write or update and run the exact `Verify` checks” |  |
| R-0403 | 252 | These checks are the maximum as well as the minimum; | A | `rdd-implement` line 47: “is the maximum as well as the minimum” |  |
| R-0404 | 252 | `TEST_METHODOLOGY.md` governs additions, broad runs and time. | A | `rdd-implement` line 47: “Apply *Parent Slice verification* in” |  |
| R-0405 | 253 | 3. **Execution Discipline:** Follow the execution, evidence and resource constraints in `AGENTS.md` and the deterministic execution rules in `TEST_METHODOLOGY.md`. | A | `rdd-implement` line 48: “zero exploratory tapping” |  |
| R-0406 | 254 | 4. **Failure Gate:** Apply the Implement 2-Strike Circuit Breaker defined by `AGENTS.md` and `TEST_METHODOLOGY.md`. | A | `rdd-implement` line 48: “after a failure, inspect evidence, diagnose and fix” |  |
| R-0407 | 254 | Stop and report when the limit is reached; | A | `rdd-implement` line 48: “On the second failure stop immediately” |  |
| R-0408 | 254 | Nightly Net is a separate testing mode, not an exception during Implement. | A | `rdd-implement` line 48: “Nightly Net is a separate mode” |  |
| R-0409 | 255 | 5. **Showrunner Review:** After the required tests pass, conduct an independent Show-Runner review for each user-facing Parent Slice with applicable profiles, following the Show-Runner protocol and `AGENTS.md`. | S | core |  |
| R-0410 | 255 | Fix constitutional violations and reverify before completion. | A | `rdd-implement` line 61: “Fix confirmed non-negotiable violations” | D-07 |
| R-0411 | 255 | Record findings and decisions, | A | `rdd-implement` line 57: “Preserve review evidence, findings and PO decisions” |  |
| R-0412 | 255 | cite applicable acceptances | A | `rdd-implement` line 63: “Cite unchanged applicable acceptances” |  |
| R-0413 | 255 | and present findings that require a new PO decision under the [Issue status rules]. | A | `rdd-implement` line 62: “Present non-blocking findings that need a decision” |  |
| R-0414 | 255 | If independent execution is unavailable, report the limitation and obtain PO direction before completing the applicable review gate. | M | `rdd-implement` §2 Step 3 | D-08 |
| R-0415 | 255 | Do not impersonate an independent reviewer. | A | `rdd-implement` line 56: “The builder must not impersonate the reviewer” |  |
| R-0416 | 256 | 6. **Check Off & Sync:** Once required verification and review decisions are satisfied, mark the parent slice complete in `03-tasks.md` | A | `rdd-implement` line 68: “Mark the parent slice `[x]` only when all its code” |  |
| R-0417 | 256 | and update `<NNN>-<story-name>.md`. | A | `rdd-implement` line 69: “Update `Stages` (`5. Implement`)” |  |
| R-0418 | 257 | * **Full Tests:** When no unchecked parent slice remains, in either mode, run Full Tests under `TEST_METHODOLOGY.md` as a separate step. | S | core |  |
| R-0419 | 257 | Implement becomes `Completed` only when its gate there is satisfied. | S | core |  |
| R-0420 | 258 | * **Optional Implementation Iteration (Sandbox → Tasks → Implement → Sandbox):** After implementation has begun, the Product Owner may authorize a return to `/rdd-sandbox` within the same Story to refine the solution and to add or revise Tasks. | S | core |  |
| R-0421 | 259 | 1. **Authorization.** Only the Product Owner's explicit authorization returns the Story from Implement to Sandbox; | S | core |  |
| R-0422 | 259 | an agent never decides it. | S | core |  |
| R-0423 | 259 | An iteration never invokes `/rdd-specify`, creates a Story or changes the Story identity. | S | core |  |
| R-0424 | 259 | Record the authorization (quoted), the reason, the date and the expected affected slices as a numbered iteration in `02b-sandbox-notes.md`, and reference it in the Story hub. | S | core |  |
| R-0425 | 260 | 2. **Preservation.** Completed slices stay checked, and implementation changes, verification evidence, review decisions and the iteration history are preserved. | S | core |  |
| R-0426 | 260 | During the iteration the hub shows the states below. | S | core |  |
| R-0427 | 260 | The Plan–Sandbox loop still applies: if the iteration's Sandbox decisions require changes to requirements or the plan, return to `/rdd-plan` within the same Story under the Stage 3 gate. | S | core | D-04 |
| R-0428 | 261 | 3. **Tasks.** Preparation of Tasks does not begin while Sandbox is `In Progress`, although the Tasks stage already reads `In Progress`. | S | core |  |
| R-0429 | 261 | Completing Sandbox depends only on the approval of the Sandbox. | S | core | D-03 |
| R-0430 | 261 | When the iteration's Sandbox is `Completed`, `/rdd-tasks` may add parent slices (their numbers continue the existing numbering) and revise only the slices the iteration affects. | S | core |  |
| R-0431 | 261 | Unrelated completed slices are neither reopened nor reset. | S | core |  |
| R-0432 | 261 | A completed slice that the iteration affects is reopened or followed by an explicit rework slice, as the Product Owner approves. | S | core |  |
| R-0433 | 261 | Coverage of `FR-*`, `AC-*` and `SC-*` is verified again for the revised breakdown. | S | core |  |
| R-0434 | 262 | 4. **Implement and reverify.** `/rdd-implement` executes the added or revised slices under the unchanged rules of this stage. | S | core |  |
| R-0435 | 262 | Completed implementation that the iteration affects is reverified at its parent-slice gate (tests and applicable review); | S | core |  |
| R-0436 | 262 | stale passing evidence is not reused after a relevant change. | S | core |  |
| R-0437 | 262 | Earlier Full Tests evidence is stale. | S | core |  |
| R-0438 | 263 | 5. **Closure.** An iteration ends when Sandbox, Tasks and Implement are `Completed` again; | S | core |  |
| R-0439 | 263 | a further iteration repeats the loop on a new explicit authorization. | S | core |  |
| R-0440 | 263 | `/rdd-reconcile` remains the final stage: it starts only when no iteration is open and its existing completion requirements are satisfied. | S | core |  |
| R-0441 | 269 | \| The Product Owner authorizes the iteration \| `In Progress` \| `In Progress` \| `In Progress` (paused) \| | S | core | D-51 |
| R-0442 | 270 | \| The revised Sandbox is approved \| `Completed` \| `In Progress` \| `In Progress` (paused) \| | S | core | D-03 |
| R-0443 | 271 | \| The revised Tasks are presented \| `Completed` \| `Awaiting Approval` \| `In Progress` (paused) \| | S | core |  |
| R-0444 | 272 | \| The revised Tasks are approved \| `Completed` \| `Completed` \| `In Progress` (may resume) \| | S | core |  |

**Stage 6: `/rdd-reconcile` — Reality Audit & Story Closure**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0445 | 277 | * `/rdd-reconcile` (default): Executes directly without an additional reconciliation approval gate, subject to PO-reserved decisions and constitutional constraints. | S | core |  |
| R-0446 | 278 | * Proposal mode (`/rdd-reconcile --propose`, or an unambiguous natural-language request from the Product Owner to see the proposed changes first): Presents proposed Fundamental edits for approval before applying them. | S | core | D-02 |
| R-0447 | 278 | Do not mark the Story reconciled until the approved updates are applied. | A | `rdd-reconcile` line 52: “Do not write Fundamental, trackers, hub, report” |  |
| R-0448 | 280 | 1. Audit implemented code and tests against `01-spec.md` and `02-plan.md` (`Implemented`, `Changed`, `Partial`, `Deferred`, `Dropped`). | A | `rdd-reconcile` line 27: “one of the original audit outcomes” |  |
| R-0449 | 280 | Require the Full Tests evidence of Stage 5. | A | `rdd-reconcile` line 19: “Require Full Tests evidence under” |  |
| R-0450 | 280 | Verify against actual implementation; | A | `rdd-reconcile` line 26: “Inspect affected source, schemas, tests” |  |
| R-0451 | 280 | never describe planned or deferred work as current truth. | A | `rdd-reconcile` line 48: “Never promote speculation, abandoned alternatives” |  |
| R-0452 | 281 | 2. Update version tracker entries tied to this Story under the [registry rules]. | A | `rdd-reconcile` line 39: “Audit entries referencing the Story and new findings” |  |
| R-0453 | 281 | Cite applicable `Known Behavior` Issue IDs separately from requirement outcomes and test results. | A | `rdd-reconcile` line 42: “Cite applicable Known Behavior as an Issue disposition” |  |
| R-0454 | 282 | 3. Synchronize durable architectural, product, and test updates into `knowledge/fundamental/`, respecting each document’s purpose and structure. | A | `rdd-reconcile` line 47: “Identify durable verified product rules” |  |
| R-0455 | 282 | Reconcile existing statements instead of accumulating duplicates; | A | `rdd-reconcile` line 47: “Update the canonical source rather than duplicating it” |  |
| R-0456 | 282 | preserve unresolved work in Ongoing. | A | `rdd-reconcile` line 42: “Keep unresolved entries open with accurate pointers” |  |
| R-0457 | 283 | 4. Write `04-reconcile.md`, | A | `rdd-reconcile` line 57: “Write or update `04-reconcile.md` inside” |  |
| R-0458 | 283 | mark Reconcile `Completed` in `<NNN>-<story-name>.md`, | A | `rdd-reconcile` line 63: “Only then mark `6. Reconcile` as `Completed`” |  |
| R-0459 | 283 | mark the Story completed in the Version Control Hub, | A | `rdd-reconcile` line 64: “Mark the existing Story entry as `Completed` only after” |  |
| R-0460 | 283 | and report any remaining open release blockers for `<version>`. | A | `rdd-reconcile` line 42: “Identify remaining release blockers for the entire version” |  |

**4. The Bug Fix Lifecycle**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0461 | 290 | **Lifecycle Flow:** `/rdd-fix` (investigate, correct, verify) → `/rdd-reconcile-fix` (Documented Fix only, when the PO invokes it) | S | core |  |
| R-0462 | 292 | A Bug Fix restores previously established expected behavior; | S | core |  |
| R-0463 | 292 | a Story changes or extends it. | S | core |  |
| R-0464 | 292 | The Story Lifecycle and the Bug Fix Lifecycle are independent, non-overlapping workflows under the same constitution, Fundamental Knowledge, testing methodology, concurrency rules and human authority. | S | core |  |
| R-0465 | 292 | Defect correction within Story implementation or another established development or testing workflow, such as Nightly Net, remains governed by that workflow. | S | core |  |
| R-0466 | 292 | There are no cross-lifecycle handoffs or shared stages, and the Bug Fix Lifecycle never becomes a way around Story governance. | S | core |  |

**Expected Behavior**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0467 | 296 | * Establish the expected behavior from authoritative sources: Fundamental Knowledge, approved Story artifacts, recorded registry decisions, existing tests and PO direction. | S | core |  |
| R-0468 | 296 | Do not infer it from current defective behavior. | S | core |  |
| R-0469 | 297 | * Stop and obtain PO direction when the expected behavior cannot be established, or when the correction requires new product behavior, a change to approved requirements or acceptance criteria, or a new architectural decision. | S | core |  |
| R-0470 | 298 | * Correcting behavior recorded as `Known Behavior` is a transition out of that acceptance and requires explicit PO approval under the [Issue status rules]. | S | core |  |

**`/rdd-fix` — Investigate, Correct & Verify**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0471 | 302 | * **Input:** An existing Issue or Release Blocker ID, a reference to existing documentation, a natural-language defect report, or screenshots and other evidence. | A | `rdd-fix` line 12: “Accept any of: an existing Issue ID” |  |
| R-0472 | 302 | A registered problem is not a prerequisite. | A | `rdd-fix` line 12: “A registered problem is not a prerequisite” |  |
| R-0473 | 303 | * **Working version:** Resolve it only when version-specific information or operations require it, such as reading or updating a registry, registering an Issue or using a fix workspace. | A | `rdd-fix` line 15: “resolve it only when version-specific information” |  |
| R-0474 | 303 | Resolve it as for Stories (explicit active version, otherwise the sole `In Development` version; ask if several are active). | A | `rdd-fix` line 15: “Then use the explicit active version” |  |
| R-0475 | 304 | * **Direct Fix:** A standalone correction without temporary working documentation. | S | core |  |
| R-0476 | 304 | Investigate, implement and verify directly. | A | `rdd-fix` line 29: “Investigate, implement and verify directly” |  |
| R-0477 | 304 | It needs no Issue registration, independent identifier, workspace or `/rdd-reconcile-fix`. | S | core | D-22 |
| R-0478 | 304 | Report the outcome in the ordinary change record or handoff. | A | `rdd-fix` line 49: “report the defect, expected behavior and its source, changed files” |  |
| R-0479 | 304 | When the fix starts from an existing problem record, update it only within the [registry rules]. | A | `rdd-fix` line 48: “update it only within existing authority” |  |
| R-0480 | 305 | * **Documented Fix:** A standalone correction supported by a temporary fix workspace. | S | core |  |
| R-0481 | 305 | Use one when the defect requires substantial investigation, multiple implementation steps, persistent working context across sessions or agents, or significant documentation reconciliation, or when the PO requests one. | A | `rdd-fix` line 30: “Use one when the defect requires substantial investigation” |  |
| R-0482 | 305 | A Direct Fix may become a Documented Fix during the work. | A | `rdd-fix` line 30: “a Direct Fix may become a Documented Fix during the work” |  |
| R-0483 | 305 | Neither kind requires Story artifacts. | S | core |  |
| R-0484 | 305 | A fix that a Superstory lists also follows its [order of work]. | S | core |  |
| R-0485 | 306 | * **Verification:** `TEST_METHODOLOGY.md` governs Bug Fix investigation and verification, failure classification, the 2-Strike Circuit Breaker and test status reporting: freedom of investigation, discipline of verification. | S | core |  |
| R-0486 | 306 | There is no separate testing methodology for fixes. | S | core |  |
| R-0487 | 306 | A Direct Fix that reaches the failure limit stops for PO direction; | A | `rdd-fix` line 41: “On the second failure stop immediately, report the trace” |  |
| R-0488 | 306 | it does not automatically create documentation or register an Issue. | A | `rdd-fix` line 41: “A Direct Fix does not automatically create documentation” |  |
| R-0489 | 306 | Show-Runner review is optional for Bug Fixes and takes place only when the PO requests it. | A | `rdd-fix` line 42: “Show-Runner review is optional for Bug Fixes” |  |

**Fix Workspaces**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0490 | 310 | * **Location:** `knowledge/ongoing/<version>/fixes/<problem-id>-<short-name>/` in the working version, where `<problem-id>` is the complete stable problem identity in the registry's existing convention (`Q-NNN` or `RB-NNN`). | S | core |  |
| R-0491 | 310 | Do not add a version qualifier unless an existing project convention requires one. | S | core |  |
| R-0492 | 310 | Create `fixes/` only when the first workspace is needed. | S | core |  |
| R-0493 | 311 | * **Identity:** A workspace reuses an existing Issue or Release Blocker identity. | S | core |  |
| R-0494 | 311 | If an unregistered defect needs a workspace, first register it as an `Open` Issue under the registry rules. | S | core |  |
| R-0495 | 311 | There is no Fix ID, Fix registry, Fix counter, mandatory phase artifact or fixed internal structure. | S | core |  |
| R-0496 | 312 | * **One workspace per problem:** Before creating a workspace, look for an existing one for the same problem identity and resume it instead. | S | core |  |
| R-0497 | 313 | * **Content:** Create only the working documents the correction needs. | S | core |  |
| R-0498 | 313 | Keep them sufficient to resume across sessions or agents: problem identity, expected behavior and its source, evidence, current state, failed-attempt history and next action. | S | core |  |
| R-0499 | 314 | * **Temporary nature:** A workspace is a working area, not a historical archive. | S | core |  |
| R-0500 | 314 | Ideally `fixes/` holds only unfinished work or work awaiting reconciliation. | S | core |  |
| R-0501 | 314 | Keep original problem evidence in one location; | S | core |  |
| R-0502 | 314 | a registry row may link to the workspace while it exists. | S | core |  |
| R-0503 | 314 | When a fix is abandoned, the PO may discard its workspace manually; | S | core |  |
| R-0504 | 314 | there is no cancellation workflow. | S | core |  |

**`/rdd-reconcile-fix` — Fix Reconciliation & Workspace Removal**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0505 | 318 | * **Input:** The problem identity of a Documented Fix. | S | core |  |
| R-0506 | 318 | The PO decides when to invoke it. | S | core |  |
| R-0507 | 318 | A Direct Fix has nothing to reconcile. | S | core |  |
| R-0508 | 319 | * **Independence from delivery:** Reconciliation is independent of deployment and external verification. | A | `rdd-reconcile-fix` line 20: “Reconciliation is independent of deployment and external verification” |  |
| R-0509 | 319 | Pending external verification does not prevent reconciliation and workspace removal once the fix's own required implementation verification is complete. | A | `rdd-reconcile-fix` line 20: “Pending external verification does not block it” |  |
| R-0510 | 321 | 1. Review the workspace against the actual implementation and verification evidence. | A | `rdd-reconcile-fix` line 19: “Compare the workspace with the actual implementation” |  |
| R-0511 | 322 | 2. Identify genuinely durable knowledge and update Fundamental Knowledge where necessary. | A | `rdd-reconcile-fix` line 25: “identify genuinely durable knowledge, such as” |  |
| R-0512 | 322 | The fact that a defect once existed is not itself durable knowledge. | A | `rdd-reconcile-fix` line 25: “The fact that a defect once existed is not itself durable knowledge” |  |
| R-0513 | 322 | If no Fundamental change is necessary, record no change; | A | `rdd-reconcile-fix` line 25: “record that conclusion in the report” |  |
| R-0514 | 322 | do not manufacture one. | A | `rdd-reconcile-fix` line 25: “do not manufacture changes” |  |
| R-0515 | 323 | 3. Update applicable problem records within existing authority boundaries. | A | `rdd-reconcile-fix` line 32: “Update the applicable problem record in the existing table conventions” |  |
| R-0516 | 323 | Reconciliation does not settle a Release Blocker, assign or end `Known Behavior`, defer a problem or make any other PO-controlled status change. | A | `rdd-reconcile-fix` line 33: “Reconciliation does not settle or withdraw a Release Blocker” |  |
| R-0517 | 324 | 4. Preserve what must outlive the workspace: existing problem records, | A | `rdd-reconcile-fix` line 32: “preserving its stable ID and original evidence” |  |
| R-0518 | 324 | outstanding obligations (including pending external verification) in existing tracker records when applicable, | A | `rdd-reconcile-fix` line 27: “record remaining obligations, including pending external verification” |  |
| R-0519 | 324 | regression tests, recorded test results, | A | `rdd-reconcile-fix` line 26: “keep the regression tests in the test suites” |  |
| R-0520 | 324 | and durable Fundamental Knowledge. | A | `rdd-reconcile-fix` line 25: “update the canonical Fundamental source” |  |
| R-0521 | 324 | Do not create defect reports, defect archives, postmortems or separate detailed Issue directories. | A | `rdd-reconcile-fix` line 28: “Do not create defect reports, defect archives” |  |
| R-0522 | 325 | 5. Repair references that would otherwise point into the removed workspace. | A | `rdd-reconcile-fix` line 37: “redirect them to the durable location” |  |
| R-0523 | 326 | 6. Remove the workspace as the mandatory final action, | A | `rdd-reconcile-fix` line 39: “Remove the workspace directory as the mandatory final action” | D-38 |
| R-0524 | 326 | and remove `fixes/` if it becomes empty. | A | `rdd-reconcile-fix` line 39: “directory if it becomes empty” |  |
| R-0525 | 327 | * **Gate:** If reconciliation cannot be completed safely, for example because the fix's own verification evidence is missing or a PO decision is pending, retain the workspace and report the reason. | A | `rdd-reconcile-fix` line 50: “Retain the workspace and report the reason whenever” |  |
| R-0526 | 328 | * Workspace removal does not imply Issue resolution, Release Blocker settlement, deployment or external verification. | A | `rdd-reconcile-fix` line 33: “Workspace removal does not imply Issue resolution” |  |
| R-0527 | 328 | Existing Release Blocker settlement requirements are unchanged. | A | `rdd-reconcile-fix` line 33: “existing Release Blocker settlement requirements are unchanged” |  |

**Version Lifecycle Integration**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0528 | 332 | Independent version registration never copies or inherits fix workspaces; | A | `rdd-register-version` line 58: “Do not copy, move or inherit fix workspaces from the base” |  |
| R-0529 | 332 | problem registry inheritance is independent of them. | A | `rdd-register-version` line 58: “Problem registry inheritance is independent of workspaces” |  |
| R-0530 | 332 | `/rdd-release-version` automatically moves every existing fix workspace to the selected destination under [§6], | A | `rdd-release-version` line 50: “Every one moves automatically to the destination” |  |
| R-0531 | 332 | so a completed transition leaves no fix workspace in the released source. | A | `rdd-release-version` line 61: “A completed transition leaves no fix workspace” |  |
| R-0532 | 332 | A fix workspace is not a release gate. | A | `rdd-release-version` line 52: “Fix workspaces are not a reason to delay” |  |

**5. Concurrent Development & Session Context**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0533 | 338 | * Multiple Stories and versions may be active simultaneously. | S | core |  |
| R-0534 | 338 | The active Story belongs to the working session, not a machine, developer, or repository-wide pointer. | S | core |  |
| R-0535 | 338 | Resolve explicit identities first; | S | core |  |
| R-0536 | 338 | otherwise use unambiguous session context. | S | core | D-53 |
| R-0537 | 338 | If uncertain, ask. | S | core |  |
| R-0538 | 338 | Read the Story hub for persistent state rather than relying on chat history. | S | core |  |
| R-0539 | 338 | An active fix belongs to the working session in the same way; | S | core |  |
| R-0540 | 338 | resolve it by problem identity and read its workspace, when one exists, for persistent state. | S | core |  |
| R-0541 | 339 | * Starting or switching Stories does not pause or change another Story. | S | core |  |
| R-0542 | 339 | Pulls and merges do not change session identity or Story status. | S | core |  |
| R-0543 | 339 | Pausing work is a Product Owner decision, not an automatic side effect. | S | core |  |
| R-0544 | 340 | * In distributed development, a designated Orchestrator serializes Story and version registration, and the allocation of new Issue and Release Blocker identities, against the agreed shared Git branch. | S | core |  |
| R-0545 | 340 | Publish each Story reservation before handoff. | S | core |  |
| R-0546 | 340 | The shared branch is the coordination source of truth; | S | core |  |
| R-0547 | 340 | the Orchestrator is a role, not a specific computer. | S | core |  |
| R-0548 | 340 | Solo development requires no separate coordinator. | S | core | D-54 |
| R-0549 | 341 | * `/rdd-register-story` and `/rdd-specify` share the same allocation rules. | S | core |  |
| R-0550 | 341 | Only the Orchestrator allocates new identities in distributed mode; | S | core | merged into R-0544 |
| R-0551 | 341 | assigned participants can specify existing registered Stories. | S | core |  |
| R-0552 | 341 | Other stages operate on existing Stories. | S | core |  |
| R-0553 | 341 | In distributed mode, other participants obtain new Issue and Release Blocker identities from the Orchestrator rather than allocating them from independent working copies; | S | core |  |
| R-0554 | 341 | this uses the existing registries and adds no locking or counter. | S | core |  |
| R-0555 | 342 | * Version transitions are coordinated against the agreed shared state. | S | core | D-55 |
| R-0556 | 342 | Git operations and integration of product changes remain under human control. | S | core |  |
| R-0557 | 342 | Concurrent work does not authorize overwriting another participant's changes. | S | core |  |
| R-0558 | 344 | **Concurrent Workspace Isolation** | S | core |  |
| R-0559 | 346 | * Standard single-agent development uses the existing working directory and branch. | S | core |  |
| R-0560 | 346 | Git worktrees are not required by default. | S | core |  |
| R-0561 | 347 | * Sequential agent sessions may reuse the same working directory and branch. | S | core |  |
| R-0562 | 348 | * Concurrent builders operating on separate computers or independent repository clones must use separate development branches. | S | core |  |
| R-0563 | 348 | Additional Git worktrees are not required. | S | core |  |
| R-0564 | 349 | * When multiple builders concurrently modify the same local repository, each builder must operate in a separate Git worktree and on a separate development branch. | S | core |  |
| R-0565 | 350 | * Read-only agents do not require separate worktrees, provided the reviewed state remains stable throughout the analysis. | S | core |  |
| R-0566 | 351 | * If the required workspace isolation cannot be established, development must proceed sequentially. | S | core |  |
| R-0567 | 352 | * Integration remains subject to the existing RDD coordination and integration rules. | S | core |  |

**6. Version Lifecycle Operations**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0568 | 356 | Version operations are outside the six-stage Story pipeline. | S | core |  |
| R-0569 | 356 | They automate Knowledge organization, not strategic product governance, deployment, release readiness, or code integration. | S | core |  |

**`/rdd-register-version` — Independent Version Registration**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0570 | 360 | Accept an explicit new version name. | A | `rdd-register-version` line 12: “Accept an explicit new version name” |  |
| R-0571 | 360 | If no registered versions exist under `knowledge/ongoing/`, including when the directory is absent or empty, register the initial version without a Base Version. | A | `rdd-register-version` line 13: “allow initial registration without a Base Version” |  |
| R-0572 | 360 | Otherwise, require an explicit existing Base Version (e.g. `/rdd-register-version Create v1.1 based on v1`). | A | `rdd-register-version` line 14: “require an explicit existing Base Version” |  |
| R-0573 | 360 | Initialize the Version Control Hub and registries, | A | `rdd-register-version` line 30: “Initialize the Version Control Hub:” |  |
| R-0574 | 360 | with status `In Development`, | A | `rdd-register-version` line 35: “- **Status:** In Development” |  |
| R-0575 | 360 | and an empty `stories/` directory. | A | `rdd-register-version` line 57: “The new Stories directory starts empty” |  |
| R-0576 | 360 | For the initial version, record Base Version as `—` | A | `rdd-register-version` line 48: “instead of the Base Version link” |  |
| R-0577 | 360 | and initialize empty registries without inheritance. | A | `rdd-register-version` line 53: “initialize empty `ISSUES.md` and `RELEASE-BLOCKERS.md`” |  |
| R-0578 | 360 | For subsequent versions, inherit from the explicitly designated base alone under [Problem inheritance and synchronization]. | A | `rdd-register-version` line 55: “Use the explicit base's recorded status and scope” |  |
| R-0579 | 360 | Never migrate Stories, Sandbox cases | A | `rdd-register-version` line 57: “Do not migrate or copy Stories or Sandbox cases” |  |
| R-0580 | 360 | or fix workspaces, | A | `rdd-register-version` line 58: “Do not copy, move or inherit fix workspaces from the base” |  |
| R-0581 | 360 | scan other versions for prior migrations, | A | `rdd-register-version` line 59: “Do not scan other versions for previous migrations” |  |
| R-0582 | 360 | or change another version's status. | A | `rdd-register-version` line 63: “Do not change any other version's status” |  |
| R-0583 | 360 | Do not create `fixes/`. | A | `rdd-register-version` line 46: “Do not create `fixes/`” |  |
| R-0584 | 360 | A hotfix version can coexist with longer-running development and retain independent decisions. | S | core |  |

**`/rdd-release-version` — Knowledge Transition After Product Release**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0585 | 364 | The invocation records a product release already performed by the human team. | S | core |  |
| R-0586 | 364 | It does not approve, execute, or verify that release. | S | core |  |
| R-0587 | 364 | Open problems and incomplete implementation do not block this documentation operation. | S | core |  |
| R-0588 | 368 | * Use the explicitly identified active source version, or the sole `In Development` version. | A | `rdd-release-version` line 13: “If no source is specified and exactly one version is” |  |
| R-0589 | 368 | Ask if the source is ambiguous. | A | `rdd-release-version` line 13: “Otherwise ask the Product Owner to identify the source” |  |
| R-0590 | 369 | * With no other active version, initialize a successor using the next major integer by default (e.g. `v1` → `v2`, `v1.1` → `v2`) or the explicitly requested name. | A | `rdd-release-version` line 16: “**Zero:** initialize a new successor” |  |
| R-0591 | 369 | Record the source as Base Version. | A | `rdd-release-version` line 56: “with the source as Base Version” |  |
| R-0592 | 369 | Ask if the name is ambiguous or already exists. | A | `rdd-release-version` line 16: “Ask if the default cannot be determined” |  |
| R-0593 | 370 | * With exactly one other active version, use it as destination without creating a new version. | A | `rdd-release-version` line 17: “**One:** use that existing version” | D-18 |
| R-0594 | 371 | * With two or more other active versions, ask the PO to choose one unless already explicitly selected. | A | `rdd-release-version` line 18: “**Two or more:** ask which existing” |  |
| R-0595 | 371 | Do not mutate any files before resolving ambiguity | S | core |  |
| R-0596 | 371 | and obtaining required Story dispositions. | S | core |  |
| R-0597 | 377 | \| Implementation not started (including Registered, Specify, Plan, Sandbox, Tasks) \| Move automatically \| | A | `rdd-release-version` line 26: “**Implementation not started:** automatically MOVE” |  |
| R-0598 | 378 | \| Implementation started, Reconcile not completed (including Implement completed) \| PO chooses Copy or Leave \| | A | `rdd-release-version` line 27: “**Implementation started but Story not closed:**” |  |
| R-0599 | 379 | \| Reconcile completed \| Leave in source \| | A | `rdd-release-version` line 28: “**Reconcile completed / Story closed:** LEAVE” |  |
| R-0600 | 381 | Story 000 is classified by its recorded closure, not by this table, and is never renumbered ([§7]). | A | `rdd-release-version` line 30: “classify it by the closure recorded in its control hub” |  |
| R-0601 | 381 | A Superstory is classified by its parts: closed, it stays; | A | `rdd-release-version` line 39: “**Closed** (`Closure` reads `Closed`)” |  |
| R-0602 | 381 | with no part completed or begun, it moves whole; | A | `rdd-release-version` line 40: “**No part `Completed` and none begun:**” | D-13 |
| R-0603 | 381 | otherwise it is divided, | A | `rdd-release-version` line 41: “**Otherwise DIVIDE it.**” | D-14 |
| R-0604 | 381 | and the PO makes one Copy or Leave decision for all begun parts. | A | `rdd-release-version` line 42: “**One decision for the begun parts.**” | D-14, D-33 |
| R-0605 | 383 | Use documented stage states; | A | `rdd-release-version` line 24: “Use recorded stage states and existing documentation” |  |
| R-0606 | 383 | ask if contradictory. | A | `rdd-release-version` line 29: “is contradictory or unknown, ask for clarification” |  |
| R-0607 | 383 | Do not inspect production code or rerun tests. | A | `rdd-release-version` line 24: “not code inspection or test execution” |  |
| R-0608 | 383 | Allocate new destination numbers sequentially from the highest existing prefix + 1, preserving source order. | A | `rdd-release-version` line 33: “Allocate destination Story numbers sequentially” | D-44 |
| R-0609 | 383 | Rename directories and same-named hubs; | A | `rdd-release-version` line 57: “Rename its directory and same-named Control Hub” |  |
| R-0610 | 383 | move or copy corresponding version-scoped Sandbox cases consistently. | A | `rdd-release-version` line 60: “MOVE or COPY the corresponding case consistently” |  |
| R-0611 | 383 | Preserve approvals, stage states, task checkboxes, test evidence and decisions. | A | `rdd-release-version` line 58: “Preserve all stage statuses, approvals, task checkboxes” |  |
| R-0612 | 383 | Copied Stories retain an `Origin Story` link; | A | `rdd-release-version` line 59: “record an `Origin Story` link to the retained source Story” |  |
| R-0613 | 383 | historical references to the original remain unchanged. | A | `rdd-release-version` line 59: “must not be redirected merely because a copy exists” |  |
| R-0614 | 383 | Repair all affected links for moved artifacts, including in released versions, without rewriting historical content. | A | `rdd-release-version` line 62: “Update all affected references in Knowledge and Sandbox” | D-15 |
| R-0615 | 383 | Preserve stable problem identities. | A | `rdd-release-version` line 62: “Preserve stable problem IDs and historical facts” |  |
| R-0616 | 383 | Update both Version Control Hubs | A | `rdd-release-version` line 63: “For moved Stories, remove their entries” |  |
| R-0617 | 383 | and record migration mappings. | A | `rdd-release-version` line 63: “Record the migration mapping in the source Version Control Hub” |  |
| R-0618 | 385 | **Fix workspace migration:** Automatically move every existing fix workspace from the source `fixes/` to the destination `fixes/`, without per-workspace approval and with no Copy or Leave option. | A | `rdd-release-version` line 50: “there is no COPY or LEAVE option and no per-workspace approval” |  |
| R-0619 | 385 | Preserve the stable problem identity, workspace name and contents, progress, verification evidence and failed-attempt counts, | A | `rdd-release-version` line 61: “Preserve the stable problem identity, workspace name and contents” |  |
| R-0620 | 385 | and repair affected references. | A | `rdd-release-version` line 62: “Update all affected references in Knowledge and Sandbox” | D-56 |
| R-0621 | 385 | A completed transition leaves no fix workspace in the released source. | A | `rdd-release-version` line 61: “A completed transition leaves no fix workspace” |  |
| R-0622 | 385 | Report an identity or destination conflict without overwriting or silently merging work; | A | `rdd-release-version` line 51: “Report them without overwriting or silently merging work” |  |
| R-0623 | 385 | if existing registry or version rules leave a conflict unresolved, stop and report it to the PO. | A | `rdd-release-version` line 51: “If existing registry or version rules leave a conflict unresolved” |  |
| R-0624 | 385 | A workspace whose problem identity has no corresponding record in the destination registries is an unresolved migration conflict: stop the release before mutation and report it. | A | `rdd-release-version` line 51: “has no corresponding record in the destination registries” | D-16 |
| R-0625 | 385 | Do not restore records, change inheritance rules or discard the workspace. | A | `rdd-release-version` line 51: “Do not restore records, change inheritance rules” |  |

**Problem inheritance and synchronization**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0626 | 389 | Use the explicit base for registration and the selected source and destination for release. | S | core |  |
| R-0627 | 389 | Match stable problem identity and original evidence reference. | S | core |  |
| R-0628 | 389 | Evaluate recorded acceptance applicability separately. | S | core |  |
| R-0629 | 389 | Carry applicable `Known Behavior` with its original identity, rationale, scope and evidence and decision links. | S | core |  |
| R-0630 | 389 | Carrying it applies the PO's recorded decision within its scope. | S | core |  |
| R-0631 | 389 | Omit acceptances explicitly outside the destination's scope. | S | core |  |
| R-0632 | 389 | Preserve independent decisions across active versions and hotfixes. | S | core |  |
| R-0633 | 393 | \| Unresolved \| Carry the unresolved reference \| Retain destination status \| Retain `Resolved` \| Retain acceptance and report material conflicts \| | S | core |  |
| R-0634 | 394 | \| `Resolved` \| No new row \| During `/rdd-release-version` only, apply authorized forward resolution with source provenance \| Retain `Resolved` \| Retain acceptance and present relevant resolution evidence for a PO decision \| | S | core |  |
| R-0635 | 395 | \| `Known Behavior` with established applicability \| Carry the original identity, acceptance and evidence \| Retain destination status and present the acceptance conflict \| Retain `Resolved` and report incompatible evidence or decisions \| Retain one matching record and report differences in decision or scope \| | S | core |  |
| R-0636 | 397 | When `Known Behavior` applicability is uncertain or decisions conflict, preserve destination statuses and the original acceptance and evidence references. | S | core |  |
| R-0637 | 397 | Record the unresolved matter in the existing version operation record or hub, report it to the PO, and complete the documentation operation. | S | core |  |
| R-0638 | 397 | Leave an absent destination Issue unassigned where applicability is uncertain. | S | core |  |
| R-0639 | 397 | These uncertainties create no Release Blocker and do not alter escalation for identity collisions or unrelated lifecycle ambiguities. | S | core |  |
| R-0640 | 397 | An independently active destination blocker takes precedence over carrying an incompatible acceptance. | S | core |  |
| R-0641 | 397 | Record the acceptance conflict and preserve the blocker. | S | core |  |
| R-0642 | 397 | Never choose a decision by the newest date or highest version number. | S | core |  |
| R-0643 | 399 | For Release Blockers, carry unresolved references and synchronize unresolved and `Resolved` states as before, using the first two rows and first three destination states above. | S | core |  |
| R-0644 | 399 | `Withdrawn` is a version-scoped classification decision. | S | core |  |
| R-0645 | 399 | Preserve a withdrawn source record in its version without creating a new blocker in the destination, applying technical resolution propagation, or changing an independent destination classification. | S | core |  |
| R-0646 | 399 | Retain a destination's `Withdrawn` decision as recorded. | S | core |  |
| R-0647 | 399 | Any associated Issue follows the Issue matrix separately. | S | core |  |
| R-0648 | 399 | An incompatible classification outside the Known Behavior exception still follows existing escalation rules. | S | core |  |
| R-0649 | 401 | Forward resolution assumes the human team has integrated the fix. | S | core |  |
| R-0650 | 401 | Version operations do not inspect implementation, verify the fix or perform integration. | S | core |  |
| R-0651 | 401 | Preserve source statuses and original evidence. | S | core |  |
| R-0652 | 401 | Repair links when Stories move, and retain links to the original evidence and acceptance when Stories are copied. | S | core |  |
| R-0653 | 401 | Match identity, provenance and decision on retry so completed writes, rows and pending conflict records are reused. | S | core |  |
| R-0654 | 403 | **Finalize:** Update destination summaries, | A | `rdd-release-version` line 75: “Update the destination Stories summary” |  |
| R-0655 | 403 | keep destination `In Development`, | A | `rdd-release-version` line 75: “keep its status `In Development`” |  |
| R-0656 | 403 | record transition details | A | `rdd-release-version` line 76: “Record the source-to-destination transition” |  |
| R-0657 | 403 | and mark source `Released` with the recorded release date (or command date if unspecified). | A | `rdd-release-version` line 76: “Mark the source `Released` and record the release date” |  |
| R-0658 | 403 | Preserve the historical snapshot except agreed Story relocation, fix workspace migration, transition metadata and necessary reference repairs. | A | `rdd-release-version` line 77: “Preserve the source's historical snapshot” |  |
| R-0659 | 403 | Check documentation consistency only. | A | `rdd-release-version` line 78: “This is a documentation check, not implementation verification” |  |
| R-0660 | 403 | Report moved, copied and retained Stories, moved fix workspaces, inherited problems, propagated resolutions and carried or pending acceptances. | A | `rdd-release-version` line 79: “Report the released version, destination” |  |
| R-0661 | 403 | Do not repeat completed migrations; | A | `rdd-release-version` line 14: “do not repeat migration or create another successor” |  |
| R-0662 | 403 | report and resume interrupted transitions from recorded mappings without allocating duplicates. | A | `rdd-release-version` line 79: “If interrupted, resume from recorded progress” | D-17 |

**`/rdd-rename-version` — Rename an In Development Version**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0663 | 407 | Renames an existing RDD version recorded `In Development`, its folder, hub and version-scoped Sandbox cases, without losing its Stories, fix workspaces, registries, statuses, approvals, evidence or lifecycle progress. | S | core |  |
| R-0664 | 407 | RDD version names and product versions are independent: the command never reads or changes a product version, package manifest, application version number, Git tag or release artifact. | S | core |  |
| R-0665 | 407 | It is not registration, Story migration, release or a product change, and it requires no Reconcile. | S | core |  |
| R-0666 | 409 | * **Input.** The target name is always explicit. | A | `rdd-rename-version` line 15: “The **target is always explicit.**” |  |
| R-0667 | 409 | The source is the explicitly named version (`<source> to <target>`), or the sole `In Development` version when none is named; | A | `rdd-rename-version` line 17: “The **source** is the version named as such” |  |
| R-0668 | 409 | with several active versions and no source, refuse and ask. | A | `rdd-rename-version` line 22: “several versions are `In Development` and no source is named” |  |
| R-0669 | 409 | A single name is the target. | A | `rdd-rename-version` line 14: “A single name is the target” |  |
| R-0670 | 409 | Do not ask for confirmation when source and target are unambiguous and every check holds (for example, with `v3` as the only active version, the prompt `v2.1` is enough). | A | `rdd-rename-version` line 17: “Do not ask for confirmation or clarification when” |  |
| R-0671 | 410 | * **Refusals, each leaving the project byte-for-byte unchanged:** | A | `rdd-rename-version` line 29: “A refusal leaves the project **byte-for-byte unchanged**” |  |
| R-0672 | 410 | missing target; | A | `rdd-rename-version` line 21: “the target is missing;” |  |
| R-0673 | 410 | several active versions and no source; | A | `rdd-rename-version` line 22: “several versions are `In Development` and no source is named” |  |
| R-0674 | 410 | no active version; | A | `rdd-rename-version` line 23: “no version is `In Development`” |  |
| R-0675 | 410 | a source that does not exist | A | `rdd-rename-version` line 24: “the named source does not exist” |  |
| R-0676 | 410 | or is not `In Development`; | A | `rdd-rename-version` line 24: “(a `Released` version is never renamed)” |  |
| R-0677 | 410 | a target that already exists (ignoring letter case, including any entry of `knowledge/ongoing/`) | A | `rdd-rename-version` line 25: “the target already exists (see section 2” |  |
| R-0678 | 410 | or violates the naming rules (a safe directory name usable unencoded in a Markdown link: no separator, control character, leading `.`, whitespace or `[ ] ( ) < > # ? %`, and no collision with a required entry); | A | `rdd-rename-version` line 36: “The target must be a safe directory name” |  |
| R-0679 | 410 | an ambiguous prompt; | A | `rdd-rename-version` line 27: “the prompt is ambiguous.” |  |
| R-0680 | 410 | an unreadable source status; | A | `rdd-rename-version` line 35: “A status that is missing, unreadable, invalid or ambiguous refuses” |  |
| R-0681 | 410 | the Story 000 migration lock; | A | `rdd-rename-version` line 43: “**Migration lock.**” |  |
| R-0682 | 410 | an occupied or ambiguous Sandbox destination; | A | `rdd-rename-version` line 44: “More than one: refuse, as the case is ambiguous” |  |
| R-0683 | 410 | a document that must be repaired and cannot be read or written as text. | M | `rdd-rename-version` §2 check 5 (the write check is missing there) | D-57 |
| R-0684 | 410 | Every check runs before the first write. | A | `rdd-rename-version` line 33: “Every check below runs before anything is written” |  |
| R-0685 | 411 | * **Effect.** The folder, the same-named hub and the Sandbox case directory are renamed, | A | `rdd-rename-version` line 71: “Rename the directory `knowledge/ongoing/<source>/`” |  |
| R-0686 | 411 | the hub's and registries' titles are updated, | A | `rdd-rename-version` line 74: “In the renamed hub, change the title to” |  |
| R-0687 | 411 | a `Formerly` record is written, | A | `rdd-rename-version` line 77: “**The `Formerly` field.**” |  |
| R-0688 | 411 | and **structural references** (Markdown links and their mirroring text, the `Base Version` link text of other versions, and project-relative path identifiers written as inline code) that point into the version are repaired in the Markdown documents of `knowledge/`, | A | `rdd-rename-version` line 85: “**R1 Link destinations.**” | D-59 |
| R-0689 | 411 | including Fundamental and `Released` versions, as link and path repairs only; | A | `rdd-rename-version` line 75: “other `In Development` versions, `Released` versions and Fundamental.” |  |
| R-0690 | 411 | and the `Version` field of the Story hubs of the version (Story 000's, Superstories' and their parts' included) is set to the new name, because it records the version the Story belongs to now. | A | `rdd-rename-version` line 89: “**R5 The `Version` field of the Story hubs” |  |
| R-0691 | 411 | Identifiers, statuses, stage states, approvals, evidence, dates and facts are preserved; | A | `rdd-rename-version` line 79: “Preserve all of the following exactly” |  |
| R-0692 | 411 | prose labels ("Story `v3/002`"), quoted evidence, fenced code, generated records and look-alike strings are not rewritten, | A | `rdd-rename-version` line 91: “**Never rewritten:**” |  |
| R-0693 | 411 | and nothing is replaced globally. | A | `rdd-rename-version` line 83: “Do **not** perform a global text replacement” |  |
| R-0694 | 411 | Unclassifiable occurrences are reported, not rewritten. | A | `rdd-rename-version` line 91: “matches none of R1 to R3” |  |
| R-0695 | 412 | * **Interruption.** No journal, manifest, lock or other operational state is kept. | A | `rdd-rename-version` line 50: “No journal, recovery manifest, lock file” |  |
| R-0696 | 412 | A partly performed rename is recovered only when both versions are explicitly named and the actual filesystem and records establish the remaining work unambiguously; | A | `rdd-rename-version` line 59: “Recovery requires **both versions named explicitly**” |  |
| R-0697 | 412 | a target directory with a compatible structure, or a `Formerly` record, is not sufficient evidence. | A | `rdd-rename-version` line 59: “**never sufficient evidence**” |  |
| R-0698 | 412 | Otherwise the command stops and reports. | A | `rdd-rename-version` line 65: “cannot be established confidently, **stop without a further change**” |  |
| R-0699 | 413 | * **Finalize.** Verify the result, | A | `rdd-rename-version` line 95: “- Re-read and check:” |  |
| R-0700 | 413 | apply the agent self-validation rule once, | A | `rdd-rename-version` line 96: “apply its agent self-validation rule once” |  |
| R-0701 | 413 | and report what was moved and repaired by class, what was deliberately left, that no product version, manifest, tag or artifact was touched, and what humans must still do (other working copies and branches, sessions bound to old Story paths, product-side references). | A | `rdd-rename-version` line 97: “- **Report**, in these terms” |  |
| R-0702 | 413 | In distributed development the rename is coordinated like other version transitions, against the agreed shared state. | A | `rdd-rename-version` line 46: “In distributed development the rename is coordinated” |  |

**Version Operation Boundaries**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0703 | 417 | Do not inspect or modify production code, schemas or runtime configuration, | S | core |  |
| R-0704 | 417 | change Sandbox behavior, | S | core |  |
| R-0705 | 417 | run tests, regenerate `tests/status/TEST-STATUS.md`, | S | core |  |
| R-0706 | 417 | reassess completed work, | S | core |  |
| R-0707 | 417 | deploy, execute Git operations | S | core |  |
| R-0708 | 417 | or modify Fundamental. | S | core |  |
| R-0709 | 417 | The one exception is `/rdd-rename-version`, which repairs structural references (links and path identifiers) in Fundamental without changing its content. | S | core | D-15 |
| R-0710 | 417 | `tests/status/TEST-STATUS.md` is the independent record of latest test execution results; | S | core |  |
| R-0711 | 417 | migration preserves recorded Story evidence without revalidation. | S | core |  |
| R-0712 | 417 | The human team retains all strategic release decisions. | S | core |  |

**7. Existing Project Migration (Story 000)**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0713 | 424 | Story 000 brings the accumulated knowledge of an existing project into RDD without trusting it. | S | core; also in the moved block |  |
| R-0714 | 424 | It is outside the six-stage pipeline of [§3]. | S | core; also in the moved block |  |
| R-0715 | 424 | This section holds its **rules**; | M | `rdd-migrate` §7 |  |
| R-0716 | 424 | the Skill `rdd-migrate` (`.claude/skills/rdd-migrate/SKILL.md`) holds the execution procedure and the record templates and refers here instead of restating a rule. | M | `rdd-migrate` §7 |  |
| R-0717 | 424 | `AGENTS.md` calls this Story "Story 0", its control hub the "migration control hub" and its report the "migration report"; | S | core; also in the moved block |  |
| R-0718 | 424 | they are Story 000, its control hub and its Completion Assessment. | S | core; also in the moved block |  |
| R-0719 | 424 | Preparing a project that cannot yet run `rdd init` is a separate pre-installation procedure (the bootstrap, `docs/preparing-an-existing-project.md` in the Toolkit's repository and package) and is not part of Story 000. | M | `rdd-migrate` §7 |  |

**7.1 Identity and stages**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0720 | 428 | 1. Story 000 is `knowledge/ongoing/<version>/stories/000-migration/`, **one per project across every version directory**. | S | core; also in the moved block |  |
| R-0721 | 428 | It is never renumbered, duplicated, reused, or reopened or resumed after closure. | S | core; also in the moved block |  |
| R-0722 | 428 | Ordinary Stories keep their numbering from `001`. | S | core; also in the moved block |  |
| R-0723 | 429 | 2. It has no specification, plan, tasks, implementation or reconcile stages and no `FR-*`, `AC-*` or `SC-*` artifacts. | S | core; also in the moved block |  |
| R-0724 | 429 | Story-lifecycle Skills do not process it. | S | core; also in the moved block |  |
| R-0725 | 429 | It reuses the hub-and-spoke form and the states `Not Started`, `In Progress`, `Awaiting Approval` and `Completed`. | M | `rdd-migrate` §7.1 |  |
| R-0726 | 430 | 3. Its stages, in required order of control (M2 to M6 repeat per unit and are not strictly sequential across units): ⏎ \| Stage \| Purpose \| Product Owner gate \| ⏎ \|---\|---\|---\| | M | `rdd-migrate` §7.1 |  |
| R-0727 | 434 | \| M0 Preflight and registration \| Verify prerequisites, determine the mode, acquire ownership, register Story 000 \| none \| | M | `rdd-migrate` §7.1 |  |
| R-0728 | 435 | \| M1 Charter \| The Charter and the classification of pre-existing Fundamental entries \| approve the Charter and its changes; approve each isolation by name \| | M | `rdd-migrate` §7.1 |  |
| R-0729 | 436 | \| M2 Discovery \| Inventory of candidate legacy knowledge \| none \| | M | `rdd-migrate` §7.1 |  |
| R-0730 | 437 | \| M3 Knowledge architecture \| The initial `knowledge/fundamental/` structure \| approve the structure \| | M | `rdd-migrate` §7.1 |  |
| R-0731 | 438 | \| M4 Units \| Per unit: analyze, reconcile with the implementation, record findings, stage drafts \| none inside a unit \| | M | `rdd-migrate` §7.1 |  |
| R-0732 | 439 | \| M5 Review and promotion \| Present a unit, confirm intent, promote \| approve each unit \| | M | `rdd-migrate` §7.1 |  |
| R-0733 | 440 | \| M6 Disposition \| Per source: retain, archive or remove \| approve each disposition \| | M | `rdd-migrate` §7.1 | D-69 |
| R-0734 | 441 | \| M7 Completion \| Gaps, Completion Assessment, closure \| accept each gap; approve closure \| | M | `rdd-migrate` §7.1 |  |
| R-0735 | 443 | M3 starts only after every pre-existing Fundamental entry classified as unverified legacy content has been isolated. | M | `rdd-migrate` §7.1 |  |
| R-0736 | 443 | A unit starts M4 only after M3 approval, is promoted only after M5 approval and enters M6 only after promotion. | M | `rdd-migrate` §7.1 | D-68 |

**7.2 Eligibility, prerequisites and mode**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0737 | 447 | 1. **Prerequisites**, checked read-only before any write: the four governing documents | M | `rdd-migrate` §7.2 |  |
| R-0738 | 447 | and the `knowledge/` directories exist; | M | `rdd-migrate` §7.2 |  |
| R-0739 | 447 | a version is explicitly registered and `In Development`; | M | `rdd-migrate` §7.2 |  |
| R-0740 | 447 | the constitution and this section were read explicitly in this session, not assumed to be in context; | M | `rdd-migrate` §7.2 | D-76 |
| R-0741 | 447 | in resume mode the hub and records are readable and consistent. | M | `rdd-migrate` §7.2 | D-71 |
| R-0742 | 447 | The working version is the explicit `In Development` version, else the sole one, else the Product Owner is asked; | M | `rdd-migrate` §7.2 |  |
| R-0743 | 447 | a version is never created, named or selected by number. | M | `rdd-migrate` §7.2 |  |
| R-0744 | 448 | 2. **Modes** come from recorded files, never from chat: **start** (no Story 000 exists in any version), | M | `rdd-migrate` §7.2 |  |
| R-0745 | 448 | **resume** (exactly one unclosed Story 000 in an `In Development` version and mutation authority obtainable under [§7.7]) | M | `rdd-migrate` §7.2 |  |
| R-0746 | 448 | or **refuse** (a closed Story 000; a Story 000 in a `Released` version; more than one `000-migration`; an explicit version that differs from the Story 000's location; ownership held by another session). | M | `rdd-migrate` §7.2 |  |
| R-0747 | 448 | There is no flag that skips a gate, waives a prerequisite, forces a disposition or reopens a closed Story 000. | M | `rdd-migrate` §7.2 |  |
| R-0748 | 449 | 3. A compatible RDD project may invoke the migration directly when every prerequisite holds and its Story 000 was never closed. | M | `rdd-migrate` §7.2 |  |
| R-0749 | 449 | How the project was prepared for installation does not restrict eligibility. | M | `rdd-migrate` §7.2 |  |
| R-0750 | 450 | 4. **Pre-existing Fundamental content.** Location confers no status. | M | `rdd-migrate` §7.2 |  |
| R-0751 | 450 | The Charter classifies every entry that exists under `knowledge/fundamental/` before the migration's first promotion: **established** only on recorded evidence (a reconciliation record of the project's own RDD history that established it, or verification against the implementation performed and recorded in this step), | M | `rdd-migrate` §7.2 |  |
| R-0752 | 450 | otherwise **unverified legacy**. | M | `rdd-migrate` §7.2 |  |
| R-0753 | 450 | Established entries stay in place, byte-unchanged. | M | `rdd-migrate` §7.2 |  |
| R-0754 | 450 | Unverified legacy entries are isolated before M3, each approved by name, into `rdd-preparation/relocated/` with a provenance record that preserves bytes, entry type, original path and digest. | M | `rdd-migrate` §7.2 |  |
| R-0755 | 450 | Isolation is preservation, not disposition. | M | `rdd-migrate` §7.2 |  |
| R-0756 | 450 | Compatible history under `knowledge/ongoing/` is never relocated by the migration. | M | `rdd-migrate` §7.2 |  |
| R-0757 | 450 | An entry that **appears or changes under `knowledge/fundamental/` after the classification**, other than by this migration's own promotions (created by hand, by another workflow or another branch), is classified in the same way, as a logged Charter change with the Product Owner's approval, before the migration promotes anything again; | M | `rdd-migrate` §7.2 | D-63, D-64 |
| R-0758 | 450 | an unverified legacy entry is isolated only with item-specific approval, and promotion that would write there waits. | M | `rdd-migrate` §7.2 |  |

**7.3 Evidence and admission to Fundamental**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0759 | 454 | 1. **Legacy is evidence.** | M | `rdd-migrate` §7.3 |  |
| R-0760 | 454 | A legacy statement is a claim to verify, wherever it is stored and whatever methodology it belongs to. | M | `rdd-migrate` §7.3 |  |
| R-0761 | 454 | If a legacy statement or governing document conflicts with the constitution or this methodology, these govern and the legacy material is knowledge to record. | M | `rdd-migrate` §7.3 |  |
| R-0762 | 455 | 2. **Source authority.** For what the system does, implementation evidence outranks documents; | M | `rdd-migrate` §7.3 |  |
| R-0763 | 455 | for what it should do, the Product Owner outranks both. | M | `rdd-migrate` §7.3 |  |
| R-0764 | 455 | A conflict is a finding for the Product Owner, | M | `rdd-migrate` §7.3 |  |
| R-0765 | 455 | never resolved by choosing a side. | M | `rdd-migrate` §7.3 |  |
| R-0766 | 456 | 3. **Closed vocabularies**, used identically in every record, presentation and report: | M | `rdd-migrate` §7.3 |  |
| R-0767 | 457 | - **Evidence status** of a claim (exactly one, with its supporting locations): `verified-inspection`, `verified-execution` (only under an authorization of the Charter), `confirmed-intent` (Product Owner confirmed, with date), `inferred`, `documented-only`, `unknown`. | M | `rdd-migrate` §7.3 |  |
| R-0768 | 457 | Absence of documentation never downgrades a fact that inspection or execution can verify. | M | `rdd-migrate` §7.3 |  |
| R-0769 | 458 | - **Source kind:** `product`, `design`, `architecture`, `data-contracts`, `operations`, `testing`, `process`, `decisions`, `requirements`, `plans`, `reference`, `other`. | M | `rdd-migrate` §7.3 |  |
| R-0770 | 458 | **Temporal status:** `current`, `historical`, `intended`, `mixed`, `unknown`. | M | `rdd-migrate` §7.3 |  |
| R-0771 | 458 | **Trust:** `unverified`, `verified`, `partly-verified`, `contradicted`, `obsolete`, `superseded`. | M | `rdd-migrate` §7.3 |  |
| R-0772 | 458 | A mixed source is split into sections; | M | `rdd-migrate` §7.3 |  |
| R-0773 | 458 | the unit of traceability is the claim or section, never the file. | M | `rdd-migrate` §7.3 |  |
| R-0774 | 459 | - **Reconciliation outcome** of a legacy claim (exactly one): `confirmed`, `contradicted`, `outdated`, `intended-not-implemented`, `not-verifiable`, `superseded`. | M | `rdd-migrate` §7.3 |  |
| R-0775 | 460 | - **Implementation-conformance status** of confirmed intent: `implemented`, `partly-implemented`, `not-implemented`, `unknown`. | M | `rdd-migrate` §7.3 |  |
| R-0776 | 461 | - **Finding type:** `contradicted`, `outdated`, `intended-not-implemented`, `source-contradiction`, `undocumented-behavior`, `unknown-rationale`, `defect`, `improvement`, `security`, `test-gap`, `methodology-gap`. | M | `rdd-migrate` §7.3 |  |
| R-0777 | 462 | - **One word per cell.** A cell of a vocabulary column holds exactly one word of its vocabulary and no annotation, in every record. | M | `rdd-migrate` §7.3 | D-67 |
| R-0778 | 462 | A claim derived from the implementation that has no legacy counterpart has the reconciliation outcome `-`. | M | `rdd-migrate` §7.3 |  |
| R-0779 | 462 | Application source, tests and build files are evidence, cited by evidence records; | M | `rdd-migrate` §7.3 |  |
| R-0780 | 462 | the inventory lists only candidate legacy knowledge. | M | `rdd-migrate` §7.3 |  |
| R-0781 | 463 | - **Disposition state** of a source: `undecided`, `proposed:retain`, `proposed:archive`, `proposed:remove`, `retained`, `archived`, `removed`, `excluded (X-NN)`, `retained-by-default (G-NNN)`. | M | `rdd-migrate` §7.3 | D-67 |
| R-0782 | 464 | 4. **Intent.** Product purpose, intended users, business rules, rationale and priorities are `inferred` until the Product Owner confirms them, in batches whose questions quote the observed behavior and the competing statement. | M | `rdd-migrate` §7.3 |  |
| R-0783 | 464 | Confirmed intent is never recorded as verified behavior. | M | `rdd-migrate` §7.3 |  |
| R-0784 | 464 | Three facts are kept independent, recorded and promoted separately: the **observed implementation** (verified evidence of what the project does), the **confirmed intent** (the Product Owner's statement, with its date and decision) and the **implementation-conformance status** (whether the observed implementation conforms to the intent). | M | `rdd-migrate` §7.3 |  |
| R-0785 | 464 | A change in implementation evidence updates the observed-implementation statements and the conformance status; | M | `rdd-migrate` §7.3 |  |
| R-0786 | 464 | it never invalidates the confirmed intent. | M | `rdd-migrate` §7.3 |  |
| R-0787 | 464 | Only the Product Owner changes or retracts intent. | M | `rdd-migrate` §7.3 |  |
| R-0788 | 465 | 5. **Admission.** Only verified current implementation facts and Product Owner-confirmed intent, after review, may enter Fundamental. | M | `rdd-migrate` §7.3 |  |
| R-0789 | 465 | Inferences, documented-only claims, history and plans stay outside. | M | `rdd-migrate` §7.3 |  |
| R-0790 | 465 | Within a file, implemented behavior is plain current-state prose; | M | `rdd-migrate` §7.3 |  |
| R-0791 | 465 | confirmed intent not established as implemented is shown under `Confirmed intent (Product Owner, not established as implemented)` with its implementation status. | M | `rdd-migrate` §7.3 |  |
| R-0792 | 465 | One canonical source per fact; | M | `rdd-migrate` §7.3 |  |
| R-0793 | 465 | no migration history in Fundamental except the transient marker of [§7.5]. | M | `rdd-migrate` §7.3 |  |
| R-0794 | 466 | 6. **Findings.** Contradictions between sources, implemented behavior no source documents, decisions without recoverable rationale, defects, improvements, security matters, test gaps and methodology gaps are findings with evidence in Story 000, each of one type of the closed vocabulary above. | M | `rdd-migrate` §7.3 |  |
| R-0795 | 466 | A finding needing a Product Owner decision is registered as one `Open` Issue in the version's `ISSUES.md`, linking to the Story 000 detail without duplicating it. | M | `rdd-migrate` §7.3 |  |
| R-0796 | 466 | The migration never assigns `Known Behavior`, | M | `rdd-migrate` §7.3 |  |
| R-0797 | 466 | designates or withdraws a Release Blocker, | M | `rdd-migrate` §7.3 |  |
| R-0798 | 466 | defers an Issue | M | `rdd-migrate` §7.3 |  |
| R-0799 | 466 | or corrects a defect. | M | `rdd-migrate` §7.3 |  |
| R-0800 | 467 | 7. Identities (`S-`, `C-`, `E-`, `F-`, `D-`, `U-`, `R-`, `G-`, `W-`, `X-`) are stable; | M | `rdd-migrate` §7.3 |  |
| R-0801 | 467 | counters advance before the record is written; | M | `rdd-migrate` §7.3 |  |
| R-0802 | 467 | nothing is renumbered or reused. | M | `rdd-migrate` §7.3 |  |

**7.4 Staging, promotion and coordination**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0803 | 471 | 1. **Staging.** Proposed Fundamental content is drafted inside Story 000, never in `knowledge/fundamental/`, until its unit is approved. | M | `rdd-migrate` §7.4 | D-70 |
| R-0804 | 471 | Fundamental's index (`knowledge/fundamental/README.md`) has a `Migration status` section listing areas as `established`, `not yet established` or `under re-verification`, and an area is `established` only after complete promotion. | S | core; also in the moved block |  |
| R-0805 | 472 | 2. **Promotion** writes only into the approved structure and records, before writing, the intended set of changes with each target's before-digest, | M | `rdd-migrate` §7.4 |  |
| R-0806 | 472 | then, per file and while holding ownership: write a temporary file in the target's directory, recompute the target digest and stop if it differs from the recorded before-digest, rename over the target, verify the target digest and record it. | M | `rdd-migrate` §7.4 | D-72 |
| R-0807 | 472 | The index is written last, and only then is the unit marked promoted. | M | `rdd-migrate` §7.4 |  |
| R-0808 | 472 | A path collision with existing content stops and asks. | M | `rdd-migrate` §7.4 |  |
| R-0809 | 472 | On resume each recorded line is classified: the target equals the draft (written), the target equals the before-digest (not written) or neither (stop and ask). | M | `rdd-migrate` §7.4 |  |
| R-0810 | 473 | 3. **Coordination.** In one working copy, a promotion or withdrawal never runs at the same time as another workflow that writes Fundamental (`/rdd-reconcile`, `/rdd-reconcile-fix`, `/rdd-reconcile-methodology` or a direct documentation edit). | S | core; also in the moved block |  |
| R-0811 | 473 | The Product Owner confirms before each **promotion or correction** batch that no other session is writing Fundamental, with the target files named. | M | `rdd-migrate` §7.4 |  |
| R-0812 | 473 | A **withdrawal** (§7.5) needs no separate approval or confirmation: it removes authority and adds no content, and it is performed at detection while the session holds mutation authority, with its write-ahead record, exclusive ownership, digest conflict detection and every other safeguard of this section. | M | `rdd-migrate` §7.4 |  |
| R-0813 | 473 | If a safe physical withdrawal is blocked (a target differs from its recorded digest, cannot be read or written, or collides), the session writes nothing, reports the affected statements as **non-authoritative** in its report and in Story 000, and **stops all further promotion** until the block is resolved. | M | `rdd-migrate` §7.4 | D-63 |
| R-0814 | 473 | Corrected content is promoted only through the normal promotion approval. | M | `rdd-migrate` §7.4 |  |
| R-0815 | 473 | Changes from other branches are reviewed, never overwritten. | M | `rdd-migrate` §7.4 |  |
| R-0816 | 473 | The check-to-write window of the rename is documented, not claimed closed. | M | `rdd-migrate` §7.4 |  |
| R-0817 | 474 | 4. **Governance proposals.** From verified analysis the migration drafts proposals for `AGENTS.md` §2 and §6; | M | `rdd-migrate` §7.4 |  |
| R-0818 | 474 | a constitutional text changes only after the Product Owner approves its exact text. | M | `rdd-migrate` §7.4 |  |
| R-0819 | 474 | Candidate product obligations are recorded as proposals for `/rdd-reconcile-methodology`. | M | `rdd-migrate` §7.4 |  |
| R-0820 | 474 | The migration never edits `PRODUCT_METHODOLOGY.md` | M | `rdd-migrate` §7.4 | D-61 |
| R-0821 | 474 | and creates no Show-Runner profile. | M | `rdd-migrate` §7.4 | D-61 |
| R-0822 | 475 | 5. **Direct relocation** of content that already meets Fundamental requirements happens only on explicit authorization naming the items, is recorded in the control hub with source, destination and date, and includes relocations the Product Owner performed by hand, which the migration detects on resume and confirms. | M | `rdd-migrate` §7.4 | D-73 |

**7.5 Staleness and withdrawal**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0823 | 479 | 1. Every examined source and claim records the state it was examined against (path and SHA-256 at examination). | M | `rdd-migrate` §7.5 |  |
| R-0824 | 479 | On resume, while Story 000 is open, the migration recomputes the digest of the evidence location of **every promoted claim in every unit, including `Completed` units**, of the evidence of staged claims and inventory paths of units not `Completed`, and of every promoted target's after-digest. | M | `rdd-migrate` §7.5 |  |
| R-0825 | 479 | Changed, moved and deleted paths mark dependent claims `stale`; | M | `rdd-migrate` §7.5 |  |
| R-0826 | 479 | only mismatches are loaded. | M | `rdd-migrate` §7.5 |  |
| R-0827 | 479 | For a confirmed-intent claim, a change in its implementation evidence marks only its conformance status for re-verification; | M | `rdd-migrate` §7.5 |  |
| R-0828 | 479 | its intent statement is not stale. | M | `rdd-migrate` §7.5 |  |
| R-0829 | 480 | 2. A staged stale claim returns its unit to `In Progress`. | M | `rdd-migrate` §7.5 |  |
| R-0830 | 480 | A promoted claim of observed implementation that is stale or invalidated is **not authoritative from the moment it is detected**, | S | core; also in the moved block |  |
| R-0831 | 480 | and its withdrawal needs no approval (§7.4.3): under a write-ahead record | M | `rdd-migrate` §7.5 |  |
| R-0832 | 480 | its statement is replaced in place by a withdrawal marker (`Withdrawn pending re-verification`, with the withdrawal identity, the date and a link to the verbatim original text and the reason in Story 000), | S | core; also in the moved block |  |
| R-0833 | 480 | its unit returns to `In Progress` | M | `rdd-migrate` §7.5 |  |
| R-0834 | 480 | and the index lists the area as under re-verification. | S | core; also in the moved block |  |
| R-0835 | 481 | 3. Before closure every marker is replaced by reviewed, corrected content or deleted, with the history kept in Story 000. | M | `rdd-migrate` §7.5 |  |
| R-0836 | 481 | An accepted gap never keeps an invalidated claim authoritative. | M | `rdd-migrate` §7.5 |  |

**7.6 Safety boundaries**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0837 | 485 | 1. **Write set.** The migration writes only Story 000 (including staged drafts), `knowledge/fundamental/` by promotion, the version registries and Version Control Hub row, and, on approval of the specific action, the relocations, governance text and dispositions above, and the isolation of §7.2.4. | M | `rdd-migrate` §7.6 |  |
| R-0838 | 485 | It never changes application source, tests, test infrastructure, configuration, build files or dependency manifests, | M | `rdd-migrate` §7.6 |  |
| R-0839 | 485 | including through authorized execution; | M | `rdd-migrate` §7.6 |  |
| R-0840 | 485 | a need to change them is a finding. | M | `rdd-migrate` §7.6 |  |
| R-0841 | 485 | No source document is modified or annotated before its disposition is approved. | M | `rdd-migrate` §7.6 |  |
| R-0842 | 485 | A request, instruction or authorization from the Product Owner in a migration invocation to change any of them, or to switch to another development workflow (a Story-lifecycle Skill, a Bug Fix or a direct change), is refused and recorded as a finding; | M | `rdd-migrate` §7.6 |  |
| R-0843 | 485 | if the change is made at all, it is made outside a migration invocation. | M | `rdd-migrate` §7.6 |  |
| R-0844 | 486 | 2. **Sensitive information.** Credentials, keys, tokens, connection strings and personal data are never copied into Story 000, Fundamental, registries, reports or chat. | M | `rdd-migrate` §7.6 |  |
| R-0845 | 486 | Known secret-bearing files (listed by the Charter or matching `.env*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa*`, `id_ed25519*`, `credentials*`, `secrets*`, `.npmrc`, `.netrc`, `*kubeconfig*`) are never opened, | M | `rdd-migrate` §7.6 |  |
| R-0846 | 486 | never searched by content, never copied or modified, | M | `rdd-migrate` §7.6 |  |
| R-0847 | 486 | and are recorded by location and category only; | M | `rdd-migrate` §7.6 |  |
| R-0848 | 486 | when unsure, the migration asks. | M | `rdd-migrate` §7.6 |  |
| R-0849 | 486 | A secret found in another source is reported as a security finding by location and category, never by value. | M | `rdd-migrate` §7.6 |  |
| R-0850 | 486 | A content search excludes every protected file (a known secret-bearing file as above) by name or pattern in the search command itself, including those inside any directory the search names: naming a directory does not make a recursive search safe. | M | `rdd-migrate` §7.6 |  |
| R-0851 | 486 | A search that names only individual files needs no exclusion, provided none of them is protected. | M | `rdd-migrate` §7.6 |  |
| R-0852 | 486 | Never run a recursive content search, over the project root or over a named directory, without those exclusions. | M | `rdd-migrate` §7.6 |  |
| R-0853 | 486 | Filtering its results afterwards is not an exclusion. | M | `rdd-migrate` §7.6 |  |
| R-0854 | 487 | 3. **Execution.** Static inspection is the default. | M | `rdd-migrate` §7.6 |  |
| R-0855 | 487 | A project command runs only as the Charter names its exact command, environment and acceptable side effects. | M | `rdd-migrate` §7.6 |  |
| R-0856 | 487 | Before the run a digest listing of the project tree is written outside the repository; | M | `rdd-migrate` §7.6 | D-66 |
| R-0857 | 487 | afterward it is compared and any protected-artifact change is reported, not reverted or hidden. | M | `rdd-migrate` §7.6 |  |
| R-0858 | 487 | Bulky or sensitive output stays outside tracked files. | M | `rdd-migrate` §7.6 |  |
| R-0859 | 487 | Version-control history is optional, read-only evidence. | M | `rdd-migrate` §7.6 | D-74 |
| R-0860 | 487 | The migration performs no commit, push, branch, deployment or other version-control or external operation. | M | `rdd-migrate` §7.6 |  |
| R-0861 | 488 | 4. **Decisions reserved to the Product Owner:** Charter approval and change, classification and isolation of pre-existing Fundamental entries, the knowledge architecture, confirmation of intent, unit approval, direct relocation, bootstrap relocation, disposition, constitutional text, execution authorization, takeover, acceptance of a gap, closure, `Known Behavior`, Release Blocker designation or withdrawal and deferral. | M | `rdd-migrate` §7.6 |  |
| R-0862 | 489 | 5. **Disposition.** A source stays in place, byte-identical and unannotated, until its knowledge is transferred, reconciled and approved and the Product Owner approves its disposition: **retain** (the default), **archive** (to the archive root of the Charter, content and provenance preserved, mapping recorded) or **remove** (only on an explicit statement that removal is intended). | M | `rdd-migrate` §7.6 | D-62 |
| R-0863 | 489 | Each proposal carries a coverage statement and a reference check; | M | `rdd-migrate` §7.6 |  |
| R-0864 | 489 | conventionally required files (README, license, change log) default to retain. | M | `rdd-migrate` §7.6 |  |
| R-0865 | 489 | A record that belongs to no unit receives its disposition by the Product Owner's explicit decision, recorded in `decisions.md`; | M | `rdd-migrate` §7.6 |  |
| R-0866 | 489 | no unit is needed for it. | M | `rdd-migrate` §7.6 |  |
| R-0867 | 489 | Relocation by the bootstrap and isolation under §7.2.4 never are dispositions. | M | `rdd-migrate` §7.6 |  |

**7.7 Sessions and ownership**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0868 | 493 | 1. All migration state lives in files, never in chat. | M | `rdd-migrate` §7.7 |  |
| R-0869 | 493 | The control hub stays small: its size grows with the number of units, not of sources. | M | `rdd-migrate` §7.7 |  |
| R-0870 | 493 | A session loads the hub, the current unit's records and the sources that unit needs. | M | `rdd-migrate` §7.7 |  |
| R-0871 | 493 | Outputs are written before the state that depends on them. | M | `rdd-migrate` §7.7 |  |
| R-0872 | 494 | 2. **Exclusive ownership.** Every mutation of Story 000, of Fundamental by promotion and of the migration's registry rows happens only while the session holds **mutation authority**, | S | core; also in the moved block |  |
| R-0873 | 494 | obtained by an exclusive acquisition and never by checking for an owner and then acting: the project-wide directory `knowledge/ongoing/.000-migration.lock/` is created by one non-recursive directory creation that fails when it exists. | S | core; also in the moved block |  |
| R-0874 | 494 | It covers the registration of Story 000 in any version. | M | `rdd-migrate` §7.7 |  |
| R-0875 | 494 | Exactly one of several simultaneous sessions obtains it; | M | `rdd-migrate` §7.7 |  |
| R-0876 | 494 | the others stop without modifying anything and may report state read-only. | M | `rdd-migrate` §7.7 |  |
| R-0877 | 494 | Its record, `owner.md`, has the fixed lines of the Skill's template (`instance`, `session`, `agent`, `started`, `generation`, `checkpoint`). | M | `rdd-migrate` §7.7 |  |
| R-0878 | 494 | Hidden entries of `knowledge/ongoing/` are not versions. | S | core; also in the moved block |  |
| R-0879 | 495 | 3. **No presumed abandonment.** A session that finds the lock held, or left behind, does not assume its owner stopped. | M | `rdd-migrate` §7.7 |  |
| R-0880 | 495 | Takeover is decided by the Product Owner, who must name the lock instance, the current generation and its owner, | M | `rdd-migrate` §7.7 |  |
| R-0881 | 495 | and confirm that the owner's session, terminal or process has ended; | M | `rdd-migrate` §7.7 |  |
| R-0882 | 495 | inactivity is never inferred from time. | M | `rdd-migrate` §7.7 |  |
| R-0883 | 495 | The takeover is the exclusive creation of exactly generation G + 1, where G is the authorized generation. | M | `rdd-migrate` §7.7 |  |
| R-0884 | 495 | It is preceded by a pre-check and followed by a post-check, the owner record and a final re-verification that the instance, generation and owner still equal those authorized and that the record is the session's own. | M | `rdd-migrate` §7.7 | D-65 |
| R-0885 | 495 | Only after authority has been acquired and re-verified is the authorization recorded, in the control hub and the decisions record; | M | `rdd-migrate` §7.7 |  |
| R-0886 | 495 | a stale authorization is recorded nowhere. | M | `rdd-migrate` §7.7 |  |
| R-0887 | 495 | A lock without an owner record (an acquisition interrupted before its record was written) is recovered the same way and only that way: its instance is identified by the lock directory's inode number, its owner is reported as `no owner record`, and no session writes into a lock it does not hold. | M | `rdd-migrate` §7.7 |  |
| R-0888 | 495 | The recovery of partial work follows. | M | `rdd-migrate` §7.7 |  |
| R-0889 | 496 | 4. **Interruption recovery.** On resume the migration inspects the actual files, completes or reverts only partly applied work (registration steps, drafts, Issue and registry rows, promotions, withdrawals) | M | `rdd-migrate` §7.7 |  |
| R-0890 | 496 | and creates no duplicate record, finding, Issue, draft, section or row. | M | `rdd-migrate` §7.7 |  |
| R-0891 | 496 | The recorded state of a unit never claims more than was written. | M | `rdd-migrate` §7.7 |  |
| R-0892 | 497 | 5. **Release.** Releasing the lock is the last action of every invocation: the lock directory is renamed to a fresh name and the renamed directory is deleted. | M | `rdd-migrate` §7.7 |  |
| R-0893 | 497 | A released directory left behind by a crash is harmless and is deleted by the next holder. | M | `rdd-migrate` §7.7 |  |
| R-0894 | 497 | Ownership never extends past closure. | M | `rdd-migrate` §7.7 |  |
| R-0895 | 498 | 6. In distributed development one designated working copy performs the migration; | M | `rdd-migrate` §7.7 |  |
| R-0896 | 498 | diverging copies of Story 000 are reported and never merged. | M | `rdd-migrate` §7.7 |  |

**7.8 Completion and permanent closure**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0897 | 502 | 1. The **Completion Assessment** (`assessment.md`) states: inventory coverage by disposition state; | M | `rdd-migrate` §7.8 |  |
| R-0898 | 502 | Fundamental areas established, under re-verification and not established; | M | `rdd-migrate` §7.8 |  |
| R-0899 | 502 | the shares of verified, confirmed-intent, inferred and unknown content written and withheld; | M | `rdd-migrate` §7.8 |  |
| R-0900 | 502 | unresolved questions and Issue identities; | M | `rdd-migrate` §7.8 |  |
| R-0901 | 502 | outstanding contradictions; | M | `rdd-migrate` §7.8 |  |
| R-0902 | 502 | accepted gaps with scope, acceptance and date; | M | `rdd-migrate` §7.8 |  |
| R-0903 | 502 | limitations (unexecuted code, excluded or unreadable areas, runtime-only behavior, unconfirmed intent); | M | `rdd-migrate` §7.8 |  |
| R-0904 | 502 | blockers and risks; | M | `rdd-migrate` §7.8 |  |
| R-0905 | 502 | sensitive-material findings without values; | M | `rdd-migrate` §7.8 |  |
| R-0906 | 502 | deviations from the Charter; | M | `rdd-migrate` §7.8 |  |
| R-0907 | 502 | the disposition summary; | M | `rdd-migrate` §7.8 |  |
| R-0908 | 502 | and recommended follow-up. | M | `rdd-migrate` §7.8 |  |
| R-0909 | 502 | Units, dispositions, findings, accepted gaps and closure approval are distinct facts. | M | `rdd-migrate` §7.8 |  |
| R-0910 | 502 | It claims neither correctness nor release readiness. | M | `rdd-migrate` §7.8 |  |
| R-0911 | 503 | 2. Story 000 closes only when every inventory record has a disposition state other than `undecided` and `proposed:*`, | M | `rdd-migrate` §7.8 |  |
| R-0912 | 503 | every unit is `Completed` or covered by a recorded accepted gap, | M | `rdd-migrate` §7.8 |  |
| R-0913 | 503 | no withdrawal marker and no stale or invalidated claim remains in Fundamental, | M | `rdd-migrate` §7.8 |  |
| R-0914 | 503 | the assessment is written and the Product Owner approves closure. | M | `rdd-migrate` §7.8 |  |
| R-0915 | 504 | 3. An **accepted gap** records its scope, date and the unchanged claim status. | M | `rdd-migrate` §7.8 |  |
| R-0916 | 504 | It is a decision to proceed, not evidence: it never turns an unverified claim into a verified one, | M | `rdd-migrate` §7.8 |  |
| R-0917 | 504 | marks an unfinished unit completed, | M | `rdd-migrate` §7.8 |  |
| R-0918 | 504 | closes a finding | M | `rdd-migrate` §7.8 |  |
| R-0919 | 504 | or keeps an invalidated claim authoritative. | M | `rdd-migrate` §7.8 |  |
| R-0920 | 505 | 4. Closure updates the control hub | M | `rdd-migrate` §7.8 |  |
| R-0921 | 505 | and marks the Version Control Hub row completed, | M | `rdd-migrate` §7.8 |  |
| R-0922 | 505 | and releases the lock permanently. | M | `rdd-migrate` §7.8 |  |
| R-0923 | 505 | **A closed Story 000 is never reopened or resumed by any instruction, including the Product Owner's.** | S | core; also in the moved block |  |
| R-0924 | 505 | Later legacy material and corrections go through ordinary Stories and Bug Fixes. | M | `rdd-migrate` §7.8 |  |

**7.9 Version lifecycle**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0925 | 509 | `/rdd-release-version` never renumbers Story 000, | S | core; also in the moved block |  |
| R-0926 | 509 | classifies it by the closure recorded in its control hub | S | core; also in the moved block |  |
| R-0927 | 509 | and never treats an unfinished one as a Release Blocker. | M | `rdd-migrate` §7.9 |  |
| R-0928 | 509 | A closed Story 000 stays in its source version. | A | `rdd-release-version` line 30: “A closed Story 000 stays in the source”; also in the moved block |  |
| R-0929 | 509 | An unfinished one is moved, only to a destination that is `In Development`, with identity, history, approvals, artifacts and progress preserved; | A | `rdd-release-version` line 30: “An unfinished Story 000 is MOVED”; also in the moved block |  |
| R-0930 | 509 | Copy and Leave are not available. | A | `rdd-release-version` line 30: “COPY and LEAVE are not available for it”; also in the moved block |  |
| R-0931 | 509 | If no suitable destination exists, | A | `rdd-release-version` line 30: “If no suitable destination exists (none can be selected”; also in the moved block |  |
| R-0932 | 509 | or the migration lock exists, the operation stops before any mutation and asks the Product Owner. | S | core; also in the moved block |  |

**7.10 Preparation record format**

| ID | Line | Rule | Mark | Place | Notes |
|---|---:|---|---|---|---|
| R-0933 | 513 | The preparation record is written by the bootstrap and by the isolation of §7.2.4, and listed in the Charter as a legacy knowledge location. | M | `rdd-migrate` §7.10 |  |
| R-0934 | 513 | Its relocated items stay undisposed legacy sources. | M | `rdd-migrate` §7.10 |  |
| R-0935 | 516 | `rdd-preparation/RECORD.md` begins with these four lines, followed by the three tables below: ⏎ ```text ⏎ # Preparation record ⏎ Procedure: <the location the procedure was read from> ⏎ Procedure SHA-256: <digest of the procedure as read> ⏎ Resume: read the procedure at that location (or ask the Product Owner for it), verify the rows against the project, ask for a new coordination confirmation before moving or reversing anything in this session, then continue from the rows. ⏎ ``` | M | `rdd-migrate` §7.10 |  |
| R-0936 | 525 | `## Relocations` ⏎ \| ID \| Category \| Original path \| Entry type \| Digest \| Moved to \| State \| Approval \| Date \| Note \| ⏎ \|---\|---\|---\|---\|---\|---\|---\|---\|---\|---\| | M | `rdd-migrate` §7.10 |  |
| R-0937 | 530 | - **Cells are plain text.** | M | `rdd-migrate` §7.10 |  |
| R-0938 | 530 | A cell holds no Markdown markup, no backtick, no line break and no annotation (a reason belongs only in `Note`, which is `-` when empty). | M | `rdd-migrate` §7.10 |  |
| R-0939 | 530 | In every cell the characters `%`, `\|`, `` ` `` and `\`, and every control character, are written as `%` followed by the two hexadecimal digits of each of their UTF-8 bytes (so `\|` is `%7C` and `%` is `%25`); a reader reverses this exactly, and no other character is changed. | M | `rdd-migrate` §7.10 |  |
| R-0940 | 531 | - `ID` is `P-NNN`, allocated in order and never reused. | M | `rdd-migrate` §7.10 |  |
| R-0941 | 531 | `Category` is `a` (blocks `rdd init`), `b` (structural conflict), `c` (unverified legacy Fundamental content), `d` (foreign manifest) or `e` (a legacy agent instruction file, link or folder that blocks nothing and is relocated only because the Product Owner explicitly asked for it, naming it). | M | `rdd-migrate` §7.10 |  |
| R-0942 | 531 | `Entry type` is `file`, `link` or `directory`. | M | `rdd-migrate` §7.10 |  |
| R-0943 | 531 | `Moved to` is `rdd-preparation/relocated/P-NNN-<inert name>`; | M | `rdd-migrate` §7.10 |  |
| R-0944 | 531 | an inert name has no leading dot and is not a name an agent loads by itself (for example `claude.md` becomes `claude-md.txt`). | M | `rdd-migrate` §7.10 |  |
| R-0945 | 532 | - `Digest` is the SHA-256 of a file's bytes, of a link's target text, or of a directory's listing: one line per entry directly inside the directory, sorted by name (byte order): the name, NUL, the entry type, NUL, that entry's own digest (a directory's digest is computed the same way), LF. | M | `rdd-migrate` §7.10 |  |
| R-0946 | 532 | It is computed when the Product Owner approves the item. | M | `rdd-migrate` §7.10 |  |
| R-0947 | 533 | - **Category `e` is never required.** | M | `rdd-migrate` §7.10 |  |
| R-0948 | 533 | An item of category `e` is written only after the Product Owner asked for it by name, its `Approval` quotes that request, and its absence, decline or withdrawal never affects whether the project is ready. | M | `rdd-migrate` §7.10 |  |
| R-0949 | 533 | Everything else in this format applies to it unchanged: the digest, the destination, the approval by name, the write-ahead row, the safety contract, the invalidation rule and reversal. | M | `rdd-migrate` §7.10 |  |
| R-0950 | 534 | - **The whole approved set is persisted before any item moves.** | M | `rdd-migrate` §7.10 |  |
| R-0951 | 534 | When the Product Owner approves items by name, one row per approved item is written, in ID order, in state `approved`, and only then is the first item moved. | M | `rdd-migrate` §7.10 |  |
| R-0952 | 534 | The row is the item's authorization: its category, original path, entry type, digest, destination, the approval (who approved, naming the item) and the day of the approval. | M | `rdd-migrate` §7.10 |  |
| R-0953 | 534 | It is kept unchanged across sessions, so a later session needs no new confirmation for an item whose row is intact. | M | `rdd-migrate` §7.10 |  |
| R-0954 | 535 | - **States.** The only transitions are `approved` to `planned` (written immediately before the item's move), `planned` to `moved` (after the moved entry's digest, listing or link target equals the recorded one and the original path is absent), `moved` to `reversed`, and, for an item that must not move, `approved` or `planned` to the terminal state `invalidated`. | M | `rdd-migrate` §7.10 |  |
| R-0955 | 535 | A state never goes back, and at most one row is `planned`. | M | `rdd-migrate` §7.10 |  |
| R-0956 | 536 | - Items are relocated **one at a time and in ID order**: set the row to `planned`; | M | `rdd-migrate` §7.10 |  |
| R-0957 | 536 | run the safety contract below; | M | `rdd-migrate` §7.10 |  |
| R-0958 | 536 | move it with a single plain `mv` command (a link is moved as a link and never followed); | M | `rdd-migrate` §7.10 |  |
| R-0959 | 536 | verify it; | M | `rdd-migrate` §7.10 |  |
| R-0960 | 536 | set the row to `moved`. | M | `rdd-migrate` §7.10 |  |
| R-0961 | 537 | - **Safety contract of a move, and of each reversal step.** Immediately before the `mv`, in the same step, (1) recompute the source's digest and confirm that it equals the row's digest and entry type, and (2) confirm that the destination does not exist. | M | `rdd-migrate` §7.10 |  |
| R-0962 | 537 | If either check fails, nothing moves (a changed source invalidates the row, as below). | M | `rdd-migrate` §7.10 |  |
| R-0963 | 537 | A plain `mv` does **not** guarantee that it will not overwrite an existing file or merge into an existing directory, so these checks, not the command, are what prevent an overwrite. | M | `rdd-migrate` §7.10 |  |
| R-0964 | 537 | The procedure also **requires coordination against concurrent writers**: before the first move of every session the Product Owner confirms, in that session, that no other process, session or person is changing the project while the preparation runs, and the confirmation is persisted in the `Confirmations` table below; | M | `rdd-migrate` §7.10 | D-60 |
| R-0965 | 537 | concurrent writers are excluded by that coordination, not detected by the procedure. | M | `rdd-migrate` §7.10 |  |
| R-0966 | 537 | **Residual race, documented and not closed:** between the checks and the `mv` another writer could still change the source or create the destination, and the verification after the move can only detect a change after the fact. | M | `rdd-migrate` §7.10 |  |
| R-0967 | 537 | The same contract applies to a reversal step, with the moved entry as the source and the original path as the destination. | M | `rdd-migrate` §7.10 |  |
| R-0968 | 538 | - **A material change invalidates the authorization.** | M | `rdd-migrate` §7.10 |  |
| R-0969 | 538 | If, before its move, an item's original differs from its recorded digest or entry type, or its path, destination or category differs from the row, the row becomes `invalidated` with the reason in `Note`, the item is not moved, the procedure stops and asks, and only a new row with a new ID, written after the Product Owner's renewed approval by name, authorizes it. | M | `rdd-migrate` §7.10 |  |
| R-0970 | 538 | An item that would be **added** to the approved set after its rows exist (a category `e` request included) changes no existing row: it is authorized only by a new row with a new ID, written after the Product Owner's renewed approval of it by name and before it moves. | M | `rdd-migrate` §7.10 |  |
| R-0971 | 538 | That row is written in state `approved`, as every row of the approved set is, and it is set `planned` only later, immediately before its own move; | M | `rdd-migrate` §7.10 |  |
| R-0972 | 538 | a late row never starts in `planned` or any later state. | M | `rdd-migrate` §7.10 |  |
| R-0973 | 538 | An item removed from the set before it moves has its row set to `invalidated` with the reason in `Note`. | M | `rdd-migrate` §7.10 |  |
| R-0974 | 539 | - Resume classifies each row. | M | `rdd-migrate` §7.10 |  |
| R-0975 | 539 | `approved`: original present and destination absent: verify the original against the recorded digest; | M | `rdd-migrate` §7.10 |  |
| R-0976 | 539 | equal means it may proceed to `planned`, different means invalidate and ask. | M | `rdd-migrate` §7.10 |  |
| R-0977 | 539 | `planned`: original present and destination absent: verify the original the same way; | M | `rdd-migrate` §7.10 |  |
| R-0978 | 539 | equal means the move was not made, so continue it, different means invalidate and ask; | M | `rdd-migrate` §7.10 |  |
| R-0979 | 539 | original absent and destination present: verify the destination against the recorded digest and, when equal, set `moved`. | M | `rdd-migrate` §7.10 |  |
| R-0980 | 539 | `moved`: the destination must equal the recorded digest. | M | `rdd-migrate` §7.10 |  |
| R-0981 | 539 | Both original and destination present, or neither: stop and ask (a loss is reported as a loss). | M | `rdd-migrate` §7.10 |  |
| R-0982 | 540 | - Reversal is permitted only before the Toolkit has initialized the project (no `.rdd/manifest.json` exists), and only after the reversing session has received and recorded its own confirmation of scope `reversal` (below). | M | `rdd-migrate` §7.10 | D-75 |
| R-0983 | 540 | It restores the `moved` rows in reverse order of ID, applies the safety contract to each step (the moved entry's digest rechecked and the absence of the original path confirmed immediately before moving it back; an occupied original path stops the reversal), and sets each restored row to `reversed`. | M | `rdd-migrate` §7.10 |  |
| R-0984 | 542 | `## Confirmations` ⏎ \| ID \| Scope \| Session \| Confirmation \| Date \| ⏎ \|---\|---\|---\|---\|---\| | M | `rdd-migrate` §7.10 |  |
| R-0985 | 547 | - Each row persists one confirmation by the Product Owner that no other process, session or person is changing the project while the work runs. | M | `rdd-migrate` §7.10 |  |
| R-0986 | 547 | The procedure cannot detect a concurrent writer; | M | `rdd-migrate` §7.10 |  |
| R-0987 | 547 | the row records that it was asked and answered. | M | `rdd-migrate` §7.10 |  |
| R-0988 | 547 | `ID` is `C-NNN`, allocated in order and never reused. | M | `rdd-migrate` §7.10 |  |
| R-0989 | 547 | `Scope` is `relocation` (the moves of the approved rows) or `reversal` (the steps of a reversal). | M | `rdd-migrate` §7.10 |  |
| R-0990 | 547 | `Session` identifies the session that received the confirmation: the session's identifier when its environment shows one, otherwise a label the agent invents and states to the Product Owner (`s-` followed by eight random hexadecimal digits). | M | `rdd-migrate` §7.10 |  |
| R-0991 | 547 | A session identity is new for every session and is never reused for another one. | M | `rdd-migrate` §7.10 |  |
| R-0992 | 547 | `Confirmation` quotes the Product Owner's words, and `Date` is the day. | M | `rdd-migrate` §7.10 |  |
| R-0993 | 548 | - **A confirmation belongs to the session that received it.** Before it sets the first row `planned`, or performs the first reversal step, a session asks for the confirmation in its own conversation and writes its row. | M | `rdd-migrate` §7.10 |  |
| R-0994 | 548 | It then needs no other for as long as it continues. | M | `rdd-migrate` §7.10 |  |
| R-0995 | 548 | A fresh session, including one that resumes from this record, never relies on the row of another session: before its first relocation or reversal step it asks again and writes a new row. | M | `rdd-migrate` §7.10 |  |
| R-0996 | 548 | A session that only verifies needs none. | M | `rdd-migrate` §7.10 |  |
| R-0997 | 548 | A row is never edited or removed. | M | `rdd-migrate` §7.10 |  |
| R-0998 | 548 | The cells follow the plain-text rule above. | M | `rdd-migrate` §7.10 |  |
| R-0999 | 550 | `## Helpers` ⏎ \| ID \| Path \| Purpose \| SHA-256 \| Approval \| Date \| ⏎ \|---\|---\|---\|---\|---\|---\| | M | `rdd-migrate` §7.10 |  |
| R-1000 | 555 | - A helper is a script that **only reads and prints** (for example a digest or a listing); | M | `rdd-migrate` §7.10 |  |
| R-1001 | 555 | it never moves, writes or deletes anything, and every move is the plain `mv` of the rule above. | M | `rdd-migrate` §7.10 |  |
| R-1002 | 555 | A helper lives only under `rdd-preparation/helpers/`, is owned by this record (`ID` is `H-NNN`), is shown to the Product Owner with its purpose and **approved by name before it runs**, and is run only as `python3 -I rdd-preparation/helpers/<name>`; | M | `rdd-migrate` §7.10 |  |
| R-1003 | 555 | a changed helper needs a new approval and a new row. | M | `rdd-migrate` §7.10 |  |
| R-1004 | 555 | The procedure never deletes a helper: the hand-over tells the Product Owner that `rdd-preparation/helpers/` may be removed after the preparation, and the table keeps its provenance. | M | `rdd-migrate` §7.10 |  |
| R-1005 | 555 | The cells of this table follow the plain-text rule above. | M | `rdd-migrate` §7.10 |  |

## 7. Text that is not a rule

Headings (section 7 keeps its name in the core, and its subsections move), separators and these lead-ins and labels. They follow the text that they introduce.

| Line | Text |
|---:|---|
| 3 | This document is the RDD Core. |
| 3 | It defines the universal development process and governs product-specific process extensions. |
| 80 | \| Status \| Meaning \| ⏎ \|---\|---\| |
| 115 | **Contracts.** ⏎ \| Contract \| Document \| Anchor, columns and fields \| Closed terms \| ⏎ \|---\|---\|---\|---\| |
| 140 | Derived facts follow: |
| 185 | Use these integration points when an obligation applies to the current work: |
| 205 | * **Actions:** |
| 216 | * **Actions:** |
| 226 | * **Actions:** |
| 236 | * **Actions:** |
| 238 | 2. Each slice explicitly declares: |
| 247 | * **Invocation Modes:** |
| 250 | * **Execution Cycle per Parent Slice:** |
| 265 | The stage states of an iteration are: ⏎ \| Event \| Sandbox \| Tasks \| Implement \| ⏎ \|---\|---\|---\|---\| |
| 276 | * **Invocation Modes:** |
| 279 | * **Actions:** |
| 320 | * **Actions:** |
| 332 | A reconciled fix needs no migration because its workspace has already been removed. |
| 366 | **Resolve source and destination before mutation:** |
| 373 | **Story migration:** |
| 375 | \| Recorded state \| Action \| |
| 391 | \| Source Issue \| Destination absent \| Destination unresolved \| Destination `Resolved` \| Destination `Known Behavior` \| ⏎ \|---\|---\|---\|---\|---\| |
| 515 | `<!-- rdd-preparation-record-format:begin -->` |
| 556 | `<!-- rdd-preparation-record-format:end -->` |

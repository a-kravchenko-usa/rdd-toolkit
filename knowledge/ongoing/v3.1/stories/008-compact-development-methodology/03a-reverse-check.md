# Deviations

Places are file:line. `core` = DEVELOPMENT_METHODOLOGY.md, a bare name = skills/rdd-<name>/SKILL.md. "Old" lines are lines of the old file, "New" lines are lines of the new file.
A remark "old ... already" means that another old text already said the new thing: the change then ends an old difference, but the quoted old sentence itself changed.

| Class | Count |
|---|---|
| CHANGED IN MEANING | 61 |
| MISSING | 3 |
| ONLY IN ONE COMMAND ALTHOUGH NEEDED WITHOUT IT | 7 |
| CONTRADICTION | 10 |
| Total | 81 |

## 1. CHANGED IN MEANING
- **Old:** core 5 and the Actions lists of §3, §4, §6 (e.g. 205-210): "the relevant Skills define execution instructions"; the core itself also listed the steps of every stage, and gave no duty to read a Skill
- **New:** core 7: "Before doing work that belongs to a command, read its Skill completely, also when the request names no command, and read it again after a session was resumed ... Stop only when the detailed steps are needed: name the missing command, change nothing and do not make up the steps."
- **Example:** In a project without the command files the PO asks for a plan. Before, the agent could work from the five steps in the core; now it must stop, change nothing and name the missing command. A small request such as "fix this label" now needs a full read of `rdd-fix` first.

## 2. CHANGED IN MEANING
- **Old:** core 31: `Formerly` ... "it is never evidence that a rename was completed or interrupted"
- **New:** core 33: "it is never sufficient evidence that a rename was completed or interrupted"
- **Example:** A hub holds `Formerly: v3`. Before, an agent had to disregard it as evidence; now it may count it as supporting evidence. (Old core 412 already said "not sufficient", so the old text disagreed with itself.)

## 3. CHANGED IN MEANING
- **Old:** core 42; sandbox 51: "Approved Sandbox decisions and prototype references"
- **New:** core 44; sandbox 52: "Approved Sandbox decisions, prototype references, and feedback marked as not approved"; "mark what the PO has not approved as not approved"
- **Example:** `02b-sandbox-notes.md` may now hold unapproved feedback. A reader who treats the whole file as approved, as the old definition allowed, would build it.

## 4. CHANGED IN MEANING
- **Old:** core 46; specify 49; register-story 24: "only an authorized version transition may relocate and renumber it"
- **New:** core 48; specify 49; register-story 24: "only an authorized version transition may relocate and renumber it, or `/rdd-superstory` when it turns the Story into a Superstory"
- **Example:** Turning Story 004 into a Superstory: the old sentence forbade the move (old core 59 allowed it); now both places allow it.

## 5. CHANGED IN MEANING
- **Old:** core 54: "`Removed`: removed or declined by the PO, with date and reason. A part's own hub is authoritative for its stages, and the table copies it"
- **New:** core 56: adds "or left in a released version (`Removed (left in <source>: <link to the part>)`)" and "except for a part that moved to another version, whose row keeps its status and says where it went"
- **Example:** A row `Not Started (moved to v3.2 ...)` whose part has since been completed in v3.2: before, the core told the agent to copy `Completed`; now the row stays. `Removed` no longer always means a PO removal with a date.

## 6. CHANGED IN MEANING
- **Old:** core 55: "A fix so named is **listed**."
- **New:** core 57: "A fix so named is **listed**, if it is made in the Superstory's version."
- **Example:** A Superstory in v3.1 depends on Q-007, which is corrected in hotfix v3.0.1. Before, that fix held the single implementation place and blocked a part; now a part may be implemented at the same time.

## 7. CHANGED IN MEANING
- **Old:** core 56: "An agent's suggestion is `Proposed` and gets no folder." Declined parts were `Removed` (core 54), without exception
- **New:** core 58: "When a Superstory is created, its goal, order and dependencies are proposed first, and nothing is written before the PO approves them; a suggestion declined then gets no row."
- **Example:** The PO declines a suggested part while the Superstory is being created. By the old core it is recorded as `Removed (declined ...)`; now it leaves no trace. (Old superstory 22 already left it out.)

## 8. CHANGED IN MEANING
- **Old:** core 57: "otherwise `Not Closed`. An unreadable status prevents closure; if every row is `Removed`, ask the PO. It is evaluated whenever a part is reconciled, added, approved, declined or removed"
- **New:** core 59: adds "In both cases leave the field as it is and report it." and "or restored"
- **Example:** The field reads `Closed 2026-12-20` and a part's status then becomes unreadable. Before: closure is prevented, so `Not Closed`; now the field stays `Closed`, and with it the version's row `Completed`. The first sentence of the same bullet ("otherwise `Not Closed`") still says the opposite.

## 9. CHANGED IN MEANING
- **Old:** core 63: "Investigation is always allowed."
- **New:** core 65: "Investigation that changes no product file is always allowed."
- **Example:** While part 002 is being implemented, an agent adds a temporary log statement to product code to investigate a listed fix. Before allowed by the core, now not. (Old fix 14 already had the limit.)

## 10. CHANGED IN MEANING
- **Old:** core 66: "it first checks what its plan and remaining slices rely on"; "returns to its owning stage"
- **New:** core 68: "it checks, after place, dependencies and pause and before any code, ..."; "returns to its owning stage, under that stage's rules"
- **Example:** A part whose place is taken: before, the document check came first and was recorded; now the agent stops at the place check and writes no check line. (Old implement 26-29 already had this order.)

## 11. CHANGED IN MEANING
- **Old:** core 74: "Resolve an identity in the working version's registries."
- **New:** core 76: adds "or, when a fix is reconciled, in those of the version that holds its workspace"
- **Example:** Two active versions, the session works on v3.1, the workspace of Q-012 is in v3.0.1: `/rdd-reconcile-fix Q-012` now updates the v3.0.1 row, not the v3.1 row.

## 12. CHANGED IN MEANING
- **Old:** core 100: "No command ... depends on a record being recognized, readable or valid"; no duty to correct before acting
- **New:** core 102: adds "A mere defect of form never blocks a command: the agent corrects it when the correction is unambiguous, and stops and asks only when it cannot tell what a record that it needs actually says. Records of released versions are not rewritten."
- **Example:** A version hub reads `**In Development**`. Before it was an invalid value with no state; now the agent corrects the file and goes on. This is a new write permission for every command.

## 13. CHANGED IN MEANING
- **Old:** core 152: "At the end of each lifecycle stage that wrote or changed a contracted record"
- **New:** core 154: "At the end of each lifecycle stage or invocation that wrote ..."
- **Example:** `/rdd-superstory` or `/rdd-register-version`, which are no lifecycle stage, now have to run `rdd validate` by the core too (the old command files already said "stage (or invocation)").

## 14. CHANGED IN MEANING
- **Old:** core 167: "Where no profile applies, no Show-Runner review is required"
- **New:** core 169: adds "and the task list gives the reason briefly"
- **Example:** A Story without a user interface: the core now makes a written reason in `03-tasks.md` a duty. (Old tasks 32 already asked for it.)

## 15. CHANGED IN MEANING
- **Old:** core 200: "highest existing + 1, starting at `001` when empty"; "empty `01-spec.md`"
- **New:** core 197: "highest existing + 1, starting at `001` when empty and never reusing a reserved or migrated number"; "an `01-spec.md` template"
- **Example:** Stories 001 to 003 exist and 003 is moved to v3.2. The old core gives the next Story 003 again; the new one gives 004. The file is now a template with a heading, not empty. (Both already in old register-story 23-24, 58-64.)

## 16. CHANGED IN MEANING
- **Old:** core 231: "return to `/rdd-plan` within the same Story"
- **New:** core 216: adds "which the Product Owner starts"
- **Example:** After a Sandbox decision that changes the plan the agent may no longer go on to `/rdd-plan` by itself under the core. (Old sandbox 58 already said so.) Core 234 ("return to `/rdd-plan` ... under the Stage 3 gate") does not repeat it.

## 17. CHANGED IN MEANING
- **Old:** core 243: "Verify complete coverage ... across parent slices before implementation."
- **New:** core 222: "... and wait for product owner approval of `03-tasks.md`, before implementation"
- **Example:** An agent reading only the core could start the implementation after its own coverage check; now it needs the PO's approval. (Old tasks 60 already required it.)

## 18. CHANGED IN MEANING
- **Old:** core 261 and 270: "Completing Sandbox depends only on the approval of the Sandbox."; row "The revised Sandbox is approved"
- **New:** core 235, 244-245: "Sandbox is `Completed` once it is approved and in line with the approved plan."; row "approved and in line with the approved plan"; new row "The revised prototype is ready for review | `Awaiting Approval`"
- **Example:** In an iteration the PO approves a prototype that needs a plan change. Before, Sandbox became `Completed` at once; now it stays open until the plan is revised and approved. The rule that preparing Tasks does not begin "while Sandbox is `In Progress`" was not extended to the new state `Awaiting Approval`.

## 19. CHANGED IN MEANING
- **Old:** core 278: "Presents proposed Fundamental edits for approval before applying them."
- **New:** core 253: "Presents all proposed changes for approval and changes nothing in the repository before it."
- **Example:** With `--propose` an agent following the old core could already update the registries and the hub state; now nothing may be written. (Old reconcile 22 already said so.)

## 20. CHANGED IN MEANING
- **Old:** core 304; fix 29: core: "It needs no Issue registration"; fix: "Register no Issue"
- **New:** core 274; fix 29: "It gets no Issue for the corrected defect unless the PO asks for one"; fix adds "Another problem found on the way may still be registered."
- **Example:** Under the old core an agent could register an Issue for a Direct Fix by its own choice; now only if the PO asks. Under the old command it could not register one even when asked, nor a second problem it found; now it may.

## 21. CHANGED IN MEANING
- **Old:** core 338: "Resolve explicit identities first; otherwise use unambiguous session context."
- **New:** core 296: adds "`/rdd-specify` without `--story` always means a new Story."
- **Example:** A session is bound to the reserved Story 009 and the PO types `/rdd-specify <requirements>`. By the old core the session context resolved it to 009; now a new Story 010 is registered. (Old specify 28 already defined it so.)

## 22. CHANGED IN MEANING
- **Old:** core 340-341: "a designated Orchestrator serializes Story and version registration, and the allocation of new Issue and Release Blocker identities"
- **New:** core 298: "allocates and serializes: only this role registers Stories and versions and allocates new Issue and Release Blocker identities"
- **Example:** A participant registers a new version in agreement with the Orchestrator. Before allowed (serialized), now only the Orchestrator itself may do it.

## 23. CHANGED IN MEANING
- **Old:** core 342; release 20: "Version transitions are coordinated against the agreed shared state."; release: "coordinate the transition with the Orchestrator"
- **New:** core 300; release 20: adds "in distributed development by the designated Orchestrator"; "is coordinated by the designated Orchestrator"
- **Example:** A participant who runs `/rdd-release-version` after an agreement in the team now needs the Orchestrator to lead the transition.

## 24. CHANGED IN MEANING
- **Old:** core 417; release 62, 85: "The one exception is `/rdd-rename-version`"; release: "Do not ... modify Fundamental."
- **New:** core 348; release 62, 85: "The only exceptions are `/rdd-rename-version` and, for artifacts that a release moves, `/rdd-release-version`"; "except to repair links and paths there that point to an artifact this transition moved"
- **Example:** A Fundamental page links to a Story that the release moves. Before, the link had to stay broken (or old core 383 was followed against the boundary); now it is repaired.

## 25. MISSING
- **Old:** core 227: "Build **self-contained** prototypes exclusively inside the ... Sandbox root"
- **New:** not found (core 214, sandbox 33-46 have the root, mock state and "never modify production", but no self-containment): not found
- **Example:** A prototype that imports components from a production package changes nothing there and stays inside the root. The old core excluded it, the new texts do not.

## 26. MISSING
- **Old:** core 218: "Specify **exact changes** across affected architectural components, interfaces, data models, dependencies and applicable project-specific requirements."
- **New:** core 208; plan 44-60 (partly): "the changes to the affected parts of the project"; "Create the plan with the sections relevant to the feature"
- **Example:** Weak finding. The subjects are all there, the demand for exactness is not. A plan that says "the storage interface is extended" without naming the change breaks no rule any more.

## 27. MISSING
- **Old:** core 240: "Each slice explicitly declares: ... Affected components, interfaces, applicable product obligations, and dependencies."
- **New:** core 221; tasks 30, 43-47 (partly): "names what it covers and affects, its dependencies"; template: "Files/modules and behavior delivered"
- **Example:** Weak finding. Components are covered by "Files/modules"; the affected interfaces are not named anywhere. A slice that changes a shared interface may now leave that out.

## 28. ONLY IN ONE COMMAND ALTHOUGH NEEDED WITHOUT IT
- **Old:** core 495 (§7.7.3): "A session that finds the lock held, or left behind, does not assume its owner stopped. Takeover is decided by the Product Owner, who must name the lock instance, the current generation and its owner"
- **New:** only migrate 28, 55, 236; core 360 has "stop before any change and ask the Product Owner": core: nothing on a lock left behind, on takeover or on not deleting it
- **Example:** `/rdd-release-version` meets an old lock and asks; the PO answers "that is old, remove it". The old core demanded the takeover procedure; the new core and release 30 say nothing against deleting the directory, which could break a running migration.

## 29. ONLY IN ONE COMMAND ALTHOUGH NEEDED WITHOUT IT
- **Old:** core 473, 480 (§7.4.3, §7.5.2): "If a safe physical withdrawal is blocked ... reports the affected statements as **non-authoritative** in its report and in Story 000"; "not authoritative from the moment it is detected"
- **New:** only migrate 131, 214, 221; core 361 covers only a statement "replaced by the marker": core: "A statement replaced by the marker `Withdrawn pending re-verification` is not current knowledge"
- **Example:** A withdrawal was blocked, so the wrong statement still stands in Fundamental without a marker. Another session that plans a Story reads it as valid; the new core gives no hint to look in Story 000.

## 30. ONLY IN ONE COMMAND ALTHOUGH NEEDED WITHOUT IT
- **Old:** core 464-465 (§7.3.4, §7.3.5): "confirmed intent not established as implemented is shown under `Confirmed intent (Product Owner, not established as implemented)`"; "Only the Product Owner changes or retracts intent."
- **New:** only migrate 205-206: not found in the core
- **Example:** These sections stay in Fundamental after the migration. `/rdd-reconcile` finds one that does not match the code and corrects it to the code. The old core said that only the PO changes intent; the reconciling session no longer reads that.

## 31. ONLY IN ONE COMMAND ALTHOUGH NEEDED WITHOUT IT
- **Old:** core 498 (§7.7.6): "In distributed development one designated working copy performs the migration; diverging copies of Story 000 are reported and never merged."
- **New:** only migrate 239: not found in the core (298-300 speak of registration and transitions)
- **Example:** A session that resolves a Git merge in `000-migration/` runs no migration command. It may now merge the two states.

## 32. ONLY IN ONE COMMAND ALTHOUGH NEEDED WITHOUT IT
- **Old:** core 424 and 511-556 (§7.10): "Preparing a project that cannot yet run `rdd init` is a separate pre-installation procedure (the bootstrap, `docs/preparing-an-existing-project.md` ...) and is not part of Story 000"; format "written by the bootstrap and by the isolation"
- **New:** only migrate 165, 252-297: core 355: "Its rules (7.1 to 7.10) ... are only in the Skill `rdd-migrate`"
- **Example:** The bootstrap runs before any migration, and reversal exists only there, yet its record format and safety contract are now only in the migration command. A session asked to prepare such a project finds no hint in the core that a separate procedure exists. Whether the bootstrap document has its own copy of the format could not be checked (outside the allowed files).

## 33. ONLY IN ONE COMMAND ALTHOUGH NEEDED WITHOUT IT
- **Old:** core 505 (§7.8.4): "Later legacy material and corrections go through ordinary Stories and Bug Fixes."
- **New:** only migrate 246: core 358: "Once closed, it is never reopened or resumed by any instruction"
- **Example:** Weak finding. After closure the PO wants an old wiki taken over. The core forbids reopening but no longer names the way that is left.

## 34. ONLY IN ONE COMMAND ALTHOUGH NEEDED WITHOUT IT
- **Old:** core 255: "If independent execution is unavailable, report the limitation and obtain PO direction before completing the applicable review gate. Do not impersonate an independent reviewer."
- **New:** only implement 56; core 169-170, 230 have "not an exemption" and "separate fresh context": core: no duty to report and ask, no explicit ban on impersonation
- **Example:** The PO asks for a Show-Runner review during a Bug Fix and no separate agent can be started. `rdd-fix` 42 refers only to the protocol; what to do then stands only in `rdd-implement`. (Another governing document may cover it; not checked.)

## 35. CHANGED IN MEANING
- **Old:** specify 19: "automatically override and exclude any parent-node tags along that same path so only the most specific context applies"
- **New:** specify 19: "When a tag and a parent of it on the same path are both given, read both; the more specific one takes precedence."
- **Example:** `+product +product/import`: before, only `product/import` was read; now both are.

## 36. CHANGED IN MEANING
- **Old:** specify 43: "Accept only Stories whose Specify stage is `Not Started` or `In Progress`."
- **New:** specify 43: "`Not Started`, `In Progress` or `Awaiting Approval`. An approved specification is refused."
- **Example:** The PO asks in a new session for a change to a specification that waits for approval. Before the command had to refuse, now it goes on.

## 37. CHANGED IN MEANING
- **Old:** specify 66: "Inspect **only** the public interfaces, validation contracts, and domain models"
- **New:** specify 66: "... and read inside the target modules when you need facts ... Make no technical decisions there"
- **Example:** To specify a change of an import, the agent may now read the implementation of the importer, not only its interface.

## 38. CHANGED IN MEANING
- **Old:** specify 104; sandbox 43; register-story 77, 93: permitted writes: Version Control Hub, issue tracking, own Story; register-story: "update only that row"
- **New:** specify 104; sandbox 44; register-story 77, 93: adds "for a part of a Superstory, its row and line in the Superstory hub"
- **Example:** Specifying a part: before, the boundary list forbade writing the Superstory hub, although the core demanded it; now it is allowed. Registration now also updates the `Current State` line.

## 39. CHANGED IN MEANING
- **Old:** register-story 70: "If the hub or its Stories table is missing or inconsistent, stop and ask"
- **New:** register-story 70: "missing, or you cannot tell what it says, stop and ask ... A mere defect of form whose correction is unambiguous ... correct it and go on"
- **Example:** The hub has the heading `## Story list`. Before: stop and ask. Now: the heading is corrected and the Story is registered.

## 40. CHANGED IN MEANING
- **Old:** register-story 90: "a `Proposed` row needs the Product Owner's explicit approval first"
- **New:** register-story 90: "a `Proposed` row is approved by the Product Owner's request that names it"
- **Example:** `/rdd-register-story --superstory ... High Scores` for a `Proposed` part: before the agent asked for approval first, now it registers at once.

## 41. CHANGED IN MEANING
- **Old:** fix 19; implement 21; plan 21; sandbox 20; tasks 20: "Report `unknown tag: <tag>` for a missing tag"; plan: "Resolve missing, ambiguous or conflicting tags before proceeding"
- **New:** same lines: "If a tag is missing, stop immediately and report `unknown tag: <tag>`; halt on ambiguity or conflict."
- **Example:** `/rdd-plan +tehc/storage`: the old plan text allowed resolving the typing error and going on; now it stops. (The core always demanded the halt.)

## 42. CHANGED IN MEANING
- **Old:** plan 30: "**For substantial scopes** with configured Show-Runners, read the Show-Runner protocol ... and present the relevant Show-Runner brief"
- **New:** plan 30: "read the Show-Runner protocol ... before the first applicable scope, whatever its size; for a substantial scope also present the relevant Show-Runner brief"
- **Example:** Planning a small label change in a project with Show-Runners now also needs reading the protocol.

## 43. CHANGED IN MEANING
- **Old:** plan 41: "If implementation has already started, stop and obtain PO direction"
- **New:** plan 41: adds "An implementation iteration that the PO has authorized is that direction; the revised plan still needs its approval."
- **Example:** In an authorized iteration the planning session no longer stops to ask a second time.

## 44. CHANGED IN MEANING
- **Old:** sandbox 10: "UI/UX sketch ... unfamiliar screens or interactions"
- **New:** sandbox 10: adds "or a trial of an unfamiliar technical approach"
- **Example:** A trial of a new file watcher without any screen: outside the old command file, inside the new one. The frontmatter description of the command still names only "interactive UX".

## 45. CHANGED IN MEANING
- **Old:** sandbox 37; core 227: sandbox: "For brand-new UX patterns, provide **2-3 distinct** ... variants"; core: "up to 2-3 variants when exploring alternatives"
- **New:** sandbox 37: "One finished variant is enough, also for a brand-new UX pattern. Provide 2-3 ... only when the PO asks for them or the choice is really open."
- **Example:** For a new navigation pattern the PO before got two or three variants without asking; now one.

## 46. CHANGED IN MEANING
- **Old:** sandbox 60: "while the hub keeps Implement `In Progress` (paused)"
- **New:** sandbox 61: "and Implement `In Progress` (paused), also when it read `Completed`"
- **Example:** An iteration is authorized after all slices are complete. The old command left `Completed` ambiguous; now Implement is set back, so Reconcile is blocked.

## 47. CHANGED IN MEANING
- **Old:** implement 56: "report the limitation and leave the required review pending"
- **New:** implement 56: "report the limitation and obtain PO direction before completing the applicable review gate. Until then leave the required review pending"
- **Example:** No independent reviewer is available: the gate can now be completed on the PO's direction; the old command file only left it pending. (Old core 255 already had it.)

## 48. CHANGED IN MEANING
- **Old:** fix 14: "if a part or another listed fix holds the place, stop"; "A Direct Fix's line is removed when its verification is complete and its record is `Resolved`"
- **New:** fix 14: adds "or another listed fix is `Open` and no record says whether it runs"; "A Direct Fix holds the place until its verification is complete; its line ... otherwise stays and says what the fix waits for"
- **Example:** Listed fix Q-008 is `Open` without any note. Before, `/rdd-fix Q-009` started its correction; now it stops and asks.

## 49. CHANGED IN MEANING
- **Old:** reconcile-fix 23-29: no step for product obligations
- **New:** reconcile-fix 28: new: "apply those that the fix or this reconciliation triggers ... Check them again after a change to Fundamental, and confirm their outcome in the report before the workspace is removed."
- **Example:** A fix changes a Fundamental page that a product obligation watches. Before, the workspace could be removed without a check; now the outcome must be confirmed first.

## 50. CHANGED IN MEANING
- **Old:** release 14: "do not repeat migration ... Report its recorded state and any known incomplete transition."
- **New:** release 14: "Finish what the records show as unfinished, from the recorded mappings and without allocating duplicates"
- **Example:** A release broke off after the source was marked `Released`. Before, a second run only reported; now it completes the moves.

## 51. CHANGED IN MEANING
- **Old:** release 42: "parts that have begun and are not `Completed`"
- **New:** release 42: "not `Completed` and not `Removed`"
- **Example:** A part removed during its implementation: before it was in the Copy or Leave decision and could be copied; now it always stays in the source.

## 52. CHANGED IN MEANING
- **Old:** release 61: "Do not rename, renumber, merge, edit, reconcile or delete workspace content."
- **New:** release 61: adds "only links and paths in it that point to a moved artifact are repaired"
- **Example:** A workspace links to a Story that moves too: before no edit was allowed in the workspace, now the link is repaired. (Old core 385 already asked for it.) The word "unchanged" at the start of the line remained.

## 53. CHANGED IN MEANING
- **Old:** rename 35; core 410: "A status that is missing, unreadable, invalid or ambiguous refuses."
- **New:** rename 35: "missing, or of which you cannot tell what it says, refuses. A mere defect of form whose meaning is unambiguous, such as an emphasized term, does not: it is corrected with the first changes of section 4"
- **Example:** The hub reads `**In Development**`. Before the rename was refused and nothing changed; now the status is corrected and the version renamed.

## 54. CHANGED IN MEANING
- **Old:** rename 45: "is a regular file (never a symbolic link), valid UTF-8 and at most 1 MiB"
- **New:** rename 45: adds "writable"
- **Example:** A read-only document with a reference: the old command noticed it only after the first renames; now it refuses before them. (Old core 410 already required it.)

## 55. CHANGED IN MEANING
- **Old:** superstory 68: "**if its implementation began**, first report which code already exists and which parts depend on it"
- **New:** superstory 68: "first report which parts depend on it and, if its implementation began, which code already exists"
- **Example:** Removing a part that has not begun: before no report of dependent parts was needed by the command, now it is. (Old core 68 already required it.)

## 56. CHANGED IN MEANING
- **Old:** sync-superstory 24: "any needed stage is unreadable, invalid or ambiguous: leave the row unchanged"
- **New:** sync-superstory 12, 24: "you cannot tell what a needed stage says"; "A mere defect of form in a part's hub whose meaning is unambiguous is read by that meaning and reported"; form defects in the Superstory hub are corrected
- **Example:** A part's hub reads `**Completed**`. Before the row stayed unchanged and closure was not set; now the row becomes `Completed` and the Superstory can close.

## 57. CHANGED IN MEANING
- **Old:** migrate 8-15: no such block
- **New:** migrate 8-13: "Never forget, also in a long session: Read this file completely again ... Never open or search files that hold secrets ... Remove no document or other file of the project without the Product Owner's explicit statement"
- **Example:** New duty to reread the whole file after a resumed session. "Never open ... files that hold secrets" is wider than §7.6.2, which bans opening only known secret-bearing files and tells how to report a secret found in another source, for example a README.

## 58. CHANGED IN MEANING
- **Old:** migrate 48: "**re-verify** that the instance id is still unchanged and that the record is yours"
- **New:** migrate 55: "that the instance id, G and the owner of G still equal the authorized values and that the record is yours"
- **Example:** A takeover in which the owner record of generation G changed after the pre-check: before it passed, now it is stale. (Old §7.7.3 already required it.)

## 59. CHANGED IN MEANING
- **Old:** migrate 92: "no parenthesis, date or explanation inside a vocabulary cell"
- **New:** migrate 99: adds "Only the disposition states `excluded (X-NN)` and `retained-by-default (G-NNN)` keep their number in parentheses"
- **Example:** A source excluded by X-03: the old template forbade the value that §7.3.3 prescribes; now `excluded (X-03)` is written.

## 60. CHANGED IN MEANING
- **Old:** migrate 106 (confirmation): "after the same coordination confirmation as a promotion" (= no other session is writing Fundamental)
- **New:** migrate 113: "after the Product Owner has confirmed that no other process, session or person is changing the project while the items move"
- **Example:** Before isolating entries, a confirmation about Fundamental alone was enough by the old command; now it must cover the whole project. (Matches §7.10.)

## 61. CHANGED IN MEANING
- **Old:** migrate 106 (repetition): "on every resume, compare the listing ... before any promotion"
- **New:** migrate 113: "on every resume and again before every promotion"
- **Example:** An entry appears in Fundamental between two promotions of the same session: before not noticed until the next resume, now found before the second promotion.

## 62. CHANGED IN MEANING
- **Old:** migrate 111 (time): "For each approved unit propose ..."
- **New:** migrate 118: "For each unit, only after its promotion (§7.1.3), propose ..."
- **Example:** A unit is approved but its promotion stopped half way: before its dispositions could be proposed, now not.

## 63. CHANGED IN MEANING
- **Old:** migrate 111 (removal): "Apply only what the Product Owner explicitly approves"
- **New:** migrate 118: adds "a source is deleted only on their explicit statement that removal of that source is intended, never on a general approval of the list"
- **Example:** The PO answers "approved" to a list with 12 removals. Before that could pass as approval by this line; now nothing is deleted. It is also stricter than §7.6.5, which does not say "of that source" or exclude a list.

## 64. CHANGED IN MEANING
- **Old:** migrate 111 (hand relocations): "Detect relocations the Product Owner made by hand" (as part of M6)
- **New:** migrate 118: "On every resume, whatever the stage, detect relocations ..."
- **Example:** The PO moves a document by hand during M4: before it was looked for only in M6, now at the next resume.

## 65. CHANGED IN MEANING
- **Old:** migrate 116: listing "**excluding** Story 000 and the Charter's output locations"
- **New:** migrate 123: "Story 000 and the Charter's output locations **included** ... name the outputs that the Charter permits as expected"
- **Example:** An authorized test command overwrites a file in Story 000: before the comparison did not see it, now it is reported.

## 66. CHANGED IN MEANING
- **Old:** migrate 124: a changed promoted file: "findings to re-verify, never overwrite"
- **New:** migrate 131: adds "A promoted file that differs also stops all further promotion until it is settled (§7.2.4)."
- **Example:** Another session edits a promoted page: before other units could still be promoted, now all promotion waits.

## 67. CHANGED IN MEANING
- **Old:** migrate 137: "stop and re-stage if it differs from the before-digest"
- **New:** migrate 144: "stop and report if it differs from the before-digest (a new draft needs the Product Owner's approval again)"
- **Example:** A target changed before the write: before the agent made a new draft and went on, now it stops for approval.

## 68. CHANGED IN MEANING
- **Old:** migrate 147: "Everything outside it needs the Product Owner's approval naming the items, except the protected artifacts"
- **New:** migrate 154: "No approval unlocks anything outside it inside a migration: not the protected artifacts ..., not `PRODUCT_METHODOLOGY.md` and not a Show-Runner profile"
- **Example:** The PO approves by name an edit of `PRODUCT_METHODOLOGY.md` during the migration. Before the command allowed it, now it is refused.

## 69. CHANGED IN MEANING
- **Old:** migrate 150: "Perform no ... other version-control operation"
- **New:** migrate 157: "... that changes anything ... Reading the version-control history is allowed as optional evidence"
- **Example:** `git log` as evidence for a decision: before forbidden by this line (allowed by §7.6.3), now allowed.

## 70. CHANGED IN MEANING
- **Old:** migrate 145-153; core 540: no rule in the command; §7.10: "Reversal is permitted only before the Toolkit has initialized the project (no `.rdd/manifest.json` exists)"
- **New:** migrate 158: "Moving relocated items back (§7.10) belongs to the preparation before `rdd init`. When it is asked for inside a migration, say so, move nothing back and ask the Product Owner how to go on."
- **Example:** A project without `.rdd/manifest.json`, which the migration accepts: the PO wants an isolated entry back. §7.10 allowed it with a confirmation; now it is refused inside a migration.

## 71. CHANGED IN MEANING
- **Old:** migrate 153: "this Skill's hub template and rules in §3.1 and §7 **remain the source** for Story 000 and are unchanged"
- **New:** migrate 161: "It [the core's record contracts] defines the form of the Story 000 hub, and the template in §3.1 follows it."
- **Example:** If template and core contract ever differ, before the command's template won, now the core does.

## 72. CONTRADICTION
- **Old:** core 46: "Story 000 is excluded from this renumbering rule: it is never renumbered, even by an authorized version transition"
- **New:** core 48 against core 358: 48: "Story 000 has its own stages and closes by ... Its full version-scoped path identifies it; only an authorized version transition may relocate and renumber it". 358: "It is never renumbered, also not by a version transition"
- **Example:** The excluding sentence is gone from line 48. "Its" now follows directly on Story 000, so the sentence can be read as a permission to renumber Story 000. An agent that reads section 1 only may do so.

## 73. CONTRADICTION
- **Old:** core 100 (one side only): "No earlier format is recognized and no document is converted, repaired or rewritten to meet a contract."
- **New:** core 102 against itself, 142, 152: "the agent corrects it when the correction is unambiguous" against "no document is converted, repaired or rewritten to meet a contract", "A result is never replaced by a default, a guess or a most likely value" (142) and "Do not rewrite a historical record to meet a contract" (152)
- **Example:** A hub of an active version has the heading `## Story list`. One sentence tells the agent to correct it, another in the same paragraph forbids it.

## 74. CONTRADICTION
- **Old:** core 100 (sentence did not exist): -
- **New:** core 102 against core 75, 348; release 62; rename 75: "Records of released versions are not rewritten." against "necessary reference repairs permitted" (75) and the link repairs in `Released` versions that rename and release perform
- **Example:** Taken literally, an agent that renames v3 would leave the `Base Version` link in the hub of a released version broken. Probably meant only for defects of form, but it does not say so.

## 75. CONTRADICTION
- **Old:** -: new wording
- **New:** sync-superstory 12 against 32; 24 against core 102: "correct it when the correction is unambiguous" against "Change only the cells that differ from the computed value; change no other text". And 24: "the part's own file is not changed here" against core 102: "the agent corrects it"
- **Example:** The Superstory hub has a wrong table heading. Section 1 tells the agent to correct it, section 3 forbids any other text change.

## 76. CONTRADICTION
- **Old:** -: new wording
- **New:** rename 35 against 69-75, 79, 95: "it is corrected with the first changes of section 4" against "Preserve all of the following exactly: the hub's `Status`" (79) and "`Status` ... are as before" (95); no step of section 4 names the correction
- **Example:** The status `**In Development**`: whichever sentence the agent follows, it breaks another one, and its final check fails after the correction.

## 77. CONTRADICTION
- **Old:** core 540; migrate had no rule: -
- **New:** migrate 158 against 281: "belongs to the preparation before `rdd init` ... move nothing back" against "Reversal is permitted only before the Toolkit has initialized the project" (which holds in a project that never used the Toolkit)
- **Example:** The same request is allowed by §7.10 and refused by section 6. See also the deviation on reversal above.

## 78. CONTRADICTION
- **Old:** core 340; register-version 16 (unchanged): "serializes" / "coordinated by the designated Orchestrator"
- **New:** core 298 against register-version 16: "only this role registers Stories and versions" against "registration is coordinated by the designated Orchestrator"
- **Example:** A participant runs `/rdd-register-version` with the Orchestrator's agreement: allowed by the command file, forbidden by the core.

## 79. CONTRADICTION
- **Old:** core 494, 509 (same tension in the old text): "Every mutation of Story 000 ... happens only while the session holds mutation authority"
- **New:** core 360, migrate 235 against release 30, rename 87: "Only the session that holds it changes Story 000" against the move of an unfinished Story 000 by release and the change of its `Version` field by rename, both only when no lock exists and without taking it
- **Example:** An agent running a release with an unfinished Story 000 could conclude that it must take the migration lock first, or that it may not move the Story. Not new, but the rule now stands in the core without its context.

## 80. CONTRADICTION
- **Old:** reconcile-fix 39-40 (same in the old text): "Remove the workspace directory as the mandatory final action"
- **New:** reconcile-fix 40 against 41, 54: "mandatory final action" against "after the workspace is removed, re-read that hub and remove the fix's line" and the self-validation at the end
- **Example:** Not new. An agent that ends with the removal leaves the line of a finished fix in the Superstory hub.

## 81. CONTRADICTION
- **Old:** core 115, 142 (with a full §7): "stricter existing rule of one word and no annotation ([§7])"; "under its dedicated rules in [§7]"
- **New:** core 115, 144 against core 355; migrate 68: the links still name the core's §7 as the place of these rules, but §7 now says they "are only in the Skill `rdd-migrate`"; the Story 000 hub template also still says "DEVELOPMENT_METHODOLOGY.md §7"
- **Example:** A reader who checks how to write a Story 000 cell follows the link and finds no such rule there. Core 115 repeats the rule itself, so the damage is small.

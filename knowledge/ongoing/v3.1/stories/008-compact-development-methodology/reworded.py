"""Rules whose words changed: identity -> (core or command, present words, why). Used by check-inventory.py (V1)."""

SHORT_7 = "approved short section 7; the full rule is verbatim in rdd-migrate section 7"

REWORDED = {
    # Section 1, slice 1
    "R-0051": ("core", "It is never renumbered, also not by a version transition", "merged into R-0721"),
    # Section 7, slice 1
    "R-0716": ("rdd-migrate", "sections 1 to 6 hold the execution procedure and the record templates and refer here instead of restating a rule.", "changed reference"),
    "R-0717": ("core", '`AGENTS.md` calls this Story "Story 0", its control hub the "migration control hub"', SHORT_7),
    "R-0718": ("core", 'and its Completion Assessment the "migration report".', SHORT_7),
    "R-0720": ("core", "Story 000 is `knowledge/ongoing/<version>/stories/000-migration/`, one per project across every version directory.", SHORT_7),
    "R-0721": ("core", ["It is never renumbered, also not by a version transition, and never duplicated or reused.", "Once closed, it is never reopened or resumed by any instruction"], SHORT_7),
    "R-0722": ("core", "Ordinary Stories are numbered from `001`.", SHORT_7),
    "R-0804": ("core", ["The section `Migration status` of `knowledge/fundamental/README.md` lists each area as `established`, `not yet established` or `under re-verification`", "only an established area is completely promoted."], SHORT_7),
    "R-0810": ("core", "In one working copy, a promotion or withdrawal never runs at the same time as another workflow that writes Fundamental", SHORT_7),
    "R-0830": ("core", "is not current knowledge;", SHORT_7),
    "R-0832": ("core", ["A statement replaced by the marker `Withdrawn pending re-verification`", "its original text and the reason are in Story 000."], SHORT_7),
    "R-0834": ("core", "or `under re-verification`", SHORT_7),
    "R-0872": ("core", "Only the session that holds it changes Story 000, promotes to Fundamental or writes the migration's registry rows.", SHORT_7),
    "R-0873": ("core", "The directory `knowledge/ongoing/.000-migration.lock/` means that a migration session may be writing.", SHORT_7),
    "R-0923": ("core", "Once closed, it is never reopened or resumed by any instruction, including the Product Owner's.", SHORT_7),
    "R-0925": ("core", "never renumbered, also not by a version transition", SHORT_7),
    "R-0926": ("core", "`/rdd-release-version` classifies Story 000 by the closure recorded in its hub, not by its stages.", SHORT_7),
    "R-0932": ("core", "While it exists, `/rdd-release-version` and `/rdd-rename-version` stop before any change and ask the Product Owner.", SHORT_7),
    # Slice 2
    'R-0028': ('core', 'it is never sufficient evidence that a rename was completed or interrupted.', 'D-58'),
    'R-0074': ('core', '`Removed`: removed or declined by the PO, with date and reason, or left in a released version', 'D-12'),
    'R-0555': ('core', 'Version transitions are coordinated against the agreed shared state, in distributed development by the designated Orchestrator.', 'D-55'),
    'R-0661': ('rdd-release-version', 'do not repeat completed migration or create another successor', 'D-17'),
    'R-0662': ('rdd-release-version', 'Finish what the records show as unfinished, from the recorded mappings and without allocating duplicates', 'D-17'),
    'R-0683': ('rdd-rename-version', 'is a regular file (never a symbolic link), writable, valid UTF-8 and at most 1 MiB.', 'D-57'),
    'R-0709': ('core', 'The only exceptions are `/rdd-rename-version` and, for artifacts that a release moves, `/rdd-release-version`: they repair structural references (links and path identifiers) in Fundamental without changing its content.', 'D-15'),
    # Slice 3
    'R-0014': ('core', 'Defect correction within Story implementation or another established development or testing workflow, such as Nightly Net, remains governed by that workflow.', 'merged into R-0465'),
    'R-0106': ('core', 'Investigation that changes no product file is always allowed.', 'D-23'),
    'R-0477': ('core', 'It gets no Issue for the corrected defect unless the PO asks for one, and it needs no independent identifier, workspace or `/rdd-reconcile-fix`.', 'D-22'),
    # Slice 3, continued
    'R-0013': ('core', 'Standalone correction of product defects follows the [Bug Fix Lifecycle].', 'punctuation after the merge of R-0014'),
    'R-0078': ('core', "A fix so named is **listed**, if it is made in the Superstory's version.", 'D-36'),
    'R-0140': ('core', "Resolve an identity in the working version's registries, or, when a fix is reconciled, in those of the version that holds its workspace.", 'D-37'),
    # Slice 4
    'R-0041': ('core', 'Approved Sandbox decisions, prototype references, and feedback marked as not approved (`/rdd-sandbox`, when applicable).', 'D-39'),
    'R-0116': ('core', 'it checks, after place, dependencies and pause and before any code, what its plan and remaining slices rely on against current code and Fundamental,', 'D-31'),
    'R-0118': ('core', "What no longer holds returns to its owning stage, under that stage's rules.", 'D-05'),
    'R-0258': ('core', 'At the end of each lifecycle stage or invocation that wrote or changed a contracted record, after the records are updated and before control returns to the Product Owner or passes to another stage, run `rdd validate` once,', 'D-40'),
    'R-0280': ('core', 'Where no profile applies, no Show-Runner review is required, and the task list gives the reason briefly;', 'D-42'),
    'R-0329': ('core', 'Allocate the next numeric prefix (highest existing + 1, starting at `001` when empty and never reusing a reserved or migrated number; Story 000, `000-migration`, is the migration exception under [§7]).', 'D-44'),
    'R-0330': ('core', 'Create the same-named Control Hub and an `01-spec.md` template,', 'D-43'),
    'R-0345': ('rdd-specify', 'and read inside the target modules when you need facts', 'D-45'),
    'R-0369': ('rdd-sandbox', 'One finished variant is enough, also for a brand-new UX pattern.', 'D-47'),
    'R-0379': ('core', 'return to `/rdd-plan` within the same Story, which the Product Owner starts.', 'D-48'),
    'R-0397': ('core', 'Verify complete coverage of approved `FR-*`, `AC-*` and `SC-*` across parent slices, and wait for product owner approval of `03-tasks.md`, before implementation.', 'D-01'),
    'R-0429': ('core', 'Sandbox is `Completed` once it is approved and in line with the approved plan.', 'D-03'),
    'R-0442': ('core', '| The revised Sandbox is approved and in line with the approved plan | `Completed` | `In Progress` | `In Progress` (paused) |', 'D-03'),
    'R-0446': ('core', 'Presents all proposed changes for approval and changes nothing in the repository before it.', 'D-02'),
    # Slice 5
    'R-0050': ('core', 'only an authorized version transition may relocate and renumber it, or `/rdd-superstory` when it turns the Story into a Superstory, with reference repairs and recorded provenance.', 'D-09'),
    'R-0075': ('core', "A part's own hub is authoritative for its stages, and the table copies it, except for a part that moved to another version,", 'D-34'),
    'R-0088': ('core', 'It is evaluated whenever a part is reconciled, added, approved, declined, removed or restored, without approval.', 'D-29'),
    'R-0127': ('core', 'New Release Blockers use stable IDs (`RB-007`).', 'punctuation after the merge of R-0128'),
    'R-0128': ('core', 'Identifiers are preserved and never renumbered.', 'merged into R-0228'),
    'R-0544': ('core', 'In distributed development, a designated Orchestrator, and nobody else, allocates new identities, and serializes Story and version registration and the allocation of new Issue and Release Blocker identities, against the agreed shared Git branch.', 'takes in R-0550'),
    'R-0550': ('core', 'a designated Orchestrator, and nobody else, allocates new identities,', 'merged into R-0544'),
    'R-0551': ('core', 'Assigned participants can specify existing registered Stories.', 'capital letter after the merge of R-0550'),
    'R-0680': ('rdd-rename-version', 'A status that is missing, or of which you cannot tell what it says, refuses.', 'D-26'),
    # Slice 5, step 5.3
    'R-0059': ('core', 'A Superstory also works sequentially in one chat.', 'decided with Separate sessions'),
    # Slice 6, after the reverse check
    'R-0049': ('core', 'The full version-scoped path of an ordinary Story identifies it;', 'clearer subject (deviation 72)'),
    # Slice 6, restored words
    'R-0367': ('rdd-sandbox', 'Prototypes are self-contained, and application source changes are restricted to the project-defined isolated Sandbox root.', 'deviation 25: "self-contained" was nowhere'),
    'R-0358': ('rdd-plan', 'specifying the exact changes across the affected components, interfaces, data models and dependencies:', 'deviation 26: "exact" was nowhere'),
    'R-0389': ('rdd-tasks', '**Scope:** <Files/modules, components, interfaces and behavior delivered;', 'deviation 27: "interfaces" was nowhere'),
    # Slice 6, recheck
    'R-0478': ('rdd-fix', 'report in the ordinary change record or handoff the defect, expected behavior and its source, changed files', 'deviation 87'),
}

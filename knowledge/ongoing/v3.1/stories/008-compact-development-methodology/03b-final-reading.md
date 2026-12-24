# Final check (new3/)

`core` = new3/DEVELOPMENT_METHODOLOGY.md, a bare name = new3/skills/rdd-<name>/SKILL.md, "old" = old/DEVELOPMENT_METHODOLOGY.md. Numbers 1-81: deviations.md, 82-90: recheck.md, 91 and higher: new here. Core lines after 229 moved by one, after 309 by two, against new2/.

## A. Places changed between new2/ and new3/

Changed files: core, fix, reconcile, rename-version, specify, superstory. The other 11 command files are byte-identical to new2/. All links to headings work.

| Place in new3/ | Verdict |
|---|---|
| core 52 "It also works sequentially in one chat." | **Not full**: 91 |
| core 61, who writes the Superstory hub in a shared working copy | **New deviations**: 92, 93 |
| core 102, defect of form | Good. Settles **82** ("An exception", no longer "The one") and **83** ("current record"; "Historical records ... are not corrected this way"). 12 stays as the deviation from the old text, 84 stays. |
| core 229, going on after an interruption | Addition, no conflict; repeats core 7 for one command |
| core 297, read the Skill again | Addition, no conflict |
| core 309, sessions sharing one working copy | Addition that **takes something away**: 94; conflict with the command files: 96 |
| core 320, 326, 346, steps only in the Skill | Additions, no conflict; same content as core 7 |
| core 362, lock left behind | Good. Settles **28**. Only "inactivity is never inferred from time" stays in migrate 236 alone; "does not assume its owner stopped" covers the case. |
| core 363, intent | Puts the rule of **30** back ("Only the Product Owner changes or retracts intent"), so 30 is settled, but a condition was lost: 95 |
| fix 49 | Full. Settles **87** |
| reconcile 47 | Full. Settles **86** |
| rename 88 | Good. Settles **85**: the corrected `Status` form now belongs to R4, so 74, 83, 88 and 97 agree |
| rename 91 | Full. Settles **88** |
| specify 35 | Full. Settles **90** |
| superstory 25 (new step 6, separate sessions) | Addition. Agrees with core 63 (documents in parallel, one implementation at a time) and with core 309. "Without separate worktrees or branches" depends on 309: see 94. |

**29** and **31** are not settled: a blocked withdrawal and diverging copies of Story 000 still stand only in migrate (131, 214, 221; 239).

## B. Rules that stay in the core, clause by clause

Method: old lines 1-420 were compared with new3/ line by line. The blocks below are byte-identical, so no clause can be lost in them. Every other line was read clause by clause.

Byte-identical (old = new3): 1-15 = 1-5, 8-17; 17-30 = 19-32; 32-41 = 34-43; 43-45 = 45-47; 47-49 = 49-51; 51-53 = 53-55; 58 = 60; 60-62 = 62-64; 64-65 = 66-67; 67-71 = 69-73; 73 = 75; 75-99 = 77-101; 101-151 = 103-153; 153-166 = 155-168; 168-184 = 170-186; 193-199 = 188-192, 195-196; 201-204 = 198-201; 211-215 = 203-207; 221-225 = 209-213; 230 = 215; 232-235 = 217-220; 244-249 = 223-228; 257-260 = 232-235; 262-269 = 237-244; 271-277 = 247-253; 285-301 = 256-272; 307-318 = 278-288, 291; 333-337 = 292-296; 339 = 298; 343-359 = 302-308, 310-319; 361-365 = 321-325; 386-402 = 327-343; 405-406 = 344-345; 414-416 = 347-349; 418-420 = 351-353.

| Old line that stays in changed form | Core | Clauses |
|---|---|---|
| 16 | 18, 263 | all; see "Looked at, not counted" |
| 31 | 33 | all; 2 |
| 42 | 44 | all; 3 |
| 46 | 48, 360 | all; 4 |
| 50 | 52 | **91** |
| 54, 55, 56, 57 | 56-59 | all; 5, 6, 7, 8 |
| 59 | 61 | all old sentences identical; the added sentence: **92, 93** |
| 63 | 65 | 9 |
| 66 | 68 | all; 10 |
| 72 | 74, 140 | all ("preserved and never renumbered" is in 140) |
| 74 | 76 | all; 11 |
| 100 | 102 | all; 12, 84 |
| 152 | 154 | all; 13 |
| 167 | 169 | all; 14 |
| 185-192 (short form) | 187, 183 | all, with the commands |
| 200 | 197 | all, with register-story 12; 15 |
| 205-210, 216-220, 226-229, 236-242 (short forms) | 202, 208, 214, 221 | all, with the commands |
| 231 | 216 | all; 16 |
| 243 | 222 | all; 17 |
| 250-256 (short form) | 230-231 | all with implement, except 34 and 89 |
| 261, 270 | 236, 245-246 | 18 |
| 278, 279-283 (short form) | 254-255 | all with reconcile; 19 |
| 302-306 (short form) | 273-277 | all with fix; 20 |
| 319-332 (short form) | 289, 291 | all with reconcile-fix, register-version, release |
| 338 | 297 | all; 21 |
| 340-341 | 299-300 | all |
| 342 | 301 | all; 23 |
| 349 (identical in 308) | 309 | **94** |
| 360, 366-385, 403, 407-413 (short forms) | 320, 326, 346 | all with the commands |
| 417 | 350 | all; 24 |

Old section 7, short form in core 355-364:

| Old rule | Core | Clauses |
|---|---|---|
| 424 names | 359 | all; the preparation procedure is not named: 32 |
| 428 identity, 505 closure | 360 | all; way for later material: 33 |
| 429 no Story stages | 361 | all |
| 494 lock, hidden entries | 362 | all clauses that concern other work; 79 |
| 495 takeover | 362 | all, except "inactivity is never inferred from time" (migrate 236) |
| 471 `Migration status` | 363 | all |
| 473 no simultaneous writing | 363 | all; blocked withdrawal: 29 |
| 480 marker | 363 | all |
| 464 only the PO changes or retracts intent | 363 | all |
| 465 heading for confirmed intent | 363 | **95** |
| 509 release | 364, 362, 360 | all, with release 30 |

## New findings

### 91. CHANGED IN MEANING (weak)
- **Old 50:** "**All of it** works sequentially in one chat."
- **core 52:** "A part's Sandbox case mirrors the nesting. **It also** works sequentially in one chat."
- "All" is gone, and "It" now follows directly on the Sandbox case, so the sentence can be read as being about that case or about the nesting. The old sentence promised that nothing of a Superstory needs more than one chat.
- **Example:** an agent that cannot start further sessions looks for a sentence saying that creating, preparing, implementing and closing all parts works without them. The old text said "all of it"; the new one does not say what "it" is.

### 92. CONTRADICTION
- **core 61, last clause of the added sentence:** "when there is no coordinating session, each session changes **only its own row and line**."
- Against the sentence before it: every command updates "its line and, **when affected, `Closure` and the version's row**"; against reconcile 64 (writes `Closure` and the Superstory's row in the Version Control Hub) and register-story 93 (a new row sets both).
- For the session that is changing code the same sentence adds "and what follows from them". For the case without a coordinating session these words are missing, so `Closure` and the version's row look excluded on purpose.
- In addition core 54 (unchanged from old 52) says without any exception "A session changes only its own row and line", while 61 now lets the coordinating session write the rows of all parts. The old text already had a part of this tension (old 52 against old 59); the new sentence makes it sharper.
- **Example:** ordinary work in one chat, no coordinating session. `/rdd-reconcile` completes the last part. By this clause the session writes only the part's row and line; `Closure` stays `Not Closed` and the version's row `Not Completed`.

### 93. CHANGED IN MEANING
- **Old 59:** "**In the same invocation it** [every command] updates the part's row, ... its line and, when affected, `Closure` and the version's row." No exception.
- **core 61:** "In a working copy shared under §5, **the coordinating session makes these changes**, but the session that is changing code writes its own part's row and line and what follows from them".
- The command files do not know the exception: register-story 93 orders the session to write the row itself, specify 104 and sandbox 44 permit it. They link to the core for the row and line.
- **Example:** a document session specifies part 003 in a shared copy. Before, it set the row to `In Progress` in the same invocation. Now it must leave the row and tell the coordinating session; until that session writes, the hub reads `Not Started`.

### 94. CHANGED IN MEANING
- **Old 349 (still in core 308):** "When multiple builders concurrently modify the same local repository, **each** builder must operate in a separate Git worktree and on a separate development branch." Old 350-351: only read-only agents are exempt; otherwise "development must proceed sequentially".
- **core 309:** "Sessions that only prepare documents of different Stories may share one working copy, also with the one session that is changing code".
- This takes a case out of the old rule, if "builder" includes a session that writes documents in the repository. The old text knew only one exemption, for read-only agents. Core 308 and 311 do not mention the new one.
- **Example:** one session implements part 001 while another writes the plan of part 002 in the same folder. By the old text the second needed its own worktree or had to wait; now both work in one copy.

### 95. CHANGED IN MEANING (a condition lost)
- **Old 465:** "confirmed intent **not established as implemented** is shown under `Confirmed intent (Product Owner, not established as implemented)` **with its implementation status**".
- **core 363:** "Only the Product Owner changes or retracts intent, **which is shown under** `Confirmed intent (Product Owner, not established as implemented)`."
- The core now says that all intent stands under this heading. Migrate 206 still has the old rule, so the two also contradict each other: confirmed intent that is implemented is not shown there.
- **Example:** a business rule confirmed by the Product Owner and implemented stands in ordinary text. `/rdd-reconcile` finds that the code has changed. Because the rule is not under the heading, the agent takes it for no intent and changes it to match the code, without asking.
- A wording without the loss: "... intent; confirmed intent not established as implemented is shown under `...` with its implementation status."

### 96. CONTRADICTION (weak)
- **core 309:** "each writes only in its own Story's folder, and **shared files, new numbers** and commits go through one coordinating session".
- Against specify 33-35 and register-story 22, 71 (the session itself allocates the number and adds the row to the Version Control Hub) and specify 71, plan 34, sandbox 52 (the session registers new Issues in the version's registry). None of them names the case of a shared copy; register-story 14 knows only the Orchestrator of distributed development.
- The core rule is the special one and can be followed together with the commands, but core 7 says that the detailed steps are only in the Skill.
- **Example:** two document sessions in one copy run `/rdd-specify` for new Stories at the same time and follow the Skill. Both take number 009.

## Looked at, not counted

- Old 16 "defect correction within Story implementation or **another established workflow**" now stands only in the form of old 292, "another established **development or testing** workflow". No case found in which this changes anything: the migration forbids corrections itself (migrate 155).
- core 289 names only deployment; "and external verification" is in reconcile-fix 20.
- core 357 names four of the Product Owner's approvals; the full list is in migrate 229.
- core 362 "While it exists": after the added sentence "it" still can only mean the lock.
- superstory 25 starts sessions for the parts, superstory 76 forbids to "start an implementation". Read together: the coordinating session starts sessions, not implementations.

## Unchanged earlier findings

1-21, 23, 24, 29, 31-34, 35-71, 77, 79, 80, 81, 84, 89 (71 numbers).

Settled over all rounds: 22, 25-28, 30, 72-76, 78, 82, 83, 85-88, 90 (19 numbers).

## Unchecked

Nothing inside the given files. AGENTS.md, TEST_METHODOLOGY.md, PRODUCT_METHODOLOGY.md and the preparation document were not opened.

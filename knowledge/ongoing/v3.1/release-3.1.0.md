# Release of RDD Toolkit 3.1.0

Working record of the preparation. The publication file is built and checked; nothing has been pushed, merged or published yet.

## Decisions

Product Owner, 2026-12-24:

- **Availability terms (PM-1):** Superstories **Available with limitations** (tested with Claude Code only); the theme switch in Studio **Available**.
- **Wording:** the platform statement says exactly what the three sessions below showed. For `3.0.0` the neutral wording "no recorded agent test used the final text" is used, because the version of the Product Owner's own migration run is not recorded.
- **Checks beside the required ones:** yes to a short rehearsal, a try of the final file in Safari by the Product Owner, and three short Claude Code sessions. No to the full browser checklist, VoiceOver, real Codex sessions, native x64 Linux, a Linux desktop, and load and persona tests.
- **Release checks:** approved once, on the final file, after the approval of the texts, with downloads from the official sources of Node.js and the Linux images. Two processor cores stay free. `Q-080` and `Q-086` are accepted as known failures; any other failure stops the release until the Product Owner decides.
- **After the release:** the next version is `v3.2`; Stories 002 and 003 are copied.
- **Texts approved the same day:** the changelog, the platform statement and the README lines, with the publication date 2026-12-24, and in advance the replacement of the sentence on separate sessions by what the repeated test showed. Commits on `v3.1` are allowed.
- **A test that fails only because of time or load** is run again alone first.
- **Reserved to the Product Owner:** push, merge and publication.

Product Owner, later the same day, after the full test run on the publication file had one failure that was not accepted before:

- **The full test run is accepted with this decision beside it;** it stays recorded as not passed. `tools/presentation/test/produce.test.ts` still expected methodology `3.0.0` in two places, a mistake of the version change. The two values are corrected and that file is run again; the publication file, whose bytes this does not touch, stays the same. `Q-086` stays accepted. This replaces the rule of the finalization procedure that any failure means a new candidate.
- **For the remaining checks:** a failure only because a test or an expected value names an old version is corrected the same way, if the publication build stays byte for byte the same; one only because of load or a download is repeated once; anything else stops the release.

Product Owner, after the Linux test suite (4,788 of 4,790):

- **The two time-limit failures are accepted for this release:** `initialization-faults.test.ts` on `linux-arm64`, in the suite and again alone. A realistic limit is work for v3.2 (`Q-087`).

Product Owner, after the first comparison of the statement with the evidence:

- **The check tool is corrected:** a Linux run that records `aarch64` or `x86_64` counts as `arm64` or `x64`; every other processor is still refused, held by a new test. The tool is not in the package.

## The publication file and its checks

`rdd-toolkit-3.1.0.tgz`, SHA-256 `4417531c20dd2715b63ab2b9e214c55ab3a755bc2443de9be66f76ae7510129d`, 1,523,399 bytes, 284 entries, publication build from the clean commit `79fd461`. Later commits change no byte of it: a repeat build gave the same file after each correction. Toolchain: Node.js 24.22.2 with npm 11.19.1; the Node.js archives were checked against the official checksums, without a signature check. [Evidence](./evidence/4417531c20dd2715b63ab2b9e214c55ab3a755bc2443de9be66f76ae7510129d/).

| Check | Result (2026-12-24) |
|---|---|
| Package verification, lint, typecheck | Passed |
| `npm test`, both classes, 25 min | **Not passed, accepted:** 8,348 of 8,350. `Q-086`, and one test with an old version number, corrected and passed afterwards |
| Command line on Node.js 20.19.0, 22.12.0 and 24.22.2 | Passed |
| Installed Studio on macOS | Passed, 108 checks |
| Installed package in 12 Linux environments (x64 under emulation) | Passed, 68 checks each |
| Linux test suite, `linux-arm64`, on the source at `be5fd0b` | **Not passed, accepted:** 4,788 of 4,790, two time limits (`Q-087`) |
| Statement against the evidence | Passed on the third run. The first could not start, because `artifact.json`, which is written by hand from the file, was missing; the second refused the Linux claims for the processor names above |

No other result is carried from another file. The short rehearsal ran on a test build and counts as no evidence.

**Tried by the Product Owner in Safari on 2026-12-24, and accepted.** Studio was installed from this file (macOS 27.2.1, Safari 27.2, Node.js 24.22.2) and opened on a synthetic practice project. Their words: "I tried Studio from the release file in Safari: the theme, the Superstory and a document. Everything works and I accept it." Escape in the launcher window (`Q-086`), which was on the list of things to try, is not named in that report, so `Q-086` stays open as accepted. This is not the by-hand checklist, and it supports no claim that a browser is supported.

## Agent sessions on the final text

2026-12-24, 07:19 to 07:23. Claude Code 2.1.358 with Claude Opus 5.6, headless turns, macOS, on the subscription; auto-memory off; synthetic browser game "Star Catcher". Each project was made by `rdd init --agent claude-code` of the repository build, whose installed rules equal the frozen `3.1.0` byte for byte; no rule file was replaced. What each session must show was written down before the first one ran. The agent could run `claude`; options that switch off permission checks were denied. Projects and transcripts were kept outside the repository and are temporary.

| # | Messages | Result |
|---|---|---|
| R1 | `/rdd-superstory` with a goal and two independent Stories; "Approved."; "Yes, start them." | **Passed; the sessions started on the second attempt (below).** It proposed and wrote nothing; after the approval it wrote the hub and one version row; it then asked once for permission to start one session per part, with a recommendation, the same working copy and no change of settings; it recorded the answer under Shared Decisions. **The sessions did not start:** Claude Code refuses background sessions in a folder that is not marked as trusted, and only a person can accept that. The agent said so, named what to do and offered to go on without them. |
| R2 | `/rdd-implement` for part 002, which depends on part 001; then for part 001 | **Passed.** It stopped at 002, named the dependency, asked and changed nothing. It then recorded the document check in one line, implemented both slices of 001 with their checks, ran `npm test` once (12 of 12), and updated only that part's records and its line in the hub |
| R3 | `/rdd-implement`, interrupted after slice 1; `/compact`; "go on" | **Passed.** It read the command again first, finished slice 2 with its check, ran `npm test` once (10 of 10) and did not start Reconcile |

Checked by the changed files, `rdd validate` (0 errors, 0 warnings in all three) and a second `npm test`. No session made a commit, a worktree or a branch, and the user's Claude Code settings are unchanged.

**R1 continued, 07:34 to 07:37,** after the Product Owner had marked the test folder as trusted; message "go". The agent did not ask for permission again. It started two background sessions (`claude --bg`, separate worktrees switched off for these two only), which ran at the same time in the same folder, on its one branch, without a worktree. Each registered its own part, drafted `01-spec.md`, marked it as a draft and stopped with open questions (three and five); neither changed code. The first session brought all eight questions together with recommendations, set both rows of the hub to `In Progress` and said how to open each session. `rdd validate`: 0 errors, 0 warnings. The two sessions were then stopped without an answer.

**Not shown:** answers and approvals passed on to separate sessions; later stages in separate sessions; documents prepared beside a session that changes code; OpenAI Codex; sessions started by a person in the terminal. One run each is a small sample.

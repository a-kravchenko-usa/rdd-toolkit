# Experimental evidence: preservation and cleanup proposal

Prepared 2026-12-16 at the Product Owner's direction. **This is a proposal. Nothing has been deleted, moved, signed out or stopped.** Every step under [Proposed steps](#proposed-steps) waits for a separate approval.

## Where things are now

Everything is in place, outside this repository, in `~/rdd-codex-verify/` (about 690 MB) and `~/rdd-studio-review/` (about 1 MB).

Two non-destructive things were done while preparing this:

- 14 files needed to reproduce the verification were copied out of a temporary folder that a reboot can clear, into `~/rdd-codex-verify/preserved-from-temporary/`.
- A SHA-256 manifest of everything proposed for keeping was written to `~/rdd-codex-verify/MANIFEST-2026-12-16.sha256`: 1,084 files, 22.9 MB. It excludes credentials, agent profiles and `node_modules`.

## The five categories

Paths are relative to `~/rdd-codex-verify/` unless they start with `~`.

### 1. Session records and experimental logs

| | |
|---|---|
| **Paths** | `g3b/evidence/`, `g3/evidence/` (except `synced-skills-removed-from-test-profile/`, see category 4), `evidence/`, `codex-home/sessions/`, `preserved-from-temporary/*.txt` |
| **Contents** | The agents' own session records for every acceptance run, terminal logs, state snapshots at each stage boundary, approval logs, results of the earlier compatibility experiments |
| **Size** | About 27 MB |
| **Value** | High. This is the primary evidence, and it cannot be recreated |
| **Proposal** | **Keep. Private.** |

Two things in here make it unsuitable for sharing as it is:

- **The two Codex records of the repeat runs contain the full list of processes that were running on this Mac**, with their command lines. That is the output of the two approved `ps` requests. Each record exists twice, under `codex-home/sessions/` and `g3b/evidence/records/`.
- **Some Claude Code records contain the account's email address**, under `g3/evidence/records/` and `g3b/evidence/records/`.

They also contain home-directory paths and the macOS user name throughout.

### 2. Test project artifacts

| | |
|---|---|
| **Paths** | `g3b/projects/` without `node_modules/`, `g3b/origins/`, `g3/projects/`, `projects/`, `~/rdd-studio-review/projects/` |
| **Contents** | The projects the agents worked in, as they left them: Stories, specs, plans, code, tests, generated test reports, Fundamental before and after |
| **Size** | About 5 MB |
| **Value** | High. `g3b/projects/r1-lifecycle` and `g3b/projects/handoff-1`, `-2`, `-3` are the clearest demonstration of the product, and the best raw material for marketing |
| **Proposal** | **Keep.** Do not edit them: the test reports in them are evidence, including the two timestamps discussed in [Q-031](../../ISSUES.md) |

### 3. Reproducible verification evidence

| | |
|---|---|
| **Paths** | `g3b/verify.py`, `g3b/fixture-src/`, `g3b/*.py`, `g3b/*.sh`, `g3b/gitconfig`, `g3/*.py`, `g3/*.sh`, `g3/build/`, `run/`, `preserved-from-temporary/*.py`, `MANIFEST-2026-12-16.sha256`, `~/rdd-studio-review/studio.sh`, `~/rdd-studio-review/bin/` |
| **Contents** | The scripts that built the test projects, drove the sessions and ran the 94 checks, the test reporter with its 26 conformance checks, and the exact package under test (`e0ad915f…0244`) |
| **Size** | About 1.5 MB |
| **Value** | High for regression work: the same experiment can be repeated on a new Codex version |
| **Proposal** | **Keep.** |

### 4. Authentication credentials and temporary agent profiles

| | |
|---|---|
| **Credentials** | `codex-home/auth.json` (a live ChatGPT sign-in). The test Claude Code sign-in, which is in the macOS Keychain and not in a file |
| **Also contains token-shaped strings** | `codex-home/logs_2.sqlite`, Codex's log database. **It is easy to miss: an archive made as "everything except `auth.json`" would include it** |
| **Contains account data** | `g3/claude-home/` including its `backups/` (account email and identifiers), `g3/evidence/synced-skills-removed-from-test-profile/` (Skills that Claude Code synced from the personal claude.ai account) |
| **Other profile state** | The rest of `codex-home/` except `sessions/`, including `shell_snapshots/`, which can hold environment variables, and `config.toml` with the test folders' trust entries |
| **Size** | About 100 MB without the Codex binaries counted under category 5 |
| **Value** | None as evidence |
| **Proposal** | **Never include in an archive.** Sign out, then delete, on approval |

### 5. Disposable runtime files

| | |
|---|---|
| **Paths** | `codex-home/packages/` (447 MB of Codex binaries), `codex-home/plugins/`, `codex-home/cache/`, `codex-home/tmp/`, `g3/toolkit/` (reinstallable from `g3/build/`), `node_modules/` inside `g3b/projects/` (copies of TypeScript), `~/rdd-studio-review/home/` |
| **Also** | Two Codex background-server processes, started from `codex-home/` during the early experiments, which may still be running |
| **Size** | About 595 MB, most of the total |
| **Value** | None |
| **Proposal** | **Delete on approval.** Nothing here is needed to read or reproduce the evidence |

## Proposed steps

Each is separate. Approving one does not approve the next.

| Step | Action | Reversible? | Recommendation |
|---|---|---|---|
| A | Copy categories 1, 2 and 3 to `~/rdd-evidence/2026-12-codex-integration/`, **by an explicit list of paths to include** (never "everything except"), and verify the copy against the manifest | Yes. It only creates a copy | **Do this first.** Then put that folder in whatever you use for backups: today the evidence exists once, on this disk |
| B | Sign out the two test logins | Yes, by signing in again | Do it when no further acceptance runs are planned. If you want to test a new Codex version soon, wait |
| C | Stop the two experimental Codex background processes, by process id, and no others | Yes | Do it with B |
| D | Delete category 5 | **No**, though everything in it can be downloaded or rebuilt | Safe after A. Frees about 595 MB |
| E | Delete category 4 | **No** | After B |
| F | Delete the original copies of categories 1, 2 and 3 | **No** | **Not recommended.** They are 30 MB |

## Before anything is used publicly

The archive from step A is a private archive. Material for a blog post, a video or the website needs its own pass over the specific excerpt being published: remove the process lists, the account email, home paths and the user name, and check what the excerpt claims against the [acceptance report](./04-g3-final-acceptance-report.md), including its stated prerequisites and limitations. The safest source for public material is category 2, the project artifacts, and not the session records.

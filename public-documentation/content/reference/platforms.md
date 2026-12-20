This page is the one place where the Documentation states what RDD Toolkit supports, what it does not, and how far each part has been verified. Other pages summarize a status in a sentence and link here.

It describes methodology 2.2.0 and RDD Toolkit as examined for this Documentation. RDD Toolkit has not been published: there is no public release, and the Toolkit reports its version as `0.0.0`. Verification results refer to the Toolkit's last verified development package, checked in December 2026, unless a statement says otherwise; these pages call it the verified package. It is a development package, not a released one. A capability that the Toolkit's development state already has, but that is not part of the verified package and has not yet been verified in a released package, is **In development**.

## Availability terms {#availability}

The status of each capability is stated with one of five terms. They mean:

| Term | Meaning |
|---|---|
| **Available** | Part of RDD Toolkit or the methodology as documented, and verified for the platforms listed on this page |
| **Available with limitations** | Usable as documented, with stated limits on where it runs, what it does or how far it has been verified |
| **Experimental** | Included, but its acceptance is unfinished or a required verification has failed. This Documentation explains it and gives no runnable instructions for it |
| **In development** | Being built, or present in the Toolkit's development state but not yet verified in a released package. Not currently documented as available for general use. This Documentation describes what exists and what has been verified, without providing usage instructions |
| **Not available** | Not part of RDD Toolkit or the methodology as documented |

A page or section about a capability that is not *Available* states its term at the start.

Operating systems and Node.js versions are not capabilities. They are described below by what was verified and by what the Toolkit declares as supported.

## Summary {#summary}

| Capability | Status | Details |
|---|---|---|
| Installing RDD Toolkit from a public package registry | **Not available** | The package has not been published. See [Installation](/docs/getting-started/installation/) |
| `rdd init`, `rdd validate` and `rdd update` | **Available** | See [CLI commands](/docs/reference/cli/) |
| Adopting a project that already follows RDD (`rdd adopt`) | **Available** | Only when at least one governing document is identical to the bundled methodology 2.2.0 |
| `rdd agents` and `rdd agent` with Claude Code | **Available** | See [AI agents](#agents) |
| The Claude Code integration | **Available** | The supported agent of the verified package. Whether Claude Code loads the project's instructions can depend on the environment: see [Known limitations](#limitations) |
| Record-format warnings in `rdd validate` | **Available** | For projects on methodology 2.2.0. See [Record formats](/docs/reference/records/#warnings) |
| RDD Studio | **Available with limitations** | macOS only, terminals on Apple silicon only, no browser claimed as supported. See [RDD Studio](#studio) |
| Migrating an existing project's accumulated knowledge into RDD (Story 000) | **Experimental** | See [Experimental](#experimental) |
| Adding an agent integration to an initialized project | **In development** | See [In development](#in-development) |
| Methodology 2.3.0 and the agent command `/rdd-rename-version`, with Studio's Rename Version control | **In development** | The Toolkit's development state bundles methodology 2.3.0, which adds one agent command, `/rdd-rename-version`, for renaming a version that is in development (14 agent commands in all, against the 13 of methodology 2.2.0, which this Documentation describes); Studio's pencil beside the rocket's version name sends it. It was checked during development with a real Claude Code only, in disposable test projects, and not with a real Codex and not from a verified package. It is not part of any version you can use: no released Toolkit installs methodology 2.3.0, and an existing project reaches it only through `rdd update` from a Toolkit that bundles it. See [Rename a version in development](/docs/guides/versions/#rename) |
| The OpenAI Codex integration | **In development** | See [In development](#in-development) |
| Dropping an image on an agent's terminal in Studio | **In development** | See [In development](#in-development) |
| Agents other than Claude Code and OpenAI Codex | **Not available** | See [Not available](#not-available) |

## Operating systems {#os}

macOS on Apple silicon is the primary platform.

| Operating system | Command line | RDD Studio |
|---|---|---|
| macOS on Apple silicon (arm64) | Verified on macOS 27.2.1 with Node.js 20.19.0, 22.12.0 and 24.22.2 | Runs. Verified with Node.js 24.22.2 only |
| macOS on Intel (x64) | Not verified | Not verified. Terminals are unavailable |
| Linux | Verified in Debian 12 (aarch64) containers with the same three Node.js versions. Linux is **not declared a supported platform** | Refuses to start |
| Windows | Not supported and not verified | Refuses to start |

The Linux runs cover the command line only, in isolated containers on Apple silicon. No other distribution, architecture or container runtime was verified.

## Node.js {#node}

The Toolkit declares the Node.js range `^20.19.0 || >=22.12.0`.

- The command line was verified with Node.js 20.19.0, 22.12.0 and 24.22.2.
- RDD Studio was verified with Node.js 24.22.2 only.
- Every other version inside the declared range is unverified.

The requirements are listed on [Installation](/docs/getting-started/installation/#requirements).

## AI agents {#agents}

**Claude Code is the supported AI agent of the verified package.** Its integration is **Available**. What it installs, and what it needs, is on [Agent integrations](/docs/reference/agent-integrations/).

- Claude Code must be installed for `rdd agents` and `rdd agent`. `rdd agent` and the commands Studio sends to an agent use your existing Claude Code login, which the Toolkit does not check. `rdd init --agent claude-code` does not need Claude Code.
- The Toolkit enforces no minimum Claude Code version. The Toolkit's own agent commands were checked by hand with real Claude Code 2.1.97 and 2.1.337, on one macOS computer. The arguments Studio passes to Claude Code were checked by hand for a Skill's command (a test Skill, not one of the methodology's agent commands) given as the first prompt in a new and in a resumed conversation, `--session-id` then `--resume`, `--model haiku` and `sonnet`, and `--effort high` on a model that supports it: fully with 2.1.346, and with 2.1.96 only up to the new conversation's first model call. The efforts `low` (on Haiku), `medium` and `max`, and resuming after a forced end, were not exercised, and no command has been sent from the verified package to a real agent. See [Agent integrations](/docs/reference/agent-integrations/#limitations).
- Whether Claude Code loads the project's instructions can depend on the folder and the environment. This was observed, and is not explained, with an earlier `CLAUDE.md` that imported only `AGENTS.md`; with the current `CLAUDE.md`, which imports the four governing documents, loading has not been checked. See [Known limitations](#limitations).
- **The OpenAI Codex integration is In development**: see [In development](#in-development). Agents other than Claude Code and OpenAI Codex are **Not available**.

## RDD Studio {#studio}

RDD Studio is **Available with limitations**.

- **Operating system:** macOS only. On any other operating system `rdd studio` refuses to start.
- **Terminals:** Apple silicon only. Elsewhere they report themselves unavailable.
- **Node.js:** verified with 24.22.2 only.
- **Browsers:** no browser is claimed as supported. Studio's page was checked by hand only in part: in Safari, for an early development version only, and in Chrome 158 on the last verified package, where 7 of 11 checks passed as reported by the Product Owner and 4 were not checked. The package's own verification statement claims no browser. No automated check drives a browser, and no screen reader has been checked with Studio.
- **Verification of the package:** the last verified package passed all 108 of its installed Studio checks. Those checks did not drive a browser, and its commands reached a stand-in program, not a real agent. What terminal programs can print has been tested against Studio's server, not in a browser.

What Studio does not do is listed on [RDD Studio](/docs/studio/#status).

## Experimental {#experimental}

**Migrating an existing project's accumulated knowledge into RDD is Experimental.** The methodology includes an agent command for it, `/rdd-migrate`, and the Toolkit's repository includes a procedure for preparing a project for it. Their acceptance with a real agent is unfinished. A real agent failed the mandatory security verification of the migration's protected-file rule: it ran a recursive content search over a project without excluding the protected files. The rule's text was corrected afterwards, and the corrected rule shipped with methodology 2.2.0 has not been verified with a real agent. The Toolkit tracks this as its Release Blocker `RB-005`, which is open.

This Documentation describes migration conceptually and gives no runnable instructions for it. See [Bring an existing project](/docs/getting-started/existing-project/#status).

Adopting a project that already follows RDD is a different task, and it is **Available**: see [`rdd adopt`](/docs/reference/cli/#adopt).

## In development {#in-development}

| Capability | Status | What exists, and what was verified |
|---|---|---|
| The OpenAI Codex integration | **In development** | The Toolkit's development state supports OpenAI Codex as a second agent, beside Claude Code, with the same agent commands as Claude Code (13 in methodology 2.2.0, 14 in the development state's 2.3.0). It was checked during development against a real Codex, version 0.178.0 only, on macOS only, in small test projects and not from a verified package; resuming an ended Codex conversation from Studio is not supported (typing a command into a Codex terminal that Studio started, while it runs, is supported in the development state, but was checked only with a stand-in program). It is not part of any version you can use, and this Documentation does not describe how to use it |
| Dropping an image on an agent's terminal in Studio | **In development** | In the Toolkit's development state (Story v2.1/011), a terminal that a Studio command started with Claude Code or OpenAI Codex takes a dragged image: Studio stores a private copy outside the project and pastes only its location at the agent's prompt, never Enter. Checked: dragging a macOS screenshot thumbnail and a Finder file in Safari and in Chrome on a probe page (2026-12-19); disposable sessions of Claude Code 2.1.353 and Codex 0.178.0; and one run in the real Studio in which two images dropped on a Claude Code terminal were described correctly by the model (2026-12-20; browser not recorded). Not checked: Codex through Studio, a second browser, any other agent or system. It is not part of any version you can use. See [Giving an agent an image](/docs/studio/terminals/#images) |
| Adding an agent integration to an initialized project | **In development** | The Toolkit's development state adds or completes an integration of an initialized project. It is not part of any version you can use. Until it is, choose integrations when you run `rdd init` or `rdd adopt`; see [Agent integrations](/docs/reference/agent-integrations/#choosing) |

## Not available {#not-available}

| Capability | Status | What there is instead |
|---|---|---|
| Installing RDD Toolkit from a public package registry | **Not available** | The installation command and the package destination are published when the Toolkit is. See [Installation](/docs/getting-started/installation/) |
| Agents other than Claude Code and OpenAI Codex | **Not available** | Claude Code; OpenAI Codex is [In development](#in-development) |
| Moving a project to an earlier methodology version, or repairing files at the same version | **Not available** | `rdd update` only moves forward. See [`rdd update`](/docs/reference/cli/#update) |
| Adopting a project in which neither governing document is identical to the bundled methodology 2.2.0 | **Not available** | `rdd adopt` recognizes only governing documents identical to the bundled ones. See [Bring an existing project](/docs/getting-started/existing-project/#situations) |

## Known limitations {#limitations}

- **Instruction loading in Claude Code.** The Toolkit's checks observed loading only while `CLAUDE.md` imported `AGENTS.md` alone, in a single line: in one temporary folder, Claude Code loaded neither `AGENTS.md` nor the project's `CLAUDE.md`; in a folder under the home directory, with identical files, `AGENTS.md` was loaded. The cause is not established. With the current `CLAUDE.md`, which imports the four governing documents, loading has not been checked. The Toolkit tracks this as its Issue `Q-003`. See [Agent integrations](/docs/reference/agent-integrations/#limitations).
- **Hard links.** The commands that write (`init`, `adopt`, `update`) need a file system that supports hard links. On FAT or exFAT the write fails with a reported reason, and nothing partial is left.
- **The first version of a new project.** `rdd init` registers `v1` in a new, empty folder. This was verified with the Toolkit's development build on macOS with Node.js 24.22.2, not with an installed package.
- **Record formats.** `rdd validate` checks records only for projects on methodology 2.2.0. A project on 2.0.0 or 2.1.0 gets no record warnings, and Studio shows no recorded states for it, until `rdd update` brings it to 2.2.0. The record checks were verified with prepared test projects; no real agent has yet written records under methodology 2.2.0.
- **Verification scope.** Results apply to the versions listed on this page. The installed package was not verified on any other Node.js version, npm version, operating system or architecture.

## Methodology version {#methodology-version}

This Documentation describes **methodology 2.2.0**, the version bundled with RDD Toolkit as examined for it. In the Toolkit's development state the bundled methodology is 2.3.0, which no released Toolkit installs; see [Rename a version in development](/docs/guides/versions/#rename).

- The methodology version and the Toolkit version are independent. The Toolkit, which has no published release, reports `0.0.0`.
- Each project records the methodology version it uses in its manifest. See [Project structure](/docs/reference/project-structure/#rdd).
- A project changes methodology version only through a confirmed `rdd update`. Installing or upgrading the Toolkit never changes a project.

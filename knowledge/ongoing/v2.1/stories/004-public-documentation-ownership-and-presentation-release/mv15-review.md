# MV-15 review report: availability statements of the Documentation (for the Product Owner)

Story v3/004, slice 10 (MV-15). Prepared 2026-12-16. Content: Documentation `1.1.0` as committed in `presentation-2` and carried byte for byte into `presentation-3` (identical to `public-documentation/content/` at `HEAD`). Excerpts are quoted exactly; locations are `content/<file>:<line>`. **The review itself is the Product Owner's; this report does not mark MV-15 passed.**

## 0. How to read the statuses

`reference/platforms.md:3`:

> RDD Toolkit has not been published: there is no public release, and the Toolkit reports its version as `0.0.0`. Verification results refer to the Toolkit's last verified development package, checked in December 2026, unless a statement says otherwise; these pages call it the verified package. It is a development package, not a released one. A capability that the Toolkit's development state already has, but that is not part of the verified package and has not yet been verified in a released package, is **In development**.

So **Available** and **Available with limitations** mean *verified in the last verified development package*, **not** released product availability: no released package exists. Installation stays **Not available**.

## 1. The availability terms

`reference/platforms.md:11–15` (table):

> | **Available** | Part of RDD Toolkit or the methodology as documented, and verified for the platforms listed on this page |
> | **Available with limitations** | Usable as documented, with stated limits on where it runs, what it does or how far it has been verified |
> | **Experimental** | Included, but its acceptance is unfinished or a required verification has failed. This Documentation explains it and gives no runnable instructions for it |
> | **In development** | Being built, or present in the Toolkit's development state but not yet verified in a released package. Not currently documented as available for general use. This Documentation describes what exists and what has been verified, without providing usage instructions |
> | **Not available** | Not part of RDD Toolkit or the methodology as documented |

## 2. Available and Available with limitations

`reference/platforms.md:21–35` (Summary, status column):

| Capability | Status | Detail quoted |
|---|---|---|
| `rdd init`, `rdd validate` and `rdd update` | **Available** | "See CLI commands" |
| Adopting a project that already follows RDD (`rdd adopt`) | **Available** | "Only when at least one governing document is identical to the bundled methodology 2.2.0" |
| `rdd agents` and `rdd agent` with Claude Code | **Available** | — |
| The Claude Code integration | **Available** | "The supported agent of the verified package. Whether Claude Code loads the project's instructions can depend on the environment" |
| Record-format warnings in `rdd validate` | **Available** | "For projects on methodology 2.2.0" |
| RDD Studio | **Available with limitations** | "macOS only, terminals on Apple silicon only, no browser claimed as supported" |

`reference/platforms.md:71–78`: "RDD Studio is **Available with limitations**" … "no browser is claimed as supported" … "the last verified package passed all 108 of its installed Studio checks. Those checks did not drive a browser, and its commands reached a stand-in program, not a real agent."

## 3. In development

`reference/platforms.md:89–94`:

> | The OpenAI Codex integration | **In development** | The Toolkit's development state supports OpenAI Codex as a second agent, beside Claude Code, with the same 13 agent commands. It was checked during development against a real Codex, version 0.178.0 only, on macOS only, in small test projects and not from a verified package; continuing a Codex conversation from Studio is not supported. It is not part of any version you can use, and this Documentation does not describe how to use it |
> | Adding an agent integration to an initialized project | **In development** | The Toolkit's development state adds or completes an integration of an initialized project. It is not part of any version you can use. Until it is, choose integrations when you run `rdd init` or `rdd adopt`; see Agent integrations |

No page gives a command, id or procedure for either capability: `reference/agent-integrations.md:8` lists "| OpenAI Codex | — | — | **In development** |", with no integration id or program.

## 4. Experimental

`reference/platforms.md:81–85`:

> **Migrating an existing project's accumulated knowledge into RDD is Experimental.** … A real agent failed the mandatory security verification of the migration's protected-file rule … The Toolkit tracks this as its Release Blocker `RB-005`, which is open.
>
> This Documentation describes migration conceptually and gives no runnable instructions for it.

Also marked **Experimental** wherever migration appears: `getting-started/index.md:29`, `getting-started/existing-project.md:12, 44, 81`, `concepts/roles.md:47`, `concepts/versions.md:62`, `reference/glossary.md:46, 79`, `reference/project-structure.md:166`, `reference/records.md:132`, `reference/skills.md:28, 304, 311` ("This Documentation gives no invocation for `/rdd-migrate` while the Toolkit's Release Blocker `RB-005` is open").

## 5. Not available

`reference/platforms.md:96–101`:

> | Installing RDD Toolkit from a public package registry | **Not available** | The installation command and the package destination are published when the Toolkit is |
> | Agents other than Claude Code and OpenAI Codex | **Not available** | Claude Code; OpenAI Codex is In development |
> | Moving a project to an earlier methodology version, or repairing files at the same version | **Not available** | `rdd update` only moves forward |
> | Adopting a project in which neither governing document is identical to the bundled methodology 2.2.0 | **Not available** | `rdd adopt` recognizes only governing documents identical to the bundled ones |

## 6. OpenAI Codex, everywhere it appears

| Location | Excerpt |
|---|---|
| `reference/platforms.md:34` | "The OpenAI Codex integration \| **In development**" |
| `reference/platforms.md:67` | "**The OpenAI Codex integration is In development** … Agents other than Claude Code and OpenAI Codex are **Not available**." |
| `reference/agent-integrations.md:11` | "Claude Code is the supported agent of the verified package; the OpenAI Codex integration is **In development**." |
| `reference/cli.md:67` | "In the verified package the only id is `claude-code`; the OpenAI Codex integration is In development" |
| `reference/glossary.md:99` | "The verified package has one, the Claude Code integration; an OpenAI Codex integration is **In development**" |
| `introduction/why-rdd.md:45` | "RDD Toolkit supports one agent integration, Claude Code; a second, for OpenAI Codex, is **In development**." |
| `getting-started/index.md:10` | "Claude Code is the supported AI agent (an OpenAI Codex integration is in development)" |
| `guides/ai-agents.md:3` | "Claude Code is the supported agent; an OpenAI Codex integration is **In development**." |
| `studio/index.md:122, 132` | "In the verified package, Claude Code is the only agent Studio can send commands to; sending commands to OpenAI Codex is **In development**." / "run any agent other than Claude Code (OpenAI Codex is in development)" |

No page describes a Codex command, file layout or procedure.

## 7. Adding an agent integration to an initialized project

| Location | Excerpt |
|---|---|
| `reference/platforms.md:33, 94` | **In development** (§3 above) |
| `reference/agent-integrations.md:48` | "After that, in the verified package, the choice is fixed: `rdd init --agent` and `rdd adopt --agent` refuse an initialized project … Adding an integration to an initialized project is In development." |
| `reference/agent-integrations.md:89` | "… in the verified package, an integration cannot be added afterwards" |
| `reference/cli.md:107` | "adding an agent integration to it is not part of the verified package, and is In development" |
| `reference/troubleshooting.md:156` | "Adding an agent integration to an initialized project is not part of the verified package; it is **In development**" |
| `getting-started/existing-project.md:38` | "Without the integration, it cannot be added to the project later with the verified package (adding one is **In development**)." |
| **`reference/troubleshooting.md:654`** | **"A project whose manifest does not record the Claude Code integration cannot gain it later; see Adding an integration is refused."** — see finding MV15-F1 |

## 8. Installation

`getting-started/installation.md:1–4`:

> [!WARNING]
> Installation is not yet publicly available. RDD Toolkit has not been published, so there is nothing to install from a package registry today. This page lists what the Toolkit requires and what its package contains, and shows no installation command.
>
> Installing RDD Toolkit from a public package registry is **Not available**.

Enforced by test: GT-D1's availability guard finds no installation command in any page and no fenced block on this page.

## 9. Existing-project migration restrictions

`getting-started/existing-project.md:1–2`:

> [!WARNING]
> Migrating an existing project's accumulated knowledge into RDD is currently experimental. A Release Blocker of RDD Toolkit that concerns it, `RB-005`, is still open, so this page gives no migration or preparation instructions. Adopting a project that already follows RDD is a different task, and it is available.

`getting-started/existing-project.md:86`: "This Documentation therefore makes no claim that a migration keeps an agent away from files that can hold secrets, and gives no runnable migration or preparation instructions while `RB-005` is open." Enforced by GT-D1 (the callouts, "is still open", no fenced block).

## 10. Statements affected by the open Release Blockers

| Blocker | Statements |
|---|---|
| **`RB-005`** (migration's mandatory security verification) | §4 and §9 above; `reference/skills.md:304` |
| **`RB-004`** (hostile terminal output never verified in a browser) | `studio/index.md:109`: "What a program prints cannot run script in the page or open a window, by the way the page is built. This was tested against Studio's server with hostile output, but not in a browser; the Toolkit tracks that check as its Release Blocker `RB-004`, which is open." Also `reference/platforms.md:77`: "What terminal programs can print has been tested against Studio's server, not in a browser." |
| **`RB-003`** (installed Studio's recorded states and New Story/Release, tied to a bundled methodology without record contracts) | **Not named on any page.** The related statements: `reference/platforms.md:110` "`rdd validate` checks records only for projects on methodology 2.2.0. A project on 2.0.0 or 2.1.0 gets no record warnings, and Studio shows no recorded states for it, until `rdd update` brings it to 2.2.0. The record checks were verified with prepared test projects; no real agent has yet written records under methodology 2.2.0."; `studio/visual-world.md:106` (the same rule for the visual world); the Summary row "Record-format warnings in `rdd validate` \| **Available** \| For projects on methodology 2.2.0". The verified package bundles methodology 2.2.0 |

## 11. Findings for the Product Owner's review

- **MV15-F1 (wording consistency, not an over-claim).** `reference/troubleshooting.md:654` states without the approved qualifier that a project without the Claude Code integration "cannot gain it later". It is accurate for the verified package and does **not** present planned functionality as available (it understates the development state), but unlike the other add-an-integration statements it does not say "with the verified package" or point to **In development**. The currency assessment's statement search (§5.1) did not catch this phrasing; this is a further instance of the semantic-review limitation recorded in its §8.2. `presentation-2` and `presentation-3` are immutable, so a correction is possible only in a later Documentation release with a new public-presentation approval. Options: (a) accept as is, recorded; (b) correct it in the update that Reconcile's final currency verification may produce (F2), or in a later release. **Recommendation: (b)**, because the next content change already requires a new release, and the sentence then takes the approved W-4 form; until then, the published content stays accurate for the verified package.
- **MV15-F2 (for awareness).** `RB-003` is not named on any page. The statements related to its subject are scoped to methodology 2.2.0, which the verified package bundles, and say what was not verified with a real agent. Whether a statement about `RB-003` belongs on the Platforms page is the Product Owner's decision; nothing presents the blocked behavior as available.

## 12. What the review is asked to confirm

That no planned or experimental functionality is represented as currently available: OpenAI Codex and adding an integration are **In development** with no instructions; migration is **Experimental** with no runnable instructions; installation is **Not available** with no command; every **Available** status refers to the verified development package, which the Platforms page says is not a released package.

## 13. The Product Owner's disposition (2026-12-16)

- **MV-15 accepted**, "subject to the explicitly recorded correction obligation below."
- **MV15-F1 — correction obligation for Reconcile.** "Correct the outdated troubleshooting statement during Reconcile's final Documentation currency assessment. Qualify the statement according to the verified development package and the existing approved In-development status of additional-agent-integration functionality. Do not introduce new usage instructions or change the approved availability classification." "Because this correction changes Documentation content, the resulting artifact requires a new version, the applicable presentation release process, and a separate public-presentation approval. Do not silently defer this correction beyond Reconcile." `presentation-1`, `presentation-2` and `presentation-3` stay unchanged.
- **MV15-F2 — accepted as a documented limitation.** "Preserve RB-003 and all associated verification restrictions. No requirement to expose internal Release Blocker identifiers in public Documentation is introduced."

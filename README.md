# RDD Toolkit

CLI and visual Studio for Reconciliation-Driven Development (RDD).

> Status: workspace scaffold only. No product functionality yet.

## Layout

| Path | Purpose |
|------|---------|
| `apps/cli` | The `rdd` command-line interface |
| `apps/studio` | Local Studio application |
| `apps/sandbox` | Independent React/Vite visual experiments (mock data only; never distributed) |
| `packages/core` | Logic shared by CLI and Studio |
| `packages/methodology` | Bundled methodology resources |
| `packages/agents` | AI agent adapters |
| `packages/schemas` | Shared schemas |

## Requirements

Node.js `^20.19.0 || >=22.12.0` and npm 11.

## Commands

```bash
npm install
npm run build
npm run lint
npm run typecheck
npm run test
npm run prepush   # quick gate: typecheck, lint and a fast unit-test subset (about 20 s)
```

`npm install` also activates the quick gate as this clone's Git `pre-push` hook (`npm run hooks:install` does it alone; a push can skip it knowingly with `git push --no-verify`). The gate is development infrastructure of this repository only; see [tests/README.md](tests/README.md).

Tasks run through [Turborepo](https://turborepo.dev). Use `npx turbo run <task> --filter=<workspace>` for one package.

## Visual playground

`apps/sandbox` is an independent playground for visual experiments on Studio, with mock data only (not a Story and not a
formal Sandbox stage). To launch it locally, from the repository root:

```bash
npm run dev -w @rdd-toolkit/sandbox
```

Then open <http://127.0.0.1:5173/>. How it is organized and how to add an experiment: [apps/sandbox/README.md](apps/sandbox/README.md).

## RDD Methodology

RDD is a structured, knowledge-driven methodology for AI-assisted software development. It establishes a consistent framework for collaboration between human decision-makers and AI agents throughout the software development lifecycle.

The methodology is designed to be project-independent, technology-agnostic, and compatible with different AI agents and development environments.

### Core Principles

- **Human Authority** — the Product Owner retains control over product decisions, requirements, approvals, and strategic direction.
- **Knowledge-Driven Development** — AI agents operate on structured, persistent project knowledge rather than relying on conversational history.
- **Progressive Context Loading** — agents acquire relevant knowledge incrementally through hierarchical tags and contextual references, reducing unnecessary token consumption.
- **Controlled Development Lifecycle** — every substantial feature follows a structured Story lifecycle with explicit responsibilities, artifacts, and approval gates.
- **Evidence-Based Verification** — implementation progress and completion are supported by actual verification results rather than assumptions.
- **Continuous Knowledge Reconciliation** — verified implementation outcomes are consolidated into the project's permanent knowledge base.
- **Product Independence** — universal development rules remain separate from project-specific requirements and technological decisions.

### Knowledge Architecture

RDD separates project knowledge into two complementary layers:

| Layer | Purpose |
|---|---|
| **Fundamental** | The authoritative knowledge base describing the current verified state of the project. |
| **Ongoing** | Version-specific Stories, requirements, plans, decisions, research, implementation progress, and historical evidence. |

Fundamental represents what the project currently is. Ongoing represents how the project evolves.

### Story Lifecycle

Every Story progresses through six development stages:

| Stage | Responsibility |
|---|---|
| **Specify** | Define requirements, scope, business rules, and acceptance criteria. |
| **Plan** | Design the technical solution and establish verification contracts. |
| **Sandbox** | Optionally prototype and refine interactions before production implementation. |
| **Tasks** | Decompose the approved plan into independently verifiable vertical slices. |
| **Implement** | Execute approved slices, verify behavior, and preserve implementation progress. |
| **Reconcile** | Audit implementation outcomes, synchronize Fundamental knowledge, and close the Story. |

The lifecycle supports iterative Plan–Sandbox refinement, resumable execution, explicit approval gates, and proportionate handling of minor changes outside the full Story lifecycle.

### Quality Governance

RDD establishes a structured approach to software verification through:

- Test Pyramid and bounded behavioral scenario budgets.
- Parent-slice verification gates.
- Onion-based regression testing.
- Circuit breakers preventing uncontrolled debugging and execution loops.
- Independent Show-Runner reviews where applicable.
- Nightly Net and release verification procedures.
- Persistent, evidence-based test execution reporting.

### Version & Collaboration Management

RDD supports independent development versions, concurrent Stories, multiple AI agents, isolated development workspaces, and controlled transitions between versions.

Issues, Known Behavior, and Release Blockers are tracked explicitly, preserving decision history and Product Owner authority across the development lifecycle.

### Methodology Structure

RDD is organized into four governing documents:

| Document | Responsibility |
|---|---|
| `AGENTS.md` | Project constitution, agent responsibilities, authority, and governing constraints. |
| `DEVELOPMENT_METHODOLOGY.md` | Universal development lifecycle and knowledge management rules. |
| `TEST_METHODOLOGY.md` | Universal testing and quality assurance governance. |
| `PRODUCT_METHODOLOGY.md` | Project-specific extensions and development obligations. |

These documents are complemented by reusable AI Skills that operationalize the methodology.

### RDD and RDD Toolkit

RDD is the methodology. RDD Toolkit is the software ecosystem designed to distribute, initialize, maintain, validate, and facilitate its adoption.

The methodology can be used independently of the Toolkit. The Toolkit makes its adoption and day-to-day operation more accessible, consistent, and manageable across projects.

### Starting a new project

Run `rdd init` in an empty folder (hidden entries such as `.git` do not count). Besides the methodology files it registers the first version, `v1`, as `In Development`, so the first Story can be specified right away. In a folder that already holds anything else, `rdd init` registers no version: create the first one with `/rdd-register-version`. Further versions are always registered with that command.

### Bringing an existing project into RDD

A project that was never initialized by the Toolkit can adopt RDD in two ways. A project whose governing documents already match the bundled methodology, or that already has a Toolkit manifest on an earlier methodology, uses `rdd adopt` or `rdd update`. Adoption writes only a manifest recording the files that already match the bundled methodology: it installs no Skills, creates no `CLAUDE.md` or knowledge folders and installs no integration files, and `rdd update` applies only to a project whose manifest already records the integration. Any other project, with legacy instructions, an earlier methodology or its own knowledge folders, is first prepared with the AI-assisted procedure in [docs/preparing-an-existing-project.md](docs/preparing-an-existing-project.md) (also contained in the npm package), which relocates only what blocks `rdd init`, with your approval of every item, then initialized and migrated with the `/rdd-migrate` Skill. A compatible RDD project may also run `/rdd-migrate` directly when its prerequisites hold. Preparation never replaces a valid Toolkit manifest. An agent integration can be added to an already initialized project with `rdd init --agent <id>`.

### AI agents

The Toolkit integrates two locally installed agents, with their own logins. A project can use either or both.

| Agent | Set up with | Skills are installed in |
|---|---|---|
| Claude Code | `rdd init --agent claude-code` | `.claude/skills/` |
| OpenAI Codex | `rdd init --agent codex` | `.agents/skills/` |

`rdd agents` shows which are found on your machine. For Codex, read [Using RDD with OpenAI Codex](docs/openai-codex.md) first: it covers what has been verified against a real Codex and what has not, folder trust, and what closing a terminal does and does not stop.

## License

[MIT](LICENSE)

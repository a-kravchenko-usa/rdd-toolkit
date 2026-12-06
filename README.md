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
```

Tasks run through [Turborepo](https://turborepo.dev). Use `npx turbo run <task> --filter=<workspace>` for one package.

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

## License

[MIT](LICENSE)

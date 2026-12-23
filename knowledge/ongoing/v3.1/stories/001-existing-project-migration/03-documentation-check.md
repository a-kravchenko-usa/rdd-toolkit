# Documentation check, 2026-12-23: migration Available (slice 13, PM-1)

Record of the check of the public pages in slice 13. One agent, the builder; no real agent was run for it. The Product Owner's own run of `/rdd-migrate` is the acceptance of the Story ([log](./03-implementation-log.md)); no page describes a test of it.

## getting-started/migration

New page. Each statement was taken from these texts, none of which changed:

- **Prerequisites, invocation, decisions, resume, takeover and closure:** the bundled `rdd-migrate` Skill (§1, §2, §4, §5) and Core §7 (§7.2, §7.4, §7.6 to §7.8).
- **Preparation:** `docs/preparing-an-existing-project.md` (routing table, sections 3 to 6, reversal), which the package ships at that path.
- **Initialization and adoption:** Fundamental `product/project-initialization.md` and `product/project-adoption.md`.
- **Advice:** commit or copy first, and name the files that hold secrets (Product Owner, 2026-12-23).
- **Approved by the Product Owner on 2026-12-23 with four edits, applied:** an overview of five steps; one sentence that sends the agent to the procedure through `npm root -g`; that a larger project takes several sessions; and the wording on written rules and checking the changes before committing. No source changed.

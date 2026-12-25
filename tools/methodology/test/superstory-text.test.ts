import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readMethodologyResource } from "@rdd-toolkit/core";
import { selectRecordContractSet } from "@rdd-toolkit/methodology";

/**
 * Story v3.1/004 (Superstory), slice 1: static text checks on the Superstory rules, the constitution sentence and the Skills of the
 * development copy (plan section 6, layer 1). They prove that the instructions are complete and consistent with the approved specification;
 * they do not prove that an agent obeys them (that is the real-agent verification of slice 4). The development copy is read only from an
 * explicit root named by the caller, as for every development-copy check of this workspace; without one these checks are skipped and prove
 * nothing (run with `RDD_DEVELOPMENT_COPY_ROOT` set to the repository root). The distributed copy (methodology 3.1.0 since the freeze) is read through Core.
 */

const root = process.env["RDD_DEVELOPMENT_COPY_ROOT"];
const suite = root === undefined ? describe.skip : describe;
const read = (...parts: string[]): string => readFileSync(path.join(root as string, ...parts), "utf8");
const methodology = (): string => read("DEVELOPMENT_METHODOLOGY.md");
const skill = (name: string, tree: ".claude" | ".agents" = ".claude"): string => read(tree, "skills", name, "SKILL.md");
const distributed = async (resource: string): Promise<string> => new TextDecoder().decode(await readMethodologyResource(resource));

const STAGE_SKILLS = ["rdd-specify", "rdd-plan", "rdd-sandbox", "rdd-tasks", "rdd-implement", "rdd-reconcile"];
/** The shared sentence of the stage Skills, around its one link to the subsection; the link's target is checked by resolving it. */
const SHARED_HEAD =
  "**Superstories.** If the given path is a Superstory's own (its hub has a `## Parts` and no `## Stages` section), stop, say that it is a Superstory and list its parts. If the Story is a part of one, its identity is `knowledge/ongoing/<version>/stories/<NNN>-<superstory>/<NNN>-<story-name>/`: read the Superstory hub first and follow [Superstories](";
const SHARED_TAIL = "#superstories), which also governs the part's row and line.";

/** Every target of a link to `#superstories` in a Skill must resolve, from the Skill's own folder, to the methodology document. */
function rulesLinksResolve(name: string): boolean {
  const targets = [...skill(name).matchAll(/\]\(([^()#\s]+)#superstories\)/g)].map((match) => match[1] as string);
  const skillFolder = path.join(root as string, ".claude", "skills", name);
  return targets.length > 0 && targets.every((target) => path.resolve(skillFolder, target) === path.resolve(root as string, "DEVELOPMENT_METHODOLOGY.md"));
}
const AGENTS_APPROVED =
  "Each Story lives in `stories/<NNN>-<story-name>/`, or inside a Superstory as `stories/<NNN>-<superstory>/<NNN>-<story-name>/`, with a lightweight hub and phase artifacts; a Superstory groups related Stories under one goal and has only a hub of its own.";
const AGENTS_FORMER = "Each Story lives in `stories/<NNN>-<story-name>/` with a lightweight hub and phase artifacts.";

/** The subsection "Superstories" of section 1: from its heading to the next heading of level three or higher. */
function subsection(): string {
  const text = methodology();
  const start = text.indexOf("\n### Superstories\n");
  const end = text.indexOf("\n### ", start + 1);
  return start < 0 ? "" : text.slice(start, end);
}

/** Everything from the heading of section 7 to the end of the document. */
const sectionSeven = (text: string): string => text.slice(text.indexOf("\n## 7. Existing Project Migration (Story 000)\n"));

suite("the Superstory rules in DEVELOPMENT_METHODOLOGY.md (development copy)", () => {
  it("holds the subsection once, in section 1 before the version-level registries, with every rule of the specification", () => {
    const text = methodology();
    expect(text.split("\n### Superstories\n")).toHaveLength(2);
    expect(text.indexOf("\n### Superstories\n")).toBeGreaterThan(text.indexOf("### Hub-and-Spoke Story Structure"));
    expect(text.indexOf("\n### Superstories\n")).toBeLessThan(text.indexOf("### Version-Level Registries"));
    const rules = subsection();
    for (const part of [
      "whose only own file is its hub `<NNN>-<name>.md`",
      "That full path is a part's identity",
      "Nesting is one level: neither a Superstory nor Story 000 is ever a part",
      "A part's Sandbox case mirrors the nesting",
      "A Superstory also works sequentially in one chat.",
      "The fields `Name`, `Version` and `Closure`; `## Goal`; `## Shared Decisions`, each dated; `## Parts`, the table `Part`, `Depends on`, `Status`",
      "`## Current State`, at most one line for each part or listed fix that runs or waits, overwritten and never a log",
      "re-reads the hub immediately before writing",
      "continue from the highest number in the table, which may belong to a part without a folder. None is reused",
      "`Proposed`: awaits the PO's approval",
      "`Removed`: removed or declined by the PO, with date and reason, or left in a released version",
      "A part's own hub is authoritative for its stages, and the table copies it",
      "A fix so named is **listed**, if it is made in the Superstory's version",
      "a fix when its record is `Resolved` and it has no workspace",
      "A `Removed` dependency is unfinished until the PO decides",
      "An agent's suggestion is `Proposed` and gets no folder. None of this approves a specification, plan or tasks",
      "while every row is `Completed` or `Removed` and at least one is `Completed`",
      "An unreadable status prevents closure; if every row is `Removed`, ask the PO. In both cases leave the field as it is and report it",
      "The version's Stories table has one row for the Superstory, `Completed` only while it is closed, and none for its parts",
      "Closure settles no Issue or Release Blocker",
      "Every command reads the Superstory hub first",
      "A stage command given a Superstory's path stops and lists its parts",
      "**One implementation runs at a time** among the parts and listed fixes of an unclosed Superstory",
      "other Stories and unlisted fixes follow [§5](#5-concurrent-development--session-context) unchanged",
      "a listed Documented Fix until `/rdd-reconcile-fix` has removed its workspace",
      "Investigation that changes no product file is always allowed",
      "It also asks when a listed fix is `Open` and no record says whether it runs",
      "Only the PO pauses a part, at a stable checkpoint",
      "`Paused`: in progress, stopped by the PO",
      "the table is authoritative for the list, order, dependencies, `Proposed`, `Paused` and `Removed`",
      "Its row then reads `Paused (<date>: <reason>; waits for 003)`, and what it waits for joins its dependencies",
      "Its stages, slices, evidence and failed-attempt counts stay unchanged",
      "No command replaces `Paused` until the part is resumed, completed or removed",
      "It resumes when the PO asks, the place is free and what it waited for is finished",
      "Whenever `/rdd-implement` begins or continues a part",
      "Only the PO removes or restores a part. Its row and folder stay, no command continues it, and no code is reverted",
    ]) expect(rules, part).toContain(part);
  });

  it("carries the contract row C10 and its reading rule (agreement with contract data: slice 2)", () => {
    const text = methodology();
    expect(text).toContain("| C10 Superstory | Superstory hub `<NNN>-<name>.md` | field `Closure` (`Not Closed`, or `Closed <date>`); section `## Parts`, table columns `Part` and `Status` | `Proposed`, `Not Started`, `In Progress`, `Paused`, `Completed`, `Removed` |");
    expect(text.indexOf("| C10 Superstory")).toBe(text.indexOf("| C9 Version Stories summary") + text.slice(text.indexOf("| C9 Version Stories summary")).indexOf("\n") + 1);
    expect(text).toContain("A hub with a `## Parts` and no `## Stages` section is a Superstory hub, read as C10 and C7 and never as C1; a hub with both is ambiguous. Only inside a Superstory's folder, each folder `<NNN>-<name>` except `000-…` is read as a Story.");
  });

  // Slice 2.4, final form since the freeze (slice 6): the row agrees with the shipped 3.1.0 contract data, which is the literal the tests
  // supplied before the freeze (`SUPERSTORY_C10` in `packages/core/test/records-superstory.test.ts`).
  it("agrees, in its row C10, with the Superstory contract data of the shipped 3.1.0 set", () => {
    const C10 = selectRecordContractSet("3.1.0")?.superstory ?? { closureLabel: "", notClosed: "", closedPrefix: "", parts: { heading: { level: 0, text: "" }, keyColumn: "", stateColumn: "", terms: [] } };
    expect(C10).toEqual({
      closureLabel: "Closure",
      notClosed: "Not Closed",
      closedPrefix: "Closed",
      parts: { heading: { level: 2, text: "Parts" }, keyColumn: "Part", stateColumn: "Status", terms: ["Proposed", "Not Started", "In Progress", "Paused", "Completed", "Removed"] },
    });
    const row = methodology().split("\n").find((line) => line.startsWith("| C10 ")) ?? "";
    const cells = row.split("|").map((cell) => cell.trim());
    const ticks = (cell: string): string[] => [...cell.matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? "");
    expect(ticks(cells[4] ?? "")).toEqual(C10.parts.terms);
    const anchors = ticks(cells[3] ?? "");
    for (const value of [C10.closureLabel, C10.notClosed, `${C10.closedPrefix} <date>`, `${"#".repeat(C10.parts.heading.level)} ${C10.parts.heading.text}`, C10.parts.keyColumn, C10.parts.stateColumn]) expect(anchors, value).toContain(value);
    expect(subsection()).toContain("the table `Part`, `Depends on`, `Status`");
  });

  it("points to the subsection from the Story structure, Stage 0 and the Bug Fix Lifecycle; release and rename say it in their Skills (Story v3.1/008)", () => {
    const text = methodology();
    for (const part of [
      "`knowledge/ongoing/<version>/stories/<NNN>-<story-name>/` (or one level deeper, in a [Superstory](#superstories)) with a lightweight",
      "With `--superstory <identity>`, here and in `/rdd-specify`, the Story becomes a [part](#superstories).",
      "A fix that a Superstory lists also follows its [order of work](#superstories).",
    ]) expect(text, part).toContain(part);
    for (const part of ["- **Closed** (`Closure` reads `Closed`): LEAVE it whole in the source.", "- **No part `Completed` and none begun:** MOVE the whole folder", "- **Otherwise DIVIDE it.**", "ask the Product Owner for one COPY or LEAVE decision for the whole Superstory", "For the parts that have begun and are not `Completed` and not `Removed`"]) expect(skill("rdd-release-version"), part).toContain(part);
    for (const part of ["**R5 The `Version` field of the Story hubs of the renamed version.**", "Story 000's hub included", "Superstory hub"]) expect(skill("rdd-rename-version"), part).toContain(part);
  });

  // The SHA-256 of section 7 (from its heading to the end) in the distributed 3.0.0, pinned at the freeze of 3.1.0 (slice 6), when the
  // distributed copy stopped being 3.0.0.
  const SECTION_SEVEN_3_0_0 = "5d5b2402c5fbc73c354e5e876b7b83760d813a4b3b05d75dd70f77253902ada4";
  const sha256 = (text: string): string => createHash("sha256").update(text, "utf8").digest("hex");
  // Story v3.1/008 moved section 7 into `rdd-migrate`, as its section 7, with changed references only (its AC-005): with these two undone, the
  // moved text is byte-identical to 3.0.0.
  const MOVED_REFERENCES: ReadonlyArray<readonly [string, string]> = [
    [`[the core's §3](${"../".repeat(3)}DEVELOPMENT_METHODOLOGY.md#3-the-6-stage-execution-pipeline)`, "[§3](#3-the-6-stage-execution-pipeline)"],
    ["sections 1 to 6 hold the execution procedure and the record templates and refer here instead of restating a rule.", "the Skill `rdd-migrate` (`.claude/skills/rdd-migrate/SKILL.md`) holds the execution procedure and the record templates and refers here instead of restating a rule."],
  ];
  // Methodology 3.1.1 (Product Owner, 2026-12-24; Issues Q-070, Q-076 and Q-085): the rules that changed, as they read now and as they read before.
  const CHANGED_IN_3_1_1: ReadonlyArray<readonly [string, string]> = [
    [" every version directory**. It always stays in the version where it was started, and is never moved, copied, renumbered, reused, or reopened o", " every version directory**. It is never renumbered, duplicated, reused, or reopened o"],
    [" registered and `In Development` (to resume, the version that holds Story 000, which may be `Released`); the constitution and this section were read explicitly in this session, not assumed to be in context; in resume mode the hub and records are readable and consistent. To start, the working version is the explicit `In Development` version, else the sole one, else the Product Owner is asked; to resume, it is the version that holds Story 000; a version is never crea", " registered and `In Development`; the constitution and this section were read explicitly in this session, not assumed to be in context; in resume mode the hub and records are readable and consistent. The working version is the explicit `In Development` version, else the sole one, else the Product Owner is asked; a version is never crea"],
    [" (exactly one unclosed Story 000, in an `In Development` or a `Released` version, and mutation authority obtainable under [§7.7](#77-sessions-and-ownership)) or **refuse** (a closed Story 000; more than one `000-migr", " (exactly one unclosed Story 000 in an `In Development` version and mutation authority obtainable under [§7.7](#77-sessions-and-ownership)) or **refuse** (a closed Story 000; a Story 000 in a `Released` version; more than one `000-migr"],
    [` that would write there waits. An empty \`.gitkeep\` is not content ([Empty folders](${"../".repeat(3)}DEVELOPMENT_METHODOLOGY.md#1-knowledge--document-architecture)): it is never classified, listed, moved or asked about, and it is removed without approval when the first Story or document enters its folder.`, " that would write there waits."],
    [" detail without duplicating it. When that version is `Released`, its registries stay as they are and the Issue goes to the `In Development` version; if there is not exactly one, ask the Product Owner. The migration never assig", " detail without duplicating it. The migration never assig"],
    [" promotion, the version registries (§7.3.6) and its row in the Version Control Hub of its version, and, on approval of the", " promotion, the version registries and Version Control Hub row, and, on approval of the"],
    [" Story 000 in any version. Only the version commands of §7.9 change Story 000 without it. Exactly one of several si", " Story 000 in any version. Exactly one of several si"],
    ["Story 000 stays in the version where it was started, closed or not. `/rdd-release-version` never moves or copies it, never asks about it, does not stop because it is not closed and never treats it as a Release Blocker. An interrupted migration is resumed and finished in place, also when its version is `Released`: it updates its own records and its row in that version's hub, and nothing else of that version. `/rdd-rename-version` only renames the folder that contains Story 000, updates its `Version` field and repairs its links. That, and link repairs by a release, need no migration lock; both commands stop before any mutation and ask the Product Owner while the lock exists.", "`/rdd-release-version` never renumbers Story 000, classifies it by the closure recorded in its control hub and never treats an unfinished one as a Release Blocker. A closed Story 000 stays in its source version. An unfinished one is moved, only to a destination that is `In Development`, with identity, history, approvals, artifacts and progress preserved; Copy and Leave are not available. If no suitable destination exists, or the migration lock exists, the operation stops before any mutation and asks the Product Owner."],
    [" Immediately before the `mv`, (1) recompute the source's digest and confirm that it equals the row's digest and entry type, and (2) confirm that the destination does not exist. The checks and the `mv` may be separate commands if nothing else happens between them; if anything does, repeat the checks. The verification after the move is always required. If either check fails, ", " Immediately before the `mv`, in the same step, (1) recompute the source's digest and confirm that it equals the row's digest and entry type, and (2) confirm that the destination does not exist. If either check fails, "],
  ];
  it("keeps the migration rules of 3.0.0 in section 7 of rdd-migrate, changed in two references and the approved rules of 3.1.1 only, in the development and the distributed copy", async () => {
    for (const text of [skill("rdd-migrate"), await distributed(".claude/skills/rdd-migrate/SKILL.md")]) {
      let moved = sectionSeven(text);
      for (const [now, before] of [...MOVED_REFERENCES, ...CHANGED_IN_3_1_1]) {
        expect(moved.split(now), now).toHaveLength(2);
        moved = moved.replace(now, () => before);
      }
      expect(sha256(moved)).toBe(SECTION_SEVEN_3_0_0);
    }
  });
});

// Slice 4, correction approved by the Product Owner on 2026-12-23 (AC-002): a session asked to continue a Superstory first states where it
// stands. One sentence in the rules, after the refusal of a stage command, and the same as the step "Continue" of `rdd-superstory`.
suite("continuing a Superstory (development copy)", () => {
  it("carries the continue sentence once, in the paragraph on working on a part", () => {
    const sentence =
      "Asked to continue a Superstory, a session first states its goal, shared decisions, parts, what runs or is paused and why, what waits for the PO and the next action.";
    expect(methodology().split(sentence)).toHaveLength(2);
    const paragraph = subsection().split("\n").find((line) => line.startsWith("**Working on a part.**")) ?? "";
    expect(paragraph).toContain(`A stage command given a Superstory's path stops and lists its parts. ${sentence}`);
  });

  it("gives rdd-superstory a step Continue that states the same items and writes nothing, identical in .claude and .agents", () => {
    for (const tree of [".claude", ".agents"] as const) {
      const text = skill("rdd-superstory", tree);
      const step = text.split("\n").find((line) => line.startsWith("- **Continue:** ")) ?? "";
      for (const part of ["asked to continue a Superstory", "read its hub and the hubs of its parts", "its goal, shared decisions, parts, what runs or is paused and why, what waits for the Product Owner and the next action", "Write nothing for this"]) expect(step, `${tree}: ${part}`).toContain(part);
      expect(text.indexOf("- **Continue:** "), tree).toBeLessThan(text.indexOf("## 2. Create a Superstory"));
      const description = text.split("\n").find((line) => line.startsWith("description: ")) ?? "";
      expect(description, tree).toContain("asked to continue one, state where it stands");
    }
  });
});

// Slice 3 (FR-042, separable): the conversion sentence T4 and its section of `rdd-superstory`, in both Skill copies.
suite("turning a Story into a Superstory (development copy)", () => {
  it("carries the sentence T4 once, in the paragraph on working on a part", () => {
    const sentence = "`/rdd-superstory` creates and changes a Superstory, or turns a Story whose Implement is `Not Started` into one, as its part `001`, an authorized relocation.";
    expect(methodology().split(sentence)).toHaveLength(2);
    const paragraph = subsection().split("\n").find((line) => line.startsWith("**Working on a part.**")) ?? "";
    expect(paragraph).toContain(sentence);
  });

  it("gives rdd-superstory one conversion section, identical in .claude and .agents, with the check, the approval, the relocation and the link repair", () => {
    for (const tree of [".claude", ".agents"] as const) {
      const text = skill("rdd-superstory", tree);
      expect(text.split("## 5. Turn a Story into a Superstory"), tree).toHaveLength(2);
      const section = text.slice(text.indexOf("## 5. Turn a Story into a Superstory"));
      for (const part of [
        "its `5. Implement` must read `Not Started`",
        "Refuse a Story whose implementation has begun, a part, a Superstory, Story 000 and a Story of a `Released` version",
        "Nothing is written before the Product Owner approves",
        "keeps its number and name",
        "stages, approvals, decisions and evidence stay",
        "Move the Story's Sandbox case from `<version>/<NNN>-<name>/` to `<version>/<NNN>-<name>/001-<name>/`",
        "records the conversion and the part's former path",
        "by the structural link rules of `/rdd-rename-version`",
        "The version's Stories row is **not** repaired: it stays with the Superstory",
        "Report every occurrence that cannot be classified",
      ]) expect(section, `${tree}: ${part}`).toContain(part);
    }
  });
});

suite("the constitution sentence (development copy of AGENTS.md)", () => {
  it("is the approved sentence, once, and the former sentence is gone", () => {
    const text = read("AGENTS.md");
    expect(text.split(AGENTS_APPROVED)).toHaveLength(2);
    expect(text).not.toContain(AGENTS_FORMER);
    expect(text.match(/Superstory/g)?.length).toBe(2);
  });
});

suite("the Superstory Skills (development copy)", () => {
  it("carries the shared sentence once in each of the six stage Skills, after the Story's identity", () => {
    const sentences = new Set<string>();
    for (const name of STAGE_SKILLS) {
      const text = skill(name);
      expect(text.split(SHARED_HEAD), name).toHaveLength(2);
      const start = text.indexOf(SHARED_HEAD);
      const end = text.indexOf(SHARED_TAIL, start);
      expect(end, name).toBeGreaterThan(start);
      expect(text.slice(start + SHARED_HEAD.length, end), name).toMatch(/^[^()\s]+DEVELOPMENT_METHODOLOGY\.md$/);
      sentences.add(text.slice(start, end + SHARED_TAIL.length));
      expect(start, name).toBeGreaterThan(text.indexOf("stories/<NNN>-<story-name>/`"));
      expect(rulesLinksResolve(name), name).toBe(true);
    }
    expect(sentences.size).toBe(1);
  });

  it("starts every Superstory addition to an existing Skill with its condition, so a project without a Superstory follows the same text (NFR-1)", () => {
    const conditions: Record<string, string[]> = {
      "rdd-register-story": ["With `--superstory <identity>`, follow section 6", "## 6. Part of a Superstory (`--superstory <identity>`)", "Only when the invocation names a Superstory"],
      "rdd-specify": ["**With `--superstory <identity>`**"],
      "rdd-sandbox": ["(for a part of a Superstory, `<version>/<NNN>-<superstory>/<NNN>-<story-name>/`)"],
      "rdd-implement": ["6. **For a part of a Superstory**, each time an invocation begins or continues the part"],
      "rdd-reconcile": ["**For a part of a Superstory**, instead of a row of its own in the Version Control Hub"],
      "rdd-fix": ["**A fix that a Superstory lists:**", "If none names it, nothing in this bullet applies."],
      "rdd-reconcile-fix": ["If an unclosed Superstory hub of the version names the problem identity"],
      "rdd-release-version": ["A Superstory is classified by its parts, never as one Story", "### Superstories\n\nA Superstory (a hub with a `## Parts` and no `## Stages` section)"],
      "rdd-rename-version": ["and in each Superstory hub there and each hub of its parts at `knowledge/ongoing/<source>/stories/<NNN>-<superstory>/<NNN>-<story-name>/`"],
    };
    for (const [name, parts] of Object.entries(conditions)) for (const part of parts) expect(skill(name), `${name}: ${part}`).toContain(part);
  });

  it("puts the implement entry step in order: place, dependencies, pause, document check, then the row and line", () => {
    const text = skill("rdd-implement");
    const order = ["**Place:**", "**Dependencies:**", "**Pause:**", "**Document check:**", "set the part's row to the status its hub now has"].map((part) => text.indexOf(part));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(text).toContain("Then set its row to `In Progress` without the pause annotation");
    expect(text).toContain("not between its slices");
    expect(text).toContain("record one dated line with the result in the execution log");
    expect(text).toContain("If something no longer holds, write no code");
  });

  it("writes in Reconcile's order: the part's cell, its row, Closure, the version's row", () => {
    const text = skill("rdd-reconcile");
    const order = ["Only then mark `6. Reconcile` as `Completed`", "the part's row in the Superstory hub", "then `Closure`", "then the Superstory's row in the Version Control Hub"].map((part) => text.indexOf(part));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("resumes a paused part in Reconcile when the stage begins, not only when it ends", () => {
    const text = skill("rdd-reconcile");
    const rule = "When Reconcile is set `In Progress`, set the part's row to `In Progress` without the pause annotation.";
    expect(text.split(rule)).toHaveLength(2);
    expect(text.indexOf("- **Entry gate:**")).toBeLessThan(text.indexOf(rule));
    expect(text.indexOf(rule)).toBeLessThan(text.indexOf("- **Default:** Audit"));
  });

  it("uses the status `Paused` everywhere and leaves no former pause annotation in the rules or the Skills", () => {
    const former = /In Progress \(paused/;
    // The implementation iteration of an ordinary Story writes `In Progress` (paused) in its own table; it is not a pause of a part.
    expect(subsection()).not.toMatch(former);
    for (const name of ["rdd-superstory", "rdd-sync-superstory", "rdd-implement", "rdd-reconcile", "rdd-release-version"]) expect(skill(name), name).not.toMatch(former);
    expect(former.test("In Progress (paused 2026-12-22: growth is wrong; waits for Q-001)")).toBe(true);
  });

  it("divides a Superstory at a release with one Copy or Leave decision and never copies the whole folder", () => {
    const text = skill("rdd-release-version");
    for (const part of ["**Closed** (`Closure` reads `Closed`): LEAVE it whole", "MOVE the whole folder", "**Otherwise DIVIDE it.**", "`Origin Story` link", "one COPY or LEAVE decision for the whole Superstory", "`Removed (left in <source>: <link to the part>)`", "a `Paused` row stays `Paused`, with its annotation", "If nothing would move, the Superstory stays whole in the source", "`Not Started (moved to v3.2, Superstory 002)`", "never fall back to copying the whole folder"]) expect(text, part).toContain(part);
  });

  it("gives both new Skills a matching name, a one-line description, the hub template and the refusals, and refers to the rules instead of repeating them", () => {
    for (const name of ["rdd-superstory", "rdd-sync-superstory"]) {
      const text = skill(name);
      const front = /^---\nname: (\S+)\ndescription: ([^\n]+)\n---\n/.exec(text);
      expect(front?.[1], name).toBe(name);
      expect(front?.[2]?.length, name).toBeGreaterThan(40);
      expect(rulesLinksResolve(name), name).toBe(true);
      expect(text, name).toContain("DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts");
      expect(text, name).toContain("apply its agent self-validation rule once");
      expect(text, name).not.toMatch(/run `rdd validate`|follow-up validation/);
      // The rules stand once, in the methodology: the Skills do not restate the closure condition or the order of work.
      for (const rule of ["at least one is `Completed`", "One implementation runs at a time", "one implementation runs at a time"]) expect(text, `${name}: ${rule}`).not.toContain(rule);
    }
    const create = skill("rdd-superstory");
    for (const part of ["write nothing yet", "No file, folder or row exists before it", "a part you suggested that was not explicitly approved is `Proposed`", "Create no part folder", "- **Closure:** Not Closed", "## Goal", "## Shared Decisions", "| Part | Depends on | Status |", "## Current State", "a Superstory inside a Superstory", "Story 000 as a Superstory or a part", "never reuse a number", "first report which parts depend on it and, if its implementation began, which code already exists", "revert no code", "set the status to `Paused`, annotated with the date, the reason and what it waits for, for example `Paused (2026-12-22: growth is wrong; waits for Q-001)`", "`Paused` stays until `/rdd-implement` or `/rdd-reconcile` resumes the part"]) expect(create, part).toContain(part);
    const sync = skill("rdd-sync-superstory");
    for (const part of ["leave them unchanged", "A `Paused` row: leave it unchanged with its annotation", "Only when the hub's `6. Reconcile` reads `Completed`, set the row to `Completed` without the pause annotation, and report that", "leave the row unchanged, report it, and do not set closure", "`/rdd-reconcile` must be continued", "never added", "Change only the cells that differ", "If the row is missing (an interrupted creation), add it", "A second run with no change in between changes no byte", "Never change a part's own files, create a part or folder, approve, decline, remove, restore, pause or resume a part"]) expect(sync, part).toContain(part);
  });

  it("keeps .claude/skills and .agents/skills identical", () => {
    const names = (tree: string): string[] => readdirSync(path.join(root as string, tree, "skills")).sort();
    expect(names(".agents")).toEqual(names(".claude"));
    expect(names(".claude")).toEqual(expect.arrayContaining(["rdd-superstory", "rdd-sync-superstory"]));
    for (const name of names(".claude")) expect(skill(name, ".agents"), name).toBe(skill(name, ".claude"));
  });
});

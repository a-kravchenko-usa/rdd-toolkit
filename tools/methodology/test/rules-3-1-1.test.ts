import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";
import { readProcedure } from "./record-format-docs.js";

/**
 * The rules that methodology 3.1.1 changed or added on the Product Owner's decisions of 2026-12-24 (Issues Q-016, Q-047, Q-070, Q-076, Q-082 and Q-085): each stands where it
 * belongs, and nothing that contradicts it is left. Static text checks: they do not prove that an agent obeys. The development copy is read only from an explicit root.
 */

const root = process.env["RDD_DEVELOPMENT_COPY_ROOT"];
const distributed = new Map<string, string>();
for (const resource of await listMethodologyResources()) distributed.set(resource.path, new TextDecoder().decode(await readMethodologyResource(resource.path)));

function defineChecks(title: string, skip: boolean, tree: string, read: (file: string) => string): void {
  describe.skipIf(skip)(title, () => {
    const core = (): string => read("DEVELOPMENT_METHODOLOGY.md");
    const skill = (name: string): string => read(`${tree}/skills/${name}/SKILL.md`);
    const once = (text: string, part: string): void => expect(text.split(part).length - 1, part.slice(0, 90)).toBe(1);

    it("Q-016: a deferred Issue is carried like one at a release, and its source row stays; there is no new status", () => {
      once(core(), "As at a release, it is carried there with the same ID and a link to the original evidence, and its row in the source version stays exactly as it was: a registry shows the problems as they were in its version.");
      expect(core()).toContain("the Issue statuses are `Open`, `Resolved` and `Known Behavior`");
    });

    it("Q-076: the core states the rule on an empty .gitkeep once, and every Skill that creates, fills or empties such a folder refers to it", () => {
      once(core(), "**Empty folders.** Git does not keep an empty folder, so an empty `.gitkeep` holds its place. It is not content: migration and preparation never classify, list, move or ask about it.");
      for (const part of ["leaves a permanent one such as `stories/` empty, adds it", "puts the first Story or document into the folder removes it", "The optional `fixes/` is removed when empty.", "A `.gitkeep` that holds anything is an ordinary user file."]) expect(core(), part).toContain(part);
      for (const name of ["rdd-migrate", "rdd-reconcile", "rdd-reconcile-fix", "rdd-register-story", "rdd-register-version", "rdd-release-version", "rdd-specify", "rdd-superstory"]) {
        expect(skill(name), name).toContain(`[Empty folders](${"../".repeat(3)}DEVELOPMENT_METHODOLOGY.md#1-knowledge--document-architecture)`);
      }
    });

    it("Q-085: a release leaves Story 000 where it is, and says nothing else about it", () => {
      const text = skill("rdd-release-version");
      once(text, "it always stays in the source with its row, closed or not. Never move or copy it, ask about it, or stop because it is not closed.");
      expect(text).toContain("- Classify each Story except Story 000:");
      for (const former of ["An unfinished Story 000 is MOVED", "A moved Story 000", "Story 000 keeps its number", "classify it by the closure"]) expect(text, former).not.toContain(former);
      expect(core()).not.toContain("classifies Story 000");
    });

    it("Q-085: an interrupted migration is resumed in place, in a Released version too, with its Issues in the version in development", () => {
      const text = skill("rdd-migrate");
      for (const part of ["exactly one unclosed Story 000, in an `In Development` or a `Released` version", "to resume, it is the version that holds Story 000", "When that version is `Released`, its registries stay as they are and the Issue goes to the `In Development` version; if there is not exactly one, ask the Product Owner.", "it updates its own records and its row in that version's hub, and nothing else of that version"]) expect(text, part).toContain(part);
      for (const former of ["a Story 000 in a `Released` version;", "An unfinished one is moved", "Copy and Leave are not available"]) expect(text, former).not.toContain(former);
    });

    it("Q-085: the two version commands change Story 000 without the lock, only as said, and stop while it exists", () => {
      expect(skill("rdd-migrate")).toContain("That, and link repairs by a release, need no migration lock; both commands stop before any mutation and ask the Product Owner while the lock exists.");
      expect(skill("rdd-migrate")).toContain("Only the version commands of §7.9 change Story 000 without it.");
      expect(skill("rdd-rename-version")).toContain("The rename does not take the lock");
      expect(skill("rdd-release-version")).toContain("otherwise repair affected links in Story 000 without taking the lock");
      for (const text of [skill("rdd-rename-version"), skill("rdd-release-version"), core()]) expect(text).toContain(".000-migration.lock/`");
    });
  });
}

defineChecks("the distributed copy", false, ".claude", (file) => distributed.get(file) ?? "");
for (const tree of [".claude", ".agents"]) defineChecks(`the development copy, ${tree}`, root === undefined, tree, (file) => readFileSync(path.join(root as string, file), "utf8"));

describe("the preparation procedure", () => {
  const procedure = readProcedure();
  const between = (from: string, to: string): string => procedure.slice(procedure.indexOf(from), procedure.indexOf(to));

  it("Q-082: a project with one identical governing document is adopted and nothing of it is relocated, customized documents or not", () => {
    const row = procedure.split("\n").find((line) => line.startsWith("| No manifest, and at least one governing document byte-identical to the bundled one")) ?? "";
    for (const part of ["also when others, such as `DEVELOPMENT_METHODOLOGY.md`, are customized", "Nothing is relocated, whatever `rdd init` reports.", "`rdd adopt` is the route", "Sections 3 to 6 do not apply."]) expect(row, part).toContain(part);
    expect(procedure).toContain("list by name the governing documents that its report shows as `customized`, and warn the Product Owner that they stay the user's own and that `rdd update` will not update them");
    expect(procedure.slice(0, procedure.indexOf("## What it is"))).toContain("a project that already follows the bundled methodology, also with customized documents, takes another route there, and nothing of it is relocated");
    expect(between("## 3. What must be relocated", "- **(a)**")).toContain("Only for a project that section 2 sends on with this procedure");
  });

  it("Q-076: an empty .gitkeep is no entry of the survey or of what is relocated", () => {
    expect(between("## 1. Survey", "## 2. Route")).toContain("It is not content: never classify, list, move or ask about it. A `.gitkeep` that holds anything is an ordinary file.");
  });
});

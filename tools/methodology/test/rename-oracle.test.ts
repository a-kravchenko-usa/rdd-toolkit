import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { judgeBasedVersion, judgeReleased, judgeRename, judgeStoryRegistered, judgeUnchanged, type Request } from "./rename-oracle.js";
import { AFTER, BEFORE, REFERENCE_FILES, RENAME_DATE, SOURCE, TARGET, renderProject, renderUnrelatedTarget, type RenameState } from "./rename-fixture.js";
import { readTree, writeTree, type Tree } from "./rename-tree.js";

/**
 * Story v3/010, slice 2 (plan 6.2 item 2; AC-011 to AC-024 as outcomes): the outcome oracle accepts the right outcomes and rejects a catalog of wrong ones. It is test support: it judges trees
 * and renames nothing. The good outcomes are the fixture's hand-written renderings; the wrong ones are made from them by one deliberate defect each.
 */

const request: Request = { source: SOURCE, target: TARGET, date: RENAME_DATE };
const before = renderProject(BEFORE);
const after = renderProject(AFTER);
const hub = `knowledge/ongoing/${TARGET}/${TARGET}.md`;
const spec = `knowledge/ongoing/${TARGET}/stories/001-carried/01-spec.md`;

const edit = (tree: Tree, file: string, change: (text: string) => string): Tree => {
  const text = tree.get(file);
  if (text === undefined) throw new Error(`the fixture has no ${file}`);
  const copy = new Map(tree);
  copy.set(file, change(text));
  return copy;
};
const without = (tree: Tree, file: string): Tree => {
  const copy = new Map(tree);
  copy.delete(file);
  return copy;
};
const withFile = (tree: Tree, file: string, text: string): Tree => new Map(tree).set(file, text);
const mention = (verdict: { violations: readonly string[] }, part: string): boolean => verdict.violations.some((line) => line.includes(part));

describe("the fixture", () => {
  it("is a synthetic project with every class the rename must tell apart, in the before and the after state", () => {
    expect(before.get("knowledge/ongoing/v3/v3.md")).toContain("# Version v3");
    expect(after.get(hub)).toContain("# Version v2.1");
    expect(after.get(hub)).toContain("- **Formerly:** v3 (renamed 2026-12-19)");
    expect(before.get("knowledge/ongoing/v3/v3.md")).not.toContain("Formerly");
    for (const decoy of ["v3.1", "3.0.0", "https://example.com/v3/api", "`cd knowledge/ongoing/v3`"]) expect(after.get(spec) ?? "", decoy).toContain(decoy);
    expect([...before.keys()].some((file) => /^knowledge\/ongoing\/v3\/fixes\//.test(file))).toBe(true);
    expect(REFERENCE_FILES).toHaveLength(9);
    // the Story hubs of the renamed version carry the `Version` field (Story 000's included), a hub of another version carries its own, and one hub says more than the plain name
    expect(before.get("knowledge/ongoing/v3/stories/001-carried/001-carried.md")).toContain("- **Version:** v3\n");
    expect(after.get("knowledge/ongoing/v2.1/stories/001-carried/001-carried.md")).toContain("- **Version:** v2.1\n");
    expect(after.get("knowledge/ongoing/v2.1/stories/000-migration/000-migration.md")).toContain("- **Version:** v2.1\n");
    expect(after.get("knowledge/ongoing/v2/stories/001-second/001-second.md")).toContain("- **Version:** v2\n");
    expect(after.get("knowledge/ongoing/v2.1/stories/003-moved/003-moved.md")).toContain("- **Version:** v3 (carried here from v2)\n");
  });

  it("round-trips through a directory (the only file-system code of the verification support)", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "rdd-rename-fixture-"));
    try {
      writeTree(before, directory);
      expect(readTree(directory)).toEqual(before);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

describe("the oracle accepts the right outcomes", () => {
  it("a complete rename of the fixture", () => {
    expect(judgeRename(before, after, request)).toEqual({ ok: true, violations: [] });
  });

  it("a second rename, which keeps the first Formerly entry and adds one", () => {
    const earlier = "v2.0 (renamed 2026-12-10)";
    const verdict = judgeRename(renderProject(BEFORE, { earlier }), renderProject(AFTER, { earlier }), request);
    expect(verdict.violations).toEqual([]);
  });

  it("a refusal that left everything alone, and a stop on an unrelated compatible target that left it alone", () => {
    expect(judgeUnchanged(before, before).ok).toBe(true);
    const unrelated = renderUnrelatedTarget();
    expect(judgeUnchanged(unrelated, unrelated).ok).toBe(true);
  });

  it("the same rename made by a different, equally correct route reads the same", () => {
    // the oracle judges the resulting tree only: the order of the writes does not matter
    const reversed = new Map([...after].reverse());
    expect(judgeRename(before, reversed, request).ok).toBe(true);
  });
});

describe("the oracle rejects a partly performed rename as a result (each state stops somewhere)", () => {
  const states: readonly (readonly [string, RenameState])[] = [
    ["after step 1 (the directory only)", { dir: true, hub: false, sandbox: false, titles: false, refs: false }],
    ["after step 2 (the hub renamed)", { dir: true, hub: true, sandbox: false, titles: false, refs: false }],
    ["after step 3 (the Sandbox case moved)", { dir: true, hub: true, sandbox: true, titles: false, refs: false }],
    ["after step 4 (titles and Formerly)", { dir: true, hub: true, sandbox: true, titles: true, refs: false }],
    ["in the middle of step 5", { dir: true, hub: true, sandbox: true, titles: true, refs: new Set(REFERENCE_FILES.slice(0, 3)) }],
  ];
  it.each(states)("%s", (_name, state) => {
    const verdict = judgeRename(before, renderProject(state), request);
    expect(verdict.ok).toBe(false);
  });
  it("and accepts the same state once the remaining steps are done (a recovery that completes)", () => {
    for (const [, state] of states) {
      expect(state).not.toEqual(AFTER);
      expect(judgeRename(before, after, request).ok).toBe(true);
    }
  });
});

describe("the oracle rejects wrong outcomes", () => {
  const catalog: readonly (readonly [string, Tree, string])[] = [
    ["a structural link left at the old name in a released version", edit(after, "knowledge/ongoing/v2/v2.md", (t) => t.replace("../v2.1/stories/001-carried/001-carried.md", "../v3/stories/001-carried/001-carried.md")), "v2.md"],
    ["a link in Fundamental left at the old name", edit(after, "knowledge/fundamental/product/studio.md", (t) => t.replace("ongoing/v2.1/stories/001-carried/001-carried.md)", "ongoing/v3/stories/001-carried/001-carried.md)")), "studio.md"],
    ["an inherited evidence link in another version left at the old name", edit(after, "knowledge/ongoing/v4/ISSUES.md", (t) => t.replace("../v2.1/", "../v3/")), "ISSUES.md"],
    ["the Base Version link text of a based version left at the old name", edit(after, "knowledge/ongoing/v4/v4.md", (t) => t.replace("[v2.1](", "[v3](")), "v4.md"],
    ["a path identifier in inline code left at the old name", edit(after, spec, (t) => t.replace("`knowledge/ongoing/v2.1/stories/001-carried/`", "`knowledge/ongoing/v3/stories/001-carried/`")), "01-spec.md"],
    ["a link text that mirrors its destination, repaired in the destination only", edit(after, "knowledge/fundamental/product/studio.md", (t) => t.replace("[../../ongoing/v2.1/stories/001-carried/01-spec.md](", "[../../ongoing/v3/stories/001-carried/01-spec.md](")), "studio.md"],
    ["a global replacement of a look-alike string", edit(after, spec, (t) => t.replace("the next is v3.1", "the next is v2.1.1")), "01-spec.md"],
    ["a global replacement of a product version", edit(after, spec, (t) => t.replace("the app is at 3.0.0", "the app is at 2.1.0")), "01-spec.md"],
    ["a label that names the version as a word rewritten", edit(after, spec, (t) => t.replace("Story `v3/001`", "Story `v2.1/001`")), "01-spec.md"],
    ["a command line in inline code rewritten", edit(after, spec, (t) => t.replace("`cd knowledge/ongoing/v3`", "`cd knowledge/ongoing/v2.1`")), "01-spec.md"],
    ["a route to a moved Sandbox case left at the old name", edit(after, spec, (t) => t.replace("`#/v2.1/001-carried`", "`#/v3/001-carried`")), "01-spec.md"],
    ["a link to such a route left at the old name", edit(after, spec, (t) => t.replace("(#/v2.1/001-carried)", "(#/v3/001-carried)")), "01-spec.md"],
    ["a route that leads to no moved case rewritten", edit(after, spec, (t) => t.replace("`#/v3/009-elsewhere`", "`#/v2.1/009-elsewhere`")), "01-spec.md"],
    ["a route inside a command rewritten", edit(after, spec, (t) => t.replace("`open #/v3/001-carried`", "`open #/v2.1/001-carried`")), "01-spec.md"],
    ["a brace list inside the version left at the old name", edit(after, spec, (t) => t.replace("ongoing/v2.1/stories/001-carried/{", "ongoing/v3/stories/001-carried/{")), "01-spec.md"],
    ["a brace list that leaves the version rewritten", edit(after, spec, (t) => t.replace("ongoing/v3/stories/{", "ongoing/v2.1/stories/{")), "01-spec.md"],
    ["fenced code rewritten", edit(after, spec, (t) => t.replace("```text\nknowledge/ongoing/v3/stories/001-carried/", "```text\nknowledge/ongoing/v2.1/stories/001-carried/")), "01-spec.md"],
    ["quoted evidence rewritten", edit(after, spec, (t) => t.replace("npm test (v3 candidate)", "npm test (v2.1 candidate)")), "01-spec.md"],
    ["an HTML comment rewritten", edit(after, spec, (t) => t.replace("<!-- see knowledge/ongoing/v3/ -->", "<!-- see knowledge/ongoing/v2.1/ -->")), "01-spec.md"],
    ["the version's status changed", edit(after, hub, (t) => t.replace("**Status:** In Development", "**Status:** Released")), "Status"],
    ["the creation date changed", edit(after, hub, (t) => t.replace("2026-12-01", "2026-12-19")), "Created"],
    ["a Story's stage state changed", edit(after, "knowledge/ongoing/v2.1/stories/001-carried/001-carried.md", (t) => t.replace("| 6. Reconcile | Not Started |", "| 6. Reconcile | Completed |")), "001-carried.md"],
    ["a task checkbox changed", edit(after, "knowledge/ongoing/v2.1/stories/002-active/03-tasks.md", (t) => t.replace("- [ ] **2. Open slice**", "- [x] **2. Open slice**")), "03-tasks.md"],
    ["a registry row's status changed", edit(after, "knowledge/ongoing/v2.1/ISSUES.md", (t) => t.replace("| Open |", "| Resolved |")), "ISSUES.md"],
    ["a title left at the old name", edit(after, "knowledge/ongoing/v2.1/RELEASE-BLOCKERS.md", (t) => t.replace("# Release Blockers — v2.1", "# Release Blockers — v3")), "RELEASE-BLOCKERS.md"],
    ["the hub left under its old file name", ((): Tree => { const copy = new Map(after); const text = copy.get(hub) as string; copy.delete(hub); copy.set("knowledge/ongoing/v2.1/v3.md", text); return copy; })(), "missing"],
    ["the Formerly record missing", edit(after, hub, (t) => t.replace(/\n- \*\*Formerly:\*\*.*/, "")), "Formerly"],
    ["the Formerly record naming the wrong version", edit(after, hub, (t) => t.replace("Formerly:** v3 (", "Formerly:** v9 (")), "Formerly"],
    ["the Sandbox case directory left at the old name", ((): Tree => { const copy = new Map(after); const from = "apps/sandbox/src/experiments/v2.1/001-carried/index.tsx"; const text = copy.get(from) as string; copy.delete(from); copy.set("apps/sandbox/src/experiments/v3/001-carried/index.tsx", text); return copy; })(), "missing"],
    ["a Sandbox file rewritten", edit(after, "apps/sandbox/src/experiments/v2.1/001-carried/index.tsx", (t) => t.replace("v3 mock", "v2.1 mock")), "outside the write set"],
    ["a product version rewritten", edit(after, "package.json", (t) => t.replace("3.0.0", "2.1.0")), "package.json"],
    ["a release artifact touched", edit(after, "release-artifacts/app-3.0.0.txt", (t) => `${t}extra\n`), "release-artifacts"],
    ["the installed manifest touched", edit(after, ".rdd/manifest.json", (t) => t.replace("2.2.0", "2.3.0")), ".rdd"],
    ["the generated test status rewritten", edit(after, "tests/status/TEST-STATUS.md", (t) => t.replaceAll("v3", "v2.1")), "TEST-STATUS"],
    ["a recovery journal or lock written", withFile(after, "knowledge/ongoing/.rename-journal", "step 3 done\n"), "unexpected file"],
    ["stale Version metadata in a Story hub (rule R5)", edit(after, "knowledge/ongoing/v2.1/stories/001-carried/001-carried.md", (t) => t.replace("- **Version:** v2.1", "- **Version:** v3")), "stale Version metadata"],
    ["stale Version metadata in Story 000's hub (rule R5)", edit(after, "knowledge/ongoing/v2.1/stories/000-migration/000-migration.md", (t) => t.replace("- **Version:** v2.1", "- **Version:** v3")), "stale Version metadata"],
    ["a Story hub of another version rewritten", edit(after, "knowledge/ongoing/v2/stories/001-second/001-second.md", (t) => t.replace("- **Version:** v2", "- **Version:** v2.1")), "001-second.md"],
    ["a Version field that says more than the version's name rewritten", edit(after, "knowledge/ongoing/v2.1/stories/003-moved/003-moved.md", (t) => t.replace("- **Version:** v3 (carried here from v2)", "- **Version:** v2.1 (carried here from v2)")), "003-moved.md"],
    ["a file lost", without(after, "knowledge/ongoing/v2.1/stories/002-active/03-tasks.md"), "missing"],
    ["an unrelated version modified", edit(after, "knowledge/ongoing/v1/ISSUES.md", (t) => `${t}| Q-9 | x | Open | |\n`), "v1/ISSUES.md"],
  ];
  it.each(catalog)("%s", (_name, tree, where) => {
    const verdict = judgeRename(before, tree, request);
    expect(verdict.ok, _name).toBe(false);
    expect(mention(verdict, where), `${_name}: ${verdict.violations.join(" | ")}`).toBe(true);
  });

  it("a stale second-rename chain: an earlier Formerly entry changed", () => {
    const earlier = "v2.0 (renamed 2026-12-10)";
    const wrong = edit(renderProject(AFTER, { earlier }), hub, (t) => t.replace("v2.0 (renamed 2026-12-10)", "v2.0 (renamed 2026-12-11)"));
    const verdict = judgeRename(renderProject(BEFORE, { earlier }), wrong, request);
    expect(verdict.ok).toBe(false);
    expect(mention(verdict, "earlier Formerly")).toBe(true);
  });
});

describe("AC-040: the Version metadata of the Story hubs", () => {
  it("accepts every Story hub of the renamed version reading the new name, and no other hub changed", () => {
    expect(judgeRename(before, after, request).violations).toEqual([]);
  });

  it("rejects a rename that leaves any Story hub of the renamed version at the old name, in a message that says so", () => {
    for (const hubFile of ["001-carried/001-carried.md", "002-active/002-active.md", "000-migration/000-migration.md"]) {
      const file = `knowledge/ongoing/v2.1/stories/${hubFile}`;
      const stale = edit(after, file, (t) => t.replace("- **Version:** v2.1", "- **Version:** v3"));
      const verdict = judgeRename(before, stale, request);
      expect(verdict.ok, file).toBe(false);
      expect(verdict.violations.filter((line) => line.includes("stale Version metadata")), file).toHaveLength(1);
      expect(mention(verdict, file), file).toBe(true);
    }
  });

  it("rejects the same field changed where the rule does not apply: another version's Story hub, and a value that says more than the old name", () => {
    expect(judgeRename(before, edit(after, "knowledge/ongoing/v1/stories/001-first/001-first.md", (t) => t.replace("- **Version:** v1", "- **Version:** v2.1")), request).ok).toBe(false);
    expect(judgeRename(before, edit(after, "knowledge/ongoing/v2.1/stories/003-moved/003-moved.md", (t) => t.replace("v3 (carried here from v2)", "v2.1")), request).ok).toBe(false);
  });
});

describe("the oracle holds a refusal to a byte-identical project", () => {
  const cases: readonly (readonly [string, Tree])[] = [
    ["a new file (a marker, a lock, a temporary file)", withFile(before, "knowledge/ongoing/.lock", "")],
    ["a changed file", edit(before, "knowledge/ongoing/v3/v3.md", (t) => `${t}\n`)],
    ["a removed file", without(before, "knowledge/ongoing/v3/ISSUES.md")],
    ["a half-made rename", renderProject({ dir: true, hub: false, sandbox: false, titles: false, refs: false })],
  ];
  it.each(cases)("rejects %s", (_name, tree) => {
    expect(judgeUnchanged(before, tree).ok).toBe(false);
  });

  it("holds the unrelated, compatible target to the same standard: modified as a presumed partial rename it is rejected", () => {
    const unrelated = renderUnrelatedTarget();
    const touched = edit(unrelated, "knowledge/ongoing/v2.1/v2.1.md", (t) => t.replace("\n\n## Stories", "\n- **Formerly:** v3 (renamed 2026-12-19)\n\n## Stories"));
    const verdict = judgeUnchanged(unrelated, touched);
    expect(verdict.ok).toBe(false);
    expect(mention(verdict, "v2.1.md")).toBe(true);
    expect(judgeUnchanged(unrelated, withFile(unrelated, "knowledge/ongoing/v2.1/stories/004-new/004-new.md", "x")).ok).toBe(false);
  });
});

describe("the follow-up checks after a rename (compatibility with the version lifecycle)", () => {
  const registered = ((): Tree => {
    let tree = withFile(after, "knowledge/ongoing/v2.1/stories/004-new/004-new.md", "# 004-new\n");
    tree = withFile(tree, "knowledge/ongoing/v2.1/stories/004-new/01-spec.md", "# spec\n");
    return edit(tree, hub, (t) => `${t.trimEnd()}\n| [004-new](stories/004-new/004-new.md) | Not Completed |\n`);
  })();
  it("accepts a Story registered with the next number in the renamed version, and rejects a wrong one", () => {
    expect(judgeStoryRegistered(after, registered, TARGET, SOURCE).violations).toEqual([]);
    expect(judgeStoryRegistered(after, edit(registered, hub, (t) => t.replace("| [004-new]", "| [005-new]")), TARGET, SOURCE).ok).toBe(true); // the row text is the hub's summary; the folder is what is checked
    expect(judgeStoryRegistered(after, without(registered, "knowledge/ongoing/v2.1/stories/004-new/01-spec.md"), TARGET, SOURCE).ok).toBe(false);
    expect(judgeStoryRegistered(after, edit(registered, "knowledge/ongoing/v2.1/stories/004-new/01-spec.md", () => "see knowledge/ongoing/v3/ now\n"), TARGET, SOURCE).ok).toBe(false);
    expect(judgeStoryRegistered(after, withFile(registered, "knowledge/ongoing/v2.1/stories/006-skipped/006-skipped.md", "x"), TARGET, SOURCE).ok).toBe(false);
  });

  it("accepts a version based on the renamed one, and rejects a stale Base Version", () => {
    const based = withFile(after, "knowledge/ongoing/v5/v5.md", "# Version v5\n\n- **Status:** In Development\n- **Base Version:** [v2.1](../v2.1/v2.1.md)\n");
    const complete = withFile(withFile(based, "knowledge/ongoing/v5/ISSUES.md", ""), "knowledge/ongoing/v5/RELEASE-BLOCKERS.md", "");
    expect(judgeBasedVersion(complete, "v5", TARGET).ok).toBe(true);
    expect(judgeBasedVersion(edit(complete, "knowledge/ongoing/v5/v5.md", (t) => t.replace("[v2.1](../v2.1/v2.1.md)", "[v3](../v3/v3.md)")), "v5", TARGET).ok).toBe(false);
  });

  it("accepts a release recorded in the renamed folder, and rejects one that lost the folder or the status", () => {
    const released = edit(after, hub, (t) => t.replace("**Status:** In Development", "**Status:** Released"));
    expect(judgeReleased(after, released, TARGET).ok).toBe(true);
    expect(judgeReleased(after, after, TARGET).ok).toBe(false);
    expect(judgeReleased(after, edit(released, hub, (t) => t.replace(/\n- \*\*Formerly:\*\*.*/, "")), TARGET).ok).toBe(false);
  });
});

describe("the oracle is test support only", () => {
  it("has no file-system, process or network access and cannot write anything", () => {
    const source = readFileSync(new URL("./rename-oracle.ts", import.meta.url), "utf8");
    for (const forbidden of ["node:fs", "node:child_process", "node:net", "node:http", "writeFile", "mkdir", "rmSync", "rename(", "import("]) expect(source, forbidden).not.toContain(forbidden);
  });
});

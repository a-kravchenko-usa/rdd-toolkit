import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { brokenLinks, headingsOf, linksOf } from "./references.js";

/**
 * Story v3.1/008, slice 5 (V5, AC-010): every link of the core, the Skills, the constitution, the other governing documents and `docs/`
 * leads to an existing file and heading. The development copy is read only from an explicit root named by the caller; without one this
 * check is skipped and proves nothing.
 */

const root = process.env["RDD_DEVELOPMENT_COPY_ROOT"];
const suite = root === undefined ? describe.skip : describe;

describe("the check itself", () => {
  const files: Record<string, string> = { "other.md": "# Other\n\n## A `code` heading — with a dash\n\n## Twice\n\n## Twice\n" };
  const read = (file: string): string | null | undefined => (file === "folder" ? null : files[file]);

  it("accepts links to files, folders and headings, and ignores web addresses, fenced code and inline code", () => {
    const text = "# Here\n[a](other.md) [b](other.md#a-code-heading--with-a-dash) [c](other.md#twice-1) [d](#here) [e](folder) [f](https://example.org/x#y)\n```md\n[no](nowhere.md)\n```\n`[no](nowhere.md)`\n";
    expect(linksOf(text)).toHaveLength(5);
    expect(brokenLinks(text, read)).toEqual([]);
  });

  it("refuses a missing file, a missing heading, here and elsewhere, and a heading of a folder", () => {
    expect(brokenLinks("[a](gone.md)", read)).toEqual(["gone.md: no such file"]);
    expect(brokenLinks("[a](other.md#gone)", read)).toEqual(["other.md#gone: no such heading"]);
    expect(brokenLinks("# Here\n[a](#gone)", read)).toEqual(["#gone: no such heading"]);
    expect(brokenLinks("[a](folder#x)", read)).toEqual(["folder#x: no such heading"]);
  });

  it("forms heading identifiers as GitHub does", () => {
    expect([...headingsOf("### `/rdd-specify` — Discovery & Specification\n## 5. Concurrent Development & Session Context\n")]).toEqual(["rdd-specify--discovery--specification", "5-concurrent-development--session-context"]);
  });
});

suite("the references of the development copy", () => {
  const at = (file: string): string => path.join(root as string, file);
  // Vitest also evaluates the body of a skipped suite, so nothing is read from the development copy without a root.
  const entries = (folder: string): string[] => (root === undefined ? [] : readdirSync(at(folder)));
  const skills = (tree: string): string[] => entries(`${tree}/skills`).map((name) => `${tree}/skills/${name}/SKILL.md`);
  const documents = ["DEVELOPMENT_METHODOLOGY.md", "AGENTS.md", "TEST_METHODOLOGY.md", "PRODUCT_METHODOLOGY.md", ...skills(".claude"), ...skills(".agents"), ...entries("docs").filter((name) => name.endsWith(".md")).map((name) => `docs/${name}`)];

  it("reads every document that the check is for", () => {
    expect(documents.filter((file) => file.endsWith("SKILL.md"))).toHaveLength(32);
    expect(documents.filter((file) => file.startsWith("docs/")).length).toBeGreaterThan(0);
  });

  it.each(documents)("lead somewhere in %s", (file) => {
    const read = (target: string): string | null | undefined => {
      const full = path.resolve(path.dirname(at(file)), decodeURIComponent(target));
      if (!existsSync(full)) return undefined;
      return statSync(full).isDirectory() ? null : readFileSync(full, "utf8");
    };
    expect(brokenLinks(readFileSync(at(file), "utf8"), read)).toEqual([]);
  });
});

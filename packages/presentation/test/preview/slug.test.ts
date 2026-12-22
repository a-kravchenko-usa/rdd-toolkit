import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { renderModel } from "../../src/preview/markdown.js";
import { anchorsFor, slugOf } from "../../src/preview/slug.js";

// Story v2/005, slice 6 (FR-011; AC-012): the GitHub anchor rule, and every fragment the repository's own Knowledge documents use.

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");

describe("slugOf and anchorsFor", () => {
  it("lowercases, removes punctuation other than hyphen and underscore, turns spaces into hyphens and numbers duplicates", () => {
    expect(slugOf("3. Registries")).toBe("3-registries");
    expect(slugOf("  Hello,   World!  ")).toBe("hello---world");
    expect(slugOf("Snake_case and kebab-case")).toBe("snake_case-and-kebab-case");
    expect(slugOf("`code` & <b>tags</b>")).toBe("code--btagsb");
    expect(anchorsFor(["A", "a", "A", "b"])).toEqual(["a", "a-1", "a-2", "b"]);
    expect(anchorsFor(["!!!"])).toEqual([undefined]);
  });
});

describe("the fragments of the repository's Knowledge links (AC-012)", () => {
  function markdownFiles(directory: string): string[] {
    return readdirSync(directory, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
      .map((entry) => path.join(entry.parentPath, entry.name));
  }

  it("the link `04-reconcile.md#3-registries` of Story v1 lands on its heading, and the large majority of every local `.md#fragment` link in `knowledge/` resolves by this rule", () => {
    const anchorsOf = new Map<string, Set<string>>();
    const anchors = (file: string): Set<string> | undefined => {
      if (!anchorsOf.has(file)) {
        try {
          anchorsOf.set(file, new Set(renderModel(readFileSync(file, "utf8")).headings.flatMap((heading) => (heading.anchor === undefined ? [] : [heading.anchor]))));
        } catch {
          return undefined;
        }
      }
      return anchorsOf.get(file);
    };
    let checked = 0;
    const missing: string[] = [];
    for (const file of markdownFiles(path.join(repo, "knowledge"))) {
      for (const match of readFileSync(file, "utf8").matchAll(/\]\(((?:\.{1,2}\/|\/)?[^)\s#:]+\.md)#([^)\s]+)\)/g)) {
        const target = match[1] ?? "";
        const fragment = decodeURIComponent(match[2] ?? "");
        const resolved = target.startsWith("/") ? path.join(repo, target) : path.resolve(path.dirname(file), target);
        const known = anchors(resolved);
        if (known === undefined) continue;
        checked++;
        if (!known.has(fragment)) missing.push(`${path.relative(repo, file)} -> ${target}#${fragment}`);
      }
    }
    expect(anchors(path.join(repo, "knowledge/ongoing/v1/stories/003-project-initialization/04-reconcile.md"))?.has("3-registries")).toBe(true);
    expect(checked).toBeGreaterThan(20);
    // A document may link to a heading that was renamed since (a dead anchor of the document, not of the rule): the rule must resolve nearly all.
    expect(missing.length / checked, missing.slice(0, 5).join("\n")).toBeLessThan(0.05);
    // It parses every linked document of `knowledge/`, which only grows: a few seconds alone, more beside other files on a small machine.
  }, 30_000);
});

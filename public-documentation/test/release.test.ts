import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { type Documentation, modelOf } from "../src/index.js";
import { headingId, parse, visit } from "../src/markdown.js";
import { workspace } from "./support/load.js";
import { tarballFiles } from "./support/tarball.js";

// GT-D2 and GT-D5 against the committed migration baseline (Story v3/004, from A4; AC-008, AC-006). They read
// presentation-releases/, which this workspace declares as an extra read.

const releases = path.join(workspace, "..", "presentation-releases");
const manifest = JSON.parse(readFileSync(path.join(releases, "presentation-1", "manifest.json"), "utf8")) as { artifacts: { kind: string; file: string; version: string }[] };
const artifact = manifest.artifacts.find((candidate) => candidate.kind === "documentation")!;
const files = tarballFiles(readFileSync(path.join(releases, "presentation-1", artifact.file)));
const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const imported = new Map(
  readFileSync(path.join(workspace, "test/fixtures/import-sha256.txt"), "utf8")
    .trim()
    .split("\n")
    .map((line) => [line.slice(66), line.slice(0, 64)] as const),
);

describe("the migration baseline presentation-1 (GT-D2)", () => {
  it("is the Documentation artifact 1.0.0", () => {
    expect(artifact.version).toBe("1.0.0");
  });

  it("every content and media file in its tarball equals the import's digest, and none is missing or added", () => {
    const data = [...files.keys()].filter((file) => /^package\/(content|media)\//.test(file)).map((file) => file.slice("package/".length)).sort();
    expect(data).toEqual([...imported.keys()].sort());
    for (const file of data) expect(sha256(files.get(`package/${file}`)!), file).toBe(imported.get(file));
  });
});

describe("navigation equivalence with the import (GT-D5, against presentation-1)", () => {
  it("the model from presentation-1's documentation.json equals the model recorded at the import", () => {
    const documentation = JSON.parse(files.get("package/documentation.json")!.toString("utf8")) as Documentation;
    const model = JSON.parse(JSON.stringify(modelOf(documentation))) as { pages: unknown[] };
    expect(model).toEqual(JSON.parse(readFileSync(path.join(workspace, "test/fixtures/import-model.json"), "utf8")));
    expect(model.pages).toHaveLength(44);
  });
});

// GT-D7 (Story v3/004, from B2; FR-039, AC-034): permanence. Every URL and section identifier of presentation-1 is
// present in the current content, unless approved-removals.json lists it with the Product Owner's decision reference.

interface Removal {
  url: string;
  section?: string;
  decision: string;
}

function sectionsOf(documentation: Documentation, read: (file: string) => string | undefined): Map<string, Set<string>> {
  const model = modelOf(documentation);
  const sections = new Map<string, Set<string>>();
  for (const page of model.pages) {
    const ids = new Set<string>();
    if (page.kind === "page") {
      const text = read(`content/${page.file}`);
      if (text !== undefined) {
        visit(parse(text), (node) => {
          if (node.type === "heading") {
            const id = headingId(node);
            if (id) ids.add(id);
          }
        });
      }
    }
    sections.set(page.url, ids);
  }
  return sections;
}

describe("URL and section permanence against presentation-1 (GT-D7)", () => {
  const removals = (JSON.parse(readFileSync(path.join(workspace, "approved-removals.json"), "utf8")) as { removals: Removal[] }).removals;
  const released = sectionsOf(JSON.parse(files.get("package/documentation.json")!.toString("utf8")) as Documentation, (file) => files.get(`package/${file}`)?.toString("utf8"));
  const current = sectionsOf(JSON.parse(readFileSync(path.join(workspace, "documentation.json"), "utf8")) as Documentation, (file) => {
    try {
      return readFileSync(path.join(workspace, file), "utf8");
    } catch {
      return undefined;
    }
  });
  const approved = (url: string, section?: string) => removals.some((removal) => removal.url === url && removal.section === section && removal.decision.trim() !== "");

  it("every approved removal names a decision", () => {
    for (const removal of removals) expect(removal.decision.trim(), JSON.stringify(removal)).not.toBe("");
  });

  /** Every URL and section of the release that the current content lacks and no approved removal covers. */
  const missing = (now: Map<string, Set<string>>): string[] => {
    const lost: string[] = [];
    for (const [url, ids] of released) {
      if (approved(url)) continue;
      if (!now.has(url)) lost.push(url);
      else for (const id of ids) if (!approved(url, id) && !now.get(url)!.has(id)) lost.push(`${url}#${id}`);
    }
    return lost;
  };

  it("keeps every URL and section identifier of presentation-1 (44 URLs, 357 identifiers)", () => {
    expect(released.size).toBe(44);
    expect([...released.values()].reduce((sum, ids) => sum + ids.size, 0)).toBe(357);
    expect(missing(current)).toEqual([]);
  });

  it("reports a removed section and a removed URL", () => {
    const [url, ids] = [...released].find(([, ids]) => ids.size > 0)!;
    const id = [...ids][0]!;
    const changed = new Map([...current].map(([key, value]) => [key, new Set(value)]));
    changed.get(url)!.delete(id);
    const other = [...released.keys()].find((key) => key !== url)!;
    changed.delete(other);
    expect(missing(changed).sort()).toEqual([`${url}#${id}`, other].sort());
  });
});

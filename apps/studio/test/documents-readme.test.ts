import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDocuments } from "../src/server/documents/index.js";
import type { Documents } from "../src/server/documents/index.js";
import { cleanupRoots } from "./clients.js";
import { projectWith } from "./documents-helpers.js";

// Story v3/008 (SC-002, SC-003; BR-1, FR-003, FR-007, AC-003, AC-006): what the existing link check answers for the one fixed target `README.md` over real project folders, which is all the
// Project README scroll relies on. Real Core, a real temporary tree for each project; the scroll adds no server code.

vi.setConfig({ testTimeout: 30_000 });
const opened: Documents[] = [];
afterEach(async () => {
  for (const documents of opened.splice(0)) await documents.dispose();
  cleanupRoots();
});

async function outcomeFor(root: string, maxTextBytes = 200): Promise<unknown> {
  const documents = createDocuments({ root, hooks: { tuning: { maxTextBytes } }, onFault: () => undefined });
  opened.push(documents);
  const result = await documents.service.links(["README.md"]);
  expect(result.ok).toBe(true);
  return result.ok ? result.outcomes : undefined;
}

describe("the link check for the root README.md (the scroll shows only for `opens`)", () => {
  it("opens a regular UTF-8 README as a linked project file", async () => {
    expect(await outcomeFor(projectWith({ "README.md": "# Project\n" }))).toEqual([{ state: "opens", kind: "linked-file" }]);
  });

  it("does not open anything that is not a regular, readable, small text file named exactly README.md", async () => {
    expect(await outcomeFor(projectWith({ "knowledge/a.md": "# A" }))).toEqual([{ state: "not-found" }]);
    expect(await outcomeFor(projectWith({ "readme.md": "# Project\n" }))).toEqual([{ state: "not-found" }]);
    expect(await outcomeFor(projectWith({ "Readme.md": "# Project\n" }))).toEqual([{ state: "not-found" }]);
    expect(await outcomeFor(projectWith({ "README.md": Buffer.from([0x61, 0x00, 0x62]) }))).toEqual([{ state: "blocked", reason: "not-text" }]);
    expect(await outcomeFor(projectWith({ "README.md": "x".repeat(500) }))).toEqual([{ state: "blocked", reason: "too-large" }]);
    const asLink = projectWith({ "real.md": "# Real\n" });
    symlinkSync(path.join(asLink, "real.md"), path.join(asLink, "README.md"));
    expect(await outcomeFor(asLink)).toEqual([{ state: "blocked", reason: "symbolic" }]);
    const asFolder = projectWith({ "knowledge/a.md": "# A" });
    mkdirSync(path.join(asFolder, "README.md"));
    expect(await outcomeFor(asFolder)).toEqual([{ state: "blocked", reason: "not-regular" }]);
  });

  it("gives no access beyond the one file: other root files are answered by the ordinary rules and the scroll asks for none of them", async () => {
    const root = projectWith({ "README.md": "# Project\n", "AGENTS.md": "# Agents\n", ".env": "S=1" });
    writeFileSync(path.join(root, "NOTES.md"), "# Notes\n");
    const documents = createDocuments({ root, hooks: { tuning: { maxTextBytes: 200 } }, onFault: () => undefined });
    opened.push(documents);
    const result = await documents.service.links(["README.md"]);
    // exactly one outcome for the one target: nothing is listed and nothing else is learned
    expect(result).toEqual({ ok: true, outcomes: [{ state: "opens", kind: "linked-file" }] });
    // a file outside `knowledge/` is protected by name where it is protected, with the scroll or without it
    const blocked = await documents.service.links([".env"]);
    expect(blocked).toEqual({ ok: true, outcomes: [{ state: "blocked", reason: "protected" }] });
  });
});

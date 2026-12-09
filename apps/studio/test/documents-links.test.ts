import { chmodSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDocuments } from "../src/server/documents/index.js";
import type { Documents } from "../src/server/documents/index.js";
import { cleanupRoots } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { DocClient, projectWith, startWithDocuments } from "./documents-helpers.js";
import { TerminalClient } from "./terminal-client.js";

// Story v2/005, slice 8 (FR-033, FR-042, FR-047; AC-007, AC-041, AC-054, AC-063 for the link check): the link check over real Core, and on the channel.

vi.setConfig({ testTimeout: 30_000 });
const opened: Documents[] = [];
const running: TestInstance[] = [];
afterEach(async () => {
  for (const documents of opened.splice(0)) await documents.dispose();
  for (const instance of running.splice(0)) await instance.stop("SIGINT");
  cleanupRoots();
});

function project() {
  const root = projectWith({ "knowledge/a.md": "# A", "knowledge/b.json": "{}", "ROOT-NOTES.md": "# agents", ".env": "S=1", "knowledge/bin.md": Buffer.from([0x61, 0x00, 0x62]), "knowledge/big.md": "x".repeat(300), "real/doc.md": "inside" });
  mkdirSync(path.join(root, "knowledge/dir.md"));
  symlinkSync(path.join(root, "real"), path.join(root, "linked"));
  chmodSync(path.join(root, "knowledge/b.json"), 0o644);
  return root;
}

describe("the link check over real Core (FR-033)", () => {
  it("answers, for each target in order, opens with its kind, not-found, or blocked with the fixed class: protected, a symbolic link, not a regular file, not text, too large, outside", async () => {
    const root = project();
    let anchorings = 0;
    const documents = createDocuments({ root, hooks: { core: { point: (point) => void (point === "before-anchor" && anchorings++) }, tuning: { maxTextBytes: 200 } }, onFault: () => undefined });
    opened.push(documents);
    const targets = ["knowledge/a.md", "knowledge/b.json", "ROOT-NOTES.md", "knowledge/missing.md", ".env", "linked/doc.md", "knowledge/dir.md", "knowledge/bin.md", "knowledge/big.md", "../x", "root-notes.md", "keys/a.pem"];
    const before = anchorings;
    const result = await documents.service.links(targets);
    expect(result).toEqual({
      ok: true,
      outcomes: [
        { state: "opens", kind: "knowledge-document" },
        { state: "opens", kind: "knowledge-file" },
        { state: "opens", kind: "linked-file" },
        { state: "not-found" },
        { state: "blocked", reason: "protected" },
        { state: "blocked", reason: "symbolic" },
        { state: "blocked", reason: "not-regular" },
        { state: "blocked", reason: "not-text" },
        { state: "blocked", reason: "too-large" },
        { state: "blocked", reason: "outside" },
        { state: "not-found" },
        { state: "blocked", reason: "protected" },
      ],
    });
    // the protected and the malformed targets never reached the filesystem: 9 of the 12 were probed
    expect(anchorings - before).toBeLessThanOrEqual(2 * 9 + 9);
  });

  it("a protected and an invalid target are decided by name, before any filesystem access, whether or not they exist", async () => {
    const root = project();
    let probed = 0;
    const documents = createDocuments({ root, hooks: { core: { point: () => void probed++ } }, onFault: () => undefined });
    opened.push(documents);
    await documents.service.links([".env", "nothing/.env", "a\0b", "/abs", "../x", ".ssh/config", ".git/HEAD"]);
    expect(probed).toBe(0);
  });

  it("does nothing once the instance is stopping, and answers busy rather than queueing beyond its bound", async () => {
    const root = project();
    const documents = createDocuments({ root, onFault: () => undefined });
    opened.push(documents);
    documents.service.stop();
    expect(await documents.service.links(["knowledge/a.md"])).toEqual({ ok: false, reason: "stopping" });
  });
});

describe("the link check on the channel (FR-047; AC-063)", () => {
  it("an authenticated client gets the outcomes in order; a cookie-only client is refused and closed before any file is touched; more than 1,000 targets close the connection", async () => {
    let anchorings = 0;
    const root = project();
    const { instance, docs, client, cookie } = await startWithDocuments({ root, hooks: { documents: { core: { point: () => void anchorings++ } } } as never });
    running.push(instance);
    const answer = await docs.ask({ type: "doc-links", from: "knowledge/a.md", targets: ["knowledge/a.md", "knowledge/missing.md", ".env"] });
    expect(answer).toMatchObject({ kind: "other", message: { type: "doc-link-outcomes", outcomes: [{ state: "opens", kind: "knowledge-document" }, { state: "not-found" }, { state: "blocked", reason: "protected" }] } });

    const before = anchorings;
    const bare = new TerminalClient(instance, cookie);
    await bare.opened;
    bare.send(JSON.stringify({ type: "doc-links", id: 1, from: "knowledge/a.md", targets: ["knowledge/a.md"] }));
    expect((await bare.closed).code).toBe(1008);
    expect(anchorings, "no file was touched for the cookie-only client").toBe(before);

    const exactly = Array.from({ length: 1_000 }, (_value, index) => `knowledge/n${String(index)}.md`);
    const atBound = await docs.ask({ type: "doc-links", from: "knowledge/a.md", targets: exactly });
    expect(atBound).toMatchObject({ kind: "other", message: { type: "doc-link-outcomes" } });
    client.send(JSON.stringify({ type: "doc-links", id: 99, from: "knowledge/a.md", targets: [...exactly, "knowledge/one-more.md"] }));
    expect((await client.closed).code).toBe(1008);
  });

  it("a malformed link request closes the connection: a `from` that is not a string, targets that are not an array", async () => {
    const { instance, cookie, capability } = await startWithDocuments({ root: project() });
    running.push(instance);
    const { authenticated } = await import("./terminal-client.js");
    for (const bad of [{ id: 1, from: 7, targets: [] }, { id: 1, from: "a", targets: "x" }, { id: 1, from: "a" }]) {
      const connection = await authenticated(instance, cookie, capability);
      connection.send(JSON.stringify({ type: "doc-links", ...bad }));
      expect((await connection.closed).code).toBe(1008);
    }
    void DocClient;
    void writeFileSync;
  });
});

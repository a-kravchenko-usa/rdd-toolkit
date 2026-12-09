import { mkdirSync, realpathSync, renameSync, symlinkSync, writeFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createProjectDocuments } from "../src/documents/access.js";
import type { WriteStep } from "../src/documents/access.js";
import { fixture, fixtureWith } from "./documents-helpers.js";
import { tempDir, write } from "./initialization-helpers.js";

// Story v2/005, slice 2 (plan §2.1, SG-1): the working directory rests at the launch-time root; every anchored section returns to it; a failed
// return latches the port (every later operation is refused without touching the filesystem) and raises the fatal condition.

const cwd = (): string => realpathSync(process.cwd());

describe("the resting working directory (SG-1)", () => {
  it("is the project root while the root is held, and the previous directory is restored when it is released", () => {
    const before = cwd();
    const base = tempDir("rdd-core-doc-");
    const root = realpathSync(base);
    const documents = createProjectDocuments(root);
    expect(documents.holdRoot()).toEqual({ status: "held" });
    expect(cwd()).toBe(root);
    expect(documents.holdRoot(), "idempotent").toEqual({ status: "held" });
    documents.releaseRoot();
    expect(cwd()).toBe(before);
    documents.releaseRoot();
    expect(cwd()).toBe(before);
  });

  it("is back at the root after every read, every refusal and every write, including one that fails", async () => {
    const { root, documents } = fixture();
    write(root, "knowledge/sub/doc.md", "one");
    await documents.readExact("knowledge/sub/doc.md", { maxBytes: 10 });
    expect(cwd()).toBe(root);
    await documents.readExact("knowledge/missing.md", { maxBytes: 10 });
    expect(cwd()).toBe(root);
    await documents.readExact("../x", { maxBytes: 10 });
    expect(cwd()).toBe(root);
    const read = await documents.readExact("knowledge/sub/doc.md", { maxBytes: 10 });
    if (read.status !== "read") throw new Error("setup");
    expect((await documents.replaceIfUnchanged("knowledge/sub/doc.md", Buffer.from("two"), read.sha256, { maxBytes: 10 })).status).toBe("replaced");
    expect(cwd()).toBe(root);
    expect((await documents.replaceIfUnchanged("knowledge/sub/doc.md", Buffer.from("three"), read.sha256, { maxBytes: 10 })).status).toBe("changed");
    expect(cwd()).toBe(root);
    expect((await documents.createIfAbsent("knowledge/missing-folder/x.md", Buffer.from("x"))).status).toBe("folder-unavailable");
    expect(cwd()).toBe(root);
  });

  it("is back at the root when a step inside the section throws (an injected failure at the replacement)", async () => {
    const { root, documents } = fixtureWith(() => ({ fail: (step: WriteStep) => (step === "replace" ? "EXDEV" : undefined) }));
    write(root, "knowledge/sub/doc.md", "one");
    const read = await documents.readExact("knowledge/sub/doc.md", { maxBytes: 10 });
    if (read.status !== "read") throw new Error("setup");
    expect(await documents.replaceIfUnchanged("knowledge/sub/doc.md", Buffer.from("two"), read.sha256, { maxBytes: 10 })).toEqual({ status: "failed", code: "EXDEV", step: "replace" });
    expect(cwd()).toBe(root);
    expect(readFileSync(path.join(root, "knowledge/sub/doc.md"), "utf8")).toBe("one");
    expect(documents.faulted()).toBeUndefined();
  });

  it("does not enter a folder that was replaced by a link between its opening and its entry: nothing is done, and the directory is restored", async () => {
    let swap: (() => void) | undefined;
    const { root, base, documents } = fixtureWith(() => ({ point: (point) => point === "between-chdir" && swap?.() }));
    write(root, "knowledge/sub/doc.md", "one");
    mkdirSync(path.join(base, "outside"));
    writeFileSync(path.join(base, "outside", "doc.md"), "outside");
    const read = await documents.readExact("knowledge/sub/doc.md", { maxBytes: 10 });
    if (read.status !== "read") throw new Error("setup");
    swap = () => {
      renameSync(path.join(root, "knowledge/sub"), path.join(base, "moved-sub"));
      symlinkSync(path.join(base, "outside"), path.join(root, "knowledge/sub"));
      swap = undefined;
    };
    expect(await documents.replaceIfUnchanged("knowledge/sub/doc.md", Buffer.from("two"), read.sha256, { maxBytes: 10 })).toEqual({ status: "folder-changed" });
    expect(cwd()).toBe(root);
    expect(readFileSync(path.join(base, "outside", "doc.md"), "utf8")).toBe("outside");
    expect(readFileSync(path.join(base, "moved-sub", "doc.md"), "utf8")).toBe("one");
    expect(documents.faulted()).toBeUndefined();
  });
});

describe("a failed return latches the port and raises the fatal condition (SG-1)", () => {
  it("refuses every later operation, reads included, without touching the filesystem, and calls the handler exactly once", async () => {
    let anchors = 0;
    let failReturn = false;
    const { root, documents } = fixtureWith(() => ({
      point: (point) => {
        if (point === "before-anchor") anchors++;
      },
      fail: (step: WriteStep) => (step === "return" && failReturn ? "EIO" : undefined),
    }));
    const faults: string[] = [];
    documents.onFault((code) => faults.push(code));
    write(root, "knowledge/sub/doc.md", "one");
    const read = await documents.readExact("knowledge/sub/doc.md", { maxBytes: 10 });
    if (read.status !== "read") throw new Error("setup");
    failReturn = true;
    const result = await documents.replaceIfUnchanged("knowledge/sub/doc.md", Buffer.from("two"), read.sha256, { maxBytes: 10 });
    expect(["failed", "published-unconfirmed"]).toContain(result.status);
    expect(faults).toEqual(["EIO"]);
    expect(documents.faulted()).toBe("EIO");
    failReturn = false;
    const before = anchors;
    expect(await documents.readExact("knowledge/sub/doc.md", { maxBytes: 10 })).toEqual({ status: "port-failed" });
    expect(await documents.probeExact("knowledge/sub/doc.md", { prefixBytes: 8 })).toEqual({ status: "port-failed" });
    expect(await documents.replaceIfUnchanged("knowledge/sub/doc.md", Buffer.from("three"), read.sha256, { maxBytes: 10 })).toEqual({ status: "port-failed" });
    expect(await documents.createIfAbsent("knowledge/new.md", Buffer.from("x"))).toEqual({ status: "port-failed" });
    expect(anchors, "no anchoring (no filesystem call) after the latch").toBe(before);
    expect(faults, "the handler is called once").toEqual(["EIO"]);
  });
});

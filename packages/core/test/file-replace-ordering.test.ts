import { readFileSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { DocumentSeams, HoldPoint } from "../src/documents/access.js";
import { fixtureWith } from "./documents-helpers.js";
import { write } from "./initialization-helpers.js";

// Story v2.2/004, slice 3 (plan §2.4, FR-007, AC-007): a replacement proceeds only on a read made AFTER its temporary exists, and only if the
// document's change time is OLDER than the temporary's creation. Two changes within a few milliseconds can carry the same change time on the
// Linux kernels of Debian 12 and Ubuntu 24.04, which a container cannot reproduce (the probe E-5), so the change times are injected here; the
// native run (tier V3) runs the real save tests on a 6.x kernel. The rule always applies on Linux and is switched on by a hook elsewhere.

const sha = (text: string): string => createHash("sha256").update(text).digest("hex");
const MAX = 4096;

function setup(seams: DocumentSeams) {
  const actions = new Map<HoldPoint, Array<() => void>>();
  const f = fixtureWith(() => ({ ...seams, point: (point) => actions.get(point)?.shift()?.() }));
  return { ...f, at: (point: HoldPoint, action: () => void) => void actions.set(point, [...(actions.get(point) ?? []), action]) };
}

const changeTimeOf = (root: string): bigint => statSync(path.join(root, "knowledge/doc.md"), { bigint: true }).ctimeNs;

describe("a replacement and the order of its temporary (plan §2.4)", () => {
  it("saves when the document's change time is older than the temporary's creation", async () => {
    let injected = 0n;
    const s = setup({ orderedChangeTimes: true, temporaryChangeTime: () => injected });
    write(s.root, "knowledge/doc.md", "one");
    injected = changeTimeOf(s.root) + 1_000_000n;
    expect((await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), sha("one"), { maxBytes: MAX })).status).toBe("replaced");
    expect(readFileSync(path.join(s.root, "knowledge/doc.md"), "utf8")).toBe("two");
  });

  it.each([
    ["equal to", 0n],
    ["newer than", -1_000_000n],
  ])("retries and then ends busy, writing nothing, when the document's change time is %s the temporary's", async (_label, offset) => {
    let injected = 0n;
    const s = setup({ orderedChangeTimes: true, temporaryChangeTime: () => injected });
    write(s.root, "knowledge/doc.md", "one");
    injected = changeTimeOf(s.root) + offset;
    const result = await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), sha("one"), { maxBytes: MAX });
    expect(result).toEqual({ status: "busy" });
    expect(readFileSync(path.join(s.root, "knowledge/doc.md"), "utf8")).toBe("one");
    expect(s.documents.pendingTemporaries()).toEqual([]);
  });

  it("catches a same-size external edit made after the temporary was created, even when its times are restored", async () => {
    let injected = 0n;
    const s = setup({ orderedChangeTimes: true, temporaryChangeTime: () => injected });
    write(s.root, "knowledge/doc.md", "one");
    injected = changeTimeOf(s.root) + 60_000_000_000n;
    s.at("prepared", () => {
      const file = path.join(s.root, "knowledge/doc.md");
      writeFileSync(file, "TWO");
      utimesSync(file, new Date(1000), new Date(1000));
    });
    const result = await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("mine"), sha("one"), { maxBytes: MAX });
    expect(result.status).toBe("changed");
    expect(readFileSync(path.join(s.root, "knowledge/doc.md"), "utf8")).toBe("TWO");
    expect(s.documents.pendingTemporaries()).toEqual([]);
  });

  it("is not applied where the hook does not ask for it and the platform is not Linux: the first read decides, as before", async () => {
    const s = setup({});
    write(s.root, "knowledge/doc.md", "one");
    expect((await s.documents.replaceIfUnchanged("knowledge/doc.md", Buffer.from("two"), sha("one"), { maxBytes: MAX })).status).toBe("replaced");
  });
});

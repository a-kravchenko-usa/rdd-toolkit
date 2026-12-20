import { describe, expect, it } from "vitest";
import { deliver } from "../src/server/attachments/delivery.js";
import type { DeliverableSession } from "../src/server/attachments/delivery.js";

// Story v2.1/011, slice 3 (plan 2.4; FR-009 to FR-011, AC-009, AC-010, decision D-8): what is written into a session, and when nothing is.
const session = (over: Partial<DeliverableSession> = {}): DeliverableSession & { written: string[] } => {
  const written: string[] = [];
  return { id: "x", state: "running", bracketedPaste: true, written, write: (data) => (written.push(data), { ok: true }), ...over };
};
const PATH = "/var/folders/ab/T/rdd-studio-attachments-501/i-0123456789abcdef/aa/bb.png";

describe("delivery", () => {
  it("writes exactly the start of a bracketed paste, the path and its end: no Enter, no key, nothing around it", () => {
    const target = session();
    expect(deliver(target, PATH)).toEqual({ ok: true });
    expect(target.written).toEqual([`\x1b[200~${PATH}\x1b[201~`]);
    expect(Buffer.from(target.written[0] as string).includes(0x0d)).toBe(false);
    expect(Buffer.from(target.written[0] as string).includes(0x0a)).toBe(false);
  });

  it("writes nothing to a program that did not ask for bracketed paste, or to a session that is not running", () => {
    const quiet = session({ bracketedPaste: false });
    expect(deliver(quiet, PATH)).toEqual({ ok: false, reason: "no-paste" });
    expect(quiet.written).toEqual([]);
    for (const state of ["ending", "ended"] as const) {
      const gone = session({ state });
      expect(deliver(gone, PATH)).toEqual({ ok: false, reason: "ended" });
      expect(gone.written).toEqual([]);
    }
  });

  it("maps a refused write to its class: an ended session, or a write over the pending bound (a storage failure)", () => {
    expect(deliver(session({ write: () => ({ ok: false, reason: "ended" }) }), PATH)).toEqual({ ok: false, reason: "ended" });
    expect(deliver(session({ write: () => ({ ok: false, reason: "too-large" }) }), PATH)).toEqual({ ok: false, reason: "storage" });
  });

  it("makes one separate write for each image, in the order delivered", () => {
    const target = session();
    for (const name of ["a", "b", "c"]) deliver(target, `/t/${name}.png`);
    expect(target.written).toEqual(["\x1b[200~/t/a.png\x1b[201~", "\x1b[200~/t/b.png\x1b[201~", "\x1b[200~/t/c.png\x1b[201~"]);
  });
});

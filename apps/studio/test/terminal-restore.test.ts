import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { BoundaryCarrier } from "../src/server/terminal/boundary.js";
import { contractOf, feed, referenceEmulator, screenText } from "./terminal-reference.js";
import { createHarness, waitUntil } from "./terminal-harness.js";
import type { Harness } from "./terminal-harness.js";

// Story v2/004, slice 2 (FR-012, PD-5, AC-013 part, R-13): what a snapshot restores. The oracle compares EXACTLY the restoration
// contract of PD-5 (cells with their listed attributes, the cursor, the active screen and the listed modes) against a reference
// emulator fed the entire output; state outside the contract is neither compared nor claimed. The contract's own list is asserted, so
// that a change in the library's coverage is noticed (FR-012 is reported Partial at Reconcile, Issue Q-009).

vi.setConfig({ testTimeout: 40_000 });

const CORPUS = Buffer.from(
  [
    "plain line\r\n",
    "\x1b[1;31mbold red\x1b[0m \x1b[3;4mitalic underline\x1b[0m \x1b[2mdim\x1b[0m \x1b[5mblink\x1b[0m \x1b[7minverse\x1b[0m \x1b[8minvisible\x1b[0m \x1b[9mstrike\x1b[0m \x1b[53moverline\x1b[0m\r\n",
    "\x1b[38;5;202m256 color\x1b[0m \x1b[48;2;10;20;30m\x1b[38;2;250;240;230m24-bit\x1b[0m\r\n",
    "wide: 中文 emoji: 😀 accent: café\r\n",
    "\x1b]0;a title\x07\x1b]8;;https://example.com\x1b\\link\x1b]8;;\x1b\\ after\r\n",
    "\x1bP1$rdcs-data\x1b\\\x1b_apc data\x1b\\\x1b^pm data\x1b\\\r\n",
    "\x1b[?2004h\x1b[?1h\x1b[3;12r\x1b[10;5H\x1b[?1049h\x1b[2Jalt \x1b[1mscreen\x1b[0m\x1b[4;3H",
  ].join(""),
  "utf8",
);

describe("cutting a stream at safe boundaries never changes what the emulator shows (PD-5)", () => {
  it("is equivalent to feeding the whole stream, for a cut at every offset of the corpus", async () => {
    const whole = referenceEmulator(60, 14);
    await feed(whole, CORPUS);
    const expected = contractOf(whole);
    for (let cut = 0; cut <= CORPUS.length; cut += 1) {
      const term = referenceEmulator(60, 14);
      const carrier = new BoundaryCarrier(64 * 1024);
      for (const piece of [CORPUS.subarray(0, cut), CORPUS.subarray(cut)]) {
        const out = carrier.push(Buffer.from(piece));
        if (out.length > 0) await feed(term, out);
      }
      const rest = carrier.flush();
      if (rest.length > 0) await feed(term, rest);
      expect(contractOf(term), `cut at ${String(cut)}`).toEqual(expected);
    }
  });
});

describe("a snapshot of a real session restores exactly the contract", () => {
  let harness: Harness;
  beforeAll(async () => {
    harness = await createHarness();
  });
  afterAll(async () => {
    await harness.dispose();
  });

  it("restores the alternate screen with 24-bit color, attributes, a positioned cursor and the listed modes", async () => {
    const term = harness.start({ cols: 80, rows: 24 });
    await term.ready();
    term.type(`${harness.command("altscreen.mjs")}\n`);
    await term.waitFor("\x1b[7;20H");
    const snapshot = await term.session.snapshot();
    const reference = referenceEmulator(80, 24);
    await feed(reference, term.bytes());
    const restored = referenceEmulator(snapshot.cols, snapshot.rows);
    await feed(restored, snapshot.data);
    expect(restored.buffer.active.type).toBe("alternate");
    expect(restored.modes.applicationCursorKeysMode).toBe(true);
    expect(restored.modes.bracketedPasteMode).toBe(true);
    expect(restored.modes.mouseTrackingMode).toBe("any");
    expect(contractOf(restored)).toEqual(contractOf(reference));
    expect(screenText(restored).join("\n")).toContain("ORANGE BOLD INVERSE");
    expect(snapshot.atSeq).toBe(term.session.seq);
  });

  it("restores the normal screen with its scrollback, and reports truncated only when older history was dropped", async () => {
    const term = harness.start({ cols: 60, rows: 12, tuning: { scrollbackLines: 50 } });
    await term.ready();
    await term.run("seq 1 30");
    let snapshot = await term.session.snapshot();
    expect(snapshot.truncated).toBe(false);
    let restored = referenceEmulator(snapshot.cols, snapshot.rows, 50);
    await feed(restored, snapshot.data);
    const reference = referenceEmulator(60, 12, 50);
    await feed(reference, term.bytes());
    expect(contractOf(restored)).toEqual(contractOf(reference));
    await term.run("seq 1 400");
    snapshot = await term.session.snapshot();
    expect(snapshot.truncated).toBe(true);
    restored = referenceEmulator(snapshot.cols, snapshot.rows, 50);
    await feed(restored, snapshot.data);
    const live = referenceEmulator(60, 12, 50);
    await feed(live, term.bytes());
    expect(contractOf(restored)).toEqual(contractOf(live));
  });

  it("restores a screen that is being written to: a snapshot taken between chunks is the screen as of the chunk it names", async () => {
    const term = harness.start({ cols: 60, rows: 12 });
    await term.ready();
    term.type(`${harness.command("counter.mjs")}\n`);
    await term.waitFor("COUNT 5");
    const after: Array<{ chunk: Buffer; seq: number }> = [];
    term.session.onOutput((chunk, seq) => after.push({ chunk: Buffer.from(chunk), seq }));
    const snapshot = await term.session.snapshot();
    await waitUntil(() => after.filter((item) => item.seq > snapshot.atSeq).length >= 3, 10_000, "output after the snapshot");
    const restored = referenceEmulator(snapshot.cols, snapshot.rows);
    await feed(restored, snapshot.data);
    // Everything after the snapshot is delivered live: the snapshot plus the chunks after `atSeq` equals the screen fed the whole output.
    const later = after.filter((item) => item.seq > snapshot.atSeq);
    for (const item of later) await feed(restored, item.chunk);
    const reference = referenceEmulator(60, 12);
    const total = term.bytes();
    const lastSeq = later[later.length - 1]?.seq ?? 0;
    // The reference is fed exactly the bytes up to the same chunk.
    const upTo = total.subarray(0, total.length - after.filter((item) => item.seq > lastSeq).reduce((sum, item) => sum + item.chunk.length, 0));
    await feed(reference, upTo);
    expect(contractOf(restored)).toEqual(contractOf(reference));
  });
});

describe("what a snapshot does not restore is said, not hidden (PD-5, Q-009, R-13)", () => {
  it("the serialization carries no scroll region, mouse encoding, cursor visibility, character set, title or hyperlink: a reattached page starts these at their defaults", async () => {
    const term = referenceEmulator(60, 14);
    await feed(term, Buffer.from("\x1b[3;12r\x1b[?1006h\x1b[?25l\x1b(0lqk\x1b(B\x1b]0;a title\x07\x1b]8;;https://example.com\x1b\\link\x1b]8;;\x1b\\\x1bHtabs\x1b[?1h\x1b[?2004h", "utf8"));
    const harnessless = new (await import("@xterm/addon-serialize").then((module) => (module as { SerializeAddon?: new () => { serialize(): string }; default?: { SerializeAddon: new () => { serialize(): string } } }).SerializeAddon ?? (module as { default: { SerializeAddon: new () => { serialize(): string } } }).default.SerializeAddon))();
    term.loadAddon(harnessless as never);
    const serialized = harnessless.serialize();
    // Restored: the modes of the contract.
    expect(serialized).toContain("\x1b[?1h");
    expect(serialized).toContain("\x1b[?2004h");
    // Not restored: each of these is absent from the serialization.
    expect(serialized).not.toContain("\x1b[3;12r");
    expect(serialized).not.toContain("\x1b[?1006h");
    expect(serialized).not.toContain("\x1b[?25l");
    expect(serialized).not.toContain("\x1b(0");
    expect(serialized).not.toContain("\x1b]0;");
    expect(serialized).not.toContain("\x1b]8;");
    expect(serialized).not.toContain("\x1bH");
  });
});

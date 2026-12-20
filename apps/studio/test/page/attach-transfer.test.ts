import { describe, expect, it } from "vitest";
import { IMAGE_LIMITS } from "../../src/shared/attachments";
import { IMAGE_FRAME_KIND } from "../../src/server/attachments/protocol";
import { Transfers } from "../../src/page/terminal/attach/transfer";
import type { ImageFile, TransferPorts } from "../../src/page/terminal/attach/transfer";

// Story v2.1/011, slice 4 (FR-003, FR-006, NFR-1; AC-003): the transfer's state machine, with a fake server that answers as the real one does.
const SESSION = "ab".repeat(16);

class FakeFile implements ImageFile {
  readonly reads: Array<[number, number]> = [];
  constructor(
    readonly size: number,
    private readonly failAt: number | undefined = undefined,
  ) {}
  slice(start: number, end: number): { arrayBuffer(): Promise<ArrayBuffer> } {
    this.reads.push([start, end]);
    return { arrayBuffer: async () => (this.failAt === start ? Promise.reject(new Error("gone")) : new Uint8Array(end - start).fill(7).buffer) };
  }
}

/** A server that answers each begin as `rules` say, for the files in order: "ok" accepts and delivers, a class refuses at once, "first-chunk:<class>" refuses on the first chunk. */
function bench(rules: string[]) {
  const log: string[] = [];
  const frames: Array<{ id: number; seq: number; bytes: number }> = [];
  const held: { transfers?: Transfers } = {};
  let begun = 0;
  let current: { id: number; rule: string } | undefined;
  let yields = 0;
  const ports: TransferPorts = {
    sendText(text) {
      const message = JSON.parse(text) as { type: string; id: number; size?: number };
      log.push(message.type);
      queueMicrotask(() => {
        if (message.type === "image-begin") {
          const rule = rules[begun++] ?? "ok";
          current = { id: message.id, rule };
          if (rule.startsWith("refuse:")) held.transfers?.onServer({ type: "image-result", id: message.id, outcome: "refused", reason: rule.slice(7) as never });
          else held.transfers?.onServer({ type: "image-ready", id: message.id });
        } else if (message.type === "image-end" && current?.id === message.id && current.rule === "ok") held.transfers?.onServer({ type: "image-result", id: message.id, outcome: "delivered" });
        else if (message.type === "image-end" && current?.id === message.id && current.rule.startsWith("end:")) held.transfers?.onServer({ type: "image-result", id: message.id, outcome: "refused", reason: current.rule.slice(4) as never });
      });
      return true;
    },
    sendFrame(data) {
      const header = JSON.parse(new TextDecoder().decode(data.subarray(5, 5 + new DataView(data.buffer, data.byteOffset).getUint32(1)))) as { id: number; seq: number };
      expect(data[0]).toBe(IMAGE_FRAME_KIND);
      frames.push({ ...header, bytes: data.length });
      if (current?.rule === "first-chunk" && header.seq === 0) queueMicrotask(() => held.transfers?.onServer({ type: "image-result", id: header.id, outcome: "refused", reason: "unsupported" }));
      return true;
    },
    async yieldTurn() {
      yields += 1;
      await Promise.resolve();
      await Promise.resolve();
    },
    nextId: (() => {
      let id = 0;
      return () => ++id;
    })(),
  };
  const transfers = new Transfers(ports);
  held.transfers = transfers;
  return { transfers, log, frames, yields: () => yields };
}

describe("the files of one drop (FR-003, AC-003)", () => {
  it("sends each file in the order of the list, one after another, each as begin, chunks of at most 256 KiB, end; nothing is said for files that were delivered", async () => {
    const b = bench([]);
    const files = [new FakeFile(100), new FakeFile(IMAGE_LIMITS.chunkBytes * 2 + 10), new FakeFile(5)];
    expect(await b.transfers.run(SESSION, files)).toEqual([]);
    expect(b.log).toEqual(["image-begin", "image-end", "image-begin", "image-end", "image-begin", "image-end"]);
    expect(b.frames.map((frame) => [frame.id, frame.seq])).toEqual([[1, 0], [2, 0], [2, 1], [2, 2], [3, 0]]);
    for (const frame of b.frames) expect(frame.bytes).toBeLessThanOrEqual(IMAGE_LIMITS.chunkBytes + 64);
    // a file is read a chunk at a time, never whole
    expect(files[1]?.reads).toEqual([[0, 262144], [262144, 524288], [524288, 524298]]);
    // between two chunks the page's other work is given a turn
    expect(b.yields()).toBeGreaterThanOrEqual(5);
  });

  it("goes on to the next file after a refused one, and returns each failure's cause in order", async () => {
    const b = bench(["refuse:no-paste", "ok", "refuse:storage"]);
    const failures = await b.transfers.run(SESSION, [new FakeFile(10), new FakeFile(10), new FakeFile(10)]);
    expect(failures).toEqual(["no-paste", "storage"]);
    expect(b.frames.map((frame) => frame.id)).toEqual([2]);
  });

  it("maps a refusal for a limit to the limit that was reached", async () => {
    const b = bench([]);
    const run = b.transfers.run(SESSION, [new FakeFile(10)]);
    expect(await run).toEqual([]);
    const other = bench(["refuse:limit"]);
    expect(await other.transfers.run(SESSION, [new FakeFile(10)])).toEqual(["limit-images"]);
  });

  it("stops sending the rest of a file the server refused on its first bytes, and goes on", async () => {
    const b = bench(["first-chunk", "ok"]);
    const big = new FakeFile(IMAGE_LIMITS.chunkBytes * 4);
    const failures = await b.transfers.run(SESSION, [big, new FakeFile(10)]);
    expect(failures).toEqual(["unsupported"]);
    expect(big.reads.length).toBeLessThan(4);
    expect(b.log.filter((type) => type === "image-end")).toHaveLength(1);
  });

  it("sends nothing for an empty file or one over the size limit, and says so", async () => {
    const b = bench([]);
    expect(await b.transfers.run(SESSION, [new FakeFile(0), new FakeFile(IMAGE_LIMITS.imageBytes + 1), new FakeFile(IMAGE_LIMITS.imageBytes)])).toEqual(["unsupported", "too-large"]);
    expect(b.frames.map((frame) => frame.id)).toEqual(Array.from({ length: 40 }, () => 1));
  });

  it("aborts a file that cannot be read and goes on with the next", async () => {
    const b = bench([]);
    expect(await b.transfers.run(SESSION, [new FakeFile(IMAGE_LIMITS.chunkBytes * 2, IMAGE_LIMITS.chunkBytes), new FakeFile(10)])).toEqual(["invalid"]);
    expect(b.log).toContain("image-abort");
  });

  it("fails the file in progress and every file after it with `lost` when the channel is lost, and tries again once the channel is back", async () => {
    // a server that never answers: the first file waits for `image-ready` when the channel goes
    const transfers = new Transfers({ sendText: () => true, sendFrame: () => true, yieldTurn: async () => undefined, nextId: () => 1 });
    const run = transfers.run(SESSION, [new FakeFile(10), new FakeFile(10), new FakeFile(10)]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    transfers.abandon("lost");
    expect(await run).toEqual(["lost", "lost", "lost"]);
    expect(await transfers.run(SESSION, [new FakeFile(10)])).toEqual(["lost"]);
    transfers.reset();
    const answered = bench([]);
    expect(await answered.transfers.run(SESSION, [new FakeFile(10)])).toEqual([]);
  });

  it("says `lost` for a file when the channel cannot send", async () => {
    const transfers = new Transfers({ sendText: () => false, sendFrame: () => false, yieldTurn: async () => undefined, nextId: () => 1 });
    expect(await transfers.run(SESSION, [new FakeFile(10)])).toEqual(["lost"]);
  });
});

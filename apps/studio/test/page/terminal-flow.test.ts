import { describe, expect, it } from "vitest";
import { ACK_STEP_BYTES, AckCounter } from "../../src/page/terminal/flow";

// Story v2/004, slice 7 (FR-008, PD-6): the acknowledgments the page owes the server for output it has processed.

describe("the acknowledgment counter", () => {
  it("acknowledges in steps of 32 KiB, with nothing lost between steps", () => {
    const counter = new AckCounter();
    expect(ACK_STEP_BYTES).toBe(32768);
    expect(counter.processed(100)).toEqual([]);
    expect(counter.processed(ACK_STEP_BYTES - 101)).toEqual([]);
    expect(counter.pending).toBe(ACK_STEP_BYTES - 1);
    expect(counter.processed(1)).toEqual([ACK_STEP_BYTES]);
    expect(counter.pending).toBe(0);
    expect(counter.processed(3 * ACK_STEP_BYTES + 7)).toEqual([3 * ACK_STEP_BYTES + 7]);
  });

  it("acknowledges what a replaced screen leaves owing, once, and starts again", () => {
    const counter = new AckCounter();
    counter.processed(500);
    expect(counter.reset()).toBe(500);
    expect(counter.reset()).toBe(0);
    expect(counter.processed(10)).toEqual([]);
  });

  it("can use another step (a test seam)", () => {
    const counter = new AckCounter(10);
    expect(counter.processed(9)).toEqual([]);
    expect(counter.processed(1)).toEqual([10]);
  });
});
